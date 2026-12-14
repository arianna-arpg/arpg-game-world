// ---------------------------------------------------------------------------
// LOCAL SEAT ROSTER — explicit 1–4 player local device assignment, hot-swap
// re-binding, per-seat profile wiring, and pre-run party staging.
//
// Keeps src/net/ free of DOM/renderer imports (types only from engine/meta).
//
// Core invariant:
//   • Solo (0 guests, p1Mode === 'auto'): P1's PadState roams stickily across
//     eligible pads (deadzone-gated, shadow-deduped) and merges with KB+M —
//     100% classic solo feel.
//   • Co-op (≥1 guest seated, OR explicit device chosen in Co-op Setup):
//     EVERY local seat locks to its own explicit device:
//       - P1 locks to `'kbm'` (pad disabled for P1; all pads free for P2–P4)
//         OR `'pad'` at `p1PadIdx` (no roaming; unassigned pads ignored).
//       - P2..P4 each own a dedicated `PadState` bound strictly to `g.padIdx`.
//     Unclaimed controllers (e.g. a docked Steam Deck's built-in slot 0) and
//     shadow twins are read by NO ONE.
// ---------------------------------------------------------------------------

import {
  connectedPadIndices, padIdAt, padPool, PadState, type PadTuning,
} from '../core/gamepad';
import {
  COUCH_CFG, couchBerthFor, couchPlayerInfo,
  type CouchBerth, type SeatProfileId,
} from '../data/couch';
import { CLASSES, type ClassDef } from '../data/classes';
import { findRebindSlot, PadSeatInput } from './couch';
import type { Seat, World } from '../engine/world';
import { isClassUnlocked, type Account } from '../meta/account';
import type { CharacterSave } from '../meta/character';
import { modeById, rosterCapacity, rosterOf } from '../meta/modes';
import {
  resolveSeatImprovisedStrike, resolveSeatInvertMove,
  resolveSeatPadBinds, resolveSeatPadOptions, resolveSeatPadTuning,
  type Settings,
} from '../meta/settings';

export type P1DeviceMode = 'auto' | 'kbm' | 'pad';

/** How a joining local guest picks their character (mortal, existing vessel,
 *  newly sworn vessel, or session companion fallback in an immortal run). */
export type GuestCharacterPick =
  | { kind: 'class'; classId: string; companion?: boolean }
  | { kind: 'vessel'; charId: string }
  | { kind: 'newVessel'; classId: string; name?: string };

export interface GuestChoiceOption {
  key: string;
  pick: GuestCharacterPick;
  title: string;
  sub: string;
  color: string;
  badge: string;
}

/** Decoupled lane-aware guest choice resolver (Mortal + Immortal vessels +
 *  newly sworn vessels + always-available Session Companion fallback). */
export function resolveGuestChoices(
  account: Account,
  modeId: string | undefined,
  occupiedCharIds: ReadonlySet<string> = new Set(),
  reservedNewVessels = 0,
): GuestChoiceOption[] {
  const unlockedRaw = CLASSES.filter(c => isClassUnlocked(account, c.id));
  const unlocked = unlockedRaw.length ? unlockedRaw : CLASSES;
  const mode = modeById(modeId);

  if (mode.save !== 'roster') {
    return unlocked.map(c => ({
      key: 'class:' + c.id,
      pick: { kind: 'class', classId: c.id },
      title: c.name,
      sub: c.description,
      color: c.color,
      badge: mode.name,
    }));
  }

  const out: GuestChoiceOption[] = [];

  // 1. Existing unfallen, unoccupied Immortal vessels on this account
  for (const r of account.roster) {
    if (r.modeId !== mode.id || r.fallen || occupiedCharIds.has(r.charId)) continue;
    const cls = CLASSES.find(c => c.id === r.classId);
    out.push({
      key: 'vessel:' + r.charId,
      pick: { kind: 'vessel', charId: r.charId },
      title: `${r.name} — Lv ${r.level}`,
      sub: `${cls?.name ?? r.classId} · Persistent ${mode.name} Vessel`,
      color: mode.color,
      badge: 'Vessel',
    });
  }

  // 2. Swear a brand-new Immortal vessel if a Vault roster slot stands free
  const freeCount = rosterCapacity(account, mode) - (rosterOf(account, mode.id).length + reservedNewVessels);
  if (freeCount > 0) {
    for (const c of unlocked) {
      out.push({
        key: 'newVessel:' + c.id,
        pick: { kind: 'newVessel', classId: c.id },
        title: `Swear ${c.name}`,
        sub: `Creates a persistent ${mode.name} vessel (${freeCount} free slot${freeCount === 1 ? '' : 's'})`,
        color: mode.color,
        badge: 'New Vessel',
      });
    }
  }

  // 3. Session Companion fallback — always available even when vessel slots are full/locked
  for (const c of unlocked) {
    out.push({
      key: 'companion:' + c.id,
      pick: { kind: 'class', classId: c.id, companion: true },
      title: `${c.name} (Companion)`,
      sub: 'Joins immediately for this session — no Vault vessel slot needed',
      color: c.color,
      badge: 'Companion',
    });
  }

  return out;
}

export interface StagedGuestSpec {
  playerNum: 2 | 3 | 4;
  padIdx: number;
  padId: string | null;
  pick: GuestCharacterPick;
}

export interface LocalGuestEntry<TPointer = unknown> {
  seatId: string;
  playerNum: 2 | 3 | 4;
  profileKey: SeatProfileId;
  /** Bound physical pad slot; -1 while disconnected awaiting identity re-bind. */
  padIdx: number;
  padId: string | null;
  lostSeen?: Set<number>;
  gpad: PadState;
  source: PadSeatInput;
  pointer: TPointer;
  vessel?: { slot: number; save: CharacterSave };
}

export class LocalSeatRoster<TPointer = unknown> {
  readonly guests = new Map<string, LocalGuestEntry<TPointer>>();
  private readonly guestPads = new Set<number>();
  private readonly allClaimedPads = new Set<number>();

  p1Mode: P1DeviceMode = 'auto';
  /** P1's bound pad index when p1Mode === 'pad' (-1 while disconnected). */
  p1PadIdx: number | null = null;
  p1PadId: string | null = null;
  private p1LostSeen?: Set<number>;
  /** True when P1's device was explicitly pinned in the Co-op Hub for an upcoming run. */
  p1Pinned = false;

  /** Pre-run party staged in the Front Screen Co-op Hub, consumed when the run starts/resumes. */
  stagedGuests: StagedGuestSpec[] = [];

  /** Monotonic generation counter guarding async vessel loads against stale completions. */
  joinGeneration = 0;
  private seatSerial = 0;

  constructor(
    private readonly heroPad: PadState,
    private readonly getSettings: () => Settings,
  ) {
    // Whenever P1 is in 'auto' mode, still exclude any guest-claimed pads.
    this.heroPad.padExclude = () => (this.guestPads.size ? this.guestPads : null);
  }

  get active(): boolean { return this.guests.size > 0; }

  /** Total local human players currently in the run (1 solo, 2..4 in couch co-op). */
  localPlayerCount(): number { return 1 + this.guests.size; }

  /** Pad slots claimed by guests only. */
  guestPadSet(): ReadonlySet<number> { return this.guestPads; }

  /** Pad slots claimed by ANY local seat (P1 when locked to a pad + all active guests). */
  claimedPadSet(): ReadonlySet<number> {
    this.rebuildClaimedSet();
    return this.allClaimedPads;
  }

  private rebuildClaimedSet(): void {
    this.allClaimedPads.clear();
    if (this.p1Mode === 'pad' && this.p1PadIdx !== null && this.p1PadIdx >= 0) {
      this.allClaimedPads.add(this.p1PadIdx);
    }
    for (const idx of this.guestPads) this.allClaimedPads.add(idx);
  }

  /** True when P1's gameplay/UI should read P1's controller (false when P1 is explicitly on KB+M). */
  p1UsesPad(): boolean { return this.p1Mode !== 'kbm'; }

  /** True when P1's gameplay should read Keyboard & Mouse.
   *  Even when P1 is locked to a pad, allowing keyboard/mouse fallback on P1 is safe
   *  because KB+M is never shared with guests (guests are always gamepads). */
  p1UsesKbm(): boolean { return true; }

  p1PadDisconnected(): boolean {
    return this.p1Mode === 'pad' && this.p1PadIdx === -1;
  }

  /** Lock P1 to Keyboard & Mouse explicitly, freeing any controller P1 held for guests. */
  setP1KeyboardMouse(pin = false): void {
    this.p1Mode = 'kbm';
    this.p1PadIdx = null;
    this.p1PadId = null;
    this.p1LostSeen = undefined;
    if (pin) this.p1Pinned = true;
    this.syncHeroPadBinding();
  }

  /** Lock P1 to a specific physical controller slot (if not owned by a guest). */
  setP1Pad(padIdx: number, pin = false): boolean {
    if (padIdx < 0 || this.guestPads.has(padIdx)) return false;
    this.p1Mode = 'pad';
    this.p1PadIdx = padIdx;
    this.p1PadId = padIdAt(padIdx);
    this.p1LostSeen = undefined;
    if (pin) this.p1Pinned = true;
    this.syncHeroPadBinding();
    return true;
  }

  /** Restore P1 to classic solo auto-roam (KB+M + sticky active pad). */
  setP1Auto(): void {
    this.p1Mode = 'auto';
    this.p1PadIdx = null;
    this.p1PadId = null;
    this.p1LostSeen = undefined;
    this.p1Pinned = false;
    this.syncHeroPadBinding();
  }

  /** Ensure P1 locks onto an explicit device (`'kbm'` or `'pad'`) when co-op starts
   *  so P1 never roams across unclaimed/docked/shadow pads during multi-player play. */
  lockP1ForCoop(newlyClaimedGuestPad?: number): void {
    if (this.p1Mode !== 'auto') {
      if (this.p1Mode === 'pad' && this.p1PadIdx === newlyClaimedGuestPad) {
        this.setP1KeyboardMouse();
      } else {
        this.syncHeroPadBinding();
      }
      return;
    }
    const liveSlot = this.heroPad.sourceIndex;
    if (
      liveSlot !== null
      && liveSlot >= 0
      && liveSlot !== newlyClaimedGuestPad
      && !this.guestPads.has(liveSlot)
      && this.heroPad.activeAtLastPoll()
      && padIdAt(liveSlot) !== null
    ) {
      this.setP1Pad(liveSlot);
    } else {
      this.setP1KeyboardMouse();
    }
  }

  syncHeroPadBinding(): void {
    if (this.p1Mode === 'kbm') {
      this.heroPad.padIndex = null;
      this.heroPad.padPin = 'none';
    } else if (this.p1Mode === 'pad') {
      this.heroPad.padPin = null;
      this.heroPad.padIndex = this.p1PadIdx ?? -1;
    } else {
      this.heroPad.padIndex = null;
      // Leave padPin untouched while a legacy CouchClaimSession is armed.
    }
    this.rebuildClaimedSet();
  }

  /** Lowest open guest player number (2, 3, or 4), or null if 4 players are seated. */
  nextFreePlayerNum(): (2 | 3 | 4) | null {
    const taken = new Set<number>();
    for (const g of this.guests.values()) taken.add(g.playerNum);
    for (const n of [2, 3, 4] as const) {
      if (!taken.has(n) && n <= COUCH_CFG.join.maxLocal) return n;
    }
    return null;
  }

  /** Resolve P1's current screen berth given total local players. */
  p1Berth(): CouchBerth {
    return couchBerthFor(1, this.localPlayerCount());
  }

  /** Recompute every seated player's horizontal flank & 2P/4P screen berth on `world`. */
  recomputeWorldBerths(world: World, onGuestBerth?: (g: LocalGuestEntry<TPointer>, berth: CouchBerth) => void): void {
    const total = this.localPlayerCount();
    for (const g of this.guests.values()) {
      const seat = world.seats.find(s => s.id === g.seatId);
      const berth = couchBerthFor(g.playerNum, total);
      const info = couchPlayerInfo(g.playerNum);
      if (seat?.couch) {
        seat.couch.side = info.side;
        seat.couch.playerNum = g.playerNum;
        seat.couch.berth = berth;
        seat.couch.profileKey = g.profileKey;
      }
      onGuestBerth?.(g, berth);
    }
  }

  /** Mint a live couch guest seat (P2..P4) onto `world`. */
  mintGuestSeat(opts: {
    world: World;
    padIdx: number;
    cls: ClassDef;
    playerNum?: 2 | 3 | 4;
    vessel?: { slot: number; save: CharacterSave };
    suspended: (seatId: string) => boolean;
    makePointer: (seatId: string, playerNum: 2 | 3 | 4, gpad: PadState, tuning: () => PadTuning, berth: CouchBerth) => TPointer;
    onAddPeer?: (info: { id: string; name: string; classId: string }) => void;
  }): { seat: Seat; guest: LocalGuestEntry<TPointer> } | null {
    const num = opts.playerNum ?? this.nextFreePlayerNum();
    if (!num || this.guests.size >= COUCH_CFG.join.maxLocal - 1) return null;
    if (this.guestPads.has(opts.padIdx)) return null;

    this.lockP1ForCoop(opts.padIdx);

    const id = 'c' + (++this.seatSerial);
    const info = couchPlayerInfo(num);
    const profileKey = info.profileKey;
    const tuning = (): PadTuning => resolveSeatPadTuning(this.getSettings(), profileKey);

    opts.onAddPeer?.({ id, name: opts.vessel?.save.name ?? opts.cls.name, classId: opts.cls.id });

    const gpad = new PadState(tuning);
    gpad.padIndex = opts.padIdx;
    // Swallow the confirming Ⓐ hold so entering play never swings immediately.
    gpad.consumeUntilRelease('pad:a');

    const source = new PadSeatInput(gpad, {
      tuning,
      binds: () => resolveSeatPadBinds(this.getSettings(), profileKey),
      assist: () => {
        const po = resolveSeatPadOptions(this.getSettings(), profileKey);
        return { mode: po.assistMode, strength: po.aimAssist };
      },
      improvisedStrike: () => resolveSeatImprovisedStrike(this.getSettings(), profileKey),
      invertMove: () => resolveSeatInvertMove(this.getSettings(), profileKey),
      suspended: () => opts.suspended(id),
    });

    const seat = opts.world.addSeat(id, opts.cls, source, {
      startingCompanions: !opts.vessel,
      startingFlasks: !opts.vessel,
    });

    const nextTotal = this.guests.size + 2;
    const berth = couchBerthFor(num, nextTotal);
    seat.couch = {
      pad: opts.padIdx,
      side: info.side,
      playerNum: num,
      berth,
      profileKey,
    };

    const pointer = opts.makePointer(id, num, gpad, tuning, berth);
    const entry: LocalGuestEntry<TPointer> = {
      seatId: id,
      playerNum: num,
      profileKey,
      padIdx: opts.padIdx,
      padId: padIdAt(opts.padIdx),
      gpad,
      source,
      pointer,
      vessel: opts.vessel,
    };

    this.guests.set(id, entry);
    this.guestPads.add(opts.padIdx);
    this.rebuildClaimedSet();
    this.recomputeWorldBerths(opts.world);
    return { seat, guest: entry };
  }

  /** Remove one guest seat by seatId (does NOT persist — caller saves first). */
  removeGuest(
    seatId: string,
    world: World,
    disposePointer: (p: TPointer) => void,
    onRemovePeer?: (id: string) => void,
    onGuestBerth?: (g: LocalGuestEntry<TPointer>, berth: CouchBerth) => void,
  ): boolean {
    const g = this.guests.get(seatId);
    if (!g) return false;
    this.joinGeneration++;
    world.removeSeat(seatId);
    onRemovePeer?.(seatId);
    disposePointer(g.pointer);
    this.guests.delete(seatId);
    if (g.padIdx >= 0) this.guestPads.delete(g.padIdx);
    if (this.guests.size === 0 && !this.p1Pinned) {
      this.setP1Auto();
    } else {
      this.rebuildClaimedSet();
    }
    this.recomputeWorldBerths(world, onGuestBerth);
    return true;
  }

  /** Clear all seated guests on run teardown / menu exit (caller saves vessels first). */
  resetSession(disposePointer: (p: TPointer) => void, keepStaged = false): void {
    this.joinGeneration++;
    for (const g of this.guests.values()) disposePointer(g.pointer);
    this.guests.clear();
    this.guestPads.clear();
    if (!keepStaged) {
      this.stagedGuests = [];
      this.setP1Auto();
    } else {
      this.syncHeroPadBinding();
    }
  }

  /** Per-frame connection & newcomer identity re-bind sweep for P1 + all guests. */
  sweepPadConnections(world: World): void {
    // 0. Transparently promote any bound raw slot to its Steam Input primary if a late twin paired
    if (this.p1Mode === 'pad' && this.p1PadIdx !== null && this.p1PadIdx >= 0) {
      const pri = padPool.shadowPrimaryOf(this.p1PadIdx);
      if (pri !== null && !this.guestPads.has(pri)) {
        this.setP1Pad(pri, this.p1Pinned);
      }
    }
    for (const g of this.guests.values()) {
      if (g.padIdx >= 0) {
        const pri = padPool.shadowPrimaryOf(g.padIdx);
        if (pri !== null && !this.claimedPadSet().has(pri)) {
          this.guestPads.delete(g.padIdx);
          g.padIdx = pri;
          g.padId = padIdAt(pri);
          g.gpad.padIndex = pri;
          this.guestPads.add(pri);
          const seat = world.seats.find(s => s.id === g.seatId);
          if (seat?.couch) seat.couch.pad = pri;
          this.rebuildClaimedSet();
        }
      }
    }

    // 1. P1 locked pad sweep (when P1 is explicitly bound to a controller in co-op)
    if (this.p1Mode === 'pad' && this.p1PadIdx !== null) {
      const atP1 = this.p1PadIdx >= 0 ? padIdAt(this.p1PadIdx) : null;
      if (atP1 !== null && (this.p1PadId === null || atP1 === this.p1PadId)) {
        this.p1LostSeen = undefined;
      } else {
        if (this.p1PadIdx >= 0) {
          this.p1PadIdx = -1;
          this.heroPad.padIndex = -1;
          this.p1LostSeen = new Set(connectedPadIndices());
          this.rebuildClaimedSet();
        }
        const slot = findRebindSlot(this.p1PadId, this.p1LostSeen ?? new Set(), this.claimedPadSet());
        if (slot !== null) {
          this.p1PadIdx = slot;
          this.heroPad.padIndex = slot;
          this.p1LostSeen = undefined;
          this.rebuildClaimedSet();
        }
      }
    }

    // 2. Guest pad sweeps (P2..P4)
    for (const g of this.guests.values()) {
      const atBound = g.padIdx >= 0 ? padIdAt(g.padIdx) : null;
      if (atBound !== null && (g.padId === null || atBound === g.padId)) {
        g.lostSeen = undefined;
        continue;
      }
      if (g.padIdx >= 0) {
        this.guestPads.delete(g.padIdx);
        g.padIdx = -1;
        g.gpad.padIndex = -1;
        const seat = world.seats.find(s => s.id === g.seatId);
        if (seat?.couch) seat.couch.pad = -1;
        g.lostSeen = new Set(connectedPadIndices());
        this.rebuildClaimedSet();
      }
      const slot = findRebindSlot(g.padId, g.lostSeen ?? new Set(), this.claimedPadSet());
      if (slot !== null) {
        g.padIdx = slot;
        g.gpad.padIndex = slot;
        this.guestPads.add(slot);
        const seat = world.seats.find(s => s.id === g.seatId);
        if (seat?.couch) seat.couch.pad = slot;
        g.lostSeen = undefined;
        this.rebuildClaimedSet();
      }
    }
  }
}
