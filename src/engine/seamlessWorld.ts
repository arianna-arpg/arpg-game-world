// ---------------------------------------------------------------------------
// SEAMLESS WORLD COORDINATOR — mounts main's unchanged ZoneDef + generateLayout
// regions onto one continuous world-space TiledWalkField, streams neighbor
// regions in/out into standard ZoneMemory, switches active region pointers on
// border crossing in O(1) with zero coordinate rebase, enforces Sanctuary town
// gates, and drives cross-border enemy pursuit + faction skirmishes.
// ---------------------------------------------------------------------------

import { angleTo, clamp, dist, rand, randInt, vec, type Vec2 } from '../core/math';
import { withSeededRandom } from '../core/rng';
import { holdClassOf } from '../data/harborholds';
import { FACTIONS, factionStance, MONSTERS } from '../data/monsters';
import { isDormant } from './ai';
import { clearSquadBlackboards, notifySquadActorDeath } from './ai/squadBlackboard';
import { areEnemyFactionsHostile, isProtectedDormantActor } from './diplomacy';
import { sidezoneOf, type SidezoneDef } from '../data/sidezones';
import { objectiveSeals, START_ZONE, type ZoneDef, type ZoneExitDef, type ZoneTheme } from '../data/zones';
import { siteZoneExits } from './exitSiting';
import { instanceArmature } from './skills';
import { PORTAL_EDGE_INSET } from './worldgen';
type Dir = ZoneExitDef['side'];
import { DEFAULT_CELL, GridWalkField } from '../world/gridWalk';
import { holdGateApron, holdGateDoor, holdStructureIn } from '../world/harborholds';
import { exitInside } from '../world/shape';
import {
  BORDER_DOODAD_SIDE, compactInPlace, isSeamlessSurfaceZone, projectOntoPolyline,
  SEAMLESS_CFG, SeamlessAtlasLayout,
  type RegionSeatRect, type SeamCrossing, type ThemeBlendSample, type ThemeWeightSample,
} from '../world/seamlessRegions';
import { TiledWalkField } from '../world/tiledWalk';
import type { BoundsPiece } from '../world/shape';
import { Actor } from './actor';
import type { CreepField } from './creep';
import { bindEliteRetinue, commanderAffixOf } from './eliteAffixes';
import type { FieldCurioSite } from './fieldCurios';
import type { FogField } from './fog';
import { spillBearing, type GeyserField } from './geysers';
import { MAGIC_PACKS } from '../data/magicPacks';
import { restoreMagicPackRuntime } from './magicPackMechanics';
import { restoreMovementTether, savedMovementTether } from './movementTether';
import type { AnnexSpec, Doodad, HollowSpec, PlacedRoom, PlacedStructure } from './levelgen';
import type { OccSite } from './occurrences';
import type { PuzzleRun } from './puzzles';
import { buildZoneSpans, type SpanField } from './spans';
import type { ActiveTheaterRun } from './theater';
import { landingTier, tierFloorAt } from './tiers';
import { placeTrack, type PlacedTrack, type TrackSpec } from './tracks';
import { trapAnchor, type PlacedTrapwork, type TrapEffectRow, type TrapTrigger, type TrapworkSpec } from './trapworks';
import type { SpringWellSite } from './wells';
import { persistedCurioMemoState } from './zoneActivitiesRuntime';
import { captureZoneContents, ZONE_MEMORY_CFG, type ZoneContents } from './zonecontents';
import { reconcileMountedRegionAutonomy, stepLod1OffPlanePatrol } from './ai/lod';
import type { Chest, GemDrop, World, ZoneExit } from './world';

export interface StagedHoldFixture {
  pos: Vec2;
  charge: number;
  doodad: Doodad;
  pourAt: number;
  recoup: number;
  holdRead?: { contested: boolean; draining: boolean; recouping: boolean };
}

export interface StagedRegionSlice {
  walk: GridWalkField;
  spawnAt: Vec2 | null;
  seed: number;
  doodads: Doodad[];
  structures: PlacedStructure[];
  actors: Actor[];
  speakerRows: [number, unknown][];
  chests: Chest[];
  shrines: World['shrines'];
  altars: World['altars'];
  fonts: World['fonts'];
  drops: GemDrop[];
  springWells: SpringWellSite[];
  fieldCurios: FieldCurioSite[];
  playerCorpses: World['playerCorpses'];
  spires: StagedHoldFixture[];
  rifts: StagedHoldFixture[];
  pyres: StagedHoldFixture[];
  digs: StagedHoldFixture[];
  occs: OccSite[];
  puzzles: PuzzleRun[];
  harvestNodes: World['harvestNodes'];
  caveEntrances: Parameters<World['pushSeamlessPrivateFixtures']>[0];
  portalExits: ZoneExit[];
  dimGates: { pos: Vec2; dimId: string; radius: number }[];
  encounters: World['encounters'];
  vocationSites: Parameters<World['pushSeamlessPrivateFixtures']>[1];
  waypointPos: Vec2 | null;
  zoneEntry: Vec2;
  objectiveDone: boolean;
  objectiveLost: boolean;
  cull: { need: number; kills: number } | null;
  offering: { altarIdx: number; offered: number; need: number } | null;
  procession: World['procession'];
  wave: number;
  waveActive: boolean;
  waveTimer: number;
  escapeTimer: number;
  spireReinforceAt: number;
  charBorn: number | undefined;
  theaterSpots: { camps: Vec2[]; pois: Vec2[] };
  theaterVisit: number;
  theaterQuiet: boolean;
  theaterAmbientBudget: number;
  theaterRuns: ActiveTheaterRun[];
  hasVendorCounter: boolean;
  mercOutpost: World['mercOutpost'];
  zoneHollows: HollowSpec[];
  openedHollows: Set<string>;
  zoneAnnexSpecs: AnnexSpec[];
  annexOpen: Set<string>;
  arenaShape: 'rect' | 'ellipse';
  arenaPieces: BoundsPiece[];
  fog: FogField | null;
  creep: CreepField | null;
  tracks: PlacedTrack[];
  trapworks: PlacedTrapwork[];
  geysers: GeyserField | null;
  breachPos: Vec2 | null;
  descentSite: { delverId: number; platform: Vec2 } | null;
  bossRun: World['bossRun'];
  crusadeWorksAt: Vec2 | null;
  litePois: Vec2[];
  snowCover?: number;
  hadMemory: boolean;
  memorySavedAt: number | undefined;
}

export interface MountedRegionRuntime {
  zoneId: string;
  def: ZoneDef;
  seat: RegionSeatRect;
  seed: number;
  spawnAtWorld: Vec2 | null;
  waypointPos: Vec2 | null;
  zoneEntry: Vec2;
  objectiveDone: boolean;
  objectiveLost: boolean;
  cull: { need: number; kills: number } | null;
  offering: { offered: number; need: number; altarObj: World['altars'][number] | null } | null;
  procession: World['procession'];
  wave: number;
  waveActive: boolean;
  waveTimer: number;
  escapeTimer: number;
  spireReinforceAt: number;
  packageAskEngaged: boolean;
  spires: StagedHoldFixture[];
  rifts: StagedHoldFixture[];
  pyres: StagedHoldFixture[];
  digs: StagedHoldFixture[];
  occs: OccSite[];
  puzzles: PuzzleRun[];
  harvestNodes: World['harvestNodes'];
  springWells: SpringWellSite[];
  fieldCurios: FieldCurioSite[];
  charBorn: number | undefined;
  theaterSpots: { camps: Vec2[]; pois: Vec2[] };
  theaterVisit: number;
  theaterQuiet: boolean;
  theaterAmbientBudget: number;
  theaterDwellSec: number;
  theaterBeatIdx: number;
  theaterPour: Map<string, number>;
  theaterRuns: ActiveTheaterRun[];
  theaterEntryRolled: boolean;
  nemesisRolled: boolean;
  arrivalNoted: boolean;
  hadMemory: boolean;
  memorySavedAt: number | undefined;
  hasVendorCounter: boolean;
  mercOutpost: World['mercOutpost'];
  zoneHollows: HollowSpec[];
  openedHollows: Set<string>;
  zoneAnnexSpecs: AnnexSpec[];
  annexOpen: Set<string>;
  arenaShape: 'rect' | 'ellipse';
  arenaPieces: BoundsPiece[];
  fog: FogField | null;
  creep: CreepField | null;
  spans: SpanField | null;
  geysers: GeyserField | null;
  breachPos: Vec2 | null;
  descentSite: { delverId: number; platform: Vec2 } | null;
  bossRun: World['bossRun'];
  crusadeWorksAt: Vec2 | null;
  holdfastSite: unknown;
  fractureRun: unknown;
  ritualSite: unknown;
  amalgamSite: unknown;
  droveScene: unknown;
  strayScene: unknown;
  wispScene: unknown;
  huntFootprint: { pos: Vec2 } | null;
  huntBeast: Actor | null;
  speakerIds: number[];
  doors: Doodad[];
  syncedExitCount: number;
  exitSnap: ExitSnapshotItem[];
  townSignature: string;
  warlordFaction: string | null;
  enteredRuntimes: boolean;
  snowCover: number;
  dirty: boolean;
  playerVisited?: boolean;
  lastMemoDigest?: number;
}

export interface ExitSnapshotItem {
  to: string;
  side: string;
  lock: string;
  crossDim: boolean;
}

function snapshotExitsOf(def: ZoneDef): ExitSnapshotItem[] {
  const out: ExitSnapshotItem[] = new Array(def.exits.length);
  for (let i = 0; i < def.exits.length; i++) {
    const e = def.exits[i];
    out[i] = { to: e.to, side: e.side ?? '', lock: e.lock ?? '', crossDim: !!e.crossDim };
  }
  return out;
}

function exitsEqualSnap(exits: ZoneDef['exits'], snap: readonly ExitSnapshotItem[]): boolean {
  if (exits.length !== snap.length) return false;
  for (let i = 0; i < exits.length; i++) {
    const e = exits[i];
    const s = snap[i];
    if (e.to !== s.to || (e.side ?? '') !== s.side || (e.lock ?? '') !== s.lock || !!e.crossDim !== s.crossDim) {
      return false;
    }
  }
  return true;
}

function shiftRect(r: { x: number; y: number; w: number; h: number }, ox: number, oy: number): void {
  r.x += ox;
  r.y += oy;
}

function shiftRoom(rm: PlacedRoom, ox: number, oy: number): void {
  for (const r of rm.rects) shiftRect(r, ox, oy);
  for (const w of rm.windows) {
    w.x += ox;
    w.y += oy;
  }
}

function pointRectDist(p: Vec2, s: RegionSeatRect): number {
  const dx = p.x < s.originPx.x ? s.originPx.x - p.x : p.x > s.originPx.x + s.w ? p.x - (s.originPx.x + s.w) : 0;
  const dy = p.y < s.originPx.y ? s.originPx.y - p.y : p.y > s.originPx.y + s.h ? p.y - (s.originPx.y + s.h) : 0;
  return Math.hypot(dx, dy);
}

function resetActorPoseTrail(a: Actor): void {
  if (a.posPrev) {
    a.posPrev.x = a.pos.x;
    a.posPrev.y = a.pos.y;
  }
  if (a.worm) {
    const segs = a.worm.segments;
    for (let i = 0; i < segs.length; i++) {
      segs[i].x = a.pos.x;
      segs[i].y = a.pos.y;
    }
  }
}

function trailWormSegments(a: Actor): void {
  const w = a.worm;
  if (!w) return;
  let prev = a.pos;
  for (let i = 0; i < w.segments.length; i++) {
    const seg = w.segments[i];
    const dx = prev.x - seg.x;
    const dy = prev.y - seg.y;
    const d = Math.hypot(dx, dy);
    if (d > w.spacing) {
      const pull = (d - w.spacing) / d;
      seg.x += dx * pull;
      seg.y += dy * pull;
    }
    prev = seg;
  }
}

interface PendingRegionMount {
  zoneId: string;
  fromZoneId?: string;
  stage: 0 | 1 | 2 | 3;
  slice?: StagedRegionSlice;
}

/** Sidezone stairs that climb UPWARD into upper building floors (`z = +1, +2, ...`)
 *  rather than descending into subterranean strata (`z = -1, -2, ...`). */
export const UPWARD_SIDEZONE_KINDS = new Set<string>([
  'manor_stair',
  'attic_stair',
  'city_stair',
  'garret_stair',
  'basilica_stair',
]);

export interface SeamlessPlaneLiveStash {
  actors: Actor[];
  speakerRows: [number, unknown][];
  doodads: Doodad[];
  structures: PlacedStructure[];
  chests: Chest[];
  shrines: World['shrines'];
  altars: World['altars'];
  fonts: World['fonts'];
  playerCorpses: World['playerCorpses'];
  exits: ZoneExit[];
  encounters: World['encounters'];
  drops: GemDrop[];
  orbs: World['orbs'];
  remnants: World['remnants'];
  corpses: World['corpses'];
  tracks: PlacedTrack[];
  trapworks: PlacedTrapwork[];
  springWells: SpringWellSite[];
  fieldCurios: FieldCurioSite[];
  treasureCritters: World['treasureCritters'];
  caveEntrances: Parameters<World['pushSeamlessPrivateFixtures']>[0];
  vocationSites: Parameters<World['pushSeamlessPrivateFixtures']>[1];
  dimGates: { pos: Vec2; dimId: string; radius: number }[];
  derived: ReturnType<World['extractSeamlessPlaneFixtures']>['derived'];
  liteSnapshots: { zoneId: string; def: ZoneDef; seed: number; pois: Vec2[]; geysers: GeyserField | null }[];
  activeRegionId: string;
}

interface PrewarmedLayeredSlice {
  destId: string;
  dest: ZoneDef;
  parentId: string;
  targetZ: number;
  seat: RegionSeatRect;
  nudged: boolean;
  localReturn: Vec2;
  playerLevel: number;
  slice?: StagedRegionSlice;
  stage: 0 | 1 | 2;
}

interface PrewarmedUnderpassSurfaceSlice {
  zoneId: string;
  def: ZoneDef;
  seat: RegionSeatRect;
  slice?: StagedRegionSlice;
  stage: 0 | 1 | 2;
}

export interface LayeredParentLink {
  parentZoneId: string;
  parentZ: number;
  localPos: Vec2;
  kind: string;
  seed: number;
  underSpan?: string;
  tier?: number;
  entryFrom?: string | null;
}

export interface LayeredRegionProvenance {
  zoneId: string;
  z: number;
  primaryParentId: string;
  linksByParent: Map<string, LayeredParentLink>;
}

export interface LayerPursuitTicket {
  actor: Actor;
  fromZ: number;
  toZ: number;
  linkFromPos: Vec2;
  linkToPos: Vec2;
  toRegionId: string;
  toTier: number;
  createdAt: number;
  expiresAt: number;
}

export class SeamlessPlaneState {
  readonly z: number;
  readonly atlas: SeamlessAtlasLayout;
  readonly walk: TiledWalkField;
  readonly mounted = new Map<string, MountedRegionRuntime>();
  readonly pendingMounts = new Map<string, PendingRegionMount>();
  pendingCapSweep = false;
  readonly mountedSeatList: RegionSeatRect[] = [];
  readonly mountedAndNeighborSeats: RegionSeatRect[] = [];
  readonly mountedSanctuarySeats: RegionSeatRect[] = [];
  hasMountedLockedGateOrPocket = false;
  hasMountedTiers = false;
  hasMountedColdBiome = false;
  readonly unlockedCompByRegion = new Map<string, number>();
  readonly partyReachableRegions = new Set<string>();
  readonly lockedDirectPairs = new Set<string>();
  readonly liteRegistrations = new Map<string, { def: ZoneDef; seed: number; pois: Vec2[]; geysers: GeyserField | null }>();
  readonly subterraneanAdj = new Map<string, Set<string>>();
  readonly carvedSeamKeys = new Set<string>();
  groundCacheToken: object = {};
  liveStash: SeamlessPlaneLiveStash | null = null;

  constructor(z: number, worldSeed: number) {
    this.z = z;
    this.atlas = new SeamlessAtlasLayout(((worldSeed >>> 0) ^ Math.imul(z, 0x9e3779b1)) >>> 0);
    this.walk = new TiledWalkField(DEFAULT_CELL, z === 0 ? 'verge' : 'wall');
  }

  clear(reseed?: number): void {
    this.mounted.clear();
    this.pendingMounts.clear();
    this.pendingCapSweep = false;
    this.mountedSeatList.length = 0;
    this.mountedAndNeighborSeats.length = 0;
    this.mountedSanctuarySeats.length = 0;
    this.hasMountedLockedGateOrPocket = false;
    this.hasMountedTiers = false;
    this.hasMountedColdBiome = false;
    this.unlockedCompByRegion.clear();
    this.partyReachableRegions.clear();
    this.lockedDirectPairs.clear();
    this.liteRegistrations.clear();
    this.subterraneanAdj.clear();
    this.carvedSeamKeys.clear();
    this.walk.clear();
    if (reseed !== undefined) {
      this.atlas.reset(((reseed >>> 0) ^ Math.imul(this.z, 0x9e3779b1)) >>> 0);
    } else {
      this.atlas.reset();
    }
    this.groundCacheToken = {};
    this.liveStash = null;
  }
}

export class SeamlessCoordinator {
  active = false;
  activeZ = 0;
  surfaceEpoch = 0;
  mountedTopologyRev = 0;
  readonly planes = new Map<number, SeamlessPlaneState>();
  private currentPlane: SeamlessPlaneState;
  private readonly itemRegion = new WeakMap<object, string>();
  private readonly borderDoodads = new WeakSet<Doodad>();
  private readonly holdfastRolled = new Set<string>();
  private readonly bannerCooldown = new Map<string, number>();
  private readonly skirmishCooldown = new Map<string, number>();
  private lastSyncedZoneCount = -1;
  private streamTick = 0;
  private tagActorsLen = 0;
  private tagActorsTail: Actor | undefined;
  private tagDoodadsLen = 0;
  private tagDoodadsTail: Doodad | undefined;
  private readonly tagListWatermarks = new WeakMap<readonly unknown[], { len: number; tail: unknown }>();
  private readonly combinedZoneProxy: Record<string, ZoneDef>;
  private lastHeroSurfaceSeat: RegionSeatRect | null = null;
  private readonly mapNearSeatsScratch: RegionSeatRect[] = [];
  private readonly seenMountedSeamsScratch = new Set<string>();
  private liveMapMemoX = NaN;
  private liveMapMemoY = NaN;
  private liveMapMemoRev = -1;
  private liveMapMemoZ = 9999;
  private readonly liveMapMemoOut = { x: 0, y: 0 };
  private readonly prewarmedLayered = new Map<string, PrewarmedLayeredSlice>();
  private readonly prewarmedUnderpassSurface = new Map<string, PrewarmedUnderpassSurfaceSlice>();
  private readonly layeredProvenance = new Map<string, LayeredRegionProvenance>();
  private readonly layerPursuitTickets: LayerPursuitTicket[] = [];
  private readonly crossLayerOriginRegionId = new WeakMap<Actor, string>();
  private readonly offPlaneHomeAnchors = new WeakMap<Actor, Vec2>();
  private readonly offPlaneWanderPhase = new WeakMap<Actor, number>();
  private lastPursuitCandidates: Actor[] = [];
  private adjSimAccum = 0;
  private lastPursuitTransferAt = -999;
  private lastLivingEarthCueAt = -999;

  constructor(private readonly world: World) {
    const p0 = new SeamlessPlaneState(0, world.manifest.seed);
    this.planes.set(0, p0);
    this.currentPlane = p0;
    this.combinedZoneProxy = new Proxy({} as Record<string, ZoneDef>, {
      get: (_t, prop: string) => this.world.zoneMap[prop] ?? this.world.caveMap[prop],
      has: (_t, prop: string) => (prop in this.world.zoneMap) || (prop in this.world.caveMap),
    });
  }

  get groundCacheToken(): object { return this.currentPlane.groundCacheToken; }
  get atlas(): SeamlessAtlasLayout { return this.currentPlane.atlas; }
  get walk(): TiledWalkField { return this.currentPlane.walk; }
  get mounted(): Map<string, MountedRegionRuntime> { return this.currentPlane.mounted; }
  get hasMountedLockedGateOrPocket(): boolean { return this.currentPlane.hasMountedLockedGateOrPocket; }
  private get pendingMounts(): Map<string, PendingRegionMount> { return this.currentPlane.pendingMounts; }
  private get pendingCapSweep(): boolean { return this.currentPlane.pendingCapSweep; }
  private set pendingCapSweep(v: boolean) { this.currentPlane.pendingCapSweep = v; }
  private get mountedSeatList(): RegionSeatRect[] { return this.currentPlane.mountedSeatList; }
  private get mountedSanctuarySeats(): RegionSeatRect[] { return this.currentPlane.mountedSanctuarySeats; }
  get isSurfacePlane(): boolean { return this.active && this.activeZ === 0; }

  getOrCreatePlane(z: number): SeamlessPlaneState {
    let p = this.planes.get(z);
    if (!p) {
      p = new SeamlessPlaneState(z, this.world.manifest.seed);
      this.planes.set(z, p);
    }
    return p;
  }

  surfacePlane(): SeamlessPlaneState {
    return this.getOrCreatePlane(0);
  }

  hasPlaneCacheToken(token: unknown): boolean {
    for (const p of this.planes.values()) {
      if (p.groundCacheToken === token) return true;
    }
    return false;
  }

  hasMountedTiers(): boolean {
    return this.currentPlane.hasMountedTiers;
  }

  hasMountedColdOrSnow(): boolean {
    if (this.currentPlane.hasMountedColdBiome) return true;
    for (const rt of this.currentPlane.mounted.values()) {
      if (rt.snowCover > 0) return true;
    }
    return false;
  }

  sampleLocalThemeAt(wx: number, wy: number): ThemeBlendSample {
    const zmap = this.activeZ === 0 ? this.world.zoneMap : this.combinedZoneProxy;
    const seats = this.currentPlane.mountedAndNeighborSeats.length > 0
      ? this.currentPlane.mountedAndNeighborSeats
      : this.atlas.seatList;
    return this.atlas.sampleThemeAt(wx, wy, zmap, this.world.zone.theme, seats, true);
  }

  private refreshPartyReachableRegions(): void {
    const plane = this.currentPlane;
    plane.partyReachableRegions.clear();
    if (!plane.hasMountedLockedGateOrPocket) return;
    const partyComps = new Set<number>();
    for (let si = 0; si < this.world.seats.length; si++) {
      const sa = this.world.seats[si].actor;
      const rid = this.regionIdAt(sa.pos.x, sa.pos.y) ?? this.world.zone?.id;
      if (rid) {
        const comp = plane.unlockedCompByRegion.get(rid);
        if (comp !== undefined) partyComps.add(comp);
      }
    }
    if (partyComps.size === 0 && this.world.zone?.id) {
      const comp = plane.unlockedCompByRegion.get(this.world.zone.id);
      if (comp !== undefined) partyComps.add(comp);
    }
    for (const [rid, comp] of plane.unlockedCompByRegion) {
      if (partyComps.has(comp)) plane.partyReachableRegions.add(rid);
    }
  }

  private refreshLockedGatePresence(): void {
    const plane = this.currentPlane;
    plane.unlockedCompByRegion.clear();
    plane.partyReachableRegions.clear();
    plane.lockedDirectPairs.clear();
    let hasLocked = false;
    const list = this.mountedSeatList;
    for (let i = 0; i < list.length; i++) {
      const zid = list[i].zoneId;
      const seams = this.atlas.seamsFor(zid);
      for (let si = 0; si < seams.length; si++) {
        const sm = seams[si];
        if (!sm.locked) continue;
        hasLocked = true;
        if (this.mounted.has(sm.aId) && this.mounted.has(sm.bId)) {
          const pk = sm.aId < sm.bId ? `${sm.aId}|${sm.bId}` : `${sm.bId}|${sm.aId}`;
          plane.lockedDirectPairs.add(pk);
        }
      }
    }
    plane.hasMountedLockedGateOrPocket = hasLocked;
    if (!hasLocked) return;

    let nextComp = 1;
    const q: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const rootId = list[i].zoneId;
      if (plane.unlockedCompByRegion.has(rootId)) continue;
      const cid = nextComp++;
      plane.unlockedCompByRegion.set(rootId, cid);
      q.length = 0;
      q.push(rootId);
      for (let qi = 0; qi < q.length; qi++) {
        const cur = q[qi];
        const seams = this.atlas.seamsFor(cur);
        for (let si = 0; si < seams.length; si++) {
          const sm = seams[si];
          if (sm.locked || sm.corridorBlocked) continue;
          const nb = sm.aId === cur ? sm.bId : sm.aId;
          if (!this.mounted.has(nb) || plane.unlockedCompByRegion.has(nb)) continue;
          plane.unlockedCompByRegion.set(nb, cid);
          q.push(nb);
        }
      }
    }
    this.refreshPartyReachableRegions();
  }

  isRegionPartyQuarantined(regionId: string): boolean {
    const plane = this.currentPlane;
    if (!plane.hasMountedLockedGateOrPocket) return false;
    if (!plane.unlockedCompByRegion.has(regionId)) return false;
    return !plane.partyReachableRegions.has(regionId);
  }

  private rebuildMountedSeatList(): void {
    const plane = this.currentPlane;
    this.mountedSeatList.length = 0;
    plane.mountedAndNeighborSeats.length = 0;
    this.mountedSanctuarySeats.length = 0;
    plane.hasMountedTiers = false;
    plane.hasMountedColdBiome = false;
    this.resetTagWatermarks();
    const seenNear = new Set<string>();
    for (const [id, rt] of this.mounted) {
      this.mountedSeatList.push(rt.seat);
      if (!seenNear.has(id)) {
        seenNear.add(id);
        plane.mountedAndNeighborSeats.push(rt.seat);
      }
      if (rt.def.tiers) plane.hasMountedTiers = true;
      if ((rt.def.theme.heat ?? 0.5) <= 0.08) plane.hasMountedColdBiome = true;
      if (this.activeZ === 0 && (id === START_ZONE || rt.def.kind === 'town'
        || (rt.def.objective.kind === 'safe' && (rt.def.exits.length > 0 || rt.def.layout.length > 0 || !!rt.def.port)))) {
        this.mountedSanctuarySeats.push(rt.seat);
      }
      const seams = this.atlas.seamsFor(id);
      for (let si = 0; si < seams.length; si++) {
        const sm = seams[si];
        const nbId = sm.aId === id ? sm.bId : sm.aId;
        if (seenNear.has(nbId)) continue;
        seenNear.add(nbId);
        const nbSeat = this.atlas.seats.get(nbId);
        if (nbSeat) plane.mountedAndNeighborSeats.push(nbSeat);
        const nbDef = this.world.zoneMap[nbId];
        if (nbDef && (nbDef.theme.heat ?? 0.5) <= 0.08) plane.hasMountedColdBiome = true;
      }
    }
    this.refreshLockedGatePresence();
  }

  resetAll(reseed?: number): void {
    let hadMounted = this.active;
    for (const p of this.planes.values()) {
      if (p.mounted.size > 0) hadMounted = true;
      p.clear(reseed ?? this.world.manifest.seed);
    }
    for (const z of [...this.planes.keys()]) {
      if (z !== 0) this.planes.delete(z);
    }
    this.activeZ = 0;
    this.currentPlane = this.planes.get(0)!;
    this.resetTagWatermarks();
    this.skirmishCooldown.clear();
    this.bannerCooldown.clear();
    this.holdfastRolled.clear();
    this.lastSyncedZoneCount = -1;
    this.lastHeroSurfaceSeat = null;
    this.liveMapMemoRev = -1;
    this.prewarmedLayered.clear();
    this.prewarmedUnderpassSurface.clear();
    this.world.clearAllAffordanceBoards();
    clearSquadBlackboards(this.world);
    this.world.settlements.clearTransientObjects();
    this.streamTick = 0;
    this.surfaceEpoch++;
    this.mountedTopologyRev++;
    this.active = false;
    if (hadMounted && this.world.seats.length > 0) {
      this.world.clearWorldEntitiesForSeamlessTransition();
    }
  }

  isMounted(zoneId: string): boolean {
    return this.mounted.has(zoneId);
  }

  seatOf(zoneId: string): RegionSeatRect | undefined {
    return this.atlas.seats.get(zoneId);
  }

  surfaceSeatOf(zoneId: string): RegionSeatRect | undefined {
    return this.surfacePlane().atlas.seats.get(zoneId);
  }

  invalidatePrewarmedEntrance(mouthDoodad: Doodad): void {
    for (let i = 0; i < this.world.getSeamlessCaveEntrances().length; i++) {
      const cm = this.world.getSeamlessCaveEntrances()[i];
      if (cm.mouth === mouthDoodad) {
        const parentId = this.ownerOfObject(cm, cm.pos);
        const candId = this.world.sidezoneIdFor(parentId, cm.kind, cm.seed, cm.underSpan);
        this.prewarmedLayered.delete(candId);
      }
    }
  }

  activeSeat(): RegionSeatRect | undefined {
    return this.atlas.seats.get(this.world.zone?.id);
  }

  hasRolledHoldfast(zoneId: string): boolean {
    return this.holdfastRolled.has(zoneId);
  }

  markHoldfastRolled(zoneId: string): void {
    this.holdfastRolled.add(zoneId);
  }

  /** True only when `toId` is a seamless surface zone AND shares a non-blocked
   *  corridor seam with `fromId`. Blocked corridors fall back to discrete portals! */
  hasWalkableSeam(fromId: string, toId: string): boolean {
    const dest = this.world.zoneMap[toId];
    if (!isSeamlessSurfaceZone(dest)) return false;
    const seam = this.findSeamBetween(fromId, toId);
    return !!seam && !seam.corridorBlocked;
  }

  /** Authoritative physical border side from `fromId` to `toId` when connected by a walkable seam. */
  seamSideBetween(fromId: string, toId: string): Dir | undefined {
    const seam = this.findSeamBetween(fromId, toId);
    if (!seam || seam.corridorBlocked) return undefined;
    return seam.aId === fromId ? seam.sideOnA : seam.sideOnB;
  }

  /** Surface `plane(0)` region directly above/below world-space `(wx, wy)` when
   *  exploring subterranean strata (`activeZ < 0`) or upper storeys (`activeZ > 0`). */
  surfaceOverworldDefAt(wx: number, wy: number): ZoneDef | null {
    const mru = this.lastHeroSurfaceSeat;
    if (mru && wx >= mru.originPx.x && wx <= mru.originPx.x + mru.w && wy >= mru.originPx.y && wy <= mru.originPx.y + mru.h) {
      const z = this.world.zoneMap[mru.zoneId];
      if (z) return z;
    }
    const surf = this.surfacePlane();
    const mList = surf.mountedSeatList;
    for (let i = 0; i < mList.length; i++) {
      const s = mList[i];
      if (wx >= s.originPx.x && wx <= s.originPx.x + s.w && wy >= s.originPx.y && wy <= s.originPx.y + s.h) {
        this.lastHeroSurfaceSeat = s;
        return this.world.zoneMap[s.zoneId] ?? null;
      }
    }
    const near = surf.atlas.seatsNearRect(wx, wy, wx, wy, 48, this.mapNearSeatsScratch);
    for (let i = 0; i < near.length; i++) {
      const s = near[i];
      if (wx >= s.originPx.x && wx <= s.originPx.x + s.w && wy >= s.originPx.y && wy <= s.originPx.y + s.h) {
        this.lastHeroSurfaceSeat = s;
        return this.world.zoneMap[s.zoneId] ?? null;
      }
    }
    const aid = this.world.surfaceAnchorZoneId();
    return aid ? (this.world.zoneMap[aid] ?? null) : null;
  }

  /** Continuous World Map coordinates for the live hero — interpolates subtly within
   *  surface region seats and smoothly along World Map roads while traversing transitional passes.
   *  When delving underground (`activeZ < 0`) or ascending upper storeys (`activeZ > 0`),
   *  projects continuous world `(wx, wy)` directly onto the surface `plane(0)` atlas above! */
  liveMapPos(heroPos: Vec2 = this.world.player.pos): { x: number; y: number } {
    const hero = heroPos;
    const useMemo = hero === this.world.player.pos;
    const qx = Math.round(hero.x * 0.5);
    const qy = Math.round(hero.y * 0.5);
    if (useMemo && qx === this.liveMapMemoX && qy === this.liveMapMemoY
      && this.liveMapMemoRev === this.mountedTopologyRev && this.liveMapMemoZ === this.activeZ) {
      return { x: this.liveMapMemoOut.x, y: this.liveMapMemoOut.y };
    }
    const storeMemo = (mx: number, my: number): { x: number; y: number } => {
      if (useMemo) {
        this.liveMapMemoX = qx;
        this.liveMapMemoY = qy;
        this.liveMapMemoRev = this.mountedTopologyRev;
        this.liveMapMemoZ = this.activeZ;
        this.liveMapMemoOut.x = mx;
        this.liveMapMemoOut.y = my;
      }
      return { x: mx, y: my };
    };
    const mru = this.lastHeroSurfaceSeat;
    if (mru && hero.x >= mru.originPx.x && hero.x <= mru.originPx.x + mru.w
      && hero.y >= mru.originPx.y && hero.y <= mru.originPx.y + mru.h) {
      const z = this.world.zoneMap[mru.zoneId];
      if (z) {
        return storeMemo(
          z.map.x + clamp((hero.x - (mru.originPx.x + mru.w * 0.5)) / 36, -24, 24),
          z.map.y + clamp((hero.y - (mru.originPx.y + mru.h * 0.5)) / 36, -24, 24),
        );
      }
    }
    const surf = this.surfacePlane();
    const mList = surf.mountedSeatList;
    for (let i = 0; i < mList.length; i++) {
      const s = mList[i];
      if (hero.x >= s.originPx.x && hero.x <= s.originPx.x + s.w
        && hero.y >= s.originPx.y && hero.y <= s.originPx.y + s.h) {
        const z = this.world.zoneMap[s.zoneId];
        if (!z) continue;
        this.lastHeroSurfaceSeat = s;
        return storeMemo(
          z.map.x + clamp((hero.x - (s.originPx.x + s.w * 0.5)) / 36, -24, 24),
          z.map.y + clamp((hero.y - (s.originPx.y + s.h * 0.5)) / 36, -24, 24),
        );
      }
    }
    const near = surf.atlas.seatsNearRect(hero.x, hero.y, hero.x, hero.y, SEAMLESS_CFG.passHalfW + 300, this.mapNearSeatsScratch);
    for (let i = 0; i < near.length; i++) {
      const s = near[i];
      if (hero.x >= s.originPx.x && hero.x <= s.originPx.x + s.w
        && hero.y >= s.originPx.y && hero.y <= s.originPx.y + s.h) {
        const z = this.world.zoneMap[s.zoneId];
        if (!z) continue;
        this.lastHeroSurfaceSeat = s;
        return storeMemo(
          z.map.x + clamp((hero.x - (s.originPx.x + s.w * 0.5)) / 36, -24, 24),
          z.map.y + clamp((hero.y - (s.originPx.y + s.h * 0.5)) / 36, -24, 24),
        );
      }
    }
    let bestSeam: SeamCrossing | null = null;
    let bestDist = Infinity;
    let bestU = 0;
    const testSeam = (seam: SeamCrossing): void => {
      if (seam.corridorBlocked || seam.waypoints.length < 2) return;
      const proj = projectOntoPolyline(hero.x, hero.y, seam.waypoints);
      if (proj.dist <= SEAMLESS_CFG.passHalfW + 135 && proj.dist < bestDist) {
        bestDist = proj.dist;
        bestSeam = seam;
        bestU = clamp(proj.u, 0, 1);
      }
    };
    const seamSeatPool = this.activeZ === 0 ? mList : near;
    for (let i = 0; i < seamSeatPool.length; i++) {
      const seams = surf.atlas.seamsFor(seamSeatPool[i].zoneId);
      for (let si = 0; si < seams.length; si++) testSeam(seams[si]);
    }
    if (bestSeam !== null) {
      const hitSeam = bestSeam as SeamCrossing;
      const aDef = this.world.zoneMap[hitSeam.aId];
      const bDef = this.world.zoneMap[hitSeam.bId];
      if (aDef && bDef) {
        return storeMemo(
          aDef.map.x + (bDef.map.x - aDef.map.x) * bestU,
          aDef.map.y + (bDef.map.y - aDef.map.y) * bestU,
        );
      }
    }
    if (this.activeZ !== 0) {
      const aid = this.world.surfaceAnchorZoneId();
      const aDef = aid ? this.world.zoneMap[aid] : undefined;
      if (aDef) return storeMemo(aDef.map.x, aDef.map.y);
    }
    const z = this.world.zone;
    return storeMemo(z.map.x, z.map.y);
  }

  /** Region owning a world-space point (disjoint active seat rect is authoritative;
   *  falls back to cell owner inside inter-region pass corridors). */
  regionIdAt(wx: number, wy: number): string | null {
    const cellOwner = this.walk.ownerAt(wx, wy);
    if (cellOwner) {
      const rt = this.mounted.get(cellOwner);
      if (rt) {
        const s = rt.seat;
        if (wx >= s.originPx.x && wx <= s.originPx.x + s.w && wy >= s.originPx.y && wy <= s.originPx.y + s.h) {
          return cellOwner;
        }
      }
    }
    const list = this.mountedSeatList;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (wx >= s.originPx.x && wx <= s.originPx.x + s.w && wy >= s.originPx.y && wy <= s.originPx.y + s.h) {
        return s.zoneId;
      }
    }
    if (cellOwner && this.mounted.has(cellOwner)) return cellOwner;
    return null;
  }

  /** Region owning a cave mouth / drop / fixture object (falls back to spatial lookup). */
  ownerOfObject(obj: object, fallbackPos?: Vec2): string {
    const tagged = this.itemRegion.get(obj);
    if (tagged) return tagged;
    if (fallbackPos) {
      const rid = this.regionIdAt(fallbackPos.x, fallbackPos.y);
      if (rid) return rid;
    }
    return this.world.zone.id;
  }

  /** Explicitly bind a runtime fixture / portal / track / trapwork to `zoneId`. */
  tagObject(obj: object, zoneId: string): void {
    this.itemRegion.set(obj, zoneId);
  }

  setActiveFog(fog: FogField | null, zoneId = this.world.zone?.id): void {
    const rt = zoneId ? this.mounted.get(zoneId) : undefined;
    if (rt) rt.fog = fog;
  }

  setActiveCreep(creep: CreepField | null, zoneId = this.world.zone?.id): void {
    const rt = zoneId ? this.mounted.get(zoneId) : undefined;
    if (rt) rt.creep = creep;
  }

  mountedFogs(): FogField[] {
    const out: FogField[] = [];
    for (const rt of this.mounted.values()) {
      if (rt.fog) out.push(rt.fog);
    }
    return out;
  }

  runtimeOf(zoneId: string): MountedRegionRuntime | undefined {
    return this.mounted.get(zoneId);
  }

  mountedFogEntries(): { zoneId: string; def: ZoneDef; field: FogField }[] {
    const out: { zoneId: string; def: ZoneDef; field: FogField }[] = [];
    for (const rt of this.mounted.values()) {
      if (rt.fog) out.push({ zoneId: rt.zoneId, def: rt.def, field: rt.fog });
    }
    return out;
  }

  mountedCreeps(): CreepField[] {
    const out: CreepField[] = [];
    for (const rt of this.mounted.values()) {
      if (rt.creep) out.push(rt.creep);
    }
    return out;
  }

  mountedCreepEntries(): { zoneId: string; def: ZoneDef; field: CreepField }[] {
    const out: { zoneId: string; def: ZoneDef; field: CreepField }[] = [];
    for (const rt of this.mounted.values()) {
      if (rt.creep) out.push({ zoneId: rt.zoneId, def: rt.def, field: rt.creep });
    }
    return out;
  }

  hasMountedCoveredTiers(): boolean {
    for (const rt of this.mounted.values()) {
      if (rt.def.tiers?.exposure === 'covered') return true;
    }
    return false;
  }

  aggregateCoopSecrets(): {
    arenaPieces: NonNullable<World['arena']['pieces']>;
    zoneHollows: World['zoneHollows'];
    openedHollows: string[];
    zoneAnnexSpecs: World['zoneAnnexSpecs'];
    annexOpen: string[];
  } {
    const arenaPieces: NonNullable<World['arena']['pieces']> = [];
    const zoneHollows: World['zoneHollows'] = [];
    const openedHollows = new Set<string>();
    const zoneAnnexSpecs: World['zoneAnnexSpecs'] = [];
    const annexOpen = new Set<string>();
    for (const rt of this.mounted.values()) {
      for (const pc of rt.arenaPieces) arenaPieces.push(pc);
      for (const h of rt.zoneHollows) zoneHollows.push(h);
      for (const id of rt.openedHollows) openedHollows.add(id);
      for (const ax of rt.zoneAnnexSpecs) zoneAnnexSpecs.push(ax);
      for (const id of rt.annexOpen) annexOpen.add(id);
    }
    return {
      arenaPieces,
      zoneHollows,
      openedHollows: [...openedHollows],
      zoneAnnexSpecs,
      annexOpen: [...annexOpen],
    };
  }

  mountedWaypoints(): { zoneId: string; pos: Vec2 }[] {
    const out: { zoneId: string; pos: Vec2 }[] = [];
    for (const rt of this.mounted.values()) {
      if (rt.waypointPos) out.push({ zoneId: rt.zoneId, pos: rt.waypointPos });
    }
    return out;
  }

  private resetTagWatermarks(): void {
    this.tagActorsLen = 0;
    this.tagActorsTail = undefined;
    this.tagDoodadsLen = 0;
    this.tagDoodadsTail = undefined;
  }

  clearMemoDigests(): void {
    for (const rt of this.mounted.values()) rt.lastMemoDigest = undefined;
  }

  /** Mark a mounted region dirty whenever cross-border combat, drops, chests, shrines,
   *  doors, curios, or secret walls mutate its state before the hero formally enters it. */
  markRegionDirty(zoneId: string | null | undefined): void {
    if (!this.active || !zoneId) return;
    const rt = this.mounted.get(zoneId);
    if (rt) {
      rt.dirty = true;
      rt.lastMemoDigest = undefined;
    }
  }

  /** Stamp ownership on any runtime-spawned actors, doodads, drops, tracks, trapworks,
   *  and fixtures so nothing ever leaks on region unmount or pollutes adjacent objectives. */
  syncUntaggedEntities(full = true): void {
    if (!this.active) return;
    const defZoneId = this.world.zone?.id ?? START_ZONE;
    const defTheme = this.world.zone?.theme;

    const actors = this.world.actors;
    const startActor = !full
      && actors.length >= this.tagActorsLen
      && (this.tagActorsLen === 0 || actors[this.tagActorsLen - 1] === this.tagActorsTail)
      ? this.tagActorsLen : 0;
    for (let i = startActor; i < actors.length; i++) {
      const a = actors[i];
      if (a.homeRegionId || a.dead) continue;
      if (a.isPlayerKind() || a.team === 'player') {
        if (a.isPlayerKind() || (a.owner && a.owner.isPlayerKind())) continue;
      }
      if (a.tag === 'titan_head' || a.tag === 'titan_part') continue;
      a.homeRegionId = this.regionIdAt(a.pos.x, a.pos.y) ?? defZoneId;
    }
    this.tagActorsLen = actors.length;
    this.tagActorsTail = actors.length > 0 ? actors[actors.length - 1] : undefined;

    const doodads = this.world.doodads;
    const startDoodad = !full
      && doodads.length >= this.tagDoodadsLen
      && (this.tagDoodadsLen === 0 || doodads[this.tagDoodadsLen - 1] === this.tagDoodadsTail)
      ? this.tagDoodadsLen : 0;
    for (let i = startDoodad; i < doodads.length; i++) {
      const d = doodads[i];
      if (d.regionId || d.gone) continue;
      if (this.world.isTitanOwnedDoodad(d)) continue;
      const rid = this.regionIdAt(d.pos.x, d.pos.y) ?? defZoneId;
      d.regionId = rid;
      d.regionTheme = (this.world.zoneMap[rid] ?? this.world.caveMap[rid])?.theme ?? defTheme;
    }
    this.tagDoodadsLen = doodads.length;
    this.tagDoodadsTail = doodads.length > 0 ? doodads[doodads.length - 1] : undefined;

    const tagPosList = <T extends { pos: Vec2 }>(arr: readonly T[], markDirtyOnNew = false): void => {
      const wm = this.tagListWatermarks.get(arr);
      const start = !full && wm && arr.length >= wm.len && (wm.len === 0 || arr[wm.len - 1] === wm.tail)
        ? wm.len : 0;
      for (let i = start; i < arr.length; i++) {
        const it = arr[i];
        if (!this.itemRegion.has(it)) {
          const rid = this.regionIdAt(it.pos.x, it.pos.y) ?? defZoneId;
          this.itemRegion.set(it, rid);
          if (markDirtyOnNew) this.markRegionDirty(rid);
        }
      }
      this.tagListWatermarks.set(arr, { len: arr.length, tail: arr.length > 0 ? arr[arr.length - 1] : undefined });
    };
    tagPosList(this.world.drops, true);
    tagPosList(this.world.chests);
    tagPosList(this.world.shrines);
    tagPosList(this.world.altars);
    tagPosList(this.world.fonts);
    tagPosList(this.world.exits);
    tagPosList(this.world.encounters);
    if (full) {
      this.world.tagUntaggedSeamlessFixtures((obj, pos) => {
        if (!this.itemRegion.has(obj)) {
          this.itemRegion.set(obj, this.regionIdAt(pos.x, pos.y) ?? defZoneId);
        }
      });
    }

    const tracks = this.world.tracks;
    const trWm = this.tagListWatermarks.get(tracks);
    const trStart = !full && trWm && tracks.length >= trWm.len && (trWm.len === 0 || tracks[trWm.len - 1] === trWm.tail)
      ? trWm.len : 0;
    for (let i = trStart; i < tracks.length; i++) {
      const tr = tracks[i];
      if (!this.itemRegion.has(tr)) {
        const p0 = tr.arc.pts[0];
        this.itemRegion.set(tr, (p0 ? this.regionIdAt(p0.x, p0.y) : null) ?? defZoneId);
      }
    }
    this.tagListWatermarks.set(tracks, { len: tracks.length, tail: tracks.length > 0 ? tracks[tracks.length - 1] : undefined });

    const trapworks = this.world.trapworks;
    const twWm = this.tagListWatermarks.get(trapworks);
    const twStart = !full && twWm && trapworks.length >= twWm.len && (twWm.len === 0 || trapworks[twWm.len - 1] === twWm.tail)
      ? twWm.len : 0;
    for (let i = twStart; i < trapworks.length; i++) {
      const tw = trapworks[i];
      if (!this.itemRegion.has(tw)) {
        const at = trapAnchor(tw.spec.trigger);
        this.itemRegion.set(tw, this.regionIdAt(at.x, at.y) ?? defZoneId);
      }
    }
    this.tagListWatermarks.set(trapworks, { len: trapworks.length, tail: trapworks.length > 0 ? trapworks[trapworks.length - 1] : undefined });
  }

  /** Convert a world-space point into `zoneId`'s local (0..w, 0..h) coordinates. */
  toLocal(zoneId: string, wp: Vec2): Vec2 {
    const s = this.atlas.seats.get(zoneId);
    if (!s) return vec(wp.x, wp.y);
    return vec(clamp(wp.x - s.originPx.x, 0, s.w), clamp(wp.y - s.originPx.y, 0, s.h));
  }

  /** Unclamped local offset relative to `zoneId`'s origin (preserves coordinates inside
   *  carved inter-region pass corridors outside `[0..w, 0..h]`). */
  toLocalOffset(zoneId: string, wp: Vec2): Vec2 {
    const s = this.atlas.seats.get(zoneId);
    if (!s) return vec(wp.x, wp.y);
    return vec(wp.x - s.originPx.x, wp.y - s.originPx.y);
  }

  /** Convert a `zoneId`-local point into continuous world-space coordinates. */
  toWorld(zoneId: string, lp: Vec2): Vec2 {
    const s = this.atlas.seats.get(zoneId);
    if (!s) return vec(lp.x, lp.y);
    return vec(s.originPx.x + lp.x, s.originPx.y + lp.y);
  }

  /** Convert a surface `plane(0)` world-space point into `zoneId`'s local (0..w, 0..h)
   *  coordinates regardless of which Z-plane is currently active. */
  toSurfaceLocal(zoneId: string, wp: Vec2): Vec2 {
    let s = this.surfacePlane().atlas.seats.get(zoneId);
    if (!s) {
      const def = this.world.zoneMap[zoneId];
      if (def) s = this.ensureSurfaceSeatForDef(def);
    }
    if (!s) return vec(wp.x, wp.y);
    return vec(clamp(wp.x - s.originPx.x, 0, s.w), clamp(wp.y - s.originPx.y, 0, s.h));
  }

  /** Convert a surface `zoneId`-local point into `plane(0)` continuous world-space
   *  coordinates regardless of which Z-plane is currently active. */
  toSurfaceWorld(zoneId: string, lp: Vec2): Vec2 {
    let s = this.surfacePlane().atlas.seats.get(zoneId);
    if (!s) {
      const def = this.world.zoneMap[zoneId];
      if (def) s = this.ensureSurfaceSeatForDef(def);
    }
    if (!s) return vec(lp.x, lp.y);
    return vec(s.originPx.x + lp.x, s.originPx.y + lp.y);
  }

  /** Sanctuary ward predicate (Ruling A2 + systemic Player `BastionSite` soft wards):
   *  hostile wilderness monsters and their projectiles cannot cross into a
   *  Sanctuary seat or Player Homestead `BastionSite` while its ward stands (`wardIntegrity > 0`).
   *  Wild NPC `freehold_bastion` settlements rely on their physical palisades, ward-pylons,
   *  and garrison defenders rather than a player-only Sanctuary forcefield!
   *  When an unchecked Stage-4 Siege Host drains `wardIntegrity` to `0` (`'overrun'`),
   *  the ward drops until liberated at the Hearth-Stone! */
  isSanctuaryAt(wx: number, wy: number): boolean {
    if (!this.active) return false;
    const sanc = this.mountedSanctuarySeats;
    for (let i = 0; i < sanc.length; i++) {
      const s = sanc[i];
      if (wx >= s.originPx.x && wx <= s.originPx.x + s.w && wy >= s.originPx.y && wy <= s.originPx.y + s.h) {
        return this.world.bastions.isSanctuaryWarded(s.zoneId);
      }
    }
    if (this.activeZ === 0) {
      for (const b of this.world.bastions.all()) {
        if (!b.isPlayerBastion || b.regionId === START_ZONE || b.state === 'overrun' || b.wardIntegrity <= 0) continue;
        const dx = wx - b.hearthPos.x;
        const dy = wy - b.hearthPos.y;
        if (dx * dx + dy * dy <= 220 * 220) return true;
      }
    }
    return false;
  }

  /** Spatial ground-theme blender for GroundRenderer: uses ALL seated atlas
   *  regions (`this.atlas.seatList`) on `z = 0`, or active plane caverns on `z !== 0`! */
  themeAt(wx: number, wy: number, reuseScratch = false): ThemeBlendSample {
    const zmap = this.activeZ === 0 ? this.world.zoneMap : this.combinedZoneProxy;
    return this.atlas.sampleThemeAt(wx, wy, zmap, this.world.zone.theme, this.atlas.seatList, reuseScratch);
  }

  themeWeightsAt(wx: number, wy: number, out?: ThemeWeightSample, onlySeats?: readonly RegionSeatRect[]): ThemeWeightSample {
    const zmap = this.activeZ === 0 ? this.world.zoneMap : this.combinedZoneProxy;
    return this.atlas.sampleThemeWeightsAt(wx, wy, zmap, this.world.zone.theme, onlySeats ?? this.atlas.seatList, out);
  }

  seatsNearRect(x0: number, y0: number, x1: number, y1: number, pad: number, out: RegionSeatRect[]): RegionSeatRect[] {
    return this.atlas.seatsNearRect(x0, y0, x1, y1, pad, out);
  }

  /** Ring-1 drowsy AI predicate: actors beyond liveAiRadiusPx tick at 1/4 rate
   *  unless actively pursuing a player-party member. */
  actorDrowsy(a: Actor): boolean {
    if (!this.active || a.isMinion() || a.team === 'player') return false;
    if (a.aggroed && a.aiTargetId === undefined) return false;
    if (a.aiTargetId !== undefined) {
      const tgt = this.world.actorById(a.aiTargetId);
      if (!tgt || tgt.team === 'player') return false;
    }
    const r2 = SEAMLESS_CFG.liveAiRadiusPx * SEAMLESS_CFG.liveAiRadiusPx;
    for (const s of this.world.seats) {
      const dx = a.pos.x - s.actor.pos.x, dy = a.pos.y - s.actor.pos.y;
      if (dx * dx + dy * dy <= r2) return false;
    }
    return true;
  }

  /** Soft home-region tether (Ruling A4): idle ambient enemies loosely drift back
   *  inside their homeRegionId if they wandered across a border while un-aggro'd.
   *  Once aggro'd, or when roamsCrossRegion is true, returns null (free pursuit!). */
  homeTetherGoal(a: Actor): Vec2 | null {
    if (!this.active || a.team !== 'enemy' || a.roamsCrossRegion || a.aggroed || a.aiTargetId !== undefined) {
      return null;
    }
    const hid = a.homeRegionId;
    if (!hid) return null;
    const s = this.atlas.seats.get(hid);
    if (!s) return null;
    const pad = 90;
    if (a.pos.x >= s.originPx.x - pad && a.pos.x <= s.originPx.x + s.w + pad
      && a.pos.y >= s.originPx.y - pad && a.pos.y <= s.originPx.y + s.h + pad) {
      return null;
    }
    return vec(
      clamp(a.pos.x, s.originPx.x + 150, s.originPx.x + s.w - 150),
      clamp(a.pos.y, s.originPx.y + 150, s.originPx.y + s.h - 150),
    );
  }

  /** Boot or resume the continuous surface plane around `startZoneId`. */
  bootSurface(startZoneId: string, opts?: { fromZoneId?: string; exactLocalPos?: Vec2; exactTier?: number }): void {
    const startDef = this.world.zoneMap[startZoneId];
    if (!startDef || !isSeamlessSurfaceZone(startDef)) return;

    // If not already active, initialize the continuous surface arena & walk field
    // and clear any discrete/prior-session entities so nothing ever stacks.
    if (!this.active) {
      for (const p of this.planes.values()) p.clear(this.world.manifest.seed);
      for (const z of [...this.planes.keys()]) if (z !== 0) this.planes.delete(z);
      this.layeredProvenance.clear();
      this.layerPursuitTickets.length = 0;
      this.lastPursuitCandidates.length = 0;
      this.adjSimAccum = 0;
      this.lastPursuitTransferAt = -999;
      this.lastLivingEarthCueAt = -999;
      this.activeZ = 0;
      this.currentPlane = this.planes.get(0)!;
      this.world.clearAllAffordanceBoards();
      clearSquadBlackboards(this.world);
      this.world.clearWorldEntitiesForSeamlessTransition();
      this.surfaceEpoch++;
      this.mountedTopologyRev++;
      this.active = true;
    } else if (this.activeZ !== 0) {
      this.switchActivePlane(0);
    }

    this.world.prepareSeamlessZoneGraph(startDef, { fullHorizon: true });
    this.world.ensureSeamlessOpeningProgression(startZoneId);
    this.syncAtlasSeats();
    // If startZoneId was a floating/disconnected surface zone not yet reachable from START_ZONE,
    // ensure it still gets a seat in the atlas.
    if (!this.atlas.seats.has(startZoneId)) {
      this.seatDisconnectedSurfaceZone(startDef);
      this.syncAtlasSeats();
    }

    // Bind the continuous surface arena & walk field on World.
    this.world.bindSeamlessSurface(this.walk);

    // Mount the anchor region first, then all surface neighbors within ringInPx.
    if (!this.mounted.has(startZoneId)) {
      this.mountRegion(startZoneId, opts?.fromZoneId);
    }
    const anchorRuntime = this.mounted.get(startZoneId)!;
    const anchorSeat = anchorRuntime.seat;

    // Compute landing spot in world coordinates BEFORE streaming neighbors so
    // ringInPx distance checks measure from where the party actually stands.
    let landingWorld: Vec2;
    let returnedThroughPortal = false;
    if (opts?.exactLocalPos) {
      landingWorld = vec(anchorSeat.originPx.x + opts.exactLocalPos.x, anchorSeat.originPx.y + opts.exactLocalPos.y);
    } else if (opts?.fromZoneId) {
      const resolved = this.resolveSurfaceArrivalPoint(startZoneId, anchorRuntime, opts.fromZoneId);
      landingWorld = resolved.pos;
      returnedThroughPortal = resolved.returnedThroughPortal;
    } else if (anchorRuntime.spawnAtWorld) {
      landingWorld = vec(anchorRuntime.spawnAtWorld.x, anchorRuntime.spawnAtWorld.y);
    } else {
      landingWorld = vec(anchorRuntime.zoneEntry.x, anchorRuntime.zoneEntry.y);
    }

    // Activate `startZoneId` and seat hero tentatively at `landingWorld` BEFORE mounting
    // neighbors so any transitional corridor underfoot is carved BEFORE `landPartyAtSeamless`
    // clamps party positions (preventing mid-corridor Save & Continue from snapping to the rim!).
    this.activateRegion(startZoneId, opts?.fromZoneId, true);
    this.world.player.pos = vec(landingWorld.x, landingWorld.y);

    // Mount immediate ringInPx surface neighbors synchronously at boot (including any
    // 2-hop neighbor brought within ringInPx once 1-hop neighbors seat) so walking out
    // of town or waking from a save has zero border pop-in and zero Frame-1 mount spike.
    this.mountApproachedNeighbors(Infinity, true);
    this.mountApproachedNeighbors(Math.max(0, SEAMLESS_CFG.maxMountedRegions - this.mounted.size), false);

    this.world.landPartyAtSeamless(landingWorld, opts?.exactTier ?? 0);
    if (returnedThroughPortal) {
      this.world.armSeamlessExitGrace();
    }
    this.refreshWorldDerivedLists();
    this.world.refreshSeamlessAwakeActorsNow();
  }

  private resolveSurfaceArrivalPoint(
    targetZoneId: string,
    rt: MountedRegionRuntime,
    fromZoneId: string,
  ): { pos: Vec2; returnedThroughPortal: boolean } {
    const def = rt.def;
    const seat = rt.seat;
    // Harborhold quay arrival law: when stepping inland from the paired port while the
    // hold is besieged or fallen, skirt the party OUTSIDE the sealed rampart walls right
    // by the Muster Horn instead of locking them inside the closed court portal!
    if (def.harborhold && fromZoneId === def.holdPort && def.harborhold.state !== 'open') {
      const cls = holdClassOf(def.harborhold);
      const regionStructs = this.world.structures.filter(st => !st.regionId || st.regionId === targetZoneId);
      const ps = holdStructureIn(regionStructs, cls.structure);
      const gate = ps ? holdGateDoor(ps) : null;
      if (gate) {
        const apron = holdGateApron(gate, 150);
        return { pos: this.walk.snapToWalkable(vec(apron.x, apron.y)), returnedThroughPortal: true };
      }
    }
    const seam = this.findSeamBetween(targetZoneId, fromZoneId);
    if (seam && !seam.corridorBlocked) {
      const mouth = seam.aId === targetZoneId ? seam.mouthA : seam.mouthB;
      const center = vec(seat.originPx.x + seat.w / 2, seat.originPx.y + seat.h / 2);
      const ang = angleTo(mouth, center);
      const cand = vec(mouth.x + Math.cos(ang) * 120, mouth.y + Math.sin(ang) * 120);
      return { pos: this.walk.snapToWalkable(cand), returnedThroughPortal: false };
    }
    const portalBack = this.world.exits.find(ex => this.itemRegion.get(ex) === targetZoneId && ex.to === fromZoneId);
    if (portalBack) {
      if (def.harborhold && fromZoneId === def.holdPort) {
        return { pos: this.walk.snapToWalkable(vec(portalBack.pos.x, portalBack.pos.y + 44)), returnedThroughPortal: true };
      }
      const center = vec(seat.originPx.x + seat.w / 2, seat.originPx.y + seat.h / 2);
      const ang = angleTo(portalBack.pos, center);
      const cand = vec(portalBack.pos.x + Math.cos(ang) * 90, portalBack.pos.y + Math.sin(ang) * 90);
      return { pos: this.walk.snapToWalkable(cand), returnedThroughPortal: true };
    }
    return { pos: vec(rt.zoneEntry.x, rt.zoneEntry.y), returnedThroughPortal: false };
  }

  /** Ensure `targetZoneId` and its nearby ring are mounted on the ALREADY-LIVE
   *  seamless surface (for fast waypoint travel, Town Portal jumps, or fallback
   *  portal transitions without tearing down shared mounted ground!). */
  travelOnSurfaceTo(targetZoneId: string, localSpot?: Vec2, tier = 0, fromZoneId?: string): Vec2 {
    const def = this.world.zoneMap[targetZoneId];
    if (!def) return vec(this.world.player.pos.x, this.world.player.pos.y);
    const prevZoneId = this.world.zone?.id;
    this.syncUntaggedEntities();
    this.syncActiveRuntimeFromWorld();
    if (this.activeZ !== 0) {
      this.switchActivePlane(0);
    } else if (prevZoneId) {
      this.world.prepareSeamlessSurfaceJump(prevZoneId);
    }
    this.world.prepareSeamlessZoneGraph(def, { fullHorizon: true });
    this.syncAtlasSeats();
    if (!this.atlas.seats.has(targetZoneId)) {
      this.seatDisconnectedSurfaceZone(def);
      this.syncAtlasSeats();
    }
    if (!this.mounted.has(targetZoneId)) {
      this.mountRegion(targetZoneId, fromZoneId);
    } else if (targetZoneId === START_ZONE) {
      this.reconcileTownIfNeeded();
    }
    const rt = this.mounted.get(targetZoneId)!;
    this.activateRegion(targetZoneId, fromZoneId, false);
    let dest: Vec2;
    let returnedThroughPortal = false;
    if (localSpot) {
      dest = vec(rt.seat.originPx.x + localSpot.x, rt.seat.originPx.y + localSpot.y);
    } else if (fromZoneId && !targetZoneId.startsWith('caravan_band_')) {
      const resolved = this.resolveSurfaceArrivalPoint(targetZoneId, rt, fromZoneId);
      dest = resolved.pos;
      returnedThroughPortal = resolved.returnedThroughPortal;
    } else {
      dest = rt.waypointPos ? vec(rt.waypointPos.x, rt.waypointPos.y + 50) : vec(rt.zoneEntry.x, rt.zoneEntry.y);
    }
    // Mount approached neighbors around `dest` BEFORE `landPartyAtSeamless` so Town Portals
    // opened inside transitional borderland corridors carve their corridor before clamping!
    this.world.player.pos = vec(dest.x, dest.y);
    this.mountApproachedNeighbors(Infinity);
    this.world.landPartyAtSeamless(dest, tier);
    if (returnedThroughPortal) {
      this.world.armSeamlessExitGrace();
    }
    this.demoteDistantRegions();
    this.refreshWorldDerivedLists();
    this.world.refreshSeamlessAwakeActorsNow();
    return dest;
  }

  /** Suspend seamless surface mode before entering a discrete cave, pocket,
   *  special boss stage, or other dimension. Snapshots every mounted region into
   *  standard region-local ZoneMemory first so nothing is lost. */
  suspendSurface(): void {
    if (!this.active) return;
    this.pendingMounts.clear();
    this.pendingCapSweep = false;
    this.syncUntaggedEntities();
    this.syncActiveRuntimeFromWorld();
    if (this.world.zone?.id) {
      this.world.scanNemesisSurvivorsForRegion(this.world.zone.id);
    }
    this.snapshotMountedRegionsToMemory(true);
    this.prewarmedLayered.clear();
    this.prewarmedUnderpassSurface.clear();
    this.layeredProvenance.clear();
    this.layerPursuitTickets.length = 0;
    this.lastPursuitCandidates.length = 0;
    this.adjSimAccum = 0;
    this.lastPursuitTransferAt = -999;
    this.lastLivingEarthCueAt = -999;
    this.world.settleSeamlessHarvestForRegion();
    this.world.settlements.syncMountedWorkHealth(this.world);
    this.world.settlements.clearTransientObjects();
    this.world.clearAllAffordanceBoards();
    clearSquadBlackboards(this.world);
    for (const p of this.planes.values()) p.clear();
    for (const z of [...this.planes.keys()]) if (z !== 0) this.planes.delete(z);
    this.activeZ = 0;
    this.currentPlane = this.planes.get(0)!;
    this.resetTagWatermarks();
    this.active = false;
    this.surfaceEpoch++;
    this.mountedTopologyRev++;
    this.world.clearWorldEntitiesForSeamlessTransition();
  }

  /** Per-frame seamless coordinator tick: tracks border crossings, streams
   *  approached regions in across 3 micro-stages (eliminating single-frame
   *  generation hitches), demotes distant regions in O(N), opens unlocked
   *  seams, and drives cross-border faction warband raids. */
  update(dt: number): void {
    if (!this.active) return;
    this.streamTick++;

    // 1. Tag any newly spawned runtime actors, doodads, drops, tracks, and fixtures
    //    (incremental O(delta) tail check 31/32 frames; full safety sweep at ~2Hz).
    this.syncUntaggedEntities((this.streamTick & 31) === 0);

    // 2. Check if the local hero crossed into a different mounted region (with
    //    45px inward hysteresis so standing right on a border seam never chatters).
    const heroPos = this.world.player.pos;
    const curId = this.world.zone.id;
    const curRt = this.mounted.get(curId);
    let crossedTo: string | null = null;
    const candId = this.regionIdAt(heroPos.x, heroPos.y);
    if (candId && candId !== curId) {
      if (this.pendingMounts.has(candId)) {
        this.flushPendingMount(candId);
      }
      if (this.mounted.has(candId)) {
        if (!curRt) {
          crossedTo = candId;
        } else {
          const nextSeat = this.mounted.get(candId)!.seat;
          const inDepthX = Math.min(heroPos.x - nextSeat.originPx.x, nextSeat.originPx.x + nextSeat.w - heroPos.x);
          const inDepthY = Math.min(heroPos.y - nextSeat.originPx.y, nextSeat.originPx.y + nextSeat.h - heroPos.y);
          const inNextSeat = inDepthX >= 0 && inDepthY >= 0;
          const outPrev = pointRectDist(heroPos, curRt.seat) > 45;
          if (inNextSeat) {
            if ((inDepthX >= 36 && inDepthY >= 36) || outPrev) {
              crossedTo = candId;
            }
          } else {
            // Inside a non-flush transitional borderland corridor: require >= 60px progress
            // past the corridor's polyline midpoint so active-region switching has a 120px
            // hysteresis deadband and never ping-pongs when standing mid-pass!
            const seam = this.findSeamBetween(curId, candId);
            if (seam && seam.waypoints.length >= 2) {
              const proj = projectOntoPolyline(heroPos.x, heroPos.y, seam.waypoints);
              const marginU = Math.max(0.05, Math.min(0.22, 60 / Math.max(240, seam.totalLength)));
              const pastMid = curId === seam.aId ? proj.u >= 0.5 + marginU : proj.u <= 0.5 - marginU;
              if (pastMid && outPrev) {
                crossedTo = candId;
              }
            } else if (outPrev) {
              crossedTo = candId;
            }
          }
        }
      }
    }
    if (crossedTo) {
      this.activateRegion(crossedTo, curId, false);
    } else {
      this.syncActiveRuntimeFromWorld();
    }

    // 3a. Always demote distant regions (> ringOutPx) promptly so memory stays
    //     compact even while new approached regions are staging in `pendingMounts`,
    //     and run any deferred `enforceMountedCap` sweep on its own frame so mount
    //     and unmount never stack onto the same frame.
    let ranStageThisFrame = false;
    if (this.demoteDistantRegions(2)) {
      this.pendingCapSweep = false;
      this.refreshWorldDerivedLists();
      ranStageThisFrame = true;
    } else if (this.pendingCapSweep) {
      this.pendingCapSweep = false;
      const beforeCap = this.mounted.size;
      this.enforceMountedCap();
      if (this.mounted.size !== beforeCap) {
        this.refreshWorldDerivedLists();
        ranStageThisFrame = true;
      }
    }

    // 3b. Advance at most ONE staged background mount micro-step per frame so
    //     layout generation, walk-grid copy, and border stitching never stack!
    if (this.activeZ <= 0 && !ranStageThisFrame && this.pendingMounts.size > 0) {
      const job = this.pendingMounts.values().next().value as PendingRegionMount;
      const seat = this.atlas.seats.get(job.zoneId);
      const d = seat ? this.approachDistanceTo(job.zoneId, seat) : 0;
      if (seat && d > SEAMLESS_CFG.ringOutPx) {
        this.pendingMounts.delete(job.zoneId);
      } else if (seat && d <= 96) {
        // Player dashed right up to the border: finish immediately so zero pop-in occurs!
        this.flushPendingMount(job.zoneId);
        ranStageThisFrame = true;
      } else if (seat && d <= 240) {
        // Player is sprinting rapidly right into this border: advance two micro-stages so
        // the slice commits cleanly ahead of arrival without double-stepping during normal walks!
        this.stepPendingMount(job);
        if (this.pendingMounts.has(job.zoneId)) this.stepPendingMount(job);
        ranStageThisFrame = true;
      } else {
        this.stepPendingMount(job);
        ranStageThisFrame = true;
      }
    }

    // 3c. Enqueue an approached neighbor into the 3-stage pipeline immediately
    //     (scanning the ~4 frontier exits costs <0.01ms, avoiding 4-frame sprint delays).
    if (this.activeZ <= 0 && !ranStageThisFrame && this.pendingMounts.size === 0) {
      if (this.enqueueApproachedNeighbor()) {
        ranStageThisFrame = true;
      }
    }

    // 3d. When frontier streaming is idle, progressively pre-warm approached
    //     Z-layer mouths (caves, stairs, underSpans) or approached off-surface exits
    //     off-stream (`withSeededRandom`) so Z-plane entry/emergence is sub-2ms!
    if (!ranStageThisFrame && this.pendingMounts.size === 0) {
      if (this.stepApproachLayeredPrewarm()) {
        ranStageThisFrame = true;
      }
    }

    // 3e. Simulate living ecosystems, faction clashes, and cross-Z doorway pursuit strictly
    //     within +/- 1 Z-stratum of the player (`|z - activeZ| === 1`), while planes >= 2
    //     strata away hibernate at zero CPU cost!
    this.stepAdjacentStrataLivingSim(dt);

    // 4. Synchronize border seam locks in both directions (unsealing Holdfast/boss/passage
    //    gates AND sealing live World Serpent road blockades) over mounted regions only!
    if (this.activeZ === 0 && (crossedTo || (this.streamTick & 7) === 0)) {
      const seenSeams = this.seenMountedSeamsScratch;
      seenSeams.clear();
      const list = this.mountedSeatList;
      for (let i = 0; i < list.length; i++) {
        const seams = this.atlas.seamsFor(list[i].zoneId);
        for (let si = 0; si < seams.length; si++) {
          const seam = seams[si];
          if (seenSeams.has(seam.key)) continue;
          seenSeams.add(seam.key);
          const lockedNow = this.isSeamLockedNow(seam);
          if (lockedNow !== seam.locked) {
            this.applySeamLockTransition(seam, lockedNow);
          }
        }
      }
      seenSeams.clear();
    }

    // 5. Reconcile late-arriving overlay sites (e.g. diverted Fractures completing map travel
    //    into an already-mounted region), refresh subterranean cavern lateral frontiers,
    //    stage cross-region faction border raids (~1Hz), and trim distant inactive planes (~0.5Hz).
    if (this.streamTick % 60 === 0) {
      if (this.activeZ === 0) {
        for (const [zid, mRt] of this.mounted) {
          if (!mRt.fractureRun && this.world.sim.fractureField?.fractureIn(zid)) {
            this.reconcileRegion(zid);
          }
        }
      } else if (this.activeZ < 0) {
        this.discoverSubterraneanLayerFrontier(this.activeZ);
      }
      if (this.atlas.seams.size > 0) {
        this.updateCrossBorderSkirmishes(dt);
      }
    }
    if (this.streamTick % 120 === 0 && this.planes.size > 1) {
      this.trimDistantInactivePlanes();
    }
  }

  private isMouthThroatWalkable(mouth: Vec2, side: Dir, ownerId: string): boolean {
    const thick = ownerId === START_ZONE ? DEFAULT_CELL : SEAMLESS_CFG.borderWallThickPx;
    const outX = side === 'e' ? 1 : side === 'w' ? -1 : 0;
    const outY = side === 's' ? 1 : side === 'n' ? -1 : 0;
    const maxD = thick + 66;
    for (let d = 18; d <= maxD; d += 27) {
      if (!this.walk.isWalkable(mouth.x - outX * d, mouth.y - outY * d)) return false;
    }
    return this.walk.isWalkable(mouth.x - outX * maxD, mouth.y - outY * maxD);
  }

  /** Fast O(1) surgical lock/unlock for Holdfasts, Harborholds, Complex `bountyPassage`
   *  gates, Boss seals, and zero-`extraGaps` road blockades (`~20` cells, 0 border doodad churn!). */
  private setSeamGateLockedInPlace(seam: SeamCrossing, lockedNow: boolean): void {
    this.atlas.syncExistingSeamLock(seam, this.world.zoneMap, lockedNow);
    const rtA = this.mounted.get(seam.aId);
    const rtB = this.mounted.get(seam.bId);
    this.walk.beginDirtyBatch();
    try {
      this.atlas.setSeamGatePlug(seam, this.walk, !!rtA, !!rtB, lockedNow);
      if (!lockedNow && !seam.corridorBlocked) {
        const hw = seam.style === 'sanctuary_gate'
          ? SEAMLESS_CFG.sanctuaryGateHalfW
          : seam.gateKind ? 75 : SEAMLESS_CFG.mouthHalfW;
        if (rtA && (!rtA.def.tiers || rtA.zoneId === START_ZONE) && !this.isMouthThroatWalkable(seam.mouthA, seam.sideOnA, seam.aId)) {
          this.atlas.ensureMouthConnectedToHub(
            seam.aId, seam.mouthA, seam.sideOnA, hw,
            this.walk.snapToWalkable(rtA.waypointPos ?? rtA.zoneEntry), this.walk, this.world.doodads, false);
        }
        if (rtB && (!rtB.def.tiers || rtB.zoneId === START_ZONE) && !this.isMouthThroatWalkable(seam.mouthB, seam.sideOnB, seam.bId)) {
          this.atlas.ensureMouthConnectedToHub(
            seam.bId, seam.mouthB, seam.sideOnB, hw,
            this.walk.snapToWalkable(rtB.waypointPos ?? rtB.zoneEntry), this.walk, this.world.doodads, false);
        }
      }
    } finally {
      this.walk.endDirtyBatch();
    }
    if (lockedNow) {
      const touched = new Set<string>();
      if (rtA) touched.add(seam.aId);
      if (rtB) touched.add(seam.bId);
      if (touched.size > 0) this.reconcileMountedActors(touched);
    }
    this.refreshLockedGatePresence();
    this.world.refreshSeamlessAwakeActorsNow();
  }

  private applySeamLockTransition(seam: SeamCrossing, lockedNow: boolean): void {
    if (!seam.corridorBlocked && seam.extraGaps.length === 0) {
      this.setSeamGateLockedInPlace(seam, lockedNow);
      return;
    }
    this.refreshSeamBorders(seam);
  }

  /** Refresh both mounted sides of a seam when its lock state transitions (either
   *  opening a cleared/commissioned gate OR barring a live road blockade). */
  refreshSeamBorders(seam: SeamCrossing): void {
    if (!this.active) return;
    this.syncAtlasSeats();
    const updated = this.findSeamBetween(seam.aId, seam.bId) ?? seam;
    const mountedSet = new Set(this.mounted.keys());
    this.walk.beginDirtyBatch();
    try {
      const rtA = this.mounted.get(updated.aId);
      const rtB = this.mounted.get(updated.bId);
      const stripTargets = new Map<string, Set<Dir> | null>();
      if (rtA) stripTargets.set(rtA.zoneId, new Set([updated.sideOnA]));
      if (rtB) stripTargets.set(rtB.zoneId, new Set([updated.sideOnB]));
      this.stripBorderDoodadsBatch(stripTargets);
      if (rtA) {
        const bdA = this.atlas.composeRegionBorders(
          rtA.def, rtA.seat, this.walk, mountedSet, this.world.doodads, updated.sideOnA, false, this.world.zoneMap, this.portalPointsFor(rtA.zoneId));
        for (const bd of bdA) this.borderDoodads.add(bd);
        this.world.doodads.push(...bdA);
        this.recarveOpenedSecrets(rtA);
      }
      if (rtB) {
        const bdB = this.atlas.composeRegionBorders(
          rtB.def, rtB.seat, this.walk, mountedSet, this.world.doodads, updated.sideOnB, !!rtA, this.world.zoneMap, this.portalPointsFor(rtB.zoneId));
        for (const bd of bdB) this.borderDoodads.add(bd);
        this.world.doodads.push(...bdB);
        this.recarveOpenedSecrets(rtB);
      }
    } finally {
      this.walk.endDirtyBatch();
    }
    if (!updated.corridorBlocked && (updated.gateKind || updated.style === 'sanctuary_gate')) {
      const hw = updated.style === 'sanctuary_gate'
        ? SEAMLESS_CFG.sanctuaryGateHalfW
        : 75;
      const rtA = this.mounted.get(updated.aId);
      const rtB = this.mounted.get(updated.bId);
      if (rtA && (!rtA.def.tiers || rtA.zoneId === START_ZONE)) {
        this.atlas.ensureMouthConnectedToHub(
          updated.aId, updated.mouthA, updated.sideOnA, hw,
          this.walk.snapToWalkable(rtA.waypointPos ?? rtA.zoneEntry), this.walk, this.world.doodads, updated.locked);
      }
      if (rtB && (!rtB.def.tiers || rtB.zoneId === START_ZONE)) {
        this.atlas.ensureMouthConnectedToHub(
          updated.bId, updated.mouthB, updated.sideOnB, hw,
          this.walk.snapToWalkable(rtB.waypointPos ?? rtB.zoneEntry), this.walk, this.world.doodads, updated.locked);
      }
    }
    this.world.reattachSeamlessWells();
    this.world.markDoodadsChanged();
    const touched = new Set<string>();
    if (this.mounted.has(updated.aId)) touched.add(updated.aId);
    if (this.mounted.has(updated.bId)) touched.add(updated.bId);
    if (touched.size > 0) this.reconcileMountedActors(touched);
    this.refreshLockedGatePresence();
    this.mountedTopologyRev++;
  }

  /** Refresh all mounted seams whose lock state changed immediately (e.g. on
   *  bounty passage turn-in or objective completion). */
  syncAllSeamLocksNow(): void {
    if (!this.active) return;
    const seenSeams = this.seenMountedSeamsScratch;
    seenSeams.clear();
    const list = this.mountedSeatList;
    for (let i = 0; i < list.length; i++) {
      const seams = this.atlas.seamsFor(list[i].zoneId);
      for (let si = 0; si < seams.length; si++) {
        const seam = seams[si];
        if (seenSeams.has(seam.key)) continue;
        seenSeams.add(seam.key);
        const lockedNow = this.isSeamLockedNow(seam);
        if (lockedNow !== seam.locked) {
          this.applySeamLockTransition(seam, lockedNow);
        }
      }
    }
    seenSeams.clear();
  }

  /** Credit a monster's death to its homeRegionId's objective and faction
   *  census even if the fight carried across a border into an adjacent region! */
  creditCrossRegionKill(victim: Actor): void {
    if (!this.active) return;
    // Credit any non-active mounted region's Hungering Altar (`offering`) if an enemy falls
    // within its altar circle — even when kited across a border from a neighboring region!
    if (victim.team === 'enemy') {
      for (const [zid, mRt] of this.mounted) {
        if (zid === this.world.zone.id || mRt.objectiveDone || mRt.def.objective.kind !== 'offering') continue;
        const of = mRt.offering;
        const al = of?.altarObj;
        if (!of || !al || of.offered >= of.need) continue;
        if (dist(victim.pos, al.pos) - victim.radius <= al.def.radius) {
          of.offered = Math.min(of.need, of.offered + 1);
          this.markRegionDirty(zid);
          this.world.noteMountedOfferingFeed(al.pos, of.offered, of.need);
          if (of.offered >= of.need) {
            mRt.objectiveDone = true;
            this.world.completeMountedRegionObjective(mRt.def, 'The altar is sated!');
          }
        }
      }
    }
    const hid = victim.homeRegionId;
    const crossOriginId = this.crossLayerOriginRegionId.get(victim);
    if (hid) this.creditRegionKillForId(victim, hid);
    if (crossOriginId && crossOriginId !== hid) {
      this.creditRegionKillForId(victim, crossOriginId);
    }
  }

  private findMountedRuntimeAcrossPlanes(zoneId: string): { plane: SeamlessPlaneState; rt: MountedRegionRuntime } | null {
    const cur = this.mounted.get(zoneId);
    if (cur) return { plane: this.currentPlane, rt: cur };
    for (const plane of this.planes.values()) {
      if (plane === this.currentPlane) continue;
      const rt = plane.mounted.get(zoneId);
      if (rt) return { plane, rt };
    }
    return null;
  }

  private hasLivingActorMatchingForHome(
    homeId: string,
    exclude: Actor,
    pred: (a: Actor) => boolean,
  ): boolean {
    const matchesHome = (a: Actor): boolean =>
      a.homeRegionId === homeId || this.crossLayerOriginRegionId.get(a) === homeId;
    for (let i = 0; i < this.world.actors.length; i++) {
      const a = this.world.actors[i];
      if (!a.dead && a !== exclude && matchesHome(a) && pred(a)) return true;
    }
    for (const plane of this.planes.values()) {
      if (plane === this.currentPlane || !plane.liveStash) continue;
      const list = plane.liveStash.actors;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (!a.dead && a !== exclude && matchesHome(a) && pred(a)) return true;
      }
    }
    return false;
  }

  private creditRegionKillForId(victim: Actor, hid: string): void {
    if (victim.team === 'enemy') {
      const hit = this.findMountedRuntimeAcrossPlanes(hid);
      if (hit) hit.rt.dirty = true;
    }
    if (victim.faction && this.world.zoneMap[hid]) {
      this.world.sim.faction.bleed(hid, victim.faction, 0.55);
    }
    // Active region's own objective watch runs in World.updateObjective / worldKillRules.
    if (hid === this.world.zone.id) return;
    const found = this.findMountedRuntimeAcrossPlanes(hid);
    const rt = found?.rt;
    if (!rt || rt.objectiveDone) return;
    const o = rt.def.objective;
    if (o.kind === 'clear') {
      if (this.world.isSeamlessObjectiveCountable(victim) && rt.cull) {
        rt.cull.kills = Math.min(rt.cull.need, rt.cull.kills + 1);
      }
      const cullMet = !!rt.cull && rt.cull.kills >= rt.cull.need;
      const floorEmpty = !this.hasLivingActorMatchingForHome(hid, victim, a =>
        this.world.isSeamlessObjectiveCountable(a));
      if (cullMet || floorEmpty) {
        rt.objectiveDone = true;
        this.world.completeMountedRegionObjective(rt.def);
      }
      return;
    }
    if (o.kind === 'boss' && victim.defId === o.id) {
      if (!this.hasLivingActorMatchingForHome(hid, victim, a => a.defId === o.id)) {
        rt.objectiveDone = true;
        this.world.completeMountedRegionObjective(rt.def, `${MONSTERS[o.id]?.name ?? rt.def.name} slain!`);
      }
      return;
    }
    if (o.kind === 'bounty' && victim.tag === 'bounty_mark') {
      if (!this.hasLivingActorMatchingForHome(hid, victim, a => a.tag === 'bounty_mark')) {
        rt.objectiveDone = true;
        this.world.completeMountedRegionObjective(rt.def, 'Every writ is claimed!');
      }
      return;
    }
    if (o.kind === 'leyline' && victim.tag === 'ley_siphon') {
      if (!this.hasLivingActorMatchingForHome(hid, victim, a => a.tag === 'ley_siphon')) {
        rt.objectiveDone = true;
        this.world.completeMountedRegionObjective(rt.def, 'The siphon is broken — the waypoint is freed!');
      }
      return;
    }
    if (o.kind === 'spawners' && victim.defId && MONSTERS[victim.defId]?.spawner) {
      if (!this.hasLivingActorMatchingForHome(hid, victim, a => !!a.defId && !!MONSTERS[a.defId]?.spawner)) {
        rt.objectiveDone = true;
        this.world.completeMountedRegionObjective(rt.def, 'Spawners destroyed!');
      }
      return;
    }
    if (o.kind === 'lair' && !o.mouthKind && victim.defId && (o.kin ?? []).includes(victim.defId)) {
      const kinSet = new Set(o.kin ?? []);
      if (!this.hasLivingActorMatchingForHome(hid, victim, a => a.team === 'enemy' && !!a.defId && kinSet.has(a.defId))) {
        rt.objectiveDone = true;
        this.world.completeMountedRegionObjective(rt.def, 'The lair is broken!');
      }
    }
  }

  /** Snapshot all currently mounted regions into `world.zoneMemory` in standard
   *  region-local (0..w, 0..h) coordinates (safe for autosave, Campfire, cave entry).
   *  When `skipActive` is true (`serializeWorldState`), the active region is captured
   *  directly as `live` and non-active neighbors reuse their existing `ZoneMemory`
   *  object whenever their state digest is unchanged (preserving `memoryRowMemo`!). */
  snapshotMountedRegionsToMemory(runLeaveHooks = false, skipActive = false): void {
    if (!this.active) return;
    this.syncUntaggedEntities(true);
    this.syncActiveRuntimeFromWorld();
    this.snapshotPlaneMountedToMemory(this.currentPlane, runLeaveHooks, skipActive);
    for (const p of this.planes.values()) {
      if (p === this.currentPlane || p.mounted.size === 0) continue;
      this.snapshotInactivePlaneToMemory(p, runLeaveHooks);
    }
  }

  private snapshotInactivePlaneToMemory(plane: SeamlessPlaneState, runLeaveHooks: boolean): void {
    const stash = plane.liveStash;
    if (!stash) {
      if (runLeaveHooks) {
        for (const [zid, rt] of plane.mounted) {
          this.world.runSeamlessRegionLeaveHooks(zid, rt.ritualSite);
        }
      }
      return;
    }
    const prevActors = this.world.actors;
    const prevChests = this.world.chests;
    const prevShrines = this.world.shrines;
    const prevAltars = this.world.altars;
    const prevDrops = this.world.drops;
    this.world.actors = stash.actors;
    this.world.chests = stash.chests;
    this.world.shrines = stash.shrines;
    this.world.altars = stash.altars;
    this.world.drops = stash.drops;
    try {
      this.snapshotPlaneMountedToMemory(plane, runLeaveHooks, false);
    } finally {
      this.world.actors = prevActors;
      this.world.chests = prevChests;
      this.world.shrines = prevShrines;
      this.world.altars = prevAltars;
      this.world.drops = prevDrops;
    }
  }

  private snapshotPlaneMountedToMemory(plane: SeamlessPlaneState, runLeaveHooks: boolean, skipActive: boolean): void {
    const curId = plane === this.currentPlane ? this.world.zone?.id : undefined;
    let grouped: {
      actors: Map<string, Actor[]>;
      chests: Map<string, Chest[]>;
      shrines: Map<string, World['shrines'][number][]>;
      altars: Map<string, World['altars'][number][]>;
      drops: Map<string, GemDrop[]>;
    } | null = null;

    for (const [zoneId, rt] of plane.mounted) {
      if (skipActive && !runLeaveHooks && zoneId === curId) continue;
      const z = rt.def;
      const memoEligible = !z.boundless
        && !(z.objective.kind === 'safe' && !ZONE_MEMORY_CFG.rememberSafeZones)
        && (this.world.visited.has(zoneId) || rt.playerVisited || rt.dirty);
      if (memoEligible) {
        if (!grouped) {
          grouped = {
            actors: new Map(),
            chests: new Map(),
            shrines: new Map(),
            altars: new Map(),
            drops: new Map(),
          };
          const actors = this.world.actors;
          for (let i = 0; i < actors.length; i++) {
            const a = actors[i];
            if (a.dead || a.team !== 'enemy' || !a.fromZoneGen || !a.defId || a.doorId || !a.homeRegionId) continue;
            let b = grouped.actors.get(a.homeRegionId);
            if (!b) { b = []; grouped.actors.set(a.homeRegionId, b); }
            b.push(a);
          }
          const chests = this.world.chests;
          for (let i = 0; i < chests.length; i++) {
            const c = chests[i];
            const rid = this.itemRegion.get(c);
            if (!rid) continue;
            let b = grouped.chests.get(rid);
            if (!b) { b = []; grouped.chests.set(rid, b); }
            b.push(c);
          }
          const shrines = this.world.shrines;
          for (let i = 0; i < shrines.length; i++) {
            const s = shrines[i];
            const rid = this.itemRegion.get(s);
            if (!rid) continue;
            let b = grouped.shrines.get(rid);
            if (!b) { b = []; grouped.shrines.set(rid, b); }
            b.push(s);
          }
          const altars = this.world.altars;
          for (let i = 0; i < altars.length; i++) {
            const al = altars[i];
            const rid = this.itemRegion.get(al);
            if (!rid) continue;
            let b = grouped.altars.get(rid);
            if (!b) { b = []; grouped.altars.set(rid, b); }
            b.push(al);
          }
          const drops = this.world.drops;
          for (let i = 0; i < drops.length; i++) {
            const dr = drops[i];
            const rid = this.itemRegion.get(dr);
            if (!rid) continue;
            let b = grouped.drops.get(rid);
            if (!b) { b = []; grouped.drops.set(rid, b); }
            b.push(dr);
          }
        }
        const digest = this.computeRegionMemoDigest(rt, grouped);
        const existing = !runLeaveHooks ? this.world.getZoneMemoryForSeamless(zoneId) : undefined;
        if (existing
          && rt.lastMemoDigest === digest
          && this.world.time - existing.savedAt < ZONE_MEMORY_CFG.ttl * 0.5) {
          // Neighbor region is completely unchanged since its last snapshot: keep
          // `existing` object identity intact so `memoryRowMemo` hits in O(1)!
        } else {
          const memo = this.makeMemoObject(rt);
          rt.lastMemoDigest = digest;
          this.world.setZoneMemoryForSeamless(zoneId, memo);
        }
      }
      if (runLeaveHooks) {
        this.world.runSeamlessRegionLeaveHooks(zoneId, rt.ritualSite);
      }
    }
  }

  /** Live capture of ONLY the active mounted surface region for `serializeWorldState`
   *  (mirrors discrete `zoneMemorySnapshot()` so stored neighbor rows keep `memorySaveRowDerives === 0`). */
  snapshotActiveRegionLive(): ReturnType<SeamlessCoordinator['makeMemoObject']> | null {
    if (!this.active) return null;
    const rt = this.mounted.get(this.world.zone?.id);
    if (!rt) return null;
    return this.buildLocalZoneMemory(rt);
  }

  private computeRegionMemoDigest(
    rt: MountedRegionRuntime,
    grouped?: {
      actors: Map<string, Actor[]>;
      chests: Map<string, Chest[]>;
      shrines: Map<string, World['shrines'][number][]>;
      altars: Map<string, World['altars'][number][]>;
      drops: Map<string, GemDrop[]>;
    },
  ): number {
    const zid = rt.zoneId;
    let h = 0x811c9dc5;
    const mix = (v: number): void => {
      h ^= v | 0;
      h = Math.imul(h, 0x01000193);
    };
    mix(rt.seed);
    mix(rt.objectiveDone ? 1 : 0);
    mix(rt.objectiveLost ? 2 : 0);
    mix(rt.wave);
    mix(rt.waveActive ? 1 : 0);
    mix(rt.openedHollows.size);
    mix(rt.annexOpen.size);
    mix(rt.offering?.offered ?? -1);
    mix(rt.cull?.kills ?? -1);
    mix(rt.cull?.need ?? -1);
    mix(rt.charBorn !== undefined ? Math.round(rt.charBorn * 10) : -1);
    if (rt.procession) {
      mix(rt.procession.started ? 1 : 0);
      const cart = rt.procession.cartId != null ? this.world.actorById(rt.procession.cartId) : null;
      if (cart && !cart.dead) {
        mix(Math.round(cart.pos.x));
        mix(Math.round(cart.pos.y));
        mix(Math.round(cart.life));
      } else {
        mix(-99);
      }
    }
    for (let i = 0; i < rt.spires.length; i++) mix(Math.round(rt.spires[i].charge * 100));
    for (let i = 0; i < rt.rifts.length; i++) mix(Math.round(rt.rifts[i].charge * 100));
    for (let i = 0; i < rt.pyres.length; i++) mix(Math.round(rt.pyres[i].charge * 100));
    for (let i = 0; i < rt.digs.length; i++) mix(Math.round(rt.digs[i].charge * 100));
    for (let i = 0; i < rt.occs.length; i++) mix(rt.occs[i].state === 'sprung' ? 1 : 0);
    for (let i = 0; i < rt.harvestNodes.length; i++) mix(rt.harvestNodes[i].spent ? 1 : 0);
    for (let i = 0; i < rt.springWells.length; i++) mix(rt.springWells[i].charges);
    for (let i = 0; i < rt.puzzles.length; i++) mix(rt.puzzles[i].done ? 1 : 0);
    for (let i = 0; i < rt.fieldCurios.length; i++) {
      mix(persistedCurioMemoState(rt.fieldCurios[i]));
    }
    if (grouped) {
      const actors = grouped.actors.get(zid);
      if (actors) {
        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          mix(a.id);
          mix(Math.round(a.pos.x));
          mix(Math.round(a.pos.y));
          mix(Math.round(a.life));
          mix(a.magicPack?.fallen ?? 0);
          mix(a.aiAwakened ? 1 : 0);
          mix(a.anatomyState?.severedMask ?? 0);
        }
      }
    } else {
      const actors = this.world.actors;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.dead || a.team !== 'enemy' || !a.fromZoneGen || !a.defId || a.doorId || a.homeRegionId !== zid) continue;
        mix(a.id);
        mix(Math.round(a.pos.x));
        mix(Math.round(a.pos.y));
        mix(Math.round(a.life));
        mix(a.magicPack?.fallen ?? 0);
        mix(a.aiAwakened ? 1 : 0);
        mix(a.anatomyState?.severedMask ?? 0);
      }
    }
    const doors = rt.doors;
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      if (d.gone || !d.door || (!d.door.open && !d.door.broken)) continue;
      mix(d.door.broken ? 3 : d.door.swing === -1 ? 2 : 1);
      mix(d.door.id.length);
    }
    if (grouped) {
      const chests = grouped.chests.get(zid);
      if (chests) {
        for (let i = 0; i < chests.length; i++) {
          const c = chests[i];
          mix(c.opened ? 2 : 1);
          mix(Math.round(c.lockTime * 10));
        }
      }
      const shrines = grouped.shrines.get(zid);
      if (shrines) {
        for (let i = 0; i < shrines.length; i++) mix(shrines[i].used ? 2 : 1);
      }
      const altars = grouped.altars.get(zid);
      if (altars) {
        for (let i = 0; i < altars.length; i++) {
          const al = altars[i];
          mix(Math.round(al.pos.x));
          mix(Math.round(al.pos.y));
        }
      }
      const drops = grouped.drops.get(zid);
      if (drops) {
        for (let i = 0; i < drops.length; i++) {
          const dr = drops[i];
          mix(Math.round(dr.pos.x));
          mix(Math.round(dr.pos.y));
        }
      }
    } else {
      for (let i = 0; i < this.world.chests.length; i++) {
        const c = this.world.chests[i];
        if (this.itemRegion.get(c) === zid) {
          mix(c.opened ? 2 : 1);
          mix(Math.round(c.lockTime * 10));
        }
      }
      for (let i = 0; i < this.world.shrines.length; i++) {
        const s = this.world.shrines[i];
        if (this.itemRegion.get(s) === zid) mix(s.used ? 2 : 1);
      }
      for (let i = 0; i < this.world.altars.length; i++) {
        const al = this.world.altars[i];
        if (this.itemRegion.get(al) === zid) {
          mix(Math.round(al.pos.x));
          mix(Math.round(al.pos.y));
        }
      }
      for (let i = 0; i < this.world.drops.length; i++) {
        const dr = this.world.drops[i];
        if (this.itemRegion.get(dr) === zid) {
          mix(Math.round(dr.pos.x));
          mix(Math.round(dr.pos.y));
        }
      }
    }
    return h >>> 0;
  }

  /** Reconcile dynamically appended or spliced mid-session exits across ALL
   *  currently mounted regions: seats newly linked surface zones, opens physical
   *  border seams on both mounted endpoints, and places fallback discrete portals
   *  for pockets, caves, cross-dimension gates, or blocked-corridor shortcuts! */
  syncMountedDynamicExits(
    placeDiscretePortal: (def: ZoneDef, seat: RegionSeatRect, ed: ZoneDef['exits'][number], idx: number) => World['exits'][number],
  ): void {
    if (!this.active) return;
    const dirtyRegions: MountedRegionRuntime[] = [];
    for (const rt of this.mounted.values()) {
      if (!exitsEqualSnap(rt.def.exits, rt.exitSnap)) {
        dirtyRegions.push(rt);
      }
    }
    if (!dirtyRegions.length) return;

    for (let i = 0; i < dirtyRegions.length; i++) {
      this.world.prepareSeamlessZoneGraph(dirtyRegions[i].def);
    }
    this.syncAtlasSeats();

    const reborderIds = new Set<string>();
    for (let r = 0; r < dirtyRegions.length; r++) {
      const rt = dirtyRegions[r];
      const zoneId = rt.zoneId;
      reborderIds.add(zoneId);
      for (const seam of this.atlas.seamsFor(zoneId)) {
        const otherId = seam.aId === zoneId ? seam.bId : seam.aId;
        if (this.mounted.has(otherId)) reborderIds.add(otherId);
      }

      // Drop stale portals (spliced out or superseded by a newly seated walkable seam)
      // and keep valid existing portals aligned to their current defIndex.
      const existingByDefIdx = new Map<number, World['exits'][number]>();
      compactInPlace(this.world.exits, ex => {
        if (this.itemRegion.get(ex) !== zoneId) return true;
        const ed = rt.def.exits[ex.defIndex];
        if (!ed || ed.to !== ex.to) {
          // Check if a splice shifted this exit to a new index:
          const shiftedIdx = rt.def.exits.findIndex(cand => cand.to === ex.to && !!cand.crossDim === !!ed?.crossDim);
          if (shiftedIdx < 0) return false;
          ex.defIndex = shiftedIdx;
        }
        const curEd = rt.def.exits[ex.defIndex];
        if (!curEd || curEd.to === zoneId) return false;
        const needsPortal = curEd.to === '?'
          ? !!curEd.lock
          : (!!curEd.crossDim || !this.hasWalkableSeam(zoneId, curEd.to));
        if (!needsPortal) return false;
        existingByDefIdx.set(ex.defIndex, ex);
        return true;
      });

      for (let i = 0; i < rt.def.exits.length; i++) {
        if (existingByDefIdx.has(i)) continue;
        const ed = rt.def.exits[i];
        if (!ed || ed.to === zoneId) continue;
        const needsPortal = ed.to === '?'
          ? !!ed.lock
          : (!!ed.crossDim || !this.hasWalkableSeam(zoneId, ed.to));
        if (!needsPortal) continue;
        const ze = placeDiscretePortal(rt.def, rt.seat, ed, i);
        this.itemRegion.set(ze, zoneId);
        this.world.exits.push(ze);
      }

      rt.syncedExitCount = rt.def.exits.length;
      rt.exitSnap = snapshotExitsOf(rt.def);
    }

    if (reborderIds.size > 0) {
      const mountedSet = new Set(this.mounted.keys());
      this.walk.beginDirtyBatch();
      try {
        const stripTargets = new Map<string, Set<Dir> | null>();
        for (const zid of reborderIds) {
          if (this.mounted.has(zid)) stripTargets.set(zid, null);
        }
        this.stripBorderDoodadsBatch(stripTargets);
        for (const zid of reborderIds) {
          const rt = this.mounted.get(zid);
          if (!rt) continue;
          const borderDoodads = this.atlas.composeRegionBorders(
            rt.def, rt.seat, this.walk, mountedSet, this.world.doodads, undefined, false, this.world.zoneMap, this.portalPointsFor(zid));
          for (const bd of borderDoodads) this.borderDoodads.add(bd);
          this.world.doodads.push(...borderDoodads);
          this.recarveOpenedSecrets(rt);
        }
      } finally {
        this.walk.endDirtyBatch();
      }
      this.world.reattachSeamlessWells();
      this.world.markDoodadsChanged();
      this.reconcileMountedActors(reborderIds);
      this.mountedTopologyRev++;
    }
  }

  /** Reconcile dynamic spawns (bounty marks, gather nodes, warlords, vocation sites,
   *  merc outposts, town stations/residents, and live zone runtimes) on `zoneId` if mounted. */
  reconcileRegion(zoneId: string): void {
    if (!this.active) return;
    if (zoneId === START_ZONE) {
      this.reconcileTownIfNeeded();
    }
    const rt = this.mounted.get(zoneId);
    if (!rt) return;
    this.world.reconcileSeamlessMountedRegion(rt);
    this.syncUntaggedEntities();
    if (this.activeZ === 0) {
      reconcileMountedRegionAutonomy(this.world, zoneId, this.world.doodads);
    }
  }

  /** Reconcile dynamic spawns and seam locks across every currently mounted region. */
  reconcileAllMountedRegions(): void {
    if (!this.active) return;
    this.syncAllSeamLocksNow();
    for (const zoneId of [...this.mounted.keys()]) {
      this.reconcileRegion(zoneId);
    }
  }

  /** Remount an already-mounted region in place (e.g. when town layout grows,
   *  unvisited Odyssey/Quickening ground updates its level/packs, or Dev remints). */
  remountRegionInPlace(zoneId: string, opts?: { forgetMemory?: boolean; preserveDrops?: boolean }): void {
    if (!this.active || !this.mounted.has(zoneId)) return;
    const wasActive = this.world.zone?.id === zoneId;
    const prevSeat = this.atlas.seats.get(zoneId);
    const prevOx = prevSeat ? prevSeat.originPx.x : 0;
    const prevOy = prevSeat ? prevSeat.originPx.y : 0;
    const savedSeats = this.world.seats.map(s => ({
      seat: s,
      pos: vec(s.actor.pos.x, s.actor.pos.y),
      inTarget: this.regionIdAt(s.actor.pos.x, s.actor.pos.y) === zoneId,
      tier: s.actor.tier ?? 0,
    }));
    if (opts?.preserveDrops) {
      this.syncUntaggedEntities();
    }
    const rescuedDrops = opts?.preserveDrops
      ? this.world.drops.filter(d => (this.itemRegion.get(d) ?? this.regionIdAt(d.pos.x, d.pos.y)) === zoneId)
      : [];
    const rescuedCorpses = opts?.preserveDrops
      ? this.world.playerCorpses.filter(c => (this.itemRegion.get(c) ?? this.regionIdAt(c.pos.x, c.pos.y)) === zoneId)
      : [];
    if (wasActive) {
      this.syncActiveRuntimeFromWorld();
    }
    if (opts?.forgetMemory) {
      this.world.deleteZoneMemoryForSeamless(zoneId);
    }
    this.unmountRegion(zoneId, !!opts?.forgetMemory);
    this.syncAtlasSeats();
    const nextSeat = this.atlas.seats.get(zoneId);
    const shiftX = nextSeat ? nextSeat.originPx.x - prevOx : 0;
    const shiftY = nextSeat ? nextSeat.originPx.y - prevOy : 0;
    this.mountRegion(zoneId);
    if (wasActive) {
      this.activateRegion(zoneId, undefined, true);
    }
    for (const s of savedSeats) {
      if (!wasActive && !s.inTarget) continue;
      s.seat.actor.tier = s.tier;
      const targetPos = s.inTarget ? vec(s.pos.x + shiftX, s.pos.y + shiftY) : s.pos;
      s.seat.actor.pos = this.world.clampPos(targetPos, s.seat.actor.radius, undefined, { tier: s.tier, mover: s.seat.actor });
      resetActorPoseTrail(s.seat.actor);
    }
    for (const d of rescuedDrops) {
      d.pos = this.world.clampPos(vec(d.pos.x + shiftX, d.pos.y + shiftY), 8, undefined, { tier: d.tier ?? 0 });
      this.itemRegion.set(d, zoneId);
      if (!this.world.drops.includes(d)) this.world.drops.push(d);
    }
    for (const c of rescuedCorpses) {
      c.pos = this.world.clampPos(vec(c.pos.x + shiftX, c.pos.y + shiftY), 10);
      this.itemRegion.set(c, zoneId);
      if (!this.world.playerCorpses.includes(c)) this.world.playerCorpses.push(c);
    }
    if (shiftX !== 0 || shiftY !== 0 || (prevSeat && nextSeat && (prevSeat.w !== nextSeat.w || prevSeat.h !== nextSeat.h))) {
      const halo = SEAMLESS_CFG.blendBandPx * 0.55 + 220;
      if (prevSeat) {
        this.walk.markDirtyRect(prevOx - halo, prevOy - halo, prevOx + prevSeat.w + halo, prevOy + prevSeat.h + halo);
      }
      if (nextSeat) {
        this.walk.markDirtyRect(nextSeat.originPx.x - halo, nextSeat.originPx.y - halo, nextSeat.originPx.x + nextSeat.w + halo, nextSeat.originPx.y + nextSeat.h + halo);
      }
    }
    this.refreshWorldDerivedLists();
    this.world.refreshSeamlessAwakeActorsNow();
  }

  reconcileTownIfNeeded(): void {
    const rt = this.mounted.get(START_ZONE);
    if (!rt) return;
    const nextSig = this.world.townSeamlessSignature();
    if (rt.townSignature === nextSig) return;
    const layoutPrefix = (sig: string | undefined): string => {
      if (!sig) return '';
      const p0 = sig.indexOf('#');
      if (p0 < 0) return sig;
      const p1 = sig.indexOf('#', p0 + 1);
      return p1 < 0 ? sig : sig.slice(0, p1);
    };
    const prevW = rt.seat.w, prevH = rt.seat.h;
    const prevOx = rt.seat.originPx.x, prevOy = rt.seat.originPx.y;
    const layoutChanged = this.world.refoldTownForSeamless();
    const finalSig = this.world.townSeamlessSignature();
    const stationOrTierChanged = !!rt.townSignature && layoutPrefix(rt.townSignature) !== layoutPrefix(finalSig);
    if (layoutChanged || stationOrTierChanged) {
      this.remountRegionInPlace(START_ZONE, { forgetMemory: true, preserveDrops: true });
      const freshRt = this.mounted.get(START_ZONE);
      if (freshRt) {
        freshRt.townSignature = this.world.townSeamlessSignature();
        if (freshRt.seat.w !== prevW || freshRt.seat.h !== prevH
          || freshRt.seat.originPx.x !== prevOx || freshRt.seat.originPx.y !== prevOy) {
          for (const sm of this.atlas.seamsFor(START_ZONE)) {
            this.refreshSeamBorders(sm);
          }
        }
      }
      return;
    }
    rt.townSignature = finalSig;
    this.world.reconcileSeamlessTownActors(rt);
    this.syncUntaggedEntities();
  }

  /** Ensure a specific surface neighbor is seated and mounted immediately (e.g.
   *  when a Great Hunt beast bolts across a border mouth into `zoneId`). */
  ensureMounted(zoneId: string, fromZoneId?: string): RegionSeatRect | undefined {
    if (!this.active) return undefined;
    const def = this.world.zoneMap[zoneId];
    if (!isSeamlessSurfaceZone(def)) return undefined;
    this.world.prepareSeamlessZoneGraph(def!);
    this.syncAtlasSeats();
    if (!this.mounted.has(zoneId)) {
      this.mountRegion(zoneId, fromZoneId ?? this.world.zone.id);
      this.refreshWorldDerivedLists();
    }
    return this.atlas.seats.get(zoneId);
  }

  /** Synthesize world-space exit anchors for `zoneId` combining physical border
   *  seam mouths, uncharted `'?'` frontier rim points, and any owned discrete portals. */
  exitAnchorsFor(zoneId: string): { pos: Vec2; radius: number; to: string; defIndex: number; label: string; locked: boolean }[] {
    const out: { pos: Vec2; radius: number; to: string; defIndex: number; label: string; locked: boolean }[] = [];
    if (!this.active) return out;
    const def = this.world.zoneMap[zoneId];
    const seat = this.atlas.seats.get(zoneId);
    if (!def || !seat) return out;

    const seenDefIdx = new Set<number>();
    for (let i = 0; i < this.world.exits.length; i++) {
      const ex = this.world.exits[i];
      if (this.itemRegion.get(ex) !== zoneId) continue;
      seenDefIdx.add(ex.defIndex);
      out.push({
        pos: vec(ex.pos.x, ex.pos.y),
        radius: ex.radius,
        to: ex.to,
        defIndex: ex.defIndex,
        label: ex.label,
        locked: this.world.isExitLocked(ex),
      });
    }

    for (let i = 0; i < def.exits.length; i++) {
      if (seenDefIdx.has(i)) continue;
      const ed = def.exits[i];
      if (ed.to !== '?' && !ed.crossDim) {
        const seam = this.findSeamBetween(zoneId, ed.to);
        if (seam) {
          const mouth = seam.aId === zoneId ? seam.mouthA : seam.mouthB;
          const destName = this.world.zoneMap[ed.to]?.name ?? ed.to;
          out.push({
            pos: vec(mouth.x, mouth.y),
            radius: 36,
            to: ed.to,
            defIndex: i,
            label: destName,
            locked: seam.locked,
          });
          continue;
        }
      }
      // Uncharted '?' or unseated edge fallback along the region's world-space rim:
      const t = ed.at ?? 0.5;
      const inset = 64;
      const lx = ed.side === 'n' || ed.side === 's'
        ? clamp(seat.w * t, inset, seat.w - inset)
        : (ed.side === 'w' ? inset : seat.w - inset);
      const ly = ed.side === 'w' || ed.side === 'e'
        ? clamp(seat.h * t, inset, seat.h - inset)
        : (ed.side === 'n' ? inset : seat.h - inset);
      out.push({
        pos: vec(seat.originPx.x + lx, seat.originPx.y + ly),
        radius: 36,
        to: ed.to,
        defIndex: i,
        label: ed.to === '?' ? 'Uncharted' : (this.world.zoneMap[ed.to]?.name ?? ed.to),
        locked: this.world.isSeamlessLinkLocked(def, ed, i),
      });
    }
    return out;
  }

  /** Direct O(1) world-space exit anchor lookup for a specific `lockId` on `def` (zero array/Set allocation). */
  exitAnchorPosForLock(def: ZoneDef, lockId: string): { x: number; y: number } | null {
    if (!this.active) return null;
    const idx = def.exits.findIndex(e => e.lock === lockId);
    if (idx < 0) return null;
    for (let i = 0; i < this.world.exits.length; i++) {
      const ex = this.world.exits[i];
      if (ex.defIndex === idx && this.itemRegion.get(ex) === def.id) {
        return { x: ex.pos.x, y: ex.pos.y };
      }
    }
    const ed = def.exits[idx];
    if (ed.to !== '?' && !ed.crossDim) {
      const seam = this.findSeamBetween(def.id, ed.to);
      if (seam) {
        const mouth = seam.aId === def.id ? seam.mouthA : seam.mouthB;
        return { x: mouth.x, y: mouth.y };
      }
    }
    const seat = this.atlas.seats.get(def.id);
    if (!seat) return null;
    const t = ed.at ?? 0.5;
    const inset = 64;
    const lx = ed.side === 'n' || ed.side === 's'
      ? clamp(seat.w * t, inset, seat.w - inset)
      : (ed.side === 'w' ? inset : seat.w - inset);
    const ly = ed.side === 'w' || ed.side === 'e'
      ? clamp(seat.h * t, inset, seat.h - inset)
      : (ed.side === 'n' ? inset : seat.h - inset);
    return { x: seat.originPx.x + lx, y: seat.originPx.y + ly };
  }

  /** Lookup a namespaced hollow spec across any currently mounted region so
   *  cross-border strikes open secret walls cleanly even before crossing. */
  findMountedHollow(id: string): { rt: MountedRegionRuntime; spec: HollowSpec } | null {
    if (!this.active) return null;
    for (const rt of this.mounted.values()) {
      const spec = rt.zoneHollows.find(h => h.id === id);
      if (spec) return { rt, spec };
    }
    return null;
  }

  /** Lookup a namespaced annex piece across any currently mounted region so
   *  cross-border strikes, presses, and draft seams reveal secret annexes cleanly. */
  findMountedAnnex(pieceId: string): { rt: MountedRegionRuntime; piece: BoundsPiece; spec: AnnexSpec | undefined } | null {
    if (!this.active) return null;
    for (const rt of this.mounted.values()) {
      const piece = rt.arenaPieces.find(p => p.id === pieceId);
      if (piece) {
        const spec = rt.zoneAnnexSpecs.find(s => s.piece === pieceId);
        return { rt, piece, spec };
      }
    }
    return null;
  }

  // -------------------------------------------------------------- internals --

  syncAtlasSeats(): void {
    const surf = this.surfacePlane();
    const hadMounted = surf.mounted.size > 0;
    const added = surf.atlas.ensureSeats(this.world.zoneMap, (fromDef, ex, idx) =>
      this.world.isSeamlessLinkLocked(fromDef, ex, idx));
    if (hadMounted && added.length > 0) {
      const halo = SEAMLESS_CFG.blendBandPx * 0.55 + 220;
      for (let i = 0; i < added.length; i++) {
        const s = added[i];
        surf.walk.markDirtyRect(s.originPx.x - halo, s.originPx.y - halo, s.originPx.x + s.w + halo, s.originPx.y + s.h + halo);
      }
    }
    this.lastSyncedZoneCount = Object.keys(this.world.zoneMap).length;
  }

  private isSeamLockedNow(seam: SeamCrossing): boolean {
    const aDef = this.world.zoneMap[seam.aId];
    const bDef = this.world.zoneMap[seam.bId];
    if (!aDef || !bDef) return false;
    const aIdx = aDef.exits.findIndex(e => e.to === bDef.id && !e.crossDim);
    const bIdx = bDef.exits.findIndex(e => e.to === aDef.id && !e.crossDim);
    if (aIdx >= 0 && this.world.isSeamlessLinkLocked(aDef, aDef.exits[aIdx], aIdx)) return true;
    if (bIdx >= 0 && this.world.isSeamlessLinkLocked(bDef, bDef.exits[bIdx], bIdx)) return true;
    return false;
  }

  findSeamBetween(aId: string, bId: string): SeamCrossing | undefined {
    const list = this.atlas.seamsFor(aId);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.aId === bId || s.bId === bId) return s;
    }
    return undefined;
  }

  /** True when `aId` and `bId` are distinct regions separated by an active locked seam
   *  (or have no unlocked direct seam between them when one is a gated pocket). */
  isLockedSeamBetweenRegions(aId: string, bId: string): boolean {
    if (!aId || !bId || aId === bId) return false;
    const plane = this.currentPlane;
    if (!plane.hasMountedLockedGateOrPocket) return false;
    const cA = plane.unlockedCompByRegion.get(aId);
    const cB = plane.unlockedCompByRegion.get(bId);
    if (cA !== undefined && cB !== undefined) {
      if (cA !== cB) return true;
      if (plane.lockedDirectPairs.size === 0) return false;
      const pk = aId < bId ? `${aId}|${bId}` : `${bId}|${aId}`;
      return plane.lockedDirectPairs.has(pk);
    }
    const seam = this.findSeamBetween(aId, bId);
    if (seam) return seam.locked;
    const aDef = this.world.zoneMap[aId];
    const bDef = this.world.zoneMap[bId];
    if (aDef?.pocket) {
      const pId = aDef.exits[0]?.to;
      return pId ? !!(this.findSeamBetween(aId, pId)?.locked) : false;
    }
    if (bDef?.pocket) {
      const pId = bDef.exits[0]?.to;
      return pId ? !!(this.findSeamBetween(bId, pId)?.locked) : false;
    }
    return false;
  }

  isLockedSeamBetweenPoints(ax: number, ay: number, bx: number, by: number): boolean {
    if (!this.currentPlane.hasMountedLockedGateOrPocket) return false;
    const rA = this.regionIdAt(ax, ay);
    const rB = this.regionIdAt(bx, by);
    if (!rA || !rB || rA === rB) return false;
    return this.isLockedSeamBetweenRegions(rA, rB);
  }

  private seatDisconnectedSurfaceZone(def: ZoneDef): void {
    const cell = SEAMLESS_CFG.snapPx;
    const w = Math.max(cell * 10, Math.round(def.size.w / cell) * cell);
    const h = Math.max(cell * 10, Math.round(def.size.h / cell) * cell);
    const townDef = this.world.zoneMap[START_ZONE];
    const townSeat = this.atlas.seats.get(START_ZONE);
    const townCx = townSeat ? townSeat.originPx.x + townSeat.w * 0.5 : 0;
    const townCy = townSeat ? townSeat.originPx.y + townSeat.h * 0.5 : 0;
    const townMapX = townDef?.map.x ?? 0;
    const townMapY = townDef?.map.y ?? 0;
    let idealCx = townCx + (def.map.x - townMapX) * 34;
    let idealCy = townCy + (def.map.y - townMapY) * 34;
    // Anchor underway-only enclaves (`rootheld` / `barrowheld`) near their seated under-road partner!
    if (def.underways?.length) {
      for (const u of def.underways) {
        const partnerSeat = this.atlas.seats.get(u.to);
        const partnerDef = this.world.zoneMap[u.to];
        if (partnerSeat && partnerDef) {
          idealCx = partnerSeat.originPx.x + partnerSeat.w * 0.5 + (def.map.x - partnerDef.map.x) * 34;
          idealCy = partnerSeat.originPx.y + partnerSeat.h * 0.5 + (def.map.y - partnerDef.map.y) * 34;
          break;
        }
      }
    }
    const baseX = Math.round((idealCx - w * 0.5) / cell) * cell;
    const baseY = Math.round((idealCy - h * 0.5) / cell) * cell;
    const isFree = (cx0: number, cy0: number): boolean => {
      const cx1 = cx0 + w, cy1 = cy0 + h;
      for (const s of this.atlas.seats.values()) {
        if (cx0 < s.plot.x1 && cx1 > s.plot.x0 && cy0 < s.plot.y1 && cy1 > s.plot.y0) return false;
      }
      return true;
    };
    let x0 = baseX;
    let y0 = baseY;
    if (!isFree(x0, y0)) {
      let found = false;
      for (let ring = 180; ring <= 9600 && !found; ring += 180) {
        for (let off = -ring; off <= ring; off += 180) {
          for (const [tx, ty] of [[baseX + off, baseY - ring], [baseX + off, baseY + ring], [baseX - ring, baseY + off], [baseX + ring, baseY + off]] as const) {
            if (isFree(tx, ty)) {
              x0 = tx;
              y0 = ty;
              found = true;
              break;
            }
          }
          if (found) break;
        }
      }
    }
    this.atlas.registerSeat(def.id, {
      zoneId: def.id,
      originPx: { x: x0, y: y0 },
      w,
      h,
      plot: { x0, y0, x1: x0 + w, y1: y0 + h },
    }, undefined, def);
    if (this.mounted.size > 0) {
      const halo = SEAMLESS_CFG.blendBandPx * 0.55 + 220;
      this.walk.markDirtyRect(x0 - halo, y0 - halo, x0 + w + halo, y0 + h + halo);
    }
  }

  /** Distance metric shared by BOTH mount and demote predicates so their
   *  thresholds (`ringInPx` vs `ringOutPx`) are strictly disjoint and never thrash.
   *  Includes distance to incident transitional borderland polylines so bent/long
   *  corridors always keep both endpoint regions mounted! */
  private approachDistanceTo(zoneId: string, seat: RegionSeatRect): number {
    const activeId = this.world.zone.id;
    const incidentSeams = this.atlas.seamsFor(zoneId);
    let minDist = Infinity;
    for (const s of this.world.seats) {
      if (s.merc) continue;
      const p = s.actor.pos;
      const dRect = pointRectDist(p, seat);
      if (dRect < minDist) minDist = dRect;
      for (let i = 0; i < incidentSeams.length; i++) {
        const sm = incidentSeams[i];
        if (sm.corridorBlocked) continue;
        const otherId = sm.aId === zoneId ? sm.bId : sm.aId;
        if (otherId !== activeId && !this.mounted.has(otherId)) continue;
        const otherMouth = sm.aId === zoneId ? sm.mouthB : sm.mouthA;
        if (otherId === activeId) {
          const dMouth = dist(p, otherMouth);
          if (dMouth < minDist) minDist = dMouth;
        }
        if (sm.waypoints.length >= 2) {
          const proj = projectOntoPolyline(p.x, p.y, sm.waypoints);
          if (proj.dist <= SEAMLESS_CFG.passHalfW + 140) return 0;
          if (otherId === activeId && proj.dist < minDist) minDist = proj.dist;
        }
      }
    }
    return minDist;
  }

  private collectApproachedCandidates(bootNeighbors = false, preStageBonus = 0): { id: string; d: number }[] {
    if (this.activeZ < 0) {
      const frontier = new Set<string>();
      const occupiedDirect = new Set<string>();
      const curAdj = this.currentPlane.subterraneanAdj.get(this.world.zone.id);
      if (curAdj) for (const nb of curAdj) occupiedDirect.add(nb);
      for (const s of this.world.seats) {
        if (s.merc || s.actor.dead) continue;
        const rid = this.regionIdAt(s.actor.pos.x, s.actor.pos.y);
        const rAdj = rid ? this.currentPlane.subterraneanAdj.get(rid) : undefined;
        if (rAdj) for (const nb of rAdj) occupiedDirect.add(nb);
      }
      for (const rt of this.mounted.values()) {
        const adj = this.currentPlane.subterraneanAdj.get(rt.zoneId);
        if (!adj) continue;
        for (const nb of adj) {
          if (this.mounted.has(nb) || this.pendingMounts.has(nb)) continue;
          frontier.add(nb);
        }
      }
      const candidates: { id: string; d: number }[] = [];
      const safeMountCeil = SEAMLESS_CFG.ringOutPx - 350;
      const reach = Math.min(safeMountCeil, SEAMLESS_CFG.ringInPx + preStageBonus);
      const atCap = !bootNeighbors && (this.mounted.size + this.pendingMounts.size >= SEAMLESS_CFG.maxMountedRegions);
      for (const id of frontier) {
        const def = this.world.caveMap[id];
        const seat = this.atlas.seats.get(id);
        if (!def || !seat) continue;
        const isDirect = occupiedDirect.has(id);
        if (atCap && !isDirect) continue;
        const d = this.approachDistanceTo(id, seat);
        if (d <= reach || (bootNeighbors && isDirect && d <= safeMountCeil)) {
          candidates.push({ id, d });
        }
      }
      candidates.sort((a, b) => a.d - b.d);
      return candidates;
    }

    let zCount = 0;
    for (const _ in this.world.zoneMap) zCount++;
    if (zCount !== this.lastSyncedZoneCount) {
      this.syncAtlasSeats();
    }

    const frontier = new Set<string>();
    for (const rt of this.mounted.values()) {
      for (const ex of rt.def.exits) {
        if (ex.to === '?' || ex.crossDim || this.mounted.has(ex.to) || this.pendingMounts.has(ex.to)) continue;
        frontier.add(ex.to);
      }
    }

    const candidates: { id: string; d: number }[] = [];
    const safeMountCeil = SEAMLESS_CFG.ringOutPx - 350;
    const reach = Math.min(safeMountCeil, SEAMLESS_CFG.ringInPx + preStageBonus);
    const atCap = !bootNeighbors && (this.mounted.size + this.pendingMounts.size >= SEAMLESS_CFG.maxMountedRegions);
    const occupiedDirectExits = new Set<string>();
    for (const ex of this.world.zone.exits) {
      if (!ex.crossDim && ex.to !== '?') occupiedDirectExits.add(ex.to);
    }
    for (const s of this.world.seats) {
      if (s.merc || s.actor.dead) continue;
      const rid = this.regionIdAt(s.actor.pos.x, s.actor.pos.y);
      const rt = rid ? this.mounted.get(rid) : undefined;
      if (!rt) continue;
      for (const ex of rt.def.exits) {
        if (!ex.crossDim && ex.to !== '?') occupiedDirectExits.add(ex.to);
      }
    }
    for (const id of frontier) {
      const def = this.world.zoneMap[id];
      if (!isSeamlessSurfaceZone(def)) continue;
      const seat = this.atlas.seats.get(id);
      if (!seat) continue;
      const isDirectExit = occupiedDirectExits.has(id);
      // When already at maxMountedRegions, only allow direct neighbors of regions
      // occupied by active party seats to mount, preventing 2-hop sprawl & thrash.
      if (atCap && !isDirectExit) continue;
      const d = this.approachDistanceTo(id, seat);
      const isDirect = bootNeighbors && isDirectExit;
      if (d <= reach || (isDirect && d <= safeMountCeil)) {
        candidates.push({ id, d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    return candidates;
  }

  /** Enqueue the closest approached neighbor into the 3-frame staged pipeline and run Stage 0! */
  private enqueueApproachedNeighbor(): boolean {
    const candidates = this.collectApproachedCandidates(false, 0);
    if (!candidates.length) return false;
    const c = candidates[0];
    const job: PendingRegionMount = { zoneId: c.id, fromZoneId: this.world.zone.id, stage: 0 };
    this.pendingMounts.set(c.id, job);
    if (c.d <= 280) {
      this.flushPendingMount(c.id);
    } else {
      this.stepPendingMount(job);
    }
    return true;
  }

  private flushPendingMount(zoneId: string): void {
    const job = this.pendingMounts.get(zoneId);
    if (!job) return;
    while (!this.stepPendingMount(job)) {
      // advance remaining stages synchronously
    }
  }

  private stepPendingMount(job: PendingRegionMount): boolean {
    if (this.mounted.has(job.zoneId)) {
      this.pendingMounts.delete(job.zoneId);
      return true;
    }
    if (this.activeZ < 0) {
      const caveDef = this.world.caveMap[job.zoneId];
      const seat = this.atlas.seats.get(job.zoneId);
      if (!caveDef || !seat) {
        this.pendingMounts.delete(job.zoneId);
        return true;
      }
      const prov = this.layeredProvenance.get(job.zoneId);
      const parentId = prov?.primaryParentId ?? job.fromZoneId ?? this.world.zone.id;
      if (job.stage === 0) {
        job.stage = 1;
        return false;
      }
      if (job.stage === 1) {
        const prewarmed = this.prewarmedLayered.get(job.zoneId);
        if (prewarmed && prewarmed.targetZ === this.activeZ && prewarmed.slice
          && prewarmed.seat.originPx.x === seat.originPx.x && prewarmed.seat.originPx.y === seat.originPx.y
          && !this.world.getZoneMemoryForSeamless(job.zoneId)) {
          this.prewarmedLayered.delete(job.zoneId);
          job.slice = prewarmed.slice;
          job.stage = prewarmed.stage >= 2 ? 3 : 2;
          return false;
        }
        const localExits = caveDef.exits.map(() => undefined);
        const localReturn = this.computeLocalExitAnchor(caveDef, seat.w, seat.h, parentId);
        const center = vec(seat.w * 0.5, seat.h * 0.5);
        const ang = angleTo(localReturn, center);
        const entryLocal = vec(
          clamp(localReturn.x + Math.cos(ang) * 105, 90, Math.max(90, seat.w - 90)),
          clamp(localReturn.y + Math.sin(ang) * 105, 90, Math.max(90, seat.h - 90)),
        );
        const seed = ((caveDef.seed ?? this.world.manifest.seed) ^ 0x5eedcafe) >>> 0;
        job.slice = withSeededRandom(seed, () =>
          this.world.buildRegionSliceForSeamless(caveDef, seat, localExits, entryLocal, [], parentId));
        job.stage = 2;
        return false;
      }
      if (job.stage === 2) {
        this.translateSliceToWorld(job.zoneId, caveDef.theme, seat.originPx.x, seat.originPx.y, job.slice!);
        job.stage = 3;
        return false;
      }
      this.commitPreparedSlice(job.zoneId, caveDef, seat, job.slice!);
      this.finalizeSubterraneanMount(caveDef, seat, parentId);
      this.pendingMounts.delete(job.zoneId);
      if (this.mounted.size > SEAMLESS_CFG.maxMountedRegions) {
        this.pendingCapSweep = true;
      }
      this.world.syncSeamlessActiveOfferingIdx();
      return true;
    }
    const def = this.world.zoneMap[job.zoneId];
    if (!def) {
      this.pendingMounts.delete(job.zoneId);
      return true;
    }

    if (job.stage === 0) {
      this.world.prepareSeamlessZoneGraph(def);
      this.syncAtlasSeats();
      job.stage = 1;
      return false;
    }

    const seat = this.atlas.seats.get(job.zoneId);
    if (!seat) {
      this.pendingMounts.delete(job.zoneId);
      return true;
    }

    if (job.stage === 1) {
      const localExits = this.atlas.localExitPositionsFor(def, this.world.zoneMap);
      const seamClearPoints = this.seamClearPointsFor(job.zoneId, seat);
      const entryLocal = this.resolveEntryLocal(def, seat, localExits, job.fromZoneId);
      job.slice = this.world.buildRegionSliceForSeamless(def, seat, localExits, entryLocal, seamClearPoints, job.fromZoneId);
      job.stage = 2;
      return false;
    }

    if (job.stage === 2) {
      this.translateSliceToWorld(job.zoneId, def.theme, seat.originPx.x, seat.originPx.y, job.slice!);
      job.stage = 3;
      return false;
    }

    this.commitPreparedSlice(job.zoneId, def, seat, job.slice!);
    this.pendingMounts.delete(job.zoneId);
    if (this.mounted.size > SEAMLESS_CFG.maxMountedRegions) {
      this.pendingCapSweep = true;
    }
    this.world.syncSeamlessActiveOfferingIdx();
    return true;
  }

  /** Keep live mounted regions bounded by `maxMountedRegions` by evicting the
   *  furthest non-active, non-direct-neighbor region (hysteresis-safe since `atCap`
   *  refuses to re-mount non-direct-neighbors). */
  private enforceMountedCap(): void {
    while (this.mounted.size > SEAMLESS_CFG.maxMountedRegions) {
      const activeId = this.world.zone.id;
      const directAdj = this.activeZ < 0 ? this.currentPlane.subterraneanAdj.get(activeId) : null;
      let victimId: string | null = null;
      let worstD = -1;
      for (const [id, rt] of this.mounted) {
        if (id === activeId || this.isRegionPinnedByTownPortal(id)) continue;
        if (directAdj?.has(id)) continue;
        if (this.world.zone.exits.some(e => e.to === id && !e.crossDim)) continue;
        const d = this.approachDistanceTo(id, rt.seat);
        if (d > worstD) { worstD = d; victimId = id; }
      }
      if (!victimId) break;
      this.unmountRegion(victimId);
    }
  }

  private mountApproachedNeighbors(budget: number, bootNeighbors = false): boolean {
    if (budget <= 0) return false;
    const candidates = this.collectApproachedCandidates(bootNeighbors, 0);
    if (!candidates.length) return false;

    let count = 0;
    for (const c of candidates) {
      if (count >= budget) break;
      if (this.activeZ < 0) {
        this.mountRegion(c.id, this.world.zone.id);
        count++;
        continue;
      }
      const def = this.world.zoneMap[c.id];
      if (!def) continue;
      this.world.prepareSeamlessZoneGraph(def);
      this.syncAtlasSeats();
      this.mountRegion(c.id, this.world.zone.id);
      count++;
    }
    return count > 0;
  }

  private demoteDistantRegions(maxCount = Infinity): boolean {
    const activeId = this.world.zone.id;
    let distant: { id: string; d: number }[] | null = null;
    for (const [id, rt] of this.mounted) {
      if (id === activeId || this.isRegionPinnedByTownPortal(id)) continue;
      const d = this.approachDistanceTo(id, rt.seat);
      if (d <= SEAMLESS_CFG.ringOutPx) continue;
      (distant ??= []).push({ id, d });
    }
    if (!distant) return false;
    if (distant.length > 1) distant.sort((a, b) => b.d - a.d);
    const limit = Math.min(distant.length, maxCount);
    for (let i = 0; i < limit; i++) {
      this.unmountRegion(distant[i].id);
    }
    return limit > 0;
  }

  private resolveEntryLocal(
    def: ZoneDef,
    seat: RegionSeatRect,
    localExits: (Vec2 | undefined)[],
    fromZoneId?: string,
  ): Vec2 {
    const aw = Math.min(seat.w, def.size.w);
    const ah = Math.min(seat.h, def.size.h);
    const center = vec(aw * 0.5, ah * 0.5);
    if (def.id === START_ZONE) return center;
    const backIdx = fromZoneId ? def.exits.findIndex(e => e.to === fromZoneId && !e.crossDim) : -1;
    const bp = (backIdx >= 0 ? localExits[backIdx] : undefined)
      ?? localExits.find((p): p is Vec2 => !!p);
    if (!bp) return center;
    const ang = angleTo(bp, center);
    return vec(
      clamp(bp.x + Math.cos(ang) * 120, 120, Math.max(120, aw - 120)),
      clamp(bp.y + Math.sin(ang) * 120, 120, Math.max(120, ah - 120)),
    );
  }

  private mountRegion(zoneId: string, fromZoneId?: string): void {
    if (this.pendingMounts.has(zoneId)) {
      this.flushPendingMount(zoneId);
      return;
    }
    if (this.mounted.has(zoneId)) return;
    if (this.activeZ < 0) {
      const caveDef = this.world.caveMap[zoneId];
      const seat = this.atlas.seats.get(zoneId);
      if (!caveDef || !seat) return;
      const prov = this.layeredProvenance.get(zoneId);
      const parentId = prov?.primaryParentId ?? fromZoneId ?? this.world.zone.id;
      const localExits = caveDef.exits.map(() => undefined);
      const localReturn = this.computeLocalExitAnchor(caveDef, seat.w, seat.h, parentId);
      const center = vec(seat.w * 0.5, seat.h * 0.5);
      const ang = angleTo(localReturn, center);
      const entryLocal = vec(
        clamp(localReturn.x + Math.cos(ang) * 105, 90, Math.max(90, seat.w - 90)),
        clamp(localReturn.y + Math.sin(ang) * 105, 90, Math.max(90, seat.h - 90)),
      );
      const slice = this.world.buildRegionSliceForSeamless(caveDef, seat, localExits, entryLocal, [], parentId);
      this.translateSliceToWorld(zoneId, caveDef.theme, seat.originPx.x, seat.originPx.y, slice);
      this.commitPreparedSlice(zoneId, caveDef, seat, slice);
      this.finalizeSubterraneanMount(caveDef, seat, parentId);
      return;
    }
    const def = this.world.zoneMap[zoneId];
    const seat = this.atlas.seats.get(zoneId);
    if (!def || !seat) return;

    const localExits = this.atlas.localExitPositionsFor(def, this.world.zoneMap);
    const seamClearPoints = this.seamClearPointsFor(zoneId, seat);
    const entryLocal = this.resolveEntryLocal(def, seat, localExits, fromZoneId);

    const slice = this.world.buildRegionSliceForSeamless(def, seat, localExits, entryLocal, seamClearPoints, fromZoneId);
    this.translateSliceToWorld(zoneId, def.theme, seat.originPx.x, seat.originPx.y, slice);
    this.commitPreparedSlice(zoneId, def, seat, slice);
  }

  private commitPreparedSlice(
    zoneId: string,
    def: ZoneDef,
    seat: RegionSeatRect,
    slice: StagedRegionSlice,
    willActivateImmediately = false,
  ): void {
    const ox = seat.originPx.x, oy = seat.originPx.y;

    this.walk.beginDirtyBatch();
    let regionSpans: SpanField | null = null;
    const touchedRegions = new Set<string>([zoneId]);
    try {
      // 1. Mount local GridWalkField 1:1 onto the continuous TiledWalkField!
      this.walk.mountRegion(zoneId, ox, oy, { w: seat.w, h: seat.h, shape: slice.arenaShape }, slice.walk);
      if (def.theme.spans?.length) {
        regionSpans = buildZoneSpans(
          def.theme.spans,
          {
            cols: slice.walk.cols,
            rows: slice.walk.rows,
            cell: slice.walk.cell,
            originX: ox,
            originY: oy,
            regionAt: (x, y) => this.walk.regionAt(x, y),
            fillRegion: (x0, y0, x1, y1, id) => this.walk.fillRegion(x0, y0, x1, y1, id, false, zoneId),
            supportedAt: (x, y, r) => this.walk.supportedAt(x, y, r),
          },
          c => this.world.radianceCondHeldForZone(def, c),
        );
      }

      // 2. Merge already-translated slice entities into World's live arrays!
      this.world.doodads.push(...slice.doodads);
      this.world.structures.push(...slice.structures);
      this.world.actors.push(...slice.actors);
      for (const [aid, row] of slice.speakerRows) {
        this.world.setSpeakerRowForSeamless(aid, row);
      }
      for (const c of slice.chests) { this.itemRegion.set(c, zoneId); this.world.chests.push(c); }
      for (const s of slice.shrines) { this.itemRegion.set(s, zoneId); this.world.shrines.push(s); }
      for (const a of slice.altars) { this.itemRegion.set(a, zoneId); this.world.altars.push(a); }
      for (const f of slice.fonts) { this.itemRegion.set(f, zoneId); this.world.fonts.push(f); }
      for (const dr of slice.drops) { this.itemRegion.set(dr, zoneId); this.world.drops.push(dr); }
      this.world.springWells.push(...slice.springWells);
      this.world.fieldCurios.push(...slice.fieldCurios);
      for (const pc of slice.playerCorpses) { this.itemRegion.set(pc, zoneId); this.world.playerCorpses.push(pc); }
      for (const ex of slice.portalExits) { this.itemRegion.set(ex, zoneId); this.world.exits.push(ex); }
      for (const enc of slice.encounters) { this.itemRegion.set(enc, zoneId); this.world.encounters.push(enc); }
      for (const tr of slice.tracks) { this.itemRegion.set(tr, zoneId); this.world.tracks.push(tr); }
      for (const tw of slice.trapworks) { this.itemRegion.set(tw, zoneId); this.world.trapworks.push(tw); }
      this.world.pushSeamlessPrivateFixtures(slice.caveEntrances, slice.vocationSites, slice.dimGates, obj => {
        this.itemRegion.set(obj, zoneId);
      });

      const altarObj = slice.offering && slice.altars[slice.offering.altarIdx]
        ? slice.altars[slice.offering.altarIdx]
        : null;

      const rt: MountedRegionRuntime = {
        zoneId,
        def,
        seat,
        seed: slice.seed,
        spawnAtWorld: slice.spawnAt ? vec(slice.spawnAt.x + ox, slice.spawnAt.y + oy) : null,
        waypointPos: slice.waypointPos ? vec(slice.waypointPos.x + ox, slice.waypointPos.y + oy) : null,
        zoneEntry: vec(slice.zoneEntry.x + ox, slice.zoneEntry.y + oy),
        objectiveDone: slice.objectiveDone,
        objectiveLost: slice.objectiveLost,
        cull: slice.cull,
        offering: slice.offering ? { offered: slice.offering.offered, need: slice.offering.need, altarObj } : null,
        procession: slice.procession,
        wave: slice.wave,
        waveActive: slice.waveActive,
        waveTimer: slice.waveTimer,
        escapeTimer: slice.escapeTimer,
        spireReinforceAt: slice.spireReinforceAt,
        packageAskEngaged: false,
        spires: slice.spires,
        rifts: slice.rifts,
        pyres: slice.pyres,
        digs: slice.digs,
        occs: slice.occs,
        puzzles: slice.puzzles,
        harvestNodes: slice.harvestNodes,
        springWells: slice.springWells,
        fieldCurios: slice.fieldCurios,
        charBorn: slice.charBorn,
        theaterSpots: slice.theaterSpots,
        theaterVisit: slice.theaterVisit,
        theaterQuiet: slice.theaterQuiet,
        theaterAmbientBudget: slice.theaterAmbientBudget,
        theaterDwellSec: 0,
        theaterBeatIdx: 0,
        theaterPour: new Map(),
        theaterRuns: slice.theaterRuns,
        theaterEntryRolled: slice.hadMemory,
        nemesisRolled: false,
        arrivalNoted: false,
        hadMemory: slice.hadMemory,
        memorySavedAt: slice.memorySavedAt,
        hasVendorCounter: slice.hasVendorCounter,
        mercOutpost: slice.mercOutpost,
        zoneHollows: slice.zoneHollows,
        openedHollows: slice.openedHollows,
        zoneAnnexSpecs: slice.zoneAnnexSpecs,
        annexOpen: slice.annexOpen,
        arenaShape: slice.arenaShape,
        arenaPieces: slice.arenaPieces,
        fog: slice.fog,
        creep: slice.creep,
        spans: regionSpans,
        geysers: slice.geysers,
        breachPos: slice.breachPos,
        descentSite: slice.descentSite,
        bossRun: slice.bossRun,
        crusadeWorksAt: slice.crusadeWorksAt,
        holdfastSite: null,
        fractureRun: null,
        ritualSite: null,
        amalgamSite: null,
        droveScene: null,
        strayScene: null,
        wispScene: null,
        huntFootprint: null,
        huntBeast: null,
        speakerIds: slice.speakerRows.map(([aid]) => aid),
        doors: slice.doodads.filter(d => !!d.door),
        syncedExitCount: def.exits.length,
        exitSnap: snapshotExitsOf(def),
        townSignature: zoneId === START_ZONE ? this.world.townSeamlessSignature() : '',
        warlordFaction: null,
        enteredRuntimes: false,
        snowCover: slice.snowCover ?? 0,
        dirty: slice.hadMemory,
        playerVisited: slice.hadMemory || willActivateImmediately,
      };
      this.mounted.set(zoneId, rt);
      this.mountedTopologyRev++;
      this.rebuildMountedSeatList();

      if (this.activeZ === 0) {
        // 3. Compose perimeter borders, mouths, road bridges, and gate landmarks for `def`!
        const mountedSet = new Set(this.mounted.keys());
        const borderDoodads = this.atlas.composeRegionBorders(
          def, seat, this.walk, mountedSet, this.world.doodads, undefined, false, this.world.zoneMap, this.portalPointsFor(zoneId));
        for (const bd of borderDoodads) this.borderDoodads.add(bd);
        this.world.doodads.push(...borderDoodads);
        this.recarveOpenedSecrets(rt);

        // 4. Re-stitch ONLY the single shared side on each already-mounted neighbor
        //    (skipping redundant corridor carves & duplicate road flagstones)!
        const restitchedPartnerSides = new Set<string>();
        const partnerRestitchJobs: { otherId: string; otherSide: Dir; otherRt: MountedRegionRuntime }[] = [];
        const stripTargets = new Map<string, Set<Dir> | null>();
        for (const seam of this.atlas.seamsFor(zoneId)) {
          if (seam.corridorBlocked) continue;
          const isA = seam.aId === zoneId;
          const otherId = isA ? seam.bId : seam.aId;
          const otherSide = isA ? seam.sideOnB : seam.sideOnA;
          const otherRt = this.mounted.get(otherId);
          if (!otherRt) continue;
          const sideKey = `${otherId}:${otherSide}`;
          if (restitchedPartnerSides.has(sideKey)) continue;
          restitchedPartnerSides.add(sideKey);
          touchedRegions.add(otherId);
          partnerRestitchJobs.push({ otherId, otherSide, otherRt });
          let sideSet = stripTargets.get(otherId);
          if (!sideSet) { sideSet = new Set<Dir>(); stripTargets.set(otherId, sideSet); }
          sideSet.add(otherSide);
        }
        this.stripBorderDoodadsBatch(stripTargets);
        for (let pi = 0; pi < partnerRestitchJobs.length; pi++) {
          const { otherId, otherSide, otherRt } = partnerRestitchJobs[pi];
          const partnerBorder = this.atlas.composeRegionBorders(
            otherRt.def, otherRt.seat, this.walk, mountedSet, undefined, otherSide, true, this.world.zoneMap, this.portalPointsFor(otherId));
          for (const bd of partnerBorder) this.borderDoodads.add(bd);
          this.world.doodads.push(...partnerBorder);
          this.recarveOpenedSecrets(otherRt);
        }
        // Also include any physically adjacent mounted region within border warp reach (`±120px`):
        for (const [otherId, otherRt] of this.mounted) {
          if (otherId === zoneId || touchedRegions.has(otherId)) continue;
          const os = otherRt.seat;
          if (seat.originPx.x <= os.originPx.x + os.w + 120 && seat.originPx.x + seat.w >= os.originPx.x - 120
            && seat.originPx.y <= os.originPx.y + os.h + 120 && seat.originPx.y + seat.h >= os.originPx.y - 120) {
            touchedRegions.add(otherId);
          }
        }
      } else {
        this.recarveOpenedSecrets(rt);
      }
    } finally {
      this.walk.endDirtyBatch();
    }
    if (this.activeZ === 0) {
      for (const seam of this.atlas.seamsFor(zoneId)) {
        if (seam.corridorBlocked || (!seam.gateKind && seam.style !== 'sanctuary_gate')) continue;
        const hw = seam.style === 'sanctuary_gate'
          ? SEAMLESS_CFG.sanctuaryGateHalfW
          : 75;
        const rtA = this.mounted.get(seam.aId);
        const rtB = this.mounted.get(seam.bId);
        if (rtA && (!rtA.def.tiers || rtA.zoneId === START_ZONE)) {
          this.atlas.ensureMouthConnectedToHub(
            seam.aId, seam.mouthA, seam.sideOnA, hw,
            this.walk.snapToWalkable(rtA.waypointPos ?? rtA.zoneEntry), this.walk, this.world.doodads, seam.locked);
        }
        if (rtB && (!rtB.def.tiers || rtB.zoneId === START_ZONE)) {
          this.atlas.ensureMouthConnectedToHub(
            seam.bId, seam.mouthB, seam.sideOnB, hw,
            this.walk.snapToWalkable(rtB.waypointPos ?? rtB.zoneEntry), this.walk, this.world.doodads, seam.locked);
        }
      }
    }

    // 5. Bind world-space creep terrain window, ambient LitePool swarms, live region
    //    reconciliations (bounties, gates, rifts, rituals, warlords), and contact hazards!
    if (slice.creep) {
      this.world.installSeamlessCreep(slice.creep, def, seat);
    }
    this.currentPlane.liteRegistrations.set(zoneId, {
      def,
      seed: slice.seed,
      pois: slice.litePois,
      geysers: slice.geysers,
    });
    this.world.mountSeamlessRegionLite(zoneId, def, slice.seed, slice.litePois, slice.geysers);
    const committedRt = this.mounted.get(zoneId);
    if (committedRt && !willActivateImmediately) {
      this.world.reconcileSeamlessMountedRegion(committedRt);
      this.syncUntaggedEntities();
    } else if (committedRt) {
      this.syncUntaggedEntities();
    }
    this.world.reattachSeamlessWells();
    this.world.rehydrateSeamlessEvaporating();
    this.world.collectContactHazards();
    this.world.markDoodadsChanged();
    this.reconcileMountedActors(touchedRegions);
    this.world.noteSeamlessActorsCompacted();
    if (this.activeZ === 0) {
      reconcileMountedRegionAutonomy(this.world, zoneId, this.world.doodads);
    }
  }

  private seamClearPointsFor(zoneId: string, seat: RegionSeatRect): Vec2[] {
    const out: Vec2[] = [];
    const ox = seat.originPx.x, oy = seat.originPx.y;
    for (const seam of this.atlas.seamsFor(zoneId)) {
      if (seam.corridorBlocked) continue;
      const isA = seam.aId === zoneId;
      const mouth = isA ? seam.mouthA : seam.mouthB;
      out.push(vec(mouth.x - ox, mouth.y - oy));
      for (const gap of seam.extraGaps) {
        const gp = isA ? gap.a : gap.b;
        out.push(vec(gp.x - ox, gp.y - oy));
      }
    }
    return out;
  }

  private portalPointsFor(zoneId: string): Vec2[] {
    const out: Vec2[] = [];
    for (let i = 0; i < this.world.exits.length; i++) {
      const ex = this.world.exits[i];
      if (this.itemRegion.get(ex) === zoneId) out.push(ex.pos);
    }
    return out;
  }

  private recarveOpenedSecrets(rt: MountedRegionRuntime): void {
    const zoneId = rt.zoneId;
    if (rt.annexOpen.size > 0) {
      for (const openId of rt.annexOpen) {
        const spec = rt.zoneAnnexSpecs.find(s => s.piece === openId);
        if (spec?.carve?.length) {
          for (const r of spec.carve) {
            this.walk.fillRegion(r.x + 1, r.y + 1, r.x + r.w - 1, r.y + r.h - 1, 'ground', true, zoneId);
          }
        } else {
          const pc = rt.arenaPieces.find(p => p.id === openId);
          if (pc) {
            this.walk.fillRegion(pc.x + 1, pc.y + 1, pc.x + pc.w - 1, pc.y + pc.h - 1, 'ground', true, zoneId);
          }
        }
      }
    }
    if (rt.openedHollows.size > 0) {
      const c = this.walk.cell;
      for (const hid of rt.openedHollows) {
        const h = rt.zoneHollows.find(x => x.id === hid);
        if (!h) continue;
        this.walk.fillRegion(h.rect.x, h.rect.y, h.rect.x + h.rect.w - 0.01, h.rect.y + h.rect.h - 0.01, 'ground', true, zoneId);
        for (const seam of h.seams) {
          this.walk.fillRegion(seam.x - c * 0.5, seam.y - c * 0.5, seam.x + c * 0.5 - 0.01, seam.y + c * 0.5 - 0.01, 'ground', true, zoneId);
        }
      }
    }
  }

  /** Ensure no grounded actor in `zoneIds` stands on a mismatched elevation story
   *  (e.g. `tier >= 1` over flat `'ground'` from an older save) or is trapped inside
   *  a newly-sealed 60px perimeter border wall / solid prop! */
  reconcileMountedActors(zoneIds?: ReadonlySet<string>): void {
    if (!this.active) return;
    const seatActors = new Set<Actor>(this.world.seats.map(s => s.actor));
    const cell = this.walk.cell;
    let touchedBoxes: { x0: number; y0: number; x1: number; y1: number }[] | null = null;
    if (zoneIds && zoneIds.size > 0) {
      touchedBoxes = [];
      for (const zid of zoneIds) {
        const s = this.mounted.get(zid)?.seat ?? this.atlas.seats.get(zid);
        if (s) {
          touchedBoxes.push({
            x0: s.originPx.x - 180,
            y0: s.originPx.y - 180,
            x1: s.originPx.x + s.w + 180,
            y1: s.originPx.y + s.h + 180,
          });
        }
      }
    }
    for (let i = 0; i < this.world.actors.length; i++) {
      const a = this.world.actors[i];
      if (a.dead || a.flying || a.leap || a.dash) continue;
      if (zoneIds && touchedBoxes) {
        const homeHit = !!(a.homeRegionId && zoneIds.has(a.homeRegionId));
        if (!homeHit) {
          let nearAny = false;
          for (let bi = 0; bi < touchedBoxes.length; bi++) {
            const bx = touchedBoxes[bi];
            if (a.pos.x >= bx.x0 && a.pos.x <= bx.x1 && a.pos.y >= bx.y0 && a.pos.y <= bx.y1) {
              nearAny = true;
              break;
            }
          }
          if (!nearAny) continue;
        }
      }
      const posOwner = this.regionIdAt(a.pos.x, a.pos.y);
      const ownerId = a.homeRegionId ?? posOwner;
      if (zoneIds && !(ownerId && zoneIds.has(ownerId)) && !(posOwner && zoneIds.has(posOwner))) continue;
      if (a.doorId !== undefined || a.mountId !== undefined
        || a.elitePropOwnerId !== undefined || a.magicPropPackId !== undefined || a.puzzleNode !== undefined) {
        const propReg = this.walk.regionAt(a.pos.x, a.pos.y);
        if ((a.tier ?? 0) >= 1 && !tierFloorAt(propReg, a.tier)) {
          const lt = landingTier(propReg, a.tier);
          a.tier = tierFloorAt(propReg, lt) ? lt : 0;
        }
        continue;
      }

      const hasTiersHere = !!(this.world.tiersAt(a.pos)
        || (ownerId && this.world.zoneMap[ownerId]?.tiers));

      // 1. Story reconciliation: if a grounded actor claims `tier >= 1` inside a tiered
      //    region (or from a legacy save), verify its cell actually carries that story!
      //    (Preserve explicit `tier` on party seats standing in untiered corridors.)
      const curTier = a.tier ?? 0;
      if (curTier >= 1 && (hasTiersHere || !seatActors.has(a))) {
        const reg = this.walk.regionAt(a.pos.x, a.pos.y);
        if (!tierFloorAt(reg, curTier)) {
          let snappedNear: Vec2 | null = null;
          if (hasTiersHere) {
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;
            for (let ring = 1; ring <= 3 && !snappedNear; ring++) {
              const step = cell * ring;
              for (const [dx, dy] of dirs) {
                const nx = a.pos.x + dx * step, ny = a.pos.y + dy * step;
                if (posOwner && this.walk.ownerAt(nx, ny) !== posOwner) continue;
                if (tierFloorAt(this.walk.regionAt(nx, ny), curTier)
                  && !this.world.pointInSolid(nx, ny, a.radius * 0.5, curTier)) {
                  snappedNear = vec(nx, ny);
                  break;
                }
              }
            }
          }
          if (snappedNear) {
            a.pos = snappedNear;
            resetActorPoseTrail(a);
          } else {
            const landed = landingTier(reg, curTier);
            a.tier = landed > 0 && tierFloorAt(reg, landed) ? landed : 0;
            a.onTierLink = false;
            a.aiTierGoal = undefined;
          }
        }
      }

      // 2. Walkability & perimeter-wall reconciliation: if an actor spawned or saved
      //    inside the 60px sealed border band (or inside a newly placed border prop),
      //    nudge it onto clear interior walkable floor on its story!
      let effTier = hasTiersHere ? (a.tier ?? 0) : 0;
      const curRegAfter = this.walk.regionAt(a.pos.x, a.pos.y);
      const floorOk = tierFloorAt(curRegAfter, effTier) && this.world.pointWalkable(a.pos.x, a.pos.y, effTier);
      const inSolid = !!this.world.pointInSolid(a.pos.x, a.pos.y, 0, effTier);
      if (!floorOk || inSolid) {
        let seedPt = a.pos;
        const homeSeat = a.homeRegionId ? this.atlas.seats.get(a.homeRegionId) : (posOwner ? this.atlas.seats.get(posOwner) : undefined);
        if (homeSeat && !floorOk) {
          const pad = Math.min(96, Math.min(homeSeat.w, homeSeat.h) * 0.25);
          seedPt = vec(
            clamp(a.pos.x, homeSeat.originPx.x + pad, homeSeat.originPx.x + homeSeat.w - pad),
            clamp(a.pos.y, homeSeat.originPx.y + pad, homeSeat.originPx.y + homeSeat.h - pad),
          );
        }
        const pf = this.world.pathField(effTier);
        if (pf && !floorOk) {
          const snapped = pf.snapToWalkable(seedPt);
          if (!homeSeat || (snapped.x >= homeSeat.originPx.x + 48 && snapped.x <= homeSeat.originPx.x + homeSeat.w - 48
            && snapped.y >= homeSeat.originPx.y + 48 && snapped.y <= homeSeat.originPx.y + homeSeat.h - 48)) {
            seedPt = snapped;
          }
        }
        let rescued = this.world.findFreeSpot(seedPt, a.radius, effTier);
        rescued = this.world.clampPos(rescued, a.radius, undefined, { tier: effTier, mover: a });
        if (!tierFloorAt(this.walk.regionAt(rescued.x, rescued.y), effTier)
          || !this.world.pointWalkable(rescued.x, rescued.y, effTier)
          || this.world.pointInSolid(rescued.x, rescued.y, 0, effTier)) {
          const cx = homeSeat ? homeSeat.originPx.x + homeSeat.w * 0.5 : seedPt.x;
          const cy = homeSeat ? homeSeat.originPx.y + homeSeat.h * 0.5 : seedPt.y;
          const baseAng = Math.atan2(cy - seedPt.y, cx - seedPt.x);
          const tryTiers = effTier > 0 ? [effTier, 0] : [0];
          let found: { pt: Vec2; tier: number } | null = null;
          for (const t of tryTiers) {
            for (let distPx = 60; distPx <= 540 && !found; distPx += 30) {
              for (let k = 0; k < 16; k++) {
                const off = k === 0 ? 0 : ((k + 1) >> 1) * (k % 2 === 1 ? 1 : -1) * (Math.PI / 8);
                const ang = baseAng + off;
                const tx = seedPt.x + Math.cos(ang) * distPx;
                const ty = seedPt.y + Math.sin(ang) * distPx;
                if (homeSeat && (tx < homeSeat.originPx.x + 60 || tx > homeSeat.originPx.x + homeSeat.w - 60
                  || ty < homeSeat.originPx.y + 60 || ty > homeSeat.originPx.y + homeSeat.h - 60)) continue;
                if (tierFloorAt(this.walk.regionAt(tx, ty), t)
                  && this.world.pointWalkable(tx, ty, t) && !this.world.pointInSolid(tx, ty, a.radius, t)) {
                  found = { pt: vec(tx, ty), tier: t };
                  break;
                }
              }
            }
            // Exhaustive cell scan inside `homeSeat` when wide karst chasms / border cliffs defeat local rings:
            if (!found && homeSeat) {
              let bestD2 = Infinity;
              for (let ty = homeSeat.originPx.y + 72; ty <= homeSeat.originPx.y + homeSeat.h - 72; ty += cell) {
                for (let tx = homeSeat.originPx.x + 72; tx <= homeSeat.originPx.x + homeSeat.w - 72; tx += cell) {
                  const d2 = (tx - a.pos.x) ** 2 + (ty - a.pos.y) ** 2;
                  if (d2 >= bestD2) continue;
                  if (tierFloorAt(this.walk.regionAt(tx, ty), t)
                    && this.world.pointWalkable(tx, ty, t) && !this.world.pointInSolid(tx, ty, a.radius, t)) {
                    bestD2 = d2;
                    found = { pt: vec(tx, ty), tier: t };
                  }
                }
              }
            }
            if (found) break;
          }
            if (found) {
              if (found.tier !== effTier) {
                a.tier = found.tier;
                a.onTierLink = false;
                a.aiTierGoal = undefined;
                effTier = found.tier;
              }
              const clampedFound = this.world.clampPos(found.pt, a.radius, undefined, { tier: effTier, mover: a });
              rescued = (tierFloorAt(this.walk.regionAt(clampedFound.x, clampedFound.y), effTier)
                && this.world.pointWalkable(clampedFound.x, clampedFound.y, effTier)) ? clampedFound : found.pt;
            }
        }
        a.pos = rescued;
        resetActorPoseTrail(a);
      }
    }
  }

  private stripBorderDoodadsBatch(targets: ReadonlyMap<string, Set<Dir> | null>): void {
    if (targets.size === 0) return;
    compactInPlace(this.world.doodads, d => {
      if (!d.regionId || !this.borderDoodads.has(d)) return true;
      const sides = targets.get(d.regionId);
      if (sides === undefined) return true;
      if (sides !== null) {
        const s = BORDER_DOODAD_SIDE.get(d);
        if (!s || !sides.has(s)) return true;
      }
      d.gone = true;
      return false;
    });
  }

  private unmountRegion(zoneId: string, skipMemory = false): void {
    const rt = this.mounted.get(zoneId);
    if (!rt) return;
    this.world.affordanceBoard(this.activeZ).clearRegion(zoneId);
    if (this.activeZ === 0) {
      this.world.settlements.onRegionUnmounted(zoneId, this.world);
    }

    this.syncUntaggedEntities();
    // Eject any seat whose embodied hero husk (`s.home`) stands inside the unmounting
    // region so the player's true body is never marooned in unmounted void!
    for (const s of this.world.seats) {
      if (s.home && this.regionIdAt(s.home.pos.x, s.home.pos.y) === zoneId) {
        this.world.seatEject(s, 'travel');
      }
    }
    if (this.world.visited.has(zoneId)) {
      this.world.scanNemesisSurvivorsForRegion(zoneId);
    }

    // Identify aggro'd chasers staying live in `world.actors` BEFORE building ZoneMemory
    // so they are never simultaneously kept live AND duplicated into ZoneMemory!
    const seatActors = new Set(this.world.seats.map(s => s.actor));
    const pPos = this.world.player.pos;
    const keptChasers = new Set<Actor>();
    const keptMagicPackIds = new Set<number>();
    const keptEliteGroupIds = new Set<number>();
    for (let i = 0; i < this.world.actors.length; i++) {
      const a = this.world.actors[i];
      if (seatActors.has(a) || (a.owner && seatActors.has(a.owner))) continue;
      if (a.partLink) continue;
      if (a.homeRegionId !== zoneId) continue;
      if (a.team === 'enemy' && a.aggroed && !a.dead && a.elitePropOwnerId === undefined && a.magicPropPackId === undefined) {
        const curOwner = this.regionIdAt(a.pos.x, a.pos.y);
        if (curOwner && curOwner !== zoneId && this.mounted.has(curOwner)) {
          let nearAnyHero = false;
          for (const s of this.world.seats) {
            if (s.merc || s.actor.dead) continue;
            const dx = a.pos.x - s.actor.pos.x, dy = a.pos.y - s.actor.pos.y;
            if (dx * dx + dy * dy < 1600 * 1600) { nearAnyHero = true; break; }
          }
          if (nearAnyHero) {
            a.fromZoneGen = false;
            a.homeRegionId = curOwner;
            keptChasers.add(a);
            if (a.magicPack) keptMagicPackIds.add(a.magicPack.id);
            if (a.eliteGroup) keptEliteGroupIds.add(a.eliteGroup.id);
          }
        }
      }
    }
    if (keptMagicPackIds.size > 0 || keptEliteGroupIds.size > 0) {
      for (let i = 0; i < this.world.actors.length; i++) {
        const a = this.world.actors[i];
        if (a.dead || a.team !== 'enemy' || a.partLink || a.homeRegionId !== zoneId || keptChasers.has(a)) continue;
        const curOwner = this.regionIdAt(a.pos.x, a.pos.y);
        if (!curOwner || curOwner === zoneId || !this.mounted.has(curOwner)) continue;
        if ((a.magicPack && keptMagicPackIds.has(a.magicPack.id))
          || (a.eliteGroup && keptEliteGroupIds.has(a.eliteGroup.id))) {
          a.fromZoneGen = false;
          a.homeRegionId = curOwner;
          keptChasers.add(a);
        }
      }
    }
    // Keep composite `partLink` sub-actors grouped atomically with their `root`:
    for (const root of [...keptChasers]) {
      if (!root.partActors) continue;
      for (const p of root.partActors) {
        if (p.dead) continue;
        p.fromZoneGen = false;
        p.homeRegionId = root.homeRegionId;
        keptChasers.add(p);
      }
    }
    const keptChaserIds = new Set<number>();
    for (const c of keptChasers) keptChaserIds.add(c.id);

    // Clear active muster lures before snapshotting ZoneMemory (`persistedCurioMemoState`
    // in `buildLocalZoneMemory` handles timed `sinking_coffer` & `cornered_caravan` states!).
    for (const fc of rt.fieldCurios) {
      this.world.clearSeamlessCurioLure(fc.id);
    }
    if (rt.theaterRuns.length > 0) {
      this.world.retireSeamlessRegionTheaterRuns(rt);
    }

    // 1. Persist local ZoneMemory before removing entities!
    this.world.settleSeamlessHarvestForRegion(zoneId);
    if (!skipMemory) {
      const memo = this.buildLocalZoneMemory(rt);
      if (memo) {
        this.world.setZoneMemoryForSeamless(zoneId, memo);
      }
    }
    if (this.world.visited.has(zoneId)) {
      this.world.runSeamlessRegionLeaveHooks(zoneId, rt.ritualSite);
    }

    // 2. Remove region doodads, structures, fixtures, stationary constructs, curio critters/props, and un-aggro'd actors in O(N).
    const unmountedCritterIds = new Set<number>();
    compactInPlace(this.world.treasureCritters, tc => {
      if (tc.regionId === zoneId) {
        unmountedCritterIds.add(tc.actorId);
        return false;
      }
      return true;
    });
    compactInPlace(this.world.springWells, sw => sw.regionId !== zoneId);
    compactInPlace(this.world.fieldCurios, fc => fc.regionId !== zoneId);
    compactInPlace(this.world.doodads, d => {
      if (d.regionId !== zoneId) return true;
      d.gone = true;
      return false;
    });
    compactInPlace(this.world.structures, s => s.regionId !== zoneId);
    compactInPlace(this.world.actors, a => {
      if (seatActors.has(a)) return true;
      if (a.owner && seatActors.has(a.owner)) {
        if (a.construct && !a.construct.follows
          && !(a.summonInst && instanceArmature(a.summonInst))
          && (a.homeRegionId === zoneId || this.regionIdAt(a.pos.x, a.pos.y) === zoneId)) {
          this.world.stripActorAuras(a);
          a.dead = true;
          return false;
        }
        return true;
      }
      if (a.partLink) {
        const root = a.partLink.root;
        if (keptChasers.has(root) || (!root.dead && root.homeRegionId && root.homeRegionId !== zoneId)) {
          a.homeRegionId = root.homeRegionId;
          return true;
        }
        if (root.dead || root.homeRegionId === zoneId) {
          this.world.stripActorAuras(a);
          a.dead = true;
          return false;
        }
      }
      if (a.sourceSkillId?.startsWith('curio_caravan_ally:') && a.homeRegionId === zoneId) {
        this.world.stripActorAuras(a);
        a.dead = true;
        return false;
      }
      if (unmountedCritterIds.has(a.id)) {
        this.world.stripActorAuras(a);
        a.dead = true;
        return false;
      }
      if (a.elitePropOwnerId !== undefined) {
        if (keptChaserIds.has(a.elitePropOwnerId)) {
          a.homeRegionId = this.regionIdAt(a.pos.x, a.pos.y) ?? this.world.zone.id;
          return true;
        }
        if (a.homeRegionId === zoneId) {
          this.world.stripActorAuras(a);
          a.dead = true;
          return false;
        }
      }
      if (a.magicPropPackId !== undefined) {
        if (keptMagicPackIds.has(a.magicPropPackId)) {
          a.homeRegionId = this.regionIdAt(a.pos.x, a.pos.y) ?? this.world.zone.id;
          return true;
        }
        if (a.homeRegionId === zoneId) {
          this.world.stripActorAuras(a);
          a.dead = true;
          return false;
        }
      }
      if (a.homeRegionId !== zoneId) return true;
      if (keptChasers.has(a)) return true;
      this.world.stripActorAuras(a);
      a.dead = true;
      return false;
    });
    this.world.noteSeamlessActorsCompacted();
    for (const aid of rt.speakerIds) this.world.deleteSpeakerRowForSeamless(aid);

    // Strip aura modifiers from any altar owned by `zoneId` before compacting `world.altars`!
    this.world.clearSeamlessRegionAltarEffects(al => this.itemRegion.get(al) === zoneId);
    this.world.dropSeamlessDeferredTraps(zoneId);

    const dropOwned = <T extends object>(arr: T[]): void => {
      compactInPlace(arr, item => this.itemRegion.get(item) !== zoneId);
    };
    dropOwned(this.world.chests);
    dropOwned(this.world.shrines);
    dropOwned(this.world.altars);
    dropOwned(this.world.fonts);
    dropOwned(this.world.playerCorpses);
    dropOwned(this.world.exits);
    dropOwned(this.world.encounters);
    dropOwned(this.world.drops);
    dropOwned(this.world.tracks);
    dropOwned(this.world.trapworks);
    this.world.dropSeamlessPrivateFixtures(obj => this.itemRegion.get(obj) === zoneId);
    this.world.unmountSeamlessRegionCombatFields(zoneId);
    this.currentPlane.liteRegistrations.delete(zoneId);
    this.world.unmountSeamlessRegionLite(zoneId);

    // Rescue any downed mercenary or player companion still lying in `zoneId` BEFORE its
    // walk cells unmount so they follow beside the party instead of stranding in void!
    const downedAllies: Actor[] = [];
    for (let i = 0; i < this.world.actors.length; i++) {
      const a = this.world.actors[i];
      if (!a.downed || a.dead) continue;
      if (!seatActors.has(a) && !(a.owner && seatActors.has(a.owner))) continue;
      if (this.regionIdAt(a.pos.x, a.pos.y) === zoneId) {
        downedAllies.push(a);
      }
    }

    let minX = rt.seat.originPx.x - 900;
    let minY = rt.seat.originPx.y - 900;
    let maxX = rt.seat.originPx.x + rt.seat.w + 900;
    let maxY = rt.seat.originPx.y + rt.seat.h + 900;
    for (const sm of this.atlas.seamsFor(zoneId)) {
      for (const wp of sm.waypoints) {
        if (wp.x - 360 < minX) minX = wp.x - 360;
        if (wp.y - 360 < minY) minY = wp.y - 360;
        if (wp.x + 360 > maxX) maxX = wp.x + 360;
        if (wp.y + 360 > maxY) maxY = wp.y + 360;
      }
    }

    this.mounted.delete(zoneId);
    const mountedAfterUnmount = new Set(this.mounted.keys());
    const restitchedNeighbors = new Set<string>();
    const restitchedPartnerSides = new Set<string>();
    this.walk.beginDirtyBatch();
    try {
      this.walk.unmountRegion(zoneId, minX, minY, maxX - minX, maxY - minY);
      if (this.activeZ !== 0) {
        for (const seam of this.atlas.seamsFor(zoneId)) {
          this.currentPlane.carvedSeamKeys.delete(seam.key);
        }
      } else {
        const partnerRestitchJobs: { otherId: string; otherSide: Dir; otherRt: MountedRegionRuntime }[] = [];
        const stripTargets = new Map<string, Set<Dir> | null>();
        for (const seam of this.atlas.seamsFor(zoneId)) {
          if (seam.corridorBlocked) continue;
          const isA = seam.aId === zoneId;
          const otherId = isA ? seam.bId : seam.aId;
          const otherSide = isA ? seam.sideOnB : seam.sideOnA;
          const otherRt = this.mounted.get(otherId);
          if (!otherRt) continue;
          const os = otherRt.seat;
          const mouth = isA ? seam.mouthB : seam.mouthA;
          // Heal any interior cells of `otherRt` around `mouth` that `zoneId`'s seam carve had claimed:
          const rx0 = Math.max(os.originPx.x + 60, mouth.x - 240);
          const rx1 = Math.min(os.originPx.x + os.w - 60, mouth.x + 240);
          const ry0 = Math.max(os.originPx.y + 60, mouth.y - 240);
          const ry1 = Math.min(os.originPx.y + os.h - 60, mouth.y + 240);
          if (rx1 >= rx0 && ry1 >= ry0) {
            this.walk.healUnclaimedVergeRect(rx0, ry0, rx1, ry1, otherId);
          }
          const sideKey = `${otherId}:${otherSide}`;
          if (!restitchedPartnerSides.has(sideKey)) {
            restitchedPartnerSides.add(sideKey);
            restitchedNeighbors.add(otherId);
            partnerRestitchJobs.push({ otherId, otherSide, otherRt });
            let sideSet = stripTargets.get(otherId);
            if (!sideSet) { sideSet = new Set<Dir>(); stripTargets.set(otherId, sideSet); }
            sideSet.add(otherSide);
          }
        }
        this.stripBorderDoodadsBatch(stripTargets);
        for (let pi = 0; pi < partnerRestitchJobs.length; pi++) {
          const { otherId, otherSide, otherRt } = partnerRestitchJobs[pi];
          const partnerBorder = this.atlas.composeRegionBorders(
            otherRt.def, otherRt.seat, this.walk, mountedAfterUnmount, undefined, otherSide, true, this.world.zoneMap, this.portalPointsFor(otherId));
          for (const bd of partnerBorder) this.borderDoodads.add(bd);
          this.world.doodads.push(...partnerBorder);
          this.recarveOpenedSecrets(otherRt);
        }
      }
      for (const [otherId, otherRt] of this.mounted) {
        if (restitchedNeighbors.has(otherId)) continue;
        const os = otherRt.seat;
        if (rt.seat.originPx.x <= os.originPx.x + os.w + 120 && rt.seat.originPx.x + rt.seat.w >= os.originPx.x - 120
          && rt.seat.originPx.y <= os.originPx.y + os.h + 120 && rt.seat.originPx.y + rt.seat.h >= os.originPx.y - 120) {
          restitchedNeighbors.add(otherId);
        }
      }
    } finally {
      this.walk.endDirtyBatch();
    }
    this.mountedTopologyRev++;
    this.rebuildMountedSeatList();
    for (let i = 0; i < downedAllies.length; i++) {
      const a = downedAllies[i];
      const ang = (i / Math.max(1, downedAllies.length)) * Math.PI * 2;
      a.pos = this.walk.snapToWalkable(vec(pPos.x + Math.cos(ang) * 34, pPos.y + Math.sin(ang) * 34));
      resetActorPoseTrail(a);
    }
    this.world.clearSeamlessRegionMaterializations(zoneId);
    this.world.reattachSeamlessWells();
    this.world.rehydrateSeamlessEvaporating();
    this.world.collectContactHazards();
    this.world.markDoodadsChanged();
    if (restitchedNeighbors.size > 0) this.reconcileMountedActors(restitchedNeighbors);
  }

  private translateSliceToWorld(
    zoneId: string,
    theme: ZoneTheme,
    ox: number,
    oy: number,
    slice: StagedRegionSlice,
  ): void {
    const pfx = `${zoneId}:`;
    const shiftedPts = new WeakSet<object>();
    const shiftPt = (p: Vec2): void => {
      if (shiftedPts.has(p)) return;
      shiftedPts.add(p);
      p.x += ox;
      p.y += oy;
    };

    for (const d of slice.doodads) {
      shiftPt(d.pos);
      d.regionId = zoneId;
      d.regionTheme = theme;
      if (d.door) {
        if (!d.door.id.startsWith(pfx)) d.door.id = pfx + d.door.id;
        if (d.door.cells) shiftRect(d.door.cells, ox, oy);
      }
      if (d.hollow && !d.hollow.startsWith(pfx)) d.hollow = pfx + d.hollow;
      if (d.annex && !d.annex.startsWith(pfx)) d.annex = pfx + d.annex;
      if (d.curioNetId && !d.curioNetId.startsWith(pfx)) d.curioNetId = pfx + d.curioNetId;
    }

    for (const st of slice.structures) {
      if (!st.id.startsWith(pfx)) st.id = pfx + st.id;
      st.regionId = zoneId;
      st.regionTheme = theme;
      shiftRect(st.rect, ox, oy);
      for (const r of st.roofs) shiftRect(r, ox, oy);
      for (const f of st.floors) shiftRect(f, ox, oy);
      for (const c of st.courtyards) shiftRect(c, ox, oy);
      for (const dr of st.doors) {
        shiftPt(dr.pos);
        if (!dr.door.id.startsWith(pfx)) {
          dr.door.id = pfx + dr.door.id;
          if (dr.door.cells) shiftRect(dr.door.cells, ox, oy);
        }
      }
      for (const sl of st.slots) {
        shiftPt(sl.pos);
      }
      if (st.spawn) {
        shiftPt(st.spawn);
      }
      if (st.rooms) {
        for (const rm of st.rooms) shiftRoom(rm, ox, oy);
      }
      if (st.storeys) {
        for (const sy of st.storeys) {
          for (const f of sy.floors) shiftRect(f, ox, oy);
          for (const w of sy.walls) shiftRect(w, ox, oy);
          for (const dr of sy.doors) {
            shiftPt(dr.pos);
            if (!dr.door.id.startsWith(pfx)) {
              dr.door.id = pfx + dr.door.id;
              if (dr.door.cells) shiftRect(dr.door.cells, ox, oy);
            }
          }
          if (sy.rooms) {
            for (const rm of sy.rooms) shiftRoom(rm, ox, oy);
          }
        }
      }
    }

    const shiftedPackRuntimes = new Set<object>();
    for (const a of slice.actors) {
      shiftPt(a.pos);
      if (a.posPrev) shiftPt(a.posPrev);
      if (a.worm) {
        for (const seg of a.worm.segments) shiftPt(seg);
      }
      a.homeRegionId = zoneId;
      if (a.magicPack?.runtime && !shiftedPackRuntimes.has(a.magicPack.runtime)) {
        shiftedPackRuntimes.add(a.magicPack.runtime);
        for (const g of a.magicPack.runtime.graves) {
          g.x += ox;
          g.y += oy;
        }
      }
      if (a.doorId && !a.doorId.startsWith(pfx)) a.doorId = pfx + a.doorId;
      if (a.puzzleNode && !a.puzzleNode.id.startsWith(pfx)) a.puzzleNode.id = pfx + a.puzzleNode.id;
      if (a.aiAnchor) { a.aiAnchor.x += ox; a.aiAnchor.y += oy; }
      if (a.aiPost) { a.aiPost.x += ox; a.aiPost.y += oy; }
      if (a.confine) { a.confine.x += ox; a.confine.y += oy; }
      if (a.movementTether) {
        const saved = savedMovementTether(a);
        if (saved) {
          saved.point.x += ox;
          saved.point.y += oy;
          a.movementTether = restoreMovementTether(saved);
        }
      }
      if (a.patrolRoute) {
        for (const pt of a.patrolRoute) { pt.x += ox; pt.y += oy; }
        a.roamsCrossRegion = true;
      }
      if (a.tag === 'hunt_beast' || a.tag === 'migrant' || a.tag === 'brigand' || a.tag === 'warlord') {
        a.roamsCrossRegion = true;
      }
    }

    for (const c of slice.chests) { c.pos.x += ox; c.pos.y += oy; }
    for (const s of slice.shrines) { s.pos.x += ox; s.pos.y += oy; }
    for (const a of slice.altars) { a.pos.x += ox; a.pos.y += oy; }
    for (const f of slice.fonts) { f.pos.x += ox; f.pos.y += oy; }
    for (const dr of slice.drops) { dr.pos.x += ox; dr.pos.y += oy; }
    for (const sw of slice.springWells) { sw.pos.x += ox; sw.pos.y += oy; }
    for (const fc of slice.fieldCurios) {
      fc.pos.x += ox;
      fc.pos.y += oy;
      if (fc.deadfall) {
        fc.deadfall.from.x += ox;
        fc.deadfall.from.y += oy;
        fc.deadfall.to.x += ox;
        fc.deadfall.to.y += oy;
      }
      if (fc.smuggler) {
        fc.smuggler.pegPos.x += ox;
        fc.smuggler.pegPos.y += oy;
      }
      if (fc.guide) {
        for (const wp of fc.guide.waypoints) { wp.x += ox; wp.y += oy; }
        if (fc.guide.targetPos) { fc.guide.targetPos.x += ox; fc.guide.targetPos.y += oy; }
      }
    }
    for (const pc of slice.playerCorpses) { pc.pos.x += ox; pc.pos.y += oy; }
    for (const sp of slice.spires) { sp.pos.x += ox; sp.pos.y += oy; }
    for (const rf of slice.rifts) { rf.pos.x += ox; rf.pos.y += oy; }
    for (const py of slice.pyres) { py.pos.x += ox; py.pos.y += oy; }
    for (const dg of slice.digs) { dg.pos.x += ox; dg.pos.y += oy; }
    for (const oc of slice.occs) { oc.x += ox; oc.y += oy; }
    for (const pz of slice.puzzles) {
      if (!pz.id.startsWith(pfx)) pz.id = pfx + pz.id;
      pz.at.x += ox;
      pz.at.y += oy;
    }
    for (const hn of slice.harvestNodes) {
      if (hn.pos !== hn.doodad.pos) {
        hn.pos.x += ox;
        hn.pos.y += oy;
      }
    }
    for (const cm of slice.caveEntrances) { cm.pos.x += ox; cm.pos.y += oy; }
    for (const ex of slice.portalExits) { ex.pos.x += ox; ex.pos.y += oy; }
    for (const dg of slice.dimGates) { dg.pos.x += ox; dg.pos.y += oy; }
    for (const enc of slice.encounters) { enc.pos.x += ox; enc.pos.y += oy; }

    if (slice.procession) {
      slice.procession.startPos.x += ox;
      slice.procession.startPos.y += oy;
      slice.procession.dest.x += ox;
      slice.procession.dest.y += oy;
    }
    for (const c of slice.theaterSpots.camps) { c.x += ox; c.y += oy; }
    for (const p of slice.theaterSpots.pois) { p.x += ox; p.y += oy; }

    for (const h of slice.zoneHollows) {
      if (!h.id.startsWith(pfx)) h.id = pfx + h.id;
      shiftRect(h.rect, ox, oy);
      for (const sm of h.seams) { sm.x += ox; sm.y += oy; }
    }
    const nextOpenedHollows = new Set<string>();
    for (const hid of slice.openedHollows) {
      nextOpenedHollows.add(hid.startsWith(pfx) ? hid : pfx + hid);
    }
    slice.openedHollows = nextOpenedHollows;

    for (const ax of slice.zoneAnnexSpecs) {
      if (!ax.piece.startsWith(pfx)) ax.piece = pfx + ax.piece;
      ax.face.x += ox;
      ax.face.y += oy;
      shiftRect(ax.rect, ox, oy);
      if (ax.carve) for (const cr of ax.carve) shiftRect(cr, ox, oy);
    }
    const nextAnnexOpen = new Set<string>();
    for (const aid of slice.annexOpen) {
      nextAnnexOpen.add(aid.startsWith(pfx) ? aid : pfx + aid);
    }
    slice.annexOpen = nextAnnexOpen;
    for (const pc of slice.arenaPieces) {
      if (!pc.id.startsWith(pfx)) pc.id = pfx + pc.id;
      pc.x += ox;
      pc.y += oy;
    }

    if (slice.fog) slice.fog.translateOrigin(ox, oy);
    if (slice.creep) slice.creep.translateOrigin(ox, oy);

    // Clone TrackSpec & TrapworkSpec before shifting so shared ZoneTheme rows stay immutable!
    const pfxId = (id: string): string => id.startsWith(pfx) ? id : pfx + id;
    slice.tracks = slice.tracks.map(tr => {
      const clonedSpec: TrackSpec = {
        ...tr.spec,
        path: tr.spec.path.map(p => vec(p.x + ox, p.y + oy)),
        ...(tr.spec.tag ? { tag: pfxId(tr.spec.tag) } : {}),
      };
      const rebuilt = placeTrack(clonedSpec);
      rebuilt.armed = tr.armed;
      if (tr.tier !== undefined) rebuilt.tier = tr.tier;
      return rebuilt;
    });

    const cloneTrigger = (t: TrapTrigger): TrapTrigger => ({
      ...t,
      ...(t.at ? { at: vec(t.at.x + ox, t.at.y + oy) } : {}),
      ...(t.a ? { a: vec(t.a.x + ox, t.a.y + oy) } : {}),
      ...(t.b ? { b: vec(t.b.x + ox, t.b.y + oy) } : {}),
      ...(t.door ? { door: pfxId(t.door) } : {}),
    });
    const cloneEffect = (e: TrapEffectRow): TrapEffectRow => {
      if (e.kind === 'lanes' && Array.isArray(e.tags)) {
        return { ...e, tags: (e.tags as string[]).map(pfxId) };
      }
      if (e.kind === 'boulder' && e.from && e.to) {
        const f = e.from as Vec2, to = e.to as Vec2;
        return { ...e, from: vec(f.x + ox, f.y + oy), to: vec(to.x + ox, to.y + oy) };
      }
      if (e.kind === 'volley' && Array.isArray(e.rays)) {
        return {
          ...e,
          rays: (e.rays as { a: Vec2; b: Vec2 }[]).map(r => ({
            a: vec(r.a.x + ox, r.a.y + oy),
            b: vec(r.b.x + ox, r.b.y + oy),
          })),
        };
      }
      if (e.kind === 'collapse' && Array.isArray(e.cells)) {
        return {
          ...e,
          cells: (e.cells as { x: number; y: number; r?: number }[]).map(c => ({
            ...c,
            x: c.x + ox,
            y: c.y + oy,
          })),
        };
      }
      if (e.kind === 'door' && Array.isArray(e.ids)) {
        return { ...e, ids: (e.ids as string[]).map(pfxId) };
      }
      if (e.kind === 'annex' && Array.isArray(e.pieces)) {
        return { ...e, pieces: (e.pieces as string[]).map(pfxId) };
      }
      return { ...e };
    };
    slice.trapworks = slice.trapworks.map(tw => {
      const id = pfxId(tw.id);
      const spec: TrapworkSpec = {
        ...tw.spec,
        ...(tw.spec.id ? { id: pfxId(tw.spec.id) } : {}),
        trigger: cloneTrigger(tw.spec.trigger),
        effects: tw.spec.effects.map(cloneEffect),
      };
      return {
        ...tw,
        id,
        spec,
      };
    });

    if (slice.geysers) {
      for (const v of slice.geysers.vents) {
        v.spill = v.spill ?? spillBearing(v.pos);
        v.pos.x += ox;
        v.pos.y += oy;
      }
    }

    if (slice.breachPos) shiftPt(slice.breachPos);
    if (slice.descentSite) shiftPt(slice.descentSite.platform);

    if (slice.bossRun) {
      slice.bossRun.anchor.x += ox;
      slice.bossRun.anchor.y += oy;
      slice.bossRun.rect.x0 += ox;
      slice.bossRun.rect.x1 += ox;
      slice.bossRun.rect.y0 += oy;
      slice.bossRun.rect.y1 += oy;
    }
    if (slice.crusadeWorksAt) {
      slice.crusadeWorksAt.x += ox;
      slice.crusadeWorksAt.y += oy;
    }
    for (const p of slice.litePois) {
      p.x += ox;
      p.y += oy;
    }
  }

  private activateRegion(zoneId: string, fromZoneId: string | undefined, silentBanner: boolean): void {
    // Save outgoing active region's runtime pointers + ZoneMemory snapshot before switching.
    if (this.world.zone && this.world.zone.id !== zoneId) {
      const prevId = this.world.zone.id;
      this.syncActiveRuntimeFromWorld();
      const prevRt = this.mounted.get(prevId);
      if (prevRt) {
        const z = prevRt.def;
        const memoEligible = !z.boundless
          && !(z.objective.kind === 'safe' && !ZONE_MEMORY_CFG.rememberSafeZones)
          && (this.world.visited.has(prevId) || prevRt.playerVisited || prevRt.dirty);
        if (memoEligible) {
          const digest = this.computeRegionMemoDigest(prevRt);
          const existing = this.world.getZoneMemoryForSeamless(prevId);
          if (!existing
            || prevRt.lastMemoDigest !== digest
            || this.world.time - existing.savedAt >= ZONE_MEMORY_CFG.ttl * 0.5) {
            const memo = this.makeMemoObject(prevRt);
            prevRt.lastMemoDigest = digest;
            this.world.setZoneMemoryForSeamless(prevId, memo);
          }
        }
      }
    }
    if (zoneId === START_ZONE) {
      this.reconcileTownIfNeeded();
    }
    const rt = this.mounted.get(zoneId);
    if (!rt) return;
    rt.playerVisited = true;
    if (this.activeZ !== 0) {
      this.syncWorldCaveLadderForRegion(zoneId);
    }

    const firstVisit = !this.world.visited.has(zoneId);
    const altarIdx = rt.offering?.altarObj ? this.world.altars.indexOf(rt.offering.altarObj) : -1;
    const resolvedOffering = rt.offering && altarIdx >= 0
      ? { altarIdx, offered: rt.offering.offered, need: rt.offering.need }
      : null;

    this.world.applySeamlessActiveRegion(rt, resolvedOffering, fromZoneId, firstVisit);

    // Ensure newly visited region's 1-hop frontiers (just charted by applySeamlessActiveRegion)
    // seat right away without repeating a duplicate graph/forechart pass.
    if (firstVisit) {
      this.syncAtlasSeats();
    }
    if (this.currentPlane.hasMountedLockedGateOrPocket) {
      this.refreshPartyReachableRegions();
    }

    // Classic Diablo 2 area-entry title (throttled per region so border straddling never spams).
    const lastBanner = this.bannerCooldown.get(zoneId) ?? -999;
    if (!silentBanner && this.world.time - lastBanner >= 8) {
      this.bannerCooldown.set(zoneId, this.world.time);
      const p = this.world.player;
      this.world.text(vec(p.pos.x, p.pos.y - 46), rt.def.name, rt.def.theme.accent, 24, 'zoneTitle');
    }
  }

  private syncActiveRuntimeFromWorld(): void {
    const cur = this.mounted.get(this.world.zone?.id);
    if (!cur) return;
    const state = this.world.readSeamlessActiveRegionState();
    cur.objectiveDone = state.objectiveDone;
    cur.objectiveLost = state.objectiveLost;
    cur.cull = state.cull;
    if (state.offering) {
      cur.offering = {
        offered: state.offering.offered,
        need: state.offering.need,
        altarObj: this.world.altars[state.offering.altarIdx] ?? cur.offering?.altarObj ?? null,
      };
    } else {
      cur.offering = null;
    }
    cur.procession = state.procession;
    cur.wave = state.wave;
    cur.waveActive = state.waveActive;
    cur.waveTimer = state.waveTimer;
    cur.escapeTimer = state.escapeTimer;
    cur.spireReinforceAt = state.spireReinforceAt;
    cur.packageAskEngaged = state.packageAskEngaged;
    cur.charBorn = state.charBorn;
    cur.openedHollows = state.openedHollows;
    cur.annexOpen = state.annexOpen;
    cur.fog = state.fog;
    cur.creep = state.creep;
    cur.geysers = state.geysers;
    cur.breachPos = state.breachPos;
    cur.descentSite = state.descentSite;
    cur.bossRun = state.bossRun;
    cur.crusadeWorksAt = state.crusadeWorksAt;
    cur.theaterDwellSec = state.theaterDwellSec;
    cur.theaterBeatIdx = state.theaterBeatIdx;
    cur.theaterPour = state.theaterPour;
    cur.theaterRuns = state.theaterRuns;
    cur.holdfastSite = state.holdfastSite;
    cur.fractureRun = state.fractureRun;
    cur.ritualSite = state.ritualSite;
    cur.amalgamSite = state.amalgamSite;
    cur.droveScene = state.droveScene;
    cur.strayScene = state.strayScene;
    cur.wispScene = state.wispScene;
    cur.huntFootprint = state.huntFootprint;
    cur.huntBeast = state.huntBeast;
    cur.mercOutpost = state.mercOutpost;
    cur.snowCover = state.snowCover;
  }

  private refreshWorldDerivedLists(): void {
    this.world.syncSeamlessActiveOfferingIdx();
    this.world.reattachSeamlessWells();
  }

  private buildLocalZoneMemory(rt: MountedRegionRuntime): ReturnType<SeamlessCoordinator['makeMemoObject']> | null {
    const z = rt.def;
    if (z.boundless || (z.objective.kind === 'safe' && !ZONE_MEMORY_CFG.rememberSafeZones)
      || (!this.world.visited.has(z.id) && z.caveDepth == null && !rt.dirty)) {
      return null;
    }
    return this.makeMemoObject(rt);
  }

  private makeMemoObject(rt: MountedRegionRuntime) {
    const z = rt.def;
    const ox = rt.seat.originPx.x, oy = rt.seat.originPx.y;
    const pfx = `${z.id}:`;

    const enemies = [];
    for (const a of this.world.actors) {
      if (a.dead || a.team !== 'enemy' || !a.fromZoneGen || !a.defId || a.doorId) continue;
      if (a.homeRegionId !== z.id) continue;
      const savedTether = savedMovementTether(a);
      if (savedTether) {
        savedTether.point.x = clamp(savedTether.point.x - ox, 8, rt.seat.w - 8);
        savedTether.point.y = clamp(savedTether.point.y - oy, 8, rt.seat.h - 8);
      }
      let savedMagicPack: Actor['magicPack'];
      if (a.magicPack) {
        const packDef = MAGIC_PACKS[a.magicPack.mechanic];
        const cleanRt = packDef
          ? restoreMagicPackRuntime(a.magicPack.runtime, packDef, a.magicPack.size)
          : undefined;
        if (cleanRt) {
          for (const g of cleanRt.graves) {
            g.x = clamp(g.x - ox, 8, rt.seat.w - 8);
            g.y = clamp(g.y - oy, 8, rt.seat.h - 8);
          }
        }
        savedMagicPack = {
          id: a.magicPack.id,
          mechanic: a.magicPack.mechanic,
          size: a.magicPack.size,
          fallen: a.magicPack.fallen,
          ...(a.magicPack.leader === 1 ? { leader: 1 as const } : {}),
          ...(a.magicPack.slot !== undefined ? { slot: a.magicPack.slot } : {}),
          ...(cleanRt ? { runtime: cleanRt } : {}),
        };
      }
      const streamDraws = this.world.getEliteStreamDrawsForSeamless(a);
      enemies.push({
        defId: a.defId,
        level: a.level,
        x: clamp(a.pos.x - ox, 8, rt.seat.w - 8),
        y: clamp(a.pos.y - oy, 8, rt.seat.h - 8),
        life: a.life,
        faction: a.faction,
        rarity: a.rarity,
        tag: a.tag,
        ...(savedMagicPack ? { magicPack: savedMagicPack } : {}),
        ...(a.eliteAffixes !== undefined
          ? { eliteAffixes: [...a.eliteAffixes] }
          : (a.rarity && a.rarity !== 'normal' && !a.magicPack ? { eliteAffixes: [] } : {})),
        ...(a.eliteGroup ? { eliteGroup: { ...a.eliteGroup } } : {}),
        ...(streamDraws !== undefined ? { eliteStreamDraws: streamDraws } : {}),
        movementTether: savedTether,
        ...(a.encounterGroup ? { encounterGroup: { ...a.encounterGroup } } : {}),
        name: a.name,
        ...(a.tier ? { tier: a.tier } : {}),
        ...(a.aiAwakened ? { aiAwakened: 1 as const } : {}),
        ...(a.anatomyState?.severedMask ? { severedMask: a.anatomyState.severedMask } : {}),
        ...(a.anatomyState?.lobeHp ? { lobeHp: { ...a.anatomyState.lobeHp } } : {}),
      });
    }

    let doorState: Record<string, 'open' | 'open_out' | 'broken'> | undefined;
    for (const d of this.world.doodads) {
      if (d.regionId !== z.id || !d.door || (!d.door.open && !d.door.broken)) continue;
      const rawId = d.door.id.startsWith(pfx) ? d.door.id.slice(pfx.length) : d.door.id;
      (doorState ??= {})[rawId] = d.door.broken ? 'broken' : d.door.swing === -1 ? 'open_out' : 'open';
    }

    // Filter chests, shrines, altars, and drops belonging to this region and shift -(ox, oy).
    const localContents = this.captureLocalRegionContents(z.id, ox, oy);

    let procession: {
      lost?: boolean; started?: boolean;
      x?: number; y?: number; life?: number;
      sx?: number; sy?: number; destIdx?: number;
    } | undefined;
    if (z.objective.kind === 'procession' && !rt.objectiveDone) {
      const pr = rt.procession;
      const cart = pr?.cartId != null ? this.world.actorById(pr.cartId) : null;
      if (rt.objectiveLost || (pr && (!cart || cart.dead))) {
        procession = { lost: true, ...(pr?.destIdx != null ? { destIdx: pr.destIdx } : {}) };
      } else if (pr && cart) {
        procession = {
          started: pr.started,
          x: clamp(cart.pos.x - ox, 8, rt.seat.w - 8),
          y: clamp(cart.pos.y - oy, 8, rt.seat.h - 8),
          life: cart.life,
          sx: clamp(pr.startPos.x - ox, 8, rt.seat.w - 8),
          sy: clamp(pr.startPos.y - oy, 8, rt.seat.h - 8),
          ...(pr.destIdx != null ? { destIdx: pr.destIdx } : {}),
        };
      }
    }

    const hollows = [...rt.openedHollows].map(h => h.startsWith(pfx) ? h.slice(pfx.length) : h);
    const annexOpen = [...rt.annexOpen].map(a => a.startsWith(pfx) ? a.slice(pfx.length) : a);
    const puzzlesDone = rt.puzzles
      .filter(r => r.done)
      .map(r => r.id.startsWith(pfx) ? r.id.slice(pfx.length) : r.id);

    return {
      seed: rt.seed,
      enemies,
      savedAt: this.world.time,
      doorState,
      contents: localContents,
      ...(hollows.length ? { hollows } : {}),
      ...(annexOpen.length ? { annexOpen } : {}),
      ...(z.objective.kind === 'waves' ? { wave: rt.wave, waveActive: rt.waveActive } : {}),
      ...(z.objective.kind === 'beacon' && rt.spires.length ? { spireCharges: rt.spires.map(s => s.charge) } : {}),
      ...(z.objective.kind === 'rifts' && rt.rifts.length ? { riftCharges: rt.rifts.map(s => s.charge) } : {}),
      ...(z.objective.kind === 'pyres' && rt.pyres.length ? { pyreCharges: rt.pyres.map(s => s.charge) } : {}),
      ...(z.objective.kind === 'unearth' && rt.digs.length ? { digCharges: rt.digs.map(s => s.charge) } : {}),
      ...(rt.occs.length ? { occSprung: rt.occs.map(s => s.state === 'sprung' ? 1 : 0) } : {}),
      ...(rt.harvestNodes.length ? { harvestSpent: rt.harvestNodes.map(n => n.spent ? 1 : 0) } : {}),
      ...(rt.springWells.length ? { springWellCharges: rt.springWells.map(w => w.charges) } : {}),
      ...(rt.fieldCurios.length ? { fieldCurioStates: rt.fieldCurios.map(persistedCurioMemoState) } : {}),
      ...(procession ? { procession } : {}),
      ...(z.objective.kind === 'offering' && rt.offering ? { altarOffered: rt.offering.offered } : {}),
      ...(z.objective.kind === 'clear' && rt.cull ? { cullKills: rt.cull.kills, cullNeed: rt.cull.need } : {}),
      ...(puzzlesDone.length ? { puzzlesDone } : {}),
      ...(rt.charBorn !== undefined ? { charBorn: rt.charBorn } : {}),
    };
  }

  private captureLocalRegionContents(zoneId: string, ox: number, oy: number): ZoneContents {
    const chests = this.world.chests.filter(c => this.itemRegion.get(c) === zoneId);
    const shrines = this.world.shrines.filter(s => this.itemRegion.get(s) === zoneId);
    const altars = this.world.altars.filter(a => this.itemRegion.get(a) === zoneId);
    const drops = this.world.drops.filter((d: GemDrop) => this.itemRegion.get(d) === zoneId);
    const view = { chests, shrines, altars, drops } as unknown as World;
    const captured = captureZoneContents(view);
    for (const c of captured.chests) { c.pos.x -= ox; c.pos.y -= oy; }
    for (const s of captured.shrines) { s.pos.x -= ox; s.pos.y -= oy; }
    for (const a of captured.altars) { a.pos.x -= ox; a.pos.y -= oy; }
    for (const d of captured.drops) { d.pos.x -= ox; d.pos.y -= oy; }
    return captured;
  }

  private updateCrossBorderSkirmishes(_dt: number): void {
    const heroPos = this.world.player.pos;
    const seenSeams = this.seenMountedSeamsScratch;
    seenSeams.clear();
    const list = this.mountedSeatList;
    for (let li = 0; li < list.length; li++) {
      const seams = this.atlas.seamsFor(list[li].zoneId);
      for (let si = 0; si < seams.length; si++) {
        const seam = seams[si];
        if (seenSeams.has(seam.key)) continue;
        seenSeams.add(seam.key);
        if (seam.locked || seam.style === 'sanctuary_gate') continue;
        const rtA = this.mounted.get(seam.aId);
        const rtB = this.mounted.get(seam.bId);
        if (!rtA || !rtB) continue;
        if (rtA.def.objective.kind === 'safe' || rtB.def.objective.kind === 'safe') continue;

        // Only stage active border skirmishes within audible/tactical reach of the player.
        const mid = vec((seam.mouthA.x + seam.mouthB.x) / 2, (seam.mouthA.y + seam.mouthB.y) / 2);
        const dHero = dist(heroPos, mid);
        if (dHero < 260 || dHero > 2200) continue;

        const nextOk = this.skirmishCooldown.get(seam.key) ?? 0;
        if (this.world.time < nextOk) continue;

        const hostA = this.world.zoneMap[seam.aId] ? seam.aId : (this.surfaceHostZoneIdForLayered(seam.aId) ?? seam.aId);
        const hostB = this.world.zoneMap[seam.bId] ? seam.bId : (this.surfaceHostZoneIdForLayered(seam.bId) ?? seam.bId);
        const ownA = this.world.sim.faction.owner(hostA);
      const ownB = this.world.sim.faction.owner(hostB);
      let raiderFaction: string | null = null;
      let fromRt: MountedRegionRuntime = rtA;
      let toRt: MountedRegionRuntime = rtB;
      let entryMouth: Vec2 = seam.mouthA;
      let targetMouth: Vec2 = seam.mouthB;

      if (ownA.faction && ownB.faction && factionStance(ownA.faction, ownB.faction) === 'hostile') {
        if (ownA.power >= ownB.power) {
          raiderFaction = ownA.faction;
        } else {
          raiderFaction = ownB.faction;
          fromRt = rtB; toRt = rtA;
          entryMouth = seam.mouthB; targetMouth = seam.mouthA;
        }
      } else {
        const rivalsA = this.world.sim.faction.contestants(hostA);
        if (rivalsA.length >= 2) raiderFaction = rivalsA[0];
      }

      this.skirmishCooldown.set(seam.key, this.world.time + SEAMLESS_CFG.skirmishCooldownSec + rand(0, 20));
      if (!raiderFaction || !FACTIONS[raiderFaction]?.table?.length) continue;

      const roster = FACTIONS[raiderFaction]!;
      const lvl = Math.max(1, Math.round((fromRt.def.level + toRt.def.level) / 2));
      const count = randInt(3, 5);
      const spawnCenter = vec(
        (entryMouth.x + (fromRt.seat.originPx.x + fromRt.seat.w / 2)) * 0.5,
        (entryMouth.y + (fromRt.seat.originPx.y + fromRt.seat.h / 2)) * 0.5,
      );
      const goalInTarget = toRt.theaterSpots.camps[0]
        ?? vec(
          (targetMouth.x + (toRt.seat.originPx.x + toRt.seat.w / 2)) * 0.5,
          (targetMouth.y + (toRt.seat.originPx.y + toRt.seat.h / 2)) * 0.5,
        );

      const squad: Actor[] = [];
      let leader: Actor | null = null;
      for (let k = 0; k < count; k++) {
        const defId = this.world.pickMonsterFromTableForSeamless(roster.table, lvl);
        if (!defId || !MONSTERS[defId]) continue;
        const m = this.world.spawnSeamlessRaider(defId, lvl, raiderFaction, k === 0);
        const p = this.world.clampPos(
          vec(spawnCenter.x + rand(-55, 55), spawnCenter.y + rand(-55, 55)),
          m.radius,
        );
        m.pos = p;
        m.homeRegionId = fromRt.zoneId;
        m.roamsCrossRegion = true;
        if (k === 0) leader = m;
        this.world.actors.push(m);
        squad.push(m);
      }
      if (leader) {
        if (squad.length > 1 && commanderAffixOf(leader.eliteAffixes)) {
          bindEliteRetinue(leader, squad.slice(1), this.world.nextSquadIdForSeamless());
        }
        leader.patrolRoute = [vec(entryMouth.x, entryMouth.y), vec(goalInTarget.x, goalInTarget.y)];
        leader.patrolIdx = 0;
        for (const m of squad) {
          if (m !== leader) m.patrolFollow = leader.id;
        }
      }
      }
    }
    seenSeams.clear();
  }

  /** Rebuild reclaimable player corpses across all currently mounted regions
   *  (called when a resumed character save grafts its death ring onto a booted
   *  seamless surface, or immediately after a survived mode respawn). */
  refreshMountedPlayerCorpses(): void {
    if (!this.active) return;
    this.world.playerCorpses = [];
    for (const [zoneId, rt] of this.mounted) {
      const ox = rt.seat.originPx.x, oy = rt.seat.originPx.y;
      for (const pc of this.world.buildPlayerCorpsesForDef(rt.def, rt.seat.originPx)) {
        const wp = this.world.clampPos(vec(pc.pos.x + ox, pc.pos.y + oy), 16, undefined, { tier: pc.tier });
        const shifted = { ...pc, pos: wp };
        this.itemRegion.set(shifted, zoneId);
        this.world.playerCorpses.push(shifted);
      }
    }
  }

  // ----------------------------------------- Multi-Plane Z-Level Layering ----

  /** True when `dest` can mount natively onto an independent Seamless Z-level plane
   *  (`z < 0` subterranean caves/crypts/sewers/cellars/pitfalls/underpasses or `z > 0`
   *  upper building storeys) without suspending `plane(0)`. Boundless shafts (`descent`)
   *  and cloud-collapse/flux shelves (`sky_geyser`) keep their specialized runtimes. */
  canMountLayeredZone(dest: ZoneDef | undefined | null, sz?: SidezoneDef): boolean {
    if (!dest) return false;
    if ((dest.dimension ?? 'surface') !== 'surface') return false;
    if (dest.boundless || dest.below || dest.special) return false;
    if (sz?.traversal) return false;
    if (dest.theme.collapse || dest.theme.flux) return false;
    return true;
  }

  /** Switch the active Seamless Z-plane in O(1) while keeping all other Z-planes
   *  (including `z = 0` surface regions and their `TiledWalkField` chunks) warm! */
  switchActivePlane(targetZ: number): void {
    if (!this.active || this.activeZ === targetZ) return;
    const fromPlane = this.currentPlane;
    fromPlane.pendingMounts.clear();
    this.syncUntaggedEntities(true);
    this.syncActiveRuntimeFromWorld();
    this.world.clearSeamlessRegionAltarEffects(() => true);

    const seatActors = new Set<Actor>();
    for (const s of this.world.seats) {
      seatActors.add(s.actor);
      if (s.home) seatActors.add(s.home);
    }
    const isCarried = (a: Actor): boolean => {
      if (seatActors.has(a)) return true;
      if (a.dead) return false;
      if (a.partLink) return isCarried(a.partLink.root);
      if (a.caparisonSteed?.phase === 'leaving') return false;
      if (a.owner && seatActors.has(a.owner)) {
        if (!a.construct) return true;
        if (a.construct.follows || !!(a.summonInst && instanceArmature(a.summonInst))) return true;
      }
      return false;
    };

    const carriedActors: Actor[] = [];
    const residentActors: Actor[] = [];
    this.lastPursuitCandidates.length = 0;
    for (let i = 0; i < this.world.actors.length; i++) {
      const a = this.world.actors[i];
      if (isCarried(a)) {
        carriedActors.push(a);
      } else if (!a.dead) {
        let chasingParty = a.team === 'enemy' && a.aggroed;
        if (a.aiTargetId !== undefined) {
          const tgt = this.world.actorById(a.aiTargetId);
          if (tgt && isCarried(tgt)) {
            chasingParty = true;
            a.aiTargetId = undefined;
            a.aggroed = false;
          }
        }
        if (chasingParty && a.team === 'enemy' && !a.passive) {
          this.lastPursuitCandidates.push(a);
        }
        residentActors.push(a);
      }
    }

    const priv = this.world.extractSeamlessPlaneFixtures();
    fromPlane.liveStash = {
      actors: residentActors,
      speakerRows: priv.speakerRows,
      doodads: this.world.doodads,
      structures: this.world.structures,
      chests: this.world.chests,
      shrines: this.world.shrines,
      altars: this.world.altars,
      fonts: this.world.fonts,
      playerCorpses: this.world.playerCorpses,
      exits: this.world.exits,
      encounters: this.world.encounters,
      drops: this.world.drops,
      orbs: this.world.orbs,
      remnants: this.world.remnants,
      corpses: this.world.corpses,
      tracks: this.world.tracks,
      trapworks: this.world.trapworks,
      springWells: this.world.springWells,
      fieldCurios: this.world.fieldCurios,
      treasureCritters: this.world.treasureCritters,
      caveEntrances: priv.caveEntrances,
      vocationSites: priv.vocationSites,
      dimGates: priv.dimGates,
      derived: priv.derived,
      liteSnapshots: [...fromPlane.liteRegistrations.entries()].map(([zoneId, r]) => ({
        zoneId,
        def: r.def,
        seed: r.seed,
        pois: r.pois,
        geysers: r.geysers,
      })),
      activeRegionId: this.world.zone?.id ?? START_ZONE,
    };

    this.world.prepareSeamlessPlaneSwitch(carriedActors);

    const toPlane = this.getOrCreatePlane(targetZ);
    this.activeZ = targetZ;
    this.currentPlane = toPlane;
    this.resetTagWatermarks();
    this.mountedTopologyRev++;
    this.world.bindSeamlessSurface(toPlane.walk);

    const stash = toPlane.liveStash;
    if (stash) {
      toPlane.liveStash = null;
      this.world.doodads = stash.doodads;
      this.world.structures = stash.structures;
      this.world.chests = stash.chests;
      this.world.shrines = stash.shrines;
      this.world.altars = stash.altars;
      this.world.fonts = stash.fonts;
      this.world.playerCorpses = stash.playerCorpses;
      this.world.exits = stash.exits;
      this.world.encounters = stash.encounters;
      this.world.drops = stash.drops;
      this.world.orbs = stash.orbs;
      this.world.remnants = stash.remnants;
      this.world.corpses = stash.corpses;
      this.world.tracks = stash.tracks;
      this.world.trapworks = stash.trapworks;
      this.world.springWells = stash.springWells;
      this.world.fieldCurios = stash.fieldCurios;
      this.world.treasureCritters = stash.treasureCritters;
      this.world.actors.push(...stash.actors);
      this.world.restoreSeamlessPlaneFixtures({
        speakerRows: stash.speakerRows,
        caveEntrances: stash.caveEntrances,
        vocationSites: stash.vocationSites,
        dimGates: stash.dimGates,
        derived: stash.derived,
      });
      for (const lr of stash.liteSnapshots) {
        this.world.mountSeamlessRegionLite(lr.zoneId, lr.def, lr.seed, lr.pois, lr.geysers);
      }
      this.rebuildMountedSeatList();
      this.world.noteSeamlessActorsCompacted();
    } else {
      this.rebuildMountedSeatList();
      this.world.markDoodadsChanged();
      this.world.noteSeamlessActorsCompacted();
    }
  }

  private resolveLayeredSeatOnPlane(
    plane: SeamlessPlaneState,
    dest: ZoneDef,
    parentZoneId: string,
    anchorWorldPos: Vec2,
    centerOnAnchor: boolean,
  ): { seat: RegionSeatRect; nudged: boolean; localReturn: Vec2 } {
    const cell = SEAMLESS_CFG.snapPx;
    const w = Math.max(cell * 10, Math.round(dest.size.w / cell) * cell);
    const h = Math.max(cell * 10, Math.round(dest.size.h / cell) * cell);
    const localReturn = this.computeLocalExitAnchor(dest, w, h, parentZoneId);
    let seat = plane.atlas.seats.get(dest.id);
    let nudged = false;
    if (!seat) {
      const idealX = Math.round(((centerOnAnchor ? anchorWorldPos.x - w * 0.5 : anchorWorldPos.x - localReturn.x)) / cell) * cell;
      const idealY = Math.round(((centerOnAnchor ? anchorWorldPos.y - h * 0.5 : anchorWorldPos.y - localReturn.y)) / cell) * cell;
      const isFree = (cx0: number, cy0: number): boolean => {
        const cx1 = cx0 + w, cy1 = cy0 + h;
        for (const s of plane.atlas.seats.values()) {
          if (cx0 < s.plot.x1 && cx1 > s.plot.x0 && cy0 < s.plot.y1 && cy1 > s.plot.y0) return false;
        }
        return true;
      };
      let ox = idealX;
      let oy = idealY;
      if (!isFree(ox, oy)) {
        nudged = true;
        let found = false;
        for (let ring = 180; ring <= 14400 && !found; ring += 180) {
          for (let off = -ring; off <= ring; off += 180) {
            for (const [tx, ty] of [
              [idealX + off, idealY - ring],
              [idealX + off, idealY + ring],
              [idealX - ring, idealY + off],
              [idealX + ring, idealY + off],
            ] as const) {
              if (isFree(tx, ty)) {
                ox = tx;
                oy = ty;
                found = true;
                break;
              }
            }
            if (found) break;
          }
        }
      }
      seat = {
        zoneId: dest.id,
        originPx: { x: ox, y: oy },
        w,
        h,
        plot: { x0: ox, y0: oy, x1: ox + w, y1: oy + h },
      };
      plane.atlas.registerSeat(dest.id, seat);
    }
    return { seat, nudged, localReturn };
  }

  /** Progressively pre-build approached cave/stair/`underSpan` slices (or approached
   *  `underSpan` far surface regions while underground) across 2 micro-stages using
   *  `withSeededRandom` so zero draws come off `Math.random()` and zero unentered
   *  caves touch `ZoneMemory` or `ledgerOnEnter`! */
  private stepApproachLayeredPrewarm(): boolean {
    // 1. Advance any in-progress prewarm job by 1 micro-stage:
    for (const job of this.prewarmedLayered.values()) {
      if (job.stage === 0) {
        const localExits = job.dest.exits.map(() => undefined);
        const center = vec(job.seat.w * 0.5, job.seat.h * 0.5);
        const ang = angleTo(job.localReturn, center);
        const entryLocal = vec(
          clamp(job.localReturn.x + Math.cos(ang) * 105, 90, Math.max(90, job.seat.w - 90)),
          clamp(job.localReturn.y + Math.sin(ang) * 105, 90, Math.max(90, job.seat.h - 90)),
        );
        const seed = ((job.dest.seed ?? this.world.manifest.seed) ^ 0x5eedcafe) >>> 0;
        job.slice = withSeededRandom(seed, () =>
          this.world.buildRegionSliceForSeamless(job.dest, job.seat, localExits, entryLocal, [], job.parentId));
        job.stage = 1;
        return true;
      }
      if (job.stage === 1 && job.slice) {
        this.translateSliceToWorld(job.destId, job.dest.theme, job.seat.originPx.x, job.seat.originPx.y, job.slice);
        job.stage = 2;
        return true;
      }
    }

    for (const job of this.prewarmedUnderpassSurface.values()) {
      if (job.stage === 0) {
        const surf = this.surfacePlane();
        const localExits = surf.atlas.localExitPositionsFor(job.def, this.world.zoneMap);
        const seamClearPoints: Vec2[] = [];
        const ox = job.seat.originPx.x, oy = job.seat.originPx.y;
        for (const seam of surf.atlas.seamsFor(job.zoneId)) {
          if (seam.corridorBlocked) continue;
          const isA = seam.aId === job.zoneId;
          const mouth = isA ? seam.mouthA : seam.mouthB;
          seamClearPoints.push(vec(mouth.x - ox, mouth.y - oy));
        }
        const entryLocal = this.resolveEntryLocal(job.def, job.seat, localExits);
        const seed = ((job.def.seed ?? this.world.manifest.seed) ^ 0x5eedcafe) >>> 0;
        job.slice = withSeededRandom(seed, () =>
          this.world.buildRegionSliceForSeamless(job.def, job.seat, localExits, entryLocal, seamClearPoints));
        job.stage = 1;
        return true;
      }
      if (job.stage === 1 && job.slice) {
        this.translateSliceToWorld(job.zoneId, job.def.theme, job.seat.originPx.x, job.seat.originPx.y, job.slice);
        job.stage = 2;
        return true;
      }
    }

    // 2. Discover a newly approached mouth on the active plane (<= 850px):
    const hero = this.world.player.pos;
    const mouths = this.world.getSeamlessCaveEntrances();
    let bestMouth: (typeof mouths)[number] | null = null;
    let bestD2 = 850 * 850;
    for (let i = 0; i < mouths.length; i++) {
      const cm = mouths[i];
      const dx = cm.pos.x - hero.x, dy = cm.pos.y - hero.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > bestD2) continue;
      const sz = sidezoneOf(cm.kind);
      if (!sz || (sz.spanMouth && !cm.underSpan)) continue;
      const parentId = this.ownerOfObject(cm, cm.pos);
      const candId = this.world.sidezoneIdFor(parentId, cm.kind, cm.seed, cm.underSpan);
      const stepZ = UPWARD_SIDEZONE_KINDS.has(cm.kind) ? 1 : -1;
      const targetZ = this.activeZ + stepZ;
      if (this.planes.get(targetZ)?.mounted.has(candId)) continue;
      const existing = this.prewarmedLayered.get(candId);
      if (existing && (sz.levelWith !== 'character' || existing.playerLevel === this.world.player.level)) continue;
      bestD2 = d2;
      bestMouth = cm;
    }
    if (bestMouth) {
      const sz = sidezoneOf(bestMouth.kind)!;
      const parentId = this.ownerOfObject(bestMouth, bestMouth.pos);
      const parentZone = this.world.zoneMap[parentId] ?? this.world.caveMap[parentId] ?? this.world.zone;
      const localPos = this.toLocal(parentId, bestMouth.pos);
      const dest = this.world.mintSidezoneForSeamless(bestMouth, parentZone, localPos, sz);
      if (dest && this.canMountLayeredZone(dest, sz) && !this.world.getZoneMemoryForSeamless(dest.id)) {
        const stepZ = UPWARD_SIDEZONE_KINDS.has(bestMouth.kind) ? 1 : -1;
        const targetZ = this.activeZ + stepZ;
        const targetPlane = this.getOrCreatePlane(targetZ);
        const { seat, nudged, localReturn } = this.resolveLayeredSeatOnPlane(targetPlane, dest, parentZone.id, bestMouth.pos, false);
        if (this.prewarmedLayered.size >= 3) {
          this.prewarmedLayered.delete(this.prewarmedLayered.keys().next().value!);
        }
        this.prewarmedLayered.set(dest.id, {
          destId: dest.id,
          dest,
          parentId: parentZone.id,
          targetZ,
          seat,
          nudged,
          localReturn,
          playerLevel: this.world.player.level,
          stage: 0,
        });
        return true;
      }
    }

    // 3. While exploring any off-surface stratum (`activeZ !== 0`), pre-build approached
    //    upward/downward exits (`<= ringInPx`) — both `z = 0` surface emergence regions
    //    (without unveiling `farDef` early) AND intermediate `z !== 0` caverns!
    if (this.activeZ !== 0) {
      const surf = this.surfacePlane();
      const stepBack = this.activeZ < 0 ? 1 : -1;
      const upZ = this.activeZ + stepBack;
      for (let i = 0; i < this.world.exits.length; i++) {
        const ex = this.world.exits[i];
        const dx = ex.pos.x - hero.x, dy = ex.pos.y - hero.y;
        if (dx * dx + dy * dy > SEAMLESS_CFG.ringInPx * SEAMLESS_CFG.ringInPx) continue;
        const farDef = this.world.zoneMap[ex.to];
        if (farDef && isSeamlessSurfaceZone(farDef)) {
          if (surf.mounted.has(farDef.id) || this.prewarmedUnderpassSurface.has(farDef.id)) continue;
          if (this.world.getZoneMemoryForSeamless(farDef.id)) continue;
          const farSeat = this.ensureSurfaceSeatForDef(farDef);
          if (!farSeat) continue;
          if (this.prewarmedUnderpassSurface.size >= 2) {
            this.prewarmedUnderpassSurface.delete(this.prewarmedUnderpassSurface.keys().next().value!);
          }
          this.prewarmedUnderpassSurface.set(farDef.id, {
            zoneId: farDef.id,
            def: farDef,
            seat: farSeat,
            stage: 0,
          });
          return true;
        }
        const parentCave = this.world.caveMap[ex.to];
        if (parentCave && upZ !== 0 && !this.planes.get(upZ)?.mounted.has(parentCave.id)
          && !this.prewarmedLayered.has(parentCave.id)
          && !this.world.getZoneMemoryForSeamless(parentCave.id)) {
          const pProv = this.layeredProvenance.get(parentCave.id);
          const grandLink = pProv ? pProv.linksByParent.get(pProv.primaryParentId) : undefined;
          if (!pProv || !grandLink) continue;
          const grandPlane = this.getOrCreatePlane(grandLink.parentZ);
          const grandSeat = grandPlane.atlas.seats.get(grandLink.parentZoneId);
          const anchorWorld = grandSeat
            ? vec(grandSeat.originPx.x + grandLink.localPos.x, grandSeat.originPx.y + grandLink.localPos.y)
            : vec(ex.pos.x, ex.pos.y);
          const upPlane = this.getOrCreatePlane(upZ);
          const { seat, nudged, localReturn } = this.resolveLayeredSeatOnPlane(upPlane, parentCave, grandLink.parentZoneId, anchorWorld, false);
          if (this.prewarmedLayered.size >= 3) {
            this.prewarmedLayered.delete(this.prewarmedLayered.keys().next().value!);
          }
          this.prewarmedLayered.set(parentCave.id, {
            destId: parentCave.id,
            dest: parentCave,
            parentId: grandLink.parentZoneId,
            targetZ: upZ,
            seat,
            nudged,
            localReturn,
            playerLevel: this.world.player.level,
            stage: 0,
          });
          return true;
        }
      }
    }
    return false;
  }

  private computeLocalExitAnchor(def: ZoneDef, w: number, h: number, parentZoneId: string): Vec2 {
    siteZoneExits(def);
    const idx = def.exits.findIndex(e => e.to === parentZoneId);
    const e = idx >= 0 ? def.exits[idx] : (def.exits[0] ?? { to: parentZoneId, side: 's' as Dir, at: 0.5 });
    const t = e.at ?? 0.5;
    const inset = PORTAL_EDGE_INSET;
    const edge = e.side === 'n' ? vec(clamp(w * t, inset, w - inset), inset)
      : e.side === 's' ? vec(clamp(w * t, inset, w - inset), h - inset)
      : e.side === 'w' ? vec(inset, clamp(h * t, inset, h - inset))
      : vec(w - inset, clamp(h * t, inset, h - inset));
    return exitInside(edge, { w, h, shape: def.shape ?? 'rect' });
  }

  private ensureSurfaceSeatForDef(def: ZoneDef): RegionSeatRect | undefined {
    const surf = this.surfacePlane();
    let seat = surf.atlas.seats.get(def.id);
    if (seat) return seat;
    if (!isSeamlessSurfaceZone(def)) return undefined;
    surf.atlas.ensureSeats(this.world.zoneMap, (fromDef, ex, idx) =>
      this.world.isSeamlessLinkLocked(fromDef, ex, idx));
    seat = surf.atlas.seats.get(def.id);
    if (seat) return seat;
    const prevPlane = this.currentPlane;
    const prevZ = this.activeZ;
    this.currentPlane = surf;
    this.activeZ = 0;
    try {
      this.seatDisconnectedSurfaceZone(def);
    } finally {
      this.currentPlane = prevPlane;
      this.activeZ = prevZ;
    }
    return surf.atlas.seats.get(def.id);
  }

  private findSurfaceSpanMouthWorld(surfaceZoneId: string, underSpan: string): Vec2 | null {
    const surf = this.surfacePlane();
    const mouths = this.activeZ === 0
      ? this.world.getSeamlessCaveEntrances()
      : (surf.liveStash?.caveEntrances ?? []);
    for (let i = 0; i < mouths.length; i++) {
      const en = mouths[i];
      if (en.underSpan === underSpan && this.itemRegion.get(en) === surfaceZoneId) {
        return vec(en.pos.x, en.pos.y);
      }
    }
    return null;
  }

  private seatAndMountLayeredRegion(
    dest: ZoneDef,
    parentZoneId: string,
    anchorWorldPos: Vec2,
    centerOnAnchor = false,
    willActivateImmediately = false,
  ): { rt: MountedRegionRuntime; returnExitWorld: Vec2; mountedFresh: boolean } {
    const prewarmed = !centerOnAnchor ? this.prewarmedLayered.get(dest.id) : undefined;
    if (prewarmed) this.prewarmedLayered.delete(dest.id);
    const resolved = this.resolveLayeredSeatOnPlane(this.currentPlane, dest, parentZoneId, anchorWorldPos, centerOnAnchor);
    const seat = resolved.seat;
    const nudged = prewarmed ? (prewarmed.nudged || resolved.nudged) : resolved.nudged;
    const localReturn = resolved.localReturn;
    let mountedFresh = false;

    if (!this.mounted.has(dest.id)) {
      mountedFresh = true;
      let slice: StagedRegionSlice;
      if (prewarmed
        && prewarmed.parentId === parentZoneId
        && prewarmed.targetZ === this.activeZ
        && prewarmed.seat.originPx.x === seat.originPx.x
        && prewarmed.seat.originPx.y === seat.originPx.y
        && prewarmed.playerLevel === this.world.player.level
        && !this.world.getZoneMemoryForSeamless(dest.id)
        && prewarmed.slice) {
        slice = prewarmed.slice;
        if (prewarmed.stage < 2) {
          this.translateSliceToWorld(dest.id, dest.theme, seat.originPx.x, seat.originPx.y, slice);
        }
      } else {
        const localExits = dest.exits.map(() => undefined);
        const center = vec(seat.w * 0.5, seat.h * 0.5);
        const ang = angleTo(localReturn, center);
        const entryLocal = vec(
          clamp(localReturn.x + Math.cos(ang) * 105, 90, Math.max(90, seat.w - 90)),
          clamp(localReturn.y + Math.sin(ang) * 105, 90, Math.max(90, seat.h - 90)),
        );
        slice = this.world.buildRegionSliceForSeamless(dest, seat, localExits, entryLocal, [], parentZoneId);
        this.translateSliceToWorld(dest.id, dest.theme, seat.originPx.x, seat.originPx.y, slice);
      }
      this.commitPreparedSlice(dest.id, dest, seat, slice, willActivateImmediately);

      // If this cavern had to nudge around an adjacent cavern on the same Z-plane, carve an
      // organic connecting gallery back to `anchorWorldPos` so `(wx, wy)` stays 1:1 continuous!
      if (nudged && !centerOnAnchor) {
        const retEx = this.world.exits.find(ex => this.itemRegion.get(ex) === dest.id && ex.to === parentZoneId);
        if (retEx) {
          const origEx = vec(retEx.pos.x, retEx.pos.y);
          this.walk.beginDirtyBatch();
          try {
            this.walk.carvePolyline([anchorWorldPos, origEx], 132, 'wall', dest.id, dest.id);
            this.walk.carvePolyline([anchorWorldPos, origEx], 84, 'ground', dest.id, dest.id, true);
            this.walk.fillRegion(anchorWorldPos.x - 108, anchorWorldPos.y - 108, anchorWorldPos.x + 108, anchorWorldPos.y + 108, 'wall', false, dest.id);
            this.walk.fillRegion(anchorWorldPos.x - 72, anchorWorldPos.y - 72, anchorWorldPos.x + 72, anchorWorldPos.y + 72, 'ground', true, dest.id, true);
          } finally {
            this.walk.endDirtyBatch();
          }
          retEx.pos = vec(anchorWorldPos.x, anchorWorldPos.y);
        }
      }

      // Multi-mouth spanning underpasses (`underSpan`, e.g. `rootway_gate` & `lychway_gate`):
      // extend subterranean gallery tunnels out toward each partner surface region's world-space
      // territory (passing freely beneath `plane(0)`'s 60px region border walls and cliffs!).
      this.finalizeSubterraneanMount(dest, seat, parentZoneId);

      // Enforce soft cap of `maxMountedRegions` (6) on active layered Z-planes so connected
      // subterranean cavern networks stream smoothly without unbounded memory growth.
      while (this.mounted.size > SEAMLESS_CFG.maxMountedRegions) {
        let victimId: string | null = null;
        let worstD = -1;
        const adj = this.currentPlane.subterraneanAdj.get(dest.id);
        for (const [id, mRt] of this.mounted) {
          if (id === dest.id || adj?.has(id) || this.isRegionPinnedByTownPortal(id)) continue;
          const d = pointRectDist(anchorWorldPos, mRt.seat);
          if (d > worstD) { worstD = d; victimId = id; }
        }
        if (!victimId) break;
        this.unmountRegion(victimId);
      }
    }

    const rt = this.mounted.get(dest.id)!;
    const retExit = this.world.exits.find(ex => this.itemRegion.get(ex) === dest.id && ex.to === parentZoneId)
      ?? this.world.exits.find(ex => this.itemRegion.get(ex) === dest.id);
    const returnExitWorld = retExit
      ? vec(retExit.pos.x, retExit.pos.y)
      : vec(seat.originPx.x + localReturn.x, seat.originPx.y + localReturn.y);
    return { rt, returnExitWorld, mountedFresh };
  }

  private carveUnderpassGalleries(dest: ZoneDef, seat: RegionSeatRect, entryParentId: string): void {
    const span = dest.underSpan;
    if (!span) return;
    const caveCenter = vec(seat.originPx.x + seat.w * 0.5, seat.originPx.y + seat.h * 0.5);
    for (let i = 0; i < this.world.exits.length; i++) {
      const ex = this.world.exits[i];
      if (this.itemRegion.get(ex) !== dest.id) continue;
      if (ex.to === entryParentId) continue;
      const farDef = this.world.zoneMap[ex.to];
      if (!farDef) continue;
      const farSeat = this.ensureSurfaceSeatForDef(farDef);
      if (!farSeat) continue;
      const exactMouth = this.findSurfaceSpanMouthWorld(farDef.id, span);
      const farTarget = exactMouth ?? vec(farSeat.originPx.x + farSeat.w * 0.5, farSeat.originPx.y + farSeat.h * 0.5);
      const dx = farTarget.x - ex.pos.x;
      const dy = farTarget.y - ex.pos.y;
      const fullDist = Math.hypot(dx, dy);
      if (fullDist < 180) continue;
      // If the exact surface mouth is within 2400px, tunnel all the way to its exact `(wx, wy)`!
      // Otherwise extend an organic subterranean gallery 720..1800px into the far region's direction
      // right across the surface region border wall!
      const reachDist = exactMouth && fullDist <= 2400
        ? fullDist
        : clamp(fullDist * 0.55, 540, 1680);
      const ux = dx / fullDist, uy = dy / fullDist;
      const px = -uy, py = ux;
      const endPt = vec(
        Math.round((ex.pos.x + ux * reachDist) / 30) * 30,
        Math.round((ex.pos.y + uy * reachDist) / 30) * 30,
      );
      // Refuse if gallery endpoint would collide with another already-seated cavern on `z = -1`.
      let hitsOtherCave = false;
      for (const [oid, os] of this.atlas.seats) {
        if (oid === dest.id) continue;
        if (endPt.x >= os.plot.x0 - 180 && endPt.x <= os.plot.x1 + 180
          && endPt.y >= os.plot.y0 - 180 && endPt.y <= os.plot.y1 + 180) {
          hitsOtherCave = true;
          break;
        }
      }
      if (hitsOtherCave) continue;
      const bendSgn = ((dest.seed ?? 1) & 1) === 0 ? 1 : -1;
      const midPt = vec(
        Math.round(((ex.pos.x + endPt.x) * 0.5 + px * 84 * bendSgn) / 30) * 30,
        Math.round(((ex.pos.y + endPt.y) * 0.5 + py * 84 * bendSgn) / 30) * 30,
      );
      const inAng = angleTo(ex.pos, caveCenter);
      const innerAnchor = this.walk.snapToWalkable(vec(
        ex.pos.x + Math.cos(inAng) * 120,
        ex.pos.y + Math.sin(inAng) * 120,
      ));
      this.walk.beginDirtyBatch();
      try {
        this.walk.carvePolyline([ex.pos, midPt, endPt], 138, 'wall', dest.id, dest.id);
        this.walk.fillRegion(endPt.x - 150, endPt.y - 150, endPt.x + 150, endPt.y + 150, 'wall', false, dest.id);
        this.walk.carvePolyline([innerAnchor, ex.pos, midPt, endPt], 90, 'ground', dest.id, dest.id, true);
        this.walk.fillRegion(endPt.x - 105, endPt.y - 105, endPt.x + 105, endPt.y + 105, 'ground', true, dest.id, true);
      } finally {
        this.walk.endDirtyBatch();
      }
      ex.pos = vec(endPt.x, endPt.y);
    }
    this.mountedTopologyRev++;
  }

  /** Descend (or ascend an indoor staircase) onto an independent Seamless Z-level plane
   *  anchored at `mouthWorldPos`, keeping `plane(0)` mounted and warm! */
  enterLayeredZone(
    dest: ZoneDef,
    parentZone: ZoneDef,
    mouth: { pos: Vec2; kind: string },
    _sz?: SidezoneDef,
  ): void {
    const fromZ = this.activeZ;
    const mouthWorld = vec(mouth.pos.x, mouth.pos.y);
    const stepZ = UPWARD_SIDEZONE_KINDS.has(mouth.kind) ? 1 : -1;
    const targetZ = fromZ + stepZ;

    this.switchActivePlane(targetZ);
    const { rt, returnExitWorld } = this.seatAndMountLayeredRegion(dest, parentZone.id, mouthWorld, false, true);
    this.activateRegion(dest.id, parentZone.id, false);

    const center = vec(rt.seat.originPx.x + rt.seat.w * 0.5, rt.seat.originPx.y + rt.seat.h * 0.5);
    const ang = angleTo(returnExitWorld, center);
    const stepIn = this.walk.snapToWalkable(vec(
      returnExitWorld.x + Math.cos(ang) * 48,
      returnExitWorld.y + Math.sin(ang) * 48,
    ));
    this.world.landPartyAtSeamless(stepIn, 0);
    this.world.armSeamlessExitGrace();
    this.armCrossLayerPursuit(fromZ, targetZ, mouthWorld, stepIn, dest.id, 0);
    this.world.syncSeamlessActiveOfferingIdx();
    this.world.refreshSeamlessAwakeActorsNow();
  }

  /** Drop one Z-stratum down via a chasm pitfall at `fallWorldPos`, keeping the parent
   *  Z-plane mounted so climbing the pit exit returns to the exact surface rim! */
  enterPitfallZone(dest: ZoneDef, parentZone: ZoneDef, fallWorldPos: Vec2): Vec2 {
    const targetZ = this.activeZ - 1;
    this.switchActivePlane(targetZ);
    this.lastPursuitCandidates.length = 0;
    const { returnExitWorld } = this.seatAndMountLayeredRegion(dest, parentZone.id, fallWorldPos, true, true);
    this.activateRegion(dest.id, parentZone.id, false);
    const landed = this.walk.snapToWalkable(returnExitWorld);
    this.world.landPartyAtSeamless(landed, 0);
    this.world.armSeamlessExitGrace();
    this.world.syncSeamlessActiveOfferingIdx();
    this.world.refreshSeamlessAwakeActorsNow();
    return returnExitWorld;
  }

  private mountImmediateBorderNeighbors(maxDistPx = 280): boolean {
    const candidates = this.collectApproachedCandidates(false, 0);
    let mountedAny = false;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (c.d > maxDistPx) break;
      if (this.activeZ < 0) {
        this.mountRegion(c.id, this.world.zone.id);
        mountedAny = true;
        continue;
      }
      const def = this.world.zoneMap[c.id];
      if (!def) continue;
      this.world.prepareSeamlessZoneGraph(def);
      this.syncAtlasSeats();
      this.mountRegion(c.id, this.world.zone.id);
      mountedAny = true;
    }
    return mountedAny;
  }

  /** Climb one rung back to `parentPlaneZ` (`0` for surface, or `-1` from `-2`, etc.)
   *  at the exact recorded mouth position without regenerating the parent plane! */
  climbToParentPlane(
    targetZ: number,
    ret: { zoneId: string; pos: Vec2; entryFrom: string | null; kind?: string; tier?: number },
    exitWorldPos?: Vec2,
  ): Vec2 {
    const fromZ = this.activeZ;
    const fromExitPos = exitWorldPos ? vec(exitWorldPos.x, exitWorldPos.y) : vec(this.world.player.pos.x, this.world.player.pos.y);
    this.switchActivePlane(targetZ);
    const parentDef = this.world.zoneMap[ret.zoneId] ?? this.world.caveMap[ret.zoneId];
    let mountedChanged = false;
    if (targetZ === 0 && parentDef && isSeamlessSurfaceZone(parentDef)) {
      const prewarmed = this.prewarmedUnderpassSurface.get(ret.zoneId);
      if (prewarmed) this.prewarmedUnderpassSurface.delete(ret.zoneId);
      if (parentDef.veiled) parentDef.veiled = false;
      if (parentDef.concealed) parentDef.concealed = false;
      if (!this.mounted.has(ret.zoneId)) {
        this.world.prepareSeamlessZoneGraph(parentDef, { fullHorizon: true });
        this.syncAtlasSeats();
        if (!this.atlas.seats.has(ret.zoneId)) {
          this.seatDisconnectedSurfaceZone(parentDef);
          this.syncAtlasSeats();
        }
        const seat = this.atlas.seats.get(ret.zoneId);
        if (seat && prewarmed?.slice
          && prewarmed.seat.originPx.x === seat.originPx.x
          && prewarmed.seat.originPx.y === seat.originPx.y
          && !this.world.getZoneMemoryForSeamless(ret.zoneId)) {
          if (prewarmed.stage < 2) {
            this.translateSliceToWorld(ret.zoneId, parentDef.theme, seat.originPx.x, seat.originPx.y, prewarmed.slice);
          }
          this.commitPreparedSlice(ret.zoneId, parentDef, seat, prewarmed.slice, true);
        } else {
          this.mountRegion(ret.zoneId, ret.entryFrom ?? undefined);
        }
        mountedChanged = true;
      }
    } else if (targetZ !== 0 && parentDef && !this.mounted.has(ret.zoneId)) {
      if (this.ensureIntermediateLayeredRegionMounted(parentDef)) {
        mountedChanged = true;
      }
    }
    if (this.mounted.has(ret.zoneId)) {
      this.activateRegion(ret.zoneId, ret.entryFrom ?? undefined, false);
    }
    if (targetZ === 0) {
      this.world.clearSeamlessCaveLadder();
    }
    const indoors = !!(ret.kind && sidezoneOf(ret.kind)?.indoorsOnly);
    const sunken = (ret.tier ?? 0) >= 1;
    const stepY = indoors || sunken ? 0 : 40;
    const localMouth = vec(ret.pos.x, ret.pos.y + stepY);
    const rawWorld = this.toWorld(ret.zoneId, localMouth);
    const mouthWorld = sunken ? rawWorld : this.walk.snapToWalkable(rawWorld);
    this.world.player.pos = vec(mouthWorld.x, mouthWorld.y);
    if (targetZ <= 0) {
      if (this.mountImmediateBorderNeighbors(280)) mountedChanged = true;
      if (this.demoteDistantRegions(2)) mountedChanged = true;
    }
    this.world.landPartyAtSeamless(mouthWorld, ret.tier ?? 0);
    this.world.armSeamlessExitGrace();
    this.armCrossLayerPursuit(fromZ, targetZ, fromExitPos, mouthWorld, ret.zoneId, ret.tier ?? 0);
    if (mountedChanged) this.refreshWorldDerivedLists();
    else this.world.syncSeamlessActiveOfferingIdx();
    this.world.refreshSeamlessAwakeActorsNow();
    return mouthWorld;
  }

  /** Emerge onto `z = 0` at a far `underSpan` partner region's mouth (unveiling sealed
   *  `rootheld`/`barrowheld` sanctuaries and mounting their surrounding Seamless surface!). */
  surfaceAtFarUnderpassMouth(farZoneId: string, underSpan: string, exitWorldPos?: Vec2): Vec2 {
    const fromZ = this.activeZ;
    const fromExitPos = exitWorldPos ? vec(exitWorldPos.x, exitWorldPos.y) : vec(this.world.player.pos.x, this.world.player.pos.y);
    this.switchActivePlane(0);
    const farDef = this.world.zoneMap[farZoneId];
    if (!farDef) return vec(this.world.player.pos.x, this.world.player.pos.y);
    const prewarmed = this.prewarmedUnderpassSurface.get(farZoneId);
    if (prewarmed) this.prewarmedUnderpassSurface.delete(farZoneId);
    if (farDef.veiled) farDef.veiled = false;
    if (farDef.concealed) farDef.concealed = false;
    this.world.prepareSeamlessZoneGraph(farDef, { fullHorizon: true });
    this.syncAtlasSeats();
    if (!this.atlas.seats.has(farZoneId)) {
      this.seatDisconnectedSurfaceZone(farDef);
      this.syncAtlasSeats();
    }
    let mountedChanged = false;
    if (!this.mounted.has(farZoneId)) {
      const seat = this.atlas.seats.get(farZoneId);
      if (seat && prewarmed?.slice
        && prewarmed.seat.originPx.x === seat.originPx.x
        && prewarmed.seat.originPx.y === seat.originPx.y
        && !this.world.getZoneMemoryForSeamless(farZoneId)) {
        if (prewarmed.stage < 2) {
          this.translateSliceToWorld(farZoneId, farDef.theme, seat.originPx.x, seat.originPx.y, prewarmed.slice);
        }
        this.commitPreparedSlice(farZoneId, farDef, seat, prewarmed.slice, true);
      } else {
        this.mountRegion(farZoneId);
      }
      mountedChanged = true;
    }
    this.activateRegion(farZoneId, undefined, false);
    this.world.clearSeamlessCaveLadder();
    const mouths = this.world.getSeamlessCaveEntrances();
    const mouth = mouths.find(en => en.underSpan === underSpan && this.ownerOfObject(en, en.pos) === farZoneId);
    const rt = this.mounted.get(farZoneId)!;
    const mTier = mouth?.mouthTier ?? 0;
    const rawDest = mouth
      ? vec(mouth.pos.x, mouth.pos.y + (mTier >= 1 ? 0 : 40))
      : vec(rt.zoneEntry.x, rt.zoneEntry.y);
    const dest = mTier >= 1 ? rawDest : this.walk.snapToWalkable(rawDest);
    this.world.player.pos = vec(dest.x, dest.y);
    if (this.mountImmediateBorderNeighbors(280)) mountedChanged = true;
    if (this.demoteDistantRegions(2)) mountedChanged = true;
    this.world.landPartyAtSeamless(dest, mTier);
    this.world.armSeamlessExitGrace();
    this.armCrossLayerPursuit(fromZ, 0, fromExitPos, dest, farZoneId, mTier);
    if (mountedChanged) this.refreshWorldDerivedLists();
    else this.world.syncSeamlessActiveOfferingIdx();
    this.world.refreshSeamlessAwakeActorsNow();
    return dest;
  }

  /** Re-stand a saved cave ladder (`SavedPlayerSpot.cave` / underground Town Portal return)
   *  directly onto Seamless Z-level planes without dropping into discrete arena mode! */
  resumeSeamlessCaveLadder(
    spot: {
      zoneId: string;
      x: number;
      y: number;
      entryFrom?: string;
      cave?: {
        zoneId: string;
        x: number;
        y: number;
        rungs: { zoneId: string; x: number; y: number; entryFrom?: string; kind: string; seed: number; underSpan?: string; tier?: number }[];
      };
    },
    targetTier = 0,
  ): boolean {
    const cave = spot.cave;
    if (!cave || !cave.rungs?.length) return false;
    const anchorDef = this.world.zoneMap[spot.zoneId];
    if (!anchorDef || !isSeamlessSurfaceZone(anchorDef)) return false;

    if (!this.active) {
      this.bootSurface(spot.zoneId, {
        fromZoneId: spot.entryFrom,
        exactLocalPos: vec(spot.x, spot.y),
        exactTier: cave.rungs[0]?.tier ?? 0,
      });
    } else {
      // Already active (e.g. Town Portal return from Lastlight `z = 0` -> cave `z = -1`):
      // seat `anchorDef` on `surfacePlane().atlas` without mounting 6 unused surface regions
      // or tearing down Lastlight right before switching onto the subterranean Z-plane!
      this.ensureSurfaceSeatForDef(anchorDef);
    }

    const ladderDefs: { dest: ZoneDef; parent: ZoneDef; rung: (typeof cave.rungs)[number]; sz: SidezoneDef; targetZ: number }[] = [];
    let curZ = 0;
    for (let i = 0; i < cave.rungs.length; i++) {
      const r = cave.rungs[i];
      const sz = sidezoneOf(r.kind);
      const parent = i === 0 ? anchorDef : ladderDefs[i - 1].dest;
      if (!sz || !parent || r.zoneId !== parent.id) return false;
      const dest = this.world.mintSidezoneForSeamless(
        { pos: vec(r.x, r.y), seed: r.seed, kind: r.kind, underSpan: r.underSpan },
        parent,
        vec(r.x, r.y),
        sz,
      );
      if (!dest || !this.canMountLayeredZone(dest, sz)) return false;
      const expectId = i + 1 < cave.rungs.length ? cave.rungs[i + 1].zoneId : cave.zoneId;
      if (dest.id !== expectId) return false;
      const prevZ = curZ;
      curZ += UPWARD_SIDEZONE_KINDS.has(r.kind) ? 1 : -1;
      this.registerLayeredParentLink(dest.id, curZ, {
        parentZoneId: parent.id,
        parentZ: prevZ,
        localPos: vec(r.x, r.y),
        kind: r.kind,
        seed: r.seed,
        ...(r.underSpan ? { underSpan: r.underSpan } : {}),
        ...(r.tier ? { tier: r.tier } : {}),
        entryFrom: r.entryFrom ?? null,
      }, true);
      ladderDefs.push({ dest, parent, rung: r, sz, targetZ: curZ });
    }

    const finalStep = ladderDefs[ladderDefs.length - 1];
    const finalPlane = this.planes.get(finalStep.targetZ);
    const warmFinal = !!finalPlane && finalPlane.mounted.has(cave.zoneId);

    this.world.clearSeamlessCaveLadder();
    if (warmFinal) {
      for (let i = 0; i < ladderDefs.length; i++) {
        const { rung } = ladderDefs[i];
        this.world.pushSeamlessCaveRung({
          zoneId: rung.zoneId,
          pos: vec(rung.x, rung.y),
          entryFrom: rung.entryFrom ?? null,
          kind: rung.kind,
          seed: rung.seed,
          ...(rung.underSpan ? { underSpan: rung.underSpan } : {}),
          ...(rung.tier ? { tier: rung.tier } : {}),
        });
      }
      this.switchActivePlane(finalStep.targetZ);
      this.activateRegion(cave.zoneId, finalStep.parent.id, false);
    } else {
      if (this.activeZ !== 0) this.switchActivePlane(0);
      for (let i = 0; i < ladderDefs.length; i++) {
        const { dest, parent, rung, sz } = ladderDefs[i];
        const parentPlane = i === 0 ? this.surfacePlane() : this.getOrCreatePlane(ladderDefs[i - 1].targetZ);
        const pSeat = parentPlane.atlas.seats.get(parent.id);
        const mouthWorld = pSeat
          ? vec(pSeat.originPx.x + rung.x, pSeat.originPx.y + rung.y)
          : vec(rung.x, rung.y);
        this.world.pushSeamlessCaveRung({
          zoneId: rung.zoneId,
          pos: vec(rung.x, rung.y),
          entryFrom: rung.entryFrom ?? null,
          kind: rung.kind,
          seed: rung.seed,
          ...(rung.underSpan ? { underSpan: rung.underSpan } : {}),
          ...(rung.tier ? { tier: rung.tier } : {}),
        });
        this.enterLayeredZone(dest, parent, { pos: mouthWorld, kind: rung.kind }, sz);
      }
    }

    const finalRt = this.mounted.get(cave.zoneId);
    if (!finalRt) return false;
    this.world.settlements.furnishEnteredSubterraneanLair(
      this.world,
      finalStep.parent.id,
      finalStep.rung.kind,
      finalStep.rung.seed,
    );
    // Handle both region-local `[0..w, 0..h]` cave spots and legacy world-offset spots gracefully:
    const inLocalBox = cave.x >= -120 && cave.x <= finalRt.seat.w + 120
      && cave.y >= -120 && cave.y <= finalRt.seat.h + 120;
    const rawWorld = inLocalBox
      ? this.toWorld(cave.zoneId, vec(cave.x, cave.y))
      : vec(cave.x, cave.y);
    const landed = targetTier >= 1 ? rawWorld : this.walk.snapToWalkable(rawWorld);
    this.world.landPartyAtSeamless(landed, targetTier);
    this.world.syncSeamlessActiveOfferingIdx();
    this.world.refreshSeamlessAwakeActorsNow();
    return true;
  }

  private isRegionPinnedByTownPortal(zoneId: string): boolean {
    const portals = this.world.townPortals;
    for (let i = 0; i < portals.length; i++) {
      const c = portals[i].origin.cave;
      if (!c) continue;
      if (c.zoneId === zoneId) return true;
      for (let ri = 0; ri < c.rungs.length; ri++) {
        if (c.rungs[ri].zoneId === zoneId) return true;
      }
    }
    return false;
  }

  private evictRegionFromInactivePlane(plane: SeamlessPlaneState, zoneId: string): void {
    const rt = plane.mounted.get(zoneId);
    if (!rt) return;
    this.world.affordanceBoard(plane.z).clearRegion(zoneId);
    if (plane.z === 0) {
      this.world.settlements.onRegionUnmounted(zoneId);
    }
    plane.mounted.delete(zoneId);
    plane.liteRegistrations.delete(zoneId);
    for (const seam of plane.atlas.seamsFor(zoneId)) {
      plane.carvedSeamKeys.delete(seam.key);
    }
    const s = rt.seat;
    plane.walk.unmountRegion(zoneId, s.originPx.x - 160, s.originPx.y - 160, s.w + 320, s.h + 320);
    const stash = plane.liveStash;
    if (stash) {
      const notReg = (obj: object): boolean => this.itemRegion.get(obj) !== zoneId;
      compactInPlace(stash.actors, a => a.homeRegionId !== zoneId && !(a.partLink && a.partLink.root.homeRegionId === zoneId));
      compactInPlace(stash.doodads, d => {
        if (d.regionId !== zoneId && this.itemRegion.get(d) !== zoneId) return true;
        d.gone = true;
        return false;
      });
      compactInPlace(stash.structures, st => st.regionId !== zoneId && this.itemRegion.get(st) !== zoneId);
      compactInPlace(stash.chests, notReg);
      compactInPlace(stash.shrines, notReg);
      compactInPlace(stash.altars, notReg);
      compactInPlace(stash.fonts, notReg);
      compactInPlace(stash.playerCorpses, notReg);
      compactInPlace(stash.exits, notReg);
      compactInPlace(stash.encounters, notReg);
      compactInPlace(stash.drops, notReg);
      compactInPlace(stash.tracks, notReg);
      compactInPlace(stash.trapworks, notReg);
      compactInPlace(stash.springWells, w => w.regionId !== zoneId);
      compactInPlace(stash.fieldCurios, fc => fc.regionId !== zoneId);
      compactInPlace(stash.treasureCritters, notReg);
      compactInPlace(stash.caveEntrances, notReg);
      compactInPlace(stash.vocationSites, notReg);
      compactInPlace(stash.dimGates, notReg);
      compactInPlace(stash.liteSnapshots, lr => lr.zoneId !== zoneId);
      stash.derived.doodadsRev++;
    }
    this.world.clearSeamlessRegionMaterializations(zoneId);
  }

  private trimDistantInactivePlanes(): void {
    const hero = this.world.player.pos;
    const keepRadius = SEAMLESS_CFG.ringOutPx + 700;
    for (const [z, plane] of [...this.planes.entries()]) {
      if (z === 0 || z === this.activeZ) continue;
      if (plane.mounted.size === 0) {
        this.planes.delete(z);
        continue;
      }
      const evictIds: string[] = [];
      let keepCount = 0;
      for (const [zid, rt] of plane.mounted) {
        if (this.isRegionPinnedByTownPortal(zid) || pointRectDist(hero, rt.seat) <= keepRadius) {
          keepCount++;
        } else {
          evictIds.push(zid);
        }
      }
      if (evictIds.length === 0) continue;
      this.snapshotInactivePlaneToMemory(plane, false);
      if (keepCount === 0) {
        for (const [zid, rt] of plane.mounted) {
          this.world.runSeamlessRegionLeaveHooks(zid, rt.ritualSite);
          this.world.clearSeamlessRegionMaterializations(zid);
        }
        plane.clear();
        this.planes.delete(z);
      } else {
        for (let i = 0; i < evictIds.length; i++) {
          const zid = evictIds[i];
          const rt = plane.mounted.get(zid);
          if (rt) this.world.runSeamlessRegionLeaveHooks(zid, rt.ritualSite);
          this.evictRegionFromInactivePlane(plane, zid);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // MULTI-Z PROVENANCE, LATERAL SUBTERRANEAN LAYER STITCHING, CROSS-Z PURSUIT
  // & +/- 1 Z-LEVEL LIVING WORLD SIMULATION
  // ---------------------------------------------------------------------------

  registerLayeredParentLink(
    zoneId: string,
    z: number,
    link: LayeredParentLink,
    makePrimary = false,
  ): void {
    let prov = this.layeredProvenance.get(zoneId);
    if (!prov) {
      prov = {
        zoneId,
        z,
        primaryParentId: link.parentZoneId,
        linksByParent: new Map([[link.parentZoneId, link]]),
      };
      this.layeredProvenance.set(zoneId, prov);
      return;
    }
    prov.z = z;
    const prev = prov.linksByParent.get(link.parentZoneId);
    prov.linksByParent.set(link.parentZoneId, {
      ...prev,
      ...link,
      entryFrom: link.entryFrom !== undefined ? link.entryFrom : prev?.entryFrom,
      tier: link.tier !== undefined ? link.tier : prev?.tier,
    });
    if (makePrimary || !prov.linksByParent.has(prov.primaryParentId)) {
      prov.primaryParentId = link.parentZoneId;
    }
  }

  surfaceHostZoneIdForLayered(zoneId: string): string | null {
    if (this.world.zoneMap[zoneId]) return zoneId;
    let cur = zoneId;
    for (let depth = 0; depth < 12; depth++) {
      const prov = this.layeredProvenance.get(cur);
      if (!prov) break;
      const pid = prov.primaryParentId;
      if (this.world.zoneMap[pid]) return pid;
      cur = pid;
    }
    return this.world.surfaceAnchorZoneId();
  }

  private buildCaveLadderRungsForLayered(zoneId: string): NonNullable<World['caveReturn']>[] {
    const rev: NonNullable<World['caveReturn']>[] = [];
    let cur = zoneId;
    const seen = new Set<string>();
    for (let depth = 0; depth < 12; depth++) {
      if (seen.has(cur)) break;
      seen.add(cur);
      const prov = this.layeredProvenance.get(cur);
      if (!prov) break;
      const link = prov.linksByParent.get(prov.primaryParentId)
        ?? prov.linksByParent.values().next().value;
      if (!link) break;
      rev.push({
        zoneId: link.parentZoneId,
        pos: vec(link.localPos.x, link.localPos.y),
        entryFrom: link.entryFrom ?? null,
        kind: link.kind,
        seed: link.seed,
        ...(link.underSpan ? { underSpan: link.underSpan } : {}),
        ...(link.tier ? { tier: link.tier } : {}),
      });
      if (link.parentZ === 0 || this.world.zoneMap[link.parentZoneId]) {
        rev.reverse();
        return rev;
      }
      cur = link.parentZoneId;
    }
    return [];
  }

  private syncWorldCaveLadderForRegion(zoneId: string): void {
    if (this.activeZ === 0) {
      this.world.clearSeamlessCaveLadder();
      return;
    }
    if (this.world.caveReturn) {
      const curTop = this.world.caveReturn;
      const curDef = this.world.caveMap[zoneId];
      if (curDef?.exits.some(ex => ex.to === curTop.zoneId)) {
        return;
      }
    }
    const rungs = this.buildCaveLadderRungsForLayered(zoneId);
    if (rungs.length > 0) {
      this.world.setSeamlessCaveLadder(rungs);
    }
  }

  isLayeredVerticalExit(e: ZoneExit): boolean {
    if (!this.active || this.activeZ === 0) return false;
    const ownerId = this.ownerOfObject(e, e.pos);
    const ownerDef = this.world.caveMap[ownerId] ?? this.world.zone;
    if (ownerDef?.underSpan && this.world.zoneMap[e.to]) return true;
    if (this.world.caveReturn && e.to === this.world.caveReturn.zoneId) return true;
    const prov = this.layeredProvenance.get(ownerId);
    if (prov?.linksByParent.has(e.to)) return true;
    return !!(this.world.zoneMap[e.to] || this.world.caveMap[e.to]);
  }

  tryTraverseLayeredExit(e: ZoneExit): boolean {
    if (!this.active || this.activeZ === 0) return false;
    const ownerId = this.ownerOfObject(e, e.pos);
    const ownerDef = this.world.caveMap[ownerId] ?? this.world.zone;
    const ret = this.world.caveReturn;

    // 1. Direct climb-back along the active rung (including `underSpan` return to the entry surface mouth):
    if (ret && e.to === ret.zoneId) {
      const prov = this.layeredProvenance.get(ownerId);
      const pLink = prov?.linksByParent.get(e.to);
      const stepBack = UPWARD_SIDEZONE_KINDS.has(ret.kind ?? pLink?.kind ?? '') ? -1 : 1;
      const targetZ = pLink ? pLink.parentZ : (this.world.zoneMap[e.to] ? 0 : this.activeZ + stepBack);
      const nextRungs = targetZ === 0 ? [] : this.buildCaveLadderRungsForLayered(e.to);
      if (targetZ !== 0 && nextRungs.length > 0) {
        this.world.setSeamlessCaveLadder(nextRungs);
      }
      this.climbToParentPlane(targetZ, ret, e.pos);
      return true;
    }

    // 2. Multi-mouth `underSpan` far surface emergence:
    if (ownerDef?.underSpan && this.world.zoneMap[e.to]) {
      this.world.bumpSeamlessLedger('rootspan_crossed');
      this.world.clearSeamlessCaveLadder();
      this.surfaceAtFarUnderpassMouth(e.to, ownerDef.underSpan, e.pos);
      return true;
    }

    // 3. Non-LIFO lateral subterranean / multi-depth climb-out (`CaveB2 -> CaveB1 -> Region2`):
    const prov = this.layeredProvenance.get(ownerId);
    const link = prov?.linksByParent.get(e.to);
    if (link) {
      if (link.parentZ !== 0) {
        const nextRungs = this.buildCaveLadderRungsForLayered(link.parentZoneId);
        if (nextRungs.length > 0) this.world.setSeamlessCaveLadder(nextRungs);
      } else {
        this.world.clearSeamlessCaveLadder();
      }
      this.climbToParentPlane(link.parentZ, {
        zoneId: link.parentZoneId,
        pos: vec(link.localPos.x, link.localPos.y),
        entryFrom: link.entryFrom ?? null,
        kind: link.kind,
        tier: link.tier,
      }, e.pos);
      return true;
    }

    // 4. Fallback when `e.to` names a surface zone or known cave without explicit provenance:
    if (this.world.zoneMap[e.to]) {
      this.world.clearSeamlessCaveLadder();
      const surf = this.surfacePlane();
      const mouths = surf.liveStash?.caveEntrances ?? [];
      const match = mouths.find(cm =>
        this.itemRegion.get(cm) === e.to
        && this.world.sidezoneIdFor(e.to, cm.kind, cm.seed, cm.underSpan) === ownerId);
      const localPos = match ? this.toLocal(e.to, match.pos) : vec(this.world.zoneMap[e.to].size.w * 0.5, this.world.zoneMap[e.to].size.h * 0.5);
      this.climbToParentPlane(0, {
        zoneId: e.to,
        pos: localPos,
        entryFrom: null,
        kind: match?.kind,
        tier: match?.mouthTier,
      }, e.pos);
      return true;
    }
    return false;
  }

  private ensureIntermediateLayeredRegionMounted(def: ZoneDef): boolean {
    if (this.mounted.has(def.id)) return false;
    const prov = this.layeredProvenance.get(def.id);
    const link = prov ? (prov.linksByParent.get(prov.primaryParentId) ?? prov.linksByParent.values().next().value) : undefined;
    const parentId = link?.parentZoneId ?? def.exits[0]?.to ?? START_ZONE;
    let anchorWorld = vec(this.world.player.pos.x, this.world.player.pos.y);
    if (link) {
      if (link.parentZ === 0 && this.world.zoneMap[link.parentZoneId]) {
        const surfSeat = this.ensureSurfaceSeatForDef(this.world.zoneMap[link.parentZoneId]);
        if (surfSeat) {
          anchorWorld = vec(surfSeat.originPx.x + link.localPos.x, surfSeat.originPx.y + link.localPos.y);
        }
      } else {
        const upPlane = this.getOrCreatePlane(link.parentZ);
        const upSeat = upPlane.atlas.seats.get(link.parentZoneId);
        if (upSeat) {
          anchorWorld = vec(upSeat.originPx.x + link.localPos.x, upSeat.originPx.y + link.localPos.y);
        }
      }
    }
    this.seatAndMountLayeredRegion(def, parentId, anchorWorld, false, true);
    return true;
  }

  private finalizeSubterraneanMount(def: ZoneDef, seat: RegionSeatRect, parentZoneId: string): void {
    if (this.activeZ >= 0) return;
    if (def.underSpan && this.activeZ === -1) {
      this.carveUnderpassGalleries(def, seat, parentZoneId);
    }
    this.discoverSubterraneanLayerFrontier(this.activeZ);
    this.carveMountedSubterraneanSeams(this.currentPlane, def.id);
    // Also register deeper mouths inside this newly mounted cavern onto `activeZ - 1`!
    this.discoverSubterraneanLayerFrontier(this.activeZ - 1);
  }

  private isLinkableSubterraneanCavern(zoneId: string, def: ZoneDef): boolean {
    if (def.special || def.boundless || def.objective.kind === 'safe' || objectiveSeals(def.objective)) {
      return false;
    }
    const prov = this.layeredProvenance.get(zoneId);
    if (prov) {
      const link = prov.linksByParent.get(prov.primaryParentId) ?? prov.linksByParent.values().next().value;
      if (link) {
        if (link.kind === 'pit_entrance' || UPWARD_SIDEZONE_KINDS.has(link.kind)) return false;
        const sz = sidezoneOf(link.kind);
        if (sz && (sz.indoorsOnly || sz.when || sz.sealedBy || sz.traversal || sz.levelWith === 'character')) {
          return false;
        }
      }
    }
    return true;
  }

  private discoverSubterraneanLayerFrontier(targetZ: number): void {
    if (targetZ >= 0 || targetZ < -6) return;
    const parentZ = targetZ + 1;
    const parentPlane = this.planes.get(parentZ);
    if (!parentPlane) return;
    const mouths = this.activeZ === parentZ
      ? this.world.getSeamlessCaveEntrances()
      : (parentPlane.liveStash?.caveEntrances ?? []);
    if (!mouths.length && (!this.planes.has(targetZ) || this.planes.get(targetZ)!.atlas.seats.size < 2)) {
      return;
    }
    const hero = this.world.player.pos;
    const maxR2 = 3800 * 3800;
    const targetPlane = this.getOrCreatePlane(targetZ);
    let addedSeat = false;
    for (let i = 0; i < mouths.length; i++) {
      const cm = mouths[i];
      const dx = cm.pos.x - hero.x, dy = cm.pos.y - hero.y;
      if (dx * dx + dy * dy > maxR2) continue;
      if (UPWARD_SIDEZONE_KINDS.has(cm.kind)) continue;
      const sz = sidezoneOf(cm.kind);
      if (!sz || (sz.spanMouth && !cm.underSpan)) continue;
      const parentId = this.itemRegion.get(cm)
        ?? parentPlane.walk.ownerAt(cm.pos.x, cm.pos.y)
        ?? (this.activeZ === parentZ ? this.world.zone.id : '');
      if (!parentId) continue;
      const parentDef = this.world.zoneMap[parentId] ?? this.world.caveMap[parentId];
      const parentSeat = parentPlane.atlas.seats.get(parentId);
      if (!parentDef || !parentSeat) continue;
      const localPos = vec(cm.pos.x - parentSeat.originPx.x, cm.pos.y - parentSeat.originPx.y);
      const destId = this.world.sidezoneIdFor(parentDef.id, cm.kind, cm.seed, cm.underSpan);
      const dest = this.world.caveMap[destId] ?? withSeededRandom(((cm.seed ^ 0xca7e5eed) >>> 0), () =>
        this.world.mintSidezoneForSeamless(cm, parentDef, localPos, sz));
      if (!dest || !this.canMountLayeredZone(dest, sz)) continue;
      this.registerLayeredParentLink(dest.id, targetZ, {
        parentZoneId: parentDef.id,
        parentZ,
        localPos,
        kind: cm.kind,
        seed: cm.seed,
        ...(cm.underSpan ? { underSpan: cm.underSpan } : {}),
        ...(cm.mouthTier ? { tier: cm.mouthTier } : {}),
      });
      if (!targetPlane.atlas.seats.has(dest.id)) {
        this.resolveLayeredSeatOnPlane(targetPlane, dest, parentDef.id, cm.pos, false);
        addedSeat = true;
      }
    }
    if (addedSeat || targetPlane.subterraneanAdj.size === 0) {
      this.syncSubterraneanSeamsOnPlane(targetPlane);
    }
  }

  private syncSubterraneanSeamsOnPlane(plane: SeamlessPlaneState): void {
    if (plane.z >= 0) return;
    const eligible: { id: string; def: ZoneDef; seat: RegionSeatRect; cx: number; cy: number }[] = [];
    for (const seat of plane.atlas.seatList) {
      const def = this.world.caveMap[seat.zoneId];
      if (!def || !this.isLinkableSubterraneanCavern(seat.zoneId, def)) continue;
      eligible.push({
        id: seat.zoneId,
        def,
        seat,
        cx: seat.originPx.x + seat.w * 0.5,
        cy: seat.originPx.y + seat.h * 0.5,
      });
    }
    if (eligible.length < 2) return;

    const pairs: { aIdx: number; bIdx: number; gap: number; cDist2: number }[] = [];
    for (let i = 0; i < eligible.length; i++) {
      const a = eligible[i];
      const ax0 = a.seat.originPx.x, ay0 = a.seat.originPx.y;
      const ax1 = ax0 + a.seat.w, ay1 = ay0 + a.seat.h;
      for (let j = i + 1; j < eligible.length; j++) {
        const b = eligible[j];
        const bx0 = b.seat.originPx.x, by0 = b.seat.originPx.y;
        const bx1 = bx0 + b.seat.w, by1 = by0 + b.seat.h;
        const gx = ax1 < bx0 ? bx0 - ax1 : bx1 < ax0 ? ax0 - bx1 : 0;
        const gy = ay1 < by0 ? by0 - ay1 : by1 < ay0 ? ay0 - by1 : 0;
        const gap = Math.hypot(gx, gy);
        if (gap > 2400) continue;
        const cdx = b.cx - a.cx, cdy = b.cy - a.cy;
        const cDist2 = cdx * cdx + cdy * cdy;
        // Gabriel-graph filter: skip direct chord if an intermediate cavern sits inside the diameter circle.
        let witnessedMid = false;
        for (let k = 0; k < eligible.length; k++) {
          if (k === i || k === j) continue;
          const c = eligible[k];
          const dAC2 = (c.cx - a.cx) * (c.cx - a.cx) + (c.cy - a.cy) * (c.cy - a.cy);
          const dBC2 = (c.cx - b.cx) * (c.cx - b.cx) + (c.cy - b.cy) * (c.cy - b.cy);
          if (dAC2 + dBC2 < cDist2 * 0.90) {
            witnessedMid = true;
            break;
          }
        }
        if (!witnessedMid) {
          pairs.push({ aIdx: i, bIdx: j, gap, cDist2 });
        }
      }
    }
    pairs.sort((p, q) => p.gap - q.gap || p.cDist2 - q.cDist2);

    const degree = new Map<string, number>();
    for (const [id, set] of plane.subterraneanAdj) degree.set(id, set.size);

    for (let pi = 0; pi < pairs.length; pi++) {
      const a = eligible[pairs[pi].aIdx];
      const b = eligible[pairs[pi].bIdx];
      if (plane.subterraneanAdj.get(a.id)?.has(b.id)) continue;
      const degA = degree.get(a.id) ?? 0;
      const degB = degree.get(b.id) ?? 0;
      if (degA >= 3 || degB >= 3) continue;
      const seam = plane.atlas.ensureSubterraneanSeam(a.def, a.seat, b.def, b.seat);
      if (seam.corridorBlocked) continue;
      let setA = plane.subterraneanAdj.get(a.id);
      if (!setA) { setA = new Set(); plane.subterraneanAdj.set(a.id, setA); }
      setA.add(b.id);
      let setB = plane.subterraneanAdj.get(b.id);
      if (!setB) { setB = new Set(); plane.subterraneanAdj.set(b.id, setB); }
      setB.add(a.id);
      degree.set(a.id, degA + 1);
      degree.set(b.id, degB + 1);
    }
  }

  private findSubterraneanInteriorFloor(
    walk: TiledWalkField,
    rt: MountedRegionRuntime,
    mouthWorld: Vec2,
  ): Vec2 {
    const s = rt.seat;
    const ix0 = s.originPx.x + 90;
    const iy0 = s.originPx.y + 90;
    const ix1 = Math.max(ix0, s.originPx.x + s.w - 90);
    const iy1 = Math.max(iy0, s.originPx.y + s.h - 90);
    const inUnopenedSecret = (wx: number, wy: number): boolean => {
      for (let i = 0; i < rt.zoneHollows.length; i++) {
        const h = rt.zoneHollows[i];
        if (rt.openedHollows.has(h.id)) continue;
        const r = h.rect;
        if (wx >= r.x - 45 && wx <= r.x + r.w + 45 && wy >= r.y - 45 && wy <= r.y + r.h + 45) return true;
      }
      for (let i = 0; i < rt.zoneAnnexSpecs.length; i++) {
        const an = rt.zoneAnnexSpecs[i];
        if (rt.annexOpen.has(an.piece)) continue;
        if (an.carve?.length) {
          for (let ci = 0; ci < an.carve.length; ci++) {
            const r = an.carve[ci];
            if (wx >= r.x - 45 && wx <= r.x + r.w + 45 && wy >= r.y - 45 && wy <= r.y + r.h + 45) return true;
          }
        }
      }
      return false;
    };
    const cx = clamp(mouthWorld.x, ix0, ix1);
    const cy = clamp(mouthWorld.y, iy0, iy1);
    if (walk.isWalkable(cx, cy) && walk.ownerAt(cx, cy) === rt.zoneId && !inUnopenedSecret(cx, cy)) {
      return vec(cx, cy);
    }
    const maxR = Math.max(s.w, s.h);
    for (let r = 60; r <= maxR; r += 60) {
      let best: Vec2 | null = null;
      let bestD2 = Infinity;
      for (let off = -r; off <= r; off += 60) {
        const cands: [number, number][] = [
          [cx + off, cy - r],
          [cx + off, cy + r],
          [cx - r, cy + off],
          [cx + r, cy + off],
        ];
        for (let ci = 0; ci < 4; ci++) {
          const px = cands[ci][0], py = cands[ci][1];
          if (px < ix0 || px > ix1 || py < iy0 || py > iy1) continue;
          if (!walk.isWalkable(px, py) || walk.ownerAt(px, py) !== rt.zoneId) continue;
          if (inUnopenedSecret(px, py)) continue;
          const dx = px - mouthWorld.x, dy = py - mouthWorld.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) { bestD2 = d2; best = vec(px, py); }
        }
      }
      if (best) return best;
    }
    return vec(s.originPx.x + s.w * 0.5, s.originPx.y + s.h * 0.5);
  }

  private carveUnwalkableWallShell(
    walk: TiledWalkField,
    pts: readonly Vec2[],
    halfW: number,
    aId: string,
    bId: string,
  ): void {
    if (pts.length < 2) return;
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      totalLen += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    }
    const halfArc = totalLen * 0.5;
    let accum = 0;
    const cell = DEFAULT_CELL;
    for (let si = 0; si < pts.length - 1; si++) {
      const p0 = pts[si], p1 = pts[si + 1];
      const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const steps = Math.max(1, Math.ceil(segLen / (cell * 0.75)));
      for (let st = 0; st <= steps; st++) {
        const t = st / steps;
        const wx = p0.x + (p1.x - p0.x) * t;
        const wy = p0.y + (p1.y - p0.y) * t;
        const owner = accum + segLen * t <= halfArc ? aId : bId;
        const x0 = Math.floor((wx - halfW) / cell) * cell;
        const x1 = Math.ceil((wx + halfW) / cell) * cell;
        const y0 = Math.floor((wy - halfW) / cell) * cell;
        const y1 = Math.ceil((wy + halfW) / cell) * cell;
        for (let cy = y0; cy <= y1; cy += cell) {
          for (let cx = x0; cx <= x1; cx += cell) {
            const dx = cx + cell * 0.5 - wx;
            const dy = cy + cell * 0.5 - wy;
            if (dx * dx + dy * dy > halfW * halfW) continue;
            if (!walk.isWalkable(cx + cell * 0.5, cy + cell * 0.5)) {
              walk.fillRegion(cx, cy, cx + cell - 1, cy + cell - 1, 'wall', false, owner, true);
            }
          }
        }
      }
      accum += segLen;
    }
  }

  private carveMountedSubterraneanSeams(plane: SeamlessPlaneState, zoneId: string): void {
    if (plane.z >= 0) return;
    const seams = plane.atlas.seamsFor(zoneId);
    if (!seams.length) return;
    const doodads = plane === this.currentPlane ? this.world.doodads : (plane.liveStash?.doodads ?? []);
    let carvedAny = false;
    for (let si = 0; si < seams.length; si++) {
      const seam = seams[si];
      if (seam.corridorBlocked || plane.carvedSeamKeys.has(seam.key)) continue;
      const rtA = plane.mounted.get(seam.aId);
      const rtB = plane.mounted.get(seam.bId);
      if (!rtA || !rtB) continue;
      const anchorA = this.findSubterraneanInteriorFloor(plane.walk, rtA, seam.mouthA);
      const anchorB = this.findSubterraneanInteriorFloor(plane.walk, rtB, seam.mouthB);
      const pts: Vec2[] = [anchorA, ...seam.waypoints, anchorB];
      plane.walk.beginDirtyBatch();
      try {
        this.carveUnwalkableWallShell(plane.walk, pts, 144, seam.aId, seam.bId);
        plane.walk.carvePolyline(pts, 90, 'ground', seam.aId, seam.bId, true);
        plane.walk.fillRegion(anchorA.x - 75, anchorA.y - 75, anchorA.x + 75, anchorA.y + 75, 'ground', true, seam.aId, true);
        plane.walk.fillRegion(anchorB.x - 75, anchorB.y - 75, anchorB.x + 75, anchorB.y + 75, 'ground', true, seam.bId, true);
      } finally {
        plane.walk.endDirtyBatch();
      }
      if (doodads.length > 0) {
        const clearHalf = 64;
        compactInPlace(doodads, d => {
          if (d.keep || d.door || d.anchor || d.hollow || d.annex || d.well
            || d.curioNetId || d.curioCoverId || d.curioStrikeId
            || (d.tier ?? 0) > 0 || sidezoneOf(d.kind)) return true;
          const px = d.pos.x, py = d.pos.y;
          const lim = clearHalf + d.radius * 0.5;
          const lim2 = lim * lim;
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i], p1 = pts[i + 1];
            const vx = p1.x - p0.x, vy = p1.y - p0.y;
            const l2 = vx * vx + vy * vy || 1;
            const u = clamp(((px - p0.x) * vx + (py - p0.y) * vy) / l2, 0, 1);
            const dx = px - (p0.x + vx * u), dy = py - (p0.y + vy * u);
            if (dx * dx + dy * dy < lim2) {
              d.gone = true;
              return false;
            }
          }
          return true;
        });
      }
      plane.carvedSeamKeys.add(seam.key);
      carvedAny = true;
    }
    if (carvedAny) {
      this.mountedTopologyRev++;
      if (plane === this.currentPlane) {
        this.world.markDoodadsChanged();
      } else if (plane.liveStash) {
        plane.liveStash.derived.doodadsRev++;
      }
    }
  }

  private isObjectiveProtectedFromBackgroundKill(a: Actor, rt: MountedRegionRuntime | undefined): boolean {
    if (a.rarity === 'crowned') return true;
    if (a.tag === 'bounty_mark' || a.tag === 'ley_siphon' || a.tag === 'titan' || a.tag === 'world_boss'
      || a.tag === 'warlord' || a.tag === 'descent_delver'
      || a.tag?.startsWith('odyssey_') || a.tag?.startsWith('hold_')) {
      return true;
    }
    if (a.defId && (MONSTERS[a.defId]?.spawner || MONSTERS[a.defId]?.boss)) return true;
    if (rt && rt.huntBeast === a) return true;
    if (rt?.def.objective.kind === 'boss' && a.defId === rt.def.objective.id) return true;
    if (rt && !rt.objectiveDone && !this.world.visited.has(rt.zoneId) && !rt.playerVisited) {
      const o = rt.def.objective;
      if (o.kind === 'clear' && this.world.isSeamlessObjectiveCountable(a)) return true;
      if (o.kind === 'lair' && a.defId && (o.kin ?? []).includes(a.defId)) return true;
    }
    return false;
  }

  private canActorPursueAcrossVerticalLink(
    a: Actor,
    fromPlane: SeamlessPlaneState,
    linkFromPos: Vec2,
    toDef: ZoneDef | undefined,
  ): boolean {
    if (!toDef || toDef.objective.kind === 'safe') return false;
    if (a.dead || a.team !== 'enemy' || a.passive || a.anchoredImmobile || a.partLink) return false;
    if (a.partActors?.some(p => !p.dead)) return false;
    if (a.elitePropOwnerId !== undefined || a.magicPropPackId !== undefined) return false;
    if (a.sheet.get('moveSpeed') <= 25) return false;
    const dx = a.pos.x - linkFromPos.x, dy = a.pos.y - linkFromPos.y;
    if (dx * dx + dy * dy > 380 * 380) return false;
    const homeRt = a.homeRegionId ? fromPlane.mounted.get(a.homeRegionId) : undefined;
    if (this.isObjectiveProtectedFromBackgroundKill(a, homeRt)) return false;
    if (fromPlane.hasMountedLockedGateOrPocket && a.homeRegionId && !fromPlane.partyReachableRegions.has(a.homeRegionId)) {
      return false;
    }
    return true;
  }

  private armCrossLayerPursuit(
    fromZ: number,
    toZ: number,
    linkFromPos: Vec2,
    linkToPos: Vec2,
    toRegionId: string,
    toTier: number,
  ): void {
    const cands = this.lastPursuitCandidates;
    if (!cands.length || Math.abs(toZ - fromZ) !== 1) {
      cands.length = 0;
      return;
    }
    const fromPlane = this.planes.get(fromZ);
    const toDef = this.world.zoneMap[toRegionId] ?? this.world.caveMap[toRegionId];
    if (!fromPlane || !fromPlane.liveStash || !toDef || toDef.objective.kind === 'safe') {
      cands.length = 0;
      return;
    }
    const eligible: { a: Actor; d2: number }[] = [];
    for (let i = 0; i < cands.length; i++) {
      const a = cands[i];
      if (!this.canActorPursueAcrossVerticalLink(a, fromPlane, linkFromPos, toDef)) continue;
      const dx = a.pos.x - linkFromPos.x, dy = a.pos.y - linkFromPos.y;
      eligible.push({ a, d2: dx * dx + dy * dy });
    }
    cands.length = 0;
    if (!eligible.length) return;
    eligible.sort((p, q) => p.d2 - q.d2);
    const limit = Math.min(5, eligible.length);
    for (let i = 0; i < limit; i++) {
      const actor = eligible[i].a;
      actor.aggroed = true;
      // Replace any older ticket on the same actor:
      for (let ti = this.layerPursuitTickets.length - 1; ti >= 0; ti--) {
        if (this.layerPursuitTickets[ti].actor === actor) {
          this.layerPursuitTickets.splice(ti, 1);
        }
      }
      this.layerPursuitTickets.push({
        actor,
        fromZ,
        toZ,
        linkFromPos: vec(linkFromPos.x, linkFromPos.y),
        linkToPos: vec(linkToPos.x, linkToPos.y),
        toRegionId,
        toTier,
        createdAt: this.world.time,
        expiresAt: this.world.time + 8.5,
      });
    }
  }

  /** Simulate living caverns & upper storeys strictly within `|z - activeZ| === 1`,
   *  driving patrols, inter-faction underground skirmishes, subtle subterranean
   *  earth-tremor occurrences, and cross-Z doorway pursuit while hibernating `|z - activeZ| >= 2`! */
  private stepAdjacentStrataLivingSim(dt: number): void {
    if (dt <= 0) return;
    this.adjSimAccum += dt;
    const cadence = this.layerPursuitTickets.length > 0 ? 0.10 : 0.20;
    if (this.adjSimAccum < cadence) return;
    const stepDt = Math.min(0.35, this.adjSimAccum);
    this.adjSimAccum = 0;

    // Prune expired or out-of-band pursuit tickets (`|fromZ - activeZ| > 1` or `toZ !== activeZ`):
    for (let i = this.layerPursuitTickets.length - 1; i >= 0; i--) {
      const tk = this.layerPursuitTickets[i];
      if (tk.actor.dead
        || this.world.time >= tk.expiresAt
        || tk.toZ !== this.activeZ
        || Math.abs(tk.fromZ - this.activeZ) !== 1) {
        this.layerPursuitTickets.splice(i, 1);
      }
    }

    // 1. Tick mounted adjacent planes (`activeZ - 1` and `activeZ + 1` ONLY; `|z - activeZ| >= 2` hibernate!):
    for (const [z, plane] of this.planes) {
      if (z === this.activeZ) continue;
      if (Math.abs(z - this.activeZ) !== 1) continue;
      if (!plane.liveStash) continue;
      this.tickAdjacentPlaneEcosystem(plane, stepDt);
    }

    // 2. Tick Stage-2 prewarmed unentered adjacent slices (`|targetZ - activeZ| === 1`) so
    //    unvisited caves directly below your boots already patrol & skirmish before entry!
    for (const job of this.prewarmedLayered.values()) {
      if (job.stage < 2 || !job.slice) continue;
      if (Math.abs(job.targetZ - this.activeZ) !== 1) continue;
      if (this.planes.get(job.targetZ)?.mounted.has(job.destId)) continue;
      this.tickPrewarmedSliceEcosystem(job, stepDt);
    }
  }

  private findClearLayerArrivalPos(base: Vec2, radius: number, tier: number): Vec2 {
    if (tier === 0 && this.walk.isWalkable(base.x, base.y)) {
      let crowded = false;
      for (let i = 0; i < this.world.actors.length; i++) {
        const o = this.world.actors[i];
        if (o.dead) continue;
        const dx = o.pos.x - base.x, dy = o.pos.y - base.y;
        const minD = (o.radius + radius) * 0.8;
        if (dx * dx + dy * dy < minD * minD) { crowded = true; break; }
      }
      if (!crowded) return vec(base.x, base.y);
    }
    for (let ring = 26; ring <= 84; ring += 28) {
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + ring * 0.13;
        const cx = base.x + Math.cos(ang) * ring;
        const cy = base.y + Math.sin(ang) * ring;
        if (tier === 0 && !this.walk.isWalkable(cx, cy)) continue;
        let blocked = false;
        for (let i = 0; i < this.world.actors.length; i++) {
          const o = this.world.actors[i];
          if (o.dead) continue;
          const dx = o.pos.x - cx, dy = o.pos.y - cy;
          const minD = (o.radius + radius) * 0.75;
          if (dx * dx + dy * dy < minD * minD) { blocked = true; break; }
        }
        if (!blocked) return vec(cx, cy);
      }
    }
    return tier >= 1 ? vec(base.x, base.y) : this.walk.snapToWalkable(base);
  }

  private tickAdjacentPlaneEcosystem(plane: SeamlessPlaneState, stepDt: number): void {
    const stash = plane.liveStash;
    if (!stash) return;
    const actors = stash.actors;
    if (!actors.length) return;
    plane.walk.beginFrame();
    const heroPos = this.world.player.pos;
    const liveR2 = 2400 * 2400;

    // A. Advance cross-Z doorway pursuers on `plane` -> `this.currentPlane`:
    if (this.layerPursuitTickets.length > 0) {
      for (let ti = this.layerPursuitTickets.length - 1; ti >= 0; ti--) {
        const tk = this.layerPursuitTickets[ti];
        if (tk.fromZ !== plane.z || tk.toZ !== this.activeZ) continue;
        const a = tk.actor;
        const idx = actors.indexOf(a);
        if (idx < 0 || a.dead) {
          this.layerPursuitTickets.splice(ti, 1);
          continue;
        }
        const dx = tk.linkFromPos.x - a.pos.x;
        const dy = tk.linkFromPos.y - a.pos.y;
        const d = Math.hypot(dx, dy);
        if (d <= 38) {
          if (this.world.time - this.lastPursuitTransferAt < 0.28) continue;
          if (!this.mounted.has(tk.toRegionId) || this.world.zone.objective.kind === 'safe') {
            this.layerPursuitTickets.splice(ti, 1);
            continue;
          }
          // Transfer pursuer across the vertical threshold onto `activeZ`!
          actors.splice(idx, 1);
          this.layerPursuitTickets.splice(ti, 1);
          if (a.homeRegionId && !this.crossLayerOriginRegionId.has(a)) {
            this.crossLayerOriginRegionId.set(a, a.homeRegionId);
          }
          a.homeRegionId = tk.toRegionId;
          this.itemRegion.set(a, tk.toRegionId);
          a.pos = this.findClearLayerArrivalPos(tk.linkToPos, a.radius, tk.toTier);
          resetActorPoseTrail(a);
          a.tier = tk.toTier;
          a.seamlessSleep = false;
          a.aggroed = true;
          a.aiTargetId = this.world.player.id;
          a.facing = angleTo(a.pos, heroPos);
          this.world.actors.push(a);
          this.world.wakeSeamlessActor(a);
          this.markRegionDirty(tk.toRegionId);
          this.lastPursuitTransferAt = this.world.time;
          continue;
        }
        const spd = Math.max(95, a.sheet.get('moveSpeed'));
        const step = Math.min(d, spd * stepDt);
        const dir = plane.walk.pathStep(a.pos, tk.linkFromPos) ?? vec(dx / d, dy / d);
        const nx = a.pos.x + dir.x * step;
        const ny = a.pos.y + dir.y * step;
        if (plane.walk.isWalkable(nx, ny)) {
          a.pos.x = nx;
          a.pos.y = ny;
          a.facing = Math.atan2(dir.y, dir.x);
          trailWormSegments(a);
        } else {
          const sx = a.pos.x + (dx / d) * step;
          const sy = a.pos.y + (dy / d) * step;
          if (plane.walk.isWalkable(sx, sy)) {
            a.pos.x = sx;
            a.pos.y = sy;
            a.facing = Math.atan2(dy, dx);
            trailWormSegments(a);
          }
        }
      }
    }

    // B. Living background patrols, regeneration, and rival-faction clashes within 2,400px:
    let hadKilledFodder = false;
    let nearbyClashDist2 = Infinity;
    const isTwilight = plane.z >= 0 && this.world.isTwilightHuntNow();
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (a.dead || a.passive || a.anchoredImmobile || a.partLink) continue;
      if (a.elitePropOwnerId !== undefined || a.magicPropPackId !== undefined) continue;
      const hdx = a.pos.x - heroPos.x, hdy = a.pos.y - heroPos.y;
      const hd2 = hdx * hdx + hdy * hdy;
      if (hd2 > liveR2) continue;
      if (plane.hasMountedLockedGateOrPocket && a.homeRegionId && !plane.partyReachableRegions.has(a.homeRegionId)) {
        continue;
      }
      // Skip actors actively running a doorway pursuit ticket (handled in Pass A):
      let pursuingLink = false;
      for (let ti = 0; ti < this.layerPursuitTickets.length; ti++) {
        if (this.layerPursuitTickets[ti].actor === a) { pursuingLink = true; break; }
      }
      if (pursuingLink) continue;

      if (a.aiCooldown > 0) a.aiCooldown = Math.max(0, a.aiCooldown - stepDt);
      const maxHp = a.maxLife();
      if (a.life > 0 && a.life < maxHp) {
        const regen = a.sheet.get('lifeRegen');
        if (regen > 0) a.life = Math.min(maxHp, a.life + regen * stepDt);
      }

      const spd = a.sheet.get('moveSpeed');
      if (spd <= 20 || a.team !== 'enemy') continue;

      // Check for nearby rival-faction adversary on this adjacent stratum:
      let rival: Actor | null = null;
      let rivalD2 = 380 * 380;
      if (a.faction && !a.isMinion() && !a.throngWild && !isDormant(a) && !isProtectedDormantActor(a)) {
        const aTier = a.tier ?? 0;
        for (let j = 0; j < actors.length; j++) {
          if (j === i) continue;
          const b = actors[j];
          if (b.dead || b.passive || b.team !== 'enemy' || !b.faction || b.faction === a.faction) continue;
          if (b.isMinion() || b.throngWild || (b.tier ?? 0) !== aTier) continue;
          if (isDormant(b) || isProtectedDormantActor(b)) continue;
          const bdx = b.pos.x - a.pos.x, bdy = b.pos.y - a.pos.y;
          const bd2 = bdx * bdx + bdy * bdy;
          if (bd2 >= rivalD2) continue;
          if (!areEnemyFactionsHostile(a, b, isTwilight)) continue;
          rivalD2 = bd2;
          rival = b;
        }
      }

      if (rival) {
        const rDist = Math.sqrt(rivalD2);
        if (hd2 < nearbyClashDist2) nearbyClashDist2 = hd2;
        if (rDist > a.radius + rival.radius + 26) {
          const step = Math.min(rDist - (a.radius + rival.radius + 18), spd * 0.72 * stepDt);
          const rawDir = plane.walk.pathStep(a.pos, rival.pos);
          const dir = (rawDir && (rawDir.x !== 0 || rawDir.y !== 0))
            ? rawDir
            : vec((rival.pos.x - a.pos.x) / Math.max(1, rDist), (rival.pos.y - a.pos.y) / Math.max(1, rDist));
          const nx = a.pos.x + dir.x * step, ny = a.pos.y + dir.y * step;
          if (plane.walk.isWalkable(nx, ny)) {
            a.pos.x = nx;
            a.pos.y = ny;
            a.facing = Math.atan2(dir.y, dir.x);
            trailWormSegments(a);
            continue;
          }
          if (plane.walk.isWalkable(nx, a.pos.y)) {
            a.pos.x = nx;
            a.facing = dir.x >= 0 ? 0 : Math.PI;
            trailWormSegments(a);
            continue;
          }
          if (plane.walk.isWalkable(a.pos.x, ny)) {
            a.pos.y = ny;
            a.facing = dir.y >= 0 ? Math.PI / 2 : -Math.PI / 2;
            trailWormSegments(a);
            continue;
          }
          // Completely walled off from rival: fall through to natural ambient patrol!
        } else {
          // Active melee skirmish footwork around rival so engaged combatants circle rather than freezing:
          const baseAng = angleTo(rival.pos, a.pos);
          const side = (a.id & 1) ? 1 : -1;
          const skirmStep = spd * 0.34 * stepDt;
          for (const sgn of [side, -side]) {
            const tang = baseAng + sgn * (Math.PI / 2);
            const nx = a.pos.x + Math.cos(tang) * skirmStep;
            const ny = a.pos.y + Math.sin(tang) * skirmStep;
            if (plane.walk.isWalkable(nx, ny)) {
              a.pos.x = nx;
              a.pos.y = ny;
              trailWormSegments(a);
              break;
            }
          }
          a.facing = angleTo(a.pos, rival.pos);
          if (a.aiCooldown <= 0) {
            a.aiCooldown = 1.15;
            const rivalRt = rival.homeRegionId ? plane.mounted.get(rival.homeRegionId) : undefined;
            const dmg = Math.max(2, (4 + a.level * 1.8) * (a.rarity && a.rarity !== 'normal' ? 1.45 : 1));
            const floorHp = this.isObjectiveProtectedFromBackgroundKill(rival, rivalRt)
              ? rival.maxLife() * 0.25
              : 0;
            rival.life = Math.max(floorHp, rival.life - dmg);
            if (rival.homeRegionId && plane.mounted.has(rival.homeRegionId)) {
              plane.mounted.get(rival.homeRegionId)!.dirty = true;
            }
            if (rival.life <= 0 && floorHp <= 0) {
              rival.dead = true;
              if (rival.partActors) {
                for (const p of rival.partActors) p.dead = true;
              }
              hadKilledFodder = true;
              notifySquadActorDeath(rival, this.world);
              this.world.affordanceBoard(plane.z).recordKillAftermath(
                rival,
                this.world,
                rival.homeRegionId ?? stash.activeRegionId,
              );
              this.creditCrossRegionKill(rival);
            }
          }
          continue;
        }
      }

      // LOD-1 biological drives (`hunger`, `fatigue`, `warmth`) + `TiledWalkField.pathStep` patrol:
      stepLod1OffPlanePatrol(this.world, a, plane.walk, this.offPlaneHomeAnchors, stepDt);
      trailWormSegments(a);
    }

    if (hadKilledFodder) {
      compactInPlace(actors, a => !a.dead);
    }

    // Subtle tactile world occurrence when a clash rumbles on `activeZ - 1` directly below (or `activeZ + 1` above):
    if (nearbyClashDist2 <= 320 * 320 && this.world.time - this.lastLivingEarthCueAt >= 14) {
      this.lastLivingEarthCueAt = this.world.time;
      this.world.shake = Math.max(this.world.shake, 0.42);
    }
  }

  private tickPrewarmedSliceEcosystem(job: PrewarmedLayeredSlice, stepDt: number): void {
    const slice = job.slice;
    if (!slice || !slice.actors.length) return;
    const ox = job.seat.originPx.x, oy = job.seat.originPx.y;
    const heroPos = this.world.player.pos;
    const liveR2 = 1800 * 1800;
    for (let i = 0; i < slice.actors.length; i++) {
      const a = slice.actors[i];
      if (a.dead || a.passive || a.team !== 'enemy' || a.anchoredImmobile || a.partLink) continue;
      const dx = a.pos.x - heroPos.x, dy = a.pos.y - heroPos.y;
      if (dx * dx + dy * dy > liveR2) continue;
      const spd = a.sheet.get('moveSpeed');
      if (spd <= 20) continue;
      let home = this.offPlaneHomeAnchors.get(a);
      if (!home) {
        home = vec(a.pos.x, a.pos.y);
        this.offPlaneHomeAnchors.set(a, home);
      }
      let phase = (this.offPlaneWanderPhase.get(a) ?? (((a.id * 2654435761) >>> 0) % 628 / 100)) + stepDt * 0.42;
      this.offPlaneWanderPhase.set(a, phase);
      const goalX = home.x + Math.cos(phase) * 64;
      const goalY = home.y + Math.sin(phase * 0.81) * 64;
      const gdx = goalX - a.pos.x, gdy = goalY - a.pos.y;
      const gd = Math.hypot(gdx, gdy);
      if (gd > 10) {
        const step = Math.min(gd, spd * 0.34 * stepDt);
        const nx = a.pos.x + (gdx / gd) * step;
        const ny = a.pos.y + (gdy / gd) * step;
        if (slice.walk.isWalkable(nx - ox, ny - oy)) {
          a.pos.x = nx;
          a.pos.y = ny;
          a.facing = Math.atan2(gdy, gdx);
        }
      }
    }
  }
}
