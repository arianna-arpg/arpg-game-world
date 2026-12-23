// ---------------------------------------------------------------------------
// THE SCENE DIRECTOR — engine half of the scene fabric (data/scenes.ts).
//
// A scene is a stage list walked in order by ONE driver (updateScene), hooked
// into World.update on the RAW clock — before the timeflow gate's early
// return — because scenes OWN their holds: a card freezes the whole sim
// under itself, the reckoning freezes everyone but the executioner, and the
// director must keep breathing through both. Scenes yield only to the true
// pause (a 'menu' hold).
//
// Stage kinds are an OPEN REGISTRY (registerSceneStage) — the core six ship
// here; a new cinematic beat is a kind + a handler. Handlers speak to the
// World through its ordinary public surface: scene spawns ride createMonster
// + the wave-frenzy overlay (already-hunting), the executioner's verb rides
// useSkill (cast bar + telegraph honest by construction), the staging ground
// rides mintCave into the OFF-GRAPH caveMap (never serialized, culled from
// any save that claims it), and teardown is one surface loadZone home.
//
// THE COVENANT: nobody truly dies on scripted ground. Every player-seat
// lethal blow routes through World.onPlayerDown, whose head asks this module
// first (sceneInterceptFall) — the seat is FELLED bodily (the world's own
// downed state: inputs, regeneration and re-kills all refused), never
// killed; once no seat stands, the script LANDS on the nearest stage that
// narrates a wake (the card) — or plays the fall in place where a stage
// knows how (the reckoning). A stage upstream of the fall never plays: the
// Father is a wall you reach alive, never a summons. And nothing on
// scripted ground pays: every scene spawn is
// stamped noBounty (no xp, loot, gems, or orbs) on rewardless 'none'-spoils
// ground — introductions are the whole reward.
//
// THE RUN BEGINS AFTER: a scene is not a run. While one plays, the shell
// writes no run save (startGame's baseline, the autosave cadence, the menu
// exit and the quit flush all stand down), World.endRun refuses the forfeit
// ceremony, and the completion stamp + the run's FIRST save both land at
// the 'home' stage — so an abort leaves nothing to resume and the next New
// Game re-launches the scene (the begun-key keeps it due).
// ---------------------------------------------------------------------------

import type { World } from './world';
import { worldMoment } from '../data/worldMoments';
import type { Actor } from './actor';
import type { ZoneDef } from '../data/zones';
import { START_ZONE } from '../data/zones';
import {
  SCENES, SCENE_CFG, type SceneDef, type SceneStage, type SceneCardSpec,
  type SceneCardStage, type SceneDrillStage, type SceneClashStage,
  type SceneAssaultStage, type SceneReckoningStage, type SceneMuStage,
  type SceneSpawnRow, type SceneApproach, type SceneZoneSpec,
} from '../data/scenes';
import {
  MU_CFG, MU_SCENE_ID, MU_ZONE, apparitionDefId, APPARITION_UNKNOWN_ID,
} from '../data/mu';
import { CLASSES } from '../data/classes';
import { muDeal } from './muDeal';
import { muRings } from './muRing';
import { MODE_BY_ID } from '../meta/modes';
import { WAVE_CFG } from '../data/waves';
import { mintCave } from './worldgen';
import { makeSkillInstance } from './skills';
import { SKILLS } from '../data/skills';
import { doodadRuleOf, type Doodad } from './levelgen';
import { LEDGER_FLASK_LESSON, type Account } from '../meta/account'; // the hand's reads moved to muDeal.ts
import { bumpLedger } from '../packages/ledger';
import { registerAttentionSource } from '../world/attention';
import { Rng } from '../core/rng';
import { vec, dist, rand, angleDiff, type Vec2 } from '../core/math';
import { DAY_LENGTH } from '../world/daynight';
import { beginSceneRoad, streamSceneRoad, sceneRoadShoulder, sceneRoadCoordinates, type SceneRoad } from './sceneRoad';

// ------------------------------------------------------------- the runtime --

/** Live state of the one running scene (World.scene). The HUD channels
 *  (bar/prompt/focus/card) are read by the renderer + DOM layer each frame —
 *  drawn state IS director state, nothing forked. */
export interface SceneRuntime {
  road?: SceneRoad;
  /** Scene-local day wheel, used only while standing on the staging ground. */
  skyTime?: number;
  /** Retained unfinished narrative goal during the commander's interruption. */
  interruptedObjective?: { label: string; frac: number };
  def: SceneDef;
  zoneId: string;
  stageIx: number;
  /** Seconds inside the current stage (raw clock — holds don't stop it). */
  stageT: number;
  begun: boolean;
  /** Per-stage scratch, cleared on advance. */
  state: Record<string, unknown>;
  /** The hero has been felled (scripted — never a real death). */
  fell: boolean;
  /** Lifetime seat-pressed casts (the drill reads deltas). */
  casts: number;
  /** Scene HUD bar (label + 0..1). */
  bar: { label: string; frac: number } | null;
  /** Scene HUD prompt line ('{bind:…}' tokens resolve at draw). */
  prompt: string | null;
  /** Where the bar + prompt sit: 'hero' floats just above the player's
   *  head (teaching at the eye), 'top' takes the encounter bar's screen
   *  seat (the assault's dawn clock). Stage handlers set it per beat. */
  barAt: 'hero' | 'top';
  /** Cinematic camera override — the renderer follows this instead of the
   *  hero while set. */
  focus: Vec2 | null;
  /** THE MARK (the agency reckoning): a live actor the attention fabric
   *  points at while it stands — the chevron that says GO STOP HIM. The
   *  source registered below resolves it fresh every frame; off-screen only
   *  by the fabric's own law. Cleared on stage advance. */
  mark: { id: number; color: string; arrival?: NonNullable<SceneReckoningStage['arrival']>['motif']; duration?: number } | null;
  /** THE HUD VEIL (the Mu stage): hide the run HUD cluster while this stage
   *  plays — a spirit carries no life, no flasks, no bar. The scene's own
   *  channels (bar/prompt/card) keep drawing. Cleared on stage advance. */
  hudVeil: boolean;
  /** THE PANEL SEAL (the Mu stage — MU_CFG.sealPanels, her lever): hero
   *  pages the shell keeps SHUT while this stage plays (menu-entry ids,
   *  data/menu.ts) and the refusal line the press hears. Null = nothing
   *  sealed. Cleared on stage advance like the veil. */
  panelSeal: { ids: ReadonlySet<string>; line: string; ink: string } | null;
  /** Pending story card (the DOM layer shows it; ack via sceneCardAck). */
  card: SceneCardSpec | null;
  cardAck: boolean;
  /** Director-owned screen fade target (0 world, 1 black). */
  fadeTarget: number;
  /** THE FUNERAL BEAT: a bodily fall just landed the script on a stage —
   *  the dark is OWED but not yet due (the world breathes over the body for
   *  SCENE_CFG.fallWaitSec first). The landing stage clears it. */
  fallBeat: boolean;
  /** The current stage was reached BY A FALL from upstream — the stages
   *  between never played (the prologue: the Father was never met). A
   *  landing card may speak differently to it. Cleared on stage advance. */
  landed: boolean;
  /** Stamp worn by every scene spawn — the sweepable scope. */
  eventKey: string;
  approaches?: Map<number, SceneApproach>;
  /** THE FAR-FIELD DRESS (boundless stages): the heart-sampled palette +
   *  the seeded-chunk ledger. Built at sceneBegin on boundless stages
   *  only; absent = the streamer is inert (walled stages unchanged). */
  dress?: SceneDressState;
}

/** The far-field dress streamer's state (streamSceneDress): what the minted
 *  heart taught us to scatter, and which chunks already carry it. */
export interface SceneDressState {
  /** One row per streamable heart kind: radius band, whether instances
   *  spin, and the expected pieces per chunk at far-field density. */
  palette: { kind: Doodad['kind']; rMin: number; rMax: number; rot: boolean; perChunk: number }[];
  /** Seeded chunks, "cx,cy" → the pieces this chunk put on the ground
   *  (empty array = seeded-and-blank: the heart's footprint, or a roll
   *  that placed nothing — either way, never re-rolled while it stands). */
  chunks: Map<string, Doodad[]>;
  /** The authored heart's footprint (the minted arena) — its chunks are
   *  already dressed by generation and stay the streamer's no-go rect. */
  heart: { w: number; h: number };
}

/** One registered stage kind. `update` runs every raw-clock tick; return
 *  true when the stage completes. `onFell` says what a felled FIELD (every
 *  seat down) means to the stage: 'skip' — the fall passes over it (the
 *  teaching beats); 'play' — a fall WHILE it runs is played in place, but
 *  it is never a landing for a fall from upstream (the reckoning: the
 *  Father is the wall you reach alive, never a summons); 'land' — the
 *  fall's destination, the nearest one downstream (the card that narrates
 *  the wake). */
export interface SceneStageHandler {
  begin?(w: World, sc: SceneRuntime, spec: SceneStage): void;
  update(w: World, sc: SceneRuntime, spec: SceneStage, dt: number): boolean;
  onFell?: 'skip' | 'play' | 'land';
}

const STAGES: Record<string, SceneStageHandler> = {};

export function registerSceneStage(kind: string, h: SceneStageHandler): void {
  STAGES[kind] = h;
}

// ------------------------------------------------------------ gate + begin --

/** The 'walked in but never walked out' key: stamped at scene START, it
 *  keeps an ABORTED scene due — quitting mid-tutorial and starting a new
 *  game re-launches it, whatever the aborted attempt drifted on the account
 *  (a roster vessel, a stray credit). Only completion closes the door. */
export const sceneBegunKey = (def: SceneDef): string => `${def.ledger}_begun`;

/** Is this scene DUE for the account? The scene only COUNTS once completed
 *  (its `ledger` key stamps at the 'home' stage): until then it stays due
 *  for a virgin account — or for any account that BEGAN it and aborted.
 *  Veterans predating a newly-added scene are grandfathered by their own
 *  history, no migration write needed. (A full account reset births a
 *  virgin account: scenes return with it.) */
export function sceneDue(account: Account, id: string): boolean {
  const def = SCENES[id];
  // A transient scene sits outside the gate whole: never DUE (the shell
  // begins it deliberately), never stamped, never counted.
  if (!def || def.transient) return false;
  if (account.ledger[def.ledger] ?? 0) return false;
  if (account.ledger[sceneBegunKey(def)] ?? 0) return true;
  return account.roster.length === 0 && account.deaths.length === 0
    && account.lifetimeCredits === 0
    && !(account.ledger[LEDGER_FLASK_LESSON] ?? 0);
}

/** Begin a scene: stamp the gate, mint the staging ground OFF-GRAPH, and
 *  step through under black. Call with the hero standing in the zone the
 *  scene should return to (the prologue: the fresh run's town). */
export function sceneBegin(w: World, id: string): boolean {
  const def = SCENES[id];
  if (!def || w.scene) return false;
  // THE RESOLVE SEAM: the runtime walks the EFFECTIVE def (the tutorial
  // factions swap stage rows per the account's rolled legion); the gate
  // stamps below keep reading the BASE def — id and ledger never move.
  const eff = def.resolve ? def.resolve(w, def) : def;
  // The BEGUN mark (never the completion key): the scene doesn't COUNT
  // until it is lived to the end — an abort re-launches it on the next New
  // Game. While a scene runs, the shell suppresses every run save (the
  // tutorial is not a run; the run begins at 'home'), so a mid-scene quit
  // leaves nothing to resume into. A TRANSIENT scene (the Mu hub) stamps
  // nothing at all — enterable forever, invisible to the gate.
  if (!def.transient && !(w.account.ledger[sceneBegunKey(def)] ?? 0)) {
    bumpLedger(w.account.ledger, sceneBegunKey(def));
    w.accountDirty = true;
  }
  const zid = `scene_${id}`;
  const parent = w.zone;
  const z = mintCave(parent, eff.zone.seed, zid, eff.zone.tileset, {
    name: eff.zone.name,
    objective: { kind: 'none', ...(eff.zone.objectiveLabel ? { label: eff.zone.objectiveLabel } : {}) },
    noDeeper: true,
    ...(eff.zone.layoutType ? { layoutType: eff.zone.layoutType } : {}),
    ...(eff.zone.layoutParams ? { layoutParams: eff.zone.layoutParams } : {}),
  });
  sealStageZone(z, eff.zone);
  w.caveMap[zid] = z;
  w.scene = {
    def: eff, zoneId: zid, stageIx: 0, stageT: 0, begun: false, state: {},
    fell: false, casts: 0, bar: null, prompt: null, barAt: 'top',
    focus: null, mark: null, hudVeil: false, panelSeal: null, card: null, cardAck: false,
    fadeTarget: 1, fallBeat: false, landed: false, eventKey: `scene:${id}`,
  };
  // Born under black — the first card owns the reveal.
  w.screenFade = 1;
  // The off-graph entry: the way home is the return anchor, exactly the
  // sidezone idiom — a save written mid-scene resolves the player spot to
  // this surface anchor, so a quit resumes at the ordinary wake for free.
  const retLocal = w.seamlessSurfaceActive && w.seamless
    ? w.seamless.toLocal(parent.id, w.player.pos)
    : vec(w.player.pos.x, w.player.pos.y);
  w.caveReturn = { zoneId: parent.id, pos: retLocal, entryFrom: null };
  w.loadZone(zid, parent.id);
  // THE EMPTY-FIELD LAW: scripted ground opens with NOBODY on it. Whatever
  // a tileset's dress rows may mint as actors (a lea's gem cache, a den's
  // sleeper), the scene owns every body on its stage — only the party
  // remains, and every later arrival is a scene spawn by construction.
  for (let i = w.actors.length - 1; i >= 0; i--) {
    if (w.actors[i].team !== 'player') w.actors.splice(i, 1);
  }
  // THE FAR-FIELD DRESS: a boundless stage learns its own heart's palette
  // so the streamer can keep the country coming past the minted rim.
  if (eff.zone.boundless) w.scene.dress = buildSceneDress(w, z);
  if (eff.zone.road) w.scene.road = beginSceneRoad(w, eff.zone.road);
  if (eff.zone.skyCycle !== undefined) w.scene.skyTime = eff.zone.skyCycle * DAY_LENGTH;
  return true;
}

/** Scripted ground is sealed, silent, and rewardless: no spoils mints, no
 *  ambient packs or events, no way out on foot (entry falls back to zone
 *  center; the script alone decides when you leave), no secrets asking to
 *  be found mid-cinematic. The mint's caveDepth already shelters the sky
 *  and bars every world event. */
const TUTORIAL_UNSAFE_STAMPS = new Set([
  'camp', 'structure', 'cave', 'crypt_gate', 'ravine', 'chasm', 'abyssal_rent', 'hate_rent',
]);

function sealStageZone(z: ZoneDef, zone: SceneZoneSpec): void {
  z.level = zone.level;
  z.spoils = 'none';
  z.packDensity = 0;
  z.cohort = 'authored';
  z.packs = { count: [0, 0], size: [0, 0], table: [] };
  z.exits = [];
  if (z.layout) {
    z.layout = z.layout.filter(row => row.kind !== 'camp'
      && (!(zone.boundless && zone.road) || !TUTORIAL_UNSAFE_STAMPS.has(row.kind)));
  }
  if (zone.boundless) {
    z.boundless = true;
    delete z.tiers;
    delete z.landmarks;
    delete z.compositions;
  }
  if (zone.castSeal) z.castSeal = zone.castSeal; // THE CAST SEAL — the stage spec's cast law stamps the ground
  z.theme = { ...z.theme, ...(zone.theme ?? {}) };
  delete z.theme.swelter;
  delete z.theme.windchill;
  delete z.theme.gaze;
  delete z.theme.pitfall;
  delete z.theme.lite;
  delete z.hollows;
  delete z.puzzles;
  delete z.scenery;
}

// ----------------------------------------------- the far-field dress stream --

/** THE FAR-FIELD PALETTE: sample the minted heart's own standing dress —
 *  plain bodies, carpets and scatter only. State-carriers and law-bearing
 *  kinds never stream: seed-paired mouths (the caveSeeds zip would shear),
 *  doors/wells/hollow seams (state), effect-carriers and hazard ground (a
 *  streamed trap is an ambush nobody authored), pit-fallers, spans,
 *  clearway discs (a road to nowhere), structure surfaces, and portal-clear
 *  keepers. Density is the heart's own per kind, thinned by the dial — the
 *  far field reads as the same country's shoulders, never a second heart. */
function buildSceneDress(w: World, z: ZoneDef): SceneDressState | undefined {
  const cfg = SCENE_CFG.dressStream;
  const skip = new Set<string>(cfg.skipKinds);
  const rows = new Map<string, { n: number; rMin: number; rMax: number; rot: boolean }>();
  for (const d of w.doodads) {
    if (d.door || d.well || d.hollow || d.effect || d.keep || d.label || d.fall || d.hitbox) continue;
    if (skip.has(d.kind)) continue;
    const rule = doodadRuleOf(d.kind);
    if (rule.seedPaired || rule.clearway || rule.spans || rule.effect
      || rule.hazardGround || rule.fall || rule.surface) continue;
    const e = rows.get(d.kind) ?? { n: 0, rMin: d.radius, rMax: d.radius, rot: false };
    e.n++;
    e.rMin = Math.min(e.rMin, d.radius);
    e.rMax = Math.max(e.rMax, d.radius);
    if (d.rot !== undefined) e.rot = true;
    rows.set(d.kind, e);
  }
  const heartArea = Math.max(1, z.size.w * z.size.h);
  const palette = [...rows.entries()].map(([kind, e]) => ({
    kind: kind as Doodad['kind'], rMin: e.rMin, rMax: e.rMax, rot: e.rot,
    perChunk: (e.n / heartArea) * cfg.chunk * cfg.chunk * cfg.thin,
  })).filter(p => p.perChunk > 0.02);
  return palette.length
    ? { palette, chunks: new Map(), heart: { w: z.size.w, h: z.size.h } }
    : undefined;
}

/** One chunk's pieces — a PURE function of (stage seed, chunk coords), so a
 *  culled chunk re-mints byte-identically when the walker returns. Spacing
 *  respects each kind's own rule against this chunk's earlier pieces (no
 *  retries: a refused roll just thins the field). */
function seedDressChunk(sc: SceneRuntime, cx: number, cy: number): Doodad[] {
  const ds = sc.dress!;
  const cfg = SCENE_CFG.dressStream;
  const salt = (Math.imul(cx, 0x9e3779b1) ^ Math.imul(cy, 0x85ebca6b) ^ sc.def.zone.seed) >>> 0;
  const rng = new Rng(salt);
  const pieces: Doodad[] = [];
  for (const row of ds.palette) {
    let n = Math.floor(row.perChunk);
    if (rng.next() < row.perChunk - n) n++;
    for (let i = 0; i < n && pieces.length < cfg.maxPerChunk; i++) {
      const pos = vec((cx + rng.next()) * cfg.chunk, (cy + rng.next()) * cfg.chunk);
      const radius = rng.range(row.rMin, row.rMax);
      const gap = (doodadRuleOf(row.kind).spacing ?? 0) + radius;
      if (pieces.some(q => Math.hypot(q.pos.x - pos.x, q.pos.y - pos.y) < gap + q.radius)) continue;
      const d: Doodad = { pos, radius, kind: row.kind };
      if (sc.road && !sceneRoadShoulder(sc.road, d)) continue;
      if (row.rot) d.rot = rng.range(-0.4, 0.4);
      pieces.push(d);
    }
  }
  return pieces;
}

/** THE FAR-FIELD DRESS STREAMER: keep seeded dress chunks alive around
 *  every seat on a boundless stage. Chunks inside the authored heart mark
 *  seeded-and-blank (generation already dressed them); fresh chunks seed
 *  only past the off-screen gap, and chunks far behind every seat drop
 *  losslessly (same salt → same pieces on return). Scene ground is
 *  local-by-construction (the prologue predates any remote wire; couch
 *  seats share this World and see the same doodads). */
function streamSceneDress(w: World, sc: SceneRuntime): void {
  const ds = sc.dress;
  if (!ds) return;
  const cfg = SCENE_CFG.dressStream;
  const seats = w.seats.map(s => s.actor.pos);
  if (!seats.length) return;
  let changed = false;
  for (const p of seats) {
    const cx0 = Math.floor((p.x - cfg.reach) / cfg.chunk), cx1 = Math.floor((p.x + cfg.reach) / cfg.chunk);
    const cy0 = Math.floor((p.y - cfg.reach) / cfg.chunk), cy1 = Math.floor((p.y + cfg.reach) / cfg.chunk);
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = `${cx},${cy}`;
        if (ds.chunks.has(key)) continue;
        const midX = (cx + 0.5) * cfg.chunk, midY = (cy + 0.5) * cfg.chunk;
        // The heart's footprint is already dressed — mark and move on.
        if (midX > -cfg.chunk && midX < ds.heart.w + cfg.chunk
          && midY > -cfg.chunk && midY < ds.heart.h + cfg.chunk) {
          ds.chunks.set(key, []);
          continue;
        }
        // Fresh terrain lands off-screen, never at the feet.
        if (seats.some(s => Math.hypot(s.x - midX, s.y - midY) < cfg.seedAhead)) continue;
        const pieces = seedDressChunk(sc, cx, cy);
        ds.chunks.set(key, pieces);
        if (pieces.length) {
          w.doodads.push(...pieces);
          changed = true;
        }
      }
    }
  }
  for (const [key, pieces] of ds.chunks) {
    const [cx, cy] = key.split(',').map(Number);
    const midX = (cx + 0.5) * cfg.chunk, midY = (cy + 0.5) * cfg.chunk;
    if (seats.some(s => Math.hypot(s.x - midX, s.y - midY) < cfg.cull)) continue;
    ds.chunks.delete(key);
    if (pieces.length) {
      const drop = new Set(pieces);
      w.doodads = w.doodads.filter(d => !drop.has(d));
      changed = true;
    }
  }
  if (changed) w.markDoodadsChanged();
}

// ------------------------------------------------------------- the driver --

/** The director tick — hooked in World.update on RAW dt, BEFORE the
 *  timeflow gate's early return (scenes own their holds and must breathe
 *  through them). Yields only to the true pause (a 'menu' hold). */
export function updateScene(w: World, dt: number): void {
  const sc = w.scene;
  if (!sc) return;
  if (w.timeflow.heldBy('menu')) return;
  // The one screen-fade owner while a scene runs (no real death can occur
  // under the covenant, so the mode-respawn fader stays quiet by construction).
  // Clamped [0,1] outright: a hostile dt (a rewound timer, a QA harness's
  // synthetic clock meeting a live rAF) must never ramp the dark past full.
  w.screenFade = Math.max(0, Math.min(1, sc.fadeTarget > w.screenFade
    ? Math.min(sc.fadeTarget, w.screenFade + SCENE_CFG.fade.up * dt)
    : Math.max(sc.fadeTarget, w.screenFade - SCENE_CFG.fade.down * dt)));
  // The far-field dress rides every director tick while the party stands
  // on the stage (cheap: a handful of map lookups once the ring is seeded).
  if (w.zone.id === sc.zoneId) {
    streamSceneDress(w, sc);
    if (sc.road) streamSceneRoad(w, sc.road);
  }
  const spec = sc.def.stages[sc.stageIx];
  if (!spec) { endScene(w, sc); return; }
  const h = STAGES[spec.kind];
  if (!h) {
    console.warn(`[scenes] '${sc.def.id}' stage ${sc.stageIx}: unregistered kind '${spec.kind}' — skipped`);
    sc.stageIx++;
    sc.begun = false;
    return;
  }
  if (!sc.begun) {
    sc.begun = true;
    sc.stageT = 0;
    sc.state = {};
    sc.approaches?.clear();
    sc.state.skyFrom = sc.skyTime ?? w.time;
    h.begin?.(w, sc, spec);
  }
  if (sc.approaches?.size && sc.zoneId === w.zone.id && w.timeflow.worldScale() > 0) updateApproaches(w, sc.approaches);
  sc.stageT += dt;
  if (spec.sky && w.zone.id === sc.zoneId) {
    const t = Math.min(1, sc.stageT / Math.max(0.001, spec.sky.transitionSec));
    const k = t * t * (3 - 2 * t);
    const from = sc.state.skyFrom as number;
    sc.skyTime = from + (spec.sky.cycle * DAY_LENGTH - from) * k;
  }
  if (h.update(w, sc, spec, dt)) {
    sc.stageIx++;
    sc.begun = false;
    sc.bar = sc.def.stages[sc.stageIx]?.kind === 'reckoning' ? sc.interruptedObjective ?? null : null;
    sc.prompt = null;
    sc.mark = null;
    sc.focus = null;
    sc.hudVeil = false;
    sc.panelSeal = null;
    sc.landed = false;
  }
}

/** Stage list exhausted (the 'home' stage normally tears down; this is the
 *  belt under it). */
function endScene(w: World, sc: SceneRuntime): void {
  w.timeflow.release(SCENE_CFG.holdId);
  sc.focus = null;
  w.scene = null;
}

// -------------------------------------------------------------- the hooks --

/** THE COVENANT — called at the head of World.onPlayerDown: a player seat's
 *  lethal blow on scripted ground FELLS instead of kills. Returns true when
 *  the scene claimed the fall (the caller stops — no wipe, no mode respawn).
 *
 *  THE BODILY FALL (her ruling 2026-09-01): the seat goes DOWN through the
 *  world's own downed state — exactly onPlayerDown's co-op shape — so the
 *  fall reads as a death from its first frame (inputs refused, regeneration
 *  refused, life at zero). While another seat still stands (couch), that is
 *  the whole story: the ordinary revive law may raise them and the scene
 *  plays on. Once NO seat stands, the field is felled (fellSeats) and the
 *  script answers per stage: a stage that PLAYS the fall keeps it (the
 *  reckoning — the Father finishes the horn over the bodies); otherwise the
 *  fall LANDS on the nearest 'land' stage downstream (the wake card) after
 *  a funeral beat — every stage between is skipped, so a death before the
 *  Father is met never summons him: he is the wall you reach alive, and a
 *  player who fell to the tide got everything the road had to teach. A
 *  scene with no landing keeps the old guard (stood up, invulnerable) —
 *  never a stranded party. */
export function sceneInterceptFall(w: World, a: Actor): boolean {
  const sc = w.scene;
  if (!sc) return false;
  a.dead = false;
  a.downed = true;
  a.life = 0;
  a.casting = null;
  a.dash = null;
  const allyUp = w.seats.some(s => s.actor !== a && !s.actor.dead && !s.actor.downed);
  if (allyUp) return true;
  const cur = STAGES[sc.def.stages[sc.stageIx]?.kind ?? ''];
  if (cur?.onFell === 'play' || cur?.onFell === 'land') { fellSeats(w, sc); return true; }
  for (let i = sc.stageIx + 1; i < sc.def.stages.length; i++) {
    if (STAGES[sc.def.stages[i]?.kind ?? '']?.onFell !== 'land') continue;
    fellSeats(w, sc);
    sc.stageIx = i;
    sc.begun = false;
    sc.bar = null;
    sc.prompt = null;
    sc.mark = null;
    sc.focus = null;
    sc.hudVeil = false;
    sc.panelSeal = null;
    sc.fallBeat = true;
    sc.landed = true;
    return true;
  }
  // No landing anywhere downstream: the old guard — stood up, guarded, the
  // scene walks on (a downed party with nowhere to wake would be stranded).
  a.downed = false;
  a.life = 1;
  a.invulnerable = true;
  a.untargetable = true;
  sc.fell = true;
  return true;
}

/** One seat-pressed cast landed (World.applyInputs) — the drill counts them. */
export function sceneNoteCast(w: World): void {
  if (w.scene) w.scene.casts++;
}

/** The DOM layer's card continue (probes call it directly — the engine
 *  never requires a DOM to finish a scene). */
export function sceneCardAck(w: World): void {
  const sc = w.scene;
  if (sc?.card) sc.cardAck = true;
}

// ---------------------------------------------------------- spawn plumbing --

/** One scene body: ringed off the hero, already hunting (the wave-frenzy
 *  overlay), and REWARDLESS — noBounty seals xp/loot/gems/orbs whole, the
 *  eventKey scopes it to the scene. */
function spawnSceneBody(w: World, sc: SceneRuntime, defId: string, level: number, bearing?: Vec2): Actor {
  const m = w.createMonster(defId, level, 'enemy');
  let at: Vec2;
  if (bearing) {
    const angle = Math.atan2(bearing.y, bearing.x) + rand(-0.36, 0.36);
    const r = rand(SCENE_CFG.entryBand[0], SCENE_CFG.entryBand[1]);
    at = vec(w.player.pos.x + Math.cos(angle) * r, w.player.pos.y + Math.sin(angle) * r);
  } else {
    at = w.swarmEntryPoint(w.player.pos, SCENE_CFG.entryBand);
  }
  m.pos = w.clampPos(vec(at.x + rand(-30, 30), at.y + rand(-30, 30)), m.radius);
  if (WAVE_CFG.frenzy) w.applyWaveFrenzy(m, WAVE_CFG.frenzy);
  m.noBounty = true;
  m.eventKey = sc.eventKey;
  w.actors.push(m);
  w.presentFactionEntrance(m);
  return m;
}

function pourRows(w: World, sc: SceneRuntime, rows: SceneSpawnRow[], ids: number[], approaches = true, bearing?: Vec2): void {
  for (const r of rows) {
    for (let i = 0; i < r.count; i++) {
      const body = spawnSceneBody(w, sc, r.def, r.level ?? w.zone.level, bearing);
      ids.push(body.id);
      if (approaches && r.approach) (sc.approaches ??= new Map()).set(body.id, r.approach);
    }
  }
}

/** Spend the cue once, where the advancing body can actually be seen. */
function updateApproaches(w: World, pending: Map<number, SceneApproach>): void {
  for (const [id, cue] of pending) {
    const body = w.actorById(id);
    if (!body || body.dead) { pending.delete(id); continue; }
    if (body.emergeUntil !== undefined && body.emergeUntil > w.time) continue;
    if (!w.seats.some(({ actor, merc }) => !merc && !actor.dead && !actor.downed && actor.tier === body.tier
      && dist(actor.pos, body.pos) <= cue.range && w.lineOfSight(actor.pos, body.pos, actor.tier, body.tier))) continue;
    w.flashes.push({ pos: { ...body.pos }, radius: body.radius * cue.scale, color: body.color,
      recoveryCueTier: body.tier, arrivalActorId: id, fx: worldMoment(cue.motif), life: cue.seconds, maxLife: cue.seconds });
    pending.delete(id);
  }
}

function aliveOf(w: World, ids: number[]): number {
  let n = 0;
  for (const a of w.actors) if (!a.dead && ids.includes(a.id)) n++;
  return n;
}

/** THE FELLED FIELD (her pass 2026-08-31): a scene death is BODILY. The old
 *  guard alone left a "dead" hero walking, casting, and visibly
 *  regenerating under the sinking dark — an un-death — and a runner past
 *  the nova's rim was never touched at all. Every seat goes DOWN through
 *  the world's own downed state, so the whole lock arrives from standing
 *  law: applyInputs refuses the seat, regeneration refuses the body,
 *  kill() can't re-enter the death path, and no ally stands to revive.
 *  Life reads honest zero, the guards keep whatever still mills around
 *  off the bodies, and a blast's own knockback still rides out (the hurl
 *  IS the death read). Called by the covenant the moment no seat stands
 *  and by the reckoning's blast (idempotent). The 'mu' and 'home' stages
 *  stand the slain back up by hand — "nobody truly dies" is intact. */
function fellSeats(w: World, sc: SceneRuntime): void {
  for (const seat of w.seats) {
    const a = seat.actor;
    if (a.dead) continue;
    a.downed = true;
    a.life = 0;
    a.casting = null;
    a.dash = null; // willed motion ends; the blast's own hurl (push) rides out
    a.invulnerable = true;
    a.untargetable = true;
  }
  sc.fell = true;
}

/** THE ENRAGE's surge: compress the commander's live muster to its last
 *  breaths (the bar visibly leaps — the whole tell IS the show). */
function surgeCast(col: Actor, s: SceneReckoningStage): void {
  const c = col.casting;
  if (!c || c.inst.def.id !== s.verb) return;
  const left = Math.max(0.2, s.enrageLeftSec ?? 1.2);
  c.elapsed = Math.max(c.elapsed, c.total - left);
}

// -------------------------------------------------------------- core kinds --

registerSceneStage('card', {
  onFell: 'land',
  begin(w, sc) {
    // THE FUNERAL BEAT: a fall that just landed here keeps the world in view
    // over the body for a breath before the dark is allowed to rise.
    sc.fadeTarget = sc.fallBeat ? 0 : 1;
    sc.bar = null;
    sc.prompt = null;
  },
  update(w, sc, spec) {
    const s = spec as SceneCardStage;
    if (sc.fallBeat) {
      if (sc.stageT < SCENE_CFG.fallWaitSec) return false;
      sc.fallBeat = false;
      sc.fadeTarget = 1;
    }
    if (w.screenFade < 0.995) return false; // the dark arrives first
    if (!sc.card) {
      // A landing card may speak to the early fall (the Father never met).
      sc.card = sc.landed && s.fallCard ? s.fallCard : s.card;
      sc.cardAck = false;
      // The whole sim holds under the card — a story page, not a pause menu.
      w.timeflow.hold({ id: SCENE_CFG.holdId, scale: 0, kind: 'cinematic' });
    }
    if (!sc.cardAck) return false;
    sc.card = null;
    return true;
  },
});

registerSceneStage('drill', {
  onFell: 'skip',
  begin(w, sc, spec) {
    w.timeflow.release(SCENE_CFG.holdId);
    sc.fadeTarget = 0;
    sc.barAt = (spec as SceneDrillStage).hud ?? 'hero';
    sc.state.goalIx = 0;
    sc.state.acc = 0;
    sc.state.castBase = sc.casts;
    sc.state.last = vec(w.player.pos.x, w.player.pos.y);
  },
  update(w, sc, spec, _dt) {
    const s = spec as SceneDrillStage;
    const st = sc.state as { goalIx: number; acc: number; castBase: number; last: Vec2 };
    // Footwork accrues on the hero's own displacement (jitter-floored) —
    // no input hook needed, the body's truth is the count.
    const p = w.player.pos;
    const step = dist(p, st.last);
    if (step > SCENE_CFG.moveEpsilon) st.acc += step;
    st.last = vec(p.x, p.y);
    let goal = s.goals[st.goalIx];
    let frac = 0;
    while (goal) {
      frac = goal.kind === 'move'
        ? Math.min(1, st.acc / goal.amount)
        : Math.min(1, (sc.casts - st.castBase) / goal.amount);
      if (frac < 1) break;
      st.goalIx++;
      st.acc = 0;
      st.castBase = sc.casts;
      st.last = vec(p.x, p.y);
      goal = s.goals[st.goalIx];
      frac = 0;
    }
    sc.bar = { label: s.label, frac: Math.min(1, (st.goalIx + frac) / Math.max(1, s.goals.length)) };
    sc.prompt = goal?.prompt ?? null;
    return st.goalIx >= s.goals.length;
  },
});

registerSceneStage('clash', {
  onFell: 'skip',
  begin(w, sc, spec) {
    const s = spec as SceneClashStage;
    sc.barAt = s.hud ?? 'hero';
    const ids: number[] = [];
    const bearing = s.teaching && sc.road ? sc.road.axis : undefined;
    pourRows(w, sc, s.spawns, ids, true, bearing);
    sc.state.ids = ids;
    sc.state.clearedAt = null;
    sc.state.panT = 0;
    const first = ids.length ? w.actorById(ids[0]) : undefined;
    sc.state.panPos = first ? vec(first.pos.x, first.pos.y) : null;
    if (s.announce) {
      w.text(vec(w.player.pos.x, w.player.pos.y - 60), s.announce, s.announceColor ?? '#c8b070', 14);
    }
  },
  update(w, sc, spec, dt) {
    const s = spec as SceneClashStage;
    const st = sc.state as { ids: number[]; clearedAt: number | null; panT?: number; panPos?: Vec2 | null };
    const alive = aliveOf(w, st.ids);
    if (s.label) {
      sc.bar = { label: s.label, frac: st.ids.length ? (st.ids.length - alive) / st.ids.length : 1 };
    }
    if (alive === 0 && st.clearedAt === null) {
      st.clearedAt = sc.stageT;
      sc.mark = null;
    }
    if (s.pan) {
      const cp = SCENE_CFG.clashPan;
      const target = st.ids.map(id => w.actorById(id)).find((a): a is Actor => !!a && !a.dead);
      if (target) st.panPos = vec(target.pos.x, target.pos.y);
      const lookOut = target !== undefined && st.clearedAt === null && sc.stageT < cp.travelSec + cp.dwellSec;
      const step = lookOut ? dt : -dt * (cp.travelSec / Math.max(0.01, cp.backSec));
      st.panT = Math.max(0, Math.min(cp.travelSec, (st.panT ?? 0) + step));
      if (st.panT > 0 && st.panPos) {
        const t = st.panT / cp.travelSec;
        const k = t * t * (3 - 2 * t);
        const home = w.player.pos;
        sc.focus = vec(home.x + (st.panPos.x - home.x) * k, home.y + (st.panPos.y - home.y) * k);
      } else {
        sc.focus = null;
      }
      if (!lookOut && target && st.clearedAt === null) {
        sc.mark = { id: target.id, color: s.announceColor ?? target.color };
      }
    }
    return st.clearedAt !== null && sc.stageT - st.clearedAt >= s.pauseSec;
  },
});

registerSceneStage('assault', {
  onFell: 'skip',
  begin(w, sc, spec) {
    sc.barAt = (spec as SceneAssaultStage).hud ?? 'top';
    sc.state.next = 0;
    sc.state.lastPour = 0;
    sc.state.ids = [];
    sc.state.distance = 0;
    sc.state.last = vec(w.player.pos.x, w.player.pos.y);
    sc.state.farthest = sc.road ? sceneRoadCoordinates(sc.road, w.player.pos).along : 0;
    sc.interruptedObjective = undefined;
  },
  update(w, sc, spec) {
    const s = spec as SceneAssaultStage;
    const st = sc.state as { next: number; lastPour: number; ids: number[];
      distance: number; farthest: number; last: Vec2 };
    while (st.next < s.rows.length && sc.stageT >= s.rows[st.next].at) {
      const row = s.rows[st.next];
      pourRows(w, sc, row.spawns, st.ids);
      if (row.announce) {
        w.text(vec(w.player.pos.x, w.player.pos.y - 60), row.announce, row.announceColor ?? '#c8b070', 14);
      }
      st.lastPour = sc.stageT;
      st.next++;
    }
    // Past the script's tail, the last row REPOURS on its cadence — the
    // tide that never ebbs (the whole point of this road).
    const every = s.repeatLastEvery ?? 0;
    if (every > 0 && s.rows.length > 0 && st.next >= s.rows.length && sc.stageT - st.lastPour >= every) {
      const last = s.rows[s.rows.length - 1];
      pourRows(w, sc, last.spawns, st.ids, last.repeatApproaches);
      st.lastPour = sc.stageT;
    }
    if (s.objective) {
      const goal = s.objective;
      if (goal.progress.kind === 'road' && sc.road) {
        const p = w.player;
        const along = sceneRoadCoordinates(sc.road, p.pos).along;
        // Credit new forward travel in the objective's cardinal direction
        // whether the hero stays on the road proper or fights across the
        // ground beside it. Backtracking and knockback earn nothing.
        if (!p.dead && !p.downed && !p.push && along > st.farthest) {
          st.distance += along - st.farthest;
        }
        st.farthest = Math.max(st.farthest, along);
        st.last = vec(p.pos.x, p.pos.y);
      }
      const amount = goal.progress.kind === 'road' ? st.distance : sc.stageT;
      // The cap also guards giant dt/displacements and misconfigured data.
      const interruptAt = Math.max(0.01, Math.min(0.99, goal.interruptAt));
      const frac = Math.min(interruptAt, amount / Math.max(1, goal.progress.amount));
      sc.bar = { label: goal.label, frac };
      sc.prompt = goal.prompt;
      if (frac >= interruptAt || sc.stageT >= s.surviveSec) {
        sc.interruptedObjective = { ...sc.bar };
        return true;
      }
      return false;
    }
    if (s.label) sc.bar = { label: s.label, frac: Math.min(1, sc.stageT / s.surviveSec) };
    return sc.stageT >= s.surviveSec;
  },
});

registerSceneStage('reckoning', {
  onFell: 'play',
  begin(w, sc, spec) {
    const s = spec as SceneReckoningStage;
    // THE AGENCY BEAT: the commander arrives just past the screen's edge —
    // rewardless like every scene body, posted so it holds its ground — and
    // the world is NEVER held (release whatever a prior beat left standing:
    // the stage is self-sufficient wherever the fall fast-forwards from).
    w.timeflow.release(SCENE_CFG.holdId);
    const col = w.createMonster(s.def, s.level, 'enemy');
    const at = w.swarmEntryPoint(w.player.pos, [s.spawnDist, s.spawnDist + 60]);
    col.pos = w.clampPos(vec(at.x, at.y), col.radius);
    col.noBounty = true;
    col.eventKey = sc.eventKey;
    col.aiPost = vec(col.pos.x, col.pos.y);
    // THE MUSTER STANDS ALONE: the whole kit is banned from the AI picker —
    // the commander freelances nothing while the director owns the beat (a
    // direct useSkill never reads the bans, so the ordered verb still flies).
    for (const inst of col.skills) if (inst) (col.aiSkillBans ??= new Set()).add(inst.def.id);
    w.actors.push(col);
    w.presentFactionEntrance(col, undefined, 'immediate');
    const duration = Math.min(2, s.graceSec);
    if (!s.arrival) {
      w.text(vec(col.pos.x, col.pos.y - col.radius - 26), col.name, s.announceColor ?? '#e8c87a', 17);
    }
    if (s.announce) {
      w.text(vec(w.player.pos.x, w.player.pos.y - 60), s.announce, s.announceColor ?? '#c8b070', 14);
    }
    // Nobody arrives here felled any more: a fall upstream LANDS on the wake
    // (the covenant's landing law) — the Father is met alive or not at all.
    sc.mark = { id: col.id, color: col.color, arrival: s.arrival?.motif, duration };
    sc.focus = null; // the agency beat owns no camera — the eye walks only for the fire-off
    sc.state.colId = col.id;
    sc.state.cast = false;
    sc.state.blastAt = null;
    sc.bar = sc.interruptedObjective ?? null;
    sc.barAt = 'top';
    sc.prompt = null;
  },
  update(w, sc, spec, dt) {
    const s = spec as SceneReckoningStage;
    const st = sc.state as {
      colId: number; cast: boolean; blastAt: number | null;
      enraged?: boolean; everOrdered?: boolean; panT?: number; flared?: boolean; arrivalShown?: boolean;
      surged?: boolean;
    };
    const col = w.actors.find(a => a.id === st.colId);
    // THE DEAD-COMMANDER LANE (the mechanics-breaker's net): a Father who is
    // somehow truly finished just fades the stage forward — the wake and Mu
    // follow as ever. Never an immunity, never a lock, never a refusal print.
    if (!col || col.dead) {
      // Even a mechanics-breaker cannot turn the unfinished journey into a
      // living exit. Keep the existing mortal commander and Mu safety net.
      fellSeats(w, sc);
      sc.mark = null; sc.focus = null; sc.fadeTarget = 1;
      return w.screenFade >= 0.995;
    }
    // Composite equipment is seated by World.updateParts. Start the entrance
    // on its real mount, retaining the commander's original grace deadline.
    const end = sc.mark?.duration ?? 0;
    if (s.arrival && !st.arrivalShown && sc.stageT < end) {
      const mount = s.arrival.part ? col.partActors?.find(part => !part.dead && part.defId === s.arrival!.part) : col;
      if (mount) {
        const radius = mount.radius * (s.arrival.scale ?? (mount === col ? .64 : 1.95));
        w.flashes.push({ pos: { ...mount.pos }, radius, color: mount.color, recoveryCueTier: mount.tier,
          arrivalActorId: mount.id, fx: worldMoment(s.arrival.motif), life: end - sc.stageT, maxLife: end });
        st.arrivalShown = true;
      }
    }
    // THE FIELD-FALL SURGE (her ruling 2026-09-01): the tide may fell the
    // whole party while the Father still musters — the covenant lays them
    // bodily down in place (this stage PLAYS the fall) and he has nothing
    // left to wait for: the live muster surges to its last breaths, the
    // witness walks the eye out over the bodies, and the horn still ends
    // the road on screen. A muster ordered over a felled field opens
    // surged (below), so the beat stays tight either way.
    const fieldDown = !w.seats.some(s => !s.actor.dead && !s.actor.downed);
    if (fieldDown && st.blastAt === null && !st.surged && col.casting) {
      st.surged = true;
      surgeCast(col, s);
    }
    // THE ENRAGE (show, never tell): bled below the floor, the Father does
    // not shrug — he HURRIES. A visible fury takes him (the rally his own
    // voice-part preaches, turned inward), the ground kicks, and the cast
    // bar SURGES to its last breaths. He stays honestly mortal throughout;
    // the surge simply makes finishing him a race nobody was meant to win.
    if (s.floorFrac > 0 && !st.enraged && col.life <= col.maxLife() * s.floorFrac) {
      st.enraged = true;
      col.applyStatus('rally', 0, 3, 'the last breath');
      w.shake = Math.max(w.shake, SCENE_CFG.blastShake * 0.5);
      surgeCast(col, s);
    }
    // Order the verb after the grace beat — a fresh instance every time,
    // and THE CLOCK YIELDS TO THE DIRECTOR: cooldowns live ACTOR-side by
    // def id (Actor.cooldowns), so whatever stamped the verb's clock — a
    // press that slipped in before the ban bound, a completed earlier
    // muster — is cleared before the order; no clock can refuse the beat.
    // A refusal (mid-recovery, a stun landing the same tick) retries next
    // tick.
    if (!st.cast && sc.stageT >= s.graceSec && !col.isStunned() && !col.heldBy) {
      col.cooldowns.delete(s.verb);
      col.cooldownTotals.delete(s.verb);
      if (col.casting && col.casting.inst.def.id !== s.verb) col.casting = null;
      const inst = SKILLS[s.verb] ? makeSkillInstance(SKILLS[s.verb], 1) : null;
      if (!inst) {
        console.warn(`[scenes] reckoning verb '${s.verb}' is not a registered skill`);
        st.cast = true;
        st.blastAt = sc.stageT;
        fellSeats(w, sc); // the degrade lane inherits the end — the card still narrates a fall
      } else if (w.useSkill(col, inst, vec(col.pos.x, col.pos.y))) {
        st.cast = true;
        st.everOrdered = true;
        // A muster ordered mid-fury — or over a felled field — opens already
        // surged: the enrage survives interrupts (delay stays real, the race
        // stays lost), and a dead field is never made to wait ten breaths.
        if (st.enraged || fieldDown) surgeCast(col, s);
      }
    }
    // THE PATIENCE BELT (QA: the stage must NEVER strand the tutorial): a
    // muster that has NEVER been ordered well past its grace — some lane
    // the clears above don't cover — degrades exactly like the missing-verb
    // lane: fade forward to the wake. Better a skipped blast than a
    // stranded player beating on an inert Father. Gated on everOrdered:
    // once one muster has genuinely opened, interrupts and re-arms are the
    // machinery WORKING — the belt must never race a live re-arm.
    if (!st.cast && !st.everOrdered && sc.stageT >= s.graceSec + SCENE_CFG.musterPatienceSec) {
      console.warn(`[scenes] reckoning verb '${s.verb}' refused past patience — degrading to the fade`);
      st.cast = true;
      st.blastAt = sc.stageT;
      fellSeats(w, sc);
    }
    if (st.cast && st.blastAt === null && !col.casting) {
      if (col.isStunned() || col.heldBy != null) {
        // Interrupted — the player's honest little victory. Delay is real;
        // denial is not: the muster re-arms the moment the body is free
        // (and the next muster's tail flares + pans afresh).
        st.cast = false;
        st.flared = false;
      } else {
        // The verb has resolved — the field is felled. The nova already
        // caught everyone it reached at the one death chokepoint (the
        // covenant's guard); the sweep makes the end BODILY for every seat
        // — the runner past its rim included. The horde it spent honestly.
        st.blastAt = sc.stageT;
        sc.mark = null;
        w.shake = Math.max(w.shake, SCENE_CFG.blastShake);
        fellSeats(w, sc);
      }
    }
    if (st.blastAt !== null && sc.stageT - st.blastAt >= s.blastWaitSec) {
      sc.fadeTarget = 1;
      if (w.screenFade >= 0.995) { sc.focus = null; return true; }
    }
    // THE WITNESS (her pass 2026-08-31): the fire-off is ALWAYS seen —
    // however far the road has carried the player, the eye walks to the
    // Father for the muster's last breaths, watches the horn fire, holds
    // through the detonation, then comes home to the fallen body for the
    // dark. The renderer SNAPS to sc.focus (drawn == scripted, no easing
    // forked there), so the director walks the point itself: smoothstep
    // out over travelSec, home at the backSec pace. An interrupt mid-pan
    // walks the eye back the same way — the muster re-arms, and agency
    // keeps its camera until the next tail.
    {
      const fp = SCENE_CFG.firePan;
      const castLeft = col.casting && col.casting.inst.def.id === s.verb
        ? col.casting.total - col.casting.elapsed : null;
      const eyeOut = st.blastAt !== null
        ? sc.stageT - st.blastAt < fp.dwellSec
        : castLeft !== null && castLeft <= fp.leadSec;
      // THE FLARE: the pan's first beat is the Father's own wind-up read —
      // the enrage's fury worn visibly (now guaranteed a witness) and the
      // ground kicking under him as the bar enters its last breaths.
      if (eyeOut && st.blastAt === null && !st.flared) {
        st.flared = true;
        col.applyStatus('rally', 0, 3, 'the reckoning');
        w.shake = Math.max(w.shake, SCENE_CFG.blastShake * 0.5);
      }
      const step = eyeOut ? dt : -dt * (fp.travelSec / Math.max(0.01, fp.backSec));
      st.panT = Math.max(0, Math.min(fp.travelSec, (st.panT ?? 0) + step));
      if (st.panT > 0) {
        const t = st.panT / fp.travelSec;
        const k = t * t * (3 - 2 * t); // smoothstep — the fabric's one ease
        const home = w.player.pos;
        sc.focus = vec(home.x + (col.pos.x - home.x) * k, home.y + (col.pos.y - home.y) * k);
      } else if (!eyeOut) {
        sc.focus = null; // k = 0 IS the hero — the release is seamless by construction
      }
    }
    return false;
  },
});

registerSceneStage('home', {
  onFell: 'play',
  begin(w, sc) {
    // Teardown, whole: release the hold, heal the hero for the wake, walk
    // the one surface road home (this unwinds the off-graph return state and
    // discards the staging zone's actors with the zone), and delete the
    // minted ground so not even the session cache remembers it.
    w.timeflow.release(SCENE_CFG.holdId);
    sc.focus = null;
    const p = w.player;
    p.invulnerable = false;
    p.untargetable = false;
    p.downed = false; // the felled field's exit — a slain hero wakes standing
    p.life = p.maxLife();
    p.fillResources();
    w.loadZone(START_ZONE);
    delete w.caveMap[sc.zoneId];
    // COMPLETION is the only stamp that counts: the scene never plays again,
    // and the RUN begins here — its first save (charDirty → the shell's
    // prompt persist) is this bedside wake, never a scene beat.
    if (!(w.account.ledger[sc.def.ledger] ?? 0)) bumpLedger(w.account.ledger, sc.def.ledger);
    w.accountDirty = true;
    w.charDirty = true;
    w.charSaveUrgent = true;
    sc.fadeTarget = 0;
  },
  update(w, sc) {
    if (w.screenFade > 0.005) return false;
    endScene(w, sc);
    return false; // endScene nulled the runtime — nothing left to advance
  },
});

// ------------------------------------------------------- the mu stage (hub) --
// THE HUB BETWEEN LIVES (data/mu.ts): the hero stands as a wisp in a zone of
// nothing; the class roster stands as shaded apparitions in three arcs — the
// dealt hand AWAKE, known classes outside the hand VEILED, undiscovered ones as
// faint unknown cowls. A still linger by an awake vessel fills the scene bar
// and posts a CLASS REQUEST the shell polls (muTakeClassRequest) to open that
// class's card; taking it builds the run's whole new world outside, so this
// stage never completes and never restores anything.

/** One standing apparition's live row (per-stage scratch). */
interface MuApp {
  id: number;
  classId: string | null;
  rank: 'awake' | 'veiled' | 'faint';
  /** THE OFFERED CONTRACT (engine/muDeal.ts): the mode id this awake vessel
   *  stands offered under (null = an ordinary mortal waking). The body wears
   *  the contract's marker status — the drawn tell; the card reads this. */
  offer: string | null;
  /** The commune linger (seconds engaged + still). */
  t: number;
  /** Latch: fired (awake) or refused (veiled) — re-arms on step-out. */
  noted: boolean;
}

export interface MuState {
  guestDwell?: Map<Actor, {id:number; t:number}>;
  apps?: MuApp[];
  classReq?: string | null;
  /** THE NEAREST LAW: the one vessel engaged this frame (actor id), or null. */
  engagedId?: number | null;
  /** THE GLOBE, derived by THE RING LAW (engine/muRing.ts) at the seating —
   *  the wrap keeps its void beyond the outermost ring at any count. */
  wrap?: { radius: number; reentry: number };
}

const muZoneId = (): string => `scene_${MU_SCENE_ID}`;

/** THE HAND LAW + THE OFFERED CONTRACT — the deal is engine/muDeal.ts's ONE
 *  pure function of the account (seeded off its own history, so a
 *  re-entered Mu keeps its hand and its offers within a sitting); this only
 *  SEATS what it returns: three arcs of bodies, the rank markers, and the
 *  offered vessel's contract status (the drawn tell). */
function muSpawnApparitions(w: World, sc: SceneRuntime, st: MuState): MuApp[] {
  const deal = muDeal(w.account);
  // THE RING LAW (engine/muRing.ts): where each rank STANDS is derived from
  // how many stand — a readable seat gap widens the crescent, closes it into
  // a ring, then grows it; ranks stack outward; the globe's wrap keeps its
  // void beyond the outermost seat.
  const rings = muRings({ awake: deal.awake.length, veiled: deal.veiled.length, faint: deal.faintN });
  st.wrap = rings.wrap;
  const cx = w.arena.w / 2, cy = w.arena.h / 2;
  const apps: MuApp[] = [];
  const seat = (defId: string, classId: string | null, rank: MuApp['rank'],
    th: number, r: number): void => {
    const m = w.createMonster(defId, 1, 'player');
    m.pos = w.clampPos(vec(cx + Math.cos(th) * r, cy + Math.sin(th) * r), m.radius);
    // THE GAZE: born looking at its mark (the wisp) — never a snap later.
    m.facing = muGazeAngle(w, m);
    m.facingPrev = m.facing;
    m.noBounty = true;
    m.eventKey = sc.eventKey;
    if (rank === 'veiled') m.applyStatus('mu_veiled', 0, 1, 'Mu');
    if (rank === 'faint') m.applyStatus('mu_faint', 0, 1, 'Mu');
    // THE OFFERED CONTRACT: an awake vessel the deal offered under a
    // contract wears that contract's marker (ModeOfferSpec.status) — the
    // red ember the player reads before a word is said.
    const offer = rank === 'awake' && classId ? deal.offers.get(classId) ?? null : null;
    const offerStatus = offer ? MODE_BY_ID[offer]?.muOffer?.status : undefined;
    if (offerStatus) m.applyStatus(offerStatus, 0, 1, 'Mu');
    w.actors.push(m);
    apps.push({ id: m.id, classId, rank, offer, t: 0, noted: false }); // offer = the muDeal roll
  };
  // THE DEAL's three arcs (engine/muDeal.ts) on THE RING LAW's seats: the
  // hand, the veiled pool, the cowls — seat order = deal order.
  deal.awake.forEach((c, i) => seat(apparitionDefId(c.id), c.id, 'awake', rings.awake.angles[i], rings.awake.radius));
  deal.veiled.forEach((c, i) => seat(apparitionDefId(c.id), c.id, 'veiled', rings.veiled.angles[i], rings.veiled.radius));
  for (let i = 0; i < deal.faintN; i++) {
    seat(APPARITION_UNKNOWN_ID, null, 'faint', rings.faint.angles[i], rings.faint.radius);
  }
  return apps;
}

/** THE GAZE (MU_CFG.gaze): the bearing a vessel's eyes hold — toward the
 *  live wisp, the wake point, or due south (screen y grows downward). */
function muGazeAngle(w: World, a: { pos: Vec2 }): number {
  const g = MU_CFG.gaze;
  if (g.at === 'south') return Math.PI / 2;
  const t = g.at === 'wisp' ? w.player.pos : vec(w.arena.w / 2, w.arena.h / 2);
  return Math.atan2(t.y - a.pos.y, t.x - a.pos.x);
}

/** Swing `from` toward `to` by at most `cap` radians (cap <= 0 = instant). */
function muTurnToward(from: number, to: number, cap: number): number {
  if (cap <= 0) return to;
  const d = angleDiff(from, to);
  return Math.abs(d) <= cap ? to : from + Math.sign(d) * cap;
}

registerSceneStage('mu', {
  onFell: 'play',
  begin(w, sc, spec) {
    const s = spec as SceneMuStage;
    w.timeflow.release(SCENE_CFG.holdId);
    sc.focus = null;
    sc.mark = null;
    sc.hudVeil = true;
    // THE PANEL SEAL: the hub's listed hero pages stay shut while the wisp
    // stands (World.panelSealed is the one read the toggles + tray share).
    sc.panelSeal = MU_CFG.sealPanels.ids.length
      ? { ids: new Set<string>(MU_CFG.sealPanels.ids), line: MU_CFG.sealPanels.line, ink: MU_CFG.sealPanels.ink } : null;
    sc.barAt = 'hero';
    // THE GROUND — two roads in, one place: the standalone hub scene IS this
    // zone already (sceneBegin minted it); the prologue arrives from its own
    // staging ground and mints Mu beside it, off-graph like everything else.
    const zid = muZoneId();
    if (w.zone.id !== zid) {
      if (!w.caveMap[zid]) {
        const z = mintCave(w.zone, MU_ZONE.seed, zid, MU_ZONE.tileset, {
          name: MU_ZONE.name,
          objective: { kind: 'none', ...(MU_ZONE.objectiveLabel ? { label: MU_ZONE.objectiveLabel } : {}) },
          noDeeper: true,
        });
        sealStageZone(z, MU_ZONE);
        w.caveMap[zid] = z;
      }
      w.loadZone(zid, w.zone.id);
      // THE EMPTY-FIELD LAW again at this door — Mu opens with nobody on it.
      for (let i = w.actors.length - 1; i >= 0; i--) {
        if (w.actors[i].team !== 'player') w.actors.splice(i, 1);
      }
    }
    // COMPLETION AT THE THRESHOLD (the prologue): the tutorial is LIVED the
    // moment the spirit arrives — a quit from Mu re-opens Mu on the next
    // Begin (the shell's veteran lane), never the war again.
    if (s.stampComplete && !(w.account.ledger[sc.def.ledger] ?? 0)) {
      bumpLedger(w.account.ledger, sc.def.ledger);
      w.accountDirty = true;
    }
    // THE WISP: a small guarded light between lives — no kit, no vitals to
    // lose, ethereal ink. Nothing here is ever restored: taking a vessel
    // builds a whole new world, so the swap is honest by construction.
    const p = w.player;
    // Drop the Reliquary's stats and grants at entry, before filling vitals.
    // recalcPlayer keeps them suppressed for every later rebuild in Mu.
    p.relicEffectsSuppressed = true;
    w.recalcPlayer();
    p.invulnerable = true;
    p.untargetable = true;
    p.downed = false; // the felled field's exit — a downed seat eats its own inputs (applyInputs)
    p.life = p.maxLife();
    p.fillResources();
    p.casting = null;
    p.push = null;
    p.dash = null;
    p.look = MU_CFG.wisp.look;
    p.cosmeticKind = 'wisp';
    p.color = MU_CFG.wisp.color;
    p.radius = MU_CFG.wisp.radius;
    for (let i = 0; i < p.skills.length; i++) p.skills[i] = null;
    const st = sc.state as MuState;
    st.apps = muSpawnApparitions(w, sc, st);
    st.classReq = null;
    st.engagedId = null;
    sc.fadeTarget = 0;
    // The standing instruction is a YOUNG account's line only (her word:
    // veterans know the drift — keep the stillness for them).
    sc.prompt = w.account.runRecords.length < MU_CFG.promptRuns ? MU_CFG.prompt : null;
  },
  update(w, sc, _spec, dt) {
    const st = sc.state as MuState;
    const apps = st.apps ?? [];
    if (w.zone.id !== muZoneId()) return false;
    const p = w.player;
    // THE GLOBE (her word): far enough into the nothing and it WRAPS — the
    // spirit pops out the antipode still walking the same bearing, so every
    // long drift leads right back to the vessels. The rim is pure void (the
    // arcs end well inside it; the motes are screen-space), so the seam is
    // invisible by construction — the camera just keeps following a light
    // through nothing.
    {
      const cx = w.arena.w / 2, cy = w.arena.h / 2;
      const dxw = p.pos.x - cx, dyw = p.pos.y - cy;
      const dw = Math.hypot(dxw, dyw);
      // THE RING LAW derives the globe: the wrap stands `wrap.clear` past the
      // outermost seat (muRings), the authored dials its floor.
      const wrap = st.wrap ?? { radius: MU_CFG.wrap.radius, reentry: MU_CFG.wrap.reentry };
      if (dw > wrap.radius) {
        const fromX = p.pos.x, fromY = p.pos.y;
        const k = wrap.reentry / dw;
        p.pos.x = cx - dxw * k;
        p.pos.y = cy - dyw * k;
        p.push = null;
        p.dash = null;
        // THE CONTINUOUS EYE: bank the teleport so the abyss's parallax
        // strata never see it — the camera jumps, the deep field does not,
        // and the wrap leaves no residual shift at all (her seam note).
        w.ambientCamShift.x += p.pos.x - fromX;
        w.ambientCamShift.y += p.pos.y - fromY;
      }
    }
    // THE YOUNG PROMPT: the standing instruction speaks only while the
    // account is still learning the drift (few completed runs) — a veteran's
    // Mu keeps its stillness, and the vessels speak through approach alone.
    const young = w.account.runRecords.length < MU_CFG.promptRuns;
    // THE NEAREST LAW (2026-09-13, her word — "standing adjacent to a class
    // might read as the ADJACENT class"): ONE vessel engages at a time — the
    // nearest by SURFACE distance within the dwell reach, seat order breaking
    // an exact tie — and every other row stands un-engaged (timer zeroed,
    // latch re-armed: a step from one vessel toward the next re-arms the
    // one left behind). THE RING LAW's disjoint reach means the nearest is
    // normally the ONLY one in reach; this is the belt for a patched gap.
    // The gaze still turns every vessel, engaged or not.
    let nearest: { row: MuApp; a: Actor; d: number } | null = null;
    for (const row of apps) {
      const a = w.actors.find(x => x.id === row.id);
      if (!a) continue;
      // THE GAZE (MU_CFG.gaze): the vessel's eyes follow their mark — the
      // drifting wisp by default — swinging at turnRate so the turn reads
      // as attention, never a snap. aims:false bodies wear no tick and no
      // mind turns them, so this is the one hand on an apparition's facing.
      a.facing = muTurnToward(a.facing, muGazeAngle(w, a), MU_CFG.gaze.turnRate * dt);
      const d = dist(p.pos, a.pos) - a.radius; // surface distance
      if (d <= MU_CFG.dwell.radius && (!nearest || d < nearest.d)) nearest = { row, a, d };
    }
    st.engagedId = nearest?.row.id ?? null;
    for (const row of apps) {
      if (row === nearest?.row) continue;
      row.t = 0;
      row.noted = false; // step-out re-arms the latch (the Dwell law)
    }
    // Match the live Mu couch rule. Only awake vessels accept a guest.
    // Keep each guest's clock separate from the host's card request.
    if (w.couchActive() || st.guestDwell?.size) {
      const clocks = st.guestDwell ??= new Map();
      for (const actor of clocks.keys()) {
        if (!w.seats.some(s => s.couch && s.actor === actor && !actor.dead)) clocks.delete(actor);
      }
      for (const gs of w.seats) {
        if (!gs.couch || gs.actor.dead) continue;
        const guest = gs.actor;
        let best: MuApp | undefined;
        let gap = Infinity;
        for (const row of apps) {
          if (row.rank !== 'awake' || !row.classId) continue;
          const vessel = w.actorById(row.id);
          if (!vessel) continue;
          const d = dist(guest.pos, vessel.pos) - vessel.radius;
          if (d <= MU_CFG.dwell.radius && d < gap) { best = row; gap = d; }
        }
        if (!best || best.classId === gs.meta.classDef.id || !w.seatIdle(gs)) {
          clocks.delete(guest);
          continue;
        }
        const prev = clocks.get(guest);
        const t = (prev?.id === best.id ? prev.t : 0) + dt;
        if (t < MU_CFG.dwell.sec) { clocks.set(guest, { id:best.id, t }); continue; }
        clocks.delete(guest);
        const cls = CLASSES.find(c => c.id === best.classId);
        if (cls) {
          gs.meta.classDef = cls;
          gs.meta.name = guest.name = cls.name;
          guest.color = cls.color;
          guest.look = cls.look;
          guest.guestVessel = { id:best.id, at:w.time };
          void rand(-10, 10); // former class-name floater's drift
        }
      }
    }
    sc.bar = null;
    if (!nearest) {
      sc.prompt = young ? MU_CFG.prompt : null;
      return false; // Mu never completes — the pick rebuilds the world outside.
    }
    const { row, a } = nearest;
    if (row.rank === 'faint') {
      if (young) sc.prompt = MU_CFG.faintLine;
      return false;
    }
    if (row.rank === 'veiled') {
      const pending = !!row.classId && w.account.pendingClassUnlocks.has(row.classId);
      const line = pending ? MU_CFG.pendingLine : MU_CFG.veiledLine;
      if (!row.noted) {
        row.noted = true;
        a.vesselAnswer = { at: w.time, pending };
        void rand(-10, 10); // keep the former float's seeded drift draw
      }
      if (young) sc.prompt = line;
      return false;
    }
    // AWAKE: the still linger fills the bar, then posts the class request
    // (consumed until step-out, so a closed card never re-pops in place).
    sc.prompt = null;
    if (row.noted) return false;
    if (!w.playerIdle()) {
      row.t = 0;
      return false;
    }
    row.t += dt;
    sc.bar = { label: a.name, frac: Math.min(1, row.t / MU_CFG.dwell.sec) };
    if (row.t >= MU_CFG.dwell.sec) {
      row.noted = true;
      st.classReq = row.classId;
      sc.bar = null;
    }
    return false; // Mu never completes — the pick rebuilds the world outside.
  },
});

/** Is the running scene sitting on its Mu stage? (The shell's label/veil
 *  switches read this — one predicate, engine-owned.) */
export function muStageLive(w: World): boolean {
  return !!w.scene && w.scene.def.stages[w.scene.stageIx]?.kind === 'mu';
}

/** Take (and clear) the Mu stage's pending class request — the shell polls
 *  this beside the dwell flags and opens that class's card. */
export function muTakeClassRequest(w: World): string | null {
  const sc = w.scene;
  if (!sc) return null;
  const st = sc.state as MuState;
  const r = st.classReq ?? null;
  if (r) st.classReq = null;
  return r;
}

/** THE OFFERED CONTRACT's read (engine/muDeal.ts): the mode id the AWAKE
 *  vessel of `classId` stands offered under this waking, or null for an
 *  ordinary mortal waking. The shell hands it to the card beside the class
 *  request so the card opens pre-sworn; a pure read of the stage's seated
 *  deal — the same row whose marker status the body wears. */
export function muOfferOf(w: World, classId: string): string | null {
  const sc = w.scene;
  if (!sc || !muStageLive(w)) return null;
  const st = sc.state as MuState;
  return st.apps?.find(r => r.rank === 'awake' && r.classId === classId)?.offer ?? null;
}

/** THE NEAREST LAW's read: the ONE vessel the wisp engages this frame (the
 *  nearest surface within the dwell reach), or null — the same row whose
 *  linger fills the bar; HUD, dev lanes and the probe read it here. */
export function muEngagedVessel(w: World): { id: number; classId: string | null; rank: MuApp['rank']; offer: string | null } | null {
  const sc = w.scene;
  if (!sc || !muStageLive(w)) return null;
  const st = sc.state as MuState;
  const row = st.engagedId == null ? undefined : st.apps?.find(r => r.id === st.engagedId);
  return row ? { id: row.id, classId: row.classId, rank: row.rank, offer: row.offer } : null;
}

// THE MARK — the attention fabric's chevron on whatever body the running
// scene marks (the agency reckoning's commander). A source, never a draw:
// the generic edge-pointer pass renders it, and skips it while on-screen.
registerAttentionSource((w: World) => {
  const m = w.scene?.mark;
  if (!m) return [];
  const a = w.actors.find(x => x.id === m.id);
  if (!a || a.dead) return [];
  return [{
    id: 'scene_mark', pos: { x: a.pos.x, y: a.pos.y },
    color: m.color, glyph: '☠', label: a.name, z: 3,
    crest: m.arrival ? { motif: m.arrival, age: Math.min(1, (w.scene?.stageT ?? 0) / (m.duration || 1)) } : undefined,
  }];
});
