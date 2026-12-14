// ---------------------------------------------------------------------------
// ACCOUNT + SETTINGS PERSISTENCE — hybrid disk + localStorage.
//
// Writes go to BOTH a real file on disk (via the dev/preview Vite plugin's
// /__save endpoints) AND localStorage (a synchronous cache). Loads prefer the
// disk file (so a save survives the browser data being cleared / a different
// profile), falling back to localStorage if the endpoint is absent (e.g. a
// static production host). Either way a fresh default is returned on anything
// wrong — wipe-on-mismatch, no migration. Saving never throws.
// ---------------------------------------------------------------------------

import { SAVE_COMPATIBILITY, noteSaveReset } from './saveCompatibility';
import {
  deserializeAccount, makeAccount, serializeAccount,
  type Account, type AccountSave,
} from './account';
import { storageKey } from '../buildProfile';
import {
  deserializeSettings, makeSettings, serializeSettings,
  type Settings, type SettingsSave,
} from './settings';

const KEY = storageKey('arpg_account_v1');
const SETTINGS_KEY = storageKey('arpg_settings_v1');

// --- THE SAVE STAND-DOWN (the crash trap's fatal latch) ----------------------
// One page-lifetime latch: after main.ts's crash trap reports a FATAL error,
// every writer here refuses, so a crash mid-corruption can never persist the
// broken frame into a permadeath roster — persistence freezes at the last
// good save and a restart resumes from it. It guards BOTH halves of the
// hybrid store: the disk primitives (diskPut/diskBeacon — every disk write in
// src/ routes through them) and the localStorage half at each serializing
// writer's top (saveAccount/saveAccountDurable/saveSettings here;
// saveCharacter/saveCharacterDurable/saveCouchGuest/clearCharacter in
// character.ts), because on an endpoint-less host localStorage IS the store.
// This latch is the FATAL reason; the save layer's OTHER stand-down reason —
// a playing SCENE (engine/scenes.ts) — deliberately stays at main.ts's
// run-save chokepoints instead, because a scene suppresses only the RUN save
// while account writes (its own ledger stamp) must still flow. A crash
// trusts nothing, so it latches everything, here at the bottom.
let suppressedReason: string | null = null;

/** Flip the latch (first reason wins; there is deliberately no un-suppress —
 *  only a restart, with its fresh module state, saves again). */
export function suppressSaves(reason: string): void {
  if (suppressedReason) return;
  suppressedReason = reason;
  console.warn(`[save] persistence stood down — ${reason}`);
}

/** The one predicate: the reason saves are refusing, or null while healthy. */
export function saveSuppressed(): string | null { return suppressedReason; }

/** Writer-top guard: true (saying so on the console — the probe-visible
 *  refusal) when the write must be refused. */
export function saveRefused(what: string): boolean {
  if (!suppressedReason) return false;
  console.warn(`[save] ${what} write refused — ${suppressedReason}`);
  return true;
}

// Disk save slots (the Vite plugin maps these to saves/save_<slot>.json).
// Slots are numeric (account/character/settings/roster) or short lowercase
// NAMES for tool stores ('workshop' → save_workshop.json) — both endpoint
// implementations (vite.config.ts + launcher/server.cjs) accept the same
// charset, which is also the path-safety guarantee (no dots, no separators).
const ACCOUNT_SLOT = 0;
const SETTINGS_SLOT = 2;

export type SaveSlot = number | string;

// --- STATIC-HOST /__save ABSENCE COOLDOWN + INDEXEDDB + DEFERRED LS ---------
// Pure static web hosts (GitHub Pages, itch.io, CDN/static servers) have no
// /__save/:slot endpoint: every save used to stream multi-MB JSON bodies into
// HTTP 404 POSTs, and >5 MiB run saves hit localStorage QuotaExceededError.
// Real /__save servers send `x-hollow-save: 1` (or empty-slot GET 404 `{}`);
// when a browser page receives a non-`{}` 404/405/501 without that header, we
// stand /__save down for a cooldown window (resetting immediately on explicit
// user Save / Save & Exit probes). Meanwhile IndexedDB (`hollow_wake_saves_v1`)
// mirrors every browser save off-thread with unbounded quota, and background
// gameplay saves can defer synchronous `localStorage.setItem` onto idle time.
const DISK_ABSENT_COOLDOWN_MS = 60_000;
let diskEndpointRetryAt = 0;
let diskEndpointConfirmed = false;
const storageWriteGens = new Map<string, number>();
const nowClock = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Clear any static-host /__save cooldown so an explicit user Save & Exit or
 *  dev `__game.save()` immediately probes the disk endpoint if one came up. */
export function resetDiskEndpointProbe(): void {
  diskEndpointRetryAt = 0;
}

export function hasAuthoritativeDiskEndpoint(): boolean {
  return diskEndpointConfirmed && !diskEndpointSuppressed();
}

export function storageWriteGeneration(key: string): number {
  return storageWriteGens.get(key) ?? 0;
}

function bumpStorageWriteGeneration(key: string): void {
  storageWriteGens.set(key, (storageWriteGens.get(key) ?? 0) + 1);
}

function diskEndpointSuppressed(): boolean {
  return typeof document !== 'undefined' && diskEndpointRetryAt > nowClock();
}

const IDB_NAME = storageKey('hollow_wake_saves_v1');
const IDB_STORE = 'kv';
let idbPromise: Promise<IDBDatabase | null> | null = null;

function openSaveIdb(): Promise<IDBDatabase | null> {
  if (typeof document === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (idbPromise) return idbPromise;
  idbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

export async function idbGetRaw(key: string): Promise<string | null> {
  const db = await openSaveIdb();
  if (!db) return null;
  return new Promise<string | null>((resolve) => {
    let settled = false;
    const finish = (val: string | null): void => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), 250);
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => {
        clearTimeout(timer);
        finish(typeof req.result === 'string' ? req.result : null);
      };
      req.onerror = () => {
        clearTimeout(timer);
        finish(null);
      };
    } catch {
      clearTimeout(timer);
      finish(null);
    }
  });
}

export async function idbPutRaw(key: string, body: string): Promise<void> {
  const db = await openSaveIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => resolve(), 300);
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.oncomplete = () => { clearTimeout(timer); resolve(); };
      tx.onerror = () => { clearTimeout(timer); resolve(); };
      tx.onabort = () => { clearTimeout(timer); resolve(); };
      tx.objectStore(IDB_STORE).put(body, key);
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

export async function idbDeleteRaw(key: string): Promise<void> {
  const db = await openSaveIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => resolve(), 300);
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.oncomplete = () => { clearTimeout(timer); resolve(); };
      tx.onerror = () => { clearTimeout(timer); resolve(); };
      tx.onabort = () => { clearTimeout(timer); resolve(); };
      tx.objectStore(IDB_STORE).delete(key);
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

const deferredLsWrites = new Map<string, string>();
const quotaOverflowCache = new Map<string, string>();
let deferredLsIdleId: number | null = null;

function commitLocalStorageNow(key: string, body: string): boolean {
  try {
    window.localStorage.setItem(key, body);
    quotaOverflowCache.delete(key);
    return true;
  } catch {
    if (typeof document !== 'undefined') quotaOverflowCache.set(key, body);
    return false;
  }
}

function scheduleDeferredLsFlush(): void {
  if (deferredLsIdleId !== null || !deferredLsWrites.size) return;
  const win = typeof window !== 'undefined'
    ? (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    })
    : null;
  if (!win || typeof win.requestIdleCallback !== 'function') {
    flushBrowserStorageSync();
    return;
  }
  deferredLsIdleId = win.requestIdleCallback(() => {
    deferredLsIdleId = null;
    const next = deferredLsWrites.entries().next();
    if (!next.done) {
      const [k, v] = next.value;
      deferredLsWrites.delete(k);
      commitLocalStorageNow(k, v);
    }
    if (deferredLsWrites.size) scheduleDeferredLsFlush();
  }, { timeout: 1200 });
}

/** Commit any deferred background `localStorage` writes immediately (called on
 *  menu exits, tab hide, and page unload). */
export function flushBrowserStorageSync(): void {
  if (deferredLsIdleId !== null && typeof window !== 'undefined') {
    const win = window as Window & { cancelIdleCallback?: (id: number) => void };
    win.cancelIdleCallback?.(deferredLsIdleId);
    deferredLsIdleId = null;
  }
  if (!deferredLsWrites.size) return;
  for (const [k, v] of deferredLsWrites) commitLocalStorageNow(k, v);
  deferredLsWrites.clear();
}

export function readBrowserStorage(key: string): string | null {
  const pending = deferredLsWrites.get(key);
  if (pending !== undefined) return pending;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) return raw;
  } catch { /* ignore */ }
  return quotaOverflowCache.get(key) ?? null;
}

export function writeBrowserStorage(key: string, body: string, deferLocalStorage = false, fromHydrate = false): boolean {
  if (!fromHydrate) bumpStorageWriteGeneration(key);
  idbPutRaw(key, body);
  if (
    deferLocalStorage
    && typeof document !== 'undefined'
    && typeof window !== 'undefined'
    && typeof (window as Window & { requestIdleCallback?: unknown }).requestIdleCallback === 'function'
  ) {
    deferredLsWrites.set(key, body);
    scheduleDeferredLsFlush();
    return true;
  }
  deferredLsWrites.delete(key);
  return commitLocalStorageNow(key, body);
}

export function removeBrowserStorage(key: string, fromHydrate = false): void {
  if (!fromHydrate) bumpStorageWriteGeneration(key);
  deferredLsWrites.delete(key);
  quotaOverflowCache.delete(key);
  try { window.localStorage.removeItem(key); } catch { /* ignore */ }
  idbDeleteRaw(key);
}

/** Read a save slot from disk; null on 404 / network error / no endpoint. */
export async function diskGet<T>(slot: SaveSlot): Promise<T | null> {
  if (diskEndpointSuppressed()) return null;
  try {
    const res = await fetch(`/__save/${slot}`, { method: 'GET' });
    const tagged = res.headers?.get?.('x-hollow-save') === '1';
    if (tagged) {
      diskEndpointConfirmed = true;
      diskEndpointRetryAt = 0;
    }
    if (!res.ok) {
      if (
        typeof document !== 'undefined'
        && !tagged
        && (res.status === 404 || res.status === 405 || res.status === 501)
      ) {
        let text = '';
        try { text = await res.text(); } catch { /* ignore */ }
        if (text.trim() === '{}') {
          diskEndpointConfirmed = true;
        } else {
          diskEndpointConfirmed = false;
          diskEndpointRetryAt = nowClock() + DISK_ABSENT_COOLDOWN_MS;
        }
      }
      return null;
    }
    diskEndpointConfirmed = true;
    diskEndpointRetryAt = 0;
    return await res.json() as T;
  } catch { return null; }
}
/** Write a save slot to disk (fire-and-forget; localStorage/IDB already holds it). */
export function diskPut(slot: SaveSlot, body: string): void {
  if (saveRefused(`disk slot ${slot}`)) return; // the stand-down's structural backstop
  if (diskEndpointSuppressed()) return;
  try { void postDiskSave(orderedSaveUrl(slot), body, true); }
  catch { /* keep the established no-throw disk boundary */ }
}

// One page identity and one sequence per slot cover both fetch and beacon.
// They do not claim authority over another page/session or change save bytes.
let diskWriter: string | undefined;
const diskSequences = new Map<string, number>();
function orderedSaveUrl(slot: SaveSlot): string {
  if (!diskWriter) diskWriter = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('');
  const key = String(slot), sequence = (diskSequences.get(key) ?? 0) + 1;
  if (!Number.isSafeInteger(sequence)) throw Error('Save write sequence exhausted');
  diskSequences.set(key, sequence);
  return `/__save/${slot}?writer=${diskWriter}&sequence=${sequence}`;
}
const pendingDiskSaves = new Set<Promise<void>>();

/** Explicit desktop exits keep the server alive until already-issued writes
 * settle. Ordinary autosaves remain nonblocking; unload still uses beacons. */
export async function flushPendingDiskSaves(): Promise<void> {
  while (pendingDiskSaves.size) await Promise.all([...pendingDiskSaves]);
}

function postDiskSave(url: string, body: string, trackEndpoint = true): Promise<void> {
  try {
    const pending = fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
      .then((res) => {
        if (!trackEndpoint) return;
        if (res.ok || res.headers?.get?.('x-hollow-save') === '1') {
          diskEndpointRetryAt = 0;
        } else if (
          typeof document !== 'undefined'
          && (res.status === 404 || res.status === 405 || res.status === 501)
        ) {
          diskEndpointRetryAt = nowClock() + DISK_ABSENT_COOLDOWN_MS;
        }
      })
      .catch(() => { /* endpoint absent — localStorage is the fallback */ });
    pendingDiskSaves.add(pending);
    void pending.then(() => pendingDiskSaves.delete(pending));
    return pending;
  } catch { return Promise.resolve(); }
}
/** AWAITED, latch-FREE disk write — the save-import lane's primitive
 *  (meta/portage.ts): import stands the ordinary writers down FIRST
 *  (suppressSaves, so a mid-import autosave can't clobber the incoming
 *  slots), then lands the imported bodies through this — and the caller
 *  awaits every write before reloading, else the disk-first loader would
 *  resurrect the pre-import state from a POST the reload dropped. Nothing
 *  else should route here: the stand-down latch exists for a reason. */
export function diskPutRaw(slot: SaveSlot, body: string): Promise<void> {
  try { return postDiskSave(orderedSaveUrl(slot), body, false); }
  catch { return Promise.resolve(); } // keep the established no-throw disk boundary
}

/** DURABLE disk write: its sequence is selected before sendBeacon, so a late
 * older fetch cannot overwrite a newer unload write. A rejected beacon falls
 * back to fetch with the same sequence and body. */
export function diskBeacon(slot: SaveSlot, body: string): void {
  if (saveRefused(`disk slot ${slot}`)) return;
  if (diskEndpointSuppressed()) return;
  let url: string;
  try { url = orderedSaveUrl(slot); } catch { return; }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      if (navigator.sendBeacon(url, body)) return;
    }
  } catch { /* fall through with the exact selected write */ }
  void postDiskSave(url, body, true);
}

// --- ACCOUNT ----------------------------------------------------------------

let lastSavedAccountBody: string | null = null;

export function loadAccount(): Account {
  const raw = readBrowserStorage(KEY);
  if (!raw) return makeAccount();
  try {
    const acc = deserializeAccount(JSON.parse(raw) as AccountSave);
    return acc ?? makeAccount(); // schema mismatch / corrupt → fresh defaults
  } catch {
    return makeAccount();
  }
}

/** Disk-first account load (used once at boot); warms the localStorage/IDB cache. */
export async function loadAccountAsync(): Promise<Account> {
  const gen0 = storageWriteGeneration(KEY);
  lastSavedAccountBody = null;
  const disk = await diskGet<AccountSave>(ACCOUNT_SLOT);
  let data = disk;
  if (data === null) {
    let raw = readBrowserStorage(KEY);
    if (raw === null && !hasAuthoritativeDiskEndpoint()) raw = await idbGetRaw(KEY);
    try { data = JSON.parse(raw ?? 'null') as AccountSave | null; } catch { /* ignore */ }
  }
  if (storageWriteGeneration(KEY) !== gen0) return loadAccount();
  let acc: Account | null = null;
  try { if (data) acc = deserializeAccount(data); } catch { /* corrupt account */ }
  const accountReset = !!data && typeof data.schemaVersion === 'number' && data.schemaVersion !== SAVE_COMPATIBILITY.account;
  const runReset = !!acc && data?.runVersion !== SAVE_COMPATIBILITY.run;
  if (accountReset) noteSaveReset('account');
  else if (runReset && (data?.roster?.length ?? 0) > 0) noteSaveReset('run');
  const fresh = acc ?? makeAccount();
  const body = JSON.stringify(serializeAccount(fresh, false));
  writeBrowserStorage(KEY, body, false, true);
  if (disk !== null && (accountReset || runReset)) diskPut(ACCOUNT_SLOT, body);
  return fresh;
}

export function saveAccount(a: Account, opts?: { skipIfUnchanged?: boolean; deferLocalStorage?: boolean }): void {
  if (saveRefused('account')) return;
  const body = JSON.stringify(serializeAccount(a, false));
  if (opts?.skipIfUnchanged && lastSavedAccountBody === body) {
    return;
  }
  if (writeBrowserStorage(KEY, body, opts?.deferLocalStorage)) {
    lastSavedAccountBody = body;
  } else {
    lastSavedAccountBody = null;
  }
  diskPut(ACCOUNT_SLOT, body);
}

/** DURABLE account write (sendBeacon) for the death handler: clearCharacter's
 *  wipe is durable, so the just-earned death record must be too — else closing
 *  the tab on the death screen wipes the character but drops the corpse. */
export function saveAccountDurable(a: Account): void {
  if (saveRefused('account')) return;
  const body = JSON.stringify(serializeAccount(a, false));
  if (writeBrowserStorage(KEY, body, false)) {
    lastSavedAccountBody = body;
  } else {
    lastSavedAccountBody = null;
  }
  diskBeacon(ACCOUNT_SLOT, body);
}

export function wipeSave(): void {
  lastSavedAccountBody = null;
  removeBrowserStorage(KEY);
}

/** DEV/QA: fully reset the account to a fresh level-0 state. Clears the
 *  localStorage cache AND overwrites the disk slot with '{}' (a schema mismatch →
 *  deserializeAccount returns null → makeAccount on load), so the disk-first
 *  loader can't resurrect the old account. Reload the page after calling. */
export function resetAccount(): void {
  lastSavedAccountBody = null;
  removeBrowserStorage(KEY);
  diskPut(ACCOUNT_SLOT, '{}');
}

// --- SETTINGS ---------------------------------------------------------------

export function loadSettings(): Settings {
  const raw = readBrowserStorage(SETTINGS_KEY);
  if (!raw) return makeSettings();
  try {
    return deserializeSettings(JSON.parse(raw) as SettingsSave) ?? makeSettings();
  } catch {
    return makeSettings();
  }
}

export async function loadSettingsAsync(): Promise<Settings> {
  const gen0 = storageWriteGeneration(SETTINGS_KEY);
  const data = await diskGet<SettingsSave>(SETTINGS_SLOT);
  if (storageWriteGeneration(SETTINGS_KEY) !== gen0) return loadSettings();
  if (data) {
    const s = deserializeSettings(data);
    if (s) { writeBrowserStorage(SETTINGS_KEY, JSON.stringify(serializeSettings(s)), false, true); return s; }
  }
  let raw = readBrowserStorage(SETTINGS_KEY);
  if (raw === null && !hasAuthoritativeDiskEndpoint()) {
    raw = await idbGetRaw(SETTINGS_KEY);
    if (storageWriteGeneration(SETTINGS_KEY) !== gen0) return loadSettings();
    if (raw !== null) {
      try {
        const s = deserializeSettings(JSON.parse(raw) as SettingsSave);
        if (s) { writeBrowserStorage(SETTINGS_KEY, raw, false, true); return s; }
      } catch { /* ignore */ }
    }
  }
  return loadSettings();
}

export function saveSettings(s: Settings): void {
  if (saveRefused('settings')) return;
  const body = JSON.stringify(serializeSettings(s));
  writeBrowserStorage(SETTINGS_KEY, body, false);
  diskPut(SETTINGS_SLOT, body);
}

// SAVE PORTAGE (meta/portage.ts) reads/writes the slots by their real keys —
// exported HERE so the constants keep one home and portage re-types nothing.
export { KEY as ACCOUNT_KEY, SETTINGS_KEY, ACCOUNT_SLOT, SETTINGS_SLOT };
