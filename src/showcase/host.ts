// ---------------------------------------------------------------------------
// THE SKILL-SHOWCASE HOST — the game's side of the live skill showcase. A
// surface asks for a showcase and nothing more; WHERE showcases appear is a
// surface's choice, never this module's:
//
//   declarative  any element wearing data-skill-showcase="<skill id>" (with
//                optional data-showcase-level / data-showcase-supports="id:lv,…")
//                becomes a showcase while it is on screen — skillShowcaseMarkup()
//                writes one for HTML-string surfaces (tooltips, cards);
//   imperative   mountSkillShowcase(host, spec) → a handle to update/dispose.
//
// The host boots THE ENGINE (`showcase.html?worker=1` in a hidden same-origin
// frame backed by a Dedicated Web Worker + OffscreenCanvas, falling back to
// synchronous `engine.ts` only if Workers/OffscreenCanvas are unavailable),
// plays the skill of the showcase most recently brought on screen after a
// short settle, keeps the stage hidden (`opacity: 0`) until the first rendered
// frame arrives from the worker so loading never stalls or flashes on the main
// thread, blits each transferred `ImageBitmap` into the element's canvas
// (cover-fit), softens loop seams, and pauses immediately when off screen.
// Contract: docs/engine/skill-showcases.md.
// ---------------------------------------------------------------------------

import { SHOWCASE_CFG, SHOWCASE_SETUPS } from '../data/skillShowcase';
import type { ShowcaseEngineApi, ShowcaseFrameInfo } from './engine';
import type { ShowcaseAsyncWorkerClient } from './hostedWorkerBridge';
import type { ShowcaseSpec } from './stage';

export const SHOWCASE_ATTR = 'data-skill-showcase';
const LEVEL_ATTR = 'data-showcase-level';
const SUPPORTS_ATTR = 'data-showcase-supports';
const EMPTY_ATTR = 'data-showcase-empty';
/** Hover intent: a showcase plays only once it has stayed on screen this long
 *  (a cursor sweeping a grid of skills restages nothing). */
const SETTLE_MS = 140;
// At threshold zero, edge contact counts as intersecting even with zero
// area. Moving fully into view then need not deliver a second notification.
export const SHOWCASE_VISIBILITY = 0.001;
const BOOT_TIMEOUT_MS = 30000;
/** Worker-backed showcases hold zero main-thread World state; keep warm longer
 *  between inventory visits so re-hovering Arts never pays cold worker boot. */
const WORKER_IDLE_DISPOSE_SEC = Math.max(SHOWCASE_CFG.idleDisposeSec, 600);

export interface SkillShowcaseHandle {
  readonly element: HTMLElement;
  update(spec: ShowcaseSpec): void;
  dispose(): void;
}

interface Mount {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  spec: ShowcaseSpec;
  key: string;
  visible: boolean;
  shownAt: number;
  resizeRaf: number;
  io: IntersectionObserver;
  ro: ResizeObserver;
}

const mounts = new Map<HTMLElement, Mount>();
const specKey = (s: ShowcaseSpec): string =>
  `${s.skillId}|${s.level ?? ''}|${(s.supports ?? []).map(x => `${x.id}:${x.level ?? ''}`).join(',')}`;

// ---- the markup a string-built surface drops in ----------------------------

/** One showcase element for HTML-string surfaces. `width` (CSS px) suits a
 *  shrink-wrapped box such as the tooltip; omit it to fill the container. */
export function skillShowcaseMarkup(spec: ShowcaseSpec, opts: { width?: number; className?: string } = {}): string {
  if (!SHOWCASE_CFG.enabled || SHOWCASE_SETUPS[spec.skillId]?.skip) return '';
  const esc = (v: string): string => v.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const sup = (spec.supports ?? []).map(s => `${s.id}${s.level ? `:${s.level}` : ''}`).join(',');
  return `<div class="skill-showcase${opts.className ? ` ${esc(opts.className)}` : ''}" ${SHOWCASE_ATTR}="${esc(spec.skillId)}"`
    + (spec.level ? ` ${LEVEL_ATTR}="${spec.level}"` : '')
    + (sup ? ` ${SUPPORTS_ATTR}="${esc(sup)}"` : '')
    + (opts.width ? ` style="--skill-showcase-w:${Math.round(opts.width)}px"` : '')
    + '></div>';
}

function specOf(el: HTMLElement): ShowcaseSpec | null {
  const skillId = el.getAttribute(SHOWCASE_ATTR);
  if (!skillId) return null;
  const level = Number(el.getAttribute(LEVEL_ATTR)) || undefined;
  const supports = (el.getAttribute(SUPPORTS_ATTR) ?? '').split(',').filter(Boolean).map(t => {
    const [id, lv] = t.split(':');
    return { id, level: Number(lv) || undefined };
  });
  return { skillId, level, supports };
}

// ---- the engine: one hidden frame, booted on first need ---------------------

let frame: HTMLIFrameElement | null = null;
let engine: ShowcaseEngineApi | null = null;
let workerClient: ShowcaseAsyncWorkerClient | null = null;
let bootTimer: number | undefined;
let playing: string | null = null;
let idleTimer: number | null = null;
let workerGen = 0;
let workerInFlight = false;
let workerStageReady = false;
let workerRenderW = 0;
let workerRenderH = 0;

function bootEngine(useWorker = true): void {
  if (frame) return;
  const f = frame = document.createElement('iframe');
  const url = new URL('showcase.html', document.baseURI);
  if (useWorker) url.searchParams.set('worker', '1');
  f.dataset.skillShowcaseEngine = '1';
  f.hidden = true;
  f.tabIndex = -1;
  const fail = (): void => {
    if (frame !== f) return;
    disposeEngine();
    for (const m of mounts.values()) {
      if (m.visible && m.host.isConnected) m.host.setAttribute(EMPTY_ATTR, 'showcase failed to load');
    }
  };
  // Retry a failed worker once in a fresh, isolated synchronous frame.
  // A cancelled navigation or stale worker must never replace a newer player.
  const fallback = (): void => {
    if (frame !== f) return;
    disposeEngine();
    if (anyVisibleMount()) bootEngine(false);
  };
  f.addEventListener('load', async () => {
    try {
      const cw = f.contentWindow;
      if (!cw) { fail(); return; }
      await cw.__hwShowcaseBoot;
      if (frame !== f) return;
      const api = cw.__hwShowcase;
      if (!api) { fail(); return; }
      workerClient = cw.__hwShowcaseWorker ?? null;
      if (workerClient) workerClient.onFailure = fallback;
      await api.ready;
      if (frame !== f) return;
      window.clearTimeout(bootTimer);
      engine = api;
      wake();
    } catch {
      if (useWorker && workerClient) fallback();
      else fail();
    }
  }, { once: true });
  f.addEventListener('error', fail, { once: true });
  bootTimer = window.setTimeout(() => useWorker && workerClient ? fallback() : fail(), BOOT_TIMEOUT_MS);
  f.src = url.href;
  document.body.appendChild(f);
}

function stopPlayback(): void {
  if (workerClient) {
    workerClient.stopAsync();
    workerInFlight = false;
    workerStageReady = false;
    workerGen = 0;
  } else {
    engine?.stop();
  }
  playing = null;
  phase = null;
  acc = 0;
}

function disposeEngine(): void {
  window.clearTimeout(bootTimer);
  cancelIdle();
  stopPlayback();
  workerClient?.dispose();
  frame?.remove();
  frame = null;
  engine = null;
  workerClient = null;
  workerRenderW = 0;
  workerRenderH = 0;
}

/** Retry a stalled document or worker without waiting for its timeout. */
export function retryShowcaseBoot(): void {
  if (frame && (!engine || (workerClient && !workerStageReady))) {
    const useWorker = !workerClient;
    disposeEngine();
    bootEngine(useWorker);
    scheduleIdle();
  }
}

/** Boot the engine now (a surface about to show showcases may call this when
 *  it opens, so the first showcase needs no wait). */
export function prewarmSkillShowcases(): void {
  if (!SHOWCASE_CFG.enabled || frame) return;
  const run = (): void => {
    if (SHOWCASE_CFG.enabled && !frame) { bootEngine(); scheduleIdle(); }
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 300 });
  } else {
    window.setTimeout(run, 32);
  }
}

// ---- the driver: one loop while anything is on screen ----------------------

let raf = 0;
/** The live world must not adapt its resolution to a second renderer. */
export function showcaseActive(): boolean { return raf !== 0 || (!!frame && !engine); }
let last = 0;
let acc = 0;
/** Frames copied out since boot (QA reads it through skillShowcaseStats). */
let blits = 0;
let phase: { t: number; cycle: number } | null = null;

function ensureMountCanvasSize(m: Mount): void {
  if (m.canvas.width > 0 && m.canvas.height > 0) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = m.host.clientWidth || Math.round(parseFloat(m.host.style.getPropertyValue('--skill-showcase-w')) || 258);
  const ch = m.host.clientHeight || Math.round((cw * 9) / 16);
  const w = Math.min(SHOWCASE_CFG.render.w, Math.max(2, Math.round(cw * dpr)));
  const h = Math.min(SHOWCASE_CFG.render.h, Math.max(2, Math.round(ch * dpr)));
  if (m.canvas.width !== w || m.canvas.height !== h) {
    m.canvas.width = w;
    m.canvas.height = h;
  }
}

function targetWorkerRenderDims(m: Mount): { w: number; h: number } {
  ensureMountCanvasSize(m);
  // Render at exact mount resolution (floored at 480x270 so close detail stays crisp,
  // capped at SHOWCASE_CFG.render) — avoids 3.5x wasted pixel fill on small tooltips.
  const w = Math.min(SHOWCASE_CFG.render.w, Math.max(480, m.canvas.width));
  const h = Math.min(SHOWCASE_CFG.render.h, Math.max(270, Math.round((w * 9) / 16)));
  return { w, h };
}

function canPlay(m: Mount): boolean {
  return m.visible && m.host.isConnected && !m.host.hasAttribute(EMPTY_ATTR);
}

function activeMount(now: number): Mount | null {
  let best: Mount | null = null;
  for (const m of mounts.values()) {
    if (!canPlay(m) || now - m.shownAt < SETTLE_MS) continue;
    if (!best || m.shownAt > best.shownAt) best = m;
  }
  return best;
}

function blitSource(m: Mount, src: CanvasImageSource, srcW: number, srcH: number, alpha: number): void {
  ensureMountCanvasSize(m);
  const cw = m.canvas.width, ch = m.canvas.height;
  if (!cw || !ch || !srcW || !srcH) return;
  const k = Math.max(cw / srcW, ch / srcH);
  const sw = cw / k, sh = ch / k;
  m.ctx.globalAlpha = 1;
  m.ctx.fillStyle = '#000';
  m.ctx.fillRect(0, 0, cw, ch);
  m.ctx.globalAlpha = alpha;
  m.ctx.drawImage(src, (srcW - sw) / 2, (srcH - sh) / 2, sw, sh, 0, 0, cw, ch);
  m.ctx.globalAlpha = 1;
  if (!m.host.hasAttribute('data-showcase-ready')) m.host.setAttribute('data-showcase-ready', '');
  blits++;
}

function seamAlpha(p: { t: number; cycle: number }): number {
  const { fade } = SHOWCASE_CFG;
  return Math.max(0, Math.min(1, p.t / fade.in, Math.max(0, (p.cycle - p.t) / fade.out)));
}

/** QA: what the host holds right now (the hidden harness reads this). */
export function skillShowcaseStats(): { mounts: number; visible: number; engine: boolean; playing: string | null; running: boolean; blits: number } {
  const all = [...mounts.values()];
  return {
    mounts: all.length, visible: all.filter(m => m.visible && m.host.isConnected).length,
    engine: !!engine, playing, running: raf !== 0, blits,
  };
}

function startWorkerStage(m: Mount): void {
  if (!workerClient) return;
  const key = m.key;
  const dims = targetWorkerRenderDims(m);
  workerRenderW = dims.w;
  workerRenderH = dims.h;
  playing = key;
  acc = 0;
  phase = null;
  workerInFlight = true;
  workerStageReady = false;
  m.host.removeAttribute(EMPTY_ATTR);
  const gen = workerClient.playAsync(
    m.spec,
    dims.w,
    dims.h,
    (bitmap: ImageBitmap, info: ShowcaseFrameInfo) => {
      if (gen !== workerGen || playing !== key) {
        bitmap.close();
        return;
      }
      workerInFlight = false;
      workerStageReady = true;
      phase = info;
      const alpha = seamAlpha(info);
      // Blit onto every currently visible mount sharing this active spec key.
      for (const cand of mounts.values()) {
        if (cand.visible && cand.host.isConnected && cand.key === key) {
          blitSource(cand, bitmap, bitmap.width, bitmap.height, alpha);
        }
      }
      bitmap.close();
    },
    (reason: string) => {
      if (gen !== workerGen) return;
      workerInFlight = false;
      workerStageReady = false;
      for (const cand of mounts.values()) {
        if (cand.key === key) cand.host.setAttribute(EMPTY_ATTR, reason || 'no showcase');
      }
    },
  );
  workerGen = gen;
}

function anyVisibleMount(): boolean {
  for (const m of mounts.values()) {
    if (!m.host.isConnected) {
      handleOf(m).dispose();
      continue;
    }
    if (canPlay(m)) return true;
  }
  return false;
}

let settleTimer: number | null = null;

function earliestSettleRemainingMs(now: number): number | null {
  let best: number | null = null;
  for (const m of mounts.values()) {
    if (!canPlay(m)) continue;
    const rem = Math.max(0, SETTLE_MS - (now - m.shownAt));
    if (best === null || rem < best) best = rem;
  }
  return best;
}

function loop(now: number): void {
  raf = 0;
  if (settleTimer !== null) { window.clearTimeout(settleTimer); settleTimer = null; }
  if (!anyVisibleMount()) {
    if (playing !== null) stopPlayback();
    scheduleIdle();
    return;
  }
  cancelIdle();
  const dt = Math.min(100, last ? now - last : 0);
  last = now;
  const m = activeMount(now);
  if (!m) {
    const waitMs = earliestSettleRemainingMs(now);
    if (waitMs !== null) {
      settleTimer = window.setTimeout(() => { settleTimer = null; wake(); }, Math.max(4, Math.ceil(waitMs)));
    }
    return;
  }
  if (!engine) { bootEngine(); return; }
  raf = requestAnimationFrame(loop);

  // ---- Off-thread Worker path (zero main-thread World/Renderer work) --------
  if (workerClient) {
    if (playing !== m.key) {
      startWorkerStage(m);
      return;
    }
    const dims = targetWorkerRenderDims(m);
    if (dims.w > workerRenderW || dims.h > workerRenderH) {
      workerRenderW = dims.w;
      workerRenderH = dims.h;
      workerClient.resize(dims.w, dims.h);
    }
    if (!workerStageReady || workerInFlight) return;
    const step = 1000 / SHOWCASE_CFG.fps;
    acc += dt;
    if (acc >= step) {
      const steps = Math.min(2, Math.floor(acc / step));
      acc -= steps * step;
      if (acc > step) acc = 0;
      workerInFlight = true;
      workerClient.requestNextFrame(workerGen, steps * step);
    }
    return;
  }

  // ---- Synchronous fallback path (only if Workers/OffscreenCanvas absent) ---
  if (playing !== m.key) {
    const info = engine.play(m.spec);
    acc = 0; phase = null;
    if (!info) { m.host.setAttribute(EMPTY_ATTR, engine.why ?? 'no showcase'); playing = null; return; }
    playing = m.key;
  }
  const step = 1000 / SHOWCASE_CFG.fps;
  acc += dt;
  let steps = 0;
  while (acc >= step && steps < 2) {
    const info = engine.frame(step);
    acc -= step; steps++;
    if (!info) { m.host.setAttribute(EMPTY_ATTR, engine.why ?? 'stopped'); playing = null; return; }
    phase = info;
  }
  if (acc > step) acc = 0;
  if (!phase || !steps) return;
  blitSource(m, engine.canvas, engine.canvas.width, engine.canvas.height, seamAlpha(phase));
}

function wake(): void {
  if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
}

function scheduleIdle(): void {
  if (idleTimer !== null || !frame) return;
  const waitSec = workerClient ? WORKER_IDLE_DISPOSE_SEC : SHOWCASE_CFG.idleDisposeSec;
  idleTimer = window.setTimeout(() => {
    idleTimer = null;
    if (!anyVisibleMount()) disposeEngine();
  }, waitSec * 1000);
}

function cancelIdle(): void {
  if (idleTimer !== null) { window.clearTimeout(idleTimer); idleTimer = null; }
}

// ---- mounts ----------------------------------------------------------------

/** Turn an element into a live showcase of `spec` (the element's own CSS
 *  decides its size; the showcase fills it). */
export function mountSkillShowcase(host: HTMLElement, spec: ShowcaseSpec): SkillShowcaseHandle {
  const existing = mounts.get(host);
  if (existing) { handleOf(existing).update(spec); return handleOf(existing); }
  injectStyle();
  host.classList.add('skill-showcase');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' })!;
  const m: Mount = {
    host, canvas, ctx, spec, key: specKey(spec), visible: false, shownAt: 0, resizeRaf: 0,
    io: new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      const vis = e.isIntersecting && e.intersectionRatio >= SHOWCASE_VISIBILITY;
      if (vis && !m.visible) m.shownAt = performance.now();
      m.visible = vis;
      if (vis) wake();
    }, { threshold: SHOWCASE_VISIBILITY }),
    ro: new ResizeObserver((entries) => {
      const rect = entries[entries.length - 1]?.contentRect;
      const cw = rect ? rect.width : 0;
      const ch = rect ? rect.height : 0;
      if (m.resizeRaf) cancelAnimationFrame(m.resizeRaf);
      m.resizeRaf = requestAnimationFrame(() => {
        m.resizeRaf = 0;
        if (!canvas.isConnected) return;
        const rw = cw > 0 ? cw : host.clientWidth;
        const rh = ch > 0 ? ch : host.clientHeight;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.min(SHOWCASE_CFG.render.w, Math.round(rw * dpr));
        const h = Math.min(SHOWCASE_CFG.render.h, Math.round(rh * dpr));
        if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
      });
    }),
  };
  m.io.observe(host);
  m.ro.observe(host);
  mounts.set(host, m);
  return handleOf(m);
}

function handleOf(m: Mount): SkillShowcaseHandle {
  return {
    element: m.host,
    update(spec: ShowcaseSpec): void {
      const key = specKey(spec);
      if (key === m.key) return;
      m.spec = spec; m.key = key; m.shownAt = performance.now();
      m.host.removeAttribute('data-showcase-ready');
      m.host.removeAttribute(EMPTY_ATTR);
      if (m.canvas.width && m.canvas.height) m.ctx.clearRect(0, 0, m.canvas.width, m.canvas.height);
      wake();
    },
    dispose(): void {
      if (m.resizeRaf) { cancelAnimationFrame(m.resizeRaf); m.resizeRaf = 0; }
      m.io.disconnect(); m.ro.disconnect();
      m.canvas.width = 0; m.canvas.height = 0;
      m.canvas.remove();
      mounts.delete(m.host);
      if (playing === m.key) {
        let stillUsed = false;
        for (const x of mounts.values()) { if (x.key === m.key) { stillUsed = true; break; } }
        if (!stillUsed) stopPlayback();
      }
    },
  };
}

// ---- the declarative door --------------------------------------------------

let installed = false;

/** Watch `root` for data-skill-showcase elements: mount on arrival, follow
 *  attribute changes, dispose on removal. Call once at boot. */
export function installSkillShowcases(root: HTMLElement = document.body): void {
  if (installed || !SHOWCASE_CFG.enabled) return;
  installed = true;
  injectStyle();
  (window as unknown as { __skillShowcases?: object }).__skillShowcases = { stats: skillShowcaseStats, prewarm: prewarmSkillShowcases };
  const sel = `[${SHOWCASE_ATTR}]`;
  const adopt = (el: HTMLElement): void => {
    const spec = specOf(el);
    if (spec) mountSkillShowcase(el, spec);
  };
  root.querySelectorAll<HTMLElement>(sel).forEach(adopt);
  const relevantSubtree = (n: Node): n is HTMLElement =>
    n instanceof HTMLElement &&
    !(n instanceof SVGElement) &&
    n.id !== 'hotbar-tooltip' &&
    n.id !== 'passive-tree' &&
    n.id !== 'world-map' &&
    n.id !== 'world-map-svg' &&
    !n.classList.contains('st-svg') &&
    !n.classList.contains('map-body') &&
    !n.classList.contains('skill-tree') &&
    !n.classList.contains('dnd-ghost') &&
    !n.classList.contains('bag-landing') &&
    !n.classList.contains('tree-viewport') &&
    !n.classList.contains('rune-field') &&
    !n.classList.contains('rune-field-mote') &&
    !n.classList.contains('inv-frame-chrome') &&
    !n.classList.contains('inv-heading-ornament') &&
    !n.classList.contains('inv-ribbon-inset');
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.target instanceof SVGElement) continue;
      if (r.type === 'attributes') {
        const el = r.target as HTMLElement;
        const m = mounts.get(el), spec = specOf(el);
        if (m && spec) handleOf(m).update(spec);
        else if (!m && spec) adopt(el);
        else if (m && !spec) handleOf(m).dispose();
        continue;
      }
      r.addedNodes.forEach(n => {
        if (!n.isConnected || !relevantSubtree(n)) return;
        if (n.matches(sel)) adopt(n);
        n.querySelectorAll<HTMLElement>(sel).forEach(adopt);
      });
      if (mounts.size > 0 && r.removedNodes.length > 0) {
        for (const [el, m] of mounts) {
          if (!el.isConnected) handleOf(m).dispose();
        }
      }
    }
  }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: [SHOWCASE_ATTR, LEVEL_ATTR, SUPPORTS_ATTR] });
}

// ---- the one rule set every surface shares ---------------------------------

let styled = false;
function injectStyle(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.dataset.owner = 'skill-showcase';
  s.textContent =
    '.skill-showcase{position:relative;display:block;width:var(--skill-showcase-w,100%);max-width:100%;aspect-ratio:16/9;'
    + 'overflow:hidden;border-radius:3px;background:radial-gradient(ellipse at 50% 55%,#161b24 0%,#0b0e13 80%);contain:strict;isolation:isolate;}'
    + '.skill-showcase>canvas{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity 140ms ease-out;}'
    + '.skill-showcase[data-showcase-ready]>canvas{opacity:1;}'
    + '@media (prefers-reduced-motion:reduce){.skill-showcase>canvas{transition:none;}}'
    + `.skill-showcase[${EMPTY_ATTR}]{display:none;}`;
  document.head.appendChild(s);
}
