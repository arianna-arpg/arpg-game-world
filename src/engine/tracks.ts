// ---------------------------------------------------------------------------
// THE TRACK FABRIC — moving hazards on authored ways, as pure data.
//
// A TRACK is a polyline lane a hazard RIDER travels forever: the Ascendancy-
// trial buzzsaw, the revolving blade arm, the shuttling spike sled. The fabric
// stands deliberately BESIDE the will-lane (patrol routes, the procession
// cart, duty posts): those are BODIES with minds that abandon their way the
// moment the world interrupts them. A track rider is CLOCKWORK — it cannot be
// blocked, distracted, taunted, or slain, and its position is a PURE FUNCTION
// of the zone clock:
//
//     pose = trackPose(track, world.time, rider.phase)
//
// No integration, no velocity state, no drift — host, every co-op seat, and a
// resumed save all read the same blade at the same millimetre from the same
// synced clock (the projectile form painters' age-clock discipline, promoted
// to a fabric). Determinism is a construction property here, not a test hope.
//
// READABILITY is a first-class contract, three guarantees deep:
//   1. THE LANE IS CARVED — gen-time tracks lay a 'track_groove' way under
//      themselves (the traveled-way roller re-worn), so the path is learnable
//      at a glance before the blade ever arrives.
//   2. THE APPROACH TELEGRAPHS — the render layer strokes a warn arc AHEAD of
//      each rider along its lane, and imminentThreatTo() surfaces the same
//      approach to every dodge-mind: the player's eyes and the AI's read are
//      one truth, sampled from the same pure resolver.
//   3. DRAWN == TESTED — a rider's painter draws exactly the HitShape the
//      contact sweep tests (the hit-surface fabric's doctrine): the saw's
//      toothed disc IS its surface; the flail arm's beam IS its rect.
//
// The PAYLOAD rides the existing hazard vocabulary — typed damage through the
// one mitigation ladder (there is no "true damage"), statuses via
// applyStatus, shoves via pushActor (weight-scaled, impulse-additive, and
// pit-aware: a rider owned by a boss shoving a body over an abyss lip kills
// through the pitfall fabric's forced lane WITH CREDIT, all existing code).
// The same TrackPayload grammar attaches to STATIC doodads via
// DoodadRule.contact — a bumper is a rider that never left home.
//
// This module is a PURE LEAF (the pitfall.ts idiom): geometry, registries,
// and config only. The engine half (contact sweep, payload application,
// threat registration) lives in World.updateTracks; the drawn half in
// render/vis/trackLayer.ts. Docs: docs/engine/tracks.md.
// ---------------------------------------------------------------------------

import type { Vec2 } from '../core/math';
import type { HitShape } from './shapes';
import type { DamageType } from './stats';

// --- config ----------------------------------------------------------------

export const TRACK_CFG = {
  /** Salt for any zone-load stream a theme row may roll on (kept distinct
   *  from every other fabric's salt so lanes can't shift each other). */
  salt: 0x7a4c95,
  /** Default per-body re-hit grace (seconds) when a payload names none. */
  icdSec: 0.9,
  /** Contact sweep cadence (seconds) — the creep/fog dressOccupants beat.
   *  Impulse/damage land at most once per ICD anyway; this bounds the sweep
   *  cost AND the worst-case contact latency (a hit registers at most one
   *  beat after the surface truly crossed the body). */
  applyEvery: 0.05,
  /** THE SWEPT BEAT (precision): between two sweep beats a fast surface can
   *  cross a body entirely (a 520px/s dart clears a torso between 0.05s
   *  samples). The pose is a pure clock function, so the in-between is free:
   *  the sweep sub-samples the beat window so no surface point ever jumps
   *  more than this many px between tested poses — contact lands at the pose
   *  that actually crossed you, never a tunnel, never a phantom. */
  sweepStepPx: 7,
  /** Substep ceiling per rider per beat (cost guard; at speed 600 × 0.05s a
   *  beat is 30px ≈ 5 steps — the ceiling only bites on degenerate dials). */
  sweepStepsMax: 12,
  /** Default warn-arc length (px of lane ahead of the rider) when a rider
   *  names none. The telegraph the player and the dodge-AI both read. */
  warnAhead: 130,
  /** How far ahead (seconds) imminentThreatTo samples a rider's future —
   *  clipped by the dodge kernel's own horizon. */
  threatHorizon: 1.1,
  /** Threat sampling step (seconds) — the future is exact (pure resolver),
   *  this only bounds how finely we ask it. */
  threatStep: 0.22,
  /** Sanity ceiling: riders per zone (validation + ensure guard). Raised
   *  24→40 for the blade lattice (a tiled room of small async rotors is
   *  ~8 hubs × 1-2 arms beside the classic mincers/saws); still a sanity
   *  bound, not a perf budget — the sweep prefilters bodies per lane. */
  maxRidersPerZone: 40,
  /** Landing shove when a payload carries impulse but the victim is already
   *  dead-centre on the rider (degenerate radial) — push along the lane. */
  degenerateDir: 0.0,
  /** THE SHATTER READ (shatter lanes' retire moment): a stone that gives out
   *  on its stamina roll teleports to its cradle by the pure pose law — the
   *  READ at the death point must therefore carry the whole story. Beyond
   *  the standing retire flash: a debris fan of `fragments` smaller bursts
   *  (offsets hashed off the death point — deterministic, no rng draws) and
   *  a drying rubble pock (Doodad.evap: dwell seconds, then contraction at
   *  `rubbleRate` u/s — the transience fabric). Non-shatter completions
   *  keep the modest single flash. */
  shatterFx: { fragments: 5, rubbleDwell: 22, rubbleRate: 7 },
} as const;

// --- payload ---------------------------------------------------------------

/** What touching a hazard DOES — every field optional, every field riding an
 *  existing engine lever. The one grammar shared by track riders and static
 *  contact doodads (DoodadRule.contact). */
export interface TrackPayload {
  /** Typed hit through the one mitigation ladder (mitigateTyped — armor,
   *  resists, the whole defender stack; never evasion/block: you dodge a
   *  buzzsaw with your feet, not your evasion stat). Scales per zone level
   *  like region standDamage. */
  hit?: { base: number; perLevel?: number; type: DamageType };
  /** Status stamped on contact (applyStatus, chance-gated). */
  status?: { id: string; chance?: number };
  /** Shove strength (pushActor — weight-scaled, impulse-additive, pit-aware
   *  through the push integrator's forced lane). Direction per `push`. */
  impulse?: number;
  /** THE SHOVE'S GRAIN: 'radial' (default) pushes away from the surface
   *  center — the boulder bowls, the bumper flings; 'along' pushes in the
   *  lane's TRAVEL direction at the contact pose — the sweeper arm that
   *  CARRIES a body around its route instead of merely wounding it (on a
   *  rotor ring that is the tangent: you are batted ahead of the arm). */
  push?: 'radial' | 'along';
  /** Per-body re-hit grace, seconds (default TRACK_CFG.icdSec). */
  icdSec?: number;
  /** SPEED GATE: only a body ARRIVING at this push-speed or faster feels
   *  the payload (the impale stakes — a careful walker picks through;
   *  anything HURLED through them is shredded). Omit for always-on rows
   *  (saws, bumpers). Read off the body's push velocity — the one honest
   *  speed a displaced body has; self-walked feet are never 'thrown'. */
  minSpeed?: number;
  /** The fog-grant faction grammar: only these factions are touched… */
  factions?: string[];
  /** …or these factions are spared (the Court skates its own lake). */
  notFactions?: string[];
  /** Airborne bodies pass over a ground hazard (default true). */
  sparesAirborne?: boolean;
  /** Dormant un-roused neutrals are PLANTED scenery (default true — the
   *  sentry fabric's spare). */
  sparesDormant?: boolean;
}

// --- riders ----------------------------------------------------------------

/** A registered hazard body that rides tracks. The `kind` names its
 *  DOODAD_VISUALS painter row (the track layer feeds the painter fabric
 *  synthetic doodads — zero renderer switches); the `surface` is its honest
 *  hit shape, posed by the one resolver both the sweep and the painter read. */
export interface TrackRiderDef {
  id: string;
  /** Doodad-kind whose DOODAD_VISUALS entry draws this rider. */
  kind: string;
  /** The honest contact surface. Rects orient per `orient` + `spin`. */
  surface: { kind: 'circle'; r: number } | { kind: 'rect'; hw: number; hh: number };
  /** Rect orientation along the lane: 'lane' = long axis with travel (a
   *  sled), 'radial' = long axis across it (a sweeping arm). Discs ignore. */
  orient?: 'lane' | 'radial';
  /** Own-axis spin, rad/s (visual for discs; folded into a rect's surface
   *  rot — drawn == tested either way). */
  spin?: number;
  payload: TrackPayload;
  /** Warn-arc length px (default TRACK_CFG.warnAhead; 0 = no arc). */
  warnAhead?: number;
  /** Accent for the warn arc / debug reads (falls back to painter's own). */
  color?: string;
  /** THE WARN VOICE — which costume the approach telegraph wears (COSTUME
   *  only: the arc still samples the same pure resolver, and the dodge-AI's
   *  imminentThreatTo read never changes). 'threat' (the default — absent ==
   *  today's bytes) is the urgent voice: the boulder's "get out of the way".
   *  'traffic' is the soft voice: substantially fainter, thinner, never
   *  pulsing — a path notation for bodies that share the road rather than
   *  sweep it (the field wain). Rider-grain on purpose: a body speaks the
   *  same language on every lane it rides, and the telegraph's other dials
   *  (warnAhead, color) already live here. NOT derived from the payload:
   *  the wain carries a real (token) hit row exactly like the prow's keel
   *  does, so only a magic-number magnitude threshold could split them —
   *  the voice is authored, never guessed. */
  warnStyle?: 'threat' | 'traffic';
  /** THE DECK LAW: this rider's surface is moving FOOTING, not a hazard —
   *  every grounded body standing on it is CARRIED by the rider's own rigid
   *  step each frame (World.updateCarriers: new pose ∘ old pose⁻¹ applied to
   *  the body, so a turning deck swings its passengers with the bow; the
   *  step lands through the swept clampPos, so carried bodies stay physical
   *  and never pass through walls). Stateless and clock-pure like the pose
   *  itself — seats, resumes and replays agree by construction. Airborne
   *  bodies (flying/leap) hover free of the boards; latch/grab seats are
   *  slaved elsewhere and keep their own law. A carry rider with an empty
   *  payload is a pure platform (the ferry); payload rows still land as
   *  usual for a deck that also bites. */
  carry?: boolean;
  /** THE EPHEMERAL TAIL: fraction of the lane's ARC (0..1, measured along
   *  distance, so dock pauses never advance it) over which the drawn rider
   *  FRAYS toward nothing at the far end — the ferry dissolving as the
   *  terminus nears, the implicit "end of the route" read. Render-only
   *  (trackArcFrac feeds the layer); the surface stays honest to the last
   *  pixel of the pass. */
  fadeTail?: number;
  /** THE HEADWAY (the escort law): px of ARC this rider stands AHEAD of its
   *  schedule seat — the Pale Ferry's prow riding a fixed stretch before the
   *  hull it serves. An escort row shares its body's PHASE exactly (a phase
   *  lead is NOT this: releaseReversed folds phase into the reversal coin,
   *  so a phase-offset escort deals its OWN journey direction — measured
   *  17/32 releases opposed — and time-leads collapse onto the body through
   *  every dwell); the displacement rides the release's OWN arc table, so
   *  'ahead' is journey-ahead whichever way the coin fell, and the pingpong
   *  return leg flips the sign (ahead along the RETURN). Past either strand
   *  the escort FURLS (pending — parked, harmless, undrawn under fadeTail):
   *  the bow-wave breaks at the berth, and no clamped remainder ever
   *  compresses back onto the deck it leads. Negative = a stern escort. */
  headway?: number;
}

const TRACK_RIDERS: Record<string, TrackRiderDef> = {};

export function registerTrackRider(def: TrackRiderDef): void {
  if (TRACK_RIDERS[def.id]) console.warn(`[tracks] re-registering rider '${def.id}' — overriding`);
  TRACK_RIDERS[def.id] = def;
}

export function trackRider(id: string): TrackRiderDef | undefined { return TRACK_RIDERS[id]; }
export function trackRiderIds(): string[] { return Object.keys(TRACK_RIDERS); }

/** THE WARN VOICE resolver — the one fold the track layer (and any future
 *  reader) speaks a rider's telegraph costume through. Absent = 'threat',
 *  today's voice, by law. */
export function warnVoiceOf(def: TrackRiderDef): 'threat' | 'traffic' {
  return def.warnStyle ?? 'threat';
}

// --- track specs (authoring) ----------------------------------------------

/** One authored lane. Zone-space points; a landmark builder, a ZoneTheme row,
 *  or a runtime ensure all speak this same spec. */
export interface TrackSpec {
  /** Waypoints, zone space. ≥2 (≥3 for closed). */
  path: Vec2[];
  /** Closed ring (the last point joins the first). */
  closed?: boolean;
  /** 'loop' circulates (closed or open-with-teleport-home is refused —
   *  open loops require closed geometry); 'pingpong' shuttles end↔end;
   *  'once' runs the open lane a SINGLE pass from birth (`bornAt`) and
   *  retires at the far end (the loosed boulder, the dart in flight —
   *  World.updateTracks culls the done lane with a terminal burst). */
  mode?: 'loop' | 'pingpong' | 'once';
  /** Lane speed, px/s. */
  speed: number;
  /** Dwell plateaus: the rider PAUSES `sec` on arriving at waypoint index
   *  `at` (cadence gates — the sled that rests at each end). */
  pauses?: { at: number; sec: number }[];
  /** The bodies on this lane, each with a phase offset (0..1 of the full
   *  period) so one lane carries a spread of blades. */
  riders: { kind: string; phase?: number }[];
  /** Carve a groove way under the lane at gen time (gen-emitted tracks
   *  only; default true there). Runtime-ensured tracks stroke live. */
  groove?: boolean;
  /** Actor TAG credited for this lane's kills and shoves (the King owns his
   *  court's blades) — resolved live, absent = uncredited environment. */
  ownerTag?: string;
  /** Actor ID credited instead (the trapworks lane a presser loosed —
   *  players wear no tags; resolved live like ownerTag, id outranks tag). */
  ownerId?: number;
  /** Zone-clock second this lane goes LIVE (default 0 = the zone's own
   *  dawn). Before it, riders hold the lane's start pose, PENDING — unspun,
   *  unswept, unthreatening; the track layer strokes the whole coming lane
   *  instead (the volley's rake flashing before the bolts fly). Purity
   *  holds: local time = clock − bornAt, still the one synced clock. */
  bornAt?: number;
  /** CRADLE REST for a 'once' lane: after its pass the rider returns to the
   *  start pose PENDING (visible in the cradle, harmless, unspun) for this
   *  many seconds, then rolls again — forever, purely on the synced clock
   *  (cycle = passSec + rearm; no state, no rng, so every seat and every
   *  resume agree by construction). Rider `phase` staggers releases a
   *  fraction of the whole cycle apart — one chute, boulders in file. The
   *  recurring mountain boulder-run; plain 'once' stays the single loosed
   *  pass (the trapworks' sprung roll). */
  rearm?: number;
  /** THE STONE WEARS THIN: seconds of ROLL before this lane's rider
   *  SHATTERS, rolled per release on a pure integer hash of (lane length,
   *  bornAt, rider phase, release ordinal) — no state, no rng stream, so
   *  every seat and every resume agree. A roll at or past the full pass =
   *  the stone completes its run and bursts at the far end exactly as
   *  before; a shorter roll ends the ride mid-lane, burst at the shatter
   *  point — the run's END is driven by stamina, not by what it hit. Rides
   *  'once' lanes only (with rearm it makes the recurring gauntlet whose
   *  stones die unpredictably — the Bob-omb read). */
  shatter?: [number, number];
  /** THE COIN AT THE CRADLE: chance (0..1] that a given RELEASE of a 'once'
   *  lane runs the path REVERSED — springing from the far end and retiring
   *  at the authored cradle. Rolled per release on the same pure-hash family
   *  as `shatter` (lane length, bornAt, rider phase, release ordinal — its
   *  own salt, so the coin and the stamina roll never correlate): no state,
   *  no rng stream, every seat and every resume agree. The reversed pass
   *  rides a mirrored arc + schedule built once at placement — pauses
   *  re-key to the SAME physical waypoints (index n−1−at), so a ferry
   *  calls at every pier whichever way the water carries it. With `rearm`
   *  this is the shuttling journey whose direction is dealt fresh each
   *  cycle (the Soul-Ship sailing upstream as often as down); on a plain
   *  once-lane it deals the single pass's direction at birth. */
  reversal?: number;
  /** Initial armed state (default true). A DISARMED lane retracts whole:
   *  riders undrawn, unswept, unthreatening — only a gen-carved groove
   *  remains as the tell. Flipped live via World.setTracksArmed(tag) — the
   *  pressure plate's appear/disappear lever. */
  armed?: boolean;
  /** Wiring handle: the trapworks fabric (and anything else) arms, disarms
   *  and finds lanes by tag. Not unique — one plate may throw many lanes. */
  tag?: string;
  /** Optional story/elevation tier this lane runs on (default 0). */
  tier?: number;
}

// --- placed tracks (runtime) ----------------------------------------------

interface ArcTable {
  pts: Vec2[];          // resolved polyline (closed rings repeat [0] at end)
  cum: number[];        // cumulative arc length at each pt
  total: number;        // full lane length
}

/** One timeline span: either travelling [s0→s1] or dwelling at s0. */
interface ScheduleSpan { t0: number; t1: number; s0: number; s1: number }

export interface PlacedTrack {
  spec: TrackSpec;
  arc: ArcTable;
  /** Travel+pause schedule over one one-way pass. */
  schedule: ScheduleSpan[];
  /** The REVERSED pass (spec.reversal lanes only): the same physical lane
   *  walked far-end → cradle, pauses re-keyed to the same waypoints. Built
   *  once at placement; passSec is identical by construction (same segment
   *  lengths, same pause seconds), so phase/period math never forks. */
  arcR?: ArcTable;
  scheduleR?: ScheduleSpan[];
  /** Seconds for one one-way pass (travel + pauses). */
  passSec: number;
  /** Full cycle: loop = passSec; pingpong = 2·passSec; once = passSec. */
  periodSec: number;
  riders: PlacedRider[];
  /** Lane AABB inflated by the widest rider's reach — the threat scan's and
   *  the render cull's quick reject. */
  bound: { x0: number; y0: number; x1: number; y1: number };
  /** The STORY the lane runs on (the tier fabric): authored ways lie on the
   *  ground (0) unless a builder seats them on a bench. The contact sweep
   *  strikes only bodies on this story (THE SOVEREIGNTY GATE) — a sweeper
   *  arm on the street never clips the duct runner beneath it. */
  tier?: number;
  /** Live armed state (seeded from spec.armed; flipped by setTracksArmed).
   *  The ONE gate the sweep, the threat scan, and the track layer all read. */
  armed: boolean;
}

export interface PlacedRider {
  def: TrackRiderDef;
  phase: number;
  /** Per-body re-hit gate: actor id → world time the gate reopens. */
  icdUntil: Map<number, number>;
  /** Runtime rest-window edge detector (rearm lanes): the sweep bursts once
   *  as a rider's pass ends. Cosmetic only — never persisted, resume-safe. */
  resting?: boolean;
  /** Last riding position the sweep sampled — where the rest-transition
   *  burst fires (a shattered stone dies mid-lane, not at the arc's end).
   *  Cosmetic only — never persisted, resume-safe. */
  lastLive?: { x: number; y: number };
}

/** A resolved rider pose — position, lane bearing, surface rotation. The ONE
 *  truth the contact sweep, the painter, the warn arc, and the threat scan
 *  all sample. `pending` = the lane's bornAt hasn't struck yet: the rider
 *  holds the start pose, frozen and harmless (the boulder still in its
 *  cradle, the bolt still in the wall). */
export interface TrackPose { x: number; y: number; dir: number; rot: number; paused: boolean; pending?: boolean }

// --- construction ----------------------------------------------------------

function buildArc(path: Vec2[], closed: boolean): ArcTable {
  const pts = closed ? [...path, path[0]] : [...path];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  return { pts, cum, total: cum[cum.length - 1] };
}

/** Build the one-way travel/pause schedule. Pauses key waypoint INDEX in the
 *  authored path (closed rings may pause at 0 — the seam point — once per
 *  pass). Zero-length lanes are refused at validation. */
function buildSchedule(arc: ArcTable, spec: TrackSpec): { spans: ScheduleSpan[]; passSec: number } {
  const speed = Math.max(1e-3, spec.speed);
  const pauseAt = new Map<number, number>();
  for (const p of spec.pauses ?? []) pauseAt.set(p.at, Math.max(0, p.sec));
  const spans: ScheduleSpan[] = [];
  let t = 0;
  // A pause at the very start (index 0) dwells before the first move.
  const p0 = pauseAt.get(0);
  if (p0) { spans.push({ t0: t, t1: t + p0, s0: 0, s1: 0 }); t += p0; }
  for (let i = 1; i < arc.pts.length; i++) {
    const s0 = arc.cum[i - 1], s1 = arc.cum[i];
    const dt = (s1 - s0) / speed;
    if (dt > 0) { spans.push({ t0: t, t1: t + dt, s0, s1 }); t += dt; }
    // Arrival pause (skip the closed ring's synthetic last point — its
    // arrival IS index 0's next-pass departure).
    const idx = spec.closed && i === arc.pts.length - 1 ? -1 : i;
    const ps = idx >= 0 ? pauseAt.get(idx) : undefined;
    if (ps) { spans.push({ t0: t, t1: t + ps, s0: s1, s1 }); t += ps; }
  }
  return { spans, passSec: t };
}

/** Resolve an authored spec into a placed runtime track. Throws on refusal
 *  (validation should have warned earlier — placement refuses garbage so the
 *  sim never carries a NaN lane). */
export function placeTrack(spec: TrackSpec): PlacedTrack {
  const minPts = spec.closed ? 3 : 2;
  if (!spec.path || spec.path.length < minPts) throw new Error(`[tracks] path needs ≥${minPts} points`);
  if ((spec.mode ?? 'loop') === 'loop' && !spec.closed) throw new Error(`[tracks] 'loop' requires closed geometry (use pingpong for open lanes)`);
  if (spec.mode === 'once' && spec.closed) throw new Error(`[tracks] 'once' rides an open lane (a closed ring has no far end to retire at)`);
  if (spec.rearm !== undefined && spec.mode !== 'once') throw new Error(`[tracks] rearm rides 'once' lanes (cyclic modes already circulate)`);
  const arc = buildArc(spec.path, !!spec.closed);
  if (arc.total < 24) throw new Error(`[tracks] degenerate lane (${arc.total.toFixed(1)}px)`);
  const { spans, passSec } = buildSchedule(arc, spec);
  // A rearmed once-lane cycles pass + cradle-rest; its period is the whole
  // cycle so phase offsets and threat horizons read the true rhythm.
  const periodSec = (spec.mode ?? 'loop') === 'pingpong' ? passSec * 2
    : spec.mode === 'once' && (spec.rearm ?? 0) > 0 ? passSec + (spec.rearm ?? 0)
      : passSec;
  const riders: PlacedRider[] = [];
  let maxReach = 0;
  for (const r of spec.riders ?? []) {
    const def = TRACK_RIDERS[r.kind];
    if (!def) { console.warn(`[tracks] unknown rider '${r.kind}' — lane runs without it`); continue; }
    riders.push({ def, phase: ((r.phase ?? 0) % 1 + 1) % 1, icdUntil: new Map() });
    maxReach = Math.max(maxReach, def.surface.kind === 'circle'
      ? def.surface.r : Math.hypot(def.surface.hw, def.surface.hh));
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of arc.pts) {
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
  }
  const bound = { x0: x0 - maxReach, y0: y0 - maxReach, x1: x1 + maxReach, y1: y1 + maxReach };
  // THE COIN AT THE CRADLE (spec.reversal): pre-build the mirrored pass so
  // the pure resolver just picks a table per release — pauses re-key to the
  // SAME physical waypoints, so the reversed schedule dwells at the same
  // piers with the same seconds (passSec provably equal: same segments, same
  // pause sum). Zero cost for every lane that never flips the coin.
  let arcR: ArcTable | undefined;
  let scheduleR: ScheduleSpan[] | undefined;
  if ((spec.reversal ?? 0) > 0 && spec.mode === 'once') {
    const n = spec.path.length;
    const rSpec: TrackSpec = {
      ...spec,
      path: [...spec.path].reverse(),
      pauses: (spec.pauses ?? []).map(p => ({ at: n - 1 - p.at, sec: p.sec })),
    };
    arcR = buildArc(rSpec.path, false);
    scheduleR = buildSchedule(arcR, rSpec).spans;
  }
  return {
    spec, arc, schedule: spans, arcR, scheduleR, passSec, periodSec, riders, bound,
    ...(spec.tier ? { tier: spec.tier } : {}),
    armed: spec.armed ?? true,
  };
}

// --- the pure resolver -----------------------------------------------------

/** Per-release RIDE CAP for a shatter lane (seconds of roll before the stone
 *  gives out) — a pure integer hash of shared inputs, so the pose resolver,
 *  the done test, and every seat at any clock agree. Infinity without the
 *  lever. `k` is the release ordinal (the phase-shifted cycle index). */
export function rideCapOf(tr: PlacedTrack, phase: number, k: number): number {
  const sh = tr.spec.shatter;
  if (!sh) return Infinity;
  let h = Math.imul(k + 1, 2654435761) >>> 0;
  h = (h ^ ((tr.arc.total * 97) | 0) ^ (((tr.spec.bornAt ?? 0) * 131) | 0) ^ ((phase * 8191) | 0)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return sh[0] + (h / 4294967296) * (sh[1] - sh[0]);
}

/** THE COIN (see TrackSpec.reversal): does release ordinal `k` run the lane
 *  REVERSED? A pure integer hash of the rideCapOf family with its own salt —
 *  the pose resolver, the arc-frac read, the cradle, and every seat at any
 *  clock agree. False the moment the lever is unset (legacy lanes pay one
 *  truthy test, nothing more). */
export function releaseReversed(tr: PlacedTrack, phase: number, k: number): boolean {
  const rev = tr.spec.reversal ?? 0;
  if (!(rev > 0) || !tr.arcR) return false;
  let h = Math.imul(k + 1, 0x9e3779b1) >>> 0;
  h = (h ^ ((tr.arc.total * 89) | 0) ^ (((tr.spec.bornAt ?? 0) * 151) | 0) ^ ((phase * 4093) | 0)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return h / 4294967296 < rev;
}

/** The start-of-lane holding pose — pre-birth AND a rearm lane's cradle rest
 *  share it: parked, harmless, unspun (the pending grammar's one look).
 *  `rev` seats the cradle at the release's OWN spring (a reversed journey
 *  rests at the far strand it will depart from — the parked hull is an
 *  honest tell of where the next crossing begins). */
function cradlePose(tr: PlacedTrack, rider?: TrackRiderDef, rev = false): TrackPose {
  const sched = rev && tr.scheduleR ? tr.scheduleR : tr.schedule;
  const arc = rev && tr.arcR ? tr.arcR : tr.arc;
  const { s } = scheduleS(sched, 0);
  const p = pointAt(arc, s);
  const base = rider?.surface.kind === 'rect'
    ? p.dir + (rider.orient === 'radial' ? -Math.PI / 2 : 0)
    : p.dir;
  return { x: p.x, y: p.y, dir: p.dir, rot: base, paused: true, pending: true };
}

/** Arc position s → world point + lane tangent. */
function pointAt(arc: ArcTable, s: number): { x: number; y: number; dir: number } {
  const { pts, cum, total } = arc;
  const sc = Math.min(Math.max(s, 0), total);
  // Linear walk — lanes carry a handful of points; binary search is vanity.
  let i = 1;
  while (i < cum.length - 1 && cum[i] < sc) i++;
  const a = pts[i - 1], b = pts[i];
  const seg = cum[i] - cum[i - 1];
  const f = seg > 1e-6 ? (sc - cum[i - 1]) / seg : 0;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    dir: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

/** Schedule time (one pass, 0..passSec) → arc s + dwell flag. */
function scheduleS(spans: ScheduleSpan[], t: number): { s: number; paused: boolean } {
  for (const sp of spans) {
    if (t <= sp.t1) {
      if (sp.s0 === sp.s1) return { s: sp.s0, paused: true };
      const f = (t - sp.t0) / (sp.t1 - sp.t0);
      return { s: sp.s0 + (sp.s1 - sp.s0) * f, paused: false };
    }
  }
  const last = spans[spans.length - 1];
  return { s: last ? last.s1 : 0, paused: false };
}

/** THE resolver: a rider's exact pose at an absolute clock second. Pure —
 *  same clock in, same pose out, on every seat and every resume. A lane with
 *  `bornAt` runs on LOCAL time (clock − bornAt): before birth the rider
 *  holds the start pose pending and unspun; a 'once' lane clamps at the far
 *  end instead of wrapping (the shatter pose the cull reads). Absent bornAt,
 *  local time == the clock — existing lanes are numerics-identical. */
export function trackPose(tr: PlacedTrack, timeSec: number, phase: number, rider?: TrackRiderDef): TrackPose {
  const tl = timeSec - (tr.spec.bornAt ?? 0);
  if (tl < 0) return cradlePose(tr, rider, releaseReversed(tr, phase, 0));
  const period = Math.max(1e-3, tr.periodSec);
  let t: number;
  let reversed = false;
  let rev = false; // whole-release reversal (THE COIN — its own mirrored tables)
  let spinT = tl;
  if (tr.spec.mode === 'once') {
    if ((tr.spec.rearm ?? 0) > 0) {
      // REARMED once-lane: pass + cradle-rest cycling forever on the pure
      // clock. Phase staggers riders across the whole cycle; the rest window
      // wears the pending grammar (visible in the cradle, harmless, unspun).
      // A shatter roll (rideCapOf, pure per release) can end the ride early —
      // the stone spends the tail of its pass window already back in the
      // cradle, and the cycle length never moves.
      const shifted = tl + phase * period;
      const tc = (shifted % period + period) % period;
      const k = Math.floor(shifted / period);
      // The rest window cradles at the NEXT release's spring (k+1's coin) —
      // the parked hull already waits where that journey will begin.
      if (tc > Math.min(tr.passSec, rideCapOf(tr, phase, k))) {
        return cradlePose(tr, rider, releaseReversed(tr, phase, k + 1));
      }
      rev = releaseReversed(tr, phase, k);
      t = tc;
      spinT = tc; // each release spins fresh from the cradle
    } else {
      // Single pass — clamp at the far end (or at the shatter point: the
      // retire burst then fires exactly where the stone gave out).
      rev = releaseReversed(tr, phase, 0);
      t = Math.min(tl, tr.passSec, rideCapOf(tr, phase, 0));
    }
  } else {
    t = ((tl + phase * period) % period + period) % period;
    if ((tr.spec.mode ?? 'loop') === 'pingpong' && t > tr.passSec) {
      t = tr.periodSec - t;        // mirror the return leg through the SAME schedule
      reversed = true;
    }
  }
  const sched = rev && tr.scheduleR ? tr.scheduleR : tr.schedule;
  const arcT = rev && tr.arcR ? tr.arcR : tr.arc;
  const { s, paused } = scheduleS(sched, t);
  // THE HEADWAY (TrackRiderDef.headway): an escort stands a fixed stretch of
  // arc ahead of its schedule seat — same phase, same release, same coin as
  // the body it leads. The offset rides the release's OWN table (a reversed
  // journey's arcR already points +s at ITS destination), and the pingpong
  // return leg flips the sign so 'ahead' follows the travel, not the path.
  // Past either strand the escort FURLS: pending, parked at the strand,
  // unspun — the sweep, the threat scan, and a fadeTail draw all stand down.
  let sEff = s;
  let furled = false;
  if (rider?.headway) {
    sEff = s + (reversed ? -rider.headway : rider.headway);
    if (sEff <= 0 || sEff >= arcT.total) {
      furled = true;
      sEff = Math.min(Math.max(sEff, 0), arcT.total);
    }
  }
  const p = pointAt(arcT, sEff);
  const dir = reversed ? p.dir + Math.PI : p.dir;
  const spin = (rider?.spin ?? 0) * spinT;
  // 'radial' turns the rect across the lane; on a CCW ring the −π/2 turn
  // points local −x at the ring's center, so a hub-ended painter (the flail's
  // boss) lands its pivot at the wheel's heart. The surface is symmetric —
  // only the drawn orientation cares about the sign.
  const base = rider?.surface.kind === 'rect'
    ? dir + (rider.orient === 'radial' ? -Math.PI / 2 : 0)
    : dir;
  if (furled) return { x: p.x, y: p.y, dir, rot: base, paused: true, pending: true };
  return { x: p.x, y: p.y, dir, rot: base + spin, paused };
}

/** The rider's posed hit surface — what the sweep tests IS what the painter
 *  draws (rects carry the pose rot; discs are rotation-invariant). */
export function riderSurface(def: TrackRiderDef, pose: TrackPose): HitShape {
  if (def.surface.kind === 'circle') return { kind: 'circle', r: def.surface.r };
  return { kind: 'rect', hw: def.surface.hw, hh: def.surface.hh, rot: pose.rot };
}

/** How far along the lane's ARC a rider stands at this clock — 0 at the
 *  cradle, 1 at the far end, measured by DISTANCE (a dock pause holds the
 *  fraction still). Null while pending/cradled (pre-birth or a rearm rest).
 *  Pure of the same clock as trackPose — the render fade (fadeTail), the
 *  threat escalation of anything riding the lane, and the probes all read
 *  the one number. */
export function trackArcFrac(tr: PlacedTrack, timeSec: number, phase: number): number | null {
  const pose = trackPose(tr, timeSec, phase);
  if (pose.pending) return null;
  const tl = timeSec - (tr.spec.bornAt ?? 0);
  const period = Math.max(1e-3, tr.periodSec);
  let t: number;
  let rev = false; // the release's coin (JOURNEY-relative: 0 at its own spring)
  if (tr.spec.mode === 'once') {
    if ((tr.spec.rearm ?? 0) > 0) {
      const shifted = tl + phase * period;
      t = ((shifted % period) + period) % period;
      rev = releaseReversed(tr, phase, Math.floor(shifted / period));
    } else {
      t = Math.min(tl, tr.passSec);
      rev = releaseReversed(tr, phase, 0);
    }
  } else {
    t = (((tl + phase * period) % period) + period) % period;
    if ((tr.spec.mode ?? 'loop') === 'pingpong' && t > tr.passSec) t = tr.periodSec - t;
  }
  const sched = rev && tr.scheduleR ? tr.scheduleR : tr.schedule;
  const arcT = rev && tr.arcR ? tr.arcR : tr.arc;
  const { s } = scheduleS(sched, Math.min(t, tr.passSec));
  return arcT.total > 0 ? s / arcT.total : 0;
}

/** THE DRAWN FUTURE (the warn band's polyline): pose samples ahead of a
 *  rider, CLIPPED at the ride's end. A rearm lane's re-seat teleports the
 *  pose back to the cradle the instant its release ends, and a band drawn
 *  through that wrap strokes one segment from the death point clear back up
 *  the lane — measured 696px against a 27px honest step, persisting for the
 *  whole warn window before EVERY release end (the QA "rubberband"). The
 *  sweep's substep skip and the threat scan's pending skip already read the
 *  future clipped; this export makes the DRAWN reader speak the same law —
 *  one truth, now stroked too. A pending PREFIX (pre-birth, cradle rest)
 *  keeps its parked points: those segments are zero-length (invisible,
 *  today's bytes) and the next release's stub still lights as its birth
 *  enters the window. */
export function warnBandPoints(tr: PlacedTrack, timeSec: number, phase: number,
  rider: TrackRiderDef | undefined, aheadSec: number, steps: number): TrackPose[] {
  const pts: TrackPose[] = [];
  let live = false;
  for (let k = 0; k <= steps; k++) {
    const pose = trackPose(tr, timeSec + (aheadSec * k) / steps, phase, rider);
    if (pose.pending && live) break; // the ride ENDS inside the window — the band stops where the ride does
    if (!pose.pending) live = true;
    pts.push(pose);
  }
  return pts;
}

/** A 'once' lane whose single pass has fully run (local time past the far
 *  end) — the cull test World.updateTracks and the probe both read. Pure of
 *  the same clock as trackPose; cyclic lanes are never done, and a REARMED
 *  once-lane cycles forever (its rest windows are pose-level pending). */
export function trackDone(tr: PlacedTrack, timeSec: number): boolean {
  if (tr.spec.mode !== 'once' || (tr.spec.rearm ?? 0) > 0) return false;
  // Done when the LAST ride has run: each rider's pose clamps at rideCapOf
  // of its OWN phase, so the cull waits for the worst rider cap — a phased
  // stone is never culled mid-roll nor left lingering (measured 0.246s of
  // early cull at phase 0.5 under the old phase-0 read). Riderless lanes
  // (unknown-kind fallback) keep the phase-0 read.
  let cap = tr.riders.length ? 0 : Math.min(tr.passSec, rideCapOf(tr, 0, 0));
  for (const r of tr.riders) cap = Math.max(cap, Math.min(tr.passSec, rideCapOf(tr, r.phase, 0)));
  return timeSec - (tr.spec.bornAt ?? 0) >= cap;
}

/** Still waiting on bornAt — the pending read shared by the sweep skip, the
 *  track layer's rake telegraph, and the threat scan. */
export function trackPending(tr: PlacedTrack, timeSec: number): boolean {
  return timeSec < (tr.spec.bornAt ?? 0);
}

// --- author helpers --------------------------------------------------------

/** A closed ring lane (n points around cx,cy at radius r; phase0 rotates the
 *  seam so grooves don't all start due east). */
export function ringPath(cx: number, cy: number, r: number, n = 24, phase0 = 0): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = phase0 + (i / n) * Math.PI * 2;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

/** An open shuttle lane. */
export function linePath(a: Vec2, b: Vec2): Vec2[] { return [{ x: a.x, y: a.y }, { x: b.x, y: b.y }]; }

// --- validation ------------------------------------------------------------

/** Physical-band lint for a spec (the flock-dial doctrine: dials stay
 *  physical). Returns human-readable gripes; empty = sane. */
export function lintTrackSpec(spec: TrackSpec, where: string): string[] {
  const out: string[] = [];
  const minPts = spec.closed ? 3 : 2;
  if (!spec.path || spec.path.length < minPts) out.push(`${where}: path needs ≥${minPts} points`);
  if ((spec.mode ?? 'loop') === 'loop' && !spec.closed) out.push(`${where}: 'loop' requires closed:true (open lanes pingpong)`);
  if (spec.mode === 'once' && spec.closed) out.push(`${where}: 'once' requires an open lane (closed rings never retire)`);
  if (spec.mode === 'once' && !spec.rearm && (spec.riders ?? []).some(r => (r.phase ?? 0) !== 0)) {
    out.push(`${where}: 'once' riders share the single pass — phase offsets are dead weight (stagger bornAt across lanes, or rearm the lane)`);
  }
  if (spec.rearm !== undefined) {
    if (spec.mode !== 'once') out.push(`${where}: rearm rides 'once' lanes only`);
    if (!(spec.rearm >= 1) || spec.rearm > 90) out.push(`${where}: rearm ${spec.rearm}s outside [1,90]`);
  }
  if (spec.shatter !== undefined) {
    if (spec.mode !== 'once') out.push(`${where}: shatter rides 'once' lanes only`);
    const [lo, hi] = spec.shatter;
    if (!(lo >= 0.5) || !(hi >= lo) || hi > 120) out.push(`${where}: shatter [${lo},${hi}] outside [0.5,120] lo≤hi`);
  }
  if (spec.reversal !== undefined) {
    if (spec.mode !== 'once') out.push(`${where}: reversal rides 'once' lanes only (cyclic modes already return)`);
    if (!(spec.reversal > 0) || spec.reversal > 1) out.push(`${where}: reversal ${spec.reversal} outside (0,1]`);
  }
  if (!(spec.speed > 0) || spec.speed > 600) out.push(`${where}: speed ${spec.speed} outside (0,600] px/s`);
  if (!spec.riders?.length) out.push(`${where}: lane with no riders`);
  for (const r of spec.riders ?? []) {
    if (!TRACK_RIDERS[r.kind]) out.push(`${where}: rider '${r.kind}' unregistered`);
    if (r.phase !== undefined && (r.phase < 0 || r.phase >= 1)) out.push(`${where}: rider phase ${r.phase} outside [0,1)`);
  }
  for (const p of spec.pauses ?? []) {
    if (p.at < 0 || p.at >= (spec.path?.length ?? 0)) out.push(`${where}: pause at waypoint ${p.at} out of range`);
    if (p.sec < 0 || p.sec > 20) out.push(`${where}: pause ${p.sec}s outside [0,20]`);
  }
  return out;
}

/** Registered-rider lint (called from validateContent — warn, never throw). */
export function validateTrackRiders(warn: (msg: string) => void): void {
  for (const def of Object.values(TRACK_RIDERS)) {
    const s = def.surface;
    const reach = s.kind === 'circle' ? s.r : Math.hypot(s.hw, s.hh);
    // Hazard bodies stay blade-scale; a CARRIER is a deck — a traversible
    // near-landmass gets its own honest band (the Soul-Ship's whole
    // fighting ground rides one rect).
    const reachCap = def.carry ? 340 : 220;
    if (!(reach > 2) || reach > reachCap) warn(`track rider ${def.id}: surface reach ${reach.toFixed(0)}px outside (2,${reachCap}]`);
    if (def.spin !== undefined && Math.abs(def.spin) > 24) warn(`track rider ${def.id}: spin ${def.spin} rad/s is a blender`);
    const p = def.payload;
    // A carry rider is a PLATFORM — an empty payload is its whole point.
    if (!p.hit && !p.status && !p.impulse && !def.carry) warn(`track rider ${def.id}: payload does nothing`);
    if (def.fadeTail !== undefined && !(def.fadeTail > 0 && def.fadeTail <= 1)) warn(`track rider ${def.id}: fadeTail ${def.fadeTail} outside (0,1]`);
    if (def.headway !== undefined && (Math.abs(def.headway) < 24 || Math.abs(def.headway) > 480)) warn(`track rider ${def.id}: headway ${def.headway}px outside ±[24,480]`);
    if (p.hit && (p.hit.base < 0 || p.hit.base > 400)) warn(`track rider ${def.id}: hit.base ${p.hit.base} outside [0,400]`);
    if (p.impulse !== undefined && (p.impulse < 0 || p.impulse > 900)) warn(`track rider ${def.id}: impulse ${p.impulse} outside [0,900]`);
    if (p.push && !p.impulse) warn(`track rider ${def.id}: push grain '${p.push}' without impulse — dead field`);
    if (p.icdSec !== undefined && (p.icdSec < 0.2 || p.icdSec > 10)) warn(`track rider ${def.id}: icd ${p.icdSec}s outside [0.2,10]`);
    if (def.warnAhead !== undefined && (def.warnAhead < 0 || def.warnAhead > 420)) warn(`track rider ${def.id}: warnAhead ${def.warnAhead} outside [0,420]`);
  }
}
