// ---------------------------------------------------------------------------
// THE COUCH FABRIC — local shared-screen co-op (1–4 local players) as data.
//
// Local co-op guests on the same machine are ordinary engine SEATs
// (engine/world.ts) whose intents come from locked physical gamepads while
// Player 1 locks explicitly to Keyboard+Mouse OR Player 1's own gamepad.
//
//   • intent      — PadSeatInput (net/couch.ts) fills the same PlayerInput
//                   every human/remote/scripted seat fills; LocalSeatRoster
//                   (net/localRoster.ts) locks each seat to one physical
//                   device so unassigned/noisy/shadow pads never cross-talk.
//   • sim         — applyInputs / XP share / free-for-all loot / downed +
//                   revive / party enemy scaling: the multi-seat engine,
//                   verbatim.
//   • camera      — the shared frame widens to hold all local heroes (couchFit
//                   in render/camera.ts) up to a party-scaled stretch cap;
//                   past it THE EDGE LAW holds the runners inside the frame
//                   (world.couchConfine).
//   • UI          — canvas HUD clusters and independent simultaneous per-seat
//                   panels dock to each player's assigned berth (Left/Right
//                   for 2P; 4 corners for 3–4P).
//
// THE SOLO INVARIANT (the fabric's first law): with no couch seats, every
// branch below short-circuits — no state, no draw, no clamp, no overhead.
// Single-player remains byte-identical.
// ---------------------------------------------------------------------------

export type CouchFlank = 'left' | 'right';
export type CouchBerth = 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type SeatProfileId = 'p1' | 'p2' | 'p3' | 'p4';

/** The couch identity riding a guest Seat (Seat.couch). Absent on the local
 *  hero's seat and every non-couch seat — its absence IS the solo invariant. */
export interface CouchSeatTag {
  /** Physical gamepad index (navigator.getGamepads() slot) driving this seat (-1 while disconnected). */
  pad: number;
  /** Which horizontal flank this seat's HUD + panels claim ('left' | 'right'). */
  side: CouchFlank;
  /** 1-based player number on this screen (guests are 2, 3, or 4; P1 is 1). */
  playerNum?: 2 | 3 | 4;
  /** Resolved screen berth for 2-player flanks or 3–4 player quadrants. */
  berth?: CouchBerth;
  /** Per-seat controller settings profile key ('p2' | 'p3' | 'p4'). */
  profileKey?: SeatProfileId;
  /** Roster vessel identity when the guest persists (the immortal lane).
   *  Undefined = a disposable run-scoped hero (mortal lane or session companion). */
  charId?: string;
  /** The vessel's disk slot (meta/modes.ts RosterEntry.slot), when persistent. */
  rosterSlot?: number;
}

export interface CouchPlayerIdentity {
  num: 1 | 2 | 3 | 4;
  profileKey: SeatProfileId;
  label: string;
  title: string;
  color: string;
  side: CouchFlank;
}

export const COUCH_PLAYERS: readonly CouchPlayerIdentity[] = [
  { num: 1, profileKey: 'p1', label: 'P1', title: 'Player 1', color: '#e8c458', side: 'left' },
  { num: 2, profileKey: 'p2', label: 'P2', title: 'Player 2', color: '#4fd6c4', side: 'right' },
  { num: 3, profileKey: 'p3', label: 'P3', title: 'Player 3', color: '#ff8a4c', side: 'left' },
  { num: 4, profileKey: 'p4', label: 'P4', title: 'Player 4', color: '#b58cff', side: 'right' },
] as const;

export function couchPlayerInfo(num: number): CouchPlayerIdentity {
  return COUCH_PLAYERS[Math.max(0, Math.min(COUCH_PLAYERS.length - 1, (num | 0) - 1))];
}

/** Resolve a player's screen berth for HUD clusters and docked panels:
 *  - 2 players: full Left / Right flanks (`P1` Left, `P2` Right)
 *  - 3–4 players: 4 corners (`P1` Bottom-Left, `P2` Bottom-Right, `P3` Top-Left, `P4` Top-Right) */
export function couchBerthFor(playerNum: number, totalLocalPlayers: number): CouchBerth {
  if (totalLocalPlayers <= 2) return playerNum <= 1 ? 'left' : 'right';
  switch (playerNum) {
    case 1: return 'bottom-left';
    case 2: return 'bottom-right';
    case 3: return 'top-left';
    default: return 'top-right';
  }
}

export const COUCH_CFG = {
  join: {
    /** Minimum connected controllers required to open in-run Local Co-op:
     *  1 allows PC Keyboard+Mouse (P1) + 1 Controller (P2) out of the box,
     *  as well as 2–4 pure controllers on Steam Deck / Console. */
    minPads: 1,
    /** Maximum simultaneous local human seats on one shared screen (P1 + up to 3 guests). */
    maxLocal: 4,
    /** The claim button: an unclaimed pad presses this on the setup/join screen to claim a seat. */
    claimButton: 'a' as const,
    /** Immortal-lane vessel capacity threshold when checking for a 2nd dedicated roster slot. */
    immortalSlotsNeeded: 2,
    /** Horizontal flanks by player order: P1 left, P2 right, P3 left, P4 right. */
    sides: ['left', 'right', 'left', 'right'] as ReadonlyArray<CouchFlank>,
  },
  camera: {
    /** World-unit breathing room kept around each hero inside the frame. */
    fitMarginWu: 130,
    /** THE STRETCH CAP (2 players): zoom may widen down to base × 0.72. */
    maxStretch: 0.72,
    /** Wider stretch cap when 3–4 local heroes share the screen so combat stays legible. */
    multiMaxStretch: 0.62,
    /** Zoom smoothing rate (fraction per second toward the fit). */
    zoomLerp: 3.2,
    /** World-unit inset from the frame's edge the EDGE LAW confines couch heroes inside. */
    confineMarginWu: 40,
  },
  hud: {
    /** Screen-px inset (pre-UI-scale) of each side-anchored HUD cluster from its flank. */
    sideInset: 22,
    /** Top-band Y offset (pre-UI-scale) for P3/P4 HUD clusters in 3–4 player mode. */
    topBandY: 52,
  },
  panels: {
    /** Fraction of the viewport width a side-docked panel half may claim. */
    sideWidthFrac: 0.47,
  },
  render: {
    /** Positional veils suspend under shared-screen couch frames so every local player sees clearly. */
    sightVeil: 'off' as 'off' | 'p1',
    roomVeil: 'off' as 'off' | 'p1',
  },
} as const;

/** Camera spec scaled cleanly for 2 vs 3–4 active local heroes. */
export function couchCameraSpec(localHeroCount: number): {
  fitMarginWu: number;
  maxStretch: number;
  confineMarginWu: number;
} {
  return {
    fitMarginWu: COUCH_CFG.camera.fitMarginWu,
    maxStretch: localHeroCount >= 3 ? COUCH_CFG.camera.multiMaxStretch : COUCH_CFG.camera.maxStretch,
    confineMarginWu: COUCH_CFG.camera.confineMarginWu,
  };
}

/** The LIVE minPads read: defaults to 1 (supporting KB+M + 1 pad out of the box),
 *  with optional `?couchpads=N` override for specialized test harnesses. */
export function couchMinPads(): number {
  if (typeof location === 'undefined') return COUCH_CFG.join.minPads;
  const q = new URLSearchParams(location.search).get('couchpads');
  const n = q === null ? NaN : parseInt(q, 10);
  return Number.isFinite(n) ? Math.max(1, n) : COUCH_CFG.join.minPads;
}
