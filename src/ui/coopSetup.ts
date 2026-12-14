// ---------------------------------------------------------------------------
// UNIFIED 1–4 PLAYER CO-OP HUB & IN-RUN PARTY MANAGER
//
// Serves both:
//   • Front Screen Co-op Hub (`mode: 'front'`) — replaces the 1-player-only
//     online dialog with a unified 1–4 local seat configurator (PC Hybrid
//     KB+M + 1–3 controllers, or Steam Deck / Console 2–4 controllers) PLUS
//     Online Host (with local couch party!) and Online Join ("Join a Game").
//   • In-Run / Mu Party Manager (`mode: 'inrun'`) — hot drop-in / drop-out
//     for Players 2–4, live P1 KB+M ⇄ Controller switching, physical pad
//     Ignore/Enable toggles, and per-seat controller feel & bind overrides.
// ---------------------------------------------------------------------------

import {
  detectedPadsSummary, PAD_BUTTON_ORDER, padButtonDown, padCode, padDisplay,
  padHorizontalNav, padIdAt, setPadSlotIgnored, type DetectedPadSummary, type PadButton,
} from '../core/gamepad';
import { CLASSES, type ClassDef } from '../data/classes';
import {
  COUCH_CFG, couchBerthFor, couchPlayerInfo, type SeatProfileId,
} from '../data/couch';
import type { World } from '../engine/world';
import { isClassUnlocked, type Account } from '../meta/account';
import type { CharacterSave } from '../meta/character';
import { DEFAULT_MODE_ID, modeById, type RosterEntry } from '../meta/modes';
import {
  ensureSeatProfile, resolveSeatInvertMove, resolveSeatPadBinds,
  resolveSeatPadOptions, type PadActionId, type Settings,
} from '../meta/settings';
import {
  resolveGuestChoices, type GuestCharacterPick, type GuestChoiceOption,
  type LocalSeatRoster, type StagedGuestSpec,
} from '../net/localRoster';
import { esc } from './dom';
import type { LobbyCallbacks } from './lobby';
import { UI_SCALE_CFG } from './uiScale';
import { Z_LADDER } from './zorder';

const STYLE_ID = 'coop-setup-styles';

export type P1StartChoice =
  | { kind: 'continue'; save: CharacterSave; title: string; sub: string; color: string; modeId: string; charId?: string }
  | { kind: 'roster'; entry: RosterEntry; title: string; sub: string; color: string; modeId: string; charId: string }
  | { kind: 'class'; cls: ClassDef; title: string; sub: string; color: string; modeId: string }
  | { kind: 'mu'; title: string; sub: string; color: string; modeId: string };

export interface OnlineHostHandle {
  invite: string;
  accept: (response: string) => Promise<void>;
  newInvite: () => Promise<string>;
  peerCount?: () => number;
}

export interface OnlineLobbyHooks extends Omit<LobbyCallbacks, 'onClose' | 'host'> {
  host: (classId: string) => Promise<OnlineHostHandle>;
  getActiveHost?: () => OnlineHostHandle | null;
  hostCurrentRun?: () => Promise<OnlineHostHandle>;
}

export interface CoopSetupDeps {
  getWorld: () => World;
  getAccount: () => Account;
  getSettings: () => Settings;
  saveSettings: () => void;
  getContinueSave: () => CharacterSave | null;
  roster: LocalSeatRoster<unknown>;
  isRunning: () => boolean;
  /** Front-screen launchers: start/continue with P1 + any staged local guests. */
  onLaunchLocal: (p1: P1StartChoice, staged: StagedGuestSpec[]) => void;
  /** In-run actions: mint a newly claimed guest seat or save-and-remove an existing one. */
  onJoinInRun: (spec: StagedGuestSpec) => void;
  onLeaveInRun: (seatId: string) => void;
  /** WebRTC signaling hooks (front-screen + live mid-run host management). */
  getOnlineCallbacks?: () => OnlineLobbyHooks;
  onOpenChange?: (open: boolean) => void;
}

interface PendingGuestCard {
  padIdx: number;
  padId: string | null;
  choiceKey: string;
}

interface BindCaptureState {
  playerNum: 1 | 2 | 3 | 4;
  profileKey: SeatProfileId;
  padIdx: number;
  action: PadActionId;
}

const QUICK_BIND_ROWS: ReadonlyArray<{ action: PadActionId; label: string }> = [
  { action: 'skillSlot0', label: 'Primary' },
  { action: 'skillSlot1', label: 'Secondary' },
  { action: 'skillSlot2', label: 'Slot 3' },
  { action: 'skillSlot3', label: 'Slot 4' },
  { action: 'pickup', label: 'Pickup' },
  { action: 'panelInv', label: 'Bag' },
  { action: 'panelTree', label: 'Passives' },
  { action: 'panelChar', label: 'Sheet' },
];

export function installCoopSetupStyles(): void {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = `
.coop-hub-overlay {
  position: fixed;
  inset: 0;
  z-index: ${Z_LADDER.cover};
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(6, 5, 10, 0.86);
  font: 13px Verdana, sans-serif;
  box-sizing: border-box;
}
.coop-hub-panel {
  width: 780px;
  min-width: 0;
  max-width: calc(92vw / var(${UI_SCALE_CFG.cssVar}, 1));
  max-height: calc(88dvh / var(${UI_SCALE_CFG.cssVar}, 1));
  overflow-y: auto;
  overflow-x: hidden;
  overflow-wrap: anywhere;
  border-width: 1px;
  border-style: solid;
  padding: 14px 16px;
  box-sizing: border-box;
}
.coop-hub-panel *, .coop-hub-panel *::before, .coop-hub-panel *::after {
  box-sizing: border-box;
  min-width: 0;
}
.coop-hub-panel button, .coop-hub-panel textarea {
  max-width: 100%;
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
  font-family: Verdana, sans-serif;
}
.coop-hub-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 8px 0 10px;
}
.coop-btn {
  background: var(--inv-control-fill, #171421);
  color: var(--inv-text, #e8d44a);
  border: 1px solid var(--inv-edge, #524666);
  border-radius: 5px;
  padding: 6px 11px;
  font-size: 12px;
  line-height: 1.25;
  cursor: var(--cursor-point, pointer);
}
.coop-btn[data-active="true"] {
  background: #28213a;
  border-color: #e8c252;
  color: #fff3b8;
  font-weight: bold;
}
.coop-btn-primary {
  background: #2a2414;
  border-color: #e8c252;
  color: #ffe88a;
  font-weight: bold;
}
.coop-btn-danger {
  color: #e2a2a2;
  border-color: #6a3f48;
}
.coop-btn-sm {
  padding: 4px 8px;
  font-size: 11px;
}
.coop-btn:disabled {
  opacity: 0.48;
  cursor: var(--cursor-default, default);
}
.coop-sub {
  color: #9f98b3;
  font-size: 11px;
  line-height: 1.4;
}
.coop-pads-box {
  background: rgba(14, 12, 22, 0.85);
  border: 1px solid #352e47;
  border-radius: 6px;
  padding: 8px 10px;
  margin-bottom: 10px;
}
.coop-pads-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.coop-pad-chip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 5px;
  background: #14111e;
  border: 1px solid #3c3450;
  font-size: 11px;
  color: #dcd6ea;
  max-width: 100%;
}
.coop-pad-chip[data-active="true"] {
  border-color: #8ee27a;
  box-shadow: 0 0 6px rgba(126, 224, 104, 0.28);
}
.coop-pad-chip[data-ignored="true"] {
  opacity: 0.56;
}
.coop-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4e4763;
  flex: 0 0 auto;
}
.coop-dot[data-on="true"] {
  background: #7ee268;
  box-shadow: 0 0 6px #7ee268;
}
.coop-seats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr));
  gap: 8px;
  margin-bottom: 10px;
}
.coop-seat-card {
  background: #120f1b;
  border: 1px solid #3a334e;
  border-radius: 6px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.coop-seat-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.coop-badge {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: bold;
  color: #0d0b12;
}
.coop-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.coop-cycler {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  background: #191526;
  border: 1px solid #352d49;
  border-radius: 5px;
  padding: 6px 7px;
}
.coop-cycler-main {
  flex: 1 1 90px;
  min-width: 0;
}
.coop-gear-drawer {
  border-top: 1px solid #2e2740;
  padding-top: 6px;
  margin-top: 2px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.coop-textarea {
  width: 100%;
  max-width: 100%;
  height: 74px;
  margin-top: 5px;
  background: #0e0c16;
  color: #e6e0f2;
  border: 1px solid var(--inv-edge, #3a3450);
  border-radius: 5px;
  padding: 6px;
  font: 11px monospace;
  resize: vertical;
}
.coop-class-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 6px 0 8px;
}
`;
  document.head.appendChild(el);
}

export class CoopSetupController {
  private overlay: HTMLDivElement | null = null;
  private navEl: HTMLDivElement | null = null;
  private localStageEl: HTMLDivElement | null = null;
  private onlineStageEl: HTMLDivElement | null = null;
  private statusEl: HTMLDivElement | null = null;

  private mode: 'front' | 'inrun' = 'front';
  private tab: 'local' | 'online-host' | 'online-join' = 'local';
  private p1AwaitingPad = false;
  private p1ChoiceIdx = 0;
  private pendingGuests = new Map<2 | 3 | 4, PendingGuestCard>();
  private openGear = new Set<1 | 2 | 3 | 4>();
  private capturingBind: BindCaptureState | null = null;

  private prevDown = new Map<string, boolean>();
  private navCooldown = new Map<number, number>();
  private lastNavDir = new Map<number, -1 | 0 | 1>();
  private pointerDownDepth = 0;
  private lastLocalSig = '';
  private lastNavSig = '';
  private onlineSelectedClassId = '';
  private onlineClassLocked = false;

  constructor(private readonly deps: CoopSetupDeps) {}

  get open(): boolean { return this.overlay !== null; }

  openFront(): void {
    this.openWithMode('front');
  }

  openInRun(): void {
    this.openWithMode('inrun');
  }

  close = (): void => {
    if (!this.overlay) return;
    this.capturingBind = null;
    this.p1AwaitingPad = false;
    this.pointerDownDepth = 0;
    const el = this.overlay;
    this.overlay = null;
    this.navEl = null;
    this.localStageEl = null;
    this.onlineStageEl = null;
    this.statusEl = null;
    this.lastLocalSig = '';
    this.lastNavSig = '';
    el.remove();
    // If closing front-screen Co-op Hub without launching and 0 guests are live,
    // restore P1's solo auto-roam unless P1 already has guests seated.
    if (this.mode === 'front' && !this.deps.isRunning() && !this.deps.roster.active && this.deps.roster.stagedGuests.length === 0) {
      this.deps.roster.setP1Auto();
    }
    this.deps.onOpenChange?.(false);
  };

  private openWithMode(mode: 'front' | 'inrun'): void {
    installCoopSetupStyles();
    if (this.overlay) this.close();

    this.mode = mode;
    this.tab = 'local';
    this.p1AwaitingPad = false;
    this.capturingBind = null;
    this.openGear.clear();
    this.pendingGuests.clear();
    this.lastLocalSig = '';
    this.lastNavSig = '';
    this.onlineClassLocked = false;

    const roster = this.deps.roster;
    const pads = detectedPadsSummary().filter(p => !p.ignored && p.shadowOf === null);

    if (mode === 'front') {
      // Seed pendingGuests from any already-staged guests
      for (const s of roster.stagedGuests) {
        this.pendingGuests.set(s.playerNum, {
          padIdx: s.padIdx,
          padId: s.padId,
          choiceKey: this.keyForPick(s.pick),
        });
      }
      // Smart out-of-the-box P1 device selection:
      //  - 0 or 1 controller awake and P1 didn't explicitly pin a pad → P1 on KB+M so the
      //    single controller can immediately press Ⓐ to claim Player 2 (PC Hybrid ready!).
      //  - ≥2 controllers awake (Steam Deck / Console couch mode) and P1's pad spoke last →
      //    lock P1 to that active pad, leaving the remaining controllers free for P2–P4!
      if (roster.p1Mode === 'auto') {
        const heroSlot = this.activeHeroPadSlot();
        if (pads.length >= 2 && heroSlot !== null && !this.isPadClaimedByPending(heroSlot)) {
          roster.setP1Pad(heroSlot);
        } else {
          roster.setP1KeyboardMouse();
        }
      }
      this.p1ChoiceIdx = 0;
    } else {
      // In-run: ensure P1 has an explicit mode preview while managing the party,
      // or preserve P1's active lock if guests are already seated.
      if (roster.p1Mode === 'auto') {
        const heroSlot = this.activeHeroPadSlot();
        if (pads.length >= 2 && heroSlot !== null) {
          roster.setP1Pad(heroSlot);
        } else {
          roster.setP1KeyboardMouse();
        }
      }
    }

    // Snapshot currently held pad buttons so the button press that opened this
    // screen never immediately claims or triggers a seat action on frame 1.
    this.snapshotHeldButtons();

    const unlocked = this.unlockedClasses();
    this.onlineSelectedClassId = unlocked[0]?.id ?? CLASSES[0].id;

    const overlay = document.createElement('div');
    overlay.className = `${UI_SCALE_CFG.markerClass} coop-hub-overlay`;
    overlay.addEventListener('pointerdown', () => { this.pointerDownDepth++; }, true);
    const releasePtr = (): void => {
      if (this.pointerDownDepth > 0) this.pointerDownDepth--;
    };
    overlay.addEventListener('pointerup', releasePtr, true);
    overlay.addEventListener('pointercancel', releasePtr, true);

    const panel = document.createElement('div');
    panel.className = 'interface-dialog coop-hub-panel';

    // Direct <h2> child — required by front-screen-ui.cjs (__frontLobbyPanel reads h2.parentElement).
    const title = document.createElement('h2');
    title.textContent = mode === 'front' ? 'Co-op (Beta)' : 'Local Co-op Party';
    Object.assign(title.style, { margin: '0 0 4px', color: '#e8d44a', fontSize: '18px' });

    const lead = document.createElement('div');
    lead.className = 'coop-sub';
    lead.textContent = mode === 'front'
      ? 'Play 1–4 players on one screen (Keyboard & Mouse + Controllers, or up to 4 Controllers on Steam Deck / PC), or connect online via invite code.'
      : 'Drop players in or out live, swap Player 1 between Keyboard & Mouse and Controller, or tune each player’s controls.';

    const navEl = document.createElement('div');
    navEl.className = 'coop-hub-nav';

    const localStageEl = document.createElement('div');
    const onlineStageEl = document.createElement('div');
    onlineStageEl.style.display = 'none';

    const statusEl = document.createElement('div');
    Object.assign(statusEl.style, {
      marginTop: '8px', minHeight: '16px', color: '#86d668', fontSize: '12px',
    });

    panel.append(title, lead, navEl, localStageEl, onlineStageEl, statusEl);
    overlay.append(panel);
    document.body.append(overlay);

    this.overlay = overlay;
    this.navEl = navEl;
    this.localStageEl = localStageEl;
    this.onlineStageEl = onlineStageEl;
    this.statusEl = statusEl;

    localStageEl.addEventListener('click', this.handleLocalClick);

    this.renderNav();
    this.renderLocalStage(true);
    this.deps.onOpenChange?.(true);
  }

  private say(msg: string, ok = true): void {
    if (!this.statusEl) return;
    this.statusEl.textContent = msg;
    this.statusEl.style.color = ok ? '#86d668' : '#e48888';
  }

  private activeHeroPadSlot(): number | null {
    // Check if any non-ignored, non-shadow pad is currently active
    const pads = detectedPadsSummary();
    for (const p of pads) {
      if (!p.ignored && p.shadowOf === null && p.activeNow) return p.index;
    }
    return null;
  }

  private unlockedClasses(): ClassDef[] {
    const acc = this.deps.getAccount();
    const list = CLASSES.filter(c => isClassUnlocked(acc, c.id));
    return list.length ? list : [...CLASSES];
  }

  private p1FrontChoices(): P1StartChoice[] {
    const acc = this.deps.getAccount();
    const out: P1StartChoice[] = [];
    const cont = this.deps.getContinueSave();
    if (cont) {
      const cls = CLASSES.find(c => c.id === cont.classId);
      const mode = modeById(cont.modeId);
      out.push({
        kind: 'continue',
        save: cont,
        title: `Continue: ${cont.name || cls?.name || 'Hero'} (Lv ${cont.level})`,
        sub: `${cls?.name ?? cont.classId} · Resume saved ${mode.name} world`,
        color: cls?.color ?? '#e8c252',
        modeId: mode.id,
        charId: cont.charId,
      });
    }
    for (const r of acc.roster) {
      if (r.fallen) continue;
      const cls = CLASSES.find(c => c.id === r.classId);
      const mode = modeById(r.modeId);
      out.push({
        kind: 'roster',
        entry: r,
        title: `Vessel: ${r.name} (Lv ${r.level})`,
        sub: `${cls?.name ?? r.classId} · ${mode.name} Covenant`,
        color: mode.color,
        modeId: mode.id,
        charId: r.charId,
      });
    }
    for (const cls of this.unlockedClasses()) {
      out.push({
        kind: 'class',
        cls,
        title: `New Run: ${cls.name}`,
        sub: cls.description,
        color: cls.color,
        modeId: DEFAULT_MODE_ID,
      });
    }
    out.push({
      kind: 'mu',
      title: 'Wake in Mu Together',
      sub: 'Enter the hub between lives and choose P1’s vessel in the world',
      color: '#b8a9d8',
      modeId: DEFAULT_MODE_ID,
    });
    return out;
  }

  private currentP1Choice(): P1StartChoice {
    const list = this.p1FrontChoices();
    if (!list.length) {
      return {
        kind: 'class', cls: CLASSES[0], title: CLASSES[0].name,
        sub: CLASSES[0].description, color: CLASSES[0].color, modeId: DEFAULT_MODE_ID,
      };
    }
    const idx = ((this.p1ChoiceIdx % list.length) + list.length) % list.length;
    this.p1ChoiceIdx = idx;
    return list[idx];
  }

  private effectiveModeId(): string {
    if (this.mode === 'inrun') {
      return this.deps.getWorld().meta.modeId ?? DEFAULT_MODE_ID;
    }
    return this.currentP1Choice().modeId;
  }

  private guestChoicesFor(playerNum: 2 | 3 | 4): GuestChoiceOption[] {
    const occupied = new Set<string>();
    let reservedNew = 0;

    if (this.mode === 'inrun') {
      const w = this.deps.getWorld();
      if (w.meta.charId) occupied.add(w.meta.charId);
      for (const g of this.deps.roster.guests.values()) {
        const s = w.seats.find(st => st.id === g.seatId);
        if (s?.meta.charId) occupied.add(s.meta.charId);
      }
    } else {
      const p1 = this.currentP1Choice();
      if (p1.kind === 'continue' && p1.charId) occupied.add(p1.charId);
      if (p1.kind === 'roster') occupied.add(p1.charId);
    }

    for (const [n, card] of this.pendingGuests) {
      if (n === playerNum) continue;
      if (card.choiceKey.startsWith('vessel:')) occupied.add(card.choiceKey.slice('vessel:'.length));
      if (card.choiceKey.startsWith('newVessel:')) reservedNew++;
    }

    return resolveGuestChoices(this.deps.getAccount(), this.effectiveModeId(), occupied, reservedNew);
  }

  private resolvedPendingChoice(playerNum: 2 | 3 | 4, card: PendingGuestCard): GuestChoiceOption {
    const opts = this.guestChoicesFor(playerNum);
    const hit = opts.find(o => o.key === card.choiceKey);
    if (hit) return hit;
    // Pick a distinct default class offset per player number so P2, P3, P4 start varied!
    const fallback = opts[(playerNum - 1) % Math.max(1, opts.length)] ?? opts[0];
    card.choiceKey = fallback.key;
    return fallback;
  }

  private keyForPick(pick: GuestCharacterPick): string {
    if (pick.kind === 'vessel') return 'vessel:' + pick.charId;
    if (pick.kind === 'newVessel') return 'newVessel:' + pick.classId;
    return (pick.companion ? 'companion:' : 'class:') + pick.classId;
  }

  private isPadClaimedByPending(slot: number): boolean {
    for (const c of this.pendingGuests.values()) if (c.padIdx === slot) return true;
    return false;
  }

  private ownerLabelForPad(p: DetectedPadSummary): string {
    if (p.ignored) return 'Ignored';
    if (p.shadowOf !== null) return `Steam Input Twin (#${p.shadowOf + 1})`;
    const roster = this.deps.roster;
    if (roster.p1Mode === 'pad' && roster.p1PadIdx === p.index) return 'Player 1';
    for (const g of roster.guests.values()) {
      if (g.padIdx === p.index) return `Player ${g.playerNum}`;
    }
    for (const [num, c] of this.pendingGuests) {
      if (c.padIdx === p.index) return `Player ${num}`;
    }
    return 'Unclaimed — Press Ⓐ';
  }

  private isPadClaimedAnywhere(slot: number): boolean {
    const roster = this.deps.roster;
    if (roster.p1Mode === 'pad' && roster.p1PadIdx === slot) return true;
    for (const g of roster.guests.values()) if (g.padIdx === slot) return true;
    for (const c of this.pendingGuests.values()) if (c.padIdx === slot) return true;
    return false;
  }

  private nextOpenGuestSlot(): (2 | 3 | 4) | null {
    const taken = new Set<number>();
    if (this.mode === 'inrun') {
      for (const g of this.deps.roster.guests.values()) taken.add(g.playerNum);
    }
    for (const n of this.pendingGuests.keys()) taken.add(n);
    for (const n of [2, 3, 4] as const) {
      if (!taken.has(n) && n <= COUCH_CFG.join.maxLocal) return n;
    }
    return null;
  }

  private snapshotHeldButtons(): void {
    this.prevDown.clear();
    const pads = detectedPadsSummary();
    for (const p of pads) {
      for (const b of PAD_BUTTON_ORDER) {
        if (padButtonDown(p.index, b)) this.prevDown.set(`${p.index}:${b}`, true);
      }
    }
  }

  private justPressedOnSlot(slot: number, btn: PadButton): boolean {
    const key = `${slot}:${btn}`;
    const down = padButtonDown(slot, btn);
    const was = this.prevDown.get(key) ?? false;
    this.prevDown.set(key, down);
    return down && !was;
  }

  /** Poll all connected controllers once per frame while the overlay is open. */
  tick(dt = 1 / 60): void {
    if (!this.overlay) return;
    if (this.tab !== 'local') return;

    const pads = detectedPadsSummary();
    const connectedSet = new Set(pads.map(p => p.index));
    const roster = this.deps.roster;

    // Migrate any seat claimed on a raw slot whose Steam Input virtual twin arrived 1 frame later
    for (const p of pads) {
      if (p.shadowOf === null) continue;
      const pri = p.shadowOf;
      if (roster.p1Mode === 'pad' && roster.p1PadIdx === p.index && !this.isPadClaimedByPending(pri) && !roster.guestPadSet().has(pri)) {
        roster.setP1Pad(pri, roster.p1Pinned);
      }
      for (const [, card] of this.pendingGuests) {
        if (card.padIdx === p.index && !this.isPadClaimedAnywhere(pri)) {
          card.padIdx = pri;
          card.padId = padIdAt(pri);
          this.syncStagedGuests();
        }
      }
    }

    // Drop pending claims whose physical pad disconnected
    for (const [num, card] of [...this.pendingGuests.entries()]) {
      if (!connectedSet.has(card.padIdx)) {
        this.pendingGuests.delete(num);
        this.say(`Player ${num}’s controller disconnected.`, false);
      }
    }

    // 1. Seat-scoped pad button capture (rebinding a specific player's controller!)
    if (this.capturingBind) {
      const cap = this.capturingBind;
      for (const b of PAD_BUTTON_ORDER) {
        if (b === 'start') continue; // START stays hardwired Escape
        if (this.justPressedOnSlot(cap.padIdx, b)) {
          const code = padCode(b);
          this.applySeatBind(cap.profileKey, cap.action, code);
          this.capturingBind = null;
          this.say(`Bound ${couchPlayerInfo(cap.playerNum).label} ${cap.action} → ${padDisplay(code)}.`);
          this.renderLocalStage(true);
          return;
        }
      }
      this.renderLocalStage(false);
      return;
    }

    // 2. Scan each non-ignored, non-shadow hardware pad for claims, D-pad/LB/RB cycling, confirm/unclaim
    for (const p of pads) {
      if (p.ignored || p.shadowOf !== null) continue;
      const slot = p.index;

      const aEdge = this.justPressedOnSlot(slot, 'a');
      const bEdge = this.justPressedOnSlot(slot, 'b');
      const startEdge = this.justPressedOnSlot(slot, 'start');
      const lbEdge = this.justPressedOnSlot(slot, 'lb');
      const rbEdge = this.justPressedOnSlot(slot, 'rb');

      const navDir = padHorizontalNav(slot);
      const prevDir = this.lastNavDir.get(slot) ?? 0;
      let cd = Math.max(0, (this.navCooldown.get(slot) ?? 0) - dt);
      let stepDir: -1 | 0 | 1 = 0;
      if (lbEdge) stepDir = -1;
      else if (rbEdge) stepDir = 1;
      else if (navDir !== 0 && (navDir !== prevDir || cd <= 0)) {
        stepDir = navDir;
        cd = prevDir === 0 ? 0.26 : 0.16;
      } else if (navDir === 0) {
        cd = 0;
      }
      this.lastNavDir.set(slot, navDir);
      this.navCooldown.set(slot, cd);

      // Is this pad waiting to be claimed by P1?
      if (this.p1AwaitingPad && aEdge && !this.isPadClaimedByPending(slot) && !roster.guestPadSet().has(slot)) {
        roster.setP1Pad(slot, true);
        this.p1AwaitingPad = false;
        this.say(`Player 1 locked to Controller #${slot + 1} (${p.shortName}).`);
        continue;
      }

      // Is this pad owned by P1?
      if (roster.p1Mode === 'pad' && roster.p1PadIdx === slot) {
        if (this.mode === 'front' && stepDir !== 0) {
          this.cycleP1Choice(stepDir);
        }
        if (this.mode === 'front' && startEdge && this.pendingGuests.size > 0) {
          this.launchFrontLocal();
          return;
        }
        continue;
      }

      // Is this pad already an active in-run guest?
      let activeGuestSeat: string | null = null;
      for (const g of roster.guests.values()) {
        if (g.padIdx === slot) { activeGuestSeat = g.seatId; break; }
      }
      if (activeGuestSeat) continue;

      // Is this pad a pending/staged guest card?
      let pendingNum: (2 | 3 | 4) | null = null;
      for (const [num, c] of this.pendingGuests) {
        if (c.padIdx === slot) { pendingNum = num; break; }
      }

      if (pendingNum !== null) {
        if (stepDir !== 0) {
          this.cycleGuestChoice(pendingNum, stepDir);
        }
        if (bEdge) {
          this.pendingGuests.delete(pendingNum);
          this.syncStagedGuests();
          this.say(`Player ${pendingNum} unclaimed Controller #${slot + 1}.`);
          continue;
        }
        if (this.mode === 'inrun' && aEdge) {
          this.confirmInRunJoin(pendingNum);
          return;
        }
        if (this.mode === 'front' && startEdge) {
          this.launchFrontLocal();
          return;
        }
        continue;
      }

      // Otherwise this pad is UNCLAIMED! Pressing Ⓐ claims the next free seat!
      if (aEdge) {
        const nextNum = this.nextOpenGuestSlot();
        if (nextNum !== null) {
          this.claimGuestPad(nextNum, slot);
        }
      }
    }

    if (this.pointerDownDepth === 0) {
      this.renderLocalStage(false);
    }
  }

  private claimGuestPad(playerNum: 2 | 3 | 4, padIdx: number): void {
    const roster = this.deps.roster;
    if (roster.p1Mode === 'pad' && roster.p1PadIdx === padIdx) {
      roster.setP1KeyboardMouse(true);
    }
    const card: PendingGuestCard = {
      padIdx,
      padId: padIdAt(padIdx),
      choiceKey: '',
    };
    this.pendingGuests.set(playerNum, card);
    this.resolvedPendingChoice(playerNum, card);
    this.syncStagedGuests();
    this.say(
      this.mode === 'inrun'
        ? `Player ${playerNum} claimed Controller #${padIdx + 1} — use ◀/▶ to pick hero, then press Ⓐ to join!`
        : `Player ${playerNum} claimed Controller #${padIdx + 1} — use ◀/▶ to pick hero!`,
    );
    this.renderLocalStage(true);
  }

  private cycleP1Choice(delta: -1 | 1): void {
    const list = this.p1FrontChoices();
    if (!list.length) return;
    this.p1ChoiceIdx = (this.p1ChoiceIdx + delta + list.length) % list.length;
    this.syncStagedGuests();
    this.renderLocalStage(true);
  }

  private cycleGuestChoice(playerNum: 2 | 3 | 4, delta: -1 | 1): void {
    const card = this.pendingGuests.get(playerNum);
    if (!card) return;
    const opts = this.guestChoicesFor(playerNum);
    if (!opts.length) return;
    const curIdx = Math.max(0, opts.findIndex(o => o.key === card.choiceKey));
    const next = opts[(curIdx + delta + opts.length) % opts.length];
    card.choiceKey = next.key;
    this.syncStagedGuests();
    this.renderLocalStage(true);
  }

  private syncStagedGuests(): void {
    if (this.mode !== 'front') return;
    const specs: StagedGuestSpec[] = [];
    for (const num of [2, 3, 4] as const) {
      const card = this.pendingGuests.get(num);
      if (!card) continue;
      const opt = this.resolvedPendingChoice(num, card);
      specs.push({
        playerNum: num,
        padIdx: card.padIdx,
        padId: card.padId,
        pick: opt.pick,
      });
    }
    this.deps.roster.stagedGuests = specs;
  }

  private confirmInRunJoin(playerNum: 2 | 3 | 4): void {
    const card = this.pendingGuests.get(playerNum);
    if (!card) return;
    const opt = this.resolvedPendingChoice(playerNum, card);
    this.pendingGuests.delete(playerNum);
    this.deps.onJoinInRun({
      playerNum,
      padIdx: card.padIdx,
      padId: card.padId,
      pick: opt.pick,
    });
    this.say(`${couchPlayerInfo(playerNum).title} joined as ${opt.title}!`);
    // If no other pending claims remain and we just dropped in a player, keep open
    // if more unclaimed pads are awake so P3/P4 can press Ⓐ right away, or re-render cleanly.
    const remainingUnclaimed = detectedPadsSummary().some(
      p => !p.ignored && p.shadowOf === null && !this.isPadClaimedAnywhere(p.index),
    );
    if (!remainingUnclaimed && this.pendingGuests.size === 0) {
      this.close();
      return;
    }
    this.renderLocalStage(true);
  }

  private launchFrontLocal(): void {
    this.syncStagedGuests();
    const p1 = this.currentP1Choice();
    const staged = [...this.deps.roster.stagedGuests];
    // Pin P1's explicit device choice if any guests are staged; if solo (0 guests)
    // and P1 didn't lock a specific pad, restore auto-roam for classic 1P parity.
    if (staged.length > 0) {
      this.deps.roster.p1Pinned = true;
    } else if (this.deps.roster.p1Mode === 'kbm') {
      this.deps.roster.setP1Auto();
    }
    const overlay = this.overlay;
    this.overlay = null;
    overlay?.remove();
    this.deps.onOpenChange?.(false);
    this.deps.onLaunchLocal(p1, staged);
  }

  private applySeatBind(profileKey: SeatProfileId, action: PadActionId, code: string): void {
    const s = this.deps.getSettings();
    const current = resolveSeatPadBinds(s, profileKey);
    const prof = ensureSeatProfile(s, profileKey);
    const binds = (prof.padBinds ??= {});
    const prevCode = current[action];
    // Swap-on-conflict within THIS player's resolved profile so two slots never collide unintentionally
    for (const [k, v] of Object.entries(current) as Array<[PadActionId, string]>) {
      if (k !== action && v === code) {
        binds[k] = prevCode;
      }
    }
    binds[action] = code;
    this.deps.saveSettings();
  }

  private renderNav(): void {
    if (!this.navEl) return;
    const sig = `${this.mode}:${this.tab}`;
    if (sig === this.lastNavSig) return;
    this.lastNavSig = sig;
    this.navEl.innerHTML = '';

    const addBtn = (label: string, onClick: () => void, opts?: { active?: boolean; back?: boolean; danger?: boolean }): HTMLButtonElement => {
      const b = document.createElement('button');
      b.className = 'coop-btn' + (opts?.danger ? ' coop-btn-danger' : '');
      b.textContent = label;
      if (opts?.active) b.dataset.active = 'true';
      if (opts?.back) b.dataset.frontBack = '';
      b.addEventListener('click', onClick);
      this.navEl!.append(b);
      return b;
    };

    if (this.mode === 'front') {
      addBtn('Local Party', () => this.switchTab('local'), { active: this.tab === 'local' });
      addBtn('Host Online', () => this.switchTab('online-host'), { active: this.tab === 'online-host' });
      // Exact label 'Join a Game' preserved for front-screen-ui.cjs regression suite
      addBtn('Join a Game', () => this.switchTab('online-join'), { active: this.tab === 'online-join' });
      addBtn('Close', this.close, { back: true, danger: true });
    } else {
      addBtn('Local Party', () => this.switchTab('local'), { active: this.tab === 'local' });
      if (this.deps.getOnlineCallbacks) {
        addBtn('Host Online', () => this.switchTab('online-host'), { active: this.tab === 'online-host' });
      }
      addBtn('Done', this.close, { back: true, danger: true });
    }
  }

  private switchTab(next: 'local' | 'online-host' | 'online-join'): void {
    if (this.tab === next) return;
    this.tab = next;
    this.capturingBind = null;
    this.p1AwaitingPad = false;
    this.say('');
    this.renderNav();
    if (!this.localStageEl || !this.onlineStageEl) return;
    if (next === 'local') {
      this.onlineStageEl.innerHTML = '';
      this.onlineStageEl.style.display = 'none';
      this.localStageEl.style.display = 'block';
      this.renderLocalStage(true);
    } else {
      this.syncStagedGuests();
      this.localStageEl.innerHTML = '';
      this.lastLocalSig = '';
      this.localStageEl.style.display = 'none';
      this.onlineStageEl.style.display = 'block';
      this.buildOnlineStage(next);
    }
  }

  private renderLocalStage(force: boolean): void {
    if (!this.localStageEl || this.tab !== 'local') return;
    const pads = detectedPadsSummary();
    const roster = this.deps.roster;
    const settings = this.deps.getSettings();
    const world = this.deps.getWorld();

    const padHtml = pads.length === 0
      ? `<div class="coop-sub" style="margin-top:4px">No controllers awake yet — press any button on a controller to wake it up.</div>`
      : `<div class="coop-pads-list">${pads.map(p => {
        const owner = this.ownerLabelForPad(p);
        return `<div class="coop-pad-chip" data-active="${p.activeNow && !p.ignored}" data-ignored="${p.ignored}">
          <span class="coop-dot" data-on="${p.activeNow && !p.ignored}"></span>
          <strong>#${p.index + 1}</strong>
          <span>${esc(p.shortName)}</span>
          <span class="coop-sub">· ${esc(owner)}</span>
          <button class="coop-btn coop-btn-sm" data-pad-ignore="${p.index}">${p.ignored ? 'Enable' : 'Ignore'}</button>
        </div>`;
      }).join('')}</div>`;

    const totalPlayers = 1 + (this.mode === 'inrun' ? roster.guests.size : 0) + this.pendingGuests.size;
    const cardsHtml: string[] = [
      this.renderP1Card(pads, totalPlayers, settings, world),
      this.renderGuestCard(2, pads, totalPlayers, settings, world),
      this.renderGuestCard(3, pads, totalPlayers, settings, world),
      this.renderGuestCard(4, pads, totalPlayers, settings, world),
    ];

    let footerHtml = '';
    if (this.mode === 'front') {
      const partyCount = 1 + this.pendingGuests.size;
      const launchLabel = partyCount > 1
        ? `Start Local Co-op (${partyCount} Players)`
        : 'Start Run (1 Player)';
      footerHtml = `<div class="coop-row" style="justify-content:space-between;margin-top:4px">
        <div class="coop-row">
          <button class="coop-btn coop-btn-primary" data-launch-local="1">${esc(launchLabel)}</button>
          ${partyCount > 1 ? `<button class="coop-btn" data-host-with-party="1">Host Online + Local Party</button>` : ''}
        </div>
        <div class="coop-sub">${partyCount > 1 ? 'Tip: Press MENU/START on any claimed controller to launch.' : 'Press Ⓐ on a controller to add Players 2–4.'}</div>
      </div>`;
    }

    const html = `
      <div class="coop-pads-box">
        <div style="font-weight:bold;color:#d6cef0;font-size:12px">Controllers (${pads.filter(p => !p.ignored && p.shadowOf === null).length} active)</div>
        ${padHtml}
      </div>
      <div class="coop-seats-grid">${cardsHtml.join('')}</div>
      ${footerHtml}
    `;

    if (!force && html === this.lastLocalSig) return;
    this.lastLocalSig = html;
    this.localStageEl.innerHTML = html;
  }

  private renderP1Card(
    pads: DetectedPadSummary[],
    totalPlayers: number,
    settings: Settings,
    world: World,
  ): string {
    const info = couchPlayerInfo(1);
    const roster = this.deps.roster;
    const berth = couchBerthFor(1, Math.max(1, totalPlayers));
    const onKbm = roster.p1Mode !== 'pad';
    const freePads = pads.filter(p =>
      !p.ignored && p.shadowOf === null
      && !this.isPadClaimedByPending(p.index)
      && !roster.guestPadSet().has(p.index));

    const padLabel = roster.p1Mode === 'pad'
      ? (roster.p1PadIdx !== null && roster.p1PadIdx >= 0
        ? `Pad #${roster.p1PadIdx + 1}`
        : 'Pad Disconnected')
      : 'Controller';

    const deviceRow = `<div class="coop-row">
      <button class="coop-btn coop-btn-sm" data-p1-kbm="1" data-active="${onKbm}">Keyboard &amp; Mouse</button>
      ${freePads.map(p => `<button class="coop-btn coop-btn-sm" data-p1-pad="${p.index}" data-active="${roster.p1Mode === 'pad' && roster.p1PadIdx === p.index}">Pad #${p.index + 1}</button>`).join('')}
      ${freePads.length === 0 ? `<button class="coop-btn coop-btn-sm" data-p1-await-pad="1" data-active="${this.p1AwaitingPad}">${this.p1AwaitingPad ? 'Press Ⓐ on Pad…' : esc(padLabel)}</button>` : ''}
    </div>`;

    let heroBlock = '';
    if (this.mode === 'front') {
      const p1 = this.currentP1Choice();
      heroBlock = `<div class="coop-cycler">
        <button class="coop-btn coop-btn-sm" data-p1-cycle="-1" aria-label="Previous Player 1 hero">◀</button>
        <div class="coop-cycler-main">
          <div style="font-weight:bold;color:${p1.color};font-size:12px">${esc(p1.title)}</div>
          <div class="coop-sub">${esc(p1.sub)}</div>
        </div>
        <button class="coop-btn coop-btn-sm" data-p1-cycle="1" aria-label="Next Player 1 hero">▶</button>
      </div>`;
    } else {
      const cls = world.meta.classDef;
      const mode = modeById(world.meta.modeId);
      heroBlock = `<div class="coop-cycler">
        <div class="coop-cycler-main">
          <div style="font-weight:bold;color:${cls.color};font-size:12px">${esc(world.meta.name || cls.name)} · Lv ${world.player?.level ?? 1}</div>
          <div class="coop-sub">${esc(cls.name)} · ${esc(mode.name)} · HUD ${esc(berth)}</div>
        </div>
      </div>`;
    }

    const p1PadIdx = roster.p1Mode === 'pad' && roster.p1PadIdx !== null && roster.p1PadIdx >= 0 ? roster.p1PadIdx : null;
    const gearToggle = `<div class="coop-row">
      <button class="coop-btn coop-btn-sm" data-toggle-gear="1">${this.openGear.has(1) ? 'Hide Controls' : 'Controls & Binds'}</button>
    </div>`;

    return `<div class="coop-seat-card" style="border-color:${info.color}88">
      <div class="coop-seat-head">
        <span style="font-weight:bold;color:${info.color}">${esc(info.title)} (Host)</span>
        <span class="coop-badge" style="background:${info.color}">${onKbm ? 'KB+M' : esc(padLabel)}</span>
      </div>
      ${deviceRow}
      ${heroBlock}
      ${gearToggle}
      ${this.openGear.has(1) ? this.renderGearDrawer(1, 'p1', p1PadIdx, settings) : ''}
    </div>`;
  }

  private renderGuestCard(
    playerNum: 2 | 3 | 4,
    pads: DetectedPadSummary[],
    totalPlayers: number,
    settings: Settings,
    world: World,
  ): string {
    const info = couchPlayerInfo(playerNum);
    const roster = this.deps.roster;
    const berth = couchBerthFor(playerNum, Math.max(2, totalPlayers));

    // Case A: Already seated in the active run!
    if (this.mode === 'inrun') {
      let seated: { seatId: string; padIdx: number } | null = null;
      for (const g of roster.guests.values()) {
        if (g.playerNum === playerNum) { seated = { seatId: g.seatId, padIdx: g.padIdx }; break; }
      }
      if (seated) {
        const seat = world.seats.find(s => s.id === seated!.seatId);
        const cls = seat?.meta.classDef ?? CLASSES[0];
        const lvl = seat ? world.seatHero(seat).level : 1;
        const padStatus = seated.padIdx >= 0 ? `Pad #${seated.padIdx + 1}` : 'Pad Lost';
        return `<div class="coop-seat-card" style="border-color:${info.color}">
          <div class="coop-seat-head">
            <span style="font-weight:bold;color:${info.color}">${esc(info.title)}</span>
            <span class="coop-badge" style="background:${info.color}">${esc(padStatus)}</span>
          </div>
          <div class="coop-cycler">
            <div class="coop-cycler-main">
              <div style="font-weight:bold;color:${cls.color};font-size:12px">${esc(seat?.meta.name || cls.name)} · Lv ${lvl}</div>
              <div class="coop-sub">${esc(cls.name)} · In Run · HUD ${esc(berth)}</div>
            </div>
          </div>
          <div class="coop-row">
            <button class="coop-btn coop-btn-sm" data-toggle-gear="${playerNum}">${this.openGear.has(playerNum) ? 'Hide Controls' : 'Controls & Binds'}</button>
            <button class="coop-btn coop-btn-sm coop-btn-danger" data-leave-seat="${esc(seated.seatId)}">Save &amp; Leave</button>
          </div>
          ${this.openGear.has(playerNum) ? this.renderGearDrawer(playerNum, info.profileKey, seated.padIdx >= 0 ? seated.padIdx : null, settings) : ''}
        </div>`;
      }
    }

    // Case B: Claimed pending / staged guest!
    const pending = this.pendingGuests.get(playerNum);
    if (pending) {
      const opt = this.resolvedPendingChoice(playerNum, pending);
      const padSummary = pads.find(p => p.index === pending.padIdx);
      return `<div class="coop-seat-card" style="border-color:${info.color}">
        <div class="coop-seat-head">
          <span style="font-weight:bold;color:${info.color}">${esc(info.title)}</span>
          <span class="coop-badge" style="background:${info.color}">Pad #${pending.padIdx + 1} · ${esc(opt.badge)}</span>
        </div>
        <div class="coop-sub">${esc(padSummary?.shortName ?? 'Controller')} · D-Pad / LB·RB picks hero</div>
        <div class="coop-cycler">
          <button class="coop-btn coop-btn-sm" data-guest-cycle="${playerNum}:-1" aria-label="Previous Player ${playerNum} hero">◀</button>
          <div class="coop-cycler-main">
            <div style="font-weight:bold;color:${opt.color};font-size:12px">${esc(opt.title)}</div>
            <div class="coop-sub">${esc(opt.sub)}</div>
          </div>
          <button class="coop-btn coop-btn-sm" data-guest-cycle="${playerNum}:1" aria-label="Next Player ${playerNum} hero">▶</button>
        </div>
        <div class="coop-row">
          ${this.mode === 'inrun' ? `<button class="coop-btn coop-btn-sm coop-btn-primary" data-guest-join="${playerNum}">Join Run (Ⓐ)</button>` : ''}
          <button class="coop-btn coop-btn-sm" data-toggle-gear="${playerNum}">${this.openGear.has(playerNum) ? 'Hide Controls' : 'Controls & Binds'}</button>
          <button class="coop-btn coop-btn-sm coop-btn-danger" data-guest-unclaim="${playerNum}">Unclaim (Ⓑ)</button>
        </div>
        ${this.openGear.has(playerNum) ? this.renderGearDrawer(playerNum, info.profileKey, pending.padIdx, settings) : ''}
      </div>`;
    }

    // Case C: Unclaimed open guest slot!
    const unclaimedPads = pads.filter(p => !p.ignored && p.shadowOf === null && !this.isPadClaimedAnywhere(p.index));
    return `<div class="coop-seat-card" style="opacity:0.86">
      <div class="coop-seat-head">
        <span style="font-weight:bold;color:${info.color}">${esc(info.title)}</span>
        <span class="coop-sub">Open Slot</span>
      </div>
      <div class="coop-sub">Press <strong>Ⓐ</strong> on an unclaimed controller to join as ${esc(info.title)}.</div>
      ${unclaimedPads.length ? `<div class="coop-row">${unclaimedPads.map(p =>
        `<button class="coop-btn coop-btn-sm" data-claim-pad="${playerNum}:${p.index}">Use Pad #${p.index + 1}</button>`,
      ).join('')}</div>` : ''}
    </div>`;
  }

  private renderGearDrawer(
    playerNum: 1 | 2 | 3 | 4,
    profileKey: SeatProfileId,
    padIdx: number | null,
    settings: Settings,
  ): string {
    const po = resolveSeatPadOptions(settings, profileKey);
    const inv = resolveSeatInvertMove(settings, profileKey);
    const binds = resolveSeatPadBinds(settings, profileKey);
    const assistPct = Math.round(po.aimAssist * 100);

    const bindButtons = QUICK_BIND_ROWS.map(row => {
      const isCap = this.capturingBind?.profileKey === profileKey && this.capturingBind.action === row.action;
      const glyph = isCap ? 'Press button…' : padDisplay(binds[row.action]);
      return `<button class="coop-btn coop-btn-sm" data-seat-bind="${playerNum}:${profileKey}:${padIdx ?? -1}:${row.action}" ${padIdx === null ? 'disabled' : ''} data-active="${isCap}">${esc(row.label)}: ${esc(glyph)}</button>`;
    }).join('');

    return `<div class="coop-gear-drawer">
      <div class="coop-row">
        <button class="coop-btn coop-btn-sm" data-seat-southpaw="${profileKey}" data-active="${po.swapSticks}">Southpaw: ${po.swapSticks ? 'ON' : 'OFF'}</button>
        <button class="coop-btn coop-btn-sm" data-seat-invert="${profileKey}" data-active="${inv}">Invert Move: ${inv ? 'ON' : 'OFF'}</button>
        <button class="coop-btn coop-btn-sm" data-seat-assist="${profileKey}">Aim Assist: ${assistPct}%</button>
        <button class="coop-btn coop-btn-sm coop-btn-danger" data-seat-reset="${profileKey}">Reset</button>
      </div>
      <div class="coop-sub">${padIdx !== null ? `Click an action, then press a button on Pad #${padIdx + 1}:` : 'Assign a controller to customize pad buttons:'}</div>
      <div class="coop-row">${bindButtons}</div>
    </div>`;
  }

  private handleLocalClick = (ev: MouseEvent): void => {
    const btn = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>('button');
    if (!btn || btn.disabled) return;
    const d = btn.dataset;
    const roster = this.deps.roster;
    const settings = this.deps.getSettings();

    if (d.padIgnore !== undefined) {
      const slot = Number(d.padIgnore);
      const cur = detectedPadsSummary().find(p => p.index === slot);
      const nextIgnored = !(cur?.ignored ?? false);
      setPadSlotIgnored(slot, nextIgnored);
      if (nextIgnored) {
        if (roster.p1Mode === 'pad' && roster.p1PadIdx === slot) roster.setP1KeyboardMouse(true);
        for (const [num, c] of [...this.pendingGuests.entries()]) {
          if (c.padIdx === slot) this.pendingGuests.delete(num);
        }
        this.syncStagedGuests();
      }
      this.renderLocalStage(true);
      return;
    }

    if (d.p1Kbm !== undefined) {
      this.p1AwaitingPad = false;
      roster.setP1KeyboardMouse(true);
      this.say('Player 1 set to Keyboard & Mouse — all controllers are free for Players 2–4.');
      this.renderLocalStage(true);
      return;
    }

    if (d.p1Pad !== undefined) {
      const slot = Number(d.p1Pad);
      this.p1AwaitingPad = false;
      if (roster.setP1Pad(slot, true)) {
        this.say(`Player 1 locked to Controller #${slot + 1}.`);
      }
      this.renderLocalStage(true);
      return;
    }

    if (d.p1AwaitPad !== undefined) {
      this.p1AwaitingPad = !this.p1AwaitingPad;
      if (this.p1AwaitingPad) this.say('Press Ⓐ on the controller Player 1 wants to use.');
      this.renderLocalStage(true);
      return;
    }

    if (d.p1Cycle !== undefined) {
      this.cycleP1Choice(Number(d.p1Cycle) < 0 ? -1 : 1);
      return;
    }

    if (d.claimPad !== undefined) {
      const [numStr, slotStr] = d.claimPad.split(':');
      const num = Number(numStr) as 2 | 3 | 4;
      const slot = Number(slotStr);
      this.claimGuestPad(num, slot);
      return;
    }

    if (d.guestCycle !== undefined) {
      const [numStr, dirStr] = d.guestCycle.split(':');
      this.cycleGuestChoice(Number(numStr) as 2 | 3 | 4, Number(dirStr) < 0 ? -1 : 1);
      return;
    }

    if (d.guestUnclaim !== undefined) {
      const num = Number(d.guestUnclaim) as 2 | 3 | 4;
      this.pendingGuests.delete(num);
      this.syncStagedGuests();
      this.renderLocalStage(true);
      return;
    }

    if (d.guestJoin !== undefined) {
      this.confirmInRunJoin(Number(d.guestJoin) as 2 | 3 | 4);
      return;
    }

    if (d.leaveSeat !== undefined) {
      this.deps.onLeaveInRun(d.leaveSeat);
      this.say('Saved guest and released seat.');
      this.renderLocalStage(true);
      return;
    }

    if (d.toggleGear !== undefined) {
      const num = Number(d.toggleGear) as 1 | 2 | 3 | 4;
      if (this.openGear.has(num)) this.openGear.delete(num);
      else this.openGear.add(num);
      this.capturingBind = null;
      this.renderLocalStage(true);
      return;
    }

    if (d.seatSouthpaw !== undefined) {
      const key = d.seatSouthpaw as SeatProfileId;
      const cur = resolveSeatPadOptions(settings, key).swapSticks;
      const prof = ensureSeatProfile(settings, key);
      (prof.pad ??= {}).swapSticks = !cur;
      this.deps.saveSettings();
      this.renderLocalStage(true);
      return;
    }

    if (d.seatInvert !== undefined) {
      const key = d.seatInvert as SeatProfileId;
      const cur = resolveSeatInvertMove(settings, key);
      ensureSeatProfile(settings, key).invertMove = !cur;
      this.deps.saveSettings();
      this.renderLocalStage(true);
      return;
    }

    if (d.seatAssist !== undefined) {
      const key = d.seatAssist as SeatProfileId;
      const cur = resolveSeatPadOptions(settings, key).aimAssist;
      const next = cur >= 0.9 ? 0 : cur < 0.4 ? 0.5 : 1;
      const prof = ensureSeatProfile(settings, key);
      (prof.pad ??= {}).aimAssist = next;
      this.deps.saveSettings();
      this.renderLocalStage(true);
      return;
    }

    if (d.seatReset !== undefined) {
      const key = d.seatReset as SeatProfileId;
      delete settings.seatProfiles[key];
      this.deps.saveSettings();
      this.capturingBind = null;
      this.say(`Reset ${key.toUpperCase()} controls to default profile.`);
      this.renderLocalStage(true);
      return;
    }

    if (d.seatBind !== undefined) {
      const [numStr, keyStr, padStr, actStr] = d.seatBind.split(':');
      const padIdx = Number(padStr);
      if (padIdx < 0) return;
      this.capturingBind = {
        playerNum: Number(numStr) as 1 | 2 | 3 | 4,
        profileKey: keyStr as SeatProfileId,
        padIdx,
        action: actStr as PadActionId,
      };
      this.snapshotHeldButtons();
      this.say(`Press a button on Controller #${padIdx + 1} for ${actStr}…`);
      this.renderLocalStage(true);
      return;
    }

    if (d.launchLocal !== undefined) {
      this.launchFrontLocal();
      return;
    }

    if (d.hostWithParty !== undefined) {
      this.syncStagedGuests();
      this.switchTab('online-host');
    }
  };

  // --- ONLINE WEBRTC HOST / JOIN STAGES -------------------------------------

  private buildOnlineStage(kind: 'online-host' | 'online-join'): void {
    const stage = this.onlineStageEl;
    const online = this.deps.getOnlineCallbacks?.();
    if (!stage || !online) return;
    stage.innerHTML = '';
    this.onlineClassLocked = false;

    const h = (tag: string, text?: string): HTMLElement => {
      const e = document.createElement(tag);
      if (text) e.textContent = text;
      return e;
    };
    const mkBtn = (label: string, primary = false): HTMLButtonElement => {
      const b = document.createElement('button');
      b.className = 'coop-btn' + (primary ? ' coop-btn-primary' : '');
      b.textContent = label;
      return b;
    };
    const mkBox = (placeholder: string, ro = false): HTMLTextAreaElement => {
      const t = document.createElement('textarea');
      t.className = 'coop-textarea';
      t.placeholder = placeholder;
      t.readOnly = ro;
      return t;
    };
    const mkCopyBtn = (src: HTMLTextAreaElement, label = 'Copy'): HTMLButtonElement => {
      const b = mkBtn(label);
      b.addEventListener('click', () => {
        src.select();
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(src.value).catch(() => {
            try { document.execCommand('copy'); } catch { /* ignore */ }
          });
        } else {
          try { document.execCommand('copy'); } catch { /* ignore */ }
        }
        b.textContent = 'Copied!';
        setTimeout(() => { b.textContent = label; }, 1200);
      });
      return b;
    };

    const renderInviteControls = (wireBox: HTMLElement, handle: OnlineHostHandle): void => {
      wireBox.innerHTML = '';
      const peersNow = handle.peerCount ? handle.peerCount() : 0;
      if (peersNow > 0) {
        const pNote = h('div', `Online peers connected: ${peersNow}`);
        pNote.className = 'coop-sub';
        pNote.style.color = '#8fe074';
        pNote.style.marginBottom = '6px';
        wireBox.append(pNote);
      }
      wireBox.append(h('div', '1) Send this INVITE code to your friend:'));
      const inv = mkBox('', true);
      inv.value = handle.invite;
      wireBox.append(inv);
      const copyRow = document.createElement('div');
      copyRow.className = 'coop-row';
      copyRow.style.margin = '6px 0';
      const freshBtn = mkBtn('New Invite Code');
      freshBtn.addEventListener('click', async () => {
        freshBtn.disabled = true;
        try {
          inv.value = await handle.newInvite();
          this.say('Minted a fresh invite code for your next friend.');
        } catch (e) {
          this.say('Could not mint invite: ' + String(e), false);
        } finally {
          freshBtn.disabled = false;
        }
      });
      copyRow.append(mkCopyBtn(inv, 'Copy invite'), freshBtn);
      wireBox.append(copyRow);

      wireBox.append(h('div', '2) Paste your friend’s RESPONSE code here, then Connect:'));
      const resp = mkBox('paste your friend’s response…');
      wireBox.append(resp);
      const connRow = document.createElement('div');
      connRow.className = 'coop-row';
      connRow.style.marginTop = '6px';
      const conn = mkBtn('Connect Friend', true);
      connRow.append(conn);
      wireBox.append(connRow);

      conn.addEventListener('click', async () => {
        if (!resp.value.trim()) { this.say('Paste the response first.', false); return; }
        this.say('Connecting…');
        try {
          await handle.accept(resp.value.trim());
          resp.value = '';
          inv.value = await handle.newInvite();
          this.say('Friend connected! A fresh invite is ready above for another friend.');
        } catch (e) {
          this.say('Connect failed: ' + String(e), false);
        }
      });
    };

    if (kind === 'online-host') {
      const existingHost = online.getActiveHost?.() ?? null;
      if (existingHost) {
        const wireBox = document.createElement('div');
        stage.append(wireBox);
        renderInviteControls(wireBox, existingHost);
        this.say('Online host active — copy the invite or paste a friend’s response below.');
        return;
      }
      if (this.mode === 'inrun' && online.hostCurrentRun) {
        const couchCount = this.deps.roster.guests.size;
        const info = h('div', couchCount > 0
          ? `Open this live run (with ${couchCount + 1} local players!) to online friends via invite code — zero progress lost.`
          : 'Open your current live run to online friends via invite code without restarting.');
        info.className = 'coop-sub';
        const hostNowBtn = mkBtn('Open Current Run to Online Friends', true);
        const wireBox = document.createElement('div');
        wireBox.style.marginTop = '8px';
        stage.append(info, hostNowBtn, wireBox);
        hostNowBtn.addEventListener('click', async () => {
          hostNowBtn.disabled = true;
          this.say('Opening live run for online friends…');
          try {
            const handle = await online.hostCurrentRun!();
            hostNowBtn.style.display = 'none';
            renderInviteControls(wireBox, handle);
            this.say('Live run is now hosting online! Share the invite code above.');
          } catch (e) {
            hostNowBtn.disabled = false;
            this.say('Host failed: ' + String(e), false);
          }
        });
        return;
      }
    }

    const classLabel = h('div', 'Choose your class:');
    classLabel.className = 'coop-sub';
    const cardWrap = document.createElement('div');
    cardWrap.className = 'coop-class-cards';
    const refreshers: Array<() => void> = [];
    for (const c of online.classes) {
      const card = mkBtn(`${c.name}`);
      card.style.borderColor = c.id === this.onlineSelectedClassId ? c.color : '#3a3450';
      const refresh = (): void => {
        const sel = c.id === this.onlineSelectedClassId;
        card.dataset.active = sel ? 'true' : 'false';
        card.style.borderColor = sel ? c.color : '#3a3450';
        card.disabled = this.onlineClassLocked;
      };
      card.addEventListener('click', () => {
        if (this.onlineClassLocked) return;
        this.onlineSelectedClassId = c.id;
        refreshers.forEach(r => r());
      });
      refreshers.push(refresh);
      cardWrap.append(card);
    }
    refreshers.forEach(r => r());
    stage.append(classLabel, cardWrap);

    if (kind === 'online-host') {
      const stagedCount = this.deps.roster.stagedGuests.length;
      if (stagedCount > 0) {
        const note = h('div', `Local couch guests staged: ${stagedCount} — they will spawn alongside your online party!`);
        note.className = 'coop-sub';
        note.style.color = '#8fe074';
        note.style.marginBottom = '6px';
        stage.append(note);
      }
      const hostAction = mkBtn('Create Online Session', true);
      const wireBox = document.createElement('div');
      wireBox.style.marginTop = '8px';
      stage.append(hostAction, wireBox);

      hostAction.addEventListener('click', async () => {
        hostAction.disabled = true;
        this.onlineClassLocked = true;
        refreshers.forEach(r => r());
        this.say('Setting up host…');
        try {
          if (this.deps.roster.stagedGuests.length > 0) {
            this.deps.roster.p1Pinned = true;
          }
          const handle = await online.host(this.onlineSelectedClassId);
          renderInviteControls(wireBox, handle);
          this.say('Hosting live — share the invite code above, or close to play (reopen Co-op anytime to connect friends).');
        } catch (e) {
          this.say('Host failed: ' + String(e), false);
          hostAction.disabled = false;
          this.onlineClassLocked = false;
          refreshers.forEach(r => r());
        }
      });
      return;
    }

    // --- ONLINE JOIN ('Join a Game') ---
    stage.append(h('div', '1) Paste the host’s INVITE code here:'));
    const offer = mkBox('paste the host’s invite…');
    stage.append(offer);
    const genRow = document.createElement('div');
    genRow.className = 'coop-row';
    genRow.style.marginTop = '6px';
    const gen = mkBtn('Generate Response', true);
    genRow.append(gen);
    stage.append(genRow);

    const ansWrap = document.createElement('div');
    ansWrap.style.marginTop = '8px';
    stage.append(ansWrap);

    gen.addEventListener('click', async () => {
      if (!offer.value.trim()) { this.say('Paste the invite first.', false); return; }
      gen.disabled = true;
      this.onlineClassLocked = true;
      refreshers.forEach(r => r());
      this.say('Preparing response…');
      try {
        const { answer, connected } = await online.join(offer.value.trim(), this.onlineSelectedClassId);
        ansWrap.innerHTML = '';
        ansWrap.append(h('div', '2) Send this RESPONSE code back to the host:'));
        const ans = mkBox('', true);
        ans.value = answer;
        ansWrap.append(ans);
        const cRow = document.createElement('div');
        cRow.className = 'coop-row';
        cRow.style.marginTop = '6px';
        cRow.append(mkCopyBtn(ans, 'Copy response'));
        ansWrap.append(cRow);
        this.say('Waiting for the host to connect you…');
        connected
          .then(() => {
            this.say('Connected! Entering the host’s world…');
            setTimeout(() => this.close(), 600);
          })
          .catch((e: unknown) => this.say('Connection failed: ' + String(e), false));
      } catch (e) {
        this.say('Failed: ' + String(e), false);
        gen.disabled = false;
        this.onlineClassLocked = false;
        refreshers.forEach(r => r());
      }
    });
  }
}
