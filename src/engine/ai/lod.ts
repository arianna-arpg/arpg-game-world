// ---------------------------------------------------------------------------
// THREE-LOD SEAMLESS COGNITIVE SIMULATION — `src/engine/ai/lod.ts`
//
// Unifies full-world autonomy across three tightly budgeted simulation rings:
//   - LOD 0 (60 Hz): Active on-screen / engaged actors running full `updateAI`.
//   - LOD 1 (2–4 Hz): Mounted off-screen surface regions and `±1` adjacent
//     Z-strata running coarse homeostatic drives, spatial affordance steps,
//     and real walk-grid navigation (replacing purely decorative sine-wave
//     pacing on adjacent Z-planes while strictly honoring `isProtectedDormantActor`).
//   - LOD 2 (0.2 Hz): Unmounted regional ecological & civic ledgers
//     (`preyAbundance`, `predatorHunger`, `carrionDensity`, `stockpile`,
//     `siegePressure`) advancing `SettlementManager` entrenchment and Stage-4
//     Bastion siege pressure across the entire charted continent!
// ---------------------------------------------------------------------------

import { clamp, dist, vec, type Vec2 } from '../../core/math';
import { settlementDoctrineForFaction } from '../../data/settlementDoctrines';
import { START_ZONE } from '../../data/zones';
import type { TiledWalkField } from '../../world/tiledWalk';
import type { Actor } from '../actor';
import { isProtectedDormantActor } from '../diplomacy';
import { isDormant } from '../ai';
import type { Doodad } from '../levelgen';
import type { World } from '../world';
import { tickInstinctDrives } from './instinct';
import { resolveCognitiveProfile } from './profiles';

export interface RegionalEcologyLedger {
  regionId: string;
  preyAbundance: number;     // 0..1
  predatorHunger: number;    // 0..1
  carrionDensity: number;    // 0..1
  siegePressure: number;     // 0..1
  lastSimAt: number;
}

export const AI_LOD_CFG = {
  lod1StepSec: 0.35,         // ~2.85 Hz coarse off-plane / distant autonomy
  lod2StepSec: 5.0,          // 0.2 Hz continent-scale regional ledger tick
  lod1MaxActorsPerSlice: 28,
  offPlaneCombatDpsScale: 0.28,
} as const;

const WORLD_ECOLOGY = new WeakMap<World, {
  lastLod2At: number;
  sliceCursor: number;
  ledgers: Map<string, RegionalEcologyLedger>;
}>();

function ecologyStateOf(world: World) {
  let st = WORLD_ECOLOGY.get(world);
  if (!st) {
    st = { lastLod2At: -999, sliceCursor: 0, ledgers: new Map() };
    WORLD_ECOLOGY.set(world, st);
  }
  return st;
}

export function regionalEcologyOf(world: World, regionId: string): RegionalEcologyLedger {
  const st = ecologyStateOf(world);
  let row = st.ledgers.get(regionId);
  if (!row) {
    row = {
      regionId,
      preyAbundance: 0.65,
      predatorHunger: 0.38,
      carrionDensity: 0.12,
      siegePressure: 0,
      lastSimAt: world.time,
    };
    st.ledgers.set(regionId, row);
  }
  return row;
}

/** Single-actor LOD-1 (~3 Hz) biological drive + `TiledWalkField.pathStep`
 *  patrol/orbit step used inside `SeamlessCoordinator.tickAdjacentPlaneEcosystem`
 *  (preserving `SeamlessCoordinator`'s doorway pursuit tickets, reachability
 *  gates, objective-protection floors, and cross-region kill credits). */
export function stepLod1OffPlanePatrol(
  world: World,
  a: Actor,
  walk: TiledWalkField,
  homeAnchors: WeakMap<Actor, Vec2>,
  stepDt: number,
): void {
  if (isDormant(a) || isProtectedDormantActor(a)) return;
  const profile = resolveCognitiveProfile(a);
  tickInstinctDrives(a, world, profile, stepDt);

  let home = homeAnchors.get(a);
  if (!home) {
    home = a.aiAnchor ? vec(a.aiAnchor.x, a.aiAnchor.y) : vec(a.pos.x, a.pos.y);
    homeAnchors.set(a, home);
  }

  let goal: Vec2;
  let pace = 0.36;
  if (a.patrolRoute && a.patrolRoute.length >= 2) {
    const pIdx = a.patrolIdx ?? 0;
    const node = a.patrolRoute[pIdx];
    if (dist(a.pos, node) <= 44) {
      a.patrolIdx = (pIdx + 1) % a.patrolRoute.length;
    }
    goal = a.patrolRoute[a.patrolIdx ?? 0];
    pace = 0.52;
  } else {
    const basePhase = ((a.id * 1.6180339 + world.time * 0.20) % 1) * Math.PI * 2;
    const orbitR = profile.tier === 'radiant' ? 74 : 84;
    goal = vec(home.x + Math.cos(basePhase) * orbitR, home.y + Math.sin(basePhase) * orbitR);
    if (!walk.isWalkable(goal.x, goal.y)) {
      for (const off of [Math.PI * 0.5, -Math.PI * 0.5, Math.PI, Math.PI * 0.75, -Math.PI * 0.75]) {
        const ph = basePhase + off;
        const gx = home.x + Math.cos(ph) * orbitR;
        const gy = home.y + Math.sin(ph) * orbitR;
        if (walk.isWalkable(gx, gy)) {
          goal.x = gx;
          goal.y = gy;
          break;
        }
      }
      if (!walk.isWalkable(goal.x, goal.y)) {
        goal = walk.snapToWalkable(goal);
      }
    }
  }

  const dGoal = dist(a.pos, goal);
  if (dGoal <= 12) return;

  let dirX = (goal.x - a.pos.x) / dGoal;
  let dirY = (goal.y - a.pos.y) / dGoal;
  if (!walk.lineWalkable(a.pos, goal)) {
    const stepDir = walk.pathStep(a.pos, goal);
    if (stepDir && (stepDir.x !== 0 || stepDir.y !== 0)) {
      dirX = stepDir.x;
      dirY = stepDir.y;
    }
  }

  const spd = Math.max(40, a.sheet.get('moveSpeed'));
  const step = Math.min(dGoal, spd * pace * stepDt);
  const nx = a.pos.x + dirX * step;
  const ny = a.pos.y + dirY * step;
  if (walk.isWalkable(nx, ny)) {
    a.pos.x = nx;
    a.pos.y = ny;
    a.facing = Math.atan2(dirY, dirX);
  } else if (walk.isWalkable(nx, a.pos.y)) {
    a.pos.x = nx;
    a.facing = dirX >= 0 ? 0 : Math.PI;
  } else if (walk.isWalkable(a.pos.x, ny)) {
    a.pos.y = ny;
    a.facing = dirY >= 0 ? Math.PI / 2 : -Math.PI / 2;
  }
}

/** Tick LOD 2 (0.2 Hz) continent-scale ecological & civic ledgers across all
 *  charted surface regions:
 *  - Updates `preyAbundance`, `predatorHunger`, and `carrionDensity` homeostasis.
 *  - Advances unmounted `SettlementManager` faction entrenchment (Stage 1 -> 4).
 *  - Applies unchecked Stage-4 hostile Siege Host pressure against adjacent
 *    `BastionSite`s (including Lastlight when surrounded by unchecked apex warcamps!). */
export function tickLod2WorldLedgers(world: World): void {
  if (world.scene) return;
  if (!world.seamlessSurfaceActive
    && (world.inCave || !world.zoneMap[world.zone?.id ?? ''] || !!world.zone?.special || (world.zone?.dimension ?? 'surface') !== 'surface')) {
    return;
  }
  const st = ecologyStateOf(world);
  if (world.time - st.lastLod2At < AI_LOD_CFG.lod2StepSec) return;
  const dt = st.lastLod2At < 0 ? AI_LOD_CFG.lod2StepSec : Math.min(15, world.time - st.lastLod2At);
  st.lastLod2At = world.time;

  const factionField = world.sim?.faction;
  const settlements = world.settlements;
  const bastions = world.bastions;

  for (const z of Object.values(world.zoneMap)) {
    if ((z.dimension ?? 'surface') !== 'surface' || z.special) continue;
    const eco = regionalEcologyOf(world, z.id);
    eco.lastSimAt = world.time;

    // 1. Ecological Lotka-Volterra-lite homeostasis:
    const preyGrowth = 0.012 * (1 - eco.preyAbundance) - 0.016 * eco.predatorHunger * eco.preyAbundance;
    const hungerDrift = 0.010 - 0.018 * eco.preyAbundance;
    eco.preyAbundance = clamp(eco.preyAbundance + preyGrowth * dt, 0.1, 1.0);
    eco.predatorHunger = clamp(eco.predatorHunger + hungerDrift * dt, 0.1, 1.0);
    eco.carrionDensity = clamp(
      eco.carrionDensity * (1 - 0.03 * dt) + 0.015 * eco.predatorHunger * eco.preyAbundance * dt,
      0,
      1,
    );

    const isMounted = world.seamlessSurfaceActive && world.seamless
      ? world.seamless.isMounted(z.id)
      : world.zone?.id === z.id;

    // 2. Unmounted LOD-2 civic entrenchment: dominant faction builds up camp works over time.
    if (!isMounted && z.id !== START_ZONE && z.objective.kind !== 'safe' && factionField) {
      const owner = factionField.owner(z.id);
      if (owner.faction && owner.power >= 52) {
        const gain = ((owner.power - 45) / 55) * 0.22 * (dt / AI_LOD_CFG.lod2StepSec);
        settlements.advanceOfflineRegionLedger(z.id, owner.faction, owner.power, gain, world);
      }
    }

    // 3. Stage-4 Apex Siege Hosts exert ward pressure on neighboring `BastionSite`s!
    const regionSites = settlements.sitesInRegion(z.id);
    for (let si = 0; si < regionSites.length; si++) {
      const site = regionSites[si];
      if (site.stage < 4) continue;
      const doc = settlementDoctrineForFaction(site.faction);
      if (!doc?.canMusterSiegeHost) continue;

      for (let ei = 0; ei < z.exits.length; ei++) {
        const nbId = z.exits[ei].to;
        if (!nbId || nbId === '?') continue;
        const targetBastion = bastions.forRegion(nbId);
        if (targetBastion && targetBastion.ownerFaction !== site.faction) {
          const nbEco = regionalEcologyOf(world, nbId);
          nbEco.siegePressure = clamp(nbEco.siegePressure + 0.18, 0, 1);
          bastions.applySiegePressure(nbId, 3.2 * (dt / AI_LOD_CFG.lod2StepSec), site.faction, world);
        }
      }
    }
  }
}

/** Deterministic reconciliation hook invoked whenever a zone loads or mounts onto
 *  the Seamless plane: indexes natural prop affordances, materializes all
 *  settlement works & `z = -1` warren entrances in `regionId`, and syncs any
 *  `BastionSite` ward-pylons! */
export function reconcileMountedRegionAutonomy(
  world: World,
  regionId: string,
  doodads: readonly Doodad[],
): void {
  const board = world.affordanceBoard();
  board.syncRegionDoodads(regionId, doodads, world.time);

  const sites = world.settlements.sitesInRegion(regionId);
  for (let i = 0; i < sites.length; i++) {
    world.settlements.materializeSiteInWorld(sites[i], world);
  }

  if (regionId === START_ZONE) {
    world.bastions.ensureLastlightBastion(world);
  } else {
    const bastion = world.bastions.forRegion(regionId);
    if (bastion) {
      board.register({
        sourceKey: `${bastion.id}:hearth_pylon`,
        kind: 'ward_pylon',
        pos: bastion.hearthPos,
        regionId,
        faction: bastion.ownerFaction,
        radius: 28,
        capacity: 3,
        charges: 99,
        maxCharges: 99,
        createdAt: world.time,
      });
    }
  }
}
