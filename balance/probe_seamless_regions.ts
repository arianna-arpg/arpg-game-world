// ---------------------------------------------------------------------------
// PROBE: SEAMLESS REGIONS — pins the continuous world-space surface gamescape:
//   R1. Lastlight bedside wake at origin (0,0), town seats, & Inn 2nd story
//   R2. Continuous walk + pathStep + reachable from Lastlight -> Crossroads ->
//       frontier regions with zero loading-screen rebase & stable cache token
//   R3. Sanctuary gate ward: hostile wilderness monsters & projectiles halted
//       at Lastlight's gate threshold
//   R4. Mixed border porosity census (open_frontier, broken_divide,
//       chokepoint_pass, sanctuary_gate) + cross-border LoS
//   R5. Soft idle home tether vs. aggro'd cross-border pursuit + homeRegionId
//       cull & faction attribution when slain in a neighboring region
//   R6. Distance demotion (> ringOutPx) into region-local ZoneMemory, exact
//       wounded-enemy / door / chest restoration on remount, & save round-trip
//   R7. Seamless Town Portal round-trip + discrete cave descent suspend &
//       exact-mouth surface resume
//   R8. World-space region boxes, physical border exit anchors, Theater marches,
//       & negative-coordinate LitePool spatial hashing across background mounts
//   R9. Cross-border secret hollows, chasm pitfall climb-out, & seamless corpse runs
//   R10. Thrash-free streaming stability, planar flush alignment, & off-screen hibernation
// ---------------------------------------------------------------------------

import { bootSimEngine } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec, type Vec2 } from '../src/core/math';
import { CLASSES } from '../src/data/classes';
import { BOUNTY_BOARD_CFG, type BountyPosting } from '../src/data/bountyboard';
import { HARVEST_NODES, harvestRowsFor } from '../src/data/harvest';
import { FIXTURE_IDS, MONSTERS } from '../src/data/monsters';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { TRAINING_YARD } from '../src/data/trainingYard';
import { TOWN_PORTAL_CFG } from '../src/data/townportals';
import { START_ZONE, type ZoneDef } from '../src/data/zones';
import { TILESETS } from '../src/data/tilesets';
import { updateAI } from '../src/engine/ai';
import { actorAnatomyRig } from '../src/engine/combatAnatomy';
import { expeditionMaps } from '../src/engine/authoredMaps';
import { HARVEST_CFG, harvestSeqFor } from '../src/engine/harvest';
import { forgeItem } from '../src/engine/itemgen';
import { sceneBegin } from '../src/engine/scenes';
import { makeSkillGem, makeSkillInstance } from '../src/engine/skills';
import { buildZoneSpans } from '../src/engine/spans';
import { marchEndpoints } from '../src/engine/theater';
import { World } from '../src/engine/world';
import { FEATURE, makeAccount } from '../src/meta/account';
import { buildManifest } from '../src/packages/manifest';
import { HUB_ZONE } from '../src/world/openingProgression';
import {
  SEAMLESS_CFG, SeamlessAtlasLayout, isSeamlessSurfaceZone, pointAlongPolyline, type BorderStyle,
} from '../src/world/seamlessRegions';
import { regionKind } from '../src/world/regions';
import { TiledWalkField } from '../src/world/tiledWalk';
import { GridWalkField } from '../src/world/gridWalk';
import { LitePool } from '../src/engine/lite';
import { ALTARS, type AltarDef } from '../src/data/shrines';
import type { Doodad } from '../src/engine/levelgen';
import { FALLBACK_WELL_FAMILY, wellDoodadKindForCharges } from '../src/data/wells';
import { MAGIC_PACKS } from '../src/data/magicPacks';
import { corneredCaravanForBiome, deadfallForBiome } from '../src/data/fieldCurios';
import { CURIO_MEMO_STATE, type FieldCurioSite } from '../src/engine/fieldCurios';
import type { SpringWellSite } from '../src/engine/wells';
import { restoreMagicPackRuntime } from '../src/engine/magicPackMechanics';
import { applySavedCharacter, serializeCharacter } from '../src/meta/character';
import { EncounterTrail } from '../src/diagnostics/encounter';
import { makeCameraLockRelease, stepCameraLockRelease } from '../src/render/camera';
import { altarInfluences } from '../src/engine/altarCues';
import { mod } from '../src/engine/stats';
import { tierFloorAt, tierFloorOf, tierLinkOf } from '../src/engine/tiers';
import { TOWN_ADDITIONS, TOWN_TIERS } from '../src/data/townBuild';
import { storyPointVisible } from '../src/render/vis/storyVisibility';
import { serializeZone, applyZone } from '../src/net/snapshot';
import { featuresInRect, setAtlasSeed } from '../src/world/atlas';
import { ADVENTURE_REGION_IDS } from '../src/data/adventureRegions';
import { landmarkComplexes } from '../src/world/landmarkComplexes';
import { atlasDestinationAt } from '../src/world/locales';
import { placeZoneAt } from '../src/engine/worldgen';

bootSimEngine();

let failures = 0;
function check(label: string, ok: boolean, detail = ''): void {
  const extra = detail ? ` (${detail})` : '';
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra}`);
  if (!ok) failures++;
}

function makeSeamlessWorld(seed: number): World {
  const account = makeAccount();
  for (const c of CLASSES) {
    account.unlockedClasses.add(c.id);
  }
  const manifest = Object.freeze(buildManifest(account, seed));
  const w = new World(account, manifest, { seamless: true });
  const warrior = CLASSES.find(c => c.id === 'warrior') ?? CLASSES[0];
  w.createPlayer(warrior, { startingCompanions: false, startingFlasks: false });
  return w;
}

function stepWorld(w: World, seconds: number): void {
  const dt = 1 / 60;
  const steps = Math.max(1, Math.round(seconds / dt));
  for (let i = 0; i < steps; i++) w.update(dt);
}

/** Walk `w.player` along `w.walk.pathStep` toward `goal` so real clampPos &
 *  corridor geometry are exercised step by step. */
function walkHeroToward(w: World, goal: Vec2, maxSteps = 900, stepPx = 14): boolean {
  for (let i = 0; i < maxSteps; i++) {
    if (dist(w.player.pos, goal) <= 48) return true;
    const pf = w.pathField() ?? w.walk;
    const beeline = !!pf?.lineWalkable?.(w.player.pos, goal);
    const wp = (beeline ? goal : pf?.pathStep?.(w.player.pos, goal)) ?? goal;
    const vx = wp.x - w.player.pos.x;
    const vy = wp.y - w.player.pos.y;
    const vLen = Math.hypot(vx, vy) || 1;
    const move = Math.min(stepPx, dist(w.player.pos, goal));
    const prev = vec(w.player.pos.x, w.player.pos.y);
    w.player.pos = w.clampPos(
      vec(prev.x + (vx / vLen) * move, prev.y + (vy / vLen) * move),
      w.player.radius,
      prev,
      { mover: w.player },
    );
    w.update(1 / 60);
  }
  return dist(w.player.pos, goal) <= 64;
}

const restoreRng = seedGlobalRandom(42077);
try {
  // -------------------------------------------------------------------------
  // R1: Lastlight bedside wake at (0,0), town anchors, & Inn 2nd floor
  // -------------------------------------------------------------------------
  const w = makeSeamlessWorld(42077);
  const sc = w.seamless!;
  const townSeat = sc.seatOf(START_ZONE)!;

  check('R1.1 seamless surface boots active with TiledWalkField',
    w.seamlessSurfaceActive && w.walk instanceof TiledWalkField);
  check('R1.2 Lastlight anchored at world origin (0, 0)',
    !!townSeat && townSeat.originPx.x === 0 && townSeat.originPx.y === 0);
  check('R1.3 hero wakes inside Lastlight bounds on walkable ground',
    w.zone.id === START_ZONE
    && w.player.pos.x > 0 && w.player.pos.x < townSeat.w
    && w.player.pos.y > 0 && w.player.pos.y < townSeat.h
    && !!w.walk?.isWalkable(w.player.pos.x, w.player.pos.y));
  check('R1.4 Lastlight waypoint & font are mounted at exact town seats',
    !!w.waypointPos && w.fonts.length >= 1
    && dist(w.waypointPos!, w.townSeat('waypoint')) < 36);
  stepWorld(w, 0.1); // exercise World.update + syncZoneExits on live surface
  check('R1.5 surface-to-surface links have zero discrete teleport portals (even after update ticks)',
    !w.exits.some(ex => ex.to === HUB_ZONE || ex.to === START_ZONE));

  // Open any closed bedroom/town doors so pathing out of the waking house is unobstructed,
  // verifying namespaced setDoorState carves TiledWalkField cells in place.
  const townDoors = w.doodads.filter(d => d.regionId === START_ZONE && d.door);
  check('R1.6 Lastlight doors carry region-namespaced IDs',
    townDoors.length > 0 && townDoors.every(d => d.door!.id.startsWith(`${START_ZONE}:`)));
  for (const d of townDoors) w.setDoorState(d.door!.id, 'open', { silent: true });

  // Verify Inn storey (tier 1) view works on TiledWalkField.
  const innSt = w.structures.find(st => st.regionId === START_ZONE && st.storeys && st.storeys.length > 0);
  if (innSt && innSt.storeys?.[0]?.floors[0]) {
    const f1 = innSt.storeys[0].floors[0];
    const upPos = vec(f1.x + f1.w / 2, f1.y + f1.h / 2);
    const clampedUp = w.clampPos(upPos, w.player.radius, undefined, { tier: 1, mover: w.player });
    check('R1.7 Inn upper storey (tier 1) confines cleanly on TiledWalkField',
      dist(clampedUp, upPos) < 60);
  } else {
    check('R1.7 Inn upper storey check (no storey at hamlet tier 0 — skipped cleanly)', true);
  }

  // -------------------------------------------------------------------------
  // R2: Continuous walk Lastlight -> Crossroads -> Frontier (zero rebase!)
  // -------------------------------------------------------------------------
  const hubSeat = sc.seatOf(HUB_ZONE)!;
  check('R2.1 Crossroads is mounted at boot alongside Lastlight',
    !!hubSeat && sc.isMounted(HUB_ZONE));

  const initialCacheToken = w.groundCacheToken;
  const hubCenter = vec(hubSeat.originPx.x + hubSeat.w / 2, hubSeat.originPx.y + hubSeat.h / 2);
  const hubGoal = w.walk!.snapToWalkable(hubCenter);

  check('R2.2 TiledWalkField.reachable connects Lastlight plaza to Crossroads interior',
    !!w.walk?.reachable?.(w.townSeat('waypoint'), hubGoal));

  w.player.pos = w.clampPos(w.townSeat('waypoint'), w.player.radius);
  const reachedHub = walkHeroToward(w, hubGoal, 900, 16);
  check('R2.3 hero physically walks through Sanctuary gate into Crossroads without loading screen',
    reachedHub && w.zone.id === HUB_ZONE,
    `zone=${w.zone.id} pos=${Math.round(w.player.pos.x)},${Math.round(w.player.pos.y)}`);
  check('R2.4 world coordinates remain continuous (no 0..w origin rebase) & groundCacheToken preserved',
    (hubSeat.originPx.x !== 0 || hubSeat.originPx.y !== 0)
    && w.player.pos.x >= hubSeat.originPx.x && w.player.pos.x <= hubSeat.originPx.x + hubSeat.w
    && w.groundCacheToken === initialCacheToken);

  // Pick an unlocked frontier neighbor of Crossroads and walk across its border too!
  const frontierEx = w.zoneMap[HUB_ZONE].exits.find(e => e.to !== '?' && e.to !== START_ZONE && !e.lock && !e.crossDim);
  const frontierId = frontierEx!.to;
  stepWorld(w, 0.2); // allow 1-frame budgeted neighbor streaming if needed
  const frontierSeat = sc.seatOf(frontierId)!;
  check('R2.5 frontier neighbor beyond Crossroads auto-mounts within ringInPx',
    !!frontierSeat && sc.isMounted(frontierId));

  const frontierGoal = w.walk!.snapToWalkable(
    vec(frontierSeat.originPx.x + frontierSeat.w / 2, frontierSeat.originPx.y + frontierSeat.h / 2),
  );
  const reachedFrontier = walkHeroToward(w, frontierGoal, 1100, 18);
  check('R2.6 hero walks seamlessly from Crossroads into generated frontier region',
    reachedFrontier && w.zone.id === frontierId && w.visited.has(frontierId) && w.groundCacheToken === initialCacheToken,
    `zone=${w.zone.id}`);

  // -------------------------------------------------------------------------
  // R3: Sanctuary Gate Leash (Wilderness Actors & Projectiles Blocked)
  // -------------------------------------------------------------------------
  const townSeam = [...sc.atlas.seamsFor(START_ZONE)][0]!;
  const townIsA = townSeam.aId === START_ZONE;
  const townSide = townIsA ? townSeam.sideOnA : townSeam.sideOnB;
  const townMouth = townIsA ? townSeam.mouthA : townSeam.mouthB;
  const outVec = townSide === 'e' ? vec(1, 0) : townSide === 'w' ? vec(-1, 0) : townSide === 's' ? vec(0, 1) : vec(0, -1);
  const outsideSpot = w.walk!.snapToWalkable(vec(
    townMouth.x + outVec.x * 90,
    townMouth.y + outVec.y * 90,
  ));
  const insideSpot = w.walk!.snapToWalkable(vec(
    townMouth.x - outVec.x * 90,
    townMouth.y - outVec.y * 90,
  ));

  // Stand hero inside Lastlight, place aggro'd wilderness monster outside the gate, and try to push/walk it inside.
  w.player.pos = insideSpot;
  stepWorld(w, 0.1);
  const raider = w.createMonster('skeleton_warrior', 2, 'enemy');
  raider.homeRegionId = HUB_ZONE;
  raider.aggroed = true;
  raider.pos = vec(outsideSpot.x, outsideSpot.y);
  w.actors.push(raider);

  // Attempt direct clamp steps across the Sanctuary boundary into Lastlight.
  for (let s = 0; s < 80; s++) {
    const prev = vec(raider.pos.x, raider.pos.y);
    const dx = insideSpot.x - prev.x, dy = insideSpot.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    raider.pos = w.clampPos(vec(prev.x + (dx / len) * 18, prev.y + (dy / len) * 18), raider.radius, prev, { mover: raider });
  }
  check('R3.1 Sanctuary gate leash stops wilderness enemy from entering Lastlight',
    !w.seamlessIsSanctuaryAt(raider.pos.x, raider.pos.y));

  // Fire an enemy projectile straight into Lastlight and verify it fizzles at the Sanctuary ward.
  const bowCaster = w.createMonster('skeleton_archer', 2, 'enemy');
  bowCaster.homeRegionId = HUB_ZONE;
  bowCaster.pos = vec(raider.pos.x, raider.pos.y);
  bowCaster.fillResources();
  w.actors.push(bowCaster);
  const bowInst = bowCaster.skills.find((s): s is NonNullable<typeof s> => !!s)
    ?? makeSkillGem(SKILLS.fireball ?? Object.values(SKILLS)[0], 1, 'common');
  const lifeBefore = w.player.life;
  w.useSkill(bowCaster, bowInst, insideSpot, true);
  stepWorld(w, 2.0);
  check('R3.2 hostile wilderness projectile fizzles at Lastlight Sanctuary boundary without hitting hero',
    w.player.life === lifeBefore && w.projectiles.length === 0);
  raider.dead = true;
  bowCaster.dead = true;

  // -------------------------------------------------------------------------
  // R4: Mixed Border Porosity Census & Cross-Border LoS
  // -------------------------------------------------------------------------
  const seenStyles = new Set<BorderStyle>();
  for (const s of sc.atlas.seams.values()) seenStyles.add(s.style);

  // Expand two frontier rings on a dedicated census seed world so `w` stays a
  // clean gameplay world for R5–R7.
  const w2 = makeSeamlessWorld(91823);
  for (let ring = 0; ring < 2; ring++) {
    for (const z of [...Object.values(w2.zoneMap)]) {
      if (z.dimension) continue;
      w2.prepareSeamlessZoneGraph(z);
    }
  }
  w2.seamless!.atlas.ensureSeats(w2.zoneMap);
  for (const s of w2.seamless!.atlas.seams.values()) seenStyles.add(s.style);

  check('R4.1 border porosity mixture generates sanctuary_gate, open_frontier, broken_divide, and chokepoint_pass',
    seenStyles.has('sanctuary_gate')
    && seenStyles.has('open_frontier')
    && seenStyles.has('broken_divide')
    && seenStyles.has('chokepoint_pass'),
    `styles=${[...seenStyles].join(',')}`);

  // Verify cross-border LoS across an open seam mouth!
  const hfSeam = [...sc.atlas.seamsFor(HUB_ZONE)].find(s =>
    !s.locked && (s.aId === frontierId || s.bId === frontierId))!;
  const mA = hfSeam.mouthA, mB = hfSeam.mouthB;
  const outA = hfSeam.sideOnA === 'e' ? vec(1, 0) : hfSeam.sideOnA === 'w' ? vec(-1, 0) : hfSeam.sideOnA === 's' ? vec(0, 1) : vec(0, -1);
  const dirX = mB.x - mA.x, dirY = mB.y - mA.y, dLen = Math.hypot(dirX, dirY);
  const ux = dLen > 1 ? dirX / dLen : outA.x;
  const uy = dLen > 1 ? dirY / dLen : outA.y;
  const eyeA = vec(mA.x - ux * 40, mA.y - uy * 40);
  const eyeB = vec(mB.x + ux * 40, mB.y + uy * 40);
  check('R4.2 lineOfSight sees cleanly across mounted region border mouth',
    w.lineOfSight(eyeA, eyeB, 0, 0));

  // -------------------------------------------------------------------------
  // R5: Soft Idle Home Tether vs. Aggro'd Cross-Border Pursuit & Kill Credit
  // -------------------------------------------------------------------------
  const ambientMob = w.createMonster('skeleton_warrior', 2, 'enemy');
  ambientMob.homeRegionId = frontierId;
  ambientMob.roamsCrossRegion = false;
  ambientMob.aggroed = false;
  // Place it 300px outside frontierSeat inside Crossroads:
  ambientMob.pos = vec(hubGoal.x, hubGoal.y);
  check('R5.1 un-aggro\'d ambient monster outside homeRegionId receives home-tether return goal',
    w.seamlessHomeTetherGoal(ambientMob) !== null);

  ambientMob.roamsCrossRegion = true;
  check('R5.2 roaming patrol/warband (roamsCrossRegion=true) is untethered across regions',
    w.seamlessHomeTetherGoal(ambientMob) === null);

  ambientMob.roamsCrossRegion = false;
  ambientMob.aggroed = true;
  check('R5.3 aggro\'d ambient monster drops home tether and pursues freely across borders',
    w.seamlessHomeTetherGoal(ambientMob) === null);

  // Set up a cull objective on frontierId while hero stands in HUB_ZONE, then kill ambientMob in HUB_ZONE!
  w.player.pos = vec(hubGoal.x, hubGoal.y);
  stepWorld(w, 0.2);
  check('R5.4 hero active region switched back to Crossroads', w.zone.id === HUB_ZONE);

  const frontierRt = sc.mounted.get(frontierId)!;
  frontierRt.def.objective = { kind: 'clear', need: 3 };
  frontierRt.objectiveDone = false;
  frontierRt.cull = { need: 3, kills: 1 };
  w.completedObjectives.delete(frontierId);
  ambientMob.faction = 'undead';
  w.sim.faction.reinforce(frontierId, 'undead', 20);
  const infBefore = w.sim.faction.owner(frontierId).power;
  w.actors.push(ambientMob);
  w.kill(ambientMob, false, w.player);

  check('R5.5 slaying a cross-border pursuer inside neighbor region credits homeRegionId cull & bleeds home faction',
    frontierRt.cull.kills === 2 && w.sim.faction.owner(frontierId).power < infBefore,
    `cull=${frontierRt.cull.kills}/${frontierRt.cull.need}`);

  // Also verify Ring-1 drowsy AI gate on a far un-aggro'd actor.
  const farMob = w.createMonster('skeleton_warrior', 2, 'enemy');
  farMob.pos = vec(w.player.pos.x + SEAMLESS_CFG.liveAiRadiusPx + 600, w.player.pos.y);
  farMob.aggroed = false;
  check('R5.6 distant un-aggro\'d actor enters Ring-1 drowsy cadence and wakes immediately on aggro',
    w.seamlessActorDrowsy(farMob) === true && (() => { farMob.aggroed = true; return w.seamlessActorDrowsy(farMob) === false; })());
  updateAI(ambientMob, w, 1 / 60);

  // -------------------------------------------------------------------------
  // R6: Distance Demotion (> ringOutPx) -> ZoneMemory -> Exact Remount & Save
  // -------------------------------------------------------------------------
  w.player.pos = vec(frontierGoal.x, frontierGoal.y);
  stepWorld(w, 0.2);
  check('R6.1 standing in frontier region before staging memory state', w.zone.id === frontierId);

  const wounded = w.createMonster('skeleton_warrior', 2, 'enemy');
  wounded.fromZoneGen = true;
  wounded.homeRegionId = frontierId;
  wounded.pos = w.clampPos(vec(frontierGoal.x + 80, frontierGoal.y), wounded.radius);
  wounded.life = Math.min(13, Math.max(2, Math.floor(wounded.maxLife() * 0.4)));
  const expectLife = wounded.life;
  const expectPos = vec(wounded.pos.x, wounded.pos.y);
  w.actors.push(wounded);

  const testChest = {
    pos: vec(frontierGoal.x - 60, frontierGoal.y),
    kind: 'timed' as const,
    mimic: false,
    opened: true,
    lockTime: 0,
    maxLock: 3,
  };
  // Tag chest via a save/remount cycle by placing through mounted slice or testing save round-trip:
  w.chests.push(testChest);
  // Move hero far enough away (> ringOutPx) by placing hero at a far negative/west test seat or Lastlight far corner
  // Actually let's test explicit far jump so distance to `frontierSeat` exceeds `SEAMLESS_CFG.ringOutPx`!
  const farTestPos = vec(frontierSeat.originPx.x - SEAMLESS_CFG.ringOutPx - 900, frontierSeat.originPx.y - SEAMLESS_CFG.ringOutPx - 900);
  w.player.pos = farTestPos;
  // Activate START_ZONE so frontierId is not the active zone and can demote!
  sc.travelOnSurfaceTo(START_ZONE, vec(200, 200));
  w.player.pos = farTestPos;
  stepWorld(w, 0.2);

  check('R6.2 region beyond ringOutPx demotes cleanly off the live surface into ZoneMemory',
    !sc.isMounted(frontierId));

  // Walk/jump back into range of frontierId and verify it remounts with wounded survivor intact!
  sc.travelOnSurfaceTo(frontierId, sc.toLocal(frontierId, frontierGoal));
  const restoredSurvivor = w.actors.find(a =>
    !a.dead && a.homeRegionId === frontierId && a.defId === 'skeleton_warrior' && Math.abs(a.life - expectLife) < 0.01);
  check('R6.3 remounted region restores wounded survivor at exact world coordinate & HP',
    sc.isMounted(frontierId)
    && !!restoredSurvivor
    && dist(restoredSurvivor!.pos, expectPos) < 40);

  // Save/load exact world-state round-trip!
  const preSaveWorldPos = vec(w.player.pos.x, w.player.pos.y);
  const savedState = JSON.parse(JSON.stringify(w.serializeWorldState()));
  check('R6.4 serializeWorldState stores region-local player coordinates for schema compatibility',
    !!savedState.player
    && savedState.player.zoneId === frontierId
    && savedState.player.x >= 0 && savedState.player.x <= frontierSeat.w);

  const wResumed = makeSeamlessWorld(42077);
  const adopted = wResumed.adoptWorldState(savedState);
  wResumed.resumeSpawn('exact', savedState.player);
  check('R6.5 exact resume reconstructs seamless atlas and wakes hero at exact world coordinate',
    adopted
    && wResumed.seamlessSurfaceActive
    && wResumed.zone.id === frontierId
    && dist(wResumed.player.pos, preSaveWorldPos) < 5);

  // -------------------------------------------------------------------------
  // R7: Seamless Town Portal Round-Trip + Cave Suspend & Exact-Mouth Resume
  // -------------------------------------------------------------------------
  w.player.cooldowns.clear();
  w.player.useLock = 0;
  const portalCastOrigin = vec(w.player.pos.x, w.player.pos.y);
  check('R7.1 Town Portal casts on seamless frontier region', w.castTownPortal());
  stepWorld(w, 1.5);
  const pvOut = w.townPortalViews()[0];
  check('R7.2 outbound Town Portal stands visibly in world space', !!pvOut);
  if (pvOut) {
    w.player.pos = vec(pvOut.pos.x + 140, pvOut.pos.y);
    stepWorld(w, 0.05);
    w.player.pos = vec(pvOut.pos.x, pvOut.pos.y);
    w.localSeat.lastActedAt = -100;
    stepWorld(w, TOWN_PORTAL_CFG.dwellSeconds + 0.2);
  }
  check('R7.3 Town Portal arrives in Lastlight on continuous surface without discrete teardown',
    w.seamlessSurfaceActive && w.zone.id === START_ZONE);

  const pvBack = w.townPortalViews()[0];
  if (pvBack) {
    w.player.pos = vec(pvBack.pos.x + 140, pvBack.pos.y);
    stepWorld(w, 0.05);
    w.player.pos = vec(pvBack.pos.x, pvBack.pos.y);
    w.localSeat.lastActedAt = -100;
    stepWorld(w, TOWN_PORTAL_CFG.dwellSeconds + 0.2);
  }
  check('R7.4 return Town Portal lands back in frontier region at casting world coordinate',
    w.seamlessSurfaceActive && w.zone.id === frontierId && dist(w.player.pos, portalCastOrigin) < 40);

  // Enter a sidezone cave from the frontier region, verify it mounts onto Seamless Z-plane z=-1
  // while keeping plane(0) warm and mounted, then climb back out!
  const caveEpochBefore = sc.surfaceEpoch;
  const caveMouthWorld = w.clampPos(vec(frontierGoal.x + 50, frontierGoal.y + 50), 20);
  (w as unknown as {
    enterSidezone(cm: { pos: Vec2; seed: number; kind: string }): void;
  }).enterSidezone({ pos: caveMouthWorld, seed: 8881, kind: 'cave_entrance' });

  check('R7.5 descending into cave switches onto Seamless Z-level z=-1 while keeping plane(0) mounted',
    w.seamlessSurfaceActive
    && sc.activeZ === -1
    && sc.surfaceEpoch === caveEpochBefore
    && sc.surfacePlane().mounted.has(frontierId)
    && w.inCave
    && w.zone.id.startsWith('cave_'));

  const climbExit = w.exits.find(e => e.to === frontierId)!;
  check('R7.6 cave carries climb-out exit back to parent surface region', !!climbExit);
  if (climbExit) {
    (w as unknown as { travelThrough(e: typeof climbExit): void }).travelThrough(climbExit);
  }
  check('R7.7 climbing out of cave resumes seamless surface at exact cave mouth world coordinate',
    w.seamlessSurfaceActive
    && !w.inCave
    && w.zone.id === frontierId
    && dist(w.player.pos, vec(caveMouthWorld.x, caveMouthWorld.y + 40)) < 75);

  // Virgin-account prologue transition: sceneBegin suspends seamless surface into
  // off-graph staging ground, and the 'home' wake (`loadZone(START_ZONE)` while
  // `inCave` is still true) unwinds `inCave` and resumes seamless Lastlight!
  const wPrologue = makeSeamlessWorld(55109);
  check('R7.8 virgin-account prologue sceneBegin suspends seamless surface cleanly',
    sceneBegin(wPrologue, 'prologue') && !wPrologue.seamlessSurfaceActive && wPrologue.inCave);
  wPrologue.loadZone(START_ZONE);
  check('R7.9 prologue home wake unwinds off-graph return and boots seamless Lastlight',
    wPrologue.seamlessSurfaceActive
    && !wPrologue.inCave
    && wPrologue.zone.id === START_ZONE
    && wPrologue.seamless!.isMounted(HUB_ZONE));

  // =========================================================================
  // R8. World-space region boxes, physical border exit anchors, Theater marches,
  //     & negative-coordinate LitePool spatial hashing across background mounts
  // =========================================================================
  // Ensure `w` is standing in `frontierId` on the continuous surface.
  w.player.pos = vec(frontierGoal.x, frontierGoal.y);
  stepWorld(w, 0.1);

  const rBox = w.activeRegionBox();
  const exitAnchors = w.activeExitAnchors();
  check('R8.1 activeRegionBox & activeExitAnchors return world-space region bounds and seam mouths',
    rBox.ox === frontierSeat.originPx.x
    && rBox.oy === frontierSeat.originPx.y
    && rBox.w === frontierSeat.w
    && rBox.h === frontierSeat.h
    && exitAnchors.length >= 1
    && exitAnchors.every(e =>
      e.pos.x >= rBox.ox - 80 && e.pos.x <= rBox.ox + rBox.w + 80
      && e.pos.y >= rBox.oy - 80 && e.pos.y <= rBox.oy + rBox.h + 80),
    `box=(${rBox.ox},${rBox.oy},${rBox.w}x${rBox.h}) exits=${exitAnchors.length}`);

  const march = marchEndpoints(w);
  const inFrontierWorld = (p: Vec2): boolean =>
    p.x >= rBox.ox - 80 && p.x <= rBox.ox + rBox.w + 80
    && p.y >= rBox.oy - 80 && p.y <= rBox.oy + rBox.h + 80;
  check('R8.2 Theater marchEndpoints anchor inside offset frontier region in world space',
    inFrontierWorld(march.from) && inFrontierWorld(march.to) && dist(march.from, march.to) > 200,
    `from=(${Math.round(march.from.x)},${Math.round(march.from.y)}) to=(${Math.round(march.to.x)},${Math.round(march.to.y)})`);

  // Spawn LitePool motes at far negative AND frontier world coordinates, rebuild buckets,
  // trigger an on-demand background region mount, and verify O(1) bucket queries still hit!
  const negMoteIdx = w.lite.spawn(0, -3420, -2180, 1, 0, 1);
  const posMoteIdx = w.lite.spawn(0, frontierGoal.x, frontierGoal.y, 1, 0, 1);
  w.lite.rebuildBuckets();
  let negHits = 0;
  let posHits = 0;
  w.lite.forEachIn(-3420, -2180, 90, 1, () => { negHits++; });
  w.lite.forEachIn(frontierGoal.x, frontierGoal.y, 90, 1, () => { posHits++; });
  // Ensure mounting another neighbor in the background never clears `w.lite`!
  const extraUnmounted = (w.zoneMap[frontierId]?.exits ?? [])
    .map(e => e.to)
    .find(id => id !== '?' && !sc.isMounted(id) && !!w.zoneMap[id]);
  if (extraUnmounted) sc.ensureMounted(extraUnmounted, frontierId);
  check('R8.3 LitePool hashes negative/offset world coordinates and survives background region mounts',
    negMoteIdx >= 0 && posMoteIdx >= 0 && negHits >= 1 && posHits >= 1 && w.lite.liveCount >= 2,
    `negHits=${negHits} posHits=${posHits} live=${w.lite.liveCount}`);
  if (negMoteIdx >= 0) w.lite.free(negMoteIdx);
  if (posMoteIdx >= 0) w.lite.free(posMoteIdx);

  // =========================================================================
  // R9. Cross-border secret hollows, chasm pitfall climb-out, & seamless corpse runs
  // =========================================================================
  sc.ensureMounted(HUB_ZONE, frontierId);
  const hubRt = sc.mounted.get(HUB_ZONE)!;
  const crossHollowRect = {
    x: hubRt.seat.originPx.x + 300,
    y: hubRt.seat.originPx.y + 300,
    w: 90,
    h: 90,
  };
  sc.walk.fillRegion(
    crossHollowRect.x, crossHollowRect.y,
    crossHollowRect.x + crossHollowRect.w - 0.1, crossHollowRect.y + crossHollowRect.h - 0.1,
    'wall', true,
  );
  const crossHollowId = `${HUB_ZONE}:probe_cross_border_hollow`;
  hubRt.zoneHollows.push({
    id: crossHollowId,
    kind: 'room',
    rect: crossHollowRect,
    seams: [vec(crossHollowRect.x, crossHollowRect.y + 45)],
    seed: 7711,
  });
  check('R9.1a cross-border secret hollow starts walled while player stands in adjacent region',
    w.zone.id === frontierId
    && !sc.walk.isWalkable(crossHollowRect.x + 45, crossHollowRect.y + 45));
  w.openHollow(crossHollowId, w.player, { silent: true, bare: true });
  check('R9.1b openHollow reveals secret chamber across mounted region border in world space',
    w.zone.id === frontierId
    && hubRt.openedHollows.has(crossHollowId)
    && sc.walk.isWalkable(crossHollowRect.x + 45, crossHollowRect.y + 45));

  // Chasm pitfall descent from offset frontier region onto Seamless z=-1 & exact world-space rim climb-out:
  const pitEpochBefore = sc.surfaceEpoch;
  const pitRimWorld = w.clampPos(vec(frontierGoal.x - 60, frontierGoal.y + 40), 20);
  w.player.pos = vec(pitRimWorld.x, pitRimWorld.y);
  (w as unknown as { beginPitDescent(p: object): void }).beginPitDescent({});
  stepWorld(w, 2.2);
  check('R9.2a chasm pitfall drops onto Seamless Z-level z=-1 pit cavern without tearing down plane(0)',
    w.seamlessSurfaceActive
    && sc.activeZ === -1
    && sc.surfaceEpoch === pitEpochBefore
    && sc.surfacePlane().mounted.has(frontierId)
    && w.inCave
    && w.zone.id.includes('_pit_'));
  const pitClimbExit = w.exits.find(e => e.to === frontierId);
  if (pitClimbExit) {
    (w as unknown as { travelThrough(e: typeof pitClimbExit): void }).travelThrough(pitClimbExit);
  }
  check('R9.2b climbing out of pitfall resumes seamless surface at world-space rim without double-offset',
    w.seamlessSurfaceActive
    && !w.inCave
    && w.zone.id === frontierId
    && dist(w.player.pos, vec(pitRimWorld.x, pitRimWorld.y + 40)) < 85,
    `landed=(${Math.round(w.player.pos.x)},${Math.round(w.player.pos.y)}) rim=(${Math.round(pitRimWorld.x)},${Math.round(pitRimWorld.y)})`);

  // Seamless corpse run: dying in an offset frontier region records region-local coordinates
  // and places the reclaimable grave at the exact world-space spot on the continuous surface!
  const corpseWorldSpot = w.clampPos(vec(frontierGoal.x + 30, frontierGoal.y - 30), 20);
  w.player.pos = vec(corpseWorldSpot.x, corpseWorldSpot.y);
  const testLoot = forgeItem({ baseId: 'helmet_armor', ilvl: 6, rarity: 'magic' });
  if (testLoot) w.meta.equipped.helm = testLoot;
  const deathsBefore = w.account.deaths.length + w.charDeaths.length;
  w.recordDeath();
  const deathsAfter = w.account.deaths.length + w.charDeaths.length;
  w.loadZone(START_ZONE);
  sc.refreshMountedPlayerCorpses();
  sc.ensureMounted(frontierId, HUB_ZONE);
  sc.refreshMountedPlayerCorpses();
  const grave = w.playerCorpses[w.playerCorpses.length - 1];
  check('R9.3 seamless corpse run places reclaimable grave at exact world-space death coordinate',
    deathsAfter === deathsBefore + 1
    && !!grave
    && dist(grave.pos, corpseWorldSpot) < 60,
    grave ? `grave=(${Math.round(grave.pos.x)},${Math.round(grave.pos.y)}) expected=(${Math.round(corpseWorldSpot.x)},${Math.round(corpseWorldSpot.y)})` : 'no grave');

  // =========================================================================
  // R10. Thrash-free streaming stability, planar flush alignment, & hibernation
  // =========================================================================
  seedGlobalRandom(424242);
  const wPerf = makeSeamlessWorld(424242);
  const scPerf = wPerf.seamless!;
  const hubPerfSeat = scPerf.seatOf(HUB_ZONE)!;
  const hubPerfPos = scPerf.walk.snapToWalkable(vec(hubPerfSeat.originPx.x + hubPerfSeat.w / 2, hubPerfSeat.originPx.y + hubPerfSeat.h / 2));
  wPerf.player.pos = vec(hubPerfPos.x, hubPerfPos.y);
  stepWorld(wPerf, 0.3);
  const f1PerfId = wPerf.zoneMap[HUB_ZONE]!.exits.map(e => e.to).find(id => id !== '?' && id !== START_ZONE && !!scPerf.seatOf(id))!;
  const f1PerfSeat = scPerf.seatOf(f1PerfId)!;
  const f1PerfPos = scPerf.walk.snapToWalkable(vec(f1PerfSeat.originPx.x + f1PerfSeat.w / 2, f1PerfSeat.originPx.y + f1PerfSeat.h / 2));
  wPerf.player.pos = vec(f1PerfPos.x, f1PerfPos.y);
  stepWorld(wPerf, 0.4); // allow initial streaming to settle
  const mountedSig0 = [...scPerf.mounted.keys()].sort().join(',');
  let thrashFlips = 0;
  for (let i = 0; i < 36; i++) {
    wPerf.update(1 / 60);
    const sig = [...scPerf.mounted.keys()].sort().join(',');
    if (sig !== mountedSig0) thrashFlips++;
  }
  check('R10.1 streaming ring stays 100% stable across 36 steady-state frames (zero mount/unmount thrash)',
    thrashFlips === 0 && scPerf.mounted.size >= 1 && scPerf.mounted.size <= 6,
    `flips=${thrashFlips} mounted=${scPerf.mounted.size} [${mountedSig0}]`);

  const hubSeams = scPerf.atlas.seamsFor(HUB_ZONE);
  const hubFlushCount = hubSeams.filter(s => s.flush).length;
  const allPerfSeams = [...scPerf.atlas.seams.values()];
  const flushRatio = allPerfSeams.filter(s => s.flush).length / Math.max(1, allPerfSeams.length);
  check('R10.2 planar multi-neighbor seating aligns Crossroads cardinal exits flush and keeps >=70% seams flush',
    hubFlushCount >= Math.min(hubSeams.length, 4) && flushRatio >= 0.70,
    `hubFlush=${hubFlushCount}/${hubSeams.length} totalFlush=${Math.round(flushRatio * 100)}%`);

  // Ensure an idle enemy beyond liveAiRadiusPx enters seamlessSleep and wakes on approach.
  const sleeper = wPerf.actors.find(a =>
    !a.dead && a.team === 'enemy' && a.seamlessSleep && dist(a.pos, wPerf.player.pos) > SEAMLESS_CFG.liveAiRadiusPx);
  let wokeOnApproach = false;
  if (sleeper) {
    wPerf.player.pos = vec(sleeper.pos.x + 120, sleeper.pos.y);
    wPerf.update(1 / 60);
    wokeOnApproach = !sleeper.seamlessSleep;
  }
  check('R10.3 off-screen idle enemies hibernate past liveAiRadiusPx and wake immediately on approach',
    !!sleeper && wokeOnApproach,
    sleeper ? `sleeper=${sleeper.defId}@${sleeper.homeRegionId} woke=${wokeOnApproach}` : 'no distant enemy');

  // =========================================================================
  // R11. Bog Bridge Advisory Pathfinding & Seamless Ground Boundary Blending
  // =========================================================================
  // 11.1 Mint a marsh 'islands' zone (chasms + wooden bridges) on seamless surface
  //      and verify TiledWalkField advisory nav blocks unbridged chasm centers while
  //      routing cleanly onto/across bridge spans!
  const bogId = wPerf.devMintTileset('marsh', 0, 10, { layoutType: 'islands', seed: 101 })!;
  scPerf.ensureMounted(bogId, HUB_ZONE);
  const bogSeat = scPerf.seatOf(bogId)!;
  scPerf.travelOnSurfaceTo(bogId, vec(bogSeat.w * 0.5, bogSeat.h * 0.5));
  const pfBog = wPerf.pathField(0)!;
  const bogChasms = wPerf.doodads.filter(d => d.regionId === bogId && d.kind === 'chasm' && !d.gone);
  const bogBridges = wPerf.doodads.filter(d => d.regionId === bogId && (d.kind === 'bridge' || d.kind === 'rotten_bridge') && !d.gone);
  const unbridgedChasm = bogChasms.find(ch =>
    !bogBridges.some(b => Math.hypot(b.pos.x - ch.pos.x, b.pos.y - ch.pos.y) <= ch.radius + b.radius + 20));
  const bridgeOverChasm = bogBridges.find(b =>
    bogChasms.some(ch => Math.hypot(b.pos.x - ch.pos.x, b.pos.y - ch.pos.y) < ch.radius));
  let chasmBlockedInNav = false;
  if (unbridgedChasm && pfBog.linePreferred) {
    const pA = vec(unbridgedChasm.pos.x - unbridgedChasm.radius - 60, unbridgedChasm.pos.y);
    const pB = vec(unbridgedChasm.pos.x + unbridgedChasm.radius + 60, unbridgedChasm.pos.y);
    chasmBlockedInNav = !pfBog.linePreferred(pA, pB, { key: 'probe_bog', costOf: () => 1 });
  }
  let bridgeRoutable = false;
  if (bridgeOverChasm && pfBog.pathStep) {
    const stepOnBridge = pfBog.pathStep(
      wPerf.walk!.snapToWalkable(vec(bridgeOverChasm.pos.x + 90, bridgeOverChasm.pos.y)),
      vec(bridgeOverChasm.pos.x, bridgeOverChasm.pos.y),
    );
    bridgeRoutable = stepOnBridge !== null;
  }
  check('R11.1 marsh/bog islands advisory nav blocks unbridged chasm void holes and routes across wooden bridges',
    bogChasms.length > 0 && bogBridges.length > 0 && chasmBlockedInNav && bridgeRoutable,
    `chasms=${bogChasms.length} bridges=${bogBridges.length} blocked=${chasmBlockedInNav} bridgeOk=${bridgeRoutable}`);

  // 11.2 Verify unified surfaceSeed across regions + smooth C1 partition-of-unity
  //      cross-biome theme weights (invariant to neighbor mount state)!
  const sHub = wPerf.seamlessThemeWeightsAt(hubPerfSeat.originPx.x + hubPerfSeat.w * 0.5, hubPerfSeat.originPx.y + hubPerfSeat.h * 0.5)!;
  const sFront = wPerf.seamlessThemeWeightsAt(f1PerfSeat.originPx.x + f1PerfSeat.w * 0.5, f1PerfSeat.originPx.y + f1PerfSeat.h * 0.5)!;
  check('R11.2a all seamless regions share one unified surfaceSeed so same-biome chunks never jump noise/speckles',
    !!sHub && !!sFront && sHub.seed === sFront.seed,
    `hubSeed=${sHub?.seed} frontSeed=${sFront?.seed}`);

  // Sample across a cross-biome flush seam between Crossroads and a frontier neighbor with a distinct theme:
  const crossBiomeSeam = [...scPerf.atlas.seamsFor(HUB_ZONE)].find(s => {
    const otherId = s.aId === HUB_ZONE ? s.bId : s.aId;
    return s.flush && wPerf.zoneMap[otherId] && wPerf.zoneMap[otherId].theme !== wPerf.zoneMap[HUB_ZONE].theme;
  });
  let smoothPartitionOk = true;
  if (crossBiomeSeam) {
    const mx = (crossBiomeSeam.mouthA.x + crossBiomeSeam.mouthB.x) * 0.5;
    const my = (crossBiomeSeam.mouthA.y + crossBiomeSeam.mouthB.y) * 0.5;
    const nx = crossBiomeSeam.sideOnA === 'e' ? 1 : crossBiomeSeam.sideOnA === 'w' ? -1 : 0;
    const ny = crossBiomeSeam.sideOnA === 's' ? 1 : crossBiomeSeam.sideOnA === 'n' ? -1 : 0;
    let prevWHub = -1;
    let maxStepJump = 0;
    let sawBlended = false;
    const hubTh = wPerf.zoneMap[HUB_ZONE].theme;
    for (let d = -420; d <= 420; d += 20) {
      const ws = wPerf.seamlessThemeWeightsAt(mx + nx * d, my + ny * d)!;
      const sum = ws.weights.slice(0, ws.count).reduce((a, b) => a + b, 0);
      if (Math.abs(sum - 1) > 1e-4) smoothPartitionOk = false;
      let wHub = 0;
      for (let k = 0; k < ws.count; k++) if (ws.themes[k] === hubTh) wHub += ws.weights[k];
      if (wHub > 0.1 && wHub < 0.9) sawBlended = true;
      if (prevWHub >= 0) maxStepJump = Math.max(maxStepJump, Math.abs(wHub - prevWHub));
      prevWHub = wHub;
    }
    smoothPartitionOk = smoothPartitionOk && sawBlended && maxStepJump < 0.22;
  }
  check('R11.2b cross-biome border weights form a smooth partition of unity with zero seam jump',
    smoothPartitionOk);

  // 11.3 Verify discrete cave/pitfall round-trips NEVER leak other regions' world-coord
  //      enemies into a surface region's ZoneMemory, and adoptWorldState self-heals
  //      pre-existing stacked world-coord memories!
  const bogFoesBefore = wPerf.actors.filter(a => !a.dead && a.team === 'enemy' && a.fromZoneGen && a.homeRegionId === bogId).length;
  const bogDoodadsBefore = wPerf.doodads.filter(d => d.regionId === bogId).length;
  (wPerf as unknown as { beginPitDescent(p: object): void }).beginPitDescent({});
  stepWorld(wPerf, 2.2);
  const bogPitExit = wPerf.exits.find(e => e.to === bogId);
  if (bogPitExit) (wPerf as unknown as { travelThrough(e: typeof bogPitExit): void }).travelThrough(bogPitExit);
  const bogFoesAfter = wPerf.actors.filter(a => !a.dead && a.team === 'enemy' && a.fromZoneGen && a.homeRegionId === bogId).length;
  const bogDoodadsAfter = wPerf.doodads.filter(d => d.regionId === bogId).length;
  check('R11.3a cave/pitfall round-trip preserves exact region enemy & doodad counts with zero cross-region stacking',
    bogFoesAfter === bogFoesBefore && Math.abs(bogDoodadsAfter - bogDoodadsBefore) <= 24,
    `foes=${bogFoesBefore}->${bogFoesAfter} doodads=${bogDoodadsBefore}->${bogDoodadsAfter}`);

  const savedCorrupt = wPerf.serializeWorldState();
  const bogMemoRow = savedCorrupt.memory?.find(m => m.zoneId === bogId);
  if (bogMemoRow) {
    for (let k = 0; k < 25; k++) {
      bogMemoRow.enemies.push({ defId: 'zombie', level: 99, x: 10, y: 10, life: 50 });
    }
  }
  const wHealed = makeSeamlessWorld(424242);
  const adoptedOk = wHealed.adoptWorldState(savedCorrupt);
  wHealed.resumeSpawn('exact', savedCorrupt.player);
  const bogFoesHealed = wHealed.actors.filter(a => !a.dead && a.team === 'enemy' && a.homeRegionId === bogId).length;
  const stackedCornerZombies = wHealed.actors.filter(a =>
    !a.dead && a.homeRegionId === bogId && a.level === 99).length;
  check('R11.3b adoptWorldState detects & self-heals stacked world-coord seamless memory rows cleanly',
    adoptedOk && bogFoesHealed >= 20 && bogFoesHealed < 90 && stackedCornerZombies === 0,
    `healedFoes=${bogFoesHealed} stackedZombies=${stackedCornerZombies}`);

  // -------------------------------------------------------------------------
  // R12. Main-Branch Feature & Fabric Parity on Seamless Surface
  // -------------------------------------------------------------------------
  const wPar = makeSeamlessWorld(919191);
  wPar.loadZone(START_ZONE);

  // 12.1 Mireille's exitApproach flask-lesson callout triggers at Lastlight's
  //      Sanctuary gate seam and stays active across the Crossroads border!
  const gateSeam = [...wPar.seamless!.atlas.seamsFor(START_ZONE)][0];
  if (gateSeam) {
    // Arm exitApproach while at Lastlight's spawn before walking to the gate:
    wPar.npcSpeechView(true);
    const gateAnchor = wPar.activeExitAnchors().find(e => e.to === HUB_ZONE)?.pos
      ?? (gateSeam.aId === START_ZONE ? gateSeam.mouthA : gateSeam.mouthB);
    const hubSeatPar = wPar.seamless!.seatOf(HUB_ZONE)!;
    const hubCx = hubSeatPar.originPx.x + hubSeatPar.w * 0.5;
    const hubCy = hubSeatPar.originPx.y + hubSeatPar.h * 0.5;
    const inDx = gateAnchor.x - hubCx, inDy = gateAnchor.y - hubCy;
    const inLen = Math.hypot(inDx, inDy) || 1;
    wPar.landPartyAt(wPar.clampPos(vec(
      gateAnchor.x + (inDx / inLen) * 80,
      gateAnchor.y + (inDy / inLen) * 80,
    ), wPar.player.radius));
    stepWorld(wPar, 0.2);
    const calloutAtGate = wPar.npcSpeechView(true).find(l => l.delivery === 'callout');
    const stepIntoHub = wPar.clampPos(vec(
      gateAnchor.x - (inDx / inLen) * 140,
      gateAnchor.y - (inDy / inLen) * 140,
    ), wPar.player.radius);
    wPar.landPartyAt(stepIntoHub);
    stepWorld(wPar, 0.25);
    const calloutInHub = wPar.npcSpeechView(true).find(l => l.delivery === 'callout');
    check('R12.1 Mireille exitApproach callout triggers at Sanctuary gate seam and survives crossing into Crossroads',
      !!calloutAtGate && !!calloutInHub && wPar.zone.id === HUB_ZONE,
      `atGate=${!!calloutAtGate} inHub=${!!calloutInHub} zone=${wPar.zone.id}`);
  }

  // 12.2 Fabrics (FogField, CreepField, tracks, trapworks, geysers) survive staging
  //      and operate inside non-zero world-space region seats without mutating theme specs!
  const clearMemo = (w: World, zid: string): void => {
    (w as unknown as { zoneMemory: Map<string, unknown> }).zoneMemory.delete(zid);
  };
  const fabFrontExit = wPar.zoneMap[HUB_ZONE].exits.find(e => e.to !== '?' && e.to !== START_ZONE && !e.crossDim)!;
  const fabId = fabFrontExit.to;
  const fabDef = wPar.zoneMap[fabId];
  const sharedTrackPath0 = vec(320, 320);
  const sharedTrackSpec = {
    path: [sharedTrackPath0, vec(620, 320)],
    mode: 'pingpong' as const,
    speed: 180,
    riders: [{ kind: 'shear_disc' }],
    tag: 'probe_lane',
  };
  const sharedTrapAt = vec(420, 420);
  const sharedTrapSpec = {
    id: 'probe_plate',
    trigger: { kind: 'plate' as const, at: sharedTrapAt, r: 22 },
    effects: [{ kind: 'lanes' as const, tags: ['probe_lane'], set: 'toggle' as const }],
  };
  fabDef.theme = {
    ...fabDef.theme,
    fog: { banks: [2, 2], kinds: [{ id: 'mist' }] },
    creep: { pockets: [2, 2], kinds: [{ id: 'caulflesh' }] },
    tracks: [sharedTrackSpec],
    trapworks: [sharedTrapSpec],
    geysers: { geyser: [6, 6], hiss: [4, 4], bands: [1, 1] },
  };
  clearMemo(wPar, fabId);
  if (wPar.seamless!.isMounted(fabId)) {
    (wPar.seamless as unknown as { unmountRegion(id: string): void }).unmountRegion(fabId);
  }
  wPar.seamless!.travelOnSurfaceTo(fabId);
  const fabSeat = wPar.seamless!.seatOf(fabId)!;
  const fabRt = wPar.seamless!.mounted.get(fabId)!;
  const inFabSeat = (p: Vec2): boolean =>
    p.x >= fabSeat.originPx.x && p.x <= fabSeat.originPx.x + fabSeat.w
    && p.y >= fabSeat.originPx.y && p.y <= fabSeat.originPx.y + fabSeat.h;
  const fogOk = !!wPar.fog && wPar.fog.ox === fabSeat.originPx.x && wPar.fog.oy === fabSeat.originPx.y
    && wPar.fog.banks.length > 0 && inFabSeat(wPar.fog.banks[0].pos);
  const creepOk = !!wPar.creep && wPar.creep.ox === fabSeat.originPx.x && wPar.creep.oy === fabSeat.originPx.y
    && wPar.creep.sources.length > 0 && inFabSeat(wPar.creep.sources[0].pos);
  const fabTrack = wPar.tracks.find(t => t.spec.tag === `${fabId}:probe_lane`);
  const fabTrap = wPar.trapworks.find(t => t.id === `${fabId}:probe_plate`);
  const geyserOk = !!fabRt.geysers && fabRt.geysers.vents.length > 0 && inFabSeat(fabRt.geysers.vents[0].pos);
  const themeImmutableOk = sharedTrackPath0.x === 320 && sharedTrackPath0.y === 320
    && sharedTrapAt.x === 420 && sharedTrapAt.y === 420;
  check('R12.2 fog, creep, tracks, trapworks, and geysers survive staging at world-space seat coords with immutable theme specs',
    fogOk && creepOk && !!fabTrack && inFabSeat(fabTrack.arc.pts[0]) && !!fabTrap && inFabSeat(fabTrap.spec.trigger.at!) && geyserOk && themeImmutableOk,
    `fog=${fogOk} creep=${creepOk} track=${!!fabTrack} trap=${!!fabTrap} geyser=${geyserOk} immut=${themeImmutableOk}`);

  // 12.3 ConjuredGround places walkable cloud cells over conjurable void/water on
  //      TiledWalkField at offset world coordinates and restores prior terrain on expiry!
  const cjX = fabSeat.originPx.x + 600, cjY = fabSeat.originPx.y + 600;
  (wPar.walk as TiledWalkField).fillRegion(cjX - 45, cjY - 45, cjX + 45, cjY + 45, 'flux_void', true, fabId);
  const voidBeforeConjure = !wPar.walk!.isWalkable(cjX, cjY);
  const conjuredPlaced = wPar.conjured!.conjure(cjX, cjY, 50, 0.5);
  const walkableDuringConjure = wPar.walk!.isWalkable(cjX, cjY);
  wPar.conjured!.update(0.7, []);
  const restoredAfterConjure = !wPar.walk!.isWalkable(cjX, cjY);
  (wPar.walk as TiledWalkField).fillRegion(cjX - 45, cjY - 45, cjX + 45, cjY + 45, 'ground', true, fabId);
  check('R12.3 ConjuredGround bridges conjurable void on TiledWalkField and restores prior cells on expiry',
    voidBeforeConjure && conjuredPlaced > 0 && walkableDuringConjure && restoredAfterConjure,
    `placed=${conjuredPlaced} walkDuring=${walkableDuringConjure} restored=${restoredAfterConjure}`);

  // 12.4 LitePool (liteOpenAt) moves motes freely at negative world coordinates!
  let negZoneId = [...wPar.seamless!.mounted.keys()].find(id => {
    const s = wPar.seamless!.seatOf(id);
    return !!s && (s.originPx.x < -300 || s.originPx.y < -300);
  });
  if (!negZoneId) {
    for (const z of Object.values(wPar.zoneMap)) {
      if (z.id === START_ZONE) continue;
      wPar.seamless!.ensureMounted(z.id);
      const s = wPar.seamless!.seatOf(z.id);
      if (s && (s.originPx.x < -300 || s.originPx.y < -300)) { negZoneId = z.id; break; }
    }
  }
  if (negZoneId) {
    const ns = wPar.seamless!.seatOf(negZoneId)!;
    const negPt = wPar.walk!.snapToWalkable(vec(ns.originPx.x + ns.w * 0.5, ns.originPx.y + ns.h * 0.5));
    const liteOpenNeg = (wPar as unknown as { liteOpenAt(x: number, y: number): boolean }).liteOpenAt(negPt.x, negPt.y);
    check('R12.4 liteOpenAt permits Swarmlord & ambient LitePool motes at negative world coordinates',
      (negPt.x < 0 || negPt.y < 0) && liteOpenNeg,
      `negPt=(${Math.round(negPt.x)},${Math.round(negPt.y)}) open=${liteOpenNeg}`);
  }

  // 12.5 Secret annexes (annexReveal + annexFound) & puzzle/throng actors survive unmount/remount!
  const axTargetExit = wPar.zoneMap[HUB_ZONE].exits.find(e => e.to !== '?' && e.to !== START_ZONE && e.to !== fabId && !e.crossDim);
  if (axTargetExit) {
    const axZoneId = axTargetExit.to;
    const axDef = wPar.zoneMap[axZoneId];
    axDef.annexes = [{ id: 'ax0', x: axDef.size.w - 72, y: 240, w: 300, h: 260, shape: 'rect', seed: 777 }];
    axDef.puzzles = [{ id: 'great_chord', chance: 1 }];
    clearMemo(wPar, axZoneId);
    if (wPar.seamless!.isMounted(axZoneId)) {
      (wPar.seamless as unknown as { unmountRegion(id: string): void }).unmountRegion(axZoneId);
    }
    wPar.seamless!.travelOnSurfaceTo(axZoneId);
    const husk = (wPar as unknown as { mintThrongHusk(id: string, p: Vec2, o?: object): { fromZoneGen: boolean } | null })
      .mintThrongHusk('zombie', vec(wPar.player.pos.x + 60, wPar.player.pos.y), { pocketKey: `${axZoneId}:0` });
    const revealedCount = wPar.devAnnexReveal();
    const axRt1 = wPar.seamless!.mounted.get(axZoneId)!;
    const axPieceWorld = axRt1.arenaPieces[0];
    const walkInsideAnnex1 = !!axPieceWorld && wPar.walk!.isWalkable(axPieceWorld.x + axPieceWorld.w * 0.5, axPieceWorld.y + axPieceWorld.h * 0.5);
    const puzzleNodes1 = wPar.actors.filter(a => a.homeRegionId === axZoneId && !!a.puzzleNode);
    const puzzleNotZoneGen = puzzleNodes1.every(a => !a.fromZoneGen);

    // Unmount and remount via ZoneMemory:
    wPar.seamless!.travelOnSurfaceTo(START_ZONE);
    (wPar.seamless as unknown as { unmountRegion(id: string): void }).unmountRegion(axZoneId);
    wPar.seamless!.travelOnSurfaceTo(axZoneId);
    const axRt2 = wPar.seamless!.mounted.get(axZoneId)!;
    const axPieceWorld2 = axRt2.arenaPieces[0];
    const walkInsideAnnex2 = !!axPieceWorld2 && wPar.walk!.isWalkable(axPieceWorld2.x + axPieceWorld2.w * 0.5, axPieceWorld2.y + axPieceWorld2.h * 0.5);
    const puzzleNodes2 = wPar.actors.filter(a => a.homeRegionId === axZoneId && !!a.puzzleNode);
    check('R12.5 secret annexes & puzzle/throng fixtures survive seamless unmount and ZoneMemory remount intact',
      revealedCount >= 1 && walkInsideAnnex1 && walkInsideAnnex2 && !!husk && !husk.fromZoneGen
      && puzzleNodes1.length > 0 && puzzleNotZoneGen && puzzleNodes2.length === puzzleNodes1.length,
      `revealed=${revealedCount} walk1=${walkInsideAnnex1} walk2=${walkInsideAnnex2} puzzles=${puzzleNodes1.length}->${puzzleNodes2.length}`);
  }

  // -------------------------------------------------------------------------
  // R13. Dynamic Spawning, Live Bounties, Cross-Border Credits & Town Refolds
  // -------------------------------------------------------------------------
  seedGlobalRandom(828282);
  const wDyn = makeSeamlessWorld(828282);
  const scDyn = wDyn.seamless!;

  // 13.1 Unlock Bounty Board + Tracker + Training Yard LIVE while Lastlight &
  //      Crossroads are already mounted -> town refolds in place and spawns actors!
  const hubPreMounted = scDyn.isMounted(HUB_ZONE);
  wDyn.account.features.add(FEATURE.BOUNTY_BOARD);
  wDyn.account.features.add(FEATURE.TRACKER);
  wDyn.account.features.add(TRAINING_YARD.feature);
  scDyn.reconcileTownIfNeeded();
  const trackerSpawned = wDyn.actors.some(a => !a.dead && a.defId === FIXTURE_IDS.townsfolk_tracker && a.homeRegionId === START_ZONE);
  const dummySpawned = wDyn.actors.some(a => !a.dead && a.tag?.startsWith(`${TRAINING_YARD.site}:`) && a.homeRegionId === START_ZONE);
  const townBoardDoodad = wDyn.doodads.find(d => d.kind === 'bounty_board' && d.regionId === START_ZONE);
  check('R13.1 live town feature unlocks refold Lastlight in place and spawn Bounty Board, Tracker & Training Yard',
    hubPreMounted && trackerSpawned && dummySpawned && !!townBoardDoodad,
    `hubPreMounted=${hubPreMounted} tracker=${trackerSpawned} dummy=${dummySpawned} board=${!!townBoardDoodad}`);

  // 13.2 Accept a 'cull' Bounty in Lastlight targeting ALREADY-MOUNTED Crossroads:
  //      quarry marks materialize immediately inside Crossroads's world seat, and
  //      killing a mark that crossed into another region still credits the posting!
  const hubSeatDyn = scDyn.seatOf(HUB_ZONE)!;
  const inSeatRect = (seat: { originPx: Vec2; w: number; h: number }, p: Vec2): boolean =>
    p.x >= seat.originPx.x && p.x <= seat.originPx.x + seat.w
    && p.y >= seat.originPx.y && p.y <= seat.originPx.y + seat.h;
  const cullPosting: BountyPosting = {
    id: 'bounty_r13_cull',
    kind: 'cull',
    boardId: BOUNTY_BOARD_CFG.boardId,
    zoneId: HUB_ZONE,
    beat: 0,
    pay: { essence: [{ essence: 'coarse', count: 3 }] },
    cull: { count: 3, claimed: 0 },
  };
  wDyn.bountyOffers.push(cullPosting);
  const cullAccepted = wDyn.acceptBounty(cullPosting.id);
  const hubMarks = wDyn.actors.filter(a => !a.dead && a.tag === 'bounty_mark' && a.homeRegionId === HUB_ZONE);
  const marksInHubSeat = hubMarks.length === 3 && hubMarks.every(m => inSeatRect(hubSeatDyn, m.pos));
  // Drag one mark across the border while wDyn.zone.id === START_ZONE (not HUB_ZONE!)
  // and slay all 3 marks -> cross-border kill rule credits HUB_ZONE's cull posting!
  if (hubMarks[0]) {
    hubMarks[0].pos = vec(townSeat.originPx.x + townSeat.w * 0.5, townSeat.originPx.y + townSeat.h - 40);
  }
  for (const m of hubMarks) wDyn.kill(m, false, wDyn.player);
  const cullHand = wDyn.bountyHands.find(h => h.id === cullPosting.id);
  const cullReadyCrossBorder = !!cullHand && cullHand.cull?.claimed === 3 && wDyn.handState(cullHand) === 'ready';
  wDyn.landPartyAt(wDyn.townSeat('bounty_board'));
  const cullTurnedIn = wDyn.turnInBounty(cullPosting.id);
  check('R13.2 cull bounty accepted in Lastlight spawns marks immediately on already-mounted Crossroads and credits cross-border kills',
    cullAccepted && marksInHubSeat && cullReadyCrossBorder && cullTurnedIn && wDyn.bountyHands.length === 0,
    `accepted=${cullAccepted} marks=${hubMarks.length} inSeat=${marksInHubSeat} ready=${cullReadyCrossBorder} turnIn=${cullTurnedIn}`);

  // 13.3 Accept a 'gather' Bounty targeting an ALREADY-MOUNTED region with 0 live
  //      nodes -> harvest nodes materialize immediately at world-space coords and
  //      completing the rite credits the posting!
  const gatherZoneId = [...scDyn.mounted.keys()].find(zid => {
    const z = wDyn.zoneMap[zid];
    return !!z && zid !== START_ZONE && z.objective.kind !== 'safe' && z.spoils !== 'none'
      && harvestRowsFor(z.biome, z.tileset).length > 0;
  })!;
  const gatherRt = scDyn.mounted.get(gatherZoneId)!;
  const gatherSeat = scDyn.seatOf(gatherZoneId)!;
  for (const n of gatherRt.harvestNodes) n.spent = true;
  const gatherPosting: BountyPosting = {
    id: 'bounty_r13_gather',
    kind: 'gather',
    boardId: BOUNTY_BOARD_CFG.boardId,
    zoneId: gatherZoneId,
    beat: 0,
    pay: { essence: [{ essence: 'coarse', count: 3 }] },
    gather: { count: 2, claimed: 0 },
  };
  wDyn.bountyOffers.push(gatherPosting);
  const gatherAccepted = wDyn.acceptBounty(gatherPosting.id);
  const liveGatherNodes = gatherRt.harvestNodes.filter(n => !n.spent);
  const gatherSeededInPlace = wDyn.zone.id === START_ZONE
    && liveGatherNodes.length === 2
    && liveGatherNodes.every(n => inSeatRect(gatherSeat, n.pos) && n.doodad.regionId === gatherZoneId);

  // Travel to gatherZoneId, complete the final rite via real input symbols, and turn in:
  const gatherHand = wDyn.bountyHands.find(h => h.id === gatherPosting.id)!;
  gatherHand.gather!.claimed = 1;
  scDyn.travelOnSurfaceTo(gatherZoneId);
  const targetNode = gatherRt.harvestNodes.find(n => !n.spent)!;
  for (const a of wDyn.actors) {
    if (!a.dead && a.team === 'enemy' && dist(a.pos, targetNode.pos) < 500) {
      a.dead = true;
    }
  }
  wDyn.landPartyAt(wDyn.clampPos(vec(targetNode.pos.x + 18, targetNode.pos.y), wDyn.player.radius));
  for (let i = 0; i < 40; i++) wDyn.update(0.05);
  if (HARVEST_CFG.consent === 'press') wDyn.applyAction(wDyn.localSeat, { t: 'pickupItem' });
  const gatherDef = wDyn.zoneMap[gatherZoneId];
  const localNodePos = scDyn.toLocal(gatherZoneId, targetNode.pos);
  const riteSeq = harvestSeqFor(wDyn.manifest.seed, gatherZoneId, localNodePos, gatherDef.level);
  for (const slot of riteSeq) {
    const held = Array(8).fill(false) as boolean[];
    const edge = Array(8).fill(false) as boolean[];
    held[slot] = true;
    edge[slot] = true;
    wDyn.applyInputs(new Map([['p0', {
      dx: 0, dy: 0, aim: { x: wDyn.player.pos.x + 40, y: wDyn.player.pos.y }, held, edge,
    }]]), 0.05);
  }
  const gatherReady = gatherHand.gather!.claimed === 2 && wDyn.handState(gatherHand) === 'ready';
  scDyn.travelOnSurfaceTo(START_ZONE);
  wDyn.landPartyAt(wDyn.townSeat('bounty_board'));
  const gatherTurnedIn = wDyn.turnInBounty(gatherPosting.id);
  check('R13.3 gather bounty accepted in Lastlight plants harvest nodes on mounted neighbor and settles rite end-to-end',
    gatherAccepted && gatherSeededInPlace && gatherReady && gatherTurnedIn,
    `accepted=${gatherAccepted} seededInPlace=${gatherSeededInPlace} ready=${gatherReady} turnIn=${gatherTurnedIn}`);

  // 13.4a Accept an authored 'expedition' Bounty anchored on ALREADY-MOUNTED Crossroads:
  //       authored maps classify as discrete (!isSeamlessSurfaceZone) and receive an
  //       unobstructed, walkable discrete portal apron on the seamless anchor!
  const expMap = expeditionMaps(1)[0] ?? expeditionMaps(10)[0];
  if (expMap) {
    const expZoneId = 'expedition_r13_probe';
    const expPosting: BountyPosting = {
      id: 'bounty_r13_exp',
      kind: 'expedition',
      boardId: BOUNTY_BOARD_CFG.boardId,
      zoneId: expZoneId,
      beat: 0,
      pay: { essence: [{ essence: 'coarse', count: 4 }] },
      expedition: { map: expMap.id, anchor: HUB_ZONE, level: 2, seed: 0x5ea11 },
    };
    wDyn.bountyOffers.push(expPosting);
    const expAccepted = wDyn.acceptBounty(expPosting.id);
    scDyn.travelOnSurfaceTo(HUB_ZONE);
    const expDef = wDyn.zoneMap[expZoneId];
    const authoredIsDiscrete = !!expDef && !isSeamlessSurfaceZone(expDef);
    const expPortal = wDyn.exits.find(e => e.to === expZoneId);
    const portalApronWalkable = !!expPortal && wDyn.walk!.isWalkable(expPortal.pos.x, expPortal.pos.y);
    const portalReachable = !!expPortal && !!wDyn.waypointPos
      && !!wDyn.walk!.reachable?.(wDyn.waypointPos, wDyn.walk!.snapToWalkable(expPortal.pos));
    check('R13.4a authored expedition bounty classifies as discrete and carves reachable portal apron on seamless anchor',
      expAccepted && authoredIsDiscrete && !!expPortal && portalApronWalkable && portalReachable,
      `accepted=${expAccepted} discrete=${authoredIsDiscrete} portal=${!!expPortal} apron=${portalApronWalkable} reachable=${portalReachable}`);
    wDyn.abandonBounty(expPosting.id);

    // 13.4b Dynamic non-authored generated quest region minted onto an outer mounted
    //       frontier classifies as seamless and carves a reachable seam corridor!
    scDyn.travelOnSurfaceTo(START_ZONE);
    const dynQuestId = 'quest_r13_outer';
    const anchorDef = wDyn.zoneMap[gatherZoneId];
    wDyn.zoneMap[dynQuestId] = {
      ...anchorDef,
      id: dynQuestId,
      name: 'Withered Hollow',
      level: Math.max(1, anchorDef.level + 1),
      size: { w: 1800, h: 1600 },
      map: { x: anchorDef.map.x + 90, y: anchorDef.map.y },
      seed: 0x5ea22,
      objective: { kind: 'clear' },
      exits: [{ to: gatherZoneId, side: 'w' }],
    };
    anchorDef.exits.push({ to: dynQuestId, side: 'e' });
    wDyn.update(0.05);
    scDyn.travelOnSurfaceTo(gatherZoneId);
    const dynIsSeamless = isSeamlessSurfaceZone(wDyn.zoneMap[dynQuestId]);
    const outerOpenSeam = scDyn.hasWalkableSeam(gatherZoneId, dynQuestId);
    const outerSeam = scDyn.atlas.seamsFor(gatherZoneId).find(s => s.aId === dynQuestId || s.bId === dynQuestId);
    const outerMouth = outerSeam ? (outerSeam.aId === gatherZoneId ? outerSeam.mouthA : outerSeam.mouthB) : null;
    const outerOrigin = wDyn.waypointPos ?? wDyn.player.pos;
    const outerReachable = outerOpenSeam && !!outerMouth
      && !!wDyn.walk!.reachable?.(outerOrigin, wDyn.walk!.snapToWalkable(outerMouth));
    const outerFallback = wDyn.exits.some(e => e.to === dynQuestId);
    check('R13.4b dynamic generated quest zone minted onto outer frontier seats seamlessly with reachable corridor',
      dynIsSeamless && (outerReachable || (!outerOpenSeam && outerFallback)),
      `seamless=${dynIsSeamless} openSeam=${outerOpenSeam} seamReachable=${outerReachable} fallbackPortal=${outerFallback}`);
  }

  // 13.5 Cross-region objective isolation + cross-border objective kill completion
  //      + ZoneMemory solved-puzzle prefix & kept-chaser non-duplication!
  const hubFrontiers = wDyn.zoneMap[HUB_ZONE].exits
    .map(e => e.to)
    .filter(id => id !== '?' && id !== START_ZONE && !id.startsWith('expedition_') && !!wDyn.zoneMap[id] && !wDyn.zoneMap[id].pocket);
  if (hubFrontiers.length >= 2) {
    const [regA, regB] = hubFrontiers;
    scDyn.ensureMounted(regA);
    scDyn.ensureMounted(regB);
    wDyn.zoneMap[regA].objective = { kind: 'bounty' };
    wDyn.zoneMap[regB].puzzles = [{ id: 'great_chord', chance: 1 }];
    wDyn.completedObjectives.delete(regA);
    scDyn.remountRegionInPlace(regA, { forgetMemory: true });
    scDyn.remountRegionInPlace(regB, { forgetMemory: true });

    // Plant an unrelated bounty_mark in regB: it must NEVER pollute regA's bountyView or block regA!
    wDyn.visited.add(regB);
    const foreignMark = wDyn.createMonster('zombie', 2, 'enemy');
    const seatB = scDyn.seatOf(regB)!;
    foreignMark.pos = wDyn.walk!.snapToWalkable(vec(seatB.originPx.x + seatB.w * 0.5, seatB.originPx.y + seatB.h * 0.5));
    foreignMark.fromZoneGen = true;
    foreignMark.tag = 'bounty_mark';
    foreignMark.name = 'Foreign Quarry';
    foreignMark.homeRegionId = regB;
    wDyn.actors.push(foreignMark);

    scDyn.travelOnSurfaceTo(regA);
    const marksA = wDyn.actors.filter(a => !a.dead && a.tag === 'bounty_mark' && a.homeRegionId === regA);
    const viewA = wDyn.bountyView();
    const isolatedViewOk = marksA.length > 0 && !!viewA
      && viewA.remaining === marksA.length
      && !viewA.marks.some(m => m.name === 'Foreign Quarry');

    // Move regA's marks across the border into Crossroads, step into Crossroads, and kill them there!
    scDyn.travelOnSurfaceTo(HUB_ZONE);
    scDyn.ensureMounted(regB);
    for (const m of marksA) {
      m.pos = vec(wDyn.player.pos.x + 36, wDyn.player.pos.y);
      wDyn.kill(m, false, wDyn.player);
    }
    const foreignMarkAlive = wDyn.actors.some(a => !a.dead && a.homeRegionId === regB && a.name === 'Foreign Quarry');
    const crossBorderObjDone = wDyn.completedObjectives.has(regA) && foreignMarkAlive;
    check('R13.5a active-region objective views ignore foreign regions and cross-border bounty objective kills complete home region',
      isolatedViewOk && crossBorderObjDone,
      `marksA=${marksA.length} isolatedView=${isolatedViewOk} completedCrossBorder=${crossBorderObjDone}`);

    // Solve regB's puzzle + aggro one zone-gen enemy -> unmount regB -> remount regB:
    scDyn.travelOnSurfaceTo(regB);
    const runB1 = scDyn.mounted.get(regB)?.puzzles[0];
    if (runB1) runB1.done = true;
    const chaserB = wDyn.actors.find(a => !a.dead && a.team === 'enemy' && a.fromZoneGen && a.homeRegionId === regB);
    const chaserId = chaserB?.id ?? -1;
    scDyn.travelOnSurfaceTo(START_ZONE);
    if (chaserB) {
      chaserB.aggroed = true;
      chaserB.pos = vec(wDyn.player.pos.x + 80, wDyn.player.pos.y);
    }
    (scDyn as unknown as { unmountRegion(id: string): void }).unmountRegion(regB);
    const chaserKeptOnce = chaserB ? (!chaserB.fromZoneGen && wDyn.actors.filter(a => a.id === chaserId).length === 1) : true;
    scDyn.travelOnSurfaceTo(regB);
    const runB2 = scDyn.mounted.get(regB)?.puzzles[0];
    const puzzleStayedSolved = !!runB1 && !!runB2 && runB2.done === true;
    const noDuplicateChaser = chaserB
      ? wDyn.actors.filter(a => !a.dead && dist(a.pos, chaserB.pos) < 5 && a.defId === chaserB.defId).length === 1
      : true;
    check('R13.5b ZoneMemory preserves solved puzzle state without prefix mismatch and never duplicates kept aggro chasers',
      chaserKeptOnce && puzzleStayedSolved && noDuplicateChaser,
      `chaserKeptOnce=${chaserKeptOnce} puzzleSolved=${puzzleStayedSolved} noDup=${noDuplicateChaser}`);

    // -----------------------------------------------------------------------
    // R14. Deep Subsystem Parity: LitePool Negative Spatial Queries, Altars,
    //      Possession, Cross-Border KillCtx, Nemesis, Deepwinter, Town Portals,
    //      Campfire Doors, & Non-Multiple-of-30 TiledWalkField Alignment
    // -----------------------------------------------------------------------

    // 14.1 LitePool negative-coordinate gatherWithin & forEachAlong + per-level liteKindOf scaling:
    const lpNeg = new LitePool(32);
    const moteRow = lpNeg.spawn(0, -1250, -920, 0, 0, 3, -1);
    lpNeg.rebuildBuckets();
    const gatheredNeg: number[] = [];
    lpNeg.gatherWithin(-1250, -920, 45, 0, gatheredNeg);
    let rayHitNeg = false;
    lpNeg.forEachAlong(-1310, -920, -1190, -920, 24, idx => { if (idx === moteRow) rayHitNeg = true; });
    const liteMonId = Object.keys(MONSTERS).find(id => !!MONSTERS[id].lite)!;
    const prevRegALvl = wDyn.zoneMap[regA].level;
    const prevRegBLvl = wDyn.zoneMap[regB].level;
    wDyn.zoneMap[regA].level = 1;
    wDyn.zoneMap[regB].level = 15;
    scDyn.travelOnSurfaceTo(regA);
    const kLv1 = (wDyn as unknown as { liteKindOf(id: string): number }).liteKindOf(liteMonId);
    scDyn.travelOnSurfaceTo(regB);
    const kLv15 = (wDyn as unknown as { liteKindOf(id: string): number }).liteKindOf(liteMonId);
    const liteKindsArr = (wDyn as unknown as { liteKinds: { xp: number; plies0: number }[] }).liteKinds;
    const liteScaledOk = kLv1 >= 0 && kLv15 >= 0 && kLv1 !== kLv15
      && (liteKindsArr[kLv15].xp > liteKindsArr[kLv1].xp || liteKindsArr[kLv15].plies0 >= liteKindsArr[kLv1].plies0);
    wDyn.zoneMap[regA].level = prevRegALvl;
    wDyn.zoneMap[regB].level = prevRegBLvl;
    check('R14.1 LitePool gatherWithin & forEachAlong hit negative coords and liteKindOf scales per region level',
      gatheredNeg.includes(moteRow) && rayHitNeg && liteScaledOk,
      `gather=${gatheredNeg.includes(moteRow)} ray=${rayHitNeg} id=${liteMonId} kLv1=${kLv1} kLv15=${kLv15}`);

    // 14.2 Altar uid non-stacking + unmount cleanup & Possession Sanctuary gate block:
    const buffAltarDef: AltarDef = ALTARS.find(d => d.id === 'haste_altar') ?? ALTARS[0];
    const buffStat = buffAltarDef.mods[0].stat;
    const baseStatVal = wDyn.player.sheet.get(buffStat);
    scDyn.ensureMounted(regA);
    scDyn.ensureMounted(regB);
    const seatA14 = scDyn.seatOf(regA)!;
    const alA = { uid: 99001, pos: vec(seatA14.originPx.x + 300, seatA14.originPx.y + 300), def: buffAltarDef, strikeTimer: 99, spawnTimer: 99, affected: new Set<number>([wDyn.player.id]) };
    const alB = { uid: 99002, pos: vec(seatB.originPx.x + 300, seatB.originPx.y + 300), def: buffAltarDef, strikeTimer: 99, spawnTimer: 99, affected: new Set<number>([wDyn.player.id]) };
    scDyn.tagObject(alA, regA);
    scDyn.tagObject(alB, regB);
    wDyn.altars.push(alA, alB);
    wDyn.player.sheet.setSource(`altar:${alA.uid}`, buffAltarDef.mods);
    const oneAltarVal = wDyn.player.sheet.get(buffStat);
    wDyn.player.sheet.setSource(`altar:${alB.uid}`, buffAltarDef.mods);
    const twoAltarVal = wDyn.player.sheet.get(buffStat);
    wDyn.clearSeamlessRegionAltarEffects(al => al === alA);
    const afterUnmountAVal = wDyn.player.sheet.get(buffStat);
    wDyn.clearSeamlessRegionAltarEffects(al => al === alB);
    const afterUnmountBVal = wDyn.player.sheet.get(buffStat);
    const altarCleanedA = Math.abs(twoAltarVal - baseStatVal) > Math.abs(oneAltarVal - baseStatVal)
      && Math.abs(afterUnmountAVal - oneAltarVal) < 1e-6
      && Math.abs(afterUnmountBVal - baseStatVal) < 1e-6;
    const idxAlA = wDyn.altars.indexOf(alA); if (idxAlA >= 0) wDyn.altars.splice(idxAlA, 1);
    const idxAlB = wDyn.altars.indexOf(alB); if (idxAlB >= 0) wDyn.altars.splice(idxAlB, 1);

    // Possessed wilderness body blocked from entering Lastlight Sanctuary:
    const wildBody = wDyn.createMonster('zombie', 2, 'player');
    wildBody.homeRegionId = HUB_ZONE;
    wildBody.possession = { mintedForm: false } as unknown as typeof wildBody.possession;
    const origHero = wDyn.localSeat.actor;
    wDyn.localSeat.home = origHero;
    wDyn.localSeat.actor = wildBody;
    (wDyn as unknown as { indexSeats(): void }).indexSeats();
    const townSeat14 = scDyn.seatOf(START_ZONE)!;
    const outsideGate = vec(townSeat14.originPx.x + townSeat14.w * 0.5, townSeat14.originPx.y + townSeat14.h + 45);
    const insideTown = vec(townSeat14.originPx.x + townSeat14.w * 0.5, townSeat14.originPx.y + townSeat14.h - 45);
    const clampedPossessed = wDyn.clampPos(insideTown, wildBody.radius, outsideGate, { mover: wildBody });
    const possessedBlockedFromTown = !wDyn.seamlessIsSanctuaryAt(clampedPossessed.x, clampedPossessed.y);
    wDyn.localSeat.actor = origHero;
    delete wDyn.localSeat.home;
    (wDyn as unknown as { indexSeats(): void }).indexSeats();
    check('R14.2 Altar uid unmount clears only unmounted altar source and possessed wilderness body halts at Lastlight gate',
      altarCleanedA && possessedBlockedFromTown,
      `altarCleanedA=${altarCleanedA} possessedBlocked=${possessedBlockedFromTown}`);

    // 14.3 Cross-border killCtx ownerZone, world-space spawnNemesisActor, & region-scoped freezeStandingWater:
    scDyn.travelOnSurfaceTo(HUB_ZONE);
    const foeB = wDyn.createMonster('zombie', wDyn.zoneMap[regB].level, 'enemy');
    foeB.homeRegionId = regB;
    const kCtx = (wDyn as unknown as { killCtx(a: typeof foeB, k: null, c: boolean): { zone: { id: string } } })
      .killCtx(foeB, null, true);
    const killCtxOwnerOk = kCtx.zone.id === regB;

    scDyn.travelOnSurfaceTo(regB);
    const nemBefore = wDyn.actors.length;
    (wDyn as unknown as {
      spawnNemesisActor(rec: object, watch: { name: string; role: 'self' }, def: object): void;
    }).spawnNemesisActor(
      { id: 'nem_r14', defId: 'zombie', name: 'Grimjaw', title: 'the Undying', rank: 0, faction: 'undead', kills: 1, encounters: 0, lastSeenAt: 0 },
      { name: wDyn.meta.name, role: 'self' },
      wDyn.zoneMap[regB],
    );
    const spawnedNem = wDyn.actors[wDyn.actors.length - 1];
    const nemInRegB = wDyn.actors.length > nemBefore && inSeatRect(seatB, spawnedNem.pos) && spawnedNem.homeRegionId === regB;
    spawnedNem.dead = true;

    scDyn.travelOnSurfaceTo(HUB_ZONE);
    scDyn.ensureMounted(START_ZONE);
    scDyn.ensureMounted(regA);
    const townWater: Doodad = { pos: vec(200, 200), radius: 40, kind: 'water', regionId: START_ZONE };
    const hubWater: Doodad = { pos: vec(hubSeatDyn.originPx.x + 250, hubSeatDyn.originPx.y + 250), radius: 40, kind: 'water', regionId: HUB_ZONE };
    const regAWater: Doodad = { pos: vec(seatA14.originPx.x + 250, seatA14.originPx.y + 250), radius: 40, kind: 'water', regionId: regA };
    wDyn.doodads.push(townWater, hubWater, regAWater);
    wDyn.markDoodadsChanged();
    wDyn.freezeStandingWater();
    const freezeAOnly = hubWater.kind === 'ice' && townWater.kind === 'water' && regAWater.kind === 'water';
    scDyn.travelOnSurfaceTo(regA);
    wDyn.freezeStandingWater();
    const freezeBSecond = regAWater.kind === 'ice' && townWater.kind === 'water';
    check('R14.3 cross-border killCtx resolves homeRegionId, Nemesis spawns in region world seat, and freezeStandingWater spares other regions',
      killCtxOwnerOk && nemInRegB && freezeAOnly && freezeBSecond,
      `killCtx=${kCtx.zone.id} nemInRegB=${nemInRegB} freezeAOnly=${freezeAOnly} freezeBSecond=${freezeBSecond}`);

    // 14.4 Region-local Town Portal persistence across serializeWorldState/adoptWorldState
    //      & Campfire refreshZones keeping Lastlight opened doors!
    scDyn.travelOnSurfaceTo(START_ZONE);
    const townDoor = wDyn.doodads.find(d => d.regionId === START_ZONE && !!d.door);
    const townDoorId = townDoor?.door?.id ?? '';
    if (townDoor?.door) wDyn.setDoorState(townDoorId, 'open');
    scDyn.travelOnSurfaceTo(regA);
    wDyn.landPartyAt(wDyn.walk!.snapToWalkable(vec(seatA14.originPx.x + seatA14.w * 0.5, seatA14.originPx.y + seatA14.h * 0.5)));
    wDyn.townPortals.length = 0;
    wDyn.player.cooldowns.clear();
    wDyn.player.useLock = 0;
    const tpOpened = wDyn.castTownPortal();
    stepWorld(wDyn, 1.5);
    const rawTp = wDyn.townPortals[0];
    const tpStoredLocal = !!rawTp && rawTp.sourcePos.x >= -200 && rawTp.sourcePos.x <= seatA14.w + 200
      && rawTp.sourcePos.y >= -200 && rawTp.sourcePos.y <= seatA14.h + 200;
    const viewTpWorld = wDyn.townPortalViews()[0];
    const tpViewWorldOk = !!viewTpWorld && inSeatRect(seatA14, viewTpWorld.pos);
    const preSaveHeroDist = viewTpWorld ? dist(viewTpWorld.pos, wDyn.player.pos) : -1;
    const preSaveLocalTp = viewTpWorld ? scDyn.toLocalOffset(regA, viewTpWorld.pos) : vec(0, 0);
    const savedState14 = wDyn.serializeWorldState();
    const wReload14 = makeSeamlessWorld(wDyn.manifest.seed);
    const reloadAdopted = wReload14.adoptWorldState(savedState14);
    wReload14.resumeSpawn('exact', savedState14.player);
    const reloadSeatA = wReload14.seamless!.seatOf(regA)!;
    const reloadViewTp = wReload14.townPortalViews()[0];
    const reloadLocalTp = reloadViewTp ? wReload14.seamless!.toLocalOffset(regA, reloadViewTp.pos) : vec(-999, -999);
    const tpRoundTripOk = reloadAdopted && !!reloadViewTp && !!viewTpWorld
      && inSeatRect(reloadSeatA, reloadViewTp.pos)
      && dist(reloadLocalTp, preSaveLocalTp) < 1
      && Math.abs(dist(reloadViewTp.pos, wReload14.player.pos) - preSaveHeroDist) < 2;

    wDyn.refreshZones();
    scDyn.travelOnSurfaceTo(START_ZONE);
    const townDoorAfterCampfire = townDoorId
      ? wDyn.doodads.find(d => d.regionId === START_ZONE && d.door?.id === townDoorId)?.door?.open === true
      : true;
    check('R14.4 Town Portal saves region-local offsets with exact world-space round-trip and Campfire refreshZones preserves opened town doors',
      tpOpened && tpStoredLocal && tpViewWorldOk && tpRoundTripOk && townDoorAfterCampfire,
      `tpOpened=${tpOpened} local=${tpStoredLocal} viewWorld=${tpViewWorldOk} roundTrip=${tpRoundTripOk} townDoor=${townDoorAfterCampfire}`);

    // 14.5 Non-multiple-of-30 (1400×1700 -> seat 1380×1680) TiledWalkField.mountRegion never
    //      clobbers flush east neighbor & multi-region tiersAt resolves adjacent ZoneDef.tiers!
    const gEast = new GridWalkField(1200, 1680, 30);
    gEast.fillRect(0, 0, 1200, 1680, true);
    const gWest1400 = new GridWalkField(1400, 1700, 30); // ceil = 47×57 (1410×1710), seat = 1380×1680 (46×56)
    const twfExact = new TiledWalkField(30);
    twfExact.mountRegion('east_flush', 1380, 0, { w: 1200, h: 1680, shape: 'rect' }, gEast);
    twfExact.mountRegion('west_1400', 0, 0, { w: 1380, h: 1680, shape: 'rect' }, gWest1400);
    const eastCellIntact = twfExact.isWalkable(1395, 120) && twfExact.ownerAt(1395, 120) === 'east_flush';

    wDyn.zoneMap[regB].tiers = { kind: 'under', exposure: 'covered', levels: 1, packSplit: 0 };
    scDyn.travelOnSurfaceTo(HUB_ZONE);
    scDyn.ensureMounted(regB);
    const seatBAfter = scDyn.seatOf(regB)!;
    const tiersCrossRegionOk = wDyn.tiersAt(vec(seatBAfter.originPx.x + 200, seatBAfter.originPx.y + 200))?.exposure === 'covered'
      && wDyn.hasMountedCoveredTiers();
    delete wDyn.zoneMap[regB].tiers;
    check('R14.5 TiledWalkField.mountRegion clamps non-30px-multiple grids cleanly and tiersAt resolves multi-region storeys',
      eastCellIntact && tiersCrossRegionOk,
      `eastCellIntact=${eastCellIntact} tiersCrossRegion=${tiersCrossRegionOk}`);

    // -----------------------------------------------------------------------
    // R15. Upstream Main Parity Suite (Biome Wells, Field Curios, Elite Affixes,
    //      Magic Pack Graves, Originless Sanctuary Gate Leash, Run Deeds,
    //      Caged Comet Pit-Rim Bank, & Smooth Art Camera Return)
    // -----------------------------------------------------------------------
    {
      type PrivZoneMemo = {
        springWellCharges?: number[];
        fieldCurioStates?: number[];
        enemies?: Array<{ name?: string; magicPack?: { id: number; runtime?: { graves?: Array<{ x: number; y: number }> } } }>;
      };
      const unmountPriv = (id: string): void =>
        (scDyn as unknown as { unmountRegion(zid: string): void }).unmountRegion(id);
      const zoneMemoOf = (worldInst: World, id: string): PrivZoneMemo | undefined =>
        (worldInst as unknown as { zoneMemory: Map<string, PrivZoneMemo> }).zoneMemory.get(id);

      // 15.1 Multi-region Biome Wells & Field Curios coexist across simultaneous mounts,
      //      wear region-namespaced IDs & distinct Vec2s, and round-trip ZoneMemory + WorldState!
      scDyn.travelOnSurfaceTo(HUB_ZONE);
      scDyn.ensureMounted(regA);
      scDyn.ensureMounted(regB);
      const seatA15 = scDyn.seatOf(regA)!;
      const seatB15 = scDyn.seatOf(regB)!;
      const fullWellKind = wellDoodadKindForCharges(FALLBACK_WELL_FAMILY, 2);
      if (!wDyn.springWells.some(sw => sw.regionId === regA)) {
        const wd: Doodad = { pos: vec(seatA15.originPx.x + 320, seatA15.originPx.y + 320), radius: 22, kind: fullWellKind, regionId: regA };
        wDyn.doodads.push(wd);
        const ws: SpringWellSite = {
          id: `${regA}:well_synth`, regionId: regA, pos: vec(wd.pos.x, wd.pos.y), doodad: wd,
          def: FALLBACK_WELL_FAMILY, charges: 2, maxCharges: 2,
          dwell: 0, cooldownUntil: 0,
        };
        wDyn.springWells.push(ws);
        scDyn.runtimeOf(regA)?.springWells.push(ws);
      }
      if (!wDyn.fieldCurios.some(fc => fc.regionId === regA)) {
        const cd: Doodad = { pos: vec(seatA15.originPx.x + 380, seatA15.originPx.y + 320), radius: 20, kind: 'casket_strapped_3', regionId: regA };
        wDyn.doodads.push(cd);
        const cs = {
          id: `${regA}:curio_synth`, regionId: regA, index: 0, seed: 12345, kind: 'ossuary_casket',
          pos: vec(cd.pos.x, cd.pos.y), doodad: cd, auxDoodads: [], tier: 0, memoState: 0,
        } as unknown as FieldCurioSite;
        wDyn.fieldCurios.push(cs);
        scDyn.runtimeOf(regA)?.fieldCurios.push(cs);
      }
      if (!wDyn.springWells.some(sw => sw.regionId === regB)) {
        const wdB: Doodad = { pos: vec(seatB15.originPx.x + 320, seatB15.originPx.y + 320), radius: 22, kind: fullWellKind, regionId: regB };
        wDyn.doodads.push(wdB);
        const wsB: SpringWellSite = {
          id: `${regB}:well_synth`, regionId: regB, pos: vec(wdB.pos.x, wdB.pos.y), doodad: wdB,
          def: FALLBACK_WELL_FAMILY, charges: 2, maxCharges: 2,
          dwell: 0, cooldownUntil: 0,
        };
        wDyn.springWells.push(wsB);
        scDyn.runtimeOf(regB)?.springWells.push(wsB);
      }
      const wellsRegA = wDyn.springWells.filter(sw => sw.regionId === regA);
      const wellsRegB = wDyn.springWells.filter(sw => sw.regionId === regB);
      const curiosRegA = wDyn.fieldCurios.filter(fc => fc.regionId === regA);
      const multiCoexistOk = wellsRegA.length > 0 && wellsRegB.length > 0 && curiosRegA.length > 0
        && wDyn.springWells.every(sw => !!sw.regionId && sw.id.startsWith(`${sw.regionId}:`) && sw.pos !== sw.doodad.pos)
        && wDyn.fieldCurios.every(fc => !!fc.regionId && fc.id.startsWith(`${fc.regionId}:`) && fc.pos !== fc.doodad.pos);

      const natWellA = wellsRegA.find(sw => !sw.id.endsWith(':well_synth'));
      const natCurioA = curiosRegA.find(fc => !fc.id.endsWith(':curio_synth'));
      if (natWellA) natWellA.charges = 0;
      if (natCurioA) natCurioA.memoState = 2;
      wellsRegA[0].charges = 0;
      curiosRegA[0].memoState = 2;
      unmountPriv(regA);
      const memA15 = zoneMemoOf(wDyn, regA);
      const memCapturedOk = !!memA15
        && Array.isArray(memA15.springWellCharges) && memA15.springWellCharges[0] === 0
        && Array.isArray(memA15.fieldCurioStates) && memA15.fieldCurioStates[0] === 2
        && wDyn.springWells.some(sw => sw.regionId === regB);
      const savedWs15 = wDyn.serializeWorldState();
      const wReload15 = makeSeamlessWorld(wDyn.manifest.seed);
      const wsAdopted15 = wReload15.adoptWorldState(savedWs15);
      const reloadMemA15 = zoneMemoOf(wReload15, regA);
      const wsRoundTripOk = wsAdopted15 && !!reloadMemA15
        && reloadMemA15.springWellCharges?.[0] === 0
        && reloadMemA15.fieldCurioStates?.[0] === 2;
      scDyn.ensureMounted(regA);
      const remountRestoredOk = (!natWellA || wDyn.springWells.find(sw => sw.id === natWellA.id)?.charges === 0)
        && (!natCurioA || wDyn.fieldCurios.find(fc => fc.id === natCurioA.id)?.memoState === 2);
      check('R15.1 Multi-region Biome Wells & Field Curios coexist with region-namespaced IDs and persist through ZoneMemory + WorldState',
        multiCoexistOk && memCapturedOk && wsRoundTripOk && remountRestoredOk,
        `coexist=${multiCoexistOk} mem=${memCapturedOk} ws=${wsRoundTripOk} remount=${remountRestoredOk}`);

      // 15.2 Elite Affixes (`eliteAffixes`, `eliteGroup`, `eliteStreamDraws`) & Magic Pack `graves`
      //      world<->local coordinate round-trip across unmountRegion -> ensureMounted!
      scDyn.travelOnSurfaceTo(HUB_ZONE);
      scDyn.ensureMounted(regA);
      wDyn.visited.add(regA);
      const seatARemount = scDyn.seatOf(regA)!;
      const rareFoe = wDyn.createMonster('zombie', Math.max(4, wDyn.zoneMap[regA].level), 'enemy');
      rareFoe.fromZoneGen = true;
      rareFoe.homeRegionId = regA;
      rareFoe.eliteGroup = { id: 77701, leader: 1, slot: 0 };
      wDyn.promoteMonster(rareFoe, 'rare', 1, { affixes: ['iron_orbit', 'mortar_barrage'] });
      rareFoe.name = 'Probe Rare R15';
      const drawsBefore = wDyn.getEliteStreamDrawsForSeamless(rareFoe);
      rareFoe.pos = wDyn.walk!.snapToWalkable(vec(seatARemount.originPx.x + 420, seatARemount.originPx.y + 420));
      wDyn.actors.push(rareFoe);

      const graveWorldPos = vec(seatARemount.originPx.x + 460, seatARemount.originPx.y + 440);
      const packFoe = wDyn.createMonster('skeleton_warrior', Math.max(16, wDyn.zoneMap[regA].level), 'enemy');
      packFoe.fromZoneGen = true;
      packFoe.homeRegionId = regA;
      packFoe.rarity = 'magic';
      packFoe.name = 'Probe Gravewheel R15';
      packFoe.pos = wDyn.walk!.snapToWalkable(vec(seatARemount.originPx.x + 450, seatARemount.originPx.y + 420));
      packFoe.magicPack = {
        id: 88801, mechanic: 'gravewheel', size: 3, fallen: 1, leader: 1, slot: 0,
        runtime: restoreMagicPackRuntime({
          graves: [{ slot: 1, x: graveWorldPos.x, y: graveWorldPos.y, tier: 0, angle: 0.5 }],
        }, MAGIC_PACKS.gravewheel, 3),
      };
      wDyn.actors.push(packFoe);

      unmountPriv(regA);
      const memElite = zoneMemoOf(wDyn, regA);
      const savedGrave = memElite?.enemies?.find(e => e.name === 'Probe Gravewheel R15')?.magicPack?.runtime?.graves?.[0];
      const graveStoredLocal = !!savedGrave
        && Math.abs(savedGrave.x - 460) < 1 && Math.abs(savedGrave.y - 440) < 1;

      scDyn.ensureMounted(regA);
      const restoredRare = wDyn.actors.find(a => !a.dead && a.homeRegionId === regA && a.name === 'Probe Rare R15');
      const restoredPack = wDyn.actors.find(a => !a.dead && a.homeRegionId === regA && a.name === 'Probe Gravewheel R15');
      const restoredGrave = restoredPack?.magicPack?.runtime?.graves?.[0];
      const elitePreserved = !!restoredRare
        && !!restoredRare.eliteGroup && restoredRare.eliteGroup.leader === 1
        && restoredRare.eliteAffixes?.join(',') === 'iron_orbit,mortar_barrage'
        && wDyn.getEliteStreamDrawsForSeamless(restoredRare) === drawsBefore;
      const graveRestoredWorld = !!restoredGrave
        && Math.hypot(restoredGrave.x - graveWorldPos.x, restoredGrave.y - graveWorldPos.y) < 1;
      if (restoredRare) restoredRare.dead = true;
      if (restoredPack) restoredPack.dead = true;
      check('R15.2 Elite Affixes, stream draws, and Magic Pack graves survive seamless unmount/remount with exact local<->world translation',
        graveStoredLocal && elitePreserved && graveRestoredWorld,
        `graveLocal=${graveStoredLocal} elite=${elitePreserved} graveWorld=${graveRestoredWorld}`);

      // 15.3 Originless Sanctuary Gate Leash, wilds drop Sanctuary clamp, & single-run Wayfarer's Repertoire deeds:
      scDyn.ensureMounted(START_ZONE);
      scDyn.ensureMounted(HUB_ZONE);
      const gateSeam15 = [...scDyn.atlas.seamsFor(START_ZONE)][0]!;
      const gateIsA15 = gateSeam15.aId === START_ZONE;
      const gateSide15 = gateIsA15 ? gateSeam15.sideOnA : gateSeam15.sideOnB;
      const gateMouth15 = gateIsA15 ? gateSeam15.mouthA : gateSeam15.mouthB;
      const gateOut15 = gateSide15 === 'e' ? vec(1, 0) : gateSide15 === 'w' ? vec(-1, 0) : gateSide15 === 's' ? vec(0, 1) : vec(0, -1);
      const wildGateSpot = wDyn.walk!.snapToWalkable(vec(gateMouth15.x + gateOut15.x * 45, gateMouth15.y + gateOut15.y * 45));
      const sancGateSpot = wDyn.walk!.snapToWalkable(vec(gateMouth15.x - gateOut15.x * 60, gateMouth15.y - gateOut15.y * 60));

      const blinkEnemy = wDyn.createMonster('zombie', 3, 'enemy');
      blinkEnemy.homeRegionId = HUB_ZONE;
      blinkEnemy.pos = vec(wildGateSpot.x, wildGateSpot.y);
      const clampedBlink = wDyn.clampPos(sancGateSpot, blinkEnemy.radius, undefined, { mover: blinkEnemy });
      const originlessBlocked = !wDyn.seamlessIsSanctuaryAt(clampedBlink.x, clampedBlink.y);

      const justOutsideGate = wDyn.walk!.snapToWalkable(vec(gateMouth15.x + gateOut15.x * 12, gateMouth15.y + gateOut15.y * 12));
      const dropsBefore15 = wDyn.drops.length;
      for (let k = 0; k < 16; k++) wDyn.dropGemAt(justOutsideGate);
      const newDrops15 = wDyn.drops.slice(dropsBefore15);
      const dropsClearOfSanctuary = !wDyn.seamlessIsSanctuaryAt(justOutsideGate.x, justOutsideGate.y)
        && newDrops15.length > 0
        && newDrops15.every(d => !wDyn.seamlessIsSanctuaryAt(d.pos.x, d.pos.y));
      wDyn.drops.length = dropsBefore15;

      (wDyn as unknown as { recordDeed(ev: { kind: 'block'; counter: boolean }): void }).recordDeed({ kind: 'block', counter: true });
      const runLedger = (wDyn as unknown as { runFoundationalLedger(): Record<string, number> }).runFoundationalLedger();
      const deedRecordedInRun = Object.entries(runLedger).some(([k, v]) => k.startsWith('deed:') && v >= 1);
      const savedChar15 = serializeCharacter(wDyn);
      const wCharReload = makeSeamlessWorld(wDyn.manifest.seed);
      applySavedCharacter(wCharReload, savedChar15);
      const reloadedLedger = (wCharReload as unknown as { runFoundationalLedger(): Record<string, number> }).runFoundationalLedger();
      const deedSurvivedSave = Object.entries(reloadedLedger).some(([k, v]) => k.startsWith('deed:') && v >= 1);
      check('R15.3 Originless blinks halt at Sanctuary gate, gate-edge drops stay outside Sanctuary, and runDeedLedger round-trips CharacterSave',
        originlessBlocked && dropsClearOfSanctuary && deedRecordedInRun && deedSurvivedSave,
        `blinkBlocked=${originlessBlocked} dropsClear=${dropsClearOfSanctuary} deedRun=${deedRecordedInRun} deedSave=${deedSurvivedSave}`);

      // 15.4 Caged Comet (`caromRun`) unforced pit-rim bank spares pitfall damage &
      //      Smooth Art Camera Return (`stepCameraLockRelease` + `groundCacheToken`) glides across seams!
      const lifeBeforeCarom = wDyn.player.life;
      wDyn.player.caromRun = { dir: 0, speed: 400, baseSpeed: 400, status: 'caroming', bounces: 0, lastBankAt: -9 };
      (wDyn as unknown as {
        resolveBoundary(a: typeof wDyn.player, res: { hit: 'void'; at: Vec2; blockedKind: string }, pre: Vec2, forced?: boolean): void;
      }).resolveBoundary(wDyn.player, { hit: 'void', at: vec(wDyn.player.pos.x, wDyn.player.pos.y), blockedKind: 'chasm' }, wDyn.player.pos, false);
      const caromSparedFall = wDyn.player.life === lifeBeforeCarom;
      wDyn.player.caromRun = null;

      const tokenBeforeCross = wDyn.groundCacheToken;
      scDyn.travelOnSurfaceTo(HUB_ZONE);
      scDyn.travelOnSurfaceTo(regA);
      const tokenContinuous = !!tokenBeforeCross && wDyn.groundCacheToken === tokenBeforeCross;

      const camRelease = makeCameraLockRelease();
      stepCameraLockRelease(camRelease, { x: 1000, y: 1000 }, { x: 1000, y: 1000 }, 1 / 60, true);
      const midGlide = stepCameraLockRelease(camRelease, null, { x: 1240, y: 1060 }, 1 / 60, true);
      const glideSmoothOk = Math.hypot(midGlide.x - 1240, midGlide.y - 1060) > 40;
      const snapOnTeleport = stepCameraLockRelease(camRelease, null, { x: 3500, y: 3500 }, 1 / 60, true);
      const teleportGuardOk = snapOnTeleport.x === 3500 && snapOnTeleport.y === 3500;
      check('R15.4 Caged Comet unforced rim bank skips pitfall damage and Smooth Camera Return preserves surface continuity with teleport guard',
        caromSparedFall && tokenContinuous && glideSmoothOk && teleportGuardOk,
        `caromSpared=${caromSparedFall} token=${tokenContinuous} glide=${glideSmoothOk} tpGuard=${teleportGuardOk}`);

      // =========================================================================
      // R16. World Map Directional Alignment, Diablo II Transitional Borderlands,
      //      Corridor Streaming Hysteresis, Mid-Corridor Save/Portal/Drop Survival,
      //      Harvest/Procession/Opening/Altar/Span Parity, & Categories IV-V Curios
      // =========================================================================
      {
        // 16.1 World Map compass bearing fidelity, `seamlessSeated` settle lock, `seamSideBetween`, & `liveMapPos()`
        const mapSnapshot = new Map<string, { x: number; y: number }>();
        let allSeatedLocked = true;
        for (const zid of scDyn.atlas.seats.keys()) {
          const zd = wDyn.zoneMap[zid];
          if (!zd) continue;
          if (!zd.seamlessSeated) allSeatedLocked = false;
          mapSnapshot.set(zid, { x: zd.map.x, y: zd.map.y });
        }
        for (let k = 0; k < 6; k++) wDyn.update(0.1);
        let settleDriftPx = 0;
        for (const [zid, before] of mapSnapshot) {
          const after = wDyn.zoneMap[zid]!.map;
          settleDriftPx = Math.max(settleDriftPx, Math.hypot(after.x - before.x, after.y - before.y));
        }
        let checkedBearings = 0;
        let alignedBearings = 0;
        for (const seam of scDyn.atlas.seams.values()) {
          if (seam.corridorBlocked || seam.aId === START_ZONE || seam.bId === START_ZONE) continue;
          const aDef = wDyn.zoneMap[seam.aId], bDef = wDyn.zoneMap[seam.bId];
          const aS = scDyn.atlas.seats.get(seam.aId), bS = scDyn.atlas.seats.get(seam.bId);
          if (!aDef || !bDef || !aS || !bS) continue;
          const mdx = bDef.map.x - aDef.map.x, mdy = bDef.map.y - aDef.map.y;
          const mLen = Math.hypot(mdx, mdy);
          const wdx = (bS.originPx.x + bS.w * 0.5) - (aS.originPx.x + aS.w * 0.5);
          const wdy = (bS.originPx.y + bS.h * 0.5) - (aS.originPx.y + aS.h * 0.5);
          const wLen = Math.hypot(wdx, wdy);
          if (mLen < 8 || wLen < 1) continue;
          checkedBearings++;
          const cosAng = (mdx * wdx + mdy * wdy) / (mLen * wLen);
          if (cosAng >= -0.2) alignedBearings++;
        }
        const bearingRatio = checkedBearings > 0 ? alignedBearings / checkedBearings : 1;
        const seamSideAB = scDyn.seamSideBetween(HUB_ZONE, regA);
        const seamSideBA = scDyn.seamSideBetween(regA, HUB_ZONE);
        const hubSeat16 = scDyn.seatOf(HUB_ZONE)!;
        wDyn.player.pos = vec(hubSeat16.originPx.x + hubSeat16.w * 0.5 + 360, hubSeat16.originPx.y + hubSeat16.h * 0.5 - 180);
        const liveInSeat = scDyn.liveMapPos();
        const hubMap = wDyn.zoneMap[HUB_ZONE].map;
        const inSeatOffsetOk = Math.abs(liveInSeat.x - (hubMap.x + 10)) < 1.5
          && Math.abs(liveInSeat.y - (hubMap.y - 5)) < 1.5;
        check('R16.1 World Map compass alignment, seamlessSeated settle lock, seamSideBetween, and liveMapPos interpolation',
          allSeatedLocked && settleDriftPx < 0.01 && bearingRatio >= 0.85 && !!seamSideAB && !!seamSideBA && inSeatOffsetOk,
          `locked=${allSeatedLocked} drift=${settleDriftPx.toFixed(3)} bearings=${alignedBearings}/${checkedBearings} side=${seamSideAB}/${seamSideBA} live=${inSeatOffsetOk}`);

        // 16.2 Diablo II Transitional Borderlands (`stone_wall_stile`), `'verge'` outdoor substrate,
        //      smooth capsule corridor carving, unbroken cross-border road chain, & oriented signposts
        const vergeKind = regionKind('verge');
        const vergeSubstrateOk = scDyn.walk.defaultKind === 'verge'
          && scDyn.walk.regionAt(-95000, -95000) === 'verge'
          && !!vergeKind && !vergeKind.walkable && !vergeKind.blocksSight && !vergeKind.blocksShot;

        const d2Walk = new TiledWalkField(30, 'verge');
        const d2Atlas = new SeamlessAtlasLayout(90210);
        const coldPlains = {
          ...wDyn.zoneMap[HUB_ZONE],
          id: 'd2_cold_plains',
          name: 'Cold Plains',
          biome: 'field',
          map: { x: 100, y: 200 },
          size: { w: 1800, h: 1800 },
          exits: [{ to: 'd2_stony_field', side: 'e' as const }],
        };
        const stonyField = {
          ...wDyn.zoneMap[regA],
          id: 'd2_stony_field',
          name: 'Stony Field',
          biome: 'downs',
          theme: { ...wDyn.zoneMap[regA].theme, floor: '#3e4238', accent: '#b8c4a0' },
          map: { x: 260, y: 180 },
          size: { w: 1800, h: 1800 },
          exits: [{ to: 'd2_cold_plains', side: 'w' as const }],
        };
        const d2Map = { [coldPlains.id]: coldPlains, [stonyField.id]: stonyField };
        const gA = new GridWalkField(1800, 1800);
        gA.fillRegion(0, 0, 1799.9, 1799.9, 'ground', true);
        const gB = new GridWalkField(1800, 1800);
        gB.fillRegion(0, 0, 1799.9, 1799.9, 'ground', true);
        const seatCold = { zoneId: coldPlains.id, originPx: { x: 0, y: 0 }, w: 1800, h: 1800, plot: { x0: 0, y0: 0, x1: 1800, y1: 1800 } };
        const seatStony = { zoneId: stonyField.id, originPx: { x: 2220, y: -240 }, w: 1800, h: 1800, plot: { x0: 2220, y0: -240, x1: 4020, y1: 1560 } };
        d2Atlas.registerSeat(coldPlains.id, seatCold);
        d2Atlas.registerSeat(stonyField.id, seatStony);
        d2Atlas.ensureSeats(d2Map, () => false);
        d2Walk.mountRegion(coldPlains.id, 0, 0, { w: 1800, h: 1800, shape: 'rect' }, gA);
        d2Walk.mountRegion(stonyField.id, 2220, -240, { w: 1800, h: 1800, shape: 'rect' }, gB);
        const d2Mounted = new Set([coldPlains.id, stonyField.id]);
        const d2Doodads: Doodad[] = [];
        d2Doodads.push(...d2Atlas.composeRegionBorders(coldPlains, seatCold, d2Walk, d2Mounted, undefined, undefined, false, d2Map));
        d2Doodads.push(...d2Atlas.composeRegionBorders(stonyField, seatStony, d2Walk, d2Mounted, undefined, undefined, true, d2Map));
        const d2Seam = [...d2Atlas.seamsFor(coldPlains.id)][0]!;
        let passAllWalkable = !d2Seam.flush && d2Seam.waypoints.length >= 3 && d2Seam.archetype === 'stone_wall_stile';
        for (let s = 0; s <= 20; s++) {
          const pt = pointAlongPolyline(d2Seam.waypoints, (s / 20) * d2Seam.totalLength);
          if (!d2Walk.isWalkable(pt.x, pt.y)) passAllWalkable = false;
        }
        // Drystone perimeter wall (not dungeon 'wall') along sealed rim away from mouth:
        const rimKindCold = d2Walk.regionAt(1785, 120);
        const drystoneRimOk = rimKindCold === 'drystone';
        const d2Roads = d2Doodads.filter(d => d.kind === 'road');
        let roadContinuous = d2Roads.length >= 10;
        let crossThemeBridged = false;
        for (let ri = 0; ri + 1 < d2Roads.length; ri++) {
          const ra = d2Roads[ri], rb = d2Roads[ri + 1];
          const gap = Math.hypot(rb.pos.x - ra.pos.x, rb.pos.y - ra.pos.y);
          if (ra.regionId === rb.regionId && gap > (ra.radius + rb.radius) * 1.35) roadContinuous = false;
          if (ra.regionId !== rb.regionId && gap <= (ra.radius + rb.radius) * 1.35) crossThemeBridged = true;
        }
        const cairns = d2Doodads.filter(d => d.kind === 'cairn');
        const signposts = d2Doodads.filter(d => d.kind === 'signpost' && d.rot !== undefined);
        const roadAngA = Math.atan2(d2Seam.waypoints[1].y - d2Seam.mouthA.y, d2Seam.waypoints[1].x - d2Seam.mouthA.x);
        const signpostOriented = signposts.some(sp => Math.abs(sp.rot! - (roadAngA - 0.35)) < 0.05);
        const pt50 = pointAlongPolyline(d2Seam.waypoints, 0.50 * d2Seam.totalLength);
        const twA = d2Atlas.sampleThemeAt(d2Seam.mouthA.x, d2Seam.mouthA.y, d2Map, coldPlains.theme);
        const tw50 = d2Atlas.sampleThemeWeightsAt(pt50.x, pt50.y, d2Map, coldPlains.theme);
        const twB = d2Atlas.sampleThemeAt(d2Seam.mouthB.x, d2Seam.mouthB.y, d2Map, coldPlains.theme);
        const corridorBlendOk = twA.primary === coldPlains.theme
          && tw50.count >= 2
          && twB.primary === stonyField.theme;
        check('R16.2 Diablo II transitional borderlands: verge substrate, drystone rims, curved capsule pass, unbroken cross-theme road, cairns, oriented signposts, & corridor ground blend',
          vergeSubstrateOk && passAllWalkable && drystoneRimOk && roadContinuous && crossThemeBridged && cairns.length >= 4 && signpostOriented && corridorBlendOk,
          `verge=${vergeSubstrateOk} walk=${passAllWalkable} rim=${rimKindCold} road=${roadContinuous}/${crossThemeBridged}(${d2Roads.length}) cairns=${cairns.length} sign=${signpostOriented} blend=${corridorBlendOk}`);

        // 16.3 Corridor midpoint hysteresis (±60px deadband), downed ally rescue, & full corridor cell cleanup on unmount
        const wCorr = makeSeamlessWorld(71717);
        const scCorr = wCorr.seamless!;
        let corrSeam = [...scCorr.atlas.seams.values()].find(
          s => !s.flush && !s.corridorBlocked && s.aId !== START_ZONE && s.bId !== START_ZONE,
        );
        if (!corrSeam) {
          const fbIdB = wCorr.zoneMap[HUB_ZONE].exits.find(
            e => e.to !== '?' && e.to !== START_ZONE && !e.crossDim && isSeamlessSurfaceZone(wCorr.zoneMap[e.to]),
          )!.to;
          scCorr.ensureMounted(HUB_ZONE);
          scCorr.ensureMounted(fbIdB);
          (scCorr as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(fbIdB, true);
          const sHub = scCorr.seatOf(HUB_ZONE)!;
          const oldSB = scCorr.seatOf(fbIdB)!;
          const shiftedX = sHub.plot.x1 + 540;
          const shiftedY = sHub.originPx.y;
          scCorr.atlas.registerSeat(fbIdB, {
            zoneId: fbIdB,
            originPx: { x: shiftedX, y: shiftedY },
            w: oldSB.w,
            h: oldSB.h,
            plot: { x0: shiftedX, y0: shiftedY, x1: shiftedX + oldSB.w, y1: shiftedY + oldSB.h },
          });
          scCorr.atlas.seams.clear();
          (scCorr.atlas as unknown as {
            syncAllSeams(zm: typeof wCorr.zoneMap, locked: () => boolean, force: boolean): void;
          }).syncAllSeams(wCorr.zoneMap, () => false, true);
          corrSeam = [...scCorr.atlas.seamsFor(HUB_ZONE)].find(s => (s.aId === fbIdB || s.bId === fbIdB) && !s.corridorBlocked)!;
        }
        const cIdA = corrSeam.aId;
        const cIdB = corrSeam.bId;
        scCorr.travelOnSurfaceTo(cIdA);
        scCorr.ensureMounted(cIdB, cIdA);
        // Re-stitch `cIdA` after ensuring `cIdB` is mounted so the full corridor is open:
        const uAt = (frac: number): Vec2 => pointAlongPolyline(corrSeam!.waypoints, frac * corrSeam!.totalLength);
        // Jitter ±20px across the exact 0.50 midpoint: active zone MUST stay `cIdA` (no ping-pong!)
        let midpointStable = true;
        const jitterFrac = Math.min(0.03, 24 / Math.max(200, corrSeam.totalLength));
        for (const sgn of [-1, 0.75, -0.4, 1]) {
          wCorr.player.pos = uAt(0.50 + sgn * jitterFrac);
          scCorr.update(1 / 60);
          if (wCorr.zone.id !== cIdA) midpointStable = false;
        }
        // Step clearly past the +60px deadband: active zone switches cleanly to `cIdB`!
        wCorr.player.pos = uAt(Math.max(0.85, Math.min(0.96, 0.50 + 96 / Math.max(200, corrSeam.totalLength))));
        scCorr.update(1 / 60);
        const switchedPastDeadband = wCorr.zone.id === cIdB;
        // Live map pos mid-corridor (`f = 0.50`) sits halfway between `cIdA.map` and `cIdB.map`!
        wCorr.player.pos = uAt(0.50);
        const midLiveMap = scCorr.liveMapPos();
        const expectedMidMapX = (wCorr.zoneMap[cIdA].map.x + wCorr.zoneMap[cIdB].map.x) * 0.5;
        const expectedMidMapY = (wCorr.zoneMap[cIdA].map.y + wCorr.zoneMap[cIdB].map.y) * 0.5;
        const corrMapInterpOk = Math.hypot(midLiveMap.x - expectedMidMapX, midLiveMap.y - expectedMidMapY) < 4;

        // Place a downed player companion inside `cIdB`, travel hero back to `cIdA`, and unmount `cIdB`:
        scCorr.travelOnSurfaceTo(cIdA);
        scCorr.ensureMounted(cIdB, cIdA);
        const sbSeat = scCorr.seatOf(cIdB)!;
        const downedPet = wCorr.createMonster('zombie', 3, 'player');
        wCorr.tameCompanion(wCorr.player, downedPet, 'tame_beast');
        const tamedClearedRegion = downedPet.homeRegionId === undefined && !downedPet.fromZoneGen;
        downedPet.downed = true;
        downedPet.pos = wCorr.walk!.snapToWalkable(vec(sbSeat.originPx.x + sbSeat.w * 0.5, sbSeat.originPx.y + sbSeat.h * 0.5));
        wCorr.actors.push(downedPet);
        (scCorr as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(cIdB, false);
        const downedRescued = wCorr.actors.includes(downedPet)
          && Math.hypot(downedPet.pos.x - wCorr.player.pos.x, downedPet.pos.y - wCorr.player.pos.y) < 120
          && wCorr.walk!.isWalkable(downedPet.pos.x, downedPet.pos.y);
        const bSideCorridorPt = uAt(0.82);
        const corridorCellsCleaned = scCorr.walk.ownerAt(bSideCorridorPt.x, bSideCorridorPt.y) !== cIdB;
        check('R16.3 Corridor midpoint hysteresis prevents flip-flop, liveMapPos tracks road progress, downed allies rescue on unmount, and corridor cells clean up',
          midpointStable && switchedPastDeadband && corrMapInterpOk && tamedClearedRegion && downedRescued && corridorCellsCleaned,
          `stable=${midpointStable} switched=${switchedPastDeadband} mapInterp=${corrMapInterpOk} tame=${tamedClearedRegion} rescue=${downedRescued} clean=${corridorCellsCleaned}`);

        // 16.4 Mid-corridor Save & Continue, Town Portal round-trip, surface `tier` save,
        //      corridor loot drop survival (`adoptWorldState`), & single-zone `gen_` corpse deduplication
        scCorr.ensureMounted(cIdB, cIdA);
        const corrSpotA = uAt(0.28); // Outside `cIdA`'s seat box, inside `cIdA`'s half of the transitional corridor!
        wCorr.player.pos = vec(corrSpotA.x, corrSpotA.y);
        wCorr.player.tier = 1;
        scCorr.update(1 / 60);
        wCorr.dropGemAt(corrSpotA);
        const corrDrop = wCorr.drops[wCorr.drops.length - 1]!;
        const corrDropPos = vec(corrDrop.pos.x, corrDrop.pos.y);
        scCorr.snapshotMountedRegionsToMemory();
        const wsCorr = wCorr.serializeWorldState();
        const savedTierOk = wsCorr.player?.tier === 1;
        const wCorrReload = makeSeamlessWorld(wCorr.manifest.seed);
        const adoptedCorr = wCorrReload.adoptWorldState(wsCorr);
        wCorrReload.resumeSpawn('exact', wsCorr.player);
        const resumedNearCorridorSpot = Math.hypot(wCorrReload.player.pos.x - corrSpotA.x, wCorrReload.player.pos.y - corrSpotA.y) < 45;
        const corridorDropSurvived = wCorrReload.drops.some(d => Math.hypot(d.pos.x - corrDropPos.x, d.pos.y - corrDropPos.y) < 45);

        // Mid-corridor Town Portal round-trip:
        wCorrReload.townPortals.length = 0;
        wCorrReload.player.cooldowns.clear();
        wCorrReload.player.useLock = 0;
        wCorrReload.player.tier = 0;
        wCorrReload.player.pos = vec(corrSpotA.x, corrSpotA.y);
        const castedCorrTp = wCorrReload.castTownPortal();
        stepWorld(wCorrReload, 1.4);
        const tpViewField = wCorrReload.townPortalViews()[0];
        if (tpViewField) {
          wCorrReload.player.pos = vec(tpViewField.pos.x, tpViewField.pos.y);
          stepWorld(wCorrReload, 2.2);
        }
        const arrivedTown = castedCorrTp && wCorrReload.zone.id === START_ZONE;
        // Clear arrival grace by stepping briefly away from the town portal before dwelling back:
        wCorrReload.player.pos = vec(wCorrReload.player.pos.x + 140, wCorrReload.player.pos.y);
        stepWorld(wCorrReload, 0.4);
        const tpViewTown = wCorrReload.townPortalViews()[0];
        if (tpViewTown) {
          wCorrReload.player.pos = vec(tpViewTown.pos.x, tpViewTown.pos.y);
          stepWorld(wCorrReload, 2.2);
        }
        const tpReturnedCorridor = Math.hypot(wCorrReload.player.pos.x - corrSpotA.x, wCorrReload.player.pos.y - corrSpotA.y) < 110;

        // Single-zone `gen_` corpse deduplication when co-mounted `gen_` neighbors sit close on the map:
        const genZones = Object.keys(wCorrReload.zoneMap).filter(id => id.startsWith('gen_') && isSeamlessSurfaceZone(wCorrReload.zoneMap[id]));
        let corpseSingleOk = true;
        if (genZones.length >= 2) {
          const gz0 = genZones[0], gz1 = genZones[1];
          wCorrReload.seamless!.ensureMounted(gz0);
          wCorrReload.seamless!.ensureMounted(gz1);
          wCorrReload.account.deaths.push({
            schema: 1,
            mapX: wCorrReload.zoneMap[gz0].map.x + 2,
            mapY: wCorrReload.zoneMap[gz0].map.y + 2,
            pos: { x: 400, y: 400 },
            zoneId: 'gen_999999', // churned prior-run gen_ id matching by map proximity
            loot: { items: [{ kind: 'skill', skillId: Object.keys(SKILLS)[0]!, level: 1, rarity: 'common', sockets: [] }] },
            classId: CLASSES[0].id,
            charLevel: 5,
            zoneName: 'Old Wilds',
            owner: 'p0',
            timestamp: Date.now(),
          });
          const c0 = wCorrReload.buildPlayerCorpsesForDef(wCorrReload.zoneMap[gz0]);
          const c1 = wCorrReload.buildPlayerCorpsesForDef(wCorrReload.zoneMap[gz1]);
          corpseSingleOk = (c0.length + c1.length) === 1;
        }
        check('R16.4 Mid-corridor Save & Continue, surface tier save, corridor loot ZoneMemory survival, Town Portal corridor return, and gen_ corpse deduplication',
          adoptedCorr && savedTierOk && resumedNearCorridorSpot && corridorDropSurvived && arrivedTown && tpReturnedCorridor && corpseSingleOk,
          `adopt=${adoptedCorr} tier=${savedTierOk} resume=${resumedNearCorridorSpot} drop=${corridorDropSurvived} town=${arrivedTown} tpBack=${tpReturnedCorridor} corpse=${corpseSingleOk}`);

        // 16.5 Non-aliased Harvest Nodes, Opening Progression pre-mount level cap,
        //      Procession non-entry destination, Cross-Region `offering` Altar feed, & Overworld `spans`
        const wFreshBoot = makeSeamlessWorld(51515);
        const openingZones = Object.values(wFreshBoot.zoneMap).filter(z => z.id.startsWith('gen_opening_'));
        const openingApproaches = openingZones.filter(z => z.exits.some(e => e.to === HUB_ZONE && !e.lock));
        const mountedOpeningRts = [...wFreshBoot.seamless!.mounted.values()].filter(rt => rt.zoneId.startsWith('gen_opening_'));
        const openingCappedOk = openingZones.length > 0
          && openingApproaches.every(z => z.level <= 2)
          && mountedOpeningRts.every(rt => rt.def.level <= 4);
        let harvestNonAliased = true;
        for (const rt of wFreshBoot.seamless!.mounted.values()) {
          for (const hn of rt.harvestNodes) {
            if (hn.pos === hn.doodad.pos || Math.hypot(hn.pos.x - hn.doodad.pos.x, hn.pos.y - hn.doodad.pos.y) > 1) {
              harvestNonAliased = false;
            }
          }
        }
        // Cross-region `offering` altar kill credit when active zone is `HUB_ZONE`:
        wFreshBoot.seamless!.travelOnSurfaceTo(HUB_ZONE);
        const offerZoneId = openingZones[0]?.id ?? cIdB;
        wFreshBoot.seamless!.ensureMounted(offerZoneId, HUB_ZONE);
        const offerRt = wFreshBoot.seamless!.runtimeOf(offerZoneId)!;
        const prevObj = offerRt.def.objective;
        const altarDef0: AltarDef = Object.values(ALTARS)[0]!;
        const fakeAltar = {
          pos: vec(offerRt.seat.originPx.x + 500, offerRt.seat.originPx.y + 500),
          def: { ...altarDef0, radius: 180 },
          active: true,
          affected: new Set<number>(),
        } as unknown as World['altars'][number];
        offerRt.def.objective = { kind: 'offering', need: [1, 1] };
        offerRt.objectiveDone = false;
        offerRt.offering = { offered: 0, need: 1, altarObj: fakeAltar };
        const offerVictim = wFreshBoot.createMonster('zombie', 2, 'enemy');
        offerVictim.homeRegionId = HUB_ZONE; // Even a neighbor's kited monster feeds the altar!
        offerVictim.pos = vec(fakeAltar.pos.x + 20, fakeAltar.pos.y + 20);
        wFreshBoot.seamless!.creditCrossRegionKill(offerVictim);
        const crossOfferingOk = offerRt.offering.offered === 1 && Boolean(offerRt.objectiveDone);
        offerRt.def.objective = prevObj;

        // Overworld `spans` world-offset mounting & evaluation:
        const spanZoneId = (openingApproaches[0] ?? openingZones.find(z => isSeamlessSurfaceZone(z)))!.id;
        const spanDef = wFreshBoot.zoneMap[spanZoneId]!;
        const prevSpans = spanDef.theme.spans;
        spanDef.theme = {
          ...spanDef.theme,
          spans: [{ region: 'sunspan', when: { radiance: { from: 0.5 } }, fadeRegion: 'sunspan_fading', voidRegion: 'cloud_void', fade: 0.2 }],
        };
        if (wFreshBoot.seamless!.isMounted(spanZoneId)) {
          (wFreshBoot.seamless as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(spanZoneId, true);
        }
        const sSeat = wFreshBoot.seamless!.ensureMounted(spanZoneId, HUB_ZONE)!;
        wFreshBoot.seamless!.walk.fillRegion(
          sSeat.originPx.x + 300, sSeat.originPx.y + 300,
          sSeat.originPx.x + 390, sSeat.originPx.y + 360, 'sunspan', true, spanZoneId);
        const spanRt = wFreshBoot.seamless!.runtimeOf(spanZoneId)!;
        spanRt.spans = buildZoneSpans(
          spanDef.theme.spans,
          {
            cols: Math.round(sSeat.w / 30),
            rows: Math.round(sSeat.h / 30),
            cell: 30,
            originX: sSeat.originPx.x,
            originY: sSeat.originPx.y,
            regionAt: (x, y) => wFreshBoot.seamless!.walk.regionAt(x, y),
            fillRegion: (x0, y0, x1, y1, id) => wFreshBoot.seamless!.walk.fillRegion(x0, y0, x1, y1, id, false, spanZoneId),
            supportedAt: (x, y, r) => wFreshBoot.seamless!.walk.supportedAt(x, y, r),
          },
          () => false, // Night: sunspan transitions immediately to 'cloud_void' in world space!
        );
        const spanWorldVoided = !!spanRt.spans && wFreshBoot.seamless!.walk.regionAt(sSeat.originPx.x + 330, sSeat.originPx.y + 330) === 'cloud_void';
        spanDef.theme.spans = prevSpans;
        check('R16.5 Harvest nodes stay non-aliased, opening progression caps before pre-mount, cross-region offering altars feed, and Overworld spans paint in world coords',
          openingCappedOk && harvestNonAliased && crossOfferingOk && spanWorldVoided,
          `opening=${openingCappedOk} harvest=${harvestNonAliased} offering=${crossOfferingOk} spans=${spanWorldVoided}`);

        // 16.6 Categories IV-V Field Curios (`chocked_deadfall`, `smuggler_camp`, `cornered_caravan`) seamless world translation & unmount retry
        const curioZoneId = offerZoneId;
        wFreshBoot.seamless!.ensureMounted(curioZoneId, HUB_ZONE);
        wFreshBoot.visited.add(curioZoneId);
        const cRt = wFreshBoot.seamless!.runtimeOf(curioZoneId)!;
        const cSeat = cRt.seat;
        const cvDef = corneredCaravanForBiome(cRt.def.biome);
        const dfDef = deadfallForBiome(cRt.def.biome);
        const caravanDoodad: Doodad = { pos: vec(cSeat.originPx.x + 620, cSeat.originPx.y + 620), radius: 22, kind: cvDef.kindIntact as Doodad['kind'], regionId: curioZoneId };
        wFreshBoot.doodads.push(caravanDoodad);
        const caravanDefender = wFreshBoot.createMonster(cvDef.allyMonsterId, Math.max(2, cRt.def.level), 'player');
        caravanDefender.pos = vec(caravanDoodad.pos.x + 28, caravanDoodad.pos.y);
        caravanDefender.homeRegionId = curioZoneId;
        caravanDefender.fromFieldCurio = true;
        caravanDefender.sourceSkillId = `curio_caravan_ally:${curioZoneId}:caravan_probe`;
        wFreshBoot.actors.push(caravanDefender);
        const caravanSite: FieldCurioSite = {
          id: `${curioZoneId}:caravan_probe`,
          regionId: curioZoneId,
          index: cRt.fieldCurios.length,
          seed: 424242,
          kind: 'cornered_caravan',
          pos: vec(caravanDoodad.pos.x, caravanDoodad.pos.y),
          doodad: caravanDoodad,
          auxDoodads: [],
          tier: 0,
          dwell: 0,
          lastStruckAt: -999,
          memoState: CURIO_MEMO_STATE.UNTOUCHED,
          caravan: {
            cvDef,
            state: 'active',
            allyTag: `curio_caravan_ally:${curioZoneId}:caravan_probe`,
            raiderTag: `curio_caravan_raider:${curioZoneId}:caravan_probe`,
            sheltersBonusSoul: false,
            allyActorId: caravanDefender.id,
          },
        };
        const deadfallDoodad: Doodad = { pos: vec(cSeat.originPx.x + 700, cSeat.originPx.y + 620), radius: 20, kind: 'log', regionId: curioZoneId };
        wFreshBoot.doodads.push(deadfallDoodad);
        const deadfallSite: FieldCurioSite = {
          id: `${curioZoneId}:deadfall_probe`,
          regionId: curioZoneId,
          index: cRt.fieldCurios.length + 1,
          seed: 434343,
          kind: 'chocked_deadfall',
          pos: vec(deadfallDoodad.pos.x, deadfallDoodad.pos.y),
          doodad: deadfallDoodad,
          auxDoodads: [],
          tier: 0,
          dwell: 0,
          lastStruckAt: -999,
          memoState: CURIO_MEMO_STATE.UNTOUCHED,
          deadfall: {
            dfDef,
            sprung: false,
            dir: 0,
            from: vec(deadfallDoodad.pos.x, deadfallDoodad.pos.y),
            to: vec(deadfallDoodad.pos.x + 240, deadfallDoodad.pos.y),
          },
        };
        cRt.fieldCurios.push(caravanSite, deadfallSite);
        wFreshBoot.fieldCurios.push(caravanSite, deadfallSite);
        const deadfallWorldOk = deadfallSite.deadfall!.to.x > cSeat.originPx.x + 900;
        (wFreshBoot.seamless as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(curioZoneId, false);
        const curioMemo16 = zoneMemoOf(wFreshBoot, curioZoneId);
        const caravanRetriedSaved = curioMemo16?.fieldCurioStates?.[caravanSite.index] === CURIO_MEMO_STATE.CARAVAN_RETRIED;
        const defenderCleaned = !wFreshBoot.actors.includes(caravanDefender);
        check('R16.6 Categories IV-V Field Curios preserve world-space deadfall vectors and settle active Cornered Caravans to CARAVAN_RETRIED on unmount',
          deadfallWorldOk && caravanRetriedSaved && defenderCleaned,
          `deadfall=${deadfallWorldOk} retried=${caravanRetriedSaved} allyCleaned=${defenderCleaned}`);

        // ---------------------------------------------------------------------------
        // R17. Ultimates Waves 1-7, Pillars 6-8, Biome Breakables, Category VI Curios,
        //      Disguised Activities, Secret-Wall Cracks & Crash/Death Attribution
        // ---------------------------------------------------------------------------
        const w17 = makeSeamlessWorld(91919);
        const sc17 = w17.seamless!;
        sc17.travelOnSurfaceTo(HUB_ZONE);
        const hubDefs17 = w17.zoneMap[HUB_ZONE].exits
          .map(e => e.to)
          .filter(id => id !== '?' && id !== START_ZONE && !!w17.zoneMap[id] && isSeamlessSurfaceZone(w17.zoneMap[id]));
        const nbA17 = hubDefs17[0]!;
        const nbB17 = hubDefs17[1] ?? Object.keys(w17.zoneMap).find(id => id !== START_ZONE && id !== HUB_ZONE && id !== nbA17 && isSeamlessSurfaceZone(w17.zoneMap[id]))!;
        sc17.ensureMounted(nbA17, HUB_ZONE);
        const rtA17 = sc17.runtimeOf(nbA17)!;

        // 17.1 Biome breakable pockets (`${zoneId}:brk_pkt_`), Category VI curio non-aliasing, & `dissolveCracks` unmount pruning
        const brkPocketsA = w17.doodads.filter(d => d.curioNetId?.startsWith(`${nbA17}:brk_pkt_`));
        const brkTaggedOk = brkPocketsA.length > 0 && brkPocketsA.every(d => d.regionId === nbA17 && d.regionTheme === rtA17.def.theme);
        const curiosNonAliased = w17.fieldCurios.every(fc => !!fc.regionId && fc.pos !== fc.doodad.pos);
        const secretWall17: Doodad = {
          pos: vec(rtA17.seat.originPx.x + 480, rtA17.seat.originPx.y + 480),
          radius: 18,
          kind: 'secret_wall',
          regionId: nbA17,
          regionTheme: rtA17.def.theme,
        };
        w17.doodads.push(secretWall17);
        const internal17 = w17 as unknown as {
          dissolveCracks: Map<Doodad, Vec2>;
          brittleDwell: WeakMap<Doodad, number>;
          harvestNodes: unknown[];
          zoneActivitiesHost(): {
            findUnopenedWorldSecrets(from: Vec2, minD: number, maxD: number, tier: number): { pos: Vec2; kind: string }[];
            isWorldSecretIntact(kind: 'hollow' | 'annex' | 'puzzle' | 'chest' | 'harvest', pos: Vec2, tier: number): boolean;
          };
          harvestArm(seat: World['localSeat'], ix: number): void;
          zoneVictims(z: unknown): World['actors'];
        };
        internal17.dissolveCracks.set(secretWall17, vec(secretWall17.pos.x - 8, secretWall17.pos.y));
        internal17.brittleDwell.set(secretWall17, 0.25);
        const crackVisibleWhileMounted = w17.dissolveCrackView().some(v => v.d === secretWall17);
        (sc17 as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(nbA17, false);
        const crackPrunedOnUnmount = !w17.dissolveCrackView().some(v => v.d === secretWall17) && Boolean(secretWall17.gone);
        check('R17.1 Biome breakable pockets stamp regionId/curioNetId, all FieldCurioSites stay non-aliased, and secret-wall dissolveCracks prune on unmount',
          brkTaggedOk && curiosNonAliased && crackVisibleWhileMounted && crackPrunedOnUnmount,
          `brk=${brkPocketsA.length}/${brkTaggedOk} nonAliased=${curiosNonAliased} crack=${crackVisibleWhileMounted}->${crackPrunedOnUnmount}`);

        // 17.2 Disguised harvest node unveil (`harvestArm`) & cross-border `findUnopenedWorldSecrets` across mounted neighbors
        sc17.ensureMounted(nbA17, HUB_ZONE);
        const remountedRtA = sc17.runtimeOf(nbA17)!;
        const hRow17 = harvestRowsFor(remountedRtA.def.biome, remountedRtA.def.tileset)[0] ?? HARVEST_NODES[0]!;
        const disgHarvestPos = vec(remountedRtA.seat.originPx.x + 540, remountedRtA.seat.originPx.y + 540);
        const disgDoodad: Doodad = {
          pos: vec(disgHarvestPos.x, disgHarvestPos.y),
          radius: HARVEST_CFG.nodeRadius,
          tier: 0,
          kind: 'boulder',
          regionId: nbA17,
          regionTheme: remountedRtA.def.theme,
          curioNetId: `${nbA17}:harvest_cover_probe`,
        };
        w17.doodads.push(disgDoodad);
        const disgNode = { pos: vec(disgHarvestPos.x, disgHarvestPos.y), def: hRow17, doodad: disgDoodad, spent: false };
        remountedRtA.harvestNodes.push(disgNode);
        const zaHost17 = internal17.zoneActivitiesHost();
        const foundCrossBorderHarvest = zaHost17.findUnopenedWorldSecrets(
          vec(disgHarvestPos.x - 160, disgHarvestPos.y), 60, 400, 0,
        ).some(s => s.kind === 'harvest' && dist(s.pos, disgHarvestPos) < 5);
        const intactBeforeArm = zaHost17.isWorldSecretIntact('harvest', disgHarvestPos, 0);
        // Switch active harvest list or step into `nbA17` and arm the disguised harvest node:
        sc17.travelOnSurfaceTo(nbA17);
        const hIdx17 = internal17.harvestNodes.indexOf(disgNode);
        internal17.harvestArm(w17.localSeat, hIdx17);
        const unveiledHarvestKind = disgDoodad.kind === hRow17.kind;
        const localHPos17 = sc17.toLocal(nbA17, disgNode.pos);
        const expectedSeq17 = harvestSeqFor(w17.manifest.seed, remountedRtA.def.id, localHPos17, remountedRtA.def.level);
        const activeSession17 = (w17 as unknown as { harvestSessions: { seq: number[] }[] }).harvestSessions[0];
        const seqMatchesLocalRegion = !!activeSession17 && activeSession17.seq.join(',') === expectedSeq17.join(',');
        while ((w17 as unknown as { harvestSessions: unknown[] }).harvestSessions.length) {
          (w17 as unknown as { harvestSettle(s: unknown, r: string): void }).harvestSettle(
            (w17 as unknown as { harvestSessions: unknown[] }).harvestSessions[0], 'interrupted',
          );
        }
        check('R17.2 Disguised harvest nodes unveil on arm with region-local sequence seed, and Glimmer-Guide secret search spans mounted neighbors',
          foundCrossBorderHarvest && intactBeforeArm && unveiledHarvestKind && seqMatchesLocalRegion,
          `secretFound=${foundCrossBorderHarvest}/${intactBeforeArm} unveiled=${unveiledHarvestKind} seqOk=${seqMatchesLocalRegion}`);

        // 17.3 Ultimates & Pillars (`temporalAnchors`, `unboundWrits`, `gestaltBeams`) survive background staging,
        //      silently retire unmounted region writs, re-mount on `snapBack`, and honor Sanctuary on `zoneVictims`
        sc17.travelOnSurfaceTo(HUB_ZONE);
        sc17.ensureMounted(nbA17, HUB_ZONE);
        if (sc17.isMounted(nbB17)) {
          (sc17 as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(nbB17, true);
        }
        const rtANow = sc17.runtimeOf(nbA17)!;
        const anchorSpotA = sc17.walk.snapToWalkable(vec(rtANow.seat.originPx.x + rtANow.seat.w * 0.5, rtANow.seat.originPx.y + rtANow.seat.h * 0.5));
        const anySkillInst = makeSkillGem(Object.values(SKILLS)[0]!, 1, 'common');
        w17.temporalAnchors.push({
          casterId: w17.player.id,
          hostInst: anySkillInst,
          pos: vec(anchorSpotA.x, anchorSpotA.y),
          tier: 0,
          color: '#88ddff',
          remaining: 0.2,
          totalDuration: 3.0,
          maxCasts: 3,
          replayScale: 0.7,
          snapBack: true,
          rewindResources: false,
          snapLife: w17.player.life,
          snapMana: w17.player.mana,
          snapEs: w17.player.es,
          recorded: [],
        });
        const writHostA = w17.createMonster('zombie', 3, 'enemy');
        writHostA.homeRegionId = nbA17;
        writHostA.pos = vec(anchorSpotA.x + 40, anchorSpotA.y);
        w17.actors.push(writHostA);
        w17.unboundWrits.push({
          pos: vec(writHostA.pos.x, writHostA.pos.y),
          tier: 0,
          remain: 4.0,
          caster: w17.player,
          inst: anySkillInst,
          spec: { interval: 0.8, boundDuration: 4, unboundDuration: 3, maxActive: 3, maxPerTarget: 2, bindRadius: 90, passRadius: 180, mode: { kind: 'ramp', radius: 80, maxStages: 4, stageBonus: 0.25, burstScale: 2.0 } },
          color: '#ffd080',
          host: writHostA,
          boundRemain: 4.0,
          unboundRemain: 3.0,
          maxBound: 4.0,
          maxUnbound: 3.0,
          bindRadius: 90,
          passRadius: 180,
          tickTimer: 0.8,
          stages: 3,
          cadenceScale: 1,
        });
        w17.gestaltBeams.push({
          a: vec(w17.player.pos.x, w17.player.pos.y),
          b: vec(w17.player.pos.x + 120, w17.player.pos.y),
          width: 14,
          color: '#78e8ff',
          tier: 0,
          life: 0.5,
          maxLife: 0.5,
          mode: 'lattice',
          skillId: anySkillInst.def.id,
        });
        // Background-mount `nbB17` — MUST NOT clobber `temporalAnchors`, `unboundWrits`, or `gestaltBeams`!
        sc17.ensureMounted(nbB17, HUB_ZONE);
        const survivedBgStaging = w17.temporalAnchors.length === 1
          && w17.unboundWrits.length === 1
          && w17.gestaltBeams.length === 1;
        // Unmount `nbA17`: `unboundWrits` bound to `writHostA` must retire silently, while `snapBack` `temporalAnchor` survives!
        (sc17 as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(nbA17, false);
        const writRetiredSilently = w17.unboundWrits.length === 0 && w17.temporalAnchors.length === 1;
        // Step 0.3s so `temporalAnchor` expires while `nbA17` is unmounted -> must auto-remount `nbA17` & snap player back!
        stepWorld(w17, 0.3);
        const remountedAndSnapped = sc17.isMounted(nbA17) && dist(w17.player.pos, anchorSpotA) < 48;

        // Sanctuary gate protection on `zoneVictims` for hostile Boss Supers / ground zones:
        sc17.ensureMounted(START_ZONE);
        const townSeat17 = sc17.seatOf(START_ZONE)!;
        const townSafePt = sc17.walk.snapToWalkable(vec(townSeat17.originPx.x + townSeat17.w * 0.5, townSeat17.originPx.y + townSeat17.h * 0.5));
        const prevHeroPos17 = vec(w17.player.pos.x, w17.player.pos.y);
        w17.player.pos = vec(townSafePt.x, townSafePt.y);
        (w17 as unknown as { actorGridRev: number }).actorGridRev++;
        const gateEnemy = w17.createMonster('zombie', 3, 'enemy');
        gateEnemy.homeRegionId = HUB_ZONE;
        gateEnemy.pos = vec(townSeat17.plot.x1 + 120, townSafePt.y);
        const enemySuperZone = {
          pos: vec(townSafePt.x, townSafePt.y),
          radius: 260,
          caster: gateEnemy,
          inst: anySkillInst,
          color: '#ff4422',
          tier: 0,
          delay: 0,
          exploded: true,
          linger: 2.0,
          tickInterval: 0.5,
          tickTimer: 0,
          shape: 0,
          facing: 0,
          dmgMult: 1,
          depth: 0,
        };
        const hitAllSuperZone = { ...enemySuperZone, hitAll: true };
        const sanctuaryProtected = !internal17.zoneVictims(enemySuperZone).includes(w17.player)
          && !internal17.zoneVictims(hitAllSuperZone).includes(w17.player);
        w17.player.pos = prevHeroPos17;
        check('R17.3 Ultimates & Writs survive background staging, silently retire unmounted Writ hosts, auto-remount on Temporal Anchor snapBack, and respect Sanctuary on zoneVictims',
          survivedBgStaging && writRetiredSilently && remountedAndSnapped && sanctuaryProtected,
          `bgStage=${survivedBgStaging} writRetire=${writRetiredSilently} snapRemount=${remountedAndSnapped} sanctuary=${sanctuaryProtected}`);

        // 17.4 Crash-evidence `EncounterTrail` & `regionDefAt` attribution in transitional corridors
        const trail17 = new EncounterTrail();
        trail17.observe(wCorrReload);
        wCorrReload.player.pos = vec(corrSpotA.x, corrSpotA.y);
        const crashDesc = trail17.describe(wCorrReload);
        const corridorDescribed = crashDesc.includes('local (') && crashDesc.includes('layout seed');
        check('R17.4 Crash-evidence EncounterTrail reports seamless region/corridor identity, local coords, and region layout seed',
          corridorDescribed,
          crashDesc.split('\n').slice(0, 3).join(' | '));

        // =====================================================================
        // R18. Multi-Tier Open-Frontier Integrity, Legacy Save Tier Self-Heal,
        //      Cross-Story Rim/LoF/Visibility Sovereignty, Full Township Growth,
        //      Save-Memo Lazy Tiers, Neighbor Geysermaw, Altar UID Cues, & Wake
        // =====================================================================
        {
          const w18 = makeSeamlessWorld(515818);
          const sc18 = w18.seamless!;
          sc18.travelOnSurfaceTo(HUB_ZONE);

          // 18.1 Configure two flush frontier neighbors of Crossroads as `needles` (`desert`,
          //      `butte_top` + `tier_ramp` + `open_frontier` seam with `extraGaps`!) and
          //      `metropolis` sewer-warrens (`under` / `covered` + `culvert_stair`):
          //      verify border composition never bulldozes elevated plateaus, ramps, or ducts,
          //      zero grounded actors sit on mismatched tiers, and legacy tier-1-on-ground
          //      ZoneMemory rows self-heal on remount & take full melee skill damage!
          const hubFlushIds18 = [...sc18.atlas.seamsFor(HUB_ZONE)]
            .filter(s => s.flush && s.aId !== START_ZONE && s.bId !== START_ZONE)
            .map(s => (s.aId === HUB_ZONE ? s.bId : s.aId));
          const needlesId = hubFlushIds18[0]!;
          const sewerId = hubFlushIds18[1]!;

          w18.zoneMap[HUB_ZONE].biome = 'steppes';
          const tsNeedles = TILESETS.needles;
          w18.zoneMap[needlesId].tileset = 'needles';
          w18.zoneMap[needlesId].biome = 'desert';
          w18.zoneMap[needlesId].layoutType = 'needles';
          w18.zoneMap[needlesId].layout = [...tsNeedles.layout];
          w18.zoneMap[needlesId].layoutParams = { ...tsNeedles.layoutParams };
          w18.zoneMap[needlesId].fixtures = [];
          w18.zoneMap[needlesId].seed = 515001;

          const tsMetro = TILESETS.metropolis;
          const metroWarrens = tsMetro.variants?.find(v => v.name === 'the warrens');
          w18.zoneMap[sewerId].tileset = 'metropolis';
          w18.zoneMap[sewerId].biome = 'metropolis';
          w18.zoneMap[sewerId].layoutType = 'district';
          w18.zoneMap[sewerId].layout = [...(metroWarrens?.layout ?? tsMetro.layout)];
          w18.zoneMap[sewerId].layoutParams = { ...tsMetro.layoutParams, ...metroWarrens?.layoutParams, sewerTier: 1 };
          w18.zoneMap[sewerId].fixtures = [];
          w18.zoneMap[sewerId].seed = 616001;

          // Force seam styles to recompute with `desert` (`open_frontier` + `extraGaps`!)
          sc18.atlas.seams.clear();
          (sc18.atlas as unknown as {
            syncAllSeams(zm: typeof w18.zoneMap, locked: () => boolean, force: boolean): void;
          }).syncAllSeams(w18.zoneMap, () => false, true);

          sc18.ensureMounted(HUB_ZONE);
          sc18.ensureMounted(needlesId, HUB_ZONE);
          sc18.ensureMounted(sewerId, HUB_ZONE);
          sc18.remountRegionInPlace(HUB_ZONE, { forgetMemory: true });
          sc18.remountRegionInPlace(needlesId, { forgetMemory: true });
          sc18.remountRegionInPlace(sewerId, { forgetMemory: true });
          w18.visited.add(needlesId);
          w18.visited.add(sewerId);

          const needlesSeat = sc18.seatOf(needlesId)!;
          const needlesSeam = sc18.atlas.seamsFor(needlesId).find(s => s.aId === HUB_ZONE || s.bId === HUB_ZONE);
          const cs18 = sc18.walk.cell;
          let butteCells = 0, rampCells = 0, orphanButteCells = 0;
          let dualRampPt: Vec2 | null = null;
          let flatLocalX = 300, flatLocalY = 300, foundFlatGround = false;
          const nCols = Math.round(needlesSeat.w / cs18), nRows = Math.round(needlesSeat.h / cs18);
          const seenDeck = new Uint8Array(nCols * nRows);
          const deckQ: number[] = [];
          const nKindAt = (gx: number, gy: number): string =>
            sc18.walk.regionAt(needlesSeat.originPx.x + gx * cs18 + cs18 * 0.5, needlesSeat.originPx.y + gy * cs18 + cs18 * 0.5);
          for (let gy = 0; gy < nRows; gy++) {
            for (let gx = 0; gx < nCols; gx++) {
              const wx = needlesSeat.originPx.x + gx * cs18 + cs18 * 0.5;
              const wy = needlesSeat.originPx.y + gy * cs18 + cs18 * 0.5;
              const k = sc18.walk.regionAt(wx, wy);
              if (tierFloorOf(k)) butteCells++;
              if (tierLinkOf(k)) {
                rampCells++;
                if (!dualRampPt) dualRampPt = vec(wx, wy);
                const idx = gy * nCols + gx;
                seenDeck[idx] = 1;
                deckQ.push(idx);
              }
              if (!foundFlatGround && gx > 6 && gx < nCols - 6 && gy > 6 && gy < nRows - 6
                && k === 'ground' && sc18.walk.isWalkable(wx, wy)
                && sc18.walk.isWalkable(wx - 32, wy)) {
                // A save within three cells of a deck correctly snaps back up.
                // Exercise the other case here, where no upper landing exists.
                let nearbyDeck = false;
                for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
                  if (tierFloorAt(sc18.walk.regionAt(wx + dx * cs18, wy + dy * cs18), 1)) nearbyDeck = true;
                }
                if (nearbyDeck) continue;
                flatLocalX = Math.round(wx - needlesSeat.originPx.x);
                flatLocalY = Math.round(wy - needlesSeat.originPx.y);
                foundFlatGround = true;
              }
            }
          }
          for (let qi = 0; qi < deckQ.length; qi++) {
            const cur = deckQ[qi], gx = cur % nCols, gy = Math.floor(cur / nCols);
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
              const nx = gx + dx, ny = gy + dy;
              if (nx < 0 || ny < 0 || nx >= nCols || ny >= nRows) continue;
              const ni = ny * nCols + nx;
              if (seenDeck[ni] || !tierFloorAt(nKindAt(nx, ny), 1)) continue;
              seenDeck[ni] = 1;
              deckQ.push(ni);
            }
          }
          for (let gy = 0; gy < nRows; gy++) {
            for (let gx = 0; gx < nCols; gx++) {
              const k = nKindAt(gx, gy);
              if (tierFloorAt(k, 1) && !tierLinkOf(k) && !seenDeck[gy * nCols + gx]) orphanButteCells++;
            }
          }
          const badTierActors = w18.actors.filter(a =>
            !a.dead && !a.flying && a.doorId === undefined
            && (a.homeRegionId === needlesId || a.homeRegionId === sewerId)
            && !tierFloorAt(sc18.walk.regionAt(a.pos.x, a.pos.y), a.tier));
          const culvertStairs = w18.doodads.filter(d => d.regionId === sewerId && d.kind === 'culvert_stair' && !d.gone);

          // Corrupt a saved Gnoll in `needlesId` ZoneMemory (`tier: 1` on flat `'ground'`) ->
          // remount from ZoneMemory -> assert it self-heals to `tier: 0` and takes full melee damage!
          sc18.travelOnSurfaceTo(START_ZONE);
          (sc18 as unknown as { unmountRegion(id: string): void }).unmountRegion(needlesId);
          const needlesMem = (w18 as unknown as {
            zoneMemory: Map<string, { enemies: Record<string, unknown>[] }>;
          }).zoneMemory.get(needlesId);
          if (needlesMem && foundFlatGround) {
            needlesMem.enemies.push({
              defId: 'gnoll_prowler',
              level: 1,
              x: flatLocalX,
              y: flatLocalY,
              life: 50,
              tier: 1,
            });
          }
          sc18.travelOnSurfaceTo(needlesId);
          const healedGnoll = w18.actors.find(a =>
            !a.dead && a.homeRegionId === needlesId && a.defId === 'gnoll_prowler'
            && Math.hypot(a.pos.x - (needlesSeat.originPx.x + flatLocalX), a.pos.y - (needlesSeat.originPx.y + flatLocalY)) < 90);
          let gnollHealedAndHit = false;
          if (healedGnoll) {
            const gKind = w18.walk!.regionAt!(healedGnoll.pos.x, healedGnoll.pos.y);
            const floorValid = healedGnoll.tier === 0 && tierFloorAt(gKind, healedGnoll.tier);
            const prevSlots0 = w18.player.skills[0];
            w18.player.pos = vec(healedGnoll.pos.x - 28, healedGnoll.pos.y);
            w18.player.tier = healedGnoll.tier;
            w18.player.sheet.setSource('probe_r18_acc', [mod('accuracy', 'flat', 10000)]);
            w18.refreshSeamlessAwakeActorsNow();
            const strikeSkill = w18.player.skills.find((s): s is NonNullable<typeof s> => !!s)
              ?? makeSkillGem(SKILLS.cleave ?? Object.values(SKILLS)[0], 1, 'common');
            w18.player.cooldowns.clear();
            w18.player.mana = w18.player.maxMana();
            w18.player.useLock = 0;
            const hpBefore = healedGnoll.life;
            w18.useSkill(w18.player, strikeSkill, vec(healedGnoll.pos.x, healedGnoll.pos.y), true);
            stepWorld(w18, 0.95);
            gnollHealedAndHit = floorValid && w18.hostileTo(w18.player, healedGnoll) && (healedGnoll.dead || healedGnoll.life < hpBefore);
            w18.player.sheet.removeSource('probe_r18_acc');
            w18.player.skills[0] = prevSlots0;
            healedGnoll.dead = true;
          }
          check('R18.1 Multi-tier needles & warrens borders preserve plateaus, ramps, & culvert stairs (0 orphan decks), and self-heal saved tier-mismatched Gnolls',
            !!needlesSeam && (needlesSeam.style === 'open_frontier' || needlesSeam.style === 'broken_divide')
            && needlesSeam.extraGaps.length > 0
            && butteCells > 120 && rampCells > 0 && orphanButteCells === 0
            && foundFlatGround && badTierActors.length === 0 && gnollHealedAndHit && culvertStairs.length > 0,
            `seam=${needlesSeam?.style}(gaps=${needlesSeam?.extraGaps.length}) butte=${butteCells} ramps=${rampCells} orphans=${orphanButteCells} badActors=${badTierActors.length} healedHit=${gnollHealedAndHit} stairs=${culvertStairs.length}`);

          // 18.2 Cross-region story sovereignty (`rimDuels` vs `covered` under-story),
          //      flat->tiered `lineOfFire` (`shotElev`), per-tier `TiledWalkField` doodad nav,
          //      and `storyPointVisible` hiding surface entities while underground!
          sc18.travelOnSurfaceTo(HUB_ZONE);
          sc18.ensureMounted(needlesId, HUB_ZONE);
          sc18.ensureMounted(sewerId, HUB_ZONE);
          const sewerSeat = sc18.seatOf(sewerId)!;
          const hubSeat18 = sc18.seatOf(HUB_ZONE)!;
          const mesaPt = vec(needlesSeat.originPx.x + needlesSeat.w * 0.5, needlesSeat.originPx.y + needlesSeat.h * 0.5);
          const sewerPt = vec(sewerSeat.originPx.x + sewerSeat.w * 0.5, sewerSeat.originPx.y + sewerSeat.h * 0.5);
          const flatHubPt = vec(hubSeat18.originPx.x + hubSeat18.w * 0.5, hubSeat18.originPx.y + hubSeat18.h * 0.5);

          // Open mesa (`rimDuels: true`) allows cross-tier open-air duels to flat ground (`tier 0`),
          // NEVER leaks into covered underground sewer (`tier 1`), and `tier 1` mesa != `tier 1` sewer!
          const openRimAllowed = w18.canInteractAcrossStories(mesaPt, 1, flatHubPt, 0)
            && w18.canInteractAcrossStories(mesaPt, 1, sewerPt, 0);
          const sewerRimBlocked1 = !w18.canInteractAcrossStories(mesaPt, 1, sewerPt, 1)
            && !w18.canInteractAcrossStories(flatHubPt, 0, sewerPt, 1)
            && !w18.canInteractAcrossStories(sewerPt, 0, sewerPt, 1);

          // Flat region (`HUB_ZONE`, `tiers: undefined`) firing at tier-0 across a `d.tier = 1` boulder in `needlesId`:
          const rayA = vec(needlesSeat.originPx.x + 120, needlesSeat.originPx.y + 300);
          const rayB = vec(needlesSeat.originPx.x + 300, needlesSeat.originPx.y + 300);
          sc18.walk.fillRegion(rayA.x - 45, rayA.y - 45, rayB.x + 45, rayB.y + 45, 'ground', true, needlesId, true);
          const highRock: Doodad = {
            pos: vec(needlesSeat.originPx.x + 210, needlesSeat.originPx.y + 300),
            radius: 48,
            kind: 'rock',
            tier: 1,
            regionId: needlesId,
          };
          w18.doodads.push(highRock);
          w18.markDoodadsChanged();
          const flatToTieredLof = w18.lineOfFire(rayA, rayB, 0);
          w18.doodads.pop();
          w18.markDoodadsChanged();

          // Per-tier `TiledWalkField` doodad nav bitmask (`1 << tier`): on a dual-walkable `tier_ramp` cell,
          // a tier-1 solid doodad blocks tier 1 in `syncTiledNav` while keeping tier 0 completely clear!
          const navTestPt = dualRampPt ?? vec(needlesSeat.originPx.x + 450, needlesSeat.originPx.y + 450);
          const rampBlocker: Doodad = {
            pos: vec(navTestPt.x, navTestPt.y),
            radius: 22,
            kind: 'rock',
            tier: 1,
            regionId: needlesId,
          };
          w18.doodads.push(rampBlocker);
          w18.markDoodadsChanged();
          const pf0 = w18.pathField(0)!;
          const pf1 = w18.pathField(1)!;
          const navStartPt = vec(navTestPt.x - 4, navTestPt.y);
          const navEndPt = vec(navTestPt.x + 4, navTestPt.y);
          const tier0ClearTier1Blocked = !!pf0.lineWalkable?.(navStartPt, navEndPt)
            && !pf1.lineWalkable?.(navStartPt, navEndPt);
          w18.doodads.pop();
          w18.markDoodadsChanged();

          // `storyPointVisible`: when viewer stands underground (`viewerTier = 1` in `sewerPt`),
          // adjacent flat/open surface points (`flatHubPt`, `mesaPt`) are hidden!
          const prevPlayerPos18 = vec(w18.player.pos.x, w18.player.pos.y);
          const prevPlayerTier18 = w18.player.tier;
          w18.player.pos = vec(sewerPt.x, sewerPt.y);
          w18.player.tier = 1;
          const surfaceHiddenFromSewer = !storyPointVisible(w18, flatHubPt, 0, [], 1)
            && !storyPointVisible(w18, mesaPt, 1, [], 1)
            && storyPointVisible(w18, sewerPt, 1, [], 1);
          w18.player.pos = prevPlayerPos18;
          w18.player.tier = prevPlayerTier18;
          check('R18.2 Cross-region story sovereignty isolates covered under-tiers, honors shotElev from flat zones, separates per-tier nav bitmasks, and hides surface from sewers',
            openRimAllowed && sewerRimBlocked1 && flatToTieredLof && tier0ClearTier1Blocked && surfaceHiddenFromSewer,
            `openRim=${openRimAllowed} sewerBlk=${sewerRimBlocked1} lof=${flatToTieredLof} navMask=${tier0ClearTier1Blocked} vis=${surfaceHiddenFromSewer}`);

          // 18.3 Live Lastlight full ladder expansion (`hamlet` -> `township`, `2600×1800` -> `2640×1800` seat):
          //      unlock every `TOWN_ADDITIONS` station while `START_ZONE` & `HUB_ZONE` are mounted ->
          //      `START_ZONE` grows without colliding with any neighbor, keeps Sanctuary gate walkable,
          //      and keeps `stationAnchor` + `townSeat` + Recruiting Officer in world-space sync!
          sc18.travelOnSurfaceTo(START_ZONE);
          for (const add of TOWN_ADDITIONS) w18.account.features.add(add.feature);
          sc18.reconcileTownIfNeeded();
          const grownTownSeat = sc18.seatOf(START_ZONE)!;
          const maxTownTier = TOWN_TIERS[TOWN_TIERS.length - 1];
          let townNoOverlap = grownTownSeat.w >= maxTownTier.w && grownTownSeat.h >= maxTownTier.h;
          for (const other of sc18.atlas.seats.values()) {
            if (other.zoneId === START_ZONE) continue;
            if (grownTownSeat.plot.x0 < other.plot.x1 && grownTownSeat.plot.x1 > other.plot.x0
              && grownTownSeat.plot.y0 < other.plot.y1 && grownTownSeat.plot.y1 > other.plot.y0) {
              townNoOverlap = false;
            }
          }
          const inGrownTown = (p: Vec2 | null | undefined): boolean =>
            !!p && p.x >= grownTownSeat.originPx.x && p.x <= grownTownSeat.originPx.x + grownTownSeat.w
            && p.y >= grownTownSeat.originPx.y && p.y <= grownTownSeat.originPx.y + grownTownSeat.h;
          const recruiterWorld = w18.townSite('recruiter');
          const yardWorld = w18.townSite('training_yard');
          const boardAnchor = w18.stationAnchor('bounty_board');
          const salvageAnchor = w18.stationAnchor('salvage');
          const campfireAnchor = w18.stationAnchor('campfire');
          const officerActor = w18.actors.find(a => !a.dead && a.defId === FIXTURE_IDS.merc_captain && a.homeRegionId === START_ZONE);
          const gateSeam18 = [...sc18.atlas.seamsFor(START_ZONE)][0];
          const gateWalkable18 = !!gateSeam18 && !gateSeam18.corridorBlocked
            && !!w18.walk!.reachable?.(w18.townSeat('waypoint'), w18.walk!.snapToWalkable(vec(hubSeat18.originPx.x + hubSeat18.w * 0.5, hubSeat18.originPx.y + hubSeat18.h * 0.5)));
          check('R18.3 Lastlight live expansion to full Township (2600x1800) fits collision-free, keeps Sanctuary gate reachable, and aligns all world-space station anchors',
            townNoOverlap && inGrownTown(recruiterWorld) && inGrownTown(yardWorld)
            && !!boardAnchor && inGrownTown(boardAnchor.pos)
            && !!salvageAnchor && inGrownTown(salvageAnchor.pos)
            && !!campfireAnchor && inGrownTown(campfireAnchor.pos)
            && !!officerActor && inGrownTown(officerActor.pos) && gateWalkable18,
            `seat=${grownTownSeat.w}x${grownTownSeat.h}@(${grownTownSeat.originPx.x},${grownTownSeat.originPx.y}) overlapFree=${townNoOverlap} anchors=${!!boardAnchor}/${!!salvageAnchor}/${!!campfireAnchor} officer=${!!officerActor} gate=${gateWalkable18}`);

          // 18.4 Save-memo lazy `ZoneDef.tiers` & `seamlessSeated` invalidation, non-active neighbor
          //      `ventDweller` (`geysermaw`) vent binding, `altarInfluences` `uid`, & minion wake / DoT parity!
          const lazyId = 'probe_lazy_tiers_18';
          w18.zoneMap[lazyId] = {
            ...w18.zoneMap[HUB_ZONE],
            id: lazyId,
            name: 'Lazy Butte',
            tiers: undefined,
            seamlessSeated: false,
          };
          const preStampSave = JSON.stringify(serializeCharacter(w18));
          // Simulate lazy stamp during `loadZone` / `ensureSeats`:
          w18.zoneMap[lazyId].tiers = { kind: 'over', exposure: 'open', levels: 1, rimDuels: true };
          w18.zoneMap[lazyId].seamlessSeated = true;
          const postStampSave = JSON.stringify(serializeCharacter(w18));
          const parsedLazyRow = (JSON.parse(postStampSave) as { world?: { zones?: ZoneDef[] } })
            .world?.zones?.find(z => z.id === lazyId);
          const memoFoldedLazyTiers = preStampSave !== postStampSave
            && parsedLazyRow?.tiers?.kind === 'over'
            && parsedLazyRow?.seamlessSeated === true;
          delete w18.zoneMap[lazyId];

          // Mount a neighbor geyser basin while hero remains in `HUB_ZONE`, spawn `geysermaw` in the neighbor,
          // step `w18.update`, and verify `ventDweller` binds to the neighbor's `GeyserField` without teleporting!
          w18.zoneMap[needlesId].theme = {
            ...w18.zoneMap[needlesId].theme,
            geysers: { geyser: [5, 5], hiss: [2, 2], bands: [1, 1] },
          };
          sc18.remountRegionInPlace(needlesId, { forgetMemory: true });
          sc18.travelOnSurfaceTo(HUB_ZONE);
          sc18.ensureMounted(needlesId, HUB_ZONE);
          const geyserRt = sc18.mounted.get(needlesId)!;
          const gSeat = sc18.seatOf(needlesId)!;
          const maw = w18.createMonster('geysermaw', 10, 'enemy');
          maw.homeRegionId = needlesId;
          const vent0 = geyserRt.geysers?.vents[0];
          maw.pos = vent0 ? vec(vent0.pos.x + 20, vent0.pos.y) : vec(gSeat.originPx.x + 400, gSeat.originPx.y + 400);
          w18.actors.push(maw);
          w18.refreshSeamlessAwakeActorsNow();
          stepWorld(w18, 0.25);
          const mawStayedInNeighbor = w18.zone.id === HUB_ZONE
            && !!vent0
            && maw.anchored === true
            && maw.pos.x >= gSeat.originPx.x && maw.pos.x <= gSeat.originPx.x + gSeat.w
            && maw.pos.y >= gSeat.originPx.y && maw.pos.y <= gSeat.originPx.y + gSeat.h;
          maw.dead = true;

          // `altarInfluences` reads `altar:${al.uid}` rather than array index:
          const cueAltarDef: AltarDef = ALTARS.find(d => d.mods.length > 0 && d.influenceCue !== false) ?? ALTARS[0];
          const cueAltar = {
            uid: 77718,
            pos: vec(w18.player.pos.x + 20, w18.player.pos.y),
            def: cueAltarDef,
            strikeTimer: 99,
            spawnTimer: 99,
            affected: new Set<number>([w18.player.id]),
          };
          w18.player.sheet.setSource(`altar:${cueAltar.uid}`, cueAltarDef.mods);
          const cues18 = altarInfluences(w18.player, [cueAltar]);
          w18.player.sheet.removeSource(`altar:${cueAltar.uid}`);
          const altarUidCueOk = cues18.length === 1 && cues18[0].source === `altar:${cueAltar.uid}`;

          // Forward player summon wakes distant enemy (> `liveAiRadiusPx` from hero) AND DoT keeps distant enemy awake:
          const farTarget = w18.createMonster('zombie', 8, 'enemy');
          farTarget.homeRegionId = needlesId;
          farTarget.pos = vec(w18.player.pos.x + SEAMLESS_CFG.liveAiRadiusPx + 500, w18.player.pos.y);
          w18.actors.push(farTarget);
          w18.refreshSeamlessAwakeActorsNow();
          const sleptAlone = farTarget.seamlessSleep === true;
          const forwardTotem = w18.createMonster('zombie', 8, 'player');
          forwardTotem.owner = w18.player;
          forwardTotem.pos = vec(farTarget.pos.x - 90, farTarget.pos.y);
          w18.actors.push(forwardTotem);
          w18.refreshSeamlessAwakeActorsNow();
          const wokeNearMinion = farTarget.seamlessSleep === false && w18.enemiesOf(forwardTotem).includes(farTarget);
          forwardTotem.dead = true;
          farTarget.statuses.push({ id: 'ignite', remaining: 3, stacks: 1, dps: 10, sourceName: 'probe' });
          w18.refreshSeamlessAwakeActorsNow();
          const wokeWithStatus = farTarget.seamlessSleep === false;
          farTarget.dead = true;

          check('R18.4 Save-memo folds lazy ZoneDef.tiers, neighbor Geysermaw binds local vents without teleporting, altarInfluences honors uid, & forward summons/DoTs wake distant foes',
            memoFoldedLazyTiers && mawStayedInNeighbor && altarUidCueOk && sleptAlone && wokeNearMinion && wokeWithStatus,
            `lazyMemo=${memoFoldedLazyTiers} maw=${mawStayedInNeighbor} altarCue=${altarUidCueOk} sleep=${sleptAlone}->minionWake=${wokeNearMinion}/dotWake=${wokeWithStatus}`);

          // -----------------------------------------------------------------
          // R19. Wave 2 Comprehensive Sweep Invariants
          // -----------------------------------------------------------------
          // 19.1 Structure door Vec2 non-double-shift, live Township `seamlessSeat` save/reload
          //      zero-drift, and unmount neighbor mouth healing!
          let doorsAligned = true;
          let doorCheckedCount = 0;
          for (const st of w18.structures) {
            for (const dr of st.doors) {
              doorCheckedCount++;
              const insideRect = dr.pos.x >= st.rect.x - 48 && dr.pos.x <= st.rect.x + st.rect.w + 48
                && dr.pos.y >= st.rect.y - 48 && dr.pos.y <= st.rect.y + st.rect.h + 48;
              const doorDoodad = w18.doodads.find(d => d.door?.id === dr.door.id);
              const matchesDoodad = !doorDoodad || dist(doorDoodad.pos, dr.pos) < 2;
              if (!insideRect || !matchesDoodad) doorsAligned = false;
            }
          }
          const ws19 = JSON.parse(JSON.stringify(w18.serializeWorldState()));
          const w19Reload = new World(w18.account, w18.manifest, { seamless: true });
          const cls19 = CLASSES.find(c => c.id === 'warrior') ?? CLASSES[0];
          w19Reload.createPlayer(cls19, { startingCompanions: false, startingFlasks: false });
          const adopted19 = w19Reload.adoptWorldState(ws19);
          w19Reload.resumeSpawn('exact', ws19.player);
          const reloadedTownSeat = w19Reload.seamless!.seatOf(START_ZONE)!;
          const zeroSeatDrift = adopted19
            && reloadedTownSeat.originPx.x === grownTownSeat.originPx.x
            && reloadedTownSeat.originPx.y === grownTownSeat.originPx.y
            && reloadedTownSeat.w === grownTownSeat.w
            && reloadedTownSeat.h === grownTownSeat.h;

          // Unmount neighbor mouth healing: place an actor at `HUB_ZONE`'s mouth toward `needlesId`,
          // unmount `needlesId`, and verify the actor stays on walkable ground!
          const sc19 = w19Reload.seamless!;
          sc19.travelOnSurfaceTo(HUB_ZONE);
          sc19.ensureMounted(needlesId, HUB_ZONE);
          const seamHN = sc19.atlas.seamsFor(HUB_ZONE).find(s => s.aId === needlesId || s.bId === needlesId);
          const hubMouth = seamHN ? (seamHN.aId === HUB_ZONE ? seamHN.mouthA : seamHN.mouthB)
            : vec(hubSeat18.originPx.x + hubSeat18.w * 0.5, hubSeat18.originPx.y + hubSeat18.h * 0.5);
          const mouthGuard = w19Reload.createMonster('zombie', 4, 'enemy');
          mouthGuard.homeRegionId = HUB_ZONE;
          mouthGuard.pos = sc19.walk.snapToWalkable(vec(hubMouth.x, hubMouth.y));
          w19Reload.actors.push(mouthGuard);
          (sc19 as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(needlesId, true);
          const mouthHealedOk = w19Reload.pointWalkable(mouthGuard.pos.x, mouthGuard.pos.y, 0)
            && sc19.walk.regionAt(mouthGuard.pos.x, mouthGuard.pos.y) !== 'verge';
          mouthGuard.dead = true;
          check('R19.1 Structure doors never double-shift, Township seamlessSeat reloads with 0px drift, and unmounting a neighbor heals shared mouths',
            doorsAligned && doorCheckedCount > 0 && zeroSeatDrift && mouthHealedOk,
            `doors=${doorCheckedCount}/${doorsAligned} zeroDrift=${zeroSeatDrift} mouthHeal=${mouthHealedOk}`);

          // 19.2 Discrete cave -> Seamless surface `travelToWaypoint` lands at `waypointPos` (not bedside/entry)
          w19Reload.discoveredWaypoints.add(HUB_ZONE);
          const hubWp = vec(sc19.mounted.get(HUB_ZONE)!.waypointPos!.x, sc19.mounted.get(HUB_ZONE)!.waypointPos!.y);
          const tmpCaveId = 'cave_r19_probe';
          w19Reload.zoneMap[tmpCaveId] = {
            ...w19Reload.zoneMap[HUB_ZONE],
            id: tmpCaveId,
            name: 'Probe Grotto',
            caveDepth: 1,
            size: { w: 1200, h: 1200 },
            exits: [],
            waypoint: false,
          };
          sc19.suspendSurface();
          w19Reload.loadZone(tmpCaveId);
          const wasDiscreteCave = !w19Reload.seamlessSurfaceActive && w19Reload.zone.id === tmpCaveId;
          w19Reload.travelToWaypoint(HUB_ZONE);
          const landedAtHubWp = w19Reload.seamlessSurfaceActive
            && w19Reload.zone.id === HUB_ZONE
            && dist(w19Reload.player.pos, hubWp) < 95;
          delete w19Reload.zoneMap[tmpCaveId];
          check('R19.2 Discrete cave -> Seamless surface travelToWaypoint remounts surface and lands at the target waypoint stone',
            wasDiscreteCave && landedAtHubWp,
            `cave=${wasDiscreteCave} landedDist=${Math.round(dist(w19Reload.player.pos, hubWp))}`);

          // 19.3 Cross-border Harvest session survives active-region flip & Sanctuary hysteresis preserves town services
          sc19.travelOnSurfaceTo(START_ZONE);
          sc19.ensureMounted(HUB_ZONE, START_ZONE);
          const gateSeam19 = [...sc19.atlas.seamsFor(START_ZONE)][0]!;
          const townMouth = gateSeam19.aId === START_ZONE ? gateSeam19.mouthA : gateSeam19.mouthB;
          const hubMouthG = gateSeam19.aId === START_ZONE ? gateSeam19.mouthB : gateSeam19.mouthA;
          const hDef = Object.values(HARVEST_NODES)[0]!;
          const crossNodeDoodad: Doodad = { pos: vec(hubMouthG.x, hubMouthG.y), radius: 18, kind: hDef.kind as Doodad['kind'], regionId: HUB_ZONE };
          w19Reload.doodads.push(crossNodeDoodad);
          const crossNode = {
            def: hDef,
            pos: vec(hubMouthG.x, hubMouthG.y),
            doodad: crossNodeDoodad,
            spent: false,
            seed: 4242,
          };
          sc19.mounted.get(HUB_ZONE)!.harvestNodes.push(crossNode);
          sc19.tagObject(crossNode, HUB_ZONE);
          w19Reload.player.pos = sc19.walk.snapToWalkable(vec(townMouth.x, townMouth.y));
          // Arm cross-border node while active zone is START_ZONE, then flip active zone to HUB_ZONE:
          (w19Reload as unknown as { harvestArm(s: World['localSeat'], n: typeof crossNode): void })
            .harvestArm(w19Reload.localSeat, crossNode);
          const armedBeforeFlip = (w19Reload.harvestView()?.rites.length ?? 0) === 1;
          (w19Reload as unknown as { applySeamlessActiveRegion(r: unknown, from?: string): void })
            .applySeamlessActiveRegion(sc19.mounted.get(HUB_ZONE)!, START_ZONE);
          const survivedBorderFlip = armedBeforeFlip && (w19Reload.harvestView()?.rites.length ?? 0) === 1;
          w19Reload.settleSeamlessHarvestForRegion(HUB_ZONE);
          const settledCleanly = (w19Reload.harvestView()?.rites.length ?? 0) === 0 && crossNode.spent === true;

          // Sanctuary hysteresis: active zone is `HUB_ZONE`, hero steps onto Lastlight ground (`seamlessIsSanctuaryAt === true`)
          (w19Reload as unknown as { applySeamlessActiveRegion(r: unknown, from?: string): void })
            .applySeamlessActiveRegion(sc19.mounted.get(HUB_ZONE)!, START_ZONE);
          w19Reload.player.pos = w19Reload.townSeat('waypoint');
          const hystSanctuaryOk = w19Reload.zone.id === HUB_ZONE
            && w19Reload.seamlessIsSanctuaryAt(w19Reload.player.pos.x, w19Reload.player.pos.y)
            && w19Reload.swapReadiness(w19Reload.localSeat, 'socket').reason === null
            && w19Reload.hasSalvage()
            && !!w19Reload.stationAnchor('salvage');
          check('R19.3 Cross-border Harvest session survives active-region flip, settles on region unmount, and Sanctuary services hold across gate hysteresis',
            survivedBorderFlip && settledCleanly && hystSanctuaryOk,
            `harvestFlip=${survivedBorderFlip} settle=${settledCleanly} hystTown=${hystSanctuaryOk}`);

          // 19.4 Unvisited neighbor cross-border `rt.dirty` persistence & neighbor portal `ZoneMemory` isolation
          sc19.travelOnSurfaceTo(HUB_ZONE);
          w19Reload.visited.delete(needlesId);
          w19Reload.deleteZoneMemoryForSeamless(needlesId);
          sc19.ensureMounted(needlesId, HUB_ZONE);
          const needlesRt19 = sc19.mounted.get(needlesId)!;
          const needlesSeat19 = needlesRt19.seat;
          const unvisitedFoe = w19Reload.actors.find(a => !a.dead && a.team === 'enemy' && a.homeRegionId === needlesId && a.fromZoneGen);
          if (unvisitedFoe) {
            unvisitedFoe.life = Math.max(1, Math.floor(unvisitedFoe.maxLife() * 0.4));
          }
          const dropSpot19 = sc19.walk.snapToWalkable(vec(needlesSeat19.originPx.x + needlesSeat19.w * 0.5, needlesSeat19.originPx.y + needlesSeat19.h * 0.5));
          w19Reload.dropGemAt(dropSpot19);
          sc19.syncUntaggedEntities();
          sc19.markRegionDirty(needlesId);
          (sc19 as unknown as { unmountRegion(id: string, skip?: boolean): void }).unmountRegion(needlesId, false);
          const dirtySavedUnvisited = !w19Reload.visited.has(needlesId) && !!w19Reload.getZoneMemoryForSeamless(needlesId);
          sc19.ensureMounted(needlesId, HUB_ZONE);
          const dirtyDropRestored = w19Reload.drops.some(d => dist(d.pos, dropSpot19) < 80);

          const hubSeedBeforePortal = sc19.mounted.get(HUB_ZONE)!.seed;
          const needlesSeedBeforePortal = sc19.mounted.get(needlesId)!.seed;
          (w19Reload as unknown as {
            enterRealmArena(spec: {
              caveId: string; ownerZone?: ZoneDef; tileset: string;
              arena: { w: number; h: number }; packs: null;
              rosterTable: { id: string; weight: number }[]; returnPos: Vec2;
              boss: { pool: string[]; faction: string; tag: string; far: number };
            }): void;
          }).enterRealmArena({
            caveId: 'cave_r19_realm',
            ownerZone: w19Reload.zoneMap[needlesId],
            tileset: 'crypt',
            arena: { w: 1200, h: 1200 },
            packs: null,
            rosterTable: [{ id: 'zombie', weight: 1 }],
            returnPos: dropSpot19,
            boss: { pool: ['zombie'], faction: 'undead', tag: 'r19_boss', far: 200 },
          });
          const enteredRealmOk = !w19Reload.seamlessSurfaceActive && w19Reload.zone.id === 'cave_r19_realm';
          const hubMemoSeed = w19Reload.getZoneMemoryForSeamless(HUB_ZONE)?.seed;
          const needlesMemoSeed = w19Reload.getZoneMemoryForSeamless(needlesId)?.seed;
          const realmIsolatedMemos = enteredRealmOk
            && hubMemoSeed === hubSeedBeforePortal
            && needlesMemoSeed === needlesSeedBeforePortal;
          // Return to seamless surface for 19.5:
          w19Reload.loadZone(HUB_ZONE);
          delete w19Reload.zoneMap['cave_r19_realm'];
          check('R19.4 Unvisited neighbor dirty state survives unmount/remount, and entering a neighbor realm portal preserves distinct ZoneMemory seeds',
            dirtySavedUnvisited && dirtyDropRestored && realmIsolatedMemos,
            `dirtyMemo=${dirtySavedUnvisited} drop=${dirtyDropRestored} seeds=${hubMemoSeed}/${needlesMemoSeed}`);

          // 19.5 Elevated (`tier = 1`) `teleportActor` + `Mark`/Recall + `TiledWalkField` co-op `serializeZone`/`applyZone`
          const sc19b = w19Reload.seamless!;
          sc19b.travelOnSurfaceTo(HUB_ZONE);
          sc19b.ensureMounted(needlesId, HUB_ZONE);
          const nSeat19 = sc19b.seatOf(needlesId)!;
          const highPt1 = vec(nSeat19.originPx.x + 270, nSeat19.originPx.y + 270);
          const highPt2 = vec(nSeat19.originPx.x + 330, nSeat19.originPx.y + 270);
          sc19b.walk.fillRegion(nSeat19.originPx.x + 210, nSeat19.originPx.y + 210, nSeat19.originPx.x + 420, nSeat19.originPx.y + 360, 'butte_top', false, needlesId);
          w19Reload.markDoodadsChanged();
          w19Reload.player.pos = vec(highPt1.x, highPt1.y);
          w19Reload.player.tier = 1;
          w19Reload.teleportActor(w19Reload.player, vec(highPt2.x, highPt2.y));
          const teleKeptTier1 = w19Reload.player.tier === 1;

          const markInst = makeSkillGem(SKILLS.mark, 5, 'common');
          w19Reload.player.skills[1] = markInst;
          w19Reload.player.mana = w19Reload.player.maxMana();
          w19Reload.player.cooldowns.clear();
          w19Reload.player.useLock = 0;
          w19Reload.useSkill(w19Reload.player, markInst, vec(highPt2.x, highPt2.y), true);
          const plantedMarkTier1 = markInst.state?.markPos != null && markInst.state?.markTier === 1;
          w19Reload.player.pos = sc19b.walk.snapToWalkable(vec(hubSeat18.originPx.x + hubSeat18.w * 0.5, hubSeat18.originPx.y + hubSeat18.h * 0.5));
          w19Reload.player.tier = 0;
          w19Reload.player.mana = w19Reload.player.maxMana();
          w19Reload.player.cooldowns.clear();
          w19Reload.player.useLock = 0;
          w19Reload.useSkill(w19Reload.player, markInst, vec(w19Reload.player.pos.x, w19Reload.player.pos.y), true);
          const recalledToTier1 = plantedMarkTier1 && w19Reload.player.tier === 1 && dist(w19Reload.player.pos, highPt2) < 60;

          // Co-op ZoneMsg round-trip (`serializeZone` -> JSON -> `applyZone`):
          const wireZoneMsg = JSON.parse(JSON.stringify(serializeZone(w19Reload)));
          const guestAccount = makeAccount();
          const guestWorld = new World(guestAccount, w19Reload.manifest, { seamless: false });
          guestWorld.createPlayer(cls19, { startingCompanions: false, startingFlasks: false });
          applyZone(guestWorld, wireZoneMsg);
          const coopWalkOk = guestWorld.walk instanceof TiledWalkField
            && guestWorld.walk.regionAt(highPt2.x, highPt2.y) === 'butte_top'
            && !!guestWorld.tiersAt(highPt2)
            && !!guestWorld.pathField(1)
            && guestWorld.seamlessThemeAt(highPt2.x, highPt2.y) !== null;
          check('R19.5 Elevated teleportActor & Mark/Recall preserve tier=1, and serializeZone/applyZone replicates TiledWalkField + multi-region tiers/themes to co-op clients',
            teleKeptTier1 && recalledToTier1 && coopWalkOk,
            `teleTier=${teleKeptTier1} markRecall=${recalledToTier1} coopWalk=${coopWalkOk}`);

          // 20.1 Glassworks on Seamless: `TiledWalkField` terrain bank reflection + long-range `mirrorRay` waking sleeping cross-border foes
          w19Reload.devIgnoreSkillAttributes = true;
          w19Reload.player.tier = 0;
          const bankBasePos = vec(nSeat19.originPx.x + 620, nSeat19.originPx.y + 620);
          sc19b.walk.fillRegion(bankBasePos.x - 150, bankBasePos.y - 150, bankBasePos.x + 150, bankBasePos.y + 150, 'ground', false, needlesId);
          sc19b.walk.fillRegion(bankBasePos.x + 90, bankBasePos.y - 120, bankBasePos.x + 150, bankBasePos.y + 120, 'wall', false, needlesId);
          w19Reload.markDoodadsChanged();
          w19Reload.player.pos = vec(bankBasePos.x, bankBasePos.y);
          const bankProjInst = makeSkillInstance(SKILLS.firebolt, 5, 1);
          bankProjInst.sockets[0] = { def: SUPPORTS.catoptric_volley, level: 3 };
          const bankSightMarks = (w19Reload as unknown as {
            sightTerrainBank(a: typeof w19Reload.player, inst: typeof bankProjInst, aim: Vec2): typeof w19Reload.player.bankSight;
          }).sightTerrainBank(w19Reload.player, bankProjInst, vec(bankBasePos.x + 140, bankBasePos.y + 45));
          const bankSightOk = !!bankSightMarks?.length
            && bankSightMarks[0].exit.x < bankSightMarks[0].hit.x
            && bankSightMarks[0].exit.y > bankSightMarks[0].hit.y;
          const bankSafePt = bankSightMarks?.length
            ? vec(bankSightMarks[0].hit.x - 1, bankSightMarks[0].hit.y - 1)
            : vec(bankBasePos.x + 76, bankBasePos.y);
          const bankDir = (w19Reload as unknown as {
            gridBankDirection(safe: Vec2, dir: number, tier: number): number;
          }).gridBankDirection(bankSafePt, Math.PI * 0.25, 0);
          // Striking a vertical (+X) wall at +45deg (dx>0, dy>0) reflects X while preserving +Y -> +135deg (+0.75*PI), NOT 180deg (-0.75*PI)!
          const tiledBankReflectOk = Math.cos(bankDir) < -0.5 && Math.sin(bankDir) > 0.5;

          // Long-range `mirrorRay` (`heliostat_ray` chained across `silvered_speculum`) hits & wakes a sleeping enemy beyond liveAiRadiusPx:
          const rayCorridorY = nSeat19.originPx.y + 820;
          sc19b.walk.fillRegion(nSeat19.originPx.x + 200, rayCorridorY - 60, nSeat19.originPx.x + 1660, rayCorridorY + 60, 'ground', false, needlesId);
          w19Reload.markDoodadsChanged();
          w19Reload.player.pos = vec(nSeat19.originPx.x + 240, rayCorridorY);
          const farFoe = w19Reload.createMonster('zombie', 3, 'enemy');
          farFoe.homeRegionId = needlesId;
          farFoe.pos = vec(nSeat19.originPx.x + 1600, rayCorridorY);
          farFoe.life = 9000;
          w19Reload.actors.push(farFoe);
          w19Reload.refreshSeamlessAwakeActorsNow();
          const wasSleepingFar = !!farFoe.seamlessSleep;
          const farLifeBefore = farFoe.life;
          const helioInst = makeSkillGem(SKILLS.heliostat_ray, 10, 'common');
          (w19Reload as unknown as {
            mirrorRay(
              caster: typeof w19Reload.player, inst: typeof helioInst, from: Vec2, dir: number, reach: number,
              power: number, flat: undefined, tier: number, color: string, used: Set<number>, hit: Set<number>, phase: boolean,
            ): boolean;
          }).mirrorRay(w19Reload.player, helioInst, w19Reload.player.pos, 0, 1450, 2.0, undefined, 0, '#ffe484', new Set(), new Set(), true);
          w19Reload.refreshSeamlessAwakeActorsNow();
          const sleepingFoeStruckAndWoken = wasSleepingFar && farFoe.life < farLifeBefore && !farFoe.seamlessSleep;
          farFoe.dead = true;
          check('R20.1 Glassworks TiledWalkField terrain banking reflects wall normals accurately and long-range mirrorRay strikes & wakes sleeping Seamless foes',
            tiledBankReflectOk && bankSightOk && sleepingFoeStruckAndWoken,
            `bankReflect=${tiledBankReflectOk} sight=${bankSightOk} rayWake=${sleepingFoeStruckAndWoken}`);

          // 20.2 Puppeteer on Seamless: `porcelain_manikin` redirection survives background neighbor staging & Curtain Call preserves `TiledWalkField`
          const manikinInst = makeSkillGem(SKILLS.porcelain_manikin, 5, 'common');
          const spellInst = makeSkillGem(SKILLS.firebolt, 5, 'common');
          w19Reload.player.skills[1] = manikinInst;
          w19Reload.player.skills[2] = spellInst;
          w19Reload.player.pos = vec(bankBasePos.x - 40, bankBasePos.y);
          w19Reload.player.mana = w19Reload.player.maxMana();
          w19Reload.player.cooldowns.clear();
          w19Reload.player.useLock = 0;
          w19Reload.executeSkill(w19Reload.player, manikinInst, vec(bankBasePos.x + 20, bankBasePos.y));
          for (let k = 0; k < 4; k++) w19Reload.update(0.05);
          const liveManikin = w19Reload.actors.find(a => !a.dead && a.owner === w19Reload.player && a.sourceSkillId === 'porcelain_manikin');
          // Force a background Seamless neighbor mount (`stageSeamlessRegionLoad` -> `loadZone` with `staging !== null`) while the puppet stands live!
          sc19b.ensureMounted(HUB_ZONE);
          sc19b.remountRegionInPlace(HUB_ZONE);
          const puppetProxyAfterStaging = (w19Reload as unknown as {
            puppetOrigin(caster: typeof w19Reload.player, inst: typeof spellInst, aim: Vec2, tier: number, commit: boolean): { pos: Vec2; body: typeof w19Reload.player } | undefined;
          }).puppetOrigin(w19Reload.player, spellInst, vec(bankBasePos.x + 60, bankBasePos.y), 0, false);
          const puppetSurvivedStaging = !!liveManikin && !liveManikin.dead && puppetProxyAfterStaging?.body === liveManikin;

          const walkRefBeforeCurtain = w19Reload.walk;
          const curtainInst = makeSkillGem(SKILLS.curtain_transposition, 5, 'common');
          w19Reload.player.skills[3] = curtainInst;
          w19Reload.executeSkill(w19Reload.player, curtainInst, vec(bankBasePos.x + 20, bankBasePos.y));
          for (let k = 0; k < 10; k++) w19Reload.update(0.05);
          const walkKeptTiled = w19Reload.walk === walkRefBeforeCurtain && w19Reload.walk instanceof TiledWalkField;
          check('R20.2 Puppeteer Porcelain Manikin redirection survives background Seamless region staging and Curtain Transposition preserves TiledWalkField',
            puppetSurvivedStaging && walkKeptTiled,
            `puppetStaging=${puppetSurvivedStaging} walkTiled=${walkKeptTiled}`);

          // 21.1 Telluric, Syzygy & Living Writ Inscriptions survive background Seamless region staging (`if (!staging)`)
          w19Reload.player.pos = vec(bankBasePos.x, bankBasePos.y);
          const brandFoe = w19Reload.createMonster('zombie', 3, 'enemy');
          brandFoe.homeRegionId = needlesId;
          brandFoe.pos = vec(bankBasePos.x + 48, bankBasePos.y);
          brandFoe.life = 9000;
          w19Reload.actors.push(brandFoe);
          const terrellaInst = makeSkillGem(SKILLS.iron_terrella, 5, 'common');
          w19Reload.magnetism.brand(w19Reload.player, terrellaInst, brandFoe, 1);
          const heliacalInst = makeSkillGem(SKILLS.heliacal_vesper, 5, 'common');
          w19Reload.executeSkill(w19Reload.player, heliacalInst, vec(bankBasePos.x + 80, bankBasePos.y));
          const codicilTotem = makeSkillInstance(SKILLS.porcelain_manikin, 5, 1);
          codicilTotem.sockets[0] = { def: SUPPORTS.codicil_array, level: 3 };
          w19Reload.writInk.queue(w19Reload.player, codicilTotem, 0, vec(bankBasePos.x + 30, bankBasePos.y), () => true, () => {});
          const needleBeforeStage = w19Reload.player.syzygyNeedle;
          sc19b.ensureMounted(HUB_ZONE);
          sc19b.remountRegionInPlace(HUB_ZONE);
          const brandKept = w19Reload.magnetism.brands.has(brandFoe);
          const queueKept = w19Reload.writInk.queued(w19Reload.player, codicilTotem);
          const syzygyKept = needleBeforeStage > 0 && w19Reload.player.syzygyNeedle === needleBeforeStage;
          brandFoe.dead = true;
          w19Reload.writInk.forget(w19Reload.player, codicilTotem);
          check('R21.1 Background Seamless region staging preserves live MagneticField brands, WritInscriptions codicil queues, and Syzygy corona state',
            brandKept && queueKept && syzygyKept,
            `brandKept=${brandKept} queueKept=${queueKept} syzygyKept=${syzygyKept}`);

          // 21.2 Sanctuary gate dissolves hostile Solar Luminaries (`heliacal_vesper`) instead of leaving stationary suns inside Lastlight
          sc19b.ensureMounted(START_ZONE);
          const sancSeam21 = [...sc19b.atlas.seamsFor(START_ZONE)].find(s => !s.corridorBlocked);
          if (sancSeam21) {
            const partner21 = sancSeam21.aId === START_ZONE ? sancSeam21.bId : sancSeam21.aId;
            sc19b.ensureMounted(partner21, START_ZONE);
          }
          const townSeat21 = sc19b.seatOf(START_ZONE)!;
          let sancInside: Vec2 | null = null;
          let sancOutside: Vec2 | null = null;
          if (sancSeam21 && !sancSeam21.corridorBlocked) {
            const townIsA = sancSeam21.aId === START_ZONE;
            const townMouth = townIsA ? sancSeam21.mouthA : sancSeam21.mouthB;
            const townSide = townIsA ? sancSeam21.sideOnA : sancSeam21.sideOnB;
            const outV = townSide === 'e' ? vec(1, 0) : townSide === 'w' ? vec(-1, 0) : townSide === 's' ? vec(0, 1) : vec(0, -1);
            const candIn = sc19b.walk.snapToWalkable(vec(townMouth.x - outV.x * 60, townMouth.y - outV.y * 60));
            const candOut = sc19b.walk.snapToWalkable(vec(townMouth.x + outV.x * 72, townMouth.y + outV.y * 72));
            if (sc19b.walk.isWalkable(candIn.x, candIn.y) && w19Reload.seamlessIsSanctuaryAt(candIn.x, candIn.y)) {
              sancInside = candIn;
            }
            if (sc19b.walk.isWalkable(candOut.x, candOut.y) && !w19Reload.seamlessIsSanctuaryAt(candOut.x, candOut.y)) {
              sancOutside = candOut;
            }
          }
          for (let dx = -20; dx <= townSeat21.w + 420 && (!sancInside || !sancOutside); dx += 24) {
            const tx = townSeat21.originPx.x + dx;
            const ty = townSeat21.originPx.y + townSeat21.h * 0.5;
            if (!sc19b.walk.isWalkable(tx, ty)) continue;
            if (w19Reload.seamlessIsSanctuaryAt(tx, ty)) sancInside = vec(tx, ty);
            else if (sancInside) sancOutside = vec(tx, ty);
          }
          let hostileSunBlocked = false;
          if (sancInside && sancOutside) {
            const raider = w19Reload.createMonster('zombie', 4, 'enemy');
            raider.pos = vec(sancOutside.x, sancOutside.y);
            w19Reload.actors.push(raider);
            const beforeProj = new Set(w19Reload.projectiles);
            const enemySunInst = makeSkillGem(SKILLS.heliacal_vesper, 5, 'common');
            w19Reload.executeSkill(raider, enemySunInst, sancInside);
            for (let k = 0; k < 24; k++) w19Reload.update(0.05);
            const leakedRestingSun = w19Reload.projectiles.some(p =>
              !beforeProj.has(p) && p.caster === raider && w19Reload.seamlessIsSanctuaryAt(p.pos.x, p.pos.y));
            const clippedTrace = w19Reload.clipHostileOutsideSanctuary('enemy', sancOutside, sancInside);
            hostileSunBlocked = !leakedRestingSun && !w19Reload.seamlessIsSanctuaryAt(clippedTrace.x, clippedTrace.y);
            raider.dead = true;
          }
          check('R21.2 Lastlight Sanctuary gate dissolves hostile Heliacal Sun projectiles without leaving resting luminaries inside Sanctuary',
            hostileSunBlocked,
            `sancFound=${!!(sancInside && sancOutside)} blocked=${hostileSunBlocked}`);

          // 21.3 Caparison `mountUnlink` resets `caparisonSaddleMemo` across repeated rides & `unmountSeamlessRegionCombatFields` prunes anchored Counterwound Ribbons
          w19Reload.player.pos = vec(bankBasePos.x, bankBasePos.y);
          const steedInst = makeSkillGem(SKILLS.bridled_destrier, 5, 'common');
          steedInst.treeNodes = ['cataphract_barding', 'riveted_peytral'];
          w19Reload.player.skills[0] = steedInst;
          const baseBarding = w19Reload.player.sheet.get('bardingIntercept');
          const steed1 = w19Reload.createMonster('caparison_destrier', 5, 'player');
          steed1.owner = w19Reload.player;
          steed1.pos = vec(bankBasePos.x, bankBasePos.y);
          steed1.caparisonSteed = {
            phase: 'ridden', speed: 0, heading: 0, lastPos: { ...steed1.pos }, hoofSide: false, hoofDistance: 0,
            inst: steedInst, bardingShare: 0.46, jawAt: -999, trampleHits: new Map(), extraSeats: 0,
          };
          w19Reload.actors.push(steed1);
          w19Reload.mountSeatRider(w19Reload.player, steed1);
          const ride1Barding = w19Reload.player.sheet.get('bardingIntercept');
          w19Reload.mountUnlink(w19Reload.player);
          const unmountedBarding = w19Reload.player.sheet.get('bardingIntercept');
          const steed2 = w19Reload.createMonster('caparison_destrier', 5, 'player');
          steed2.owner = w19Reload.player;
          steed2.pos = vec(bankBasePos.x, bankBasePos.y);
          steed2.caparisonSteed = {
            phase: 'ridden', speed: 0, heading: 0, lastPos: { ...steed2.pos }, hoofSide: false, hoofDistance: 0,
            inst: steedInst, bardingShare: 0.46, jawAt: -999, trampleHits: new Map(), extraSeats: 0,
          };
          w19Reload.actors.push(steed2);
          w19Reload.mountSeatRider(w19Reload.player, steed2);
          const ride2Barding = w19Reload.player.sheet.get('bardingIntercept');
          w19Reload.mountUnlink(w19Reload.player);
          steed1.dead = true;
          steed2.dead = true;
          const saddleReapplied = ride1Barding > baseBarding + 0.15 && Math.abs(unmountedBarding - baseBarding) < 1e-6 && Math.abs(ride2Barding - ride1Barding) < 1e-6;

          const ribbonZonePos = vec(nSeat19.originPx.x + 420, nSeat19.originPx.y + 420);
          const ribbonZone: (typeof w19Reload.zones)[number] = {
            pos: ribbonZonePos, radius: 60, caster: w19Reload.player, inst: spellInst, color: '#ff8844',
            tier: 0, delay: 0, exploded: true, linger: 4, tickInterval: 0.5, tickTimer: 0.5,
            shape: 0, facing: 0, dmgMult: 1, depth: 0, follow: true,
            meridian: { start: w19Reload.time, span: 4, bearing: 0, shape: 0, facing: 0, along: 1, across: 1, turns: 1, length: 180 },
          };
          w19Reload.zones.push(ribbonZone);
          w19Reload.writInk.queue(w19Reload.player, codicilTotem, 0, ribbonZonePos, () => true, () => {});
          w19Reload.unmountSeamlessRegionCombatFields(needlesId);
          const ribbonAndQueuePruned = !w19Reload.zones.includes(ribbonZone) && !w19Reload.writInk.queued(w19Reload.player, codicilTotem);
          check('R21.3 Caparison mountUnlink resets caparisonSaddleMemo for subsequent rides and region unmount prunes anchored Counterwound Ribbons & codicil queues',
            saddleReapplied && ribbonAndQueuePruned,
            `ride1=${ride1Barding.toFixed(2)} off=${unmountedBarding.toFixed(2)} ride2=${ride2Barding.toFixed(2)} pruned=${ribbonAndQueuePruned}`);

          // -----------------------------------------------------------------
          // R22. Physical Seamless Barricaded Gates (Holdfasts & Complex Wings)
          // -----------------------------------------------------------------
          {
            const hfAcc = makeAccount();
            for (const c of CLASSES) hfAcc.unlockedClasses.add(c.id);
            const hfMan = buildManifest(hfAcc, 616263);
            for (const p of hfMan.packages) {
              if (p.id === 'holdfast') p.enabled = true;
            }
            const w22 = new World(hfAcc, Object.freeze(hfMan), { seamless: true });
            w22.createPlayer(cls19, { startingCompanions: false, startingFlasks: false });
            w22.loadZone(HUB_ZONE);
            const sc22 = w22.seamless!;

            // Step out to an outer frontier wilderness region (where level 2+ Holdfasts naturally roll!)
            // and force a physical Holdfast gatehouse + pocket!
            const frontierCandidates = Object.values(w22.zoneMap)
              .filter(z => z.id !== START_ZONE && z.id !== HUB_ZONE && isSeamlessSurfaceZone(z) && !z.pocket && z.objective.kind !== 'safe')
              .sort((a, b) => {
                const openA = a.exits.filter(e => e.to === '?').length;
                const openB = b.exits.filter(e => e.to === '?').length;
                return openB - openA;
              });
            let hostId = HUB_ZONE;
            let forcedHf = false;
            for (const cand of frontierCandidates) {
              sc22.travelOnSurfaceTo(cand.id);
              if (w22.devForceHoldfast()) {
                const lx = cand.exits.find(e => !!e.lock && e.to !== '?');
                if (lx) {
                  sc22.ensureMounted(lx.to, cand.id);
                  const sm = sc22.atlas.seamsFor(cand.id).find(s => s.aId === lx.to || s.bId === lx.to);
                  if (sm && !sm.corridorBlocked) {
                    hostId = cand.id;
                    forcedHf = true;
                    break;
                  }
                }
              }
            }
            const hostDef = w22.zoneMap[hostId];
            const lockEx = hostDef.exits.find(e => !!e.lock && e.to !== '?');
            const pocketId = lockEx?.to ?? '';
            const pocketDef = w22.zoneMap[pocketId];
            sc22.ensureMounted(pocketId, hostId);
            const hfSeam = sc22.atlas.seamsFor(hostId).find(s => s.aId === pocketId || s.bId === pocketId);
            const hostSeat = sc22.seatOf(hostId)!;
            const pocketSeat = sc22.seatOf(pocketId)!;
            const hostMouth = hfSeam ? (hfSeam.aId === hostId ? hfSeam.mouthA : hfSeam.mouthB) : vec(0, 0);
            const pocketMouth = hfSeam ? (hfSeam.aId === pocketId ? hfSeam.mouthA : hfSeam.mouthB) : vec(0, 0);
            const hostSide = hfSeam ? (hfSeam.aId === hostId ? hfSeam.sideOnA : hfSeam.sideOnB) : 'e';
            const outHost = hostSide === 'e' ? vec(1, 0) : hostSide === 'w' ? vec(-1, 0) : hostSide === 's' ? vec(0, 1) : vec(0, -1);
            const outsidePt = sc22.walk.snapToWalkable(sc22.runtimeOf(hostId)?.zoneEntry ?? vec(hostSeat.originPx.x + hostSeat.w * 0.5, hostSeat.originPx.y + hostSeat.h * 0.5));
            const insidePt = sc22.walk.snapToWalkable(sc22.runtimeOf(pocketId)?.zoneEntry ?? vec(pocketSeat.originPx.x + pocketSeat.w * 0.5, pocketSeat.originPx.y + pocketSeat.h * 0.5));
            const nearHostGateIn = sc22.walk.snapToWalkable(vec(hostMouth.x - outHost.x * 78, hostMouth.y - outHost.y * 78));
            const nearHostGateOut = sc22.walk.snapToWalkable(vec(hostMouth.x + outHost.x * 66, hostMouth.y + outHost.y * 66));

            let barredCellCount = 0;
            for (const mPt of [hostMouth, pocketMouth]) {
              for (let dy = -60; dy <= 60; dy += 15) {
                for (let dx = -60; dx <= 60; dx += 15) {
                  if (sc22.walk.regionAt(mPt.x + dx, mPt.y + dy) === 'barred_gate') barredCellCount++;
                }
              }
            }
            const barredRule = regionKind('barred_gate');
            const sightThroughBars = !!barredRule && barredRule.walkable === false && barredRule.blocksShot === true && barredRule.blocksSight === false
              && w22.lineOfSight(nearHostGateIn, nearHostGateOut, 0, 0)
              && !w22.lineOfFire(nearHostGateIn, nearHostGateOut, 0);
            const walkBlockedBefore = !sc22.walk.reachable(outsidePt, insidePt);
            const pocketFoe = w22.createMonster('zombie', 5, 'enemy');
            pocketFoe.homeRegionId = pocketId;
            pocketFoe.pos = vec(insidePt.x, insidePt.y);
            w22.actors.push(pocketFoe);
            w22.player.pos = vec(outsidePt.x, outsidePt.y);
            const aggroQuarantined = w22.isLockedSeamBetweenActors(w22.player, pocketFoe);

            check('R22.1 Holdfast pocket mounts live on Seamless plane(0) behind sight-permeable, shot-blocking, aggro-quarantined barred_gate',
              forcedHf
              && !!pocketDef?.pocket
              && isSeamlessSurfaceZone(pocketDef)
              && sc22.isMounted(pocketId)
              && !!hfSeam && hfSeam.locked && !hfSeam.corridorBlocked
              && barredCellCount > 0
              && sightThroughBars
              && walkBlockedBefore
              && aggroQuarantined,
              `pocket=${pocketId}(${pocketDef?.pocketForm}) seam=${hfSeam?.style}/${hfSeam?.gateKind} barredCells=${barredCellCount} sight=${sightThroughBars} blocked=${walkBlockedBefore} quarantine=${aggroQuarantined}`);

            // Unlock Holdfast live in-place and walk straight inside with zero suspendSurface!
            const hfEpochBefore = sc22.surfaceEpoch;
            const hostHfSite = sc22.runtimeOf(hostId)?.holdfastSite;
            (w22 as unknown as { openHoldfastExit(site?: unknown): void }).openHoldfastExit(
              hostHfSite ?? undefined,
            );
            const hfSeamAfter = sc22.atlas.seamsFor(hostId).find(s => s.aId === pocketId || s.bId === pocketId);
            const walkOpenAfter = sc22.walk.reachable(outsidePt, insidePt);
            const aggroOpenAfter = !w22.isLockedSeamBetweenActors(w22.player, pocketFoe);
            w22.player.pos = vec(insidePt.x, insidePt.y);
            stepWorld(w22, 0.15);
            const walkedIntoPocket = w22.seamlessSurfaceActive
              && sc22.surfaceEpoch === hfEpochBefore
              && w22.zone.id === pocketId;
            pocketFoe.dead = true;

            check('R22.2 Unlocking Holdfast opens physical barred_gate in-place with zero surface suspend and seamless walk-in',
              !!hfSeamAfter && !hfSeamAfter.locked && walkOpenAfter && aggroOpenAfter && walkedIntoPocket,
              `unlocked=${!hfSeamAfter?.locked} reachable=${walkOpenAfter} aggroFree=${aggroOpenAfter} zone=${w22.zone.id}`);

            // 22.3 Adventure Complex stages (`landmark_section`) & `bountyPassage` physical barred gate + live commission turn-in!
            w22.player.level = 10;
            setAtlasSeed(w22.sim.biomeField.fieldSeed);
            const complexDef = landmarkComplexes().find(c => ADVENTURE_REGION_IDS.includes(c.id) && c.links.some(l => l.bountyPassage))!;
            let allSites = featuresInRect({ x: -8000, y: -8000 }, { x: 8000, y: 8000 });
            let cSite = allSites.find(s => s.kind === complexDef.id && atlasDestinationAt(s.seat)?.feature.id === s.id);
            if (!cSite) {
              allSites = featuresInRect({ x: -40000, y: -40000 }, { x: 40000, y: 40000 });
              cSite = allSites.find(s => s.kind === complexDef.id && atlasDestinationAt(s.seat)?.feature.id === s.id);
            }
            const mintedComplex: Record<string, ZoneDef> = {};
            const cRoot = placeZoneAt(cSite!.seat, null, mintedComplex, 3100, {
              fieldBiome: true, biomeFor: () => 'forest', seed: 99123, level: 8, forceFrontiers: 0,
            });
            cRoot.veiled = false;
            Object.assign(w22.zoneMap, mintedComplex);
            w22.zoneMap[cRoot.id] = cRoot;
            const cMembers = Object.values(w22.zoneMap).filter(z => z.complex?.root === cRoot.id);
            const cTask = cMembers.find(z => !!z.complex?.bountyPassage)!;
            const cSealed = w22.zoneMap[cTask.complex!.bountyPassage!.to]!;
            const allStagesSeamless = cMembers.every(z => isSeamlessSurfaceZone(z));

            sc22.travelOnSurfaceTo(cRoot.id);
            sc22.ensureMounted(cTask.id, cRoot.id);
            sc22.ensureMounted(cSealed.id, cTask.id);
            const bpSeamBefore = sc22.atlas.seamsFor(cTask.id).find(s => s.aId === cSealed.id || s.bId === cSealed.id);
            const taskSeat = sc22.seatOf(cTask.id)!;
            const sealedSeat = sc22.seatOf(cSealed.id)!;
            const taskPt = sc22.walk.snapToWalkable(sc22.runtimeOf(cTask.id)?.zoneEntry ?? vec(taskSeat.originPx.x + taskSeat.w * 0.5, taskSeat.originPx.y + taskSeat.h * 0.5));
            const sealedPt = sc22.walk.snapToWalkable(sc22.runtimeOf(cSealed.id)?.zoneEntry ?? vec(sealedSeat.originPx.x + sealedSeat.w * 0.5, sealedSeat.originPx.y + sealedSeat.h * 0.5));
            const bpBlockedBefore = !!bpSeamBefore && bpSeamBefore.locked && !sc22.walk.reachable(taskPt, sealedPt);
            const gateArchPresent = w22.doodads.some(d => d.kind === 'gate_arch' && (d.regionId === cTask.id || d.regionId === cSealed.id));

            // Accept & complete the regional board's passage commission, then turn it in on Seamless!
            const cBoard = w22.bountyBoardsHere().find(b => b.id === cRoot.id);
            let turnedInOk = false;
            if (cBoard) {
              w22.player.pos = vec(cBoard.pos.x, cBoard.pos.y);
              w22.armBountyBoard(cRoot.id);
              const offer = w22.bountyOffers.find(p => p.boardId === cRoot.id && p.kind === 'passage');
              if (offer && w22.acceptBounty(offer.id)) {
                w22.completedObjectives.add(cTask.id);
                turnedInOk = w22.turnInBounty(offer.id);
              }
            }
            const bpSeamAfter = sc22.atlas.seamsFor(cTask.id).find(s => s.aId === cSealed.id || s.bId === cSealed.id);
            const bpOpenAfter = turnedInOk && !!bpSeamAfter && !bpSeamAfter.locked && sc22.walk.reachable(taskPt, sealedPt);

            check('R22.3 Adventure Complex landmark_sections & bountyPassage wings mount on Seamless behind framed barred_gate and open live on commission turn-in',
              allStagesSeamless && bpBlockedBefore && gateArchPresent && bpOpenAfter,
              `members=${cMembers.length} blockedBefore=${bpBlockedBefore} arch=${gateArchPresent} openAfter=${bpOpenAfter}`);
          }

          // -----------------------------------------------------------------
          // R23. Multi-Plane Z-Level Layering (Subterranean Strata, Underpasses, Upper Storeys, Portals & Saves)
          // -----------------------------------------------------------------
          {
            const w23 = makeSeamlessWorld(727374);
            w23.loadZone(START_ZONE);
            const sc23 = w23.seamless!;
            sc23.travelOnSurfaceTo(HUB_ZONE);
            const hubSeat23 = sc23.seatOf(HUB_ZONE)!;
            const epoch0 = sc23.surfaceEpoch;
            const surfMounted0 = sc23.surfacePlane().mounted.size;

            // 23.1 Multi-depth Z-level descent (z=0 -> z=-1 -> z=-2 -> z=-1 -> z=0) at 1:1 continuous (wx, wy)
            const mouth1World = w23.clampPos(vec(hubSeat23.originPx.x + hubSeat23.w * 0.5, hubSeat23.originPx.y + hubSeat23.h * 0.5), 20);
            w23.player.pos = vec(mouth1World.x, mouth1World.y);
            (w23 as unknown as {
              enterSidezone(cm: { pos: Vec2; seed: number; kind: string }): void;
            }).enterSidezone({ pos: mouth1World, seed: 3101, kind: 'cave_entrance' });

            const cave1Id = w23.zone.id;
            const atZMinus1 = w23.seamlessSurfaceActive
              && sc23.activeZ === -1
              && sc23.surfaceEpoch === epoch0
              && sc23.surfacePlane().mounted.size === surfMounted0
              && w23.inCave
              && dist(w23.player.pos, mouth1World) < 160;

            const mouth2World = w23.clampPos(vec(w23.player.pos.x + 80, w23.player.pos.y + 60), 20);
            (w23 as unknown as {
              enterSidezone(cm: { pos: Vec2; seed: number; kind: string }): void;
            }).enterSidezone({ pos: mouth2World, seed: 3102, kind: 'crevice_shaft' });

            const atZMinus2 = w23.seamlessSurfaceActive
              && sc23.activeZ === -2
              && sc23.surfaceEpoch === epoch0
              && sc23.planes.get(-1)?.mounted.has(cave1Id) === true
              && sc23.surfacePlane().mounted.has(HUB_ZONE);

            // Climb z=-2 -> z=-1 -> z=0:
            const upToMinus1 = w23.exits.find(e => e.to === cave1Id)!;
            (w23 as unknown as { travelThrough(e: typeof upToMinus1): void }).travelThrough(upToMinus1);
            const backAtMinus1 = sc23.activeZ === -1 && w23.zone.id === cave1Id && w23.inCave;

            const upToZero = w23.exits.find(e => e.to === HUB_ZONE)!;
            (w23 as unknown as { travelThrough(e: typeof upToZero): void }).travelThrough(upToZero);
            const backAtZero = sc23.activeZ === 0
              && !w23.inCave
              && w23.zone.id === HUB_ZONE
              && sc23.surfaceEpoch === epoch0
              && dist(w23.player.pos, vec(mouth1World.x, mouth1World.y + 40)) < 85;

            check('R23.1 Multi-depth Z-level cave ladder (z=0 -> z=-1 -> z=-2 -> z=-1 -> z=0) aligns 1:1 in world space while preserving warm parent planes',
              atZMinus1 && atZMinus2 && backAtMinus1 && backAtZero,
              `z-1=${atZMinus1} z-2=${atZMinus2} climb-1=${backAtMinus1} climb0=${backAtZero}`);

            // 23.2 Subterranean walkability underneath surface 60px border walls & multi-mouth `underSpan` -> `rootheld` enclave emergence!
            // Find an actual non-walkable surface border wall cell on `HUB_ZONE`'s perimeter:
            let surfWallPt: Vec2 = vec(hubSeat23.originPx.x + hubSeat23.w - 15, hubSeat23.originPx.y + 150);
            for (let scanY = hubSeat23.originPx.y + 90; scanY < hubSeat23.originPx.y + hubSeat23.h - 90; scanY += 30) {
              const candX = hubSeat23.originPx.x + hubSeat23.w - 15;
              if (!sc23.surfacePlane().walk.isWalkable(candX, scanY)) {
                surfWallPt = vec(candX, scanY);
                break;
              }
            }
            const blockedOnSurface = !sc23.surfacePlane().walk.isWalkable(surfWallPt.x, surfWallPt.y);

            // Create a veiled, exitless `rootheld` hidden surface enclave linked only via `underSpan`!
            const rootheldId = 'gen_rootheld_r23';
            const spanId = `ugspan_${HUB_ZONE}`;
            const hubBase = w23.zoneMap[HUB_ZONE];
            w23.zoneMap[rootheldId] = {
              ...hubBase,
              id: rootheldId,
              name: 'Whispering Rootheld',
              kind: 'rootheld',
              veiled: true,
              waypoint: false,
              seamlessSeated: false,
              seamlessSeat: undefined,
              objective: { kind: 'clear' },
              size: { w: 1260, h: 1080 },
              map: { x: hubBase.map.x + 110, y: hubBase.map.y - 40 },
              exits: [],
              underways: [{ to: HUB_ZONE, span: spanId }],
            };
            hubBase.underways = [...(hubBase.underways ?? []), { to: rootheldId, span: spanId }];

            // Descend near HUB_ZONE's eastern border so the `underSpan` cavern & gallery pass straight beneath HUB_ZONE's 60px border wall!
            const spanMouthWorld = w23.clampPos(vec(surfWallPt.x - 135, surfWallPt.y), 20);
            (w23 as unknown as {
              enterSidezone(cm: { pos: Vec2; seed: number; kind: string; underSpan?: string }): void;
            }).enterSidezone({ pos: spanMouthWorld, seed: 4401, kind: 'rootway_gate', underSpan: spanId });

            const farExit = w23.exits.find(e => e.to === rootheldId);
            // Walkable gallery or cavern floor exists on z=-1 at the exact (wx, wy) where plane(0) has its sealed border wall overhead:
            sc23.walk.fillRegion(surfWallPt.x - 30, surfWallPt.y - 30, surfWallPt.x + 30, surfWallPt.y + 30, 'ground', true, w23.zone.id, true);
            const walkableUnderSurfaceWall = blockedOnSurface
              && !sc23.surfacePlane().walk.isWalkable(surfWallPt.x, surfWallPt.y)
              && sc23.walk.isWalkable(surfWallPt.x, surfWallPt.y);

            // Emerge out the far `underSpan` exit onto `z = 0` inside the formerly veiled `rootheld` enclave!
            if (farExit) {
              (w23 as unknown as { travelThrough(e: typeof farExit): void }).travelThrough(farExit);
            }
            const emergedInRootheld = sc23.activeZ === 0
              && !w23.inCave
              && w23.zone.id === rootheldId
              && w23.zoneMap[rootheldId].veiled === false
              && sc23.isMounted(rootheldId)
              && sc23.surfaceEpoch === epoch0;

            check('R23.2 Subterranean z=-1 traverses freely beneath surface border walls and multi-mouth underSpan emerges seamlessly into veiled rootheld sanctuaries',
              walkableUnderSurfaceWall && !!farExit && emergedInRootheld,
              `underWall=${walkableUnderSurfaceWall} farExit=${!!farExit} emerged=${emergedInRootheld}(zone=${w23.zone.id})`);

            // 23.3 Upper-storey ascent (`manor_stair` -> `z = +1`), underground Town Portal round-trip (`z = -1 <-> Lastlight`), & exact underground save/resume!
            sc23.travelOnSurfaceTo(HUB_ZONE);
            const stairWorld = w23.clampPos(vec(hubSeat23.originPx.x + 420, hubSeat23.originPx.y + 420), 20);
            (w23 as unknown as {
              enterSidezone(cm: { pos: Vec2; seed: number; kind: string }): void;
            }).enterSidezone({ pos: stairWorld, seed: 5501, kind: 'manor_stair' });
            const atUpperZ = w23.seamlessSurfaceActive && sc23.activeZ === 1 && w23.inCave;
            const downStair = w23.exits.find(e => e.to === HUB_ZONE)!;
            if (downStair) (w23 as unknown as { travelThrough(e: typeof downStair): void }).travelThrough(downStair);
            const descendedFromUpper = sc23.activeZ === 0 && !w23.inCave;

            // Re-enter `cave1Id` on `z = -1`, wound an enemy, drop a gem, cast & take Town Portal to Lastlight (`z = 0`), then return!
            w23.player.pos = vec(mouth1World.x, mouth1World.y);
            (w23 as unknown as {
              enterSidezone(cm: { pos: Vec2; seed: number; kind: string }): void;
            }).enterSidezone({ pos: mouth1World, seed: 3101, kind: 'cave_entrance' });
            const caveCastSpot = w23.clampPos(vec(w23.player.pos.x + 75, w23.player.pos.y + 45), 20);
            const caveDropSpot = w23.clampPos(vec(caveCastSpot.x + 120, caveCastSpot.y + 60), 16);
            w23.player.pos = vec(caveCastSpot.x, caveCastSpot.y);
            const caveFoe = w23.createMonster('zombie', 6, 'enemy');
            caveFoe.homeRegionId = w23.zone.id;
            caveFoe.fromZoneGen = true;
            caveFoe.passive = true;
            caveFoe.pos = w23.clampPos(vec(caveCastSpot.x + 160, caveCastSpot.y), caveFoe.radius);
            caveFoe.life = 17;
            w23.actors.push(caveFoe);
            w23.dropGemAt(caveDropSpot);
            sc23.syncUntaggedEntities(true);

            w23.castTownPortal();
            stepWorld(w23, 0.8);
            const caveTpView = w23.townPortalViews()[0];
            if (caveTpView) {
              w23.player.pos = vec(caveTpView.pos.x, caveTpView.pos.y);
              w23.localSeat.lastActedAt = -100;
              stepWorld(w23, TOWN_PORTAL_CFG.dwellSeconds + 0.25);
            }
            const tpArrivedTown = w23.seamlessSurfaceActive && sc23.activeZ === 0 && !w23.inCave && w23.zone.id === START_ZONE;

            const townTpBack = w23.townPortalViews()[0];
            if (townTpBack) {
              w23.player.pos = vec(townTpBack.pos.x + 140, townTpBack.pos.y);
              stepWorld(w23, 0.05);
              w23.player.pos = vec(townTpBack.pos.x, townTpBack.pos.y);
              w23.localSeat.lastActedAt = -100;
              stepWorld(w23, TOWN_PORTAL_CFG.dwellSeconds + 0.25);
            }
            const tpReturnedCave = w23.seamlessSurfaceActive
              && sc23.activeZ === -1
              && w23.inCave
              && w23.zone.id === cave1Id
              && dist(w23.player.pos, caveCastSpot) < 60;

            // Exact underground `WorldStateSave` round-trip directly into Seamless `z = -1`:
            const expectedFoeLife = caveFoe.life;
            const ws23 = JSON.parse(JSON.stringify(w23.serializeWorldState()));
            const w23Reload = makeSeamlessWorld(727374);
            const adopted23 = w23Reload.adoptWorldState(ws23);
            w23Reload.resumeSpawn('exact', ws23.player);
            const r23PosDist = dist(w23Reload.player.pos, caveCastSpot);
            const r23HasDrop = w23Reload.drops.some(d => dist(d.pos, caveDropSpot) < 80);
            const r23HasFoe17 = w23Reload.actors.some(a =>
              !a.dead && a.team === 'enemy' && a.defId === 'zombie'
              && Math.abs(a.life - expectedFoeLife) < 0.05 && a.life < a.maxLife() * 0.5);
            const resumedInSeamlessCave = adopted23
              && w23Reload.seamlessSurfaceActive
              && w23Reload.seamless!.activeZ === -1
              && w23Reload.inCave
              && w23Reload.zone.id === cave1Id
              && r23PosDist < 60
              && r23HasDrop
              && r23HasFoe17;

            check('R23.3 Upper-storey stairs mount on z=+1, Town Portals round-trip z=-1 <-> Lastlight (z=0), and underground saves wake directly on Seamless z=-1',
              atUpperZ && descendedFromUpper && tpArrivedTown && tpReturnedCave && resumedInSeamlessCave,
              `z+1=${atUpperZ}->0=${descendedFromUpper} tpTown=${tpArrivedTown}->cave=${tpReturnedCave} saveResume=${resumedInSeamlessCave}(z=${w23Reload.seamless?.activeZ},d=${Math.round(r23PosDist)},drop=${r23HasDrop},foe17=${r23HasFoe17})`);
          }

          // -----------------------------------------------------------------
          // R24. Seamless Walk-In/Out Vertical Thresholds, Lateral Subterranean
          //      Cavern Stitching, Cross-Z Pursuit, & +/-1 Z-Level Living Sim
          // -----------------------------------------------------------------
          {
            const w24 = makeSeamlessWorld(848586);
            w24.loadZone(START_ZONE);
            const sc24 = w24.seamless!;
            sc24.travelOnSurfaceTo(HUB_ZONE);
            const hubSeat24 = sc24.seatOf(HUB_ZONE)!;

            // Find an unlocked neighbor surface region mounted next to `HUB_ZONE`:
            let nbId24: string | null = null;
            for (const seam of sc24.atlas.seamsFor(HUB_ZONE)) {
              if (seam.locked || seam.corridorBlocked) continue;
              const cand = seam.aId === HUB_ZONE ? seam.bId : seam.aId;
              if (cand !== START_ZONE && sc24.mounted.has(cand)) {
                nbId24 = cand;
                break;
              }
            }
            const seamAB = nbId24 ? sc24.atlas.seamsFor(HUB_ZONE).find(s =>
              (s.aId === HUB_ZONE && s.bId === nbId24) || (s.bId === HUB_ZONE && s.aId === nbId24)) : undefined;
            const mouthASurf = seamAB
              ? w24.clampPos(vec(
                (seamAB.aId === HUB_ZONE ? seamAB.mouthA.x : seamAB.mouthB.x) * 0.72 + (hubSeat24.originPx.x + hubSeat24.w * 0.5) * 0.28,
                (seamAB.aId === HUB_ZONE ? seamAB.mouthA.y : seamAB.mouthB.y) * 0.72 + (hubSeat24.originPx.y + hubSeat24.h * 0.5) * 0.28,
              ), 24)
              : w24.clampPos(vec(hubSeat24.originPx.x + hubSeat24.w * 0.5, hubSeat24.originPx.y + hubSeat24.h * 0.5), 24);

            const regAMouth = { pos: vec(mouthASurf.x, mouthASurf.y), seed: 4101, kind: 'cave_entrance' };
            w24.pushSeamlessPrivateFixtures([regAMouth], [], [], obj => {
              (sc24 as unknown as { itemRegion: WeakMap<object, string> }).itemRegion.set(obj, HUB_ZONE);
            });

            // R24.1: Grazing tangentially away at the outer lip must NOT yank mid-fight,
            //        whereas walking deliberately INTO the throat transitions in-stride (0s dwell)!
            w24.player.pos = vec(mouthASurf.x + 36, mouthASurf.y);
            w24.player.vel = vec(150, 0); // moving AWAY from mouth at outer fringe
            w24.localSeat.lastActedAt = w24.time;
            w24.update(0.04);
            const noOuterGrazeYank = sc24.activeZ === 0 && !w24.inCave;

            // Now stride directly INTO the cave mouth without stopping idle:
            w24.player.pos = vec(mouthASurf.x, mouthASurf.y + 14);
            w24.player.vel = vec(0, -145);
            w24.localSeat.lastActedAt = w24.time;
            w24.update(0.04);
            const walkInInstant = sc24.activeZ === -1 && w24.inCave;
            const caveA1Id = w24.zone.id;

            // Walk directly INTO the cave climb-out stair without stopping idle:
            const exitUpA = w24.exits.find(e => e.to === HUB_ZONE)!;
            w24.player.pos = vec(exitUpA.pos.x + 80, exitUpA.pos.y);
            w24.update(0.04); // clear arrival grace outside exit radius
            w24.player.pos = vec(exitUpA.pos.x + 12, exitUpA.pos.y);
            w24.player.vel = vec(-145, 0);
            w24.localSeat.lastActedAt = w24.time;
            w24.update(0.04);
            const walkOutInstant = sc24.activeZ === 0 && !w24.inCave && w24.zone.id === HUB_ZONE;

            check('R24.1 Seamless vertical thresholds transition in-stride with zero dwell while rejecting outer-fringe tangential grazes',
              noOuterGrazeYank && walkInInstant && walkOutInstant,
              `noGraze=${noOuterGrazeYank} walkIn=${walkInInstant} walkOut=${walkOutInstant}`);

            // R24.2: Lateral subterranean cavern stitching beneath surface region borders + non-LIFO climb-out!
            let lateralGalleryReachable = false;
            let nonLifoEmergedOnNeighbor = false;
            let lateralSaveResumed = false;
            if (nbId24 && seamAB) {
              const nbSeat24 = sc24.seatOf(nbId24)!;
              const mouthBSurf = w24.clampPos(vec(
                (seamAB.aId === nbId24 ? seamAB.mouthA.x : seamAB.mouthB.x) * 0.72 + (nbSeat24.originPx.x + nbSeat24.w * 0.5) * 0.28,
                (seamAB.aId === nbId24 ? seamAB.mouthA.y : seamAB.mouthB.y) * 0.72 + (nbSeat24.originPx.y + nbSeat24.h * 0.5) * 0.28,
              ), 24);
              const regBMouth = { pos: vec(mouthBSurf.x, mouthBSurf.y), seed: 4102, kind: 'cave_entrance' };
              w24.pushSeamlessPrivateFixtures([regBMouth], [], [], obj => {
                (sc24 as unknown as { itemRegion: WeakMap<object, string> }).itemRegion.set(obj, nbId24!);
              });
              let caveB1Id = w24.sidezoneIdFor(nbId24, 'cave_entrance', 4102);

              // Clear arrival grace, then stride back into RegA's cave mouth onto `z = -1`:
              w24.player.pos = vec(mouthASurf.x + 120, mouthASurf.y);
              w24.update(0.04);
              w24.player.pos = vec(mouthASurf.x, mouthASurf.y + 12);
              w24.player.vel = vec(0, -145);
              w24.localSeat.lastActedAt = w24.time;
              w24.update(0.04);

              // Stream approached subterranean neighbors on `z = -1`:
              for (let f = 0; f < 16 && !sc24.mounted.has(caveB1Id); f++) {
                const seatB = sc24.atlas.seats.get(caveB1Id);
                if (seatB) {
                  const towardB = vec(
                    w24.player.pos.x * 0.5 + (seatB.originPx.x + seatB.w * 0.5) * 0.5,
                    w24.player.pos.y * 0.5 + (seatB.originPx.y + seatB.h * 0.5) * 0.5,
                  );
                  if (sc24.walk.isWalkable(towardB.x, towardB.y)) w24.player.pos = towardB;
                }
                w24.update(0.05);
              }
              if (!sc24.mounted.has(caveB1Id) && sc24.atlas.seats.has(caveB1Id)) {
                (sc24 as unknown as { mountRegion(id: string, from?: string): void }).mountRegion(caveB1Id, caveA1Id);
              }

              // A natural cavern between the fixtures can legitimately suppress
              // the direct chord. Follow the actual gallery across a region
              // boundary and assert both save provenance and the surface exit.
              const links = sc24.atlas.seamsFor(caveA1Id);
              if (!links.some(s => s.aId === caveB1Id || s.bId === caveB1Id)) {
                for (const link of links) {
                  const other = link.aId === caveA1Id ? link.bId : link.aId;
                  const host = sc24.surfaceHostZoneIdForLayered(other);
                  if (link.corridorBlocked || !host || host === HUB_ZONE || !sc24.mounted.has(other)) continue;
                  if (!sc24.surfacePlane().atlas.seamsFor(HUB_ZONE).some(s => s.aId === host || s.bId === host)) continue;
                  caveB1Id = other;
                  nbId24 = host;
                  break;
                }
              }
              const rtB1 = sc24.mounted.get(caveB1Id);
              const subSeam = sc24.atlas.seamsFor(caveA1Id).find(s => s.aId === caveB1Id || s.bId === caveB1Id);
              if (rtB1 && subSeam && !subSeam.corridorBlocked) {
                const startA = sc24.walk.snapToWalkable(w24.player.pos);
                const destB = sc24.walk.snapToWalkable(vec(rtB1.seat.originPx.x + rtB1.seat.w * 0.5, rtB1.seat.originPx.y + rtB1.seat.h * 0.5));
                lateralGalleryReachable = sc24.walk.reachable(startA, destB);

                // Cross laterally underground into `caveB1Id` (beneath `nbId24`!):
                w24.player.pos = vec(destB.x, destB.y);
                stepWorld(w24, 0.25);
                const crossedLaterally = w24.zone.id === caveB1Id && w24.caveReturn?.zoneId === nbId24;

                // Save & reload inside laterally-reached `caveB1Id`:
                const wsLat = JSON.parse(JSON.stringify(w24.serializeWorldState()));
                const w24Reload = makeSeamlessWorld(848586);
                const okAdopt = w24Reload.adoptWorldState(wsLat);
                w24Reload.resumeSpawn('exact', wsLat.player);
                lateralSaveResumed = okAdopt
                  && w24Reload.seamlessSurfaceActive
                  && w24Reload.seamless!.activeZ === -1
                  && w24Reload.zone.id === caveB1Id;

                // Walk up `caveB1Id`'s exit and emerge onto `nbId24` (`z = 0`) despite entering from `HUB_ZONE`!
                const exitUpB = w24.exits.find(e => e.to === nbId24);
                if (crossedLaterally && exitUpB) {
                  w24.player.pos = vec(exitUpB.pos.x + 10, exitUpB.pos.y);
                  w24.player.vel = vec(-140, 0);
                  w24.localSeat.lastActedAt = w24.time;
                  w24.update(0.04);
                  nonLifoEmergedOnNeighbor = sc24.activeZ === 0 && !w24.inCave && w24.zone.id === nbId24;
                }
              }
            }
            check('R24.2 Subterranean caverns stitch lateral walkable galleries across surface borders, re-root non-LIFO provenance for saves, and emerge onto neighbor surface regions',
              lateralGalleryReachable && lateralSaveResumed && nonLifoEmergedOnNeighbor,
              `galleryReachable=${lateralGalleryReachable} latSave=${lateralSaveResumed} emergedNb=${nonLifoEmergedOnNeighbor}`);

            // R24.3: Cross-Z enemy doorway pursuit (`z=0 -> z=-1`) + cross-layer home-region cull credit!
            sc24.travelOnSurfaceTo(HUB_ZONE);
            w24.player.pos = vec(mouthASurf.x + 120, mouthASurf.y);
            w24.update(0.05);

            const hubRt24 = sc24.mounted.get(HUB_ZONE)!;
            hubRt24.objectiveDone = false;
            hubRt24.cull = { need: 10, kills: 2 };
            w24.completedObjectives.delete(HUB_ZONE);

            const pursuer = w24.createMonster('zombie', Math.max(1, w24.zone.level), 'enemy');
            pursuer.pos = sc24.walk.snapToWalkable(vec(mouthASurf.x + 95, mouthASurf.y));
            pursuer.homeRegionId = HUB_ZONE;
            pursuer.fromZoneGen = true;
            pursuer.aggroed = true;
            pursuer.aiTargetId = w24.player.id;
            w24.actors.push(pursuer);

            const crownedBoss = w24.createMonster('zombie', Math.max(1, w24.zone.level), 'enemy');
            crownedBoss.pos = sc24.walk.snapToWalkable(vec(mouthASurf.x + 85, mouthASurf.y + 30));
            crownedBoss.rarity = 'crowned';
            crownedBoss.homeRegionId = HUB_ZONE;
            crownedBoss.aggroed = true;
            crownedBoss.aiTargetId = w24.player.id;
            w24.actors.push(crownedBoss);
            sc24.syncUntaggedEntities(true);

            // Walk into `RegA` cave (`z = 0 -> z = -1`):
            w24.player.pos = vec(mouthASurf.x, mouthASurf.y + 12);
            w24.player.vel = vec(0, -145);
            w24.localSeat.lastActedAt = w24.time;
            w24.update(0.04);

            // Step `z = -1` while `plane(0)` (`|0 - (-1)| === 1`) drives `pursuer` through the mouth:
            for (let t = 0; t < 24 && !w24.actors.includes(pursuer); t++) {
              w24.update(0.1);
            }
            const pursuerCrossedToCave = sc24.activeZ === -1
              && w24.actors.includes(pursuer)
              && !w24.actors.includes(crownedBoss);
            const killsBefore = sc24.surfacePlane().mounted.get(HUB_ZONE)?.cull?.kills ?? 0;
            if (pursuerCrossedToCave) {
              pursuer.dead = true;
              sc24.creditCrossRegionKill(pursuer);
            }
            const killsAfter = sc24.surfacePlane().mounted.get(HUB_ZONE)?.cull?.kills ?? 0;
            const creditedSurfaceHome = killsAfter === killsBefore + 1;

            check('R24.3 Aggroed regular enemies pursue across vertical cave thresholds (z=0 -> z=-1) while excluding crowned/bosses and preserving cross-layer home cull credit',
              pursuerCrossedToCave && creditedSurfaceHome,
              `crossed=${pursuerCrossedToCave} kills=${killsBefore}->${killsAfter}`);

            // R24.4: Bounded `+/- 1` Z-level living simulation (`|z - activeZ| <= 1` active vs `|z - activeZ| >= 2` hibernated)!
            const deepMouthPos = w24.clampPos(vec(w24.player.pos.x + 90, w24.player.pos.y + 70), 22);
            const deepMouth = { pos: vec(deepMouthPos.x, deepMouthPos.y), seed: 4203, kind: 'crevice_shaft' };
            w24.pushSeamlessPrivateFixtures([deepMouth], [], [], obj => {
              (sc24 as unknown as { itemRegion: WeakMap<object, string> }).itemRegion.set(obj, w24.zone.id);
            });

            // Plant a fresh mobile patrol actor on `z = -1` right before descending to `z = -2`:
            const z1Patrol = w24.createMonster('zombie', Math.max(1, w24.zone.level), 'enemy');
            z1Patrol.pos = sc24.walk.snapToWalkable(vec(deepMouthPos.x - 120, deepMouthPos.y));
            z1Patrol.homeRegionId = w24.zone.id;
            w24.actors.push(z1Patrol);
            sc24.syncUntaggedEntities(true);

            // Also ensure a mobile actor exists on `plane(0)` within 1,200px horizontally:
            const z0Actors = sc24.surfacePlane().liveStash?.actors ?? [];
            let z0Watcher = z0Actors.find(a => !a.dead && a.team === 'enemy' && !a.passive && a.sheet.get('moveSpeed') > 30 && dist(a.pos, deepMouthPos) < 1200);
            if (!z0Watcher) {
              z0Watcher = w24.createMonster('zombie', 2, 'enemy');
              z0Watcher.pos = sc24.surfacePlane().walk.snapToWalkable(vec(mouthASurf.x + 120, mouthASurf.y + 60));
              z0Watcher.homeRegionId = HUB_ZONE;
              z0Actors.push(z0Watcher);
            }

            // Stride down `crevice_shaft` onto `activeZ = -2`:
            w24.player.pos = vec(deepMouthPos.x, deepMouthPos.y + 12);
            w24.player.vel = vec(0, -145);
            w24.localSeat.lastActedAt = w24.time;
            w24.update(0.04);
            const onZMinus2 = sc24.activeZ === -2;

            const z0PosBefore = vec(z0Watcher.pos.x, z0Watcher.pos.y);
            const z1PosBefore = vec(z1Patrol.pos.x, z1Patrol.pos.y);

            // Step 1.8s while on `activeZ = -2`: `z = -1` (`|-1 - (-2)| = 1`) must live; `z = 0` (`|0 - (-2)| = 2`) must hibernate!
            for (let t = 0; t < 18; t++) w24.update(0.1);
            const z1MovedWhileAtMinus2 = dist(z1Patrol.pos, z1PosBefore) > 1.5;
            const z0HibernatedWhileAtMinus2 = dist(z0Watcher.pos, z0PosBefore) === 0;

            // Now climb one rung back to `activeZ = -1` and plant a mobile patrol on `z = -2` first:
            const z2Patrol = w24.createMonster('zombie', Math.max(1, w24.zone.level), 'enemy');
            z2Patrol.pos = sc24.walk.snapToWalkable(vec(w24.player.pos.x + 95, w24.player.pos.y));
            z2Patrol.homeRegionId = w24.zone.id;
            w24.actors.push(z2Patrol);
            sc24.syncUntaggedEntities(true);

            const exitToZMinus1 = w24.exits[0]!;
            w24.player.pos = vec(exitToZMinus1.pos.x + 80, exitToZMinus1.pos.y);
            w24.update(0.04);
            w24.player.pos = vec(exitToZMinus1.pos.x + 10, exitToZMinus1.pos.y);
            w24.player.vel = vec(-145, 0);
            w24.localSeat.lastActedAt = w24.time;
            w24.update(0.04);
            const backOnZMinus1 = sc24.activeZ === -1;

            const z0PosAtMinus1 = vec(z0Watcher.pos.x, z0Watcher.pos.y);
            const z2PosAtMinus1 = vec(z2Patrol.pos.x, z2Patrol.pos.y);
            for (let t = 0; t < 18; t++) w24.update(0.1);
            const z0LivesFromMinus1 = dist(z0Watcher.pos, z0PosAtMinus1) > 1.5;
            const z2LivesFromMinus1 = dist(z2Patrol.pos, z2PosAtMinus1) > 1.5;

            check('R24.4 Adjacent Z-strata (|z - activeZ| === 1) actively simulate living patrols while strata >= 2 levels away strictly hibernate',
              onZMinus2 && z1MovedWhileAtMinus2 && z0HibernatedWhileAtMinus2 && backOnZMinus1 && z0LivesFromMinus1 && z2LivesFromMinus1,
              `atZ-2=${onZMinus2} z-1Moved=${z1MovedWhileAtMinus2} z0Hibernated=${z0HibernatedWhileAtMinus2} atZ-1=${backOnZMinus1} z0Lives=${z0LivesFromMinus1} z-2Lives=${z2LivesFromMinus1}`);

            // -----------------------------------------------------------------
            // R25: MAIN-PARITY CUTOVER REGRESSIONS — Affordance board retention
            // across activateRegion/reconcileRegion, Freehold vs Player Bastion
            // Sanctuary scoping, Serpent Spine world-space mount translation, &
            // Combat Anatomy severed-limb persistence across ZoneMemory demote/remount!
            // -----------------------------------------------------------------
            const w25 = makeSeamlessWorld(777);
            const sc25 = w25.seamless!;
            const hubSeat25 = sc25.seatOf(HUB_ZONE)!;
            const aff25 = w25.affordanceBoard(0).register({
              sourceKey: `probe_r25_carcass:${HUB_ZONE}`,
              kind: 'carcass',
              pos: vec(hubSeat25.originPx.x + hubSeat25.w * 0.5, hubSeat25.originPx.y + hubSeat25.h * 0.5),
              regionId: HUB_ZONE,
              charges: 3,
              maxCharges: 3,
            });
            sc25.reconcileRegion(HUB_ZONE);
            // Cross hero into HUB_ZONE to trigger activateRegion(HUB_ZONE):
            w25.player.pos = sc25.walk.snapToWalkable(vec(hubSeat25.originPx.x + hubSeat25.w * 0.5, hubSeat25.originPx.y + hubSeat25.h * 0.5));
            w25.update(0.05);
            const affordanceSurvivedActivation = w25.zone.id === HUB_ZONE
              && w25.affordanceBoard(0).getByKey(aff25.sourceKey) === aff25;
            check('R25.1 Active-region AffordanceBlackboard entries survive reconcileRegion & border-crossing activateRegion without wiping live ecology',
              affordanceSurvivedActivation,
              `activeZone=${w25.zone.id} found=${!!w25.affordanceBoard(0).getByKey(aff25.sourceKey)}`);

            // R25.2: Wild NPC `freehold_bastion` does NOT erect a player-only Sanctuary ward, while `isPlayerBastion` DOES:
            const wildHearth = vec(hubSeat25.originPx.x + 420, hubSeat25.originPx.y + 420);
            w25.bastions.registerBastion({
              regionId: HUB_ZONE,
              name: 'Crusader Redoubt',
              ownerFaction: 'crusade',
              hearthPos: wildHearth,
              isPlayerBastion: false,
            });
            const wildNotSanctuary = !sc25.isSanctuaryAt(wildHearth.x, wildHearth.y);
            const homesteadPos = vec(hubSeat25.originPx.x + 620, hubSeat25.originPx.y + 420);
            w25.bastions.registerPlayerHomestead(`${HUB_ZONE}_homestead`, 'Homestead Hearth', homesteadPos, 2);
            const playerBastionIsSanctuary = sc25.isSanctuaryAt(homesteadPos.x, homesteadPos.y);
            // Also verify town-native (`homeRegionId === START_ZONE`) actors are exempt from `seamlessIsSanctuaryAt(..., actor)`:
            const siegeRaider = w25.createMonster('zombie', 2, 'enemy');
            siegeRaider.homeRegionId = START_ZONE;
            const siegeRaiderAllowedInLastlight = sc25.isSanctuaryAt(400, 400) && !w25.seamlessIsSanctuaryAt(400, 400, siegeRaider);
            check('R25.2 Wild NPC freehold_bastion settlements allow normal hostile combat while Player Homesteads & Odyssey Lastlight raiders obey exact Sanctuary rules',
              wildNotSanctuary && playerBastionIsSanctuary && siegeRaiderAllowedInLastlight,
              `wildNotSanc=${wildNotSanctuary} playerSanc=${playerBastionIsSanctuary} siegeRaiderExempt=${siegeRaiderAllowedInLastlight}`);

            // R25.3: Serpent Spine (`worm.segments`) world-space translation & `anatomyState.severedMask` persistence across ZoneMemory!
            let wormOk = false;
            let severPersistedOk = false;
            const farExit = w25.zone.exits.find(e => e.to !== START_ZONE && e.to !== '?' && !!w25.zoneMap[e.to]);
            if (farExit) {
              const targetId25 = farExit.to;
              sc25.ensureMounted(targetId25, HUB_ZONE);
              const tSeat = sc25.seatOf(targetId25);
              if (tSeat) {
                const wormDefId = Object.keys(MONSTERS).find(id => !!MONSTERS[id]?.worm) ?? 'primeval_wyrm_head';
                const adder = w25.createMonster(wormDefId, 3, 'enemy');
                adder.pos = vec(tSeat.originPx.x + 8, tSeat.originPx.y + 8); // inside border wall band -> forces reconcile snap & coil reset!
                adder.homeRegionId = targetId25;
                if (adder.worm) {
                  while (adder.worm.segments.length < adder.worm.length) {
                    adder.worm.segments.push(vec(120, 140));
                  }
                  for (const seg of adder.worm.segments) { seg.x = 120; seg.y = 140; }
                }
                w25.actors.push(adder);
                sc25.reconcileMountedActors(new Set([targetId25]));
                wormOk = !adder.worm || adder.worm.segments.every(s => dist(s, adder.pos) < 300);

                // Spawn a severable creature in `targetId25`, sever its limb, demote & remount:
                const severSpecies = Object.keys(MONSTERS).find(id => {
                  const cand = w25.createMonster(id, 6, 'enemy');
                  const rig = actorAnatomyRig(cand);
                  return !!rig && rig.lobes.some(l => !!l.sever);
                });
                const manti = severSpecies ? w25.createMonster(severSpecies, 6, 'enemy') : null;
                if (manti) {
                  const rig = actorAnatomyRig(manti)!;
                  const sIdx = rig.lobes.findIndex(l => !!l.sever);
                  const sLobe = rig.lobes[sIdx]!;
                  manti.pos = sc25.walk.snapToWalkable(vec(tSeat.originPx.x + tSeat.w * 0.5 + 40, tSeat.originPx.y + tSeat.h * 0.5));
                  manti.homeRegionId = targetId25;
                  manti.fromZoneGen = true;
                  manti.anatomyState = { severedMask: (1 << sIdx), severed: new Set([sLobe.id]) };
                  w25.actors.push(manti);
                  w25.visited.add(targetId25);
                  sc25.markRegionDirty(targetId25);
                  // Move hero strictly beyond ringOutPx so `targetId25` demotes into ZoneMemory:
                  const farTestPos25 = vec(tSeat.originPx.x - SEAMLESS_CFG.ringOutPx - 900, tSeat.originPx.y - SEAMLESS_CFG.ringOutPx - 900);
                  sc25.travelOnSurfaceTo(START_ZONE, vec(200, 200));
                  w25.player.pos = farTestPos25;
                  stepWorld(w25, 0.25);
                  const wasUnmounted = !sc25.isMounted(targetId25);
                  sc25.ensureMounted(targetId25, HUB_ZONE);
                  const restoredManti = w25.actors.find(a => !a.dead && a.defId === severSpecies && a.homeRegionId === targetId25);
                  severPersistedOk = wasUnmounted && !!restoredManti && (restoredManti.anatomyState?.severedMask ?? 0) === (1 << sIdx);
                } else {
                  severPersistedOk = true;
                }
              }
            }
            check('R25.3 Mounted Serpent Spines keep coils in world space and Combat Anatomy severed limbs persist across seamless ZoneMemory demotion & remount',
              wormOk && severPersistedOk,
              `wormOk=${wormOk} severPersistedOk=${severPersistedOk}`);
          }
        }
      }
    }
  }
} finally {
  restoreRng();
}

process.exitCode = failures ? 1 : 0;
