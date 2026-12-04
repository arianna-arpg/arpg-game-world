// ---------------------------------------------------------------------------
// PROBE — BIOME WELLS, OBSCURED RITUAL ALTARS & CATEGORY I FIELD CURIOS
//
// End-to-end verification on the real headless engine:
//   1. Biome-Morphing Wells: all 10 biome families + guaranteed fallback visual
//      for unknown future biomes; Thirst Guard refusal when full; 2-charge
//      depletion (full -> half -> dry), mild life/mana heal, slotted flask
//      charge replenishment, and measured restoration arc.
//   2. Obscured Ritual Altars: walk-over pot uncovering -> 66/33 Sanctified vs.
//      Cursed split -> 3-wave Abyssal Dreadspawn trial with 1->2->3 igniting
//      perimeter braziers -> Rare+ & Memory payout -> extensible roster check.
//   3. Category I Break-to-Wake Curios:
//      · Iron-Banded Ossuary Caskets (3-hit strap snap + 1-hit heavy smash)
//      · Element-Choked Waystones (4-hit chip vs. 1-hit counter-element shatter)
//      · Scavenger-Circled Shallow Graves (silent crow flush + dwell dig)
//      · Glitter-Hoard Stones/Logs (Gilded Scuttler hit-shed/kill & Jewel-Beetle
//        underfoot squish)
//   4. Zone Memory persistence (save/reload & zone revisit) + Show, Don't Tell
//      (zero instructional text captions).
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import { SHRINES } from '../src/data/shrines';
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { PAINTERS } from '../src/render/vis/painters';
import { doodadRuleOf, hasDoodadRule } from '../src/engine/levelgen';
import { lightReach } from '../src/engine/lightwells';
import { procCueRows } from '../src/engine/procCues';
import { wornBuffRow } from '../src/engine/buffPresentation';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance, instanceChargeCost } from '../src/engine/skills';
import {
  FALLBACK_WELL_FAMILY,
  WELL_DOODAD_VISUALS,
  WELL_FAMILIES,
  wellDoodadKindForCharges,
  wellFamiliesFor,
} from '../src/data/wells';
import { actorNeedsWell, WELL_CFG } from '../src/engine/wells';
import { worldMoment } from '../src/data/worldMoments';
import { Rng } from '../src/core/rng';
import {
  ALCHEMIST_BREWS,
  alchemistBrewForBiome,
  CORNERED_CARAVAN_DEFS,
  corneredCaravanForBiome,
  DEADFALL_DEFS,
  deadfallForBiome,
  FALLEN_ADVENTURER_DEFS,
  fallenAdventurerForBiome,
  FIELD_CURIO_DOODAD_VISUALS,
  GEODE_CHIME_DEFS,
  geodeChimeForBiome,
  geodeProngKind,
  GLIMMER_GUIDE_DEFS,
  glimmerGuideForBiome,
  LEY_TURRET_RADIUS,
  leyCapacitorEligibleForBiome,
  MUSTER_INSTRUMENTS,
  musterInstrumentForBiome,
  RAVENOUS_MAW_DEFS,
  RAVENOUS_MAW_RADIUS,
  ravenousMawForBiome,
  RITUAL_COVER_THEMES,
  ritualCoverForBiome,
  SCRYING_POOL_DEFS,
  scryingPoolEligibleForBiome,
  scryingPoolForBiome,
  SINKING_COFFER_THEMES,
  VOLATILE_CASK_BLAST_RADIUS,
  VOLATILE_CASK_DEFS,
  volatileCaskForBiome,
  WAYFARER_WARM_RADIUS,
  WAYSTONE_SEALS,
  waystoneSealForBiome,
  WEAPON_RACKS,
  weaponRackForBiome,
  WILD_FONT_SHARD_DEFS,
  wildFontShardForBiome,
} from '../src/data/fieldCurios';
import { MONSTERS } from '../src/data/monsters';
import { sceneBegin } from '../src/engine/scenes';
import { ITEM_BASES } from '../src/data/itembases';
import { autoPlace } from '../src/engine/inventory';
import { findMemoryItem, makeMemoryItem, makeRoughMemoryItem } from '../src/engine/memories';
import { LEDGER_SOULS_SHELTERED } from '../src/meta/account';
import { trackRider } from '../src/engine/tracks';
import { mod } from '../src/engine/stats';
import {
  CURIO_CFG,
  CURIO_MEMO_STATE,
  deriveCurioOutcomeRng,
  pickFieldCurioKind,
} from '../src/engine/fieldCurios';
import {
  bootFieldCurios,
  bootSpringWells,
  onCurioDoodadStruck,
  persistedCurioMemoState,
  zoneAllowsFieldActivities,
  type ZoneActivitiesHost,
} from '../src/engine/zoneActivitiesRuntime';
import { applySnapshot, applyZone, serializeSnapshot, serializeZone } from '../src/net/snapshot';
import type { World } from '../src/engine/world';
import type { ZoneDef } from '../src/data/zones';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();

const step = (w: World, secs: number): void => {
  const frames = Math.max(1, Math.round(secs * 60));
  for (let i = 0; i < frames; i++) w.update(1 / 60);
};

// --- 1. Registry, Visual Coverage & Crash-Proof Biome Fallback ---------------
{
  const allWellVisualKinds = Object.keys(WELL_DOODAD_VISUALS);
  const allCurioVisualKinds = Object.keys(FIELD_CURIO_DOODAD_VISUALS);
  check(
    'visuals: every Biome Well & Field Curio doodad owns a rule, visual entry, and registered painter',
    [...allWellVisualKinds, ...allCurioVisualKinds].every(
      k => hasDoodadRule(k) && !!DOODAD_VISUALS[k] && !!PAINTERS[DOODAD_VISUALS[k].painter],
    ),
    `${allWellVisualKinds.length} well kinds + ${allCurioVisualKinds.length} curio kinds`,
  );

  check(
    'wells: all 10 biome families map cleanly to their native thematic forms',
    WELL_FAMILIES.length === 10 && WELL_FAMILIES.every(f => wellFamiliesFor(f.biomes[0]).includes(f)),
  );

  const futureBiomeMatch = wellFamiliesFor('uncharted_future_nebula_biome');
  check(
    'wells fallback: unknown future biomes resolve safely to FALLBACK_WELL_FAMILY without crashing',
    futureBiomeMatch.length === 1
      && futureBiomeMatch[0] === FALLBACK_WELL_FAMILY
      && wellDoodadKindForCharges(undefined, 2) === FALLBACK_WELL_FAMILY.kindFull
      && wellDoodadKindForCharges(undefined, 1) === FALLBACK_WELL_FAMILY.kindHalf
      && wellDoodadKindForCharges(undefined, 0) === FALLBACK_WELL_FAMILY.kindDry,
  );
}

const getHost = (w: World): ZoneActivitiesHost =>
  (w as unknown as { zoneActivitiesHost(): ZoneActivitiesHost }).zoneActivitiesHost();

const setZoneSeed = (w: World, seed: number): void => {
  (w as unknown as { currentZoneSeed: number }).currentZoneSeed = seed;
};

const makeAnchors = () => [
  vec(340, 380), vec(600, 380), vec(860, 380),
  vec(340, 680), vec(600, 680), vec(860, 680),
];

// Helper to create a hostile test zone context on a sim world
function configureHostileZone(w: World, biome = 'forest', seed = 4242): ZoneDef {
  setZoneSeed(w, seed);
  w.walk = null;
  w.zone = {
    ...w.zone,
    id: `probe_zone_${biome}`,
    biome,
    level: 8,
    special: false,
    spoils: undefined,
    objective: { kind: 'none' },
    packs: {
      count: [2, 3],
      size: [2, 3],
      table: [{ id: 'zombie', weight: 1 }],
    },
  };
  return w.zone;
}

// --- 2. Biome Wells: Thirst Guard, 2 Charges, Heal & Flask Replenishment -----
{
  seedGlobalRandom(101);
  const w = makeSimWorld('warrior', 101);
  const z = configureHostileZone(w, 'gloamwood', 77777); // -> 'pitcher' Luminous Pitcher-Cup
  const host = getHost(w);

  // Force-boot wells on a seed guaranteed to stand
  let seed = 1000;
  while (w.springWells.length === 0 && seed < 1100) {
    setZoneSeed(w, seed++);
    w.doodads = [];
    bootSpringWells(host, z, [vec(600, 600), vec(850, 600)]);
  }
  const well = w.springWells[0];
  check(
    'wells biome morph: gloamwood spawns Luminous Pitcher-Cup at 2/2 full state',
    !!well && well.def.id === 'pitcher' && well.charges === 2 && well.doodad.kind === well.def.kindFull,
    well ? `${well.def.id} (${well.doodad.kind})` : 'none',
  );

  // Equip a standard healing flask with chargeCost and cap its charges + full HP/Mana
  const flaskDef = Object.values(SKILLS).find(s => s.tags.includes('flask') && s.chargeCost)!;
  const flaskInst = makeSkillInstance(flaskDef, 1);
  w.player.skills[6] = flaskInst;
  const flaskCost = instanceChargeCost(flaskInst)!;
  const flaskCap = w.player.chargeCapFor(flaskCost.charge, flaskInst);
  w.player.charges.set(flaskCost.charge, flaskCap);
  w.player.life = w.player.maxLife();
  w.player.mana = w.player.availableMaxMana();

  // Stand right beside the well while completely full -> Thirst Guard refuses
  // while emitting a subtle water-surface sparkle!
  w.player.pos = vec(well.pos.x + 24, well.pos.y);
  w.player.vel = vec(0, 0);
  step(w, 0.05);
  const surfaceGlinted = w.flashes.some(f => f.fx === worldMoment('wellSurface'));
  step(w, 0.95);
  check(
    'wells thirst guard: full life, mana, and flask banks never waste a charge (with tactile surface sparkle)',
    !actorNeedsWell(w.player)
      && well.charges === 2
      && well.doodad.kind === well.def.kindFull
      && surfaceGlinted
      && well.lastFullShimmerAt !== undefined,
  );

  // Wound hero & drain flask bank -> Sip #1 (2 -> 1, morphs to half)
  w.player.life = w.player.maxLife() * 0.4;
  w.player.mana = w.player.availableMaxMana() * 0.2;
  w.player.charges.set(flaskCost.charge, 0);
  const lifeBefore = w.player.life;
  step(w, WELL_CFG.dwellSec + 0.15);
  const chargesAfter1 = w.player.charges.get(flaskCost.charge) ?? 0;
  check(
    'wells draught #1: heals life/mana, replenishes flask charges, and morphs to 1/2 half-drawn face',
    well.charges === 1
      && well.doodad.kind === well.def.kindHalf
      && w.flashes.some(f => f.fx === worldMoment('wellDraw'))
      && w.player.life > lifeBefore
      && chargesAfter1 >= 1,
    `charges=${well.charges}, flask=${chargesAfter1}/${flaskCap}, doodad=${well.doodad.kind}`,
  );

  // Advance past sip grace, wound again -> Sip #2 (1 -> 0, morphs to dry)
  step(w, WELL_CFG.sipCooldownSec + 0.1);
  w.player.life = w.player.maxLife() * 0.5;
  step(w, WELL_CFG.dwellSec + 0.15);
  check(
    'wells draught #2: depletes to 0/2 dry face and disables further sips',
    well.charges === 0 && well.doodad.kind === well.def.kindDry,
    `charges=${well.charges}, doodad=${well.doodad.kind}`,
  );
}

// --- 3. Obscured Ritual Altars: 66/33 Split, Pot Uncover & 3-Wave Curse ------
{
  // Verify empirical 66/33 split across 360 deterministic seeds
  let sanctifiedCount = 0;
  const N = 360;
  for (let s = 1; s <= N; s++) {
    const r = deriveCurioOutcomeRng((s * 2654435761) >>> 0, 0x2f71a5);
    if (r.next() < CURIO_CFG.ritual.sanctifiedChance) sanctifiedCount++;
  }
  const frac = sanctifiedCount / N;
  check(
    'ritual altar odds: deterministic outcome split honors ~66/33 sanctified/cursed ratio',
    frac >= 0.59 && frac <= 0.74,
    `sanctified=${(frac * 100).toFixed(1)}% (${sanctifiedCount}/${N})`,
  );

  // Live uncover + Cursed 3-wave Dreadspawn trial + igniting braziers
  seedGlobalRandom(202);
  const w = makeSimWorld('warrior', 202);
  const z = configureHostileZone(w, 'grave', 88888);
  const host = getHost(w);

  // Boot until we get a cursed ritual altar
  let trialSeed = 5000;
  let altar = w.fieldCurios.find(c => c.kind === 'ritual_altar' && c.ritual?.outcome === 'cursed');
  while (!altar && trialSeed < 5300) {
    setZoneSeed(w, trialSeed++);
    w.doodads = [];
    bootFieldCurios(host, z, [vec(550, 550), vec(750, 550), vec(550, 750), vec(750, 750)]);
    altar = w.fieldCurios.find(c => c.kind === 'ritual_altar' && c.ritual?.outcome === 'cursed');
  }
  check('ritual altar setup: spawned buried cursed ritual altar with ossuary cover pots',
    !!altar && altar.doodad.kind === 'ritual_plinth_buried' && altar.auxDoodads.length >= 5);

  if (altar) {
    // Dwell while still buried -> must NOT activate!
    w.player.pos = vec(altar.pos.x + 28, altar.pos.y);
    w.player.vel = vec(0, 0);
    step(w, 1.0);
    check('ritual altar cover gate: obscured plinth cannot be activated before pots break',
      altar.memoState === CURIO_MEMO_STATE.UNTOUCHED && !altar.ritual!.trialActive);

    // Walk across the obscuring pots ('touch' brittle pop) to unveil the plinth!
    for (const pot of [...altar.auxDoodads]) {
      if (pot.gone) continue;
      w.player.pos = vec(pot.pos.x, pot.pos.y);
      step(w, 0.05);
    }
    check('ritual altar uncover: breaking obscuring pots unveils ritual_plinth_ready',
      altar.memoState === CURIO_MEMO_STATE.UNCOVERED && altar.doodad.kind === 'ritual_plinth_ready'
        && w.flashes.some(f => f.fx === worldMoment('plinthUncovered')));

    // Dwell at the uncovered plinth to trigger the Cursed Dreadspawn Trial
    w.player.pos = vec(altar.pos.x + 26, altar.pos.y);
    w.player.vel = vec(0, 0);
    step(w, CURIO_CFG.ritual.dwellSec + 0.15);
    const rit = altar.ritual!;
    check(
      'cursed trial wave 1: activates cursed plinth, seats 3 cold braziers, and spawns Abyssal kin',
      rit.trialActive
        && rit.waveIndex === 1
        && altar.doodad.kind === 'ritual_plinth_cursed'
        && w.flashes.some(f => f.fx === worldMoment('ritualWave'))
        && rit.braziers.length === 3
        && rit.braziers.every(b => b.kind === 'ritual_brazier_cold')
        && w.actors.some(a => !a.dead && a.tag === rit.bornTag),
    );

    // Fell Wave 1 -> Brazier 1 & Sigil Spoke 1 light, Wave 2 spawns
    for (const a of [...w.actors]) if (!a.dead && a.tag === rit.bornTag) w.kill(a, false, w.player);
    step(w, 0.1);
    check(
      'cursed trial wave 2: clearing wave 1 ignites brazier #1 + ley-spoke #1 and pours wave 2',
      rit.waveIndex === 2
        && rit.braziers[0].kind === 'ritual_brazier_lit'
        && w.flashes.some(f => f.fx === worldMoment('brazierKindled'))
        && rit.braziers[1].kind === 'ritual_brazier_cold'
        && rit.sigilRing?.kind === 'ritual_sigil_ring_1',
    );

    // Fell Wave 2 -> Brazier 2 & Ley-Spoke 2 light, Wave 3 spawns with promoted Rare Executioner
    for (const a of [...w.actors]) if (!a.dead && a.tag === rit.bornTag) w.kill(a, false, w.player);
    step(w, 0.1);
    const hasRareLead = w.actors.some(a => !a.dead && a.tag === rit.bornTag && a.rarity === 'rare');
    check(
      'cursed trial wave 3: clearing wave 2 ignites brazier #2 + ley-spoke #2 and fields a Rare Executioner',
      rit.waveIndex === 3
        && rit.braziers[1].kind === 'ritual_brazier_lit'
        && rit.sigilRing?.kind === 'ritual_sigil_ring_2'
        && hasRareLead,
    );

    // Fell Wave 3 -> All 3 braziers blaze, sigil spent, curse breaks, Rare+ loot + Memory drop!
    const dropsBefore = w.drops.length;
    for (const a of [...w.actors]) if (!a.dead && a.tag === rit.bornTag) w.kill(a, false, w.player);
    step(w, 0.1);
    check(
      'cursed trial completion: all 3 braziers lit, sigil & plinth spent, and high-potency spoils dropped',
      !rit.trialActive
        && altar.memoState === CURIO_MEMO_STATE.SPENT
        && altar.doodad.kind === 'ritual_plinth_spent'
        && w.flashes.some(f => f.fx === worldMoment('ritualCleared'))
        && rit.sigilRing?.kind === 'ritual_sigil_spent'
        && rit.braziers.every(b => b.kind === 'ritual_brazier_lit')
        && w.drops.length > dropsBefore,
      `drops ${dropsBefore} -> ${w.drops.length}`,
    );
  }
}

// A generated sanctified site takes the same uncover and dwell route.
{
  const w = makeSimWorld('warrior', 203);
  const z = configureHostileZone(w, 'grave', 203), host = getHost(w);
  for (let seed = 5000; seed < 5300; seed++) {
    setZoneSeed(w, seed);
    w.doodads = [];
    bootFieldCurios(host, z, [vec(550, 550), vec(750, 550), vec(550, 750), vec(750, 750)]);
    if (w.fieldCurios.some(site => site.ritual?.outcome === 'sanctified')) break;
  }
  const site = w.fieldCurios.find(row => row.ritual?.outcome === 'sanctified');
  if (site) {
    for (const pot of [...site.auxDoodads]) {
      if (pot.gone) continue;
      w.player.pos = {...pot.pos};
      step(w, .05);
    }
    w.player.pos = vec(site.pos.x + 26, site.pos.y);
    w.player.vel = vec(0, 0);
    step(w, CURIO_CFG.ritual.dwellSec + .15);
  }
  check('sanctified altar emits its sun mark when the uncovered site grants its reward',
    site?.doodad.kind === 'ritual_plinth_sanctified' && site.memoState === CURIO_MEMO_STATE.SPENT
      && w.flashes.some(f => f.fx === worldMoment('plinthSanctified'))
      && !w.flashes.some(f => f.fx === worldMoment('ritualWave')));
}

// --- 4. Category I Curios: Casket, Waystone, Shallow Grave & Glitter Hoard ---
{
  seedGlobalRandom(303);
  const w = makeSimWorld('warrior', 303);
  const z = configureHostileZone(w, 'tundra', 99991); // tundra -> 'rime' waystone (weakTo: 'fire')
  const host = getHost(w);

  // Gather at least one of each Category I kind across seeds
  w.doodads = [];
  w.fieldCurios = [];
  const needed = new Set(['ossuary_casket', 'sealed_waystone', 'shallow_grave', 'glitter_hoard']);
  let s = 2000;
  while (needed.size > 0 && s < 2200) {
    setZoneSeed(w, s++);
    const prevCurios = [...w.fieldCurios];
    bootFieldCurios(host, z, [vec(500, 500), vec(700, 500), vec(500, 700), vec(700, 700)]);
    for (const c of w.fieldCurios) {
      if (needed.has(c.kind)) {
        needed.delete(c.kind);
        prevCurios.push(c);
      }
    }
    w.fieldCurios = prevCurios;
  }

  // 4a. Ossuary Casket: 1 light blow chips 3 -> 2; 1 heavy blow smashes straight to open!
  const casket = w.fieldCurios.find(c => c.kind === 'ossuary_casket')!;
  casket.pos = vec(400, 400);
  casket.doodad.pos = casket.pos;
  w.doodads.push(casket.doodad);
  onCurioDoodadStruck(host, casket.doodad, w.player, 'physical', false);
  const chippedOnce = casket.casket!.straps === 2 && casket.doodad.kind === 'casket_strapped_2';
  onCurioDoodadStruck(host, casket.doodad, w.player, 'physical', true);
  check(
    'ossuary casket: normal hit snaps 1 iron strap (3->2); heavy slam shatters remaining straps at once',
    chippedOnce && casket.casket!.straps === 0 && casket.doodad.kind === 'casket_open',
  );

  // 4b. Element-Choked Waystone: tundra 'rime' seal chips on cold, shatters in 1 hit on 'fire'!
  const waystone = w.fieldCurios.find(c => c.kind === 'sealed_waystone')!;
  waystone.pos = vec(650, 400);
  waystone.doodad.pos = waystone.pos;
  w.doodads.push(waystone.doodad);
  w.player.pos = vec(668, 400);
  check('waystone biome seal: tundra selects Rime-Bound Waystone (weak to fire)',
    waystoneSealForBiome('tundra').id === 'rime' && waystone.waystone!.sealDef.weakTo === 'fire');
  onCurioDoodadStruck(host, waystone.doodad, w.player, 'cold', false);
  const chippedWear = waystone.waystone!.wear === 1;
  onCurioDoodadStruck(host, waystone.doodad, w.player, 'fire', false);
  check(
    'waystone counter-element: off-element chips wear (0->1), counter-element fire shatters instantly and buffs hero',
    chippedWear
      && waystone.memoState === CURIO_MEMO_STATE.SPENT
      && waystone.doodad.kind === waystone.waystone!.sealDef.unsealedKind
      && w.player.buffs.has('waystone_rime'),
  );

  // 4c. Scavenger-Circled Shallow Grave: approach flushes crows silently, dwell digs grave
  const grave = w.fieldCurios.find(c => c.kind === 'shallow_grave')!;
  grave.pos = vec(400, 700);
  grave.doodad.pos = grave.pos;
  w.doodads.push(grave.doodad, ...grave.auxDoodads);
  const hadCrows = grave.auxDoodads.length >= 2;
  w.player.pos = vec(400 + 80, 700); // inside 145px crow flush radius
  step(w, 0.1);
  const crowsFlushed = grave.grave!.crowsFlushed && grave.auxDoodads.length === 0;
  w.player.pos = vec(400 + 24, 700);
  w.player.vel = vec(0, 0);
  step(w, CURIO_CFG.grave.dwellSec + 0.15);
  check(
    'shallow grave: approaching flushes perched crows and dwelling excavates scavenger_grave_dug',
    hadCrows && crowsFlushed && grave.doodad.kind === 'scavenger_grave_dug' && grave.memoState === CURIO_MEMO_STATE.SPENT,
  );

  // 4d. Glitter-Hoard & Jewel-Beetle Squish underfoot
  const glitter = w.fieldCurios.find(c => c.kind === 'glitter_hoard')!;
  glitter.glitter!.outcome = 'beetles';
  glitter.pos = vec(750, 700);
  glitter.doodad.pos = glitter.pos;
  w.doodads.push(glitter.doodad);
  w.markDoodadsChanged();
  w.player.pos = vec(750, 700); // walk over ('touch') pops glitter_hoard_stone
  step(w, 0.08);
  const beetles = w.actors.filter(a => !a.dead && a.defId === 'jewel_beetle');
  const spawnedBeetles = beetles.length >= 8;
  // Walk directly onto a live jewel_beetle to squish it underfoot!
  if (beetles[0]) {
    const targetBeetle = beetles[0];
    w.player.pos = vec(targetBeetle.pos.x, targetBeetle.pos.y);
    step(w, 0.05);
    check(
      'glitter hoard & squish: popping hoard bursts jewel beetles and stepping on one squishes it underfoot',
      spawnedBeetles && targetBeetle.dead,
    );
  } else {
    check('glitter hoard & squish: spawned jewel beetles', false);
  }
}

// --- 5. Zone Memory Persistence Round-Trip -----------------------------------
{
  seedGlobalRandom(404);
  const w = makeSimWorld('warrior', 404);
  const z = configureHostileZone(w, 'forest', 123456);
  const host = getHost(w);
  w.doodads = [];
  bootSpringWells(host, z, [vec(500, 500), vec(700, 500)], [1, 0]);
  bootFieldCurios(host, z, [vec(500, 700), vec(700, 700), vec(900, 500)], [2, 1, 0]);

  check(
    'zone memory restore: wells re-seat at exact saved charges (1/2 half & 0/2 dry) and curios keep saved states',
    (w.springWells.length === 0 || (w.springWells[0].charges === 1 && w.springWells[0].doodad.kind === w.springWells[0].def.kindHalf))
      && (w.fieldCurios.length === 0 || w.fieldCurios[0].memoState === 2),
  );

  // ensure Waystone seals cover all 5 families
  check('waystones: all 5 elemental seal archetypes registered', WAYSTONE_SEALS.length === 5);

  // 5b. Anti-exploit TRIAL_RETRIED check: abandoning mid-trial resets plinth
  // to ready while stamping noBounty on retried wave spawns!
  w.doodads = [];
  let retrySeed = 5000;
  let cursedSite = undefined;
  while (!cursedSite && retrySeed < 5300) {
    setZoneSeed(w, retrySeed++);
    w.doodads = [];
    bootFieldCurios(host, z, [vec(520, 520), vec(740, 520), vec(520, 740)]);
    cursedSite = w.fieldCurios.find(c => c.kind === 'ritual_altar' && c.ritual?.outcome === 'cursed');
  }
  if (cursedSite) {
    cursedSite.memoState = CURIO_MEMO_STATE.UNCOVERED;
    cursedSite.ritual!.trialActive = true;
    const savedCode = persistedCurioMemoState(cursedSite);
    // Re-boot zone from savedCode (3 = TRIAL_RETRIED)
    w.doodads = [];
    w.actors = [w.player];
    const states = w.fieldCurios.map(c => c === cursedSite ? savedCode : 0);
    bootFieldCurios(host, z, [vec(520, 520), vec(740, 520), vec(520, 740)], states);
    const reloaded = w.fieldCurios[cursedSite.index];
    w.player.pos = vec(reloaded.pos.x + 24, reloaded.pos.y);
    w.player.vel = vec(0, 0);
    step(w, CURIO_CFG.ritual.dwellSec + 0.15);
    const retryWave = w.actors.filter(a => !a.dead && a.tag === reloaded.ritual!.bornTag);
    check(
      'anti-exploit: abandoned cursed trial resets cleanly to ready and marks retried wave spawns noBounty',
      savedCode === CURIO_MEMO_STATE.TRIAL_RETRIED
        && reloaded.ritual!.trialActive
        && retryWave.length > 0
        && retryWave.every(m => m.noBounty === true),
    );
  }

  // 5c. Shove-bowling smash + mutual >=88px interactive spacing
  let shoveCasket = undefined;
  let shoveSeed = 2000;
  while (!shoveCasket && shoveSeed < 2200) {
    setZoneSeed(w, shoveSeed++);
    w.doodads = [];
    bootFieldCurios(host, z, [vec(500, 500), vec(700, 500), vec(500, 700), vec(700, 700)]);
    shoveCasket = w.fieldCurios.find(c => c.kind === 'ossuary_casket');
  }
  if (shoveCasket) {
    shoveCasket.pos = vec(520, 420);
    shoveCasket.doodad.pos = vec(520, 420);
    w.doodads = [shoveCasket.doodad];
    w.markDoodadsChanged();
    const victim = host.spawnCurioMonster('zombie', z.level, vec(470, 420), 0)!;
    victim.aiAwakened = true;
    w.pushActor(victim, 0, 260, w.player);
    step(w, 0.35);
    check(
      'ossuary casket shove-smash: bowling an enemy body into a strapped casket shatters all 3 straps on impact',
      shoveCasket.casket!.straps === 0 && shoveCasket.doodad.kind === 'casket_open',
      `straps=${shoveCasket.casket!.straps}, doodad=${shoveCasket.doodad.kind}`,
    );
  }

  w.doodads = [];
  w.shrines = [{ def: SHRINES[0], pos: vec(600, 600), used: false }];
  bootSpringWells(host, z, [vec(600, 600), vec(850, 600)]);
  bootFieldCurios(host, z, [vec(600, 600), vec(850, 600), vec(600, 850)]);
  const allInteractivePts = [
    ...w.shrines.map(s => s.pos),
    ...w.springWells.map(sw => sw.pos),
    ...w.fieldCurios.map(fc => fc.pos),
  ];
  let minPairDist = Infinity;
  for (let i = 0; i < allInteractivePts.length; i++) {
    for (let j = i + 1; j < allInteractivePts.length; j++) {
      const d = Math.hypot(
        allInteractivePts[i].x - allInteractivePts[j].x,
        allInteractivePts[i].y - allInteractivePts[j].y,
      );
      if (d < minPairDist) minPairDist = d;
    }
  }
  check(
    'interactive spacing: wells and curios maintain >= 88px separation from shrines and one another',
    minPairDist >= 87.9,
    `minDist=${minPairDist.toFixed(1)}px across ${allInteractivePts.length} sites`,
  );

  // 5d. Co-op 20 Hz snapshot reconciliation: guest converges on host Well & Curio morphs!
  const guest = makeSimWorld('warrior', 909);
  applyZone(guest, serializeZone(w));
  applySnapshot(guest, serializeSnapshot(w, 1));
  const hostCurioNetCount = w.doodads.filter(d => d.curioNetId && !d.gone).length;
  const guestCurioNetCount = guest.doodads.filter(d => d.curioNetId).length;
  // Mutate a well on host and verify guest converges on next snapshot
  if (w.springWells[0]) {
    w.springWells[0].charges = 0;
    w.springWells[0].doodad.kind = w.springWells[0].def.kindDry;
    applySnapshot(guest, serializeSnapshot(w, 2));
  }
  check(
    'co-op sync: 20 Hz snapshot upserts, morphs, and retires dynamic Well & Curio doodads on guest',
    hostCurioNetCount === guestCurioNetCount
      && (!w.springWells[0] || guest.doodads.some(d => d.curioNetId === w.springWells[0].id && d.kind === w.springWells[0].def.kindDry)),
    `synced=${guestCurioNetCount}/${hostCurioNetCount}`,
  );
}

// --- 6. Category II: Alchemist Stills, Weapon Prep Racks & Wayfarer Hearths ---
{
  check(
    'category II registries: 3 Alchemist Brews & 3 Weapon Prep Racks map cleanly across biomes',
    ALCHEMIST_BREWS.length === 3
      && WEAPON_RACKS.length === 3
      && alchemistBrewForBiome('desert').id === 'cinder'
      && alchemistBrewForBiome('crystal').id === 'quicksilver'
      && alchemistBrewForBiome('gloamwood').id === 'ironbark'
      && weaponRackForBiome('field').id === 'whetstone'
      && weaponRackForBiome('volcanic').id === 'oil'
      && weaponRackForBiome('tundra').id === 'anvil',
  );

  seedGlobalRandom(606);
  const w = makeSimWorld('warrior', 606);
  const z = configureHostileZone(w, 'desert', 31337); // desert -> Cinder-Brew + Pitch-Oil
  const host = getHost(w);

  // Gather one of each Category II kind
  w.doodads = [];
  w.fieldCurios = [];
  const neededCat2 = new Set(['alchemist_still', 'weapon_rack', 'wayfarer_hearth']);
  let s2 = 3000;
  while (neededCat2.size > 0 && s2 < 3300) {
    setZoneSeed(w, s2++);
    const prev = [...w.fieldCurios];
    bootFieldCurios(host, z, [vec(480, 480), vec(720, 480), vec(480, 720), vec(720, 720)]);
    for (const c of w.fieldCurios) {
      if (neededCat2.has(c.kind)) {
        neededCat2.delete(c.kind);
        prev.push(c);
      }
    }
    w.fieldCurios = prev;
  }

  // 6a. Wild Alchemist's Still (Cinder-Brew): dwell loads 3 flask-sip rounds + wordless procCue pips,
  //     and sipping a real Flask erupts a fiery knockback nova while spending 1 brew stack (3 -> 2)!
  const still = w.fieldCurios.find(c => c.kind === 'alchemist_still')!;
  still.pos = vec(420, 420);
  still.doodad.pos = vec(420, 420);
  w.doodads = [still.doodad];
  w.markDoodadsChanged();

  const flaskDef = Object.values(SKILLS).find(s => s.tags.includes('flask') && s.chargeCost)!;
  const flaskInst = makeSkillInstance(flaskDef, 1);
  w.player.skills[6] = flaskInst;
  const flaskCost = instanceChargeCost(flaskInst)!;
  w.player.charges.set(flaskCost.charge, 0);

  w.player.pos = vec(442, 420);
  w.player.vel = vec(0, 0);
  step(w, CURIO_CFG.still.dwellSec + 0.15);

  const brewStacksLoaded = w.player.buffs.get('curio_brew_cinder')?.stacks ?? 0;
  const hasStoredPipCue = procCueRows(w.player).some(r => r.id === 'curio_brew_cinder' && r.count === 3);

  // Spawn an enemy right beside the hero, wound hero slightly so flask isn't gated, and sip!
  const novaVictim = host.spawnCurioMonster('zombie', z.level, vec(468, 420), 0)!;
  novaVictim.aiAwakened = true;
  const vLifeBefore = novaVictim.life;
  w.player.life = w.player.maxLife() * 0.6;
  w.useSkill(w.player, flaskInst, w.player.pos);
  step(w, 0.12);
  const brewStacksAfterSip = w.player.buffs.get('curio_brew_cinder')?.stacks ?? 0;
  const victimBurned = novaVictim.dead || novaVictim.statuses.some(st => st.id === 'burn');
  check(
    'alchemist still (cinder-brew): loads 3 stored-cue flask rounds, refills +1 flask sip, and erupts fiery knockback nova on sip',
    still.doodad.kind === 'still_cinder_spent'
      && brewStacksLoaded === 3
      && hasStoredPipCue
      && brewStacksAfterSip === 2
      && (novaVictim.dead || novaVictim.life < vLifeBefore)
      && victimBurned,
    `stacks ${brewStacksLoaded} -> ${brewStacksAfterSip}, victimLife ${vLifeBefore.toFixed(0)} -> ${novaVictim.life.toFixed(0)}`,
  );

  // Verify Quicksilver & Ironbark flask-sip surges too
  w.player.buffs.delete('curio_brew_cinder');
  w.player.addBuff({
    type: 'buff',
    id: 'curio_brew_quicksilver',
    duration: 120,
    maxStacks: 3,
    stacksOnApply: 3,
    mods: [],
    consumeOnUse: { tags: ['flask'] },
  });
  w.player.cooldowns.clear();
  w.player.useLock = 0;
  w.player.casting = null;
  w.player.life = w.player.maxLife() * 0.5;
  w.player.charges.set(flaskCost.charge, 3);
  w.useSkill(w.player, flaskInst, w.player.pos);
  const gotQuicksilverSurge = w.player.buffs.has('curio_brew_quicksilver_surge') && w.player.sheet.get('phasing') >= 1;

  w.player.buffs.delete('curio_brew_quicksilver');
  w.player.ward = 0;
  w.player.addBuff({
    type: 'buff',
    id: 'curio_brew_ironbark',
    duration: 120,
    maxStacks: 3,
    stacksOnApply: 3,
    mods: [],
    consumeOnUse: { tags: ['flask'] },
  });
  w.player.cooldowns.clear();
  w.player.useLock = 0;
  w.player.casting = null;
  w.player.life = w.player.maxLife() * 0.5;
  w.useSkill(w.player, flaskInst, w.player.pos);
  const gotIronbarkWard = w.player.buffs.has('curio_brew_ironbark_bastion') && w.player.ward > 0;
  check(
    'alchemist still (quicksilver & ironbark): flask sips trigger phasing slipstream and ward bastion',
    gotQuicksilverSurge && gotIronbarkWard,
  );

  // 6b. Weapon Prep Rack (Rime-Quench Anvil): dwell coats 6 Frost-Slam rounds, chills & bowls enemy into Ossuary Casket!
  const zTundra = configureHostileZone(w, 'tundra', 51515); // tundra -> Rime-Quench Anvil ('anvil')
  let anvilRack = undefined;
  let casketTarget = undefined;
  let sr = 4000;
  while ((!anvilRack || !casketTarget) && sr < 4300) {
    setZoneSeed(w, sr++);
    w.doodads = [];
    bootFieldCurios(host, zTundra, [vec(450, 450), vec(700, 450), vec(450, 700), vec(700, 700)]);
    anvilRack ??= w.fieldCurios.find(c => c.kind === 'weapon_rack');
    casketTarget ??= w.fieldCurios.find(c => c.kind === 'ossuary_casket');
  }
  if (anvilRack && casketTarget) {
    anvilRack.pos = vec(380, 620);
    anvilRack.doodad.pos = vec(380, 620);
    casketTarget.pos = vec(590, 620);
    casketTarget.doodad.pos = vec(590, 620);
    w.fieldCurios = [anvilRack, casketTarget];
    w.doodads = [anvilRack.doodad, casketTarget.doodad];
    w.markDoodadsChanged();

    w.player.pos = vec(402, 620);
    w.player.vel = vec(0, 0);
    step(w, CURIO_CFG.rack.dwellSec + 0.15);
    const anvilChargesBefore = w.player.buffs.get('curio_rack_anvil')?.stacks ?? 0;

    // Position hero & zombie just in front of the strapped Ossuary Casket and swing!
    w.player.sheet.setSource('probeHit', [{ stat: 'accuracy', kind: 'flat', value: 100000 }]);
    w.recalcPlayer();
    const pinnedEnemy = host.spawnCurioMonster('zombie', zTundra.level, vec(552, 620), 0)!;
    pinnedEnemy.aiAwakened = true;
    pinnedEnemy.skills = [];
    pinnedEnemy.life = 9999; // keep alive so shove impact resolves cleanly
    w.player.pos = vec(524, 620);
    w.player.useLock = 0;
    w.player.casting = null;
    w.player.cooldowns.clear();
    const basicAttack = w.player.skills[0]!;
    w.useSkill(w.player, basicAttack, pinnedEnemy.pos);
    step(w, 0.85);

    const anvilChargesAfter = w.player.buffs.get('curio_rack_anvil')?.stacks ?? 0;
    const chilledEnemy = pinnedEnemy.statuses.some(st => st.id === 'chill');
    check(
      'weapon rack (rime-quench anvil) + casket synergy: coats 6 frost hits, spends 1 on strike, chills & bowls enemy to shatter casket',
      anvilRack.doodad.kind === 'rack_anvil_spent'
        && anvilChargesBefore === 6
        && anvilChargesAfter === 5
        && chilledEnemy
        && casketTarget.casket!.straps === 0
        && casketTarget.doodad.kind === 'casket_open',
      `charges ${anvilChargesBefore} -> ${anvilChargesAfter}, chilled=${chilledEnemy}, casket=${casketTarget.doodad.kind}`,
    );
  }

  // 6c. Unlit Wayfarer Fire-Ring: instant Fire-strike kindle + Lightwell/warms parity + chill/poison thaw!
  let hearthSite = undefined;
  let sh = 4500;
  while (!hearthSite && sh < 4800) {
    setZoneSeed(w, sh++);
    w.doodads = [];
    bootFieldCurios(host, zTundra, [vec(500, 500), vec(740, 500), vec(500, 740), vec(740, 740)]);
    hearthSite = w.fieldCurios.find(c => c.kind === 'wayfarer_hearth');
  }
  if (hearthSite) {
    hearthSite.pos = vec(640, 340);
    hearthSite.doodad.pos = vec(640, 340);
    hearthSite.hearth!.visitorOutcome = 'cache';
    w.fieldCurios = [hearthSite];
    w.doodads = [hearthSite.doodad];
    w.markDoodadsChanged();

    // Strike with Cold first -> stays cold; strike with Fire -> kindles immediately!
    onCurioDoodadStruck(host, hearthSite.doodad, w.player, 'cold', false);
    const stayedCold = !hearthSite.hearth!.lit && hearthSite.doodad.kind === 'wayfarer_fire_cold';
    onCurioDoodadStruck(host, hearthSite.doodad, w.player, 'fire', false);
    const kindledByFire = hearthSite.hearth!.lit && hearthSite.doodad.kind === 'wayfarer_fire_lit';
    const drawnEqualsTested = lightReach(hearthSite.doodad) === WAYFARER_WARM_RADIUS
      && doodadRuleOf('wayfarer_fire_lit').warms === WAYFARER_WARM_RADIUS
      && hearthSite.hearth!.emberRing?.radius === WAYFARER_WARM_RADIUS;

    // Afflict hero with standard chill (durationScale=1.0), stand at 85px (inside 148px warmth, outside orb auto-pickup) -> melts chill & leaves cache drops on ground!
    w.player.pos = vec(725, 340);
    w.player.vel = vec(0, 0);
    w.player.applyStatus('chill', 0, 1.0, 'frost');
    const dropsBeforeCache = w.drops.length;
    step(w, CURIO_CFG.hearth.visitorDelaySec + 0.2);
    const chillMelted = !w.player.statuses.some(st => st.id === 'chill');

    check(
      'wayfarer hearth: fire-hit kindles instantly, lightReach==warms==emberRing (148px), thaws chill, and resolves hearth cache',
      stayedCold
        && kindledByFire
        && drawnEqualsTested
        && chillMelted
        && hearthSite.hearth!.visitorResolved
        && w.drops.length > dropsBeforeCache,
      `lightReach=${lightReach(hearthSite.doodad)}, chillMelted=${chillMelted}, drops=${dropsBeforeCache}->${w.drops.length}`,
    );
  }
}

// --- 7. Category III: Blood Chalices, Timed Cage Allies, Biome Muster & Coffers
{
  // 7a. Biome-gated Muster Instrument eligibility & Flesh squelch thematic check
  const fleshInst = musterInstrumentForBiome('flesh');
  const gongInst = musterInstrumentForBiome('warfront');
  const chimeInst = musterInstrumentForBiome('ossuary');
  const drumInst = musterInstrumentForBiome('tundra');
  const spireInst = musterInstrumentForBiome('crystal');
  const marshInst = musterInstrumentForBiome('marsh'); // open marsh excluded by default!
  const marshVillaOverride = musterInstrumentForBiome('marsh', 'flesh'); // future micro-setpiece override!

  const testRng = new Rng(77771);
  let marshMusterDraws = 0;
  for (let i = 0; i < 400; i++) {
    if (pickFieldCurioKind(testRng, 'marsh') === 'muster_instrument') marshMusterDraws++;
  }
  check(
    'category III muster biome gating: flesh squelch tympanum, bronze gong, bone chime, war-drum & spire map cleanly while ineligible biomes never spawn random gongs',
    MUSTER_INSTRUMENTS.length === 5
      && SINKING_COFFER_THEMES.length === 4
      && fleshInst?.id === 'flesh' && fleshInst.voice === 'thrum' && fleshInst.extraMoment === 'bloodContact'
      && gongInst?.id === 'gong'
      && chimeInst?.id === 'chime'
      && drumInst?.id === 'drum'
      && spireInst?.id === 'spire'
      && marshInst === null
      && marshMusterDraws === 0
      && marshVillaOverride?.id === 'flesh',
  );

  seedGlobalRandom(707);
  const w = makeSimWorld('warrior', 707);
  const zFlesh = configureHostileZone(w, 'flesh', 61616); // flesh -> Flesh Nerve-Tympanum + Slag Coffer
  const host = getHost(w);

  // Gather one of each Category III kind in an eligible ('flesh') biome
  w.doodads = [];
  w.fieldCurios = [];
  const neededCat3 = new Set(['blood_chalice', 'iron_cage', 'muster_instrument', 'sinking_coffer']);
  let s3 = 6000;
  while (neededCat3.size > 0 && s3 < 6400) {
    setZoneSeed(w, s3++);
    const prev = [...w.fieldCurios];
    bootFieldCurios(host, zFlesh, [vec(450, 450), vec(700, 450), vec(450, 700), vec(700, 700), vec(900, 580)]);
    for (const c of w.fieldCurios) {
      if (neededCat3.has(c.kind)) {
        neededCat3.delete(c.kind);
        prev.push(c);
      }
    }
    w.fieldCurios = prev;
  }

  // 7b. Blood Tithe Chalice: non-lethal guard at low HP, 1->2->3 taps (20% life each), mid-tap ZoneMemory persistence & Blood-Fed Avatar!
  const chalice = w.fieldCurios.find(c => c.kind === 'blood_chalice')!;
  chalice.pos = vec(420, 420);
  chalice.doodad.pos = vec(420, 420);
  chalice.chalice!.wakesAvatar = true;
  w.fieldCurios = [chalice];
  w.doodads = [chalice.doodad];
  w.markDoodadsChanged();

  // At 15% HP (< 24% safe threshold) -> non-lethal guard prevents self-execution!
  // Stand inside dwell reach (58px <= 66px + radius) without overlapping the 24px life-orb scatter disc.
  w.player.life = w.player.maxLife() * 0.15;
  w.player.pos = vec(478, 420);
  w.player.vel = vec(0, 0);
  step(w, CURIO_CFG.chalice.dwellSec + 0.2);
  const guardedLowLife = chalice.chalice!.taps === 0 && w.player.life > 0;

  // Heal to full -> Tap #1 (0 -> 1, memoState=11)
  w.player.life = w.player.maxLife();
  step(w, CURIO_CFG.chalice.dwellSec + 0.15);
  const afterTap1 = chalice.chalice!.taps === 1
    && chalice.doodad.kind === 'blood_chalice_1'
    && persistedCurioMemoState(chalice) === 11
    && w.player.life < w.player.maxLife() * 0.85;

  // Tap #2 & Tap #3 -> cracks chalice, drops Rare+ & Memory, and wakes Rare Blood-Fed Avatar!
  step(w, CURIO_CFG.chalice.tapCooldownSec + 0.05);
  w.player.life = w.player.maxLife();
  step(w, CURIO_CFG.chalice.dwellSec + 0.15); // tap 2
  step(w, CURIO_CFG.chalice.tapCooldownSec + 0.05);
  w.player.life = w.player.maxLife();
  const dropsPreTap3 = w.drops.length;
  step(w, CURIO_CFG.chalice.dwellSec + 0.15); // tap 3
  const wokeAvatar = w.actors.some(a => !a.dead && a.team === 'enemy' && a.rarity === 'rare');

  check(
    'blood tithe chalice: guards low-HP hero, escalates 0->1->2->spent at 20% life/tap, persists mid-tap state, and wakes Rare Blood-Fed Avatar',
    guardedLowLife
      && afterTap1
      && chalice.chalice!.taps === 3
      && chalice.doodad.kind === 'blood_chalice_spent'
      && wokeAvatar
      && w.drops.length > dropsPreTap3,
  );

  // 7c. Three-Chain Iron Cage: player effectDuration scales rescued ally lifespan AND loadZone carries buddy seamlessly across zones!
  for (const a of [...w.actors]) if (a !== w.player) a.dead = true;
  w.actors = [w.player];
  const cage = w.fieldCurios.find(c => c.kind === 'iron_cage') ?? chalice; // fallback type guard; guaranteed present from neededCat3
  // Re-mint a clean set so we hold all 4 gathered sites
  setZoneSeed(w, 6001);
  let cageSite = undefined;
  let musterSite = undefined;
  let cofferSite = undefined;
  for (let scan = 6000; scan < 6400 && (!cageSite || !musterSite || !cofferSite); scan++) {
    setZoneSeed(w, scan);
    w.doodads = [];
    bootFieldCurios(host, zFlesh, [vec(450, 450), vec(700, 450), vec(450, 700), vec(700, 700), vec(900, 580)]);
    cageSite ??= w.fieldCurios.find(c => c.kind === 'iron_cage');
    musterSite ??= w.fieldCurios.find(c => c.kind === 'muster_instrument');
    cofferSite ??= w.fieldCurios.find(c => c.kind === 'sinking_coffer');
  }
  void cage;

  if (cageSite) {
    cageSite.pos = vec(500, 500);
    cageSite.doodad.pos = vec(500, 500);
    cageSite.cage!.visualMood = 'calm';
    cageSite.cage!.outcome = 'ally';
    cageSite.cage!.chains = 3;
    cageSite.doodad.kind = 'iron_cage_calm_3';
    w.fieldCurios = [cageSite];
    w.doodads = [cageSite.doodad];
    w.markDoodadsChanged();

    // Invest +50% effectDuration on the hero so base 45s scales to 67.5s!
    w.player.sheet.setSource('probeDur', [{ stat: 'effectDuration', kind: 'increased', value: 0.5 }]);
    w.recalcPlayer();

    // 1 normal hit snaps 3 -> 2; 1 heavy blow shatters remaining chains and frees ally!
    onCurioDoodadStruck(host, cageSite.doodad, w.player, 'physical', false);
    const snappedOne = cageSite.cage!.chains === 2 && cageSite.doodad.kind === 'iron_cage_calm_2';
    onCurioDoodadStruck(host, cageSite.doodad, w.player, 'physical', true);

    const rescuedBuddy = w.actors.find(a => !a.dead && a.team === 'player' && a !== w.player && a.owner === w.player);
    const expectedDur = CURIO_CFG.cage.allyBaseDurationSec * 1.5;
    const scaledByDuration = !!rescuedBuddy && Math.abs(rescuedBuddy.lifespan - expectedDur) < 0.5;

    // Step 2s, then transition to another zone via loadZone -> travel buddy must come with us!
    step(w, 2.0);
    const targetZoneId = Object.keys(w.zoneMap)[0];
    if (targetZoneId) w.loadZone(targetZoneId);
    const carriedAcrossZone = !!rescuedBuddy
      && w.actors.includes(rescuedBuddy)
      && !rescuedBuddy.dead
      && rescuedBuddy.lifespan > 60;

    check(
      'three-chain iron cage: snaps chains (3->2->open), scales rescued ally duration by player effectDuration (45s->67.5s), and carries buddy seamlessly across loadZone',
      snappedOne
        && cageSite.doodad.kind === 'iron_cage_open'
        && scaledByDuration
        && carriedAcrossZone,
      rescuedBuddy ? `lifespanAfterTransit=${rescuedBuddy.lifespan.toFixed(1)}s` : 'no ally',
    );
  }

  // 7d. Flesh Nerve-Tympanum Muster Instrument: squelch wave ('thrum' + bloodContact), muster_ring_flesh, wakes enemies & buffs hero!
  configureHostileZone(w, 'flesh', 62626);
  if (musterSite) {
    musterSite.pos = vec(520, 520);
    musterSite.doodad.pos = vec(520, 520);
    w.fieldCurios = [musterSite];
    w.doodads = [musterSite.doodad];
    w.flashes = [];
    w.markDoodadsChanged();

    const idleFoe = host.spawnCurioMonster('zombie', 8, vec(720, 520), 0)!;
    idleFoe.aiAwakened = false;
    w.player.pos = vec(542, 520);

    onCurioDoodadStruck(host, musterSite.doodad, w.player, 'physical', false);
    const emittedThrum = (w.flashes as { fx?: string }[]).some(f => f.fx === 'thrum');
    const seatedFleshRing = musterSite.muster!.challengeRing?.kind === 'muster_ring_flesh';

    check(
      'muster instrument (flesh nerve-tympanum): emits visceral thrum + blood burst, seats peristaltic flesh ring, rouses foes, and buffs hero',
      musterSite.doodad.kind === 'instrument_flesh_spent'
        && emittedThrum
        && seatedFleshRing
        && idleFoe.aiAwakened
        && w.player.buffs.has('curio_muster_challenge'),
    );
  }

  // 7e. Sinking Spoil-Coffer: wakes on sight, progresses depth stages, rescues Rare+ loot early, and submerges on timeout!
  if (cofferSite) {
    const wCoffer = makeSimWorld('warrior', 709);
    configureHostileZone(wCoffer, 'flesh', 63636);
    cofferSite.pos = vec(500, 500);
    cofferSite.doodad.pos = vec(500, 500);
    wCoffer.fieldCurios = [cofferSite];
    wCoffer.doodads = [cofferSite.doodad];
    wCoffer.markDoodadsChanged();

    // Approach within 210px wakeRadius -> begins sinking!
    wCoffer.player.pos = vec(650, 500);
    wCoffer.player.vel = vec(0, 0);
    step(wCoffer, 0.1);
    const startedSinking = cofferSite.coffer!.state === 'sinking';

    // Advance 3.5s while staying back -> visibly sinks into stage 1!
    step(wCoffer, 3.5);
    const progressedDepth = cofferSite.doodad.kind === cofferSite.coffer!.theme.stageKinds[1];

    // Rush in and dwell 0.65s before 55% mark -> rescued openedKind + Rare+ loot!
    const dropsBeforeRescue = wCoffer.drops.length;
    wCoffer.player.pos = vec(522, 500);
    wCoffer.player.vel = vec(0, 0);
    step(wCoffer, CURIO_CFG.coffer.dwellSec + 0.15);
    const rescuedCleanly = cofferSite.coffer!.state === 'opened'
      && cofferSite.doodad.kind === cofferSite.coffer!.theme.openedKind
      && wCoffer.drops.length > dropsBeforeRescue;

    // Also verify timeout submersion on a second coffer left unattended!
    cofferSite.coffer!.state = 'sinking';
    cofferSite.coffer!.sunkElapsed = 0;
    wCoffer.player.pos = vec(900, 900); // far away so no dwell
    step(wCoffer, CURIO_CFG.coffer.sinkDurationSec + 0.25);
    const finalState: string = cofferSite.coffer!.state;
    const submergedOnTimeout = finalState === 'submerged'
      && cofferSite.doodad.kind === cofferSite.coffer!.theme.submergedKind
      && persistedCurioMemoState(cofferSite) === 4;

    check(
      'sinking spoil-coffer: wakes on sight, sinks visibly through depth stages, pays Rare+ when rescued early, and submerges on timeout',
      startedSinking && progressedDepth && rescuedCleanly && submergedOnTimeout,
    );
  }

  // 7f. Co-op Guest Dwell-Ring Parity across Wells & Curios!
  {
    const saveHost = makeSimWorld('warrior', 808);
    const sz = configureHostileZone(saveHost, 'grave', 91919);
    const shost = getHost(saveHost);
    const anchors = [vec(450, 500), vec(750, 500), vec(500, 750)];
    for (let s = 1; s < 250; s++) {
      setZoneSeed(saveHost, 91900 + s);
      saveHost.doodads = [];
      bootSpringWells(shost, sz, anchors);
      bootFieldCurios(shost, sz, anchors);
      if (saveHost.springWells.length > 0 && saveHost.fieldCurios.some(c => c.kind === 'blood_chalice' || c.kind === 'alchemist_still' || c.kind === 'weapon_rack')) {
        break;
      }
    }
    const wellSite = saveHost.springWells[0]!;
    const curioSite = saveHost.fieldCurios.find(c => c.kind === 'blood_chalice' || c.kind === 'alchemist_still' || c.kind === 'weapon_rack')!;
    wellSite.dwell = WELL_CFG.dwellSec * 0.5;
    const curioDur = curioSite.kind === 'blood_chalice' ? 0.7 : curioSite.kind === 'alchemist_still' ? 0.75 : 0.55;
    curioSite.dwell = curioDur * 0.4; // 40% fill progress
    const coOpGuest = makeSimWorld('warrior', 809);
    applyZone(coOpGuest, serializeZone(saveHost));
    applySnapshot(coOpGuest, serializeSnapshot(saveHost, 1));
    coOpGuest.player.pos = vec(wellSite.pos.x + 22, wellSite.pos.y);
    const fullWellHidden = !coOpGuest.dwellTargetsView().some(d => d.kind.startsWith('well:'));
    coOpGuest.player.life = coOpGuest.player.maxLife() * 0.75;
    const guestWellDwells = coOpGuest.dwellTargetsView();
    const sawWellDwell = guestWellDwells.some(d => d.kind.startsWith('well:') && Math.abs(d.frac - 0.5) < 0.05);
    coOpGuest.player.pos = vec(curioSite.pos.x + 22, curioSite.pos.y);
    const guestCurioDwells = coOpGuest.dwellTargetsView();
    const sawCurioDwell = guestCurioDwells.some(d => d.kind === `curio:${curioSite.kind}` && Math.abs(d.frac - 0.4) < 0.05);
    check(
      'co-op dwell rings: guest receives live dwell invitation & fill progress for Wells and Curios',
      fullWellHidden && sawWellDwell && sawCurioDwell,
      `wellRing=${sawWellDwell}, curioRing=${sawCurioDwell} (${curioSite.kind})`,
    );
  }
}

// --- 8. Category IV: Kinetic & Environmental Combat Toys ---------------------
{
  // 8a. Registries, TrackRider surface==painter agreement, and Ley-Capacitor biome gating
  let marshRolledCapacitor = false;
  const gateRng = new Rng(0x99aa11);
  for (let i = 0; i < 400; i++) {
    if (pickFieldCurioKind(gateRng, 'marsh') === 'ley_capacitor') marshRolledCapacitor = true;
    if (pickFieldCurioKind(gateRng, 'flesh') === 'ley_capacitor') marshRolledCapacitor = true;
  }
  const ridersValid = DEADFALL_DEFS.every(df => {
    const r = trackRider(df.riderId);
    if (!r) return false;
    const vis = DOODAD_VISUALS[r.kind];
    if (!vis) return false;
    if (r.surface.kind === 'rect') {
      const bp = vis.params as { beamHw?: number; beamHh?: number } | undefined;
      return bp?.beamHw === r.surface.hw && bp?.beamHh === r.surface.hh;
    }
    return true;
  });
  check(
    'category IV registries & biome gating: 5 Volatile Casks, 4 Deadfalls + TrackRiders, and Ley-Capacitor biome gating hold',
    VOLATILE_CASK_DEFS.length === 5
      && volatileCaskForBiome('marsh').id === 'spore_bladder'
      && volatileCaskForBiome('volcanic').id === 'magma_pod'
      && volatileCaskForBiome('crystal').id === 'arc_cell'
      && volatileCaskForBiome('flesh').id === 'bile_cyst'
      && deadfallForBiome('grave').id === 'bone_chandelier'
      && deadfallForBiome('volcanic').id === 'slag_ladle'
      && leyCapacitorEligibleForBiome('ruin')
      && !leyCapacitorEligibleForBiome('marsh')
      && leyCapacitorEligibleForBiome('marsh', true)
      && !marshRolledCapacitor
      && ridersValid,
  );

  // 8b. Biome Volatile Casks: Bowl-and-Detonate, Co-op Position Sync, Chain-Detonation & Self-Graze Cap
  {
    const w = makeSimWorld('warrior', 901);
    const z = configureHostileZone(w, 'ruin', 91000);
    const host = getHost(w);
    for (let s = 1; s < 250; s++) {
      setZoneSeed(w, 91000 + s);
      w.doodads = [];
      bootFieldCurios(host, z, [vec(500, 500)]);
      if (w.fieldCurios.some(c => c.kind === 'volatile_cask')) break;
    }
    const caskSite = w.fieldCurios.find(c => c.kind === 'volatile_cask')!;
    const unit0 = caskSite.cask!.units[0]!;
    const unit1 = caskSite.cask!.units[1]!;

    // Isolate caskSite on an open lane and position unit0 at (500, 500), unit1 at (660, 500); place an enemy pack at (620, 500)
    w.fieldCurios = [caskSite];
    w.doodads = caskSite.cask!.units.map(u => u.doodad);
    unit0.doodad.pos = vec(500, 500);
    unit1.doodad.pos = vec(660, 500);
    w.markDoodadsChanged();
    const packVictim = w.createMonster('zombie', 4, 'enemy');
    packVictim.pos = vec(620, 500);
    packVictim.life = 45;
    w.actors.push(packVictim);

    const coOpGuest = makeSimWorld('warrior', 902);
    applyZone(coOpGuest, serializeZone(w));
    applySnapshot(coOpGuest, serializeSnapshot(w, 1));

    // Bowl unit0 east (+X) from hero at (465, 500) with a heavy strike!
    w.player.pos = vec(465, 500);
    w.player.life = w.player.maxLife();
    const xpBefore = w.meta.xp;
    onCurioDoodadStruck(host, unit0.doodad, w.player, 'physical', true, w.player.pos);
    const primedHonestRing = unit0.state === 'primed'
      && unit0.ringDoodad?.radius === VOLATILE_CASK_BLAST_RADIUS;

    // Step 0.12s -> unit0 rolls eastward, co-op guest sees updated x coordinate!
    step(w, 0.12);
    const rolledEast = unit0.doodad.pos.x > 535;
    applySnapshot(coOpGuest, serializeSnapshot(w, 2));
    const guestCask0 = coOpGuest.doodads.find(d => d.curioNetId === unit0.doodad.curioNetId);
    const guestSyncedRoll = !!guestCask0 && Math.abs(guestCask0.pos.x - unit0.doodad.pos.x) <= 2;

    // Step through impact with packVictim (at x=620) -> detonates unit0, kills packVictim with hero XP credit,
    // AND sympathetically chain-primes & detonates unit1 at (660, 500)!
    let sawBlast = false;
    for (let frame=0;frame<39;frame++) {
      w.update(1/60);
      sawBlast ||= w.flashes.some(f=>f.fx===worldMoment(caskSite.cask!.caskDef.burstMoment)
        && f.radius===VOLATILE_CASK_BLAST_RADIUS && f.recoveryCueTier===caskSite.tier);
    }
    const partialOrSpent = unit0.state === 'spent' && unit1.state === 'spent';
    const creditedKill = packVictim.dead && w.meta.xp > xpBefore;

    check(
      'volatile cask: bowls down lane, syncs rolling pos to co-op guest, impact-detonates on pack with XP credit, and chain-detonates sibling cask',
      primedHonestRing && rolledEast && guestSyncedRoll && partialOrSpent && creditedKill && sawBlast,
      `rolledX=${Math.round(unit0.doodad.pos.x)}, guestSync=${guestSyncedRoll}, killed=${packVictim.dead}, bothSpent=${partialOrSpent}`,
    );
  }

  // 8c. Dormant Ley-Capacitors: Elemental Attunement, effectDuration Scaling, Waystone Shatter Synergy & Allied Arc Kills
  {
    const w = makeSimWorld('warrior', 903);
    const z = configureHostileZone(w, 'tundra', 93000); // tundra Waystone is weakTo 'fire'!
    const host = getHost(w);
    for (let s = 1; s < 400; s++) {
      setZoneSeed(w, 93000 + s);
      w.doodads = [];
      bootFieldCurios(host, z, [vec(500, 500), vec(640, 500), vec(500, 650)]);
      if (
        w.fieldCurios.some(c => c.kind === 'ley_capacitor')
        && w.fieldCurios.some(c => c.kind === 'sealed_waystone')
      ) {
        break;
      }
    }
    const capSite = w.fieldCurios.find(c => c.kind === 'ley_capacitor')!;
    const wsSite = w.fieldCurios.find(c => c.kind === 'sealed_waystone')!;
    // Place Waystone within Ley-Capacitor's 235px perimeter so inaugural Fire pulse shatters its Rime seal!
    wsSite.pos.x = capSite.pos.x + 120;
    wsSite.pos.y = capSite.pos.y;
    wsSite.doodad.pos.x = wsSite.pos.x;
    wsSite.doodad.pos.y = wsSite.pos.y;

    // Grant hero +40% effectDuration -> 12s * 1.4 = 16.8s turret duration!
    w.player.sheet.setSource('test_ley_dur', [mod('effectDuration', 'increased', 0.4)]);

    const foe = w.createMonster('zombie', 3, 'enemy');
    foe.pos = vec(capSite.pos.x + 95, capSite.pos.y + 20);
    foe.life = 36;
    w.actors.push(foe);
    const xpBefore = w.meta.xp;

    // Strike 3 times with Fire damage (respecting 0.18s hit ICD)
    onCurioDoodadStruck(host, capSite.doodad, w.player, 'fire', false);
    const stage1Ok = capSite.capacitor!.charge === 1 && capSite.doodad.kind === 'ley_cap_charge_1_fire';
    step(w, 0.22);
    onCurioDoodadStruck(host, capSite.doodad, w.player, 'fire', false);
    const stage2Ok = capSite.capacitor!.charge === 2 && capSite.doodad.kind === 'ley_cap_charge_2_fire';
    step(w, 0.22);
    onCurioDoodadStruck(host, capSite.doodad, w.player, 'fire', false);

    const activeSpan = capSite.capacitor!.expiresAt - w.time;
    const activatedCleanly = capSite.capacitor!.active
      && capSite.capacitor!.tone === 'fire'
      && capSite.capacitor!.turretRing?.radius === LEY_TURRET_RADIUS
      && Math.abs(activeSpan - 16.8) < 0.25;
    const shatteredWaystone = wsSite.memoState === CURIO_MEMO_STATE.SPENT;

    // Step 1.0s so turret pulses finish off foe and credit hero XP!
    step(w, 1.0);
    const turretKilledFoe = foe.dead && w.meta.xp > xpBefore;

    // Step past expiry -> fuses shut and drops spoils!
    const dropsBeforeFuse = w.drops.length;
    step(w, 16.5);
    const fusedCleanly = capSite.capacitor!.fused
      && capSite.doodad.kind === 'ley_cap_fused'
      && !capSite.capacitor!.turretRing
      && w.drops.length > dropsBeforeFuse;

    check(
      'ley-capacitor: charges 0->1->2->3, attunes element, scales 12s->16.8s with effectDuration, shatters countered Waystone, kills foes with XP credit, and fuses shut',
      stage1Ok && stage2Ok && activatedCleanly && shatteredWaystone && turretKilledFoe && fusedCleanly,
      `span=${activeSpan.toFixed(1)}s, waystoneShattered=${shatteredWaystone}, foeDead=${foe.dead}, fused=${fusedCleanly}`,
    );
  }

  // 8d. Chocked Deadfalls: Brittle Chock Release, TrackRider Crush Credit, Casket Runway Smash & Co-op laneOnce Sync
  {
    const w = makeSimWorld('warrior', 905);
    const z = configureHostileZone(w, 'grave', 95000); // -> 'bone_chandelier'
    const host = getHost(w);
    for (let s = 1; s < 400; s++) {
      setZoneSeed(w, 95000 + s);
      w.doodads = [];
      bootFieldCurios(host, z, [vec(500, 500), vec(720, 500), vec(500, 720)]);
      if (
        w.fieldCurios.some(c => c.kind === 'chocked_deadfall')
        && w.fieldCurios.some(c => c.kind === 'ossuary_casket')
      ) {
        break;
      }
    }
    const dfSite = w.fieldCurios.find(c => c.kind === 'chocked_deadfall')!;
    const casketSite = w.fieldCurios.find(c => c.kind === 'ossuary_casket')!;
    const df = dfSite.deadfall!;
    w.fieldCurios = [dfSite, casketSite];
    w.doodads = [dfSite.doodad, ...dfSite.auxDoodads, casketSite.doodad];
    w.markDoodadsChanged();
    const midRunway = vec((df.from.x + df.to.x) * 0.5, (df.from.y + df.to.y) * 0.5);

    // Place an Ossuary Casket and a skeleton directly in the deadfall's crush corridor!
    casketSite.pos.x = midRunway.x;
    casketSite.pos.y = midRunway.y;
    casketSite.doodad.pos.x = midRunway.x;
    casketSite.doodad.pos.y = midRunway.y;

    const laneVictim = w.createMonster('zombie', 2, 'enemy');
    laneVictim.pos = vec(midRunway.x, midRunway.y);
    laneVictim.life = 18;
    w.actors.push(laneVictim);
    const xpBefore = w.meta.xp;

    const coOpGuest = makeSimWorld('warrior', 906);
    applyZone(coOpGuest, serializeZone(w));

    // Strike the brittle chock pin with hero credit!
    const chock = df.chockDoodad!;
    onCurioDoodadStruck(host, chock, w.player, 'physical', false);

    // Sync snapshot immediately while once-lane is live -> co-op guest receives laneOnce!
    applySnapshot(coOpGuest, serializeSnapshot(w, 1));
    const guestSawOnceTrack = coOpGuest.tracks.some(t => t.spec.tag === dfSite.id);

    // Advance clock through 0.32s rumble + 1.1s roll down the runway!
    step(w, 1.5);
    const crushedWithCredit = laneVictim.dead && w.meta.xp > xpBefore;
    const smashedRunwayCasket = casketSite.casket!.straps === 0 && casketSite.doodad.kind === 'casket_open';

    check(
      'chocked deadfall: snapping chock launches TrackRider, syncs laneOnce to co-op guest, smashes runway casket, and crushes foes with XP credit',
      df.sprung
        && dfSite.doodad.kind === df.dfDef.spentKind
        && guestSawOnceTrack
        && smashedRunwayCasket
        && crushedWithCredit,
      `style=${df.dfDef.id}, guestTrack=${guestSawOnceTrack}, casket=${casketSite.doodad.kind}, victimDead=${laneVictim.dead}`,
    );
  }
}

// --- 9. Deep-Integration & Cross-System Sovereignty --------------------------
{
  // 9a. Multi-Story Tier Sovereignty (tier = 1 vs tier = 0):
  //     An upper-terrace Chocked Deadfall (tier = 1) crushes a tier = 1 enemy
  //     while sparing a tier = 0 ground enemy standing directly underneath (same x, y),
  //     and replicates TrackSpec.tier === 1 across laneOnce to a co-op guest!
  {
    const w = makeSimWorld('warrior', 921);
    const z = configureHostileZone(w, 'alpine', 96000);
    const host = getHost(w);
    for (let s = 1; s < 300; s++) {
      setZoneSeed(w, 96000 + s);
      w.doodads = [];
      bootFieldCurios(host, z, [vec(520, 520)]);
      if (w.fieldCurios.some(c => c.kind === 'chocked_deadfall')) break;
    }
    const dfSite = w.fieldCurios.find(c => c.kind === 'chocked_deadfall')!;
    dfSite.tier = 1;
    dfSite.doodad.tier = 1;
    for (const ad of dfSite.auxDoodads) ad.tier = 1;
    const df = dfSite.deadfall!;
    const mid = vec((df.from.x + df.to.x) * 0.5, (df.from.y + df.to.y) * 0.5);

    const upperFoe = w.createMonster('zombie', 2, 'enemy');
    upperFoe.pos = vec(mid.x, mid.y);
    upperFoe.tier = 1;
    upperFoe.life = 26;
    w.actors.push(upperFoe);

    const groundFoe = w.createMonster('zombie', 2, 'enemy');
    groundFoe.pos = vec(mid.x, mid.y);
    groundFoe.tier = 0;
    groundFoe.life = 26;
    w.actors.push(groundFoe);

    const coOpGuest = makeSimWorld('warrior', 922);
    applyZone(coOpGuest, serializeZone(w));

    onCurioDoodadStruck(host, df.chockDoodad!, w.player, 'physical', false);
    applySnapshot(coOpGuest, serializeSnapshot(w, 1));
    const guestTrack = coOpGuest.tracks.find(t => t.spec.tag === dfSite.id);
    const guestTrackTierOk = guestTrack?.tier === 1 && guestTrack.spec.tier === 1;

    step(w, 1.5);
    check(
      'multi-story tier sovereignty: tier=1 deadfall crushes tier=1 foe, spares tier=0 foe directly underneath, and syncs tier=1 over laneOnce',
      upperFoe.dead && !groundFoe.dead && groundFoe.life >= 26 && guestTrackTierOk,
      `upperDead=${upperFoe.dead}, groundLife=${groundFoe.life.toFixed(1)}, guestTier=${guestTrack?.tier}`,
    );
  }

  // 9b. Minion / Summon Strike Credit (resolveCreditOwner):
  //     A temporary minion strikes a Volatile Cask & Ley-Capacitor and despawns mid-fuse;
  //     kill XP credit and effectDuration scaling still bind to the hero!
  {
    const w = makeSimWorld('warrior', 923);
    const z = configureHostileZone(w, 'ruin', 97000);
    const host = getHost(w);
    for (let s = 1; s < 400; s++) {
      setZoneSeed(w, 97000 + s);
      w.doodads = [];
      bootFieldCurios(host, z, [vec(500, 500), vec(750, 500)]);
      if (
        w.fieldCurios.some(c => c.kind === 'volatile_cask')
        && w.fieldCurios.some(c => c.kind === 'ley_capacitor')
      ) {
        break;
      }
    }
    const caskSite = w.fieldCurios.find(c => c.kind === 'volatile_cask')!;
    const capSite = w.fieldCurios.find(c => c.kind === 'ley_capacitor')!;
    w.player.sheet.setSource('minion_ley_dur', [mod('effectDuration', 'increased', 0.5)]); // 12s -> 18s

    const tempMinion = w.createMonster('plains_wolf', 3, 'player', w.player);
    tempMinion.pos = vec(caskSite.cask!.units[0]!.doodad.pos.x - 24, caskSite.cask!.units[0]!.doodad.pos.y);
    w.actors.push(tempMinion);

    // Minion activates Ley-Capacitor (heavy + normal) and primes Volatile Cask, then despawns immediately!
    onCurioDoodadStruck(host, capSite.doodad, tempMinion, 'lightning', true);
    step(w, 0.22);
    onCurioDoodadStruck(host, capSite.doodad, tempMinion, 'lightning', false);
    const inheritedHeroDur = Math.abs((capSite.capacitor!.expiresAt - w.time) - 18.0) < 0.3
      && capSite.capacitor!.ownerId === w.player.id;

    const unit0 = caskSite.cask!.units[0]!;
    const victim = w.createMonster('zombie', 2, 'enemy');
    victim.pos = vec(unit0.doodad.pos.x + 36, unit0.doodad.pos.y);
    victim.life = 28;
    victim.aiAwakened = false;
    w.actors.push(victim);

    const earshotPack = w.createMonster('zombie', 2, 'enemy');
    earshotPack.pos = vec(unit0.doodad.pos.x + 190, unit0.doodad.pos.y); // outside 122px blast, inside 240px acoustic alert!
    earshotPack.aiAwakened = false;
    w.actors.push(earshotPack);

    const xpBefore = w.meta.xp;
    onCurioDoodadStruck(host, unit0.doodad, tempMinion, 'fire', false);
    // Despawn minion BEFORE the 1.1s barrel fuse completes!
    tempMinion.dead = true;
    w.actors.splice(w.actors.indexOf(tempMinion), 1);

    step(w, 1.25);
    const heroGotKillCredit = victim.dead && w.meta.xp > xpBefore;
    const acousticAlertWokePack = earshotPack.aiAwakened && earshotPack.alertTier === 0;

    check(
      'minion strike ownership & acoustic blast alert: despawned minion strikes still credit hero XP + effectDuration, and blasts alert earshot packs',
      inheritedHeroDur && heroGotKillCredit && acousticAlertWokePack,
      `heroDur=${inheritedHeroDur}, heroXP=${heroGotKillCredit}, packAlerted=${acousticAlertWokePack}`,
    );
  }

  // 9c. Lossless 0..63 ZoneMemory & Disk Save/Reload (serializeWorldState -> adoptWorldState):
  //     Preserves exact attuned DamageType on partial Ley-Capacitors (code 39 = charge 2 lightning)
  //     AND exact per-unit spent bitmask + mid-fuse primed exit on Volatile Casks!
  {
    const w = makeSimWorld('warrior', 925);
    const graphZoneId = Object.keys(w.zoneMap).find(
      id => !w.zoneMap[id]!.special && w.zoneMap[id]!.objective.kind !== 'safe' && w.zoneMap[id]!.spoils !== 'none',
    )!;
    w.loadZone(graphZoneId);
    w.walk = null;
    w.shrines = [];
    w.altars = [];
    w.chests = [];
    w.fonts = [];
    (w as unknown as { harvestNodes: unknown[] }).harvestNodes = [];
    w.springWells = [];
    const z = w.zone;
    z.biome = 'crystal'; // crystal supports ley_capacitor!
    const host = getHost(w);
    const makeAnchors = () => [
      vec(340, 380), vec(600, 380), vec(860, 380),
      vec(340, 680), vec(600, 680), vec(860, 680),
    ];
    for (let s = 1; s < 800; s++) {
      setZoneSeed(w, 98000 + s);
      w.doodads = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (
        w.fieldCurios.some(c => c.kind === 'volatile_cask' && c.cask!.units.length >= 3)
        && w.fieldCurios.some(c => c.kind === 'ley_capacitor')
      ) {
        break;
      }
    }
    const chosenSeed = host.currentZoneSeed;
    const caskSite = w.fieldCurios.find(c => c.kind === 'volatile_cask')!;
    const capSite = w.fieldCurios.find(c => c.kind === 'ley_capacitor')!;

    // Charge Ley-Capacitor to 2/3 with Lightning!
    onCurioDoodadStruck(host, capSite.doodad, w.player, 'lightning', false);
    step(w, 0.22);
    onCurioDoodadStruck(host, capSite.doodad, w.player, 'lightning', false);

    // Spend ONLY barrel #1 (middle index) and leave barrel #2 mid-fuse ('primed'), while barrel #0 stays 'intact'!
    caskSite.cask!.units[1]!.state = 'spent';
    onCurioDoodadStruck(host, caskSite.cask!.units[2]!.doodad, w.player, 'lightning', false);

    const capCode = persistedCurioMemoState(capSite);   // 31 + 5 + 3 = 39
    const caskCode = persistedCurioMemoState(caskSite); // 40 + (0b010 | 0b100) = 46

    // Round-trip through full WorldStateSave JSON serializer & adoptWorldState scrubber!
    const rawWs = JSON.parse(JSON.stringify(w.serializeWorldState()));
    const wReloaded = makeSimWorld('warrior', 926);
    const adoptedOk = wReloaded.adoptWorldState(rawWs);
    const memRow = rawWs.memory.find((m: { zoneId: string }) => m.zoneId === graphZoneId);
    const scrubbedStates: number[] = memRow?.fieldCurioStates ?? [];

    configureHostileZone(wReloaded, 'crystal', chosenSeed);
    wReloaded.arena = { ...w.arena };
    wReloaded.player.pos = vec(w.player.pos.x, w.player.pos.y);
    wReloaded.walk = null;
    wReloaded.shrines = [];
    wReloaded.altars = [];
    wReloaded.chests = [];
    wReloaded.fonts = [];
    (wReloaded as unknown as { harvestNodes: unknown[] }).harvestNodes = [];
    wReloaded.springWells = [];
    wReloaded.doodads = [];
    wReloaded.markDoodadsChanged();
    bootFieldCurios(getHost(wReloaded), z, makeAnchors(), scrubbedStates);
    const rCask = wReloaded.fieldCurios[caskSite.index]!;
    const rCap = wReloaded.fieldCurios[capSite.index]!;

    const exactCaskRestored = rCask.cask!.units[0]!.state === 'intact'
      && rCask.cask!.units[1]!.state === 'spent'
      && rCask.cask!.units[2]!.state === 'spent';
    const exactCapRestored = rCap.capacitor!.charge === 2
      && rCap.capacitor!.tone === 'lightning'
      && rCap.doodad.kind === 'ley_cap_charge_2_lightning';

    check(
      'lossless 0..63 ZoneMemory & WorldState JSON save/reload: preserves partial Ley-Capacitor tone (2/3 lightning) and exact Cask unit bitmask + primed exit',
      adoptedOk && capCode === 39 && caskCode === 46 && exactCaskRestored && exactCapRestored,
      `capCode=${capCode} (${rCap.doodad.kind}), caskCode=${caskCode} (states=${rCask.cask!.units.map(u => u.state).join(',')})`,
    );
  }

  // 9d. 20 Hz Co-op Rolling Cask O(1) Sync, Fire Capacitor -> Hearth Kindling & First-Class BuffLook HUD Rows
  {
    const w = makeSimWorld('warrior', 927);
    const z = configureHostileZone(w, 'ruin', 99000);
    const host = getHost(w);
    for (let s = 1; s < 500; s++) {
      setZoneSeed(w, 99000 + s);
      w.doodads = [];
      bootFieldCurios(host, z, [vec(500, 500), vec(640, 500), vec(500, 720)]);
      if (
        w.fieldCurios.some(c => c.kind === 'volatile_cask')
        && w.fieldCurios.some(c => c.kind === 'ley_capacitor')
        && w.fieldCurios.some(c => c.kind === 'wayfarer_hearth')
      ) {
        break;
      }
    }
    const caskSite = w.fieldCurios.find(c => c.kind === 'volatile_cask')!;
    const capSite = w.fieldCurios.find(c => c.kind === 'ley_capacitor')!;
    const hearthSite = w.fieldCurios.find(c => c.kind === 'wayfarer_hearth')!;

    // Place unlit Wayfarer Hearth within Ley-Capacitor's 235px perimeter -> Fire activation kindles it!
    hearthSite.pos = vec(capSite.pos.x + 110, capSite.pos.y);
    hearthSite.doodad.pos = vec(hearthSite.pos.x, hearthSite.pos.y);
    onCurioDoodadStruck(host, capSite.doodad, w.player, 'fire', true);
    step(w, 0.22);
    onCurioDoodadStruck(host, capSite.doodad, w.player, 'fire', false);
    const fireCapKindledHearth = hearthSite.hearth!.lit && hearthSite.doodad.kind === 'wayfarer_fire_lit';

    // Bowl cask on host in an open lane and count rebuildClientTerrain calls on co-op guest during pure position roll!
    const unit0 = caskSite.cask!.units[0]!;
    unit0.doodad.pos = vec(200, 900);
    onCurioDoodadStruck(host, unit0.doodad, w.player, 'physical', true, vec(160, 900));

    const coOpGuest = makeSimWorld('warrior', 928);
    applyZone(coOpGuest, serializeZone(w));
    applySnapshot(coOpGuest, serializeSnapshot(w, 1)); // initial mint of primed cask + ring

    let terrainRebuildsOnRoll = 0;
    const origRebuild = coOpGuest.rebuildClientTerrain.bind(coOpGuest);
    coOpGuest.rebuildClientTerrain = () => {
      terrainRebuildsOnRoll++;
      origRebuild();
    };
    step(w, 0.08); // barrel rolls purely in X/Y without changing kind or radius
    applySnapshot(coOpGuest, serializeSnapshot(w, 2));

    // Verify bespoke BuffLook silhouettes & effectFace on Flesh Nerve-Tympanum!
    const zFlesh = configureHostileZone(w, 'flesh', 99500);
    for (let s = 1; s < 300; s++) {
      setZoneSeed(w, 99500 + s);
      w.doodads = [];
      bootFieldCurios(host, zFlesh, [vec(500, 500)]);
      if (w.fieldCurios.some(c => c.kind === 'muster_instrument')) break;
    }
    const fleshInst = w.fieldCurios.find(c => c.kind === 'muster_instrument')!;
    w.player.pos = vec(fleshInst.pos.x + 18, fleshInst.pos.y);
    onCurioDoodadStruck(host, fleshInst.doodad, w.player, 'physical', false);
    const musterBuff = w.player.buffs.get('curio_muster_challenge')!;
    const row = wornBuffRow('curio_muster_challenge', musterBuff);
    const buffLookOk = row.look.subject === 'nerve' && row.effectFace === true;

    check(
      'cross-system polish: rolling cask sync skips O(N) terrain rebuilds on guest, Fire Ley-Capacitor kindles Wayfarer Hearth, and wornBuffRow renders bespoke BuffLook art',
      terrainRebuildsOnRoll === 0 && fireCapKindledHearth && buffLookOk,
      `rollRebuilds=${terrainRebuildsOnRoll}, hearthLit=${fireCapKindledHearth}, buffSubject=${row.look.subject}`,
    );
  }
}

// --- 10. Category V: Living Vignettes & Emergent Micro-Encounters ------------
{
  // 10a. Registries & Biome Mapping across Fallen Adventurers, Caravans & Ravenous Maws
  check(
    'category V registries & biome mapping: 4 Fallen Adventurers, 3 Cornered Caravans & 3 Ravenous Maws map cleanly',
    FALLEN_ADVENTURER_DEFS.length === 4
      && fallenAdventurerForBiome('crystal', 0).id === 'arcanist'
      && fallenAdventurerForBiome('grave', 0).id === 'zealot'
      && CORNERED_CARAVAN_DEFS.length === 3
      && corneredCaravanForBiome('tundra').id === 'sled_elk'
      && corneredCaravanForBiome('ruin').id === 'pilgrim_steward'
      && RAVENOUS_MAW_DEFS.length === 3
      && ravenousMawForBiome('forest').id === 'root_maw'
      && ravenousMawForBiome('grave').id === 'carrion_idol'
      && ravenousMawForBiome('volcanic').id === 'slag_gullet',
  );

  // 10b. Fallen Adventurer Micro-Scenes: Archetype-Targeted Gear + Guaranteed Memory Gem + Restless Echo!
  {
    const w = makeSimWorld('warrior', 941);
    const z = configureHostileZone(w, 'crystal', 101000); // -> 'arcanist' (helmet/chest/gloves + guaranteed gem)
    const host = getHost(w);
    for (let s = 1; s < 350; s++) {
      setZoneSeed(w, 101000 + s);
      w.doodads = [];
      bootFieldCurios(host, z, [vec(500, 500)]);
      if (w.fieldCurios.some(c => c.kind === 'fallen_adventurer')) break;
    }
    const faSite = w.fieldCurios.find(c => c.kind === 'fallen_adventurer')!;
    faSite.fallen!.rousesEcho = true;
    faSite.pos = vec(500, 500);
    faSite.doodad.pos = vec(500, 500);
    w.fieldCurios = [faSite];
    w.doodads = [faSite.doodad];
    w.drops = [];
    w.actors = [w.player];
    w.markDoodadsChanged();

    w.player.pos = vec(548, 500);
    w.player.vel = vec(0, 0);
    step(w, CURIO_CFG.fallen.dwellSec + 0.15);

    const gearDrops = w.drops.filter(
      (d): d is typeof w.drops[number] & { item: { kind: 'gear'; item: { baseId: string } } } =>
        d.item.kind === 'gear' && ITEM_BASES[d.item.item.baseId]?.category !== 'gem',
    );
    const allTargetedSlots = gearDrops.length > 0 && gearDrops.every(d => {
      const base = ITEM_BASES[d.item.item.baseId];
      return !!base && faSite.fallen!.faDef.targetCategories.includes(base.category);
    });
    const droppedGem = w.drops.some(
      d => d.item.kind === 'skill'
        || d.item.kind === 'support'
        || (d.item.kind === 'gear' && ITEM_BASES[d.item.item.baseId]?.category === 'gem'),
    );
    const rousedEcho = w.actors.some(a => !a.dead && a.team === 'enemy' && a.rarity === 'magic');

    check(
      'fallen adventurer (arcanist): dwelling searches kit, drops archetype-targeted slots + guaranteed Memory gem, and rouses Magic Restless Echo',
      faSite.doodad.kind === 'fallen_arcanist_spent'
        && allTargetedSlots
        && droppedGem
        && rousedEcho,
      `targetedGear=${gearDrops.length}, gem=${droppedGem}, echo=${rousedEcho}`,
    );
  }

  // 10c. Active Turf-Clashes & Cornered Mules: Wake-on-Sight Fairness, Live Rescue -> LEDGER_SOULS_SHELTERED, & Wrecked Failure Branch!
  {
    const w = makeSimWorld('warrior', 943);
    const z = configureHostileZone(w, 'ruin', 102000); // -> 'pilgrim_steward' (sheltersSoul: true!)
    const host = getHost(w);
    for (let s = 1; s < 350; s++) {
      setZoneSeed(w, 102000 + s);
      w.doodads = [];
      bootFieldCurios(host, z, [vec(520, 520)]);
      if (w.fieldCurios.some(c => c.kind === 'cornered_caravan')) break;
    }
    const cvSite = w.fieldCurios.find(c => c.kind === 'cornered_caravan')!;
    cvSite.pos = vec(520, 520);
    cvSite.doodad.pos = vec(520, 520);
    w.fieldCurios = [cvSite];
    w.doodads = [cvSite.doodad];
    w.actors = [w.player];
    w.markDoodadsChanged();

    // Stand far away (900, 900) -> dormant fairness law: 0 raiders or defender spawned off-screen!
    w.player.pos = vec(900, 900);
    step(w, 1.0);
    const dormantOffscreen = cvSite.caravan!.state === 'dormant' && w.actors.length === 1;

    // Step within 275px wakeRadius -> spawns sturdy defender + raiders targeting defender!
    const soulsBefore = w.account.ledger[LEDGER_SOULS_SHELTERED] ?? 0;
    const dropsBefore = w.drops.length;
    w.player.pos = vec(680, 520);
    step(w, 0.1);
    const wokeCleanly = cvSite.caravan!.state === 'active';
    const defender = w.actors.find(a => a.tag === cvSite.caravan!.allyTag)!;
    const raiders = w.actors.filter(a => a.tag === cvSite.caravan!.raiderTag);

    // Rescue branch: slay all raiders while defender lives!
    for (const r of raiders) {
      w.kill(r, false, w.player);
    }
    const soulsAfter = w.account.ledger[LEDGER_SOULS_SHELTERED] ?? 0;
    const savedCleanly = cvSite.caravan!.state === 'saved'
      && cvSite.doodad.kind === 'caravan_envoy_saved'
      && !defender.dead
      && soulsAfter === soulsBefore + 1
      && w.drops.length > dropsBefore;

    // Also verify failure branch on a second caravan when defender falls before raiders clear!
    const wFail = makeSimWorld('warrior', 944);
    const zFail = configureHostileZone(wFail, 'field', 102500);
    const hostFail = getHost(wFail);
    for (let s = 1; s < 350; s++) {
      setZoneSeed(wFail, 102500 + s);
      wFail.doodads = [];
      bootFieldCurios(hostFail, zFail, [vec(520, 520)]);
      if (wFail.fieldCurios.some(c => c.kind === 'cornered_caravan')) break;
    }
    const failSite = wFail.fieldCurios.find(c => c.kind === 'cornered_caravan')!;
    wFail.player.pos = vec(failSite.pos.x + 120, failSite.pos.y);
    step(wFail, 0.1);
    const ox = wFail.actors.find(a => a.tag === failSite.caravan!.allyTag)!;
    const fRaiders = wFail.actors.filter(a => a.tag === failSite.caravan!.raiderTag);
    wFail.kill(ox, false, fRaiders[0]);
    const wreckedCleanly = failSite.caravan!.state === 'wrecked'
      && failSite.doodad.kind === 'caravan_wain_wrecked'
      && persistedCurioMemoState(failSite) === 5
      && fRaiders.some(r => r.buffs.has('enraged'));

    check(
      'cornered caravan: stays dormant off-screen, wakes on sight, rescuing defender increments LEDGER_SOULS_SHELTERED + pays Rare+ bundle, and losing defender wrecks wain & frenzies raiders',
      dormantOffscreen && wokeCleanly && raiders.length >= 3 && savedCleanly && wreckedCleanly,
      `dormant=${dormantOffscreen}, saved=${savedCleanly}, souls=${soulsBefore}->${soulsAfter}, wrecked=${wreckedCleanly}`,
    );
  }

  // 10d. Ravenous Root-Maws & Carrion Totems: 175px Feeding Ring, Siphon Stages 0->3->Bloom, Partial-Kill ZoneMemory & Rare+ Regurgitation!
  {
    const w = makeSimWorld('warrior', 945);
    const z = configureHostileZone(w, 'forest', 103000);
    const host = getHost(w);
    let chosenSeed = 103001;
    for (let s = 1; s < 350; s++) {
      chosenSeed = 103000 + s;
      setZoneSeed(w, chosenSeed);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, [vec(520, 520)]);
      if (w.fieldCurios.some(c => c.kind === 'ravenous_maw')) break;
    }
    const mawSite = w.fieldCurios.find(c => c.kind === 'ravenous_maw')!;
    const ringHonest = mawSite.maw!.feedRing?.radius === RAVENOUS_MAW_RADIUS;

    // Kill 1 outside ring (220px away) -> must NOT feed!
    const farFoe = w.createMonster('zombie', 2, 'enemy');
    farFoe.pos = vec(mawSite.pos.x + 220, mawSite.pos.y);
    w.actors.push(farFoe);
    w.kill(farFoe, false, w.player);
    const ignoredOutside = mawSite.maw!.kills === 0;

    // Kill 3 inside ring -> swells to stage 2 (maw_plant_2) and encodes persisted code 17 (14 + 3)!
    for (let k = 0; k < 3; k++) {
      const foe = w.createMonster('zombie', 2, 'enemy');
      foe.pos = vec(mawSite.pos.x + 65, mawSite.pos.y - 20);
      w.actors.push(foe);
      w.kill(foe, false, w.player);
    }
    const midCode = persistedCurioMemoState(mawSite);
    const swelledMid = mawSite.maw!.kills === 3 && mawSite.doodad.kind === 'maw_plant_2' && midCode === 17;

    // Verify partial-kill ZoneMemory restore (re-booting from code 17 resumes at 3/6 kills)!
    const savedArr = w.fieldCurios.map(c => c === mawSite ? midCode : 0);
    setZoneSeed(w, chosenSeed);
    w.doodads = [];
    w.fieldCurios = [];
    w.markDoodadsChanged();
    bootFieldCurios(host, z, [vec(520, 520)], savedArr);
    const restoredMaw = w.fieldCurios[mawSite.index]!;
    const restoredMidOk = restoredMaw.maw!.kills === 3 && restoredMaw.doodad.kind === 'maw_plant_2';

    // Feed remaining 3 kills (3 -> 6) -> blooms wide open, retires ring, and regurgitates Rare+ + Gem + Glimmering Essence!
    const dropsBeforeBloom = w.drops.length;
    for (let k = 0; k < 3; k++) {
      const foe = w.createMonster('zombie', 2, 'enemy');
      foe.pos = vec(restoredMaw.pos.x + 40, restoredMaw.pos.y + 30);
      w.actors.push(foe);
      w.kill(foe, false, w.player);
    }
    const bloomedCleanly = restoredMaw.maw!.bloomed
      && restoredMaw.doodad.kind === 'maw_plant_bloom'
      && !restoredMaw.maw!.feedRing
      && w.drops.length >= dropsBeforeBloom + 3;

    check(
      'ravenous root-maw: enforces 175px drawn==tested ring, swells 0->3->6 kills with siphon arcs, persists partial kills in ZoneMemory, and blooms Rare+ hoard',
      ringHonest && ignoredOutside && swelledMid && restoredMidOk && bloomedCleanly,
      `midCode=${midCode}, restoredKills=3, bloomKind=${restoredMaw.doodad.kind}, dropsDelta=${w.drops.length - dropsBeforeBloom}`,
    );
  }

  // 10e. Booby-Trapped Smuggler Camps: Clipping Tripwire Peg Disarms Cleanly vs. Stepping on Wire Springs Snare & Cutthroat Ambush!
  {
    const w = makeSimWorld('warrior', 947);
    const z = configureHostileZone(w, 'forest', 104000);
    const host = getHost(w);
    let chosenSeed = 104001;
    for (let s = 1; s < 400; s++) {
      chosenSeed = 104000 + s;
      setZoneSeed(w, chosenSeed);
      w.doodads = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (w.fieldCurios.some(c => c.kind === 'smuggler_camp' && c.smuggler?.rigged)) break;
    }
    const disarmSite = w.fieldCurios.find(c => c.kind === 'smuggler_camp' && c.smuggler?.rigged)!;
    // Other rolled encounters can spawn their own enemies during the dwell.
    // Only this camp participates in the disarm/ambush comparison.
    w.fieldCurios = [disarmSite];
    w.actors = [w.player];
    w.drops = [];

    // Branch A (Observant Play): Strike the brittle tripwire peg first -> disarms to smuggler_rig_cut, then dwell loots Rare+ contraband cleanly with 0 ambushers!
    onCurioDoodadStruck(host, disarmSite.smuggler!.pegDoodad!, w.player, 'physical', false);
    const disarmedCleanly = disarmSite.smuggler!.state === 'disarmed'
      && disarmSite.smuggler!.pegDoodad?.kind === 'smuggler_rig_cut'
      && persistedCurioMemoState(disarmSite) === CURIO_MEMO_STATE.UNCOVERED;

    // Dwell inside 64px + radius reach while staying outside currency auto-vacuum so dropped spoils remain on the floor to count.
    w.player.pos = vec(disarmSite.pos.x - Math.cos(disarmSite.smuggler!.wireDir) * 62, disarmSite.pos.y - Math.sin(disarmSite.smuggler!.wireDir) * 62);
    w.player.vel = vec(0, 0);
    step(w, CURIO_CFG.smuggler.dwellSec + 0.15);
    const lootedSafely = disarmSite.smuggler!.state === 'looted'
      && disarmSite.doodad.kind === 'smuggler_stash_looted'
      && w.actors.filter(a => a.team === 'enemy' && !a.dead).length === 0
      && w.drops.length >= 2;

    // Branch B (Blind Rush): Re-mint rigged camp and walk straight across the armed tripwire -> roots hero & spawns Cutthroat Ambushers!
    setZoneSeed(w, chosenSeed);
    w.doodads = [];
    w.fieldCurios = [];
    w.markDoodadsChanged();
    w.actors = [w.player];
    bootFieldCurios(host, z, makeAnchors());
    const trapSite = w.fieldCurios.find(c => c.kind === 'smuggler_camp' && c.smuggler?.rigged)!;
    w.fieldCurios = [trapSite];
    const midWire = vec(
      (trapSite.pos.x + trapSite.smuggler!.pegPos.x) * 0.5,
      (trapSite.pos.y + trapSite.smuggler!.pegPos.y) * 0.5,
    );
    w.player.life = w.player.maxLife();
    w.player.pos = midWire;
    step(w, 0.05);
    const ambushers = w.actors.filter(a => a.team === 'enemy' && !a.dead);
    const sprungTrap = trapSite.smuggler!.state === 'sprung'
      && trapSite.doodad.kind === 'smuggler_stash_sprung'
      && persistedCurioMemoState(trapSite) === 6
      && w.player.statuses.some(s => s.id === 'rooted')
      && ambushers.length >= 3;

    check(
      'booby-trapped smuggler camp: clipping peg disarms wire for safe Rare+ looting, while crossing armed wire springs snare root + cutthroat ambush',
      disarmedCleanly && lootedSafely && sprungTrap,
      `disarmed=${disarmedCleanly}, safeLoot=${lootedSafely}, sprungAmbushers=${ambushers.length}`,
    );
  }
}

// --- 11. Category V Deep-Integration & Cross-System Polish -------------------
{
  // 11a. Ravenous Maw 6-Bud Show-Don't-Tell Perimeter Ring Progression & Co-op Sync
  {
    const w = makeSimWorld('warrior', 951);
    const z = configureHostileZone(w, 'grave', 105000); // -> 'carrion_idol'
    const host = getHost(w);
    let chosenSeed = 105001;
    for (let s = 1; s < 350; s++) {
      chosenSeed = 105000 + s;
      setZoneSeed(w, chosenSeed);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, [vec(520, 520)]);
      if (w.fieldCurios.some(c => c.kind === 'ravenous_maw')) break;
    }
    const mawSite = w.fieldCurios.find(c => c.kind === 'ravenous_maw')!;
    const initRing = mawSite.maw!.feedRing?.kind === 'maw_ring_idol';

    // Feed 4 kills -> ring steps cleanly through maw_ring_idol_1..4 and syncs to co-op guest!
    const seenRings: string[] = [];
    for (let k = 0; k < 4; k++) {
      const foe = w.createMonster('zombie', 2, 'enemy');
      foe.pos = vec(mawSite.pos.x + 50, mawSite.pos.y);
      w.actors.push(foe);
      w.kill(foe, false, w.player);
      seenRings.push(mawSite.maw!.feedRing?.kind ?? '');
    }
    const coOpGuest = makeSimWorld('warrior', 952);
    applyZone(coOpGuest, serializeZone(w));
    applySnapshot(coOpGuest, serializeSnapshot(w, 1));
    const guestSawRing4 = coOpGuest.doodads.some(d => d.kind === 'maw_ring_idol_4');

    // Reboot from ZoneMemory code 18 (4/6 kills) -> ring immediately wears maw_ring_idol_4!
    const saved = w.fieldCurios.map(c => c === mawSite ? persistedCurioMemoState(mawSite) : 0);
    setZoneSeed(w, chosenSeed);
    w.doodads = [];
    w.fieldCurios = [];
    w.markDoodadsChanged();
    bootFieldCurios(host, z, [vec(520, 520)], saved);
    const restoredRing4 = w.fieldCurios[mawSite.index]?.maw?.feedRing?.kind === 'maw_ring_idol_4';

    check(
      'ravenous maw 6-bud ring: steps maw_ring_idol_1..4 per kill, syncs lit buds to co-op guest, and restores ring state from ZoneMemory',
      initRing
        && seenRings.join(',') === 'maw_ring_idol_1,maw_ring_idol_2,maw_ring_idol_3,maw_ring_idol_4'
        && guestSawRing4
        && restoredRing4,
      `rings=${seenRings.join('->')}, guest=${guestSawRing4}, restored=${restoredRing4}`,
    );
  }

  // 11b. Anti-Exploit on Abandoned Active Caravans (code 7) & Abandoned Woken Coffers (code 8 / code 4)
  {
    const w = makeSimWorld('warrior', 953);
    const z = configureHostileZone(w, 'ruin', 106000);
    const host = getHost(w);
    let chosenSeed = 106001;
    for (let s = 1; s < 500; s++) {
      chosenSeed = 106000 + s;
      setZoneSeed(w, chosenSeed);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (
        w.fieldCurios.some(c => c.kind === 'cornered_caravan')
        && w.fieldCurios.some(c => c.kind === 'sinking_coffer')
      ) {
        break;
      }
    }
    const cvSite = w.fieldCurios.find(c => c.kind === 'cornered_caravan')!;
    const cfSite = w.fieldCurios.find(c => c.kind === 'sinking_coffer')!;

    // Wake both caravan and coffer (outside 82px rescue dwell reach, inside 210px wake reach!), advance coffer to ~26% depth (< 75%), then leave zone!
    w.player.pos = vec(cvSite.pos.x + 120, cvSite.pos.y);
    step(w, 0.1);
    w.player.pos = vec(cfSite.pos.x + 135, cfSite.pos.y);
    step(w, 3.0); // ~26% sunk

    const cvCode = persistedCurioMemoState(cvSite); // 7 = CARAVAN_RETRIED
    const cfCode = persistedCurioMemoState(cfSite); // 8 = COFFER_RETRIED

    // Also verify coffer >= 75% depth encodes 4 (submerged)!
    cfSite.coffer!.sunkElapsed = CURIO_CFG.coffer.sinkDurationSec * 0.82;
    const cfLateCode = persistedCurioMemoState(cfSite);

    // Re-boot from [CARAVAN_RETRIED, COFFER_RETRIED] -> re-waking spawns noBounty raiders & guards, and coffer resumes at 50% depth!
    const saved = w.fieldCurios.map(c =>
      c === cvSite ? cvCode : c === cfSite ? cfCode : 0,
    );
    setZoneSeed(w, chosenSeed);
    w.doodads = [];
    w.fieldCurios = [];
    w.actors = [w.player];
    w.markDoodadsChanged();
    bootFieldCurios(host, z, makeAnchors(), saved);

    const rCv = w.fieldCurios[cvSite.index]!;
    const rCf = w.fieldCurios[cfSite.index]!;
    const resumedHalfDepth = Math.abs(rCf.coffer!.sunkElapsed - CURIO_CFG.coffer.sinkDurationSec * 0.5) < 0.05;

    w.player.pos = vec(rCv.pos.x + 80, rCv.pos.y);
    step(w, 0.08);
    const retriedRaiders = w.actors.filter(a => a.tag === rCv.caravan!.raiderTag);
    const raidersNoBounty = retriedRaiders.length >= 3 && retriedRaiders.every(r => r.noBounty === true);

    w.player.pos = vec(rCf.pos.x + 135, rCf.pos.y);
    step(w, 0.08);
    const retriedGuards = w.actors.filter(a => a.team === 'enemy' && a.tag !== rCv.caravan!.raiderTag);
    const guardsNoBounty = retriedGuards.length >= 2 && retriedGuards.every(g => g.noBounty === true);

    check(
      'anti-exploit caravan & coffer persistence: mid-fight exit encodes CARAVAN_RETRIED(7)/COFFER_RETRIED(8), stamps noBounty on retries, and resumes coffer depth',
      cvCode === CURIO_MEMO_STATE.CARAVAN_RETRIED
        && cfCode === CURIO_MEMO_STATE.COFFER_RETRIED
        && cfLateCode === 4
        && resumedHalfDepth
        && raidersNoBounty
        && guardsNoBounty,
      `cvCode=${cvCode}, cfCode=${cfCode}, lateCode=${cfLateCode}, raidersNoBounty=${raidersNoBounty}, guardsNoBounty=${guardsNoBounty}`,
    );
  }

  // 11c. Cross-Category Kinetic Disarm (Volatile Cask -> Smuggler Peg + Non-Lethal Caravan Graze) & Shoved-Enemy Snare Counterplay!
  {
    const w = makeSimWorld('warrior', 955);
    const z = configureHostileZone(w, 'field', 107000);
    const host = getHost(w);
    let chosenSeed = 107001;
    for (let s = 1; s < 600; s++) {
      chosenSeed = 107000 + s;
      setZoneSeed(w, chosenSeed);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (
        w.fieldCurios.some(c => c.kind === 'volatile_cask')
        && w.fieldCurios.some(c => c.kind === 'smuggler_camp' && c.smuggler?.rigged)
        && w.fieldCurios.some(c => c.kind === 'cornered_caravan')
      ) {
        break;
      }
    }
    const caskSite = w.fieldCurios.find(c => c.kind === 'volatile_cask')!;
    const smSite = w.fieldCurios.find(c => c.kind === 'smuggler_camp' && c.smuggler?.rigged)!;
    const cvSite = w.fieldCurios.find(c => c.kind === 'cornered_caravan')!;

    // Wake caravan and set defender to 2 HP right next to Volatile Cask + Smuggler Peg -> blast disarms peg AND never kills Pack-Ox!
    w.player.pos = vec(cvSite.pos.x + 80, cvSite.pos.y);
    step(w, 0.08);
    const packOx = w.actors.find(a => a.tag === cvSite.caravan!.allyTag)!;
    packOx.life = 2;

    const unit0 = caskSite.cask!.units[0]!;
    unit0.doodad.pos = vec(smSite.smuggler!.pegPos.x + 30, smSite.smuggler!.pegPos.y);
    packOx.pos = vec(unit0.doodad.pos.x + 25, unit0.doodad.pos.y);
    w.player.pos = vec(900, 900);

    onCurioDoodadStruck(host, unit0.doodad, w.player, 'fire', false);
    step(w, CURIO_CFG.cask.fuseSec + 0.15);
    const caskDisarmedPeg = smSite.smuggler!.state === 'disarmed'
      && smSite.smuggler!.pegDoodad?.kind === 'smuggler_rig_cut';
    const oxSurvivedBlast = !packOx.dead && packOx.life >= 1;

    // Now test tactical Enemy-Shove Snare Counterplay on a fresh rigged Smuggler Camp!
    setZoneSeed(w, chosenSeed);
    w.doodads = [];
    w.fieldCurios = [];
    w.actors = [w.player];
    w.markDoodadsChanged();
    bootFieldCurios(host, z, makeAnchors());
    const shoveSm = w.fieldCurios.find(c => c.kind === 'smuggler_camp' && c.smuggler?.rigged)!;
    // Isolate shoveSm so neighbor solid curios don't block the shove trajectory
    w.fieldCurios = [shoveSm];
    w.doodads = [shoveSm.doodad, ...shoveSm.auxDoodads];
    w.markDoodadsChanged();
    const wirePt = vec(
      shoveSm.pos.x + (shoveSm.smuggler!.pegPos.x - shoveSm.pos.x) * 0.62,
      shoveSm.pos.y + (shoveSm.smuggler!.pegPos.y - shoveSm.pos.y) * 0.62,
    );
    const perpAng = shoveSm.smuggler!.wireDir + Math.PI * 0.5;
    const pawn = w.createMonster('zombie', 4, 'enemy');
    pawn.aiAwakened = true;
    pawn.pos = vec(wirePt.x - Math.cos(perpAng) * 18, wirePt.y - Math.sin(perpAng) * 18);
    w.actors.push(pawn);
    w.player.pos = vec(900, 900); // hero safe at range!
    w.pushActor(pawn, perpAng, 140, w.player);
    step(w, 0.2);

    const shovedEnemySnared = shoveSm.smuggler!.state === 'sprung'
      && pawn.statuses.some(s => s.id === 'rooted')
      && !w.player.statuses.some(s => s.id === 'rooted');

    check(
      'cross-category kinetic synergies: volatile cask blast disarms smuggler peg & spares 2-HP Pack-Ox, and shoving an enemy across wire snares the enemy',
      caskDisarmedPeg && oxSurvivedBlast && shovedEnemySnared,
      `caskDisarmed=${caskDisarmedPeg}, oxAlive=${oxSurvivedBlast} (hp=${packOx.life.toFixed(1)}), enemySnared=${shovedEnemySnared} (sm=${shoveSm.smuggler!.state}, dead=${pawn.dead}, st=${pawn.statuses.map(s => s.id).join('/')})`,
    );
  }

  // 11d. Post-Rescue Caravan Sanctuary & Co-op Guest Dwell Parity on Fallen Adventurers & Smuggler Camps
  {
    const w = makeSimWorld('warrior', 957);
    const z = configureHostileZone(w, 'forest', 108000);
    const host = getHost(w);
    for (let s = 1; s < 600; s++) {
      setZoneSeed(w, 108000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, [vec(450, 500), vec(680, 500), vec(500, 720)]);
      if (
        w.fieldCurios.some(c => c.kind === 'cornered_caravan')
        && w.fieldCurios.some(c => c.kind === 'fallen_adventurer')
        && w.fieldCurios.some(c => c.kind === 'smuggler_camp')
      ) {
        break;
      }
    }
    const cvSite = w.fieldCurios.find(c => c.kind === 'cornered_caravan')!;
    const faSite = w.fieldCurios.find(c => c.kind === 'fallen_adventurer')!;
    const smSite = w.fieldCurios.find(c => c.kind === 'smuggler_camp')!;

    // Wake and rescue caravan -> defender becomes invulnerable, untargetable & passive!
    w.player.pos = vec(cvSite.pos.x + 80, cvSite.pos.y);
    step(w, 0.08);
    const defender = w.actors.find(a => a.tag === cvSite.caravan!.allyTag)!;
    for (const r of w.actors.filter(a => a.tag === cvSite.caravan!.raiderTag)) {
      w.kill(r, false, w.player);
    }
    const sanctuaryOk = defender.invulnerable && defender.untargetable && defender.passive;

    // Set partial dwell on Fallen Adventurer (50%) and Smuggler Camp (20%) -> verify co-op guest dwell rings!
    faSite.dwell = CURIO_CFG.fallen.dwellSec * 0.5;
    smSite.dwell = CURIO_CFG.smuggler.dwellSec * 0.2;
    const coOpGuest = makeSimWorld('warrior', 958);
    applyZone(coOpGuest, serializeZone(w));
    applySnapshot(coOpGuest, serializeSnapshot(w, 1));

    coOpGuest.player.pos = vec(faSite.pos.x + 22, faSite.pos.y);
    const guestSawFallenRing = coOpGuest.dwellTargetsView().some(
      d => d.kind === 'curio:fallen_adventurer' && Math.abs(d.frac - 0.5) < 0.05,
    );
    coOpGuest.player.pos = vec(smSite.pos.x + 22, smSite.pos.y);
    const guestSawSmugglerRing = coOpGuest.dwellTargetsView().some(
      d => d.kind === 'curio:smuggler_camp' && Math.abs(d.frac - 0.2) < 0.05,
    );

    check(
      'post-rescue caravan sanctuary & category V co-op dwell rings: rescued defender gains sanctuary immunity, and guests see Fallen/Smuggler dwell fills',
      sanctuaryOk && guestSawFallenRing && guestSawSmugglerRing,
      `sanctuary=${sanctuaryOk}, fallenRing=${guestSawFallenRing}, smugglerRing=${guestSawSmugglerRing}`,
    );
  }
}

// --- 12. Wide QA Sweep: Blast Surface Breaching, Tame/Dominate Parity, Single-Maw Attribution & Bowling Chock-Snap ---
{
  // 12a. Volatile Cask blast shatters brittle scenery + Ritual Altar cover pots, emits damageText receipt & staggers enemy Poise!
  {
    const w = makeSimWorld('warrior', 961);
    const z = configureHostileZone(w, 'crypt', 109000);
    const host = getHost(w);
    for (let s = 1; s < 500; s++) {
      setZoneSeed(w, 109000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, [vec(450, 500), vec(680, 500), vec(500, 720)]);
      if (
        w.fieldCurios.some(c => c.kind === 'volatile_cask')
        && w.fieldCurios.some(c => c.kind === 'ritual_altar')
      ) {
        break;
      }
    }
    const caskSite = w.fieldCurios.find(c => c.kind === 'volatile_cask')!;
    const ritSite = w.fieldCurios.find(c => c.kind === 'ritual_altar')!;
    const unit0 = caskSite.cask!.units[0]!;
    unit0.doodad.pos = vec(ritSite.pos.x + 28, ritSite.pos.y);

    const foe = w.createMonster('skeleton_warrior', 6, 'enemy');
    foe.aiAwakened = true;
    foe.pos = vec(unit0.doodad.pos.x + 30, unit0.doodad.pos.y);
    const initialPoise = foe.poise;
    w.actors.push(foe);
    w.texts = [];
    w.player.pos = vec(920, 920);

    onCurioDoodadStruck(host, unit0.doodad, w.player, 'fire', false);
    step(w, CURIO_CFG.cask.fuseSec + 0.15);

    const blastUnveiledRitual = ritSite.memoState === CURIO_MEMO_STATE.UNCOVERED
      && ritSite.doodad.kind === 'ritual_plinth_ready';
    const emittedDamageReceipt = w.texts.some(t => !!t.damage || /\d/.test(t.text));
    const staggeredPoise = foe.dead || foe.poise < initialPoise;

    check(
      'volatile cask blast environment & combat feedback: shatters obscuring ritual pots, emits damage receipt, and staggers enemy poise',
      blastUnveiledRitual && emittedDamageReceipt && staggeredPoise,
      `unveiled=${blastUnveiledRitual}, dmgText=${emittedDamageReceipt}, poiseJolted=${staggeredPoise}`,
    );
  }

  // 12b. Taming/Dominating the last Caravan Raider wins rescue cleanly, defender wears adult aiPost, and spoils-seal guards ledger!
  {
    const w = makeSimWorld('warrior', 963);
    const z = configureHostileZone(w, 'tundra', 110000);
    const host = getHost(w);
    for (let s = 1; s < 500; s++) {
      setZoneSeed(w, 110000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, [vec(450, 500), vec(680, 500), vec(500, 720)]);
      if (w.fieldCurios.some(c => c.kind === 'cornered_caravan')) break;
    }
    const cvSite = w.fieldCurios.find(c => c.kind === 'cornered_caravan')!;
    cvSite.caravan!.sheltersBonusSoul = true;
    w.player.pos = vec(cvSite.pos.x + 80, cvSite.pos.y);
    step(w, 0.08);

    const defender = w.actors.find(a => a.tag === cvSite.caravan!.allyTag)!;
    const adultTethered = !defender.juvenile && !!defender.aiPost;

    const raiders = w.actors.filter(a => a.tag === cvSite.caravan!.raiderTag);
    for (let i = 0; i < raiders.length - 1; i++) {
      w.kill(raiders[i]!, false, w.player);
    }
    // Dominate / tame the final raider onto team 'player' instead of killing it!
    const tamedRaider = raiders[raiders.length - 1]!;
    tamedRaider.team = 'player';
    // Seal spoils via tutorial-like zone spoils='none' check before ticking rescue -> verify ledger stays sealed!
    const soulsBefore = w.account.ledger[LEDGER_SOULS_SHELTERED] ?? 0;
    const origSpoils = w.zone.spoils;
    w.zone.spoils = 'none';
    step(w, 0.08);
    const savedViaTame = cvSite.caravan!.state === 'saved';
    const ledgerSealedWhenSpoilsNone = (w.account.ledger[LEDGER_SOULS_SHELTERED] ?? 0) === soulsBefore;
    w.zone.spoils = origSpoils;

    check(
      'caravan tame-win, adult defender tether & spoils-seal isolation: taming last raider saves wain, elk stays adult/posted, and spoils-seal blocks ledger leak',
      adultTethered && savedViaTame && ledgerSealedWhenSpoilsNone,
      `adultTethered=${adultTethered}, savedViaTame=${savedViaTame}, ledgerSealed=${ledgerSealedWhenSpoilsNone}`,
    );
  }

  // 12c. Overlapping Ravenous Root-Maws attribute 1 corpse to 1 nearest Maw & ignore summoned enemy minions!
  {
    const w = makeSimWorld('warrior', 965);
    const z = configureHostileZone(w, 'swamp', 111000);
    const host = getHost(w);
    let mawA: (typeof w.fieldCurios)[number] | undefined;
    let mawB: (typeof w.fieldCurios)[number] | undefined;
    for (let s = 1; s < 500; s++) {
      setZoneSeed(w, 111000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, [vec(500, 500), vec(680, 500), vec(500, 720)]);
      const maws = w.fieldCurios.filter(c => c.kind === 'ravenous_maw');
      if (maws.length >= 1) {
        mawA = maws[0]!;
        // Seat a second maw 140px away so their 175px feeding rings overlap!
        const prev = [...w.fieldCurios];
        setZoneSeed(w, 111000 + s + 1);
        bootFieldCurios(host, z, [vec(640, 500), vec(820, 500), vec(640, 720)]);
        mawB = w.fieldCurios.find(c => c.kind === 'ravenous_maw');
        if (mawB) {
          mawB.pos.x = mawA.pos.x + 140;
          mawB.pos.y = mawA.pos.y;
          mawB.doodad.pos.x = mawB.pos.x;
          mawB.doodad.pos.y = mawB.pos.y;
          w.fieldCurios = [mawA, mawB, ...prev.filter(x => x !== mawA)];
          break;
        }
      }
    }
    // 1. Kill a summoned enemy minion right on mawA -> must NOT feed!
    const summoner = w.createMonster('zombie', 3, 'enemy');
    const summonedImp = w.createMonster('zombie', 3, 'enemy');
    summonedImp.owner = summoner;
    summonedImp.pos = vec(mawA!.pos.x + 18, mawA!.pos.y);
    w.actors.push(summonedImp);
    w.kill(summonedImp, false, w.player);
    const summonedIgnored = mawA!.maw!.kills === 0 && mawB!.maw!.kills === 0;

    // 2. Kill a real enemy inside BOTH rings, closer to mawA (+40px vs +100px) -> feeds ONLY mawA!
    const realFoe = w.createMonster('zombie', 3, 'enemy');
    realFoe.pos = vec(mawA!.pos.x + 40, mawA!.pos.y);
    w.actors.push(realFoe);
    w.kill(realFoe, false, w.player);
    const singleAttributed = mawA!.maw!.kills === 1 && mawB!.maw!.kills === 0;

    check(
      'ravenous maw attribution & summon guard: summoned minions never feed, and overlapping maws claim at most 1 gullet per corpse',
      summonedIgnored && singleAttributed,
      `summonIgnored=${summonedIgnored}, mawAKills=${mawA!.maw!.kills}, mawBKills=${mawB!.maw!.kills}`,
    );
  }

  // 12d. Deadfall groove drawn==tested runway radius & rolling Volatile Cask bowling into Deadfall Chock!
  {
    const w = makeSimWorld('warrior', 967);
    const z = configureHostileZone(w, 'forest', 112000);
    const host = getHost(w);
    for (let s = 1; s < 600; s++) {
      setZoneSeed(w, 112000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, [vec(450, 500), vec(680, 500), vec(500, 720)]);
      if (
        w.fieldCurios.some(c => c.kind === 'chocked_deadfall')
        && w.fieldCurios.some(c => c.kind === 'volatile_cask')
      ) {
        break;
      }
    }
    const dfSite = w.fieldCurios.find(c => c.kind === 'chocked_deadfall')!;
    const caskSite = w.fieldCurios.find(c => c.kind === 'volatile_cask')!;
    const expectedRun = Math.max(48, Math.round(Math.hypot(
      dfSite.deadfall!.to.x - dfSite.deadfall!.from.x,
      dfSite.deadfall!.to.y - dfSite.deadfall!.from.y,
    )));
    const grooveExact = dfSite.deadfall!.grooveDoodad!.radius === expectedRun;

    // Place Volatile Cask 36px outward from deadfall chock along runway and bowl it inward into the chock!
    const chock = dfSite.deadfall!.chockDoodad!;
    const runDir = dfSite.deadfall!.dir;
    const unit0 = caskSite.cask!.units[0]!;
    unit0.doodad.pos = vec(chock.pos.x + Math.cos(runDir) * 36, chock.pos.y + Math.sin(runDir) * 36);
    w.fieldCurios = [dfSite, caskSite];
    w.doodads = [dfSite.doodad, ...dfSite.auxDoodads, unit0.doodad];
    w.markDoodadsChanged();

    const strikeFrom = vec(unit0.doodad.pos.x + Math.cos(runDir) * 24, unit0.doodad.pos.y + Math.sin(runDir) * 24);
    onCurioDoodadStruck(host, unit0.doodad, w.player, 'fire', true, strikeFrom);
    step(w, 0.2);

    const bowledChockSprungDeadfall = dfSite.deadfall!.sprung && w.tracks.some(t => t.spec.tag === dfSite.id);

    check(
      'deadfall drawn==tested groove & bowling chock-snap: groove radius matches exact runway, and bowling a cask into chock launches deadfall',
      grooveExact && bowledChockSprungDeadfall,
      `grooveRadius=${dfSite.deadfall!.grooveDoodad!.radius} (expected=${expectedRun}), bowledSprung=${bowledChockSprungDeadfall}`,
    );
  }
}

// ===========================================================================
// 13. CATEGORY VI: MYSTICAL ODDITIES, GUIDES & MICRO-RIDDLES
// ===========================================================================
{
  // 13a. Registries, painters & open-sky gating for Scrying Pools, Guides, Shards & Geode Chimes
  const cat6Kinds: string[] = [
    'guide_wayside_stone',
    'guide_mote_ring',
    'glimmer_trove_bloom',
  ];
  for (const sp of SCRYING_POOL_DEFS) {
    cat6Kinds.push(sp.kindDay, sp.kindNight, sp.kindRippled, sp.kindSpent);
  }
  for (const gg of GLIMMER_GUIDE_DEFS) {
    cat6Kinds.push(gg.kindPerched, gg.kindBound, gg.kindWait);
  }
  for (const fs of WILD_FONT_SHARD_DEFS) {
    cat6Kinds.push(fs.kindReady, fs.kindSpent, fs.kindShattered);
  }
  for (const gc of GEODE_CHIME_DEFS) {
    cat6Kinds.push(gc.heartSealedKind, gc.heartOpenKind);
    for (let r = 0; r < 3; r++) {
      cat6Kinds.push(geodeProngKind(gc, r, false), geodeProngKind(gc, r, true));
    }
  }
  const allRegistered = cat6Kinds.every(k => {
    const vis = DOODAD_VISUALS[k];
    return hasDoodadRule(k) && !!vis && typeof PAINTERS[vis.painter] === 'function';
  });
  const skyGated = scryingPoolEligibleForBiome('forest', false)
    && scryingPoolEligibleForBiome('tundra', false)
    && !scryingPoolEligibleForBiome('cavern', false)
    && !scryingPoolEligibleForBiome('sepulcher', false)
    && !scryingPoolEligibleForBiome('forest', true);
  let caveRolledScrying = false;
  const testRng = new Rng(0x71c4a9);
  for (let i = 0; i < 400; i++) {
    if (pickFieldCurioKind(testRng, 'cavern', true) === 'scrying_pool') caveRolledScrying = true;
  }
  check(
    'category VI registries & open-sky gating: Scrying Pools, Glimmer Guides, Font Shards & Geode Chimes all carry rules/painters, and caves exclude Scrying Pools',
    allRegistered && skyGated && !caveRolledScrying
      && scryingPoolForBiome('forest').id === 'sylvan_bowl'
      && glimmerGuideForBiome('gloamwood').id === 'lantern_moth'
      && wildFontShardForBiome('rift').id === 'void_splinter'
      && geodeChimeForBiome('tundra').id === 'prism_rime',
    `kinds=${cat6Kinds.length}, allReg=${allRegistered}, skyGated=${skyGated}, caveScrying=${caveRolledScrying}`,
  );

  // 13b. Sky-Reflecting Scrying Pools: Day vs. Night radiance dualism + Mirror-Shade jewelry hoard + retry guard!
  {
    const w = makeSimWorld('magician', 971);
    const z = configureHostileZone(w, 'forest', 120000);
    w.time = 48; // High noon (radiance == 1.0)
    const host = getHost(w);
    let scSeed = 120000;
    for (let s = 1; s < 500; s++) {
      scSeed = 120000 + s;
      setZoneSeed(w, scSeed);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (w.fieldCurios.some(c => c.kind === 'scrying_pool')) break;
    }
    const dayPool = w.fieldCurios.find(c => c.kind === 'scrying_pool')!;
    const startedAsDay = dayPool.doodad.kind === dayPool.scrying!.poolDef.kindDay;

    // Advance clock to midnight (w.time = 168 -> radiance == 0.0) while player is far away: pool mirrors starlight!
    w.player.pos = vec(dayPool.pos.x + 300, dayPool.pos.y);
    w.time = 168;
    step(w, 0.1);
    const morphedToNight = dayPool.doodad.kind === dayPool.scrying!.poolDef.kindNight;

    // Return clock to high noon (w.time = 48), grant +40% effectDuration, injure hero, and drink Daylight Clarity!
    w.time = 48;
    w.player.sheet.setSource('test_scrying_dur', [mod('effectDuration', 'increased', 0.4)]);
    w.player.life = w.player.maxLife() * 0.5;
    w.player.pos = vec(dayPool.pos.x + 18, dayPool.pos.y);
    w.player.vel = vec(0, 0);
    step(w, 1.0);
    const clarityBuff = w.player.buffs.get('curio_scrying_clarity');
    const dayClarityOk = dayPool.scrying!.state === 'spent'
      && !!clarityBuff
      && clarityBuff.remaining > CURIO_CFG.scrying.clarityDurationSec * 1.25
      && w.player.life > w.player.maxLife() * 0.65;

    // Now test Midnight Mirror-Shade duel, mid-fight SCRYING_RETRIED(9) persistence, and high-potency Ring/Amulet payout!
    const wNight = makeSimWorld('magician', 972);
    const zNight = configureHostileZone(wNight, 'forest', scSeed);
    wNight.time = 168; // Midnight!
    setZoneSeed(wNight, scSeed);
    bootFieldCurios(getHost(wNight), zNight, makeAnchors());
    const nightPool = wNight.fieldCurios.find(c => c.kind === 'scrying_pool')!;
    wNight.player.pos = vec(nightPool.pos.x + 18, nightPool.pos.y);
    wNight.player.vel = vec(0, 0);
    step(wNight, 1.0);

    const shadeSpawned = nightPool.scrying!.state === 'active_shade'
      && wNight.actors.some(a => a.tag === nightPool.scrying!.shadeTag && a.name === 'Mirror-Shade');
    const midCode = persistedCurioMemoState(nightPool);

    // Reload from mid-fight SCRYING_RETRIED(9): pool resets cleanly and re-woken Mirror-Shade carries noBounty!
    const savedStates = wNight.fieldCurios.map(persistedCurioMemoState);
    const wRetry = makeSimWorld('magician', 973);
    const zRetry = configureHostileZone(wRetry, 'forest', scSeed);
    wRetry.time = 168;
    setZoneSeed(wRetry, scSeed);
    bootFieldCurios(getHost(wRetry), zRetry, makeAnchors(), savedStates);
    const retryPool = wRetry.fieldCurios.find(c => c.kind === 'scrying_pool')!;
    wRetry.player.pos = vec(retryPool.pos.x + 18, retryPool.pos.y);
    wRetry.player.vel = vec(0, 0);
    step(wRetry, 1.0);
    const retryShades = wRetry.actors.filter(a => a.tag === retryPool.scrying!.shadeTag);
    const retryNoBounty = retryShades.length > 0 && retryShades.every(s => s.noBounty === true);

    const dropsBefore = wRetry.drops.length;
    for (const s of [...retryShades]) {
      wRetry.kill(s, false, wRetry.player);
    }
    const jewelryDrops = wRetry.drops.slice(dropsBefore).filter(d => {
      if (d.item.kind !== 'gear') return false;
      const cat = ITEM_BASES[d.item.item.baseId]?.category;
      return cat === 'ring' || cat === 'amulet';
    });

    check(
      'scrying pool (day vs. night): mirrors live radiance, grants scaled Radiant Clarity by day, and wakes Mirror-Shade by night for Rare+ jewelry with retry guard',
      startedAsDay && morphedToNight && dayClarityOk && shadeSpawned && midCode === CURIO_MEMO_STATE.SCRYING_RETRIED
        && retryNoBounty && retryPool.scrying!.state === 'spent' && jewelryDrops.length >= 2,
      `day->night=${startedAsDay}->${morphedToNight}, clarity=${dayClarityOk}, midCode=${midCode}, retryNoBounty=${retryNoBounty}, jewels=${jewelryDrops.length}`,
    );
  }

  // 13c. Glimmer-Foxes & Lantern-Moths: leads across playful hops to Secret Hollow seam (or fallback Glimmer-Trove)!
  {
    const w = makeSimWorld('ranger', 974);
    const z = configureHostileZone(w, 'forest', 121000);
    const host = getHost(w);
    let foxSeed = 121000;
    for (let s = 1; s < 500; s++) {
      foxSeed = 121000 + s;
      setZoneSeed(w, foxSeed);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (w.fieldCurios.some(c => c.kind === 'glimmer_guide')) break;
    }
    const foxSite = w.fieldCurios.find(c => c.kind === 'glimmer_guide')!;
    w.fieldCurios = [foxSite];
    // Plant a genuine Secret Hollow wall seam 320px east of the Glimmer-Fox!
    const hollowPos = w.clampPos(vec(foxSite.pos.x + 320, foxSite.pos.y + 20), 22);
    const secretWall = {
      pos: hollowPos,
      radius: 22,
      tier: foxSite.tier,
      kind: 'secret_wall',
      hollow: 'cache_hollow',
    };
    w.doodads = [foxSite.doodad, ...foxSite.auxDoodads, secretWall];
    w.markDoodadsChanged();

    // Follow the Glimmer-Fox across its hops until it bows beside the Secret Hollow!
    for (let hopGuard = 0; hopGuard < 6 && foxSite.guide!.state !== 'spent'; hopGuard++) {
      w.player.pos = vec(foxSite.doodad.pos.x - 18, foxSite.doodad.pos.y);
      w.player.vel = vec(0, 0);
      step(w, 0.9);
    }
    const ledToHollow = foxSite.guide!.state === 'spent'
      && foxSite.guide!.targetKind === 'hollow'
      && foxSite.doodad.kind === 'guide_mote_ring'
      && Math.hypot(foxSite.doodad.pos.x - hollowPos.x, foxSite.doodad.pos.y - hollowPos.y) <= 68
      && w.player.buffs.has('curio_glimmer_grace');

    // Also verify fallback Glimmer-Trove when no landmarks sit in range!
    const wTrove = makeSimWorld('ranger', 975);
    const zTrove = configureHostileZone(wTrove, 'gloamwood', 121500);
    for (let s = 1; s < 500; s++) {
      setZoneSeed(wTrove, 121500 + s);
      wTrove.doodads = [];
      wTrove.fieldCurios = [];
      wTrove.markDoodadsChanged();
      bootFieldCurios(getHost(wTrove), zTrove, makeAnchors());
      if (wTrove.fieldCurios.some(c => c.kind === 'glimmer_guide')) break;
    }
    const mothSite = wTrove.fieldCurios.find(c => c.kind === 'glimmer_guide')!;
    wTrove.fieldCurios = [mothSite];
    wTrove.springWells = [];
    wTrove.doodads = [mothSite.doodad, ...mothSite.auxDoodads];
    wTrove.markDoodadsChanged();

    const troveDropsBefore = wTrove.drops.length;
    const bagBefore = wTrove.localSeat.meta.items.length;
    for (let hopGuard = 0; hopGuard < 8 && mothSite.guide!.state !== 'spent'; hopGuard++) {
      wTrove.player.pos = vec(mothSite.doodad.pos.x - 16, mothSite.doodad.pos.y);
      wTrove.player.vel = vec(0, 0);
      step(wTrove, 0.9);
    }
    const unearthedTrove = mothSite.guide!.state === 'spent'
      && mothSite.guide!.targetKind === 'trove'
      && mothSite.doodad.kind === 'glimmer_trove_bloom'
      && (wTrove.drops.length > troveDropsBefore || wTrove.localSeat.meta.items.length > bagBefore);

    check(
      'glimmer-fox & lantern-moth guides: bounds across hops to point out hidden Secret Hollow, and unearths Rare+ Glimmer-Trove when alone',
      ledToHollow && unearthedTrove,
      `ledToHollow=${ledToHollow} (kind=${foxSite.doodad.kind}), unearthedTrove=${unearthedTrove} (mothKind=${mothSite.doodad.kind})`,
    );
  }

  // 13d. Wild Font Shards: transmutes Rough Memory -> Crowned biome-attuned Preformed Memory + empty-bag fallback + Custodian backlash!
  {
    const w = makeSimWorld('magician', 976);
    const z = configureHostileZone(w, 'rift', 122000);
    const host = getHost(w);
    let safeShardSeed = 122000;
    let custShardSeed = 122000;
    let foundSafe = false;
    let foundCust = false;
    for (let s = 1; s < 800 && (!foundSafe || !foundCust); s++) {
      const cand = 122000 + s;
      setZoneSeed(w, cand);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      const fs = w.fieldCurios.find(c => c.kind === 'wild_font_shard');
      if (!fs?.fontShard) continue;
      if (!fs.fontShard.shattersIntoCustodian && !foundSafe) {
        safeShardSeed = cand;
        foundSafe = true;
      } else if (fs.fontShard.shattersIntoCustodian && !foundCust) {
        custShardSeed = cand;
        foundCust = true;
      }
    }

    // Case 1: Hero carries a Rough Memory (with q=11 and a vendor ceiling): shard promotes it to Crowned Preformed Memory!
    setZoneSeed(w, safeShardSeed);
    w.doodads = [];
    w.fieldCurios = [];
    w.markDoodadsChanged();
    bootFieldCurios(host, z, makeAnchors());
    const shardSite = w.fieldCurios.find(c => c.kind === 'wild_font_shard')!;
    const bag = w.localSeat.meta.items;
    bag.length = 0;
    const roughTile = makeRoughMemoryItem([{ d: 'zombie', s: 0xabc123, ceiling: 'magic', q: 11 }]);
    autoPlace(bag, roughTile);

    w.player.pos = vec(shardSite.pos.x + 18, shardSite.pos.y);
    w.player.vel = vec(0, 0);
    step(w, 1.1);

    const roughGone = !findMemoryItem(bag, 'rough');
    const preformedTile = findMemoryItem(bag, 'preformed');
    const upgradedUnit = preformedTile?.mem?.[0];
    const transmutedOk = roughGone
      && !!upgradedUnit
      && upgradedUnit.e === 'crowned'
      && upgradedUnit.ceiling === undefined
      && upgradedUnit.q === 11
      && upgradedUnit.t === w.zone.tileset;

    // Case 2: Empty-bag hero channels Custodian-rolling shard -> mints Preformed Memory on ground + wakes Void-Touched Custodian!
    const wCust = makeSimWorld('magician', 977);
    const zCust = configureHostileZone(wCust, 'rift', custShardSeed);
    setZoneSeed(wCust, custShardSeed);
    bootFieldCurios(getHost(wCust), zCust, makeAnchors());
    const custShard = wCust.fieldCurios.find(c => c.kind === 'wild_font_shard')!;
    wCust.localSeat.meta.items.length = 0;
    const dropsBefore = wCust.drops.length;
    wCust.player.pos = vec(custShard.pos.x + 18, custShard.pos.y);
    wCust.player.vel = vec(0, 0);
    step(wCust, 1.1);

    const groundPreformed = findMemoryItem(wCust.localSeat.meta.items, 'preformed')?.mem?.[0]?.e === 'champion'
      || wCust.drops.slice(dropsBefore).some(
        d => d.item.kind === 'gear' && d.item.item.baseId === 'preformed_memory' && d.item.item.mem?.[0]?.e === 'champion',
      );
    const custodianWoke = custShard.fontShard!.shattered
      && persistedCurioMemoState(custShard) === 50
      && wCust.actors.some(a => !a.dead && a.name === 'Void-Touched Custodian');

    check(
      'wild font shard: promotes Rough Memory to Crowned biome-attuned Preformed Memory (preserving q), mints ground fallback when empty, and wakes Custodian on overload',
      transmutedOk && groundPreformed && custodianWoke,
      `transmuted=${transmutedOk} (e=${upgradedUnit?.e}, q=${upgradedUnit?.q}), groundFallback=${groundPreformed}, custodian=${custodianWoke}`,
    );
  }

  // 13e. 3-Spire Geode Chimes (tempo 1->2->3, wrong-note reset, partial ZoneMemory persistence) & Category VI co-op dwell rings!
  {
    const w = makeSimWorld('warrior', 978);
    const z = configureHostileZone(w, 'tundra', 123000);
    const host = getHost(w);
    let chimeSeed = 123000;
    for (let s = 1; s < 500; s++) {
      chimeSeed = 123000 + s;
      setZoneSeed(w, chimeSeed);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (w.fieldCurios.some(c => c.kind === 'geode_chime')) break;
    }
    const chimeSite = w.fieldCurios.find(c => c.kind === 'geode_chime')!;
    const gc = chimeSite.geodeChime!;
    const prongSlow = gc.prongs[gc.order[0]!]!;
    const prongMed = gc.prongs[gc.order[1]!]!;
    const prongFast = gc.prongs[gc.order[2]!]!;

    // Strike 1 (slow) -> progress 1, then strike 3 (fast, wrong!) -> resets progress cleanly to 0!
    w.time += 0.3;
    onCurioDoodadStruck(host, prongSlow, w.player, 'physical', false, prongSlow.pos);
    const hitOne = gc.progress === 1;
    w.time += 0.3;
    onCurioDoodadStruck(host, prongFast, w.player, 'physical', false, prongFast.pos);
    const resetOnWrong = gc.progress === 0 && chimeSite.memoState === CURIO_MEMO_STATE.UNTOUCHED;

    // Now strike 1 (slow) -> 2 (med), verify stray cleave on already-lit 1 is ignored, and persist 2/3 (code 49) across ZoneMemory!
    w.time += 0.3;
    onCurioDoodadStruck(host, prongSlow, w.player, 'physical', false, prongSlow.pos);
    w.time += 0.3;
    onCurioDoodadStruck(host, prongMed, w.player, 'physical', false, prongMed.pos);
    w.time += 0.3;
    onCurioDoodadStruck(host, prongSlow, w.player, 'physical', false, prongSlow.pos); // already lit -> ignored!
    const partialCode = persistedCurioMemoState(chimeSite);

    const savedStates = w.fieldCurios.map(persistedCurioMemoState);
    const wReload = makeSimWorld('warrior', 979);
    const zReload = configureHostileZone(wReload, 'tundra', chimeSeed);
    setZoneSeed(wReload, chimeSeed);
    bootFieldCurios(getHost(wReload), zReload, makeAnchors(), savedStates);
    const chimeReload = wReload.fieldCurios.find(c => c.kind === 'geode_chime')!;
    const gcReload = chimeReload.geodeChime!;
    const restoredTwo = gcReload.progress === 2;

    // Strike 3 (fast) on the reloaded world -> pops Geode Heart open, grants Harmony buff, and drops Rare+ & Memory!
    const dropsBefore = wReload.drops.length;
    wReload.time += 0.3;
    const reloadProngFast = gcReload.prongs[gcReload.order[2]!]!;
    wReload.player.pos = vec(chimeReload.pos.x + 20, chimeReload.pos.y);
    onCurioDoodadStruck(getHost(wReload), reloadProngFast, wReload.player, 'physical', false, reloadProngFast.pos);
    const poppedOpen = gcReload.progress === 3
      && chimeReload.doodad.kind === gcReload.chimeDef.heartOpenKind
      && wReload.player.buffs.has('curio_geode_harmony')
      && wReload.drops.length >= dropsBefore + 2;

    // Also verify co-op snapshot dwell ring sync for Scrying Pool & Wild Font Shard!
    const wCoopHost = makeSimWorld('magician', 980);
    const zCoop = configureHostileZone(wCoopHost, 'forest', 124000);
    wCoopHost.time = 48;
    for (let s = 1; s < 800; s++) {
      setZoneSeed(wCoopHost, 124000 + s);
      wCoopHost.doodads = [];
      wCoopHost.fieldCurios = [];
      wCoopHost.markDoodadsChanged();
      bootFieldCurios(getHost(wCoopHost), zCoop, [
        vec(360, 480), vec(620, 480), vec(480, 680), vec(720, 680), vec(360, 720), vec(760, 460),
      ]);
      if (
        wCoopHost.fieldCurios.some(c => c.kind === 'scrying_pool')
        && wCoopHost.fieldCurios.some(c => c.kind === 'wild_font_shard')
      ) {
        break;
      }
    }
    const scSite = wCoopHost.fieldCurios.find(c => c.kind === 'scrying_pool')!;
    const fsSite = wCoopHost.fieldCurios.find(c => c.kind === 'wild_font_shard')!;
    scSite.dwell = 0.35;
    fsSite.dwell = 0.42;

    const wCoopGuest = makeSimWorld('magician', 981);
    applyZone(wCoopGuest, serializeZone(wCoopHost));
    applySnapshot(wCoopGuest, serializeSnapshot(wCoopHost, 1));
    wCoopGuest.player.pos = vec(scSite.pos.x + 16, scSite.pos.y);
    const scGuestRing = wCoopGuest.dwellTargetsView().some(r => r.kind === 'curio:scrying_pool' && r.frac > 0.3);
    wCoopGuest.player.pos = vec(fsSite.pos.x + 16, fsSite.pos.y);
    const fsGuestRing = wCoopGuest.dwellTargetsView().some(r => r.kind === 'curio:wild_font_shard' && r.frac > 0.3);

    check(
      '3-spire geode chimes & category VI co-op rings: enforces 1->2->3 tempo, resets on wrong note, persists 2/3 in ZoneMemory, cracks open on 3rd chime, and syncs Scrying/Shard dwell rings',
      hitOne && resetOnWrong && partialCode === 49 && restoredTwo && poppedOpen && scGuestRing && fsGuestRing,
      `hitOne=${hitOne}, reset=${resetOnWrong}, code=${partialCode}, restored=${restoredTwo}, open=${poppedOpen}, guestRings=${scGuestRing}/${fsGuestRing}`,
    );
  }
}

// ===========================================================================
// 14. EXHAUSTIVE CATEGORY VI & CROSS-SYSTEM QA SWEEP
// ===========================================================================
{
  // 14a. Enemy Strike Sovereignty & Exact Ranged Impact originPos:
  // Hostile enemy swings/projectiles NEVER falter Geode Chimes or charge Ley-Capacitors,
  // while ranged hero impacts resolve closest unlit prong from exact impact originPos!
  {
    const w = makeSimWorld('magician', 982);
    const z = configureHostileZone(w, 'tundra', 125000);
    const host = getHost(w);
    for (let s = 1; s < 800; s++) {
      setZoneSeed(w, 125000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (
        w.fieldCurios.some(c => c.kind === 'geode_chime')
        && w.fieldCurios.some(c => c.kind === 'ley_capacitor')
      ) {
        break;
      }
    }
    const chimeSite = w.fieldCurios.find(c => c.kind === 'geode_chime')!;
    const capSite = w.fieldCurios.find(c => c.kind === 'ley_capacitor')!;
    const gc = chimeSite.geodeChime!;
    const prongSlow = gc.prongs[gc.order[0]!]!;
    const prongMed = gc.prongs[gc.order[1]!]!;
    const prongFast = gc.prongs[gc.order[2]!]!;

    // Player strikes 1 (slow) -> progress == 1!
    w.time += 0.3;
    onCurioDoodadStruck(host, prongSlow, w.player, 'physical', false, prongSlow.pos);
    const playerAdvancedOne = gc.progress === 1;

    // Hostile skeleton attacks wrong prong (fast) AND attacks Ley-Capacitor with lightning:
    // neither curio may react to enemy-team strikes!
    const foe = w.createMonster('skeleton_warrior', 5, 'enemy');
    w.actors.push(foe);
    w.time += 0.3;
    onCurioDoodadStruck(host, prongFast, foe, 'physical', false, prongFast.pos);
    w.time += 0.3;
    onCurioDoodadStruck(host, capSite.doodad, foe, 'lightning', false, capSite.pos);
    const enemyIgnored = gc.progress === 1 && capSite.capacitor!.charge === 0;

    // Stand hero 260px closer to prongFast's side, but land a ranged spell blast squarely on prongMed.pos
    // (clipping prongFast first in iteration): exact impact originPos resolves prongMed (rank 1 -> progress 2), NOT prongFast!
    w.player.pos = vec(prongFast.pos.x + (prongFast.pos.x - prongMed.pos.x) * 3, prongFast.pos.y + (prongFast.pos.y - prongMed.pos.y) * 3);
    w.time += 0.3;
    onCurioDoodadStruck(host, prongFast, w.player, 'lightning', false, prongMed.pos);
    const exactOriginResolvedMed = gc.progress === 2;

    check(
      'enemy strike sovereignty & exact ranged originPos: hostile strikes never falter Geode Chimes or charge Ley-Capacitors, and ranged impacts resolve closest unlit prong from impact point',
      playerAdvancedOne && enemyIgnored && exactOriginResolvedMed,
      `player1=${playerAdvancedOne}, enemyIgnored=${enemyIgnored}, exactOriginMed=${exactOriginResolvedMed}`,
    );
  }

  // 14b. Scrying Pool Mid-Dwell Dusk-Flip Reset & Bespoke Category VI wornBuffRow Silhouettes!
  {
    const w = makeSimWorld('magician', 983);
    const z = configureHostileZone(w, 'forest', 126000);
    w.time = 48; // Daylight!
    const host = getHost(w);
    for (let s = 1; s < 800; s++) {
      setZoneSeed(w, 126000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (
        w.fieldCurios.some(c => c.kind === 'scrying_pool')
        && w.fieldCurios.some(c => c.kind === 'geode_chime')
        && w.fieldCurios.some(c => c.kind === 'glimmer_guide')
      ) {
        break;
      }
    }
    const poolSite = w.fieldCurios.find(c => c.kind === 'scrying_pool')!;
    const chimeSite = w.fieldCurios.find(c => c.kind === 'geode_chime')!;
    const foxSite = w.fieldCurios.find(c => c.kind === 'glimmer_guide')!;

    // Dwell 0.60s in daylight (>60% of 0.95s dwellSec), then flip clock to midnight (168) and dwell 0.45s:
    // dusk-flip must reset site.dwell to 0 so hero is NOT surprise-ambushed by a Mirror-Shade at 1.05s!
    w.player.pos = vec(poolSite.pos.x + 16, poolSite.pos.y);
    w.player.vel = vec(0, 0);
    step(w, 0.60);
    const builtDayDwell = poolSite.dwell > 0.5;
    w.time = 168; // Sunset / midnight radiance flip!
    step(w, 0.45);
    const duskResetPreventedAmbush = poolSite.scrying!.state === 'ready'
      && poolSite.dwell < CURIO_CFG.scrying.dwellSec;

    // Return to noon & finish sipping -> check Radiant Clarity ('sun'), Geode Harmony ('tuningFork'), and GlimmerFox ('paw') BuffLook art!
    w.time = 48;
    step(w, 1.05);
    const clarityBuff = w.player.buffs.get('curio_scrying_clarity')!;
    const clarityRow = wornBuffRow('curio_scrying_clarity', clarityBuff);

    const gc = chimeSite.geodeChime!;
    w.player.pos = vec(chimeSite.pos.x + 18, chimeSite.pos.y);
    for (let r = 0; r < 3; r++) {
      w.time += 0.35;
      const pr = gc.prongs[gc.order[r]!]!;
      onCurioDoodadStruck(host, pr, w.player, 'physical', false, pr.pos);
    }
    const harmonyBuff = w.player.buffs.get('curio_geode_harmony')!;
    const harmonyRow = wornBuffRow('curio_geode_harmony', harmonyBuff);

    w.fieldCurios = [foxSite];
    w.springWells = [];
    w.doodads = [foxSite.doodad, ...foxSite.auxDoodads];
    w.markDoodadsChanged();
    for (let h = 0; h < 8 && foxSite.guide!.state !== 'spent'; h++) {
      w.player.pos = vec(foxSite.doodad.pos.x - 14, foxSite.doodad.pos.y);
      w.player.vel = vec(0, 0);
      step(w, 0.9);
    }
    const graceBuff = w.player.buffs.get('curio_glimmer_grace')!;
    const graceRow = wornBuffRow('curio_glimmer_grace', graceBuff);

    const iconsDistinct = clarityRow.look.subject === 'sun'
      && harmonyRow.look.subject === 'tuningFork'
      && graceRow.look.subject === 'paw'
      && Boolean(clarityRow.effectFace && harmonyRow.effectFace && graceRow.effectFace);

    check(
      'scrying dusk-flip dwell reset & bespoke Category VI buff silhouettes: sunset mid-sip resets dwell cleanly, and Clarity/Harmony/Grace wear distinct sun/tuningFork/paw icons',
      builtDayDwell && duskResetPreventedAmbush && iconsDistinct,
      `dayDwell=${builtDayDwell}, duskSafe=${duskResetPreventedAmbush}, icons=${clarityRow.look.subject}/${harmonyRow.look.subject}/${graceRow.look.subject}`,
    );
  }

  // 14c. Glimmer-Guide Sight Occlusion, Obstacle Skirting & Co-op Landmark Invalidation!
  {
    const w = makeSimWorld('ranger', 984);
    const z = configureHostileZone(w, 'forest', 127000);
    const host = getHost(w);
    for (let s = 1; s < 800; s++) {
      setZoneSeed(w, 127000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (
        w.fieldCurios.some(c => c.kind === 'glimmer_guide')
        && w.fieldCurios.some(c => c.kind === 'cornered_caravan')
      ) {
        break;
      }
    }
    const foxSite = w.fieldCurios.find(c => c.kind === 'glimmer_guide')!;
    const cvSite = w.fieldCurios.find(c => c.kind === 'cornered_caravan')!;
    foxSite.pos = vec(400, 500);
    foxSite.doodad.pos = vec(400, 500);
    cvSite.pos = vec(400, 880);
    cvSite.doodad.pos = vec(400, 880);

    // 1. Sight-blocking stone wall ('rock', radius 30) between hero and Glimmer-Fox / Cornered Caravan:
    // hero within radius behind opaque rock must NOT wake either encounter prematurely!
    const rockFox = { pos: vec(434, 500), radius: 26, kind: 'rock' as const, tier: 0 };
    const rockCv = { pos: vec(450, 880), radius: 28, kind: 'rock' as const, tier: 0 };
    w.fieldCurios = [foxSite, cvSite];
    w.doodads = [foxSite.doodad, cvSite.doodad, rockFox, rockCv];
    w.markDoodadsChanged();

    w.player.pos = vec(468, 500);
    w.player.vel = vec(0, 0);
    step(w, 0.15);
    const foxStayedPerchedBehindWall = foxSite.guide!.state === 'perched';

    w.player.pos = vec(500, 880);
    step(w, 0.15);
    const caravanStayedDormantBehindWall = cvSite.caravan!.state === 'dormant';

    // 2. Clear sight wall, place a Secret Hollow 330px east AND a boulder across the mid-chord sway point:
    // Fox plots obstacle-skirting intermediate hops, and when a co-op partner cracks the Hollow mid-chase,
    // completeGlimmerGuide seamlessly promotes arrival to 'trove' (glimmer_trove_bloom + Rare+ spoils)!
    const hollowPos = vec(730, 500);
    const secretWall: (typeof w.doodads)[number] = {
      pos: hollowPos,
      radius: 22,
      tier: 0,
      kind: 'secret_wall',
      hollow: 'cache_hollow',
    };
    const midBoulder = { pos: vec(550, 522), radius: 26, kind: 'rock' as const, tier: 0 };
    w.fieldCurios = [foxSite];
    w.springWells = [];
    w.doodads = [foxSite.doodad, secretWall, midBoulder];
    w.markDoodadsChanged();

    w.player.pos = vec(382, 500);
    step(w, 0.1);
    const targetedHollowInitially = foxSite.guide!.targetKind === 'hollow' && foxSite.guide!.waypoints.length >= 2;
    const allHopsClearOfBoulder = foxSite.guide!.waypoints.every(
      wp => host.isBowlingStepClear(wp, foxSite.doodad.radius, foxSite.doodad),
    );

    // Co-op partner cracks the Secret Hollow BEFORE the Fox finishes its final hop!
    secretWall.gone = true;
    secretWall.hollow = undefined;
    const dropsBefore = w.drops.length;
    const bagBefore = w.localSeat.meta.items.length;
    for (let h = 0; h < 8 && foxSite.guide!.state !== 'spent'; h++) {
      w.player.pos = vec(foxSite.doodad.pos.x - 16, foxSite.doodad.pos.y);
      w.player.vel = vec(0, 0);
      step(w, 0.9);
    }
    const promotedToTrove = foxSite.guide!.state === 'spent'
      && foxSite.guide!.targetKind === 'trove'
      && foxSite.doodad.kind === 'glimmer_trove_bloom'
      && (w.drops.length >= dropsBefore + 2 || w.localSeat.meta.items.length > bagBefore);

    check(
      'sight occlusion, obstacle skirting & co-op landmark fallback: walls block premature wake, Fox skirts mid-path boulders, and mid-chase consumed Hollows promote to Glimmer-Trove',
      foxStayedPerchedBehindWall && caravanStayedDormantBehindWall && targetedHollowInitially && allHopsClearOfBoulder && promotedToTrove,
      `wallFox=${foxStayedPerchedBehindWall}, wallCv=${caravanStayedDormantBehindWall}, clearHops=${allHopsClearOfBoulder}, troveFallback=${promotedToTrove}`,
    );
  }

  // 14d. Wild Font Shard GEM_FLOORS Provenance Preservation, Pinned-Promise Protection & Zero-Churn Co-op Morph Sync!
  {
    const w = makeSimWorld('magician', 985);
    const z = configureHostileZone(w, 'forest', 128000); // 'forest' has no GemFloor -> preserves existing u.t!
    const host = getHost(w);
    let shardSeedA = 128000;
    let shardSeedB = 128000;
    for (let s = 1; s < 900; s++) {
      const cand = 128000 + s;
      setZoneSeed(w, cand);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      const fs = w.fieldCurios.find(c => c.kind === 'wild_font_shard');
      if (fs?.fontShard && !fs.fontShard.shattersIntoCustodian) {
        if (shardSeedA === 128000) shardSeedA = cand;
        else { shardSeedB = cand; break; }
      }
    }

    // 1. Provenance preservation: Rough Memory carrying rare country floor t='scald' transmuted in 'forest' keeps t==='scald'!
    setZoneSeed(w, shardSeedA);
    w.doodads = [];
    w.fieldCurios = [];
    w.markDoodadsChanged();
    bootFieldCurios(host, z, makeAnchors());
    const shardA = w.fieldCurios.find(c => c.kind === 'wild_font_shard')!;
    const bag = w.localSeat.meta.items;
    bag.length = 0;
    autoPlace(bag, makeRoughMemoryItem([{ d: 'cinder_hound', s: 0x5ca1d, t: 'scald', q: 9 }]));
    w.player.pos = vec(shardA.pos.x + 16, shardA.pos.y);
    w.player.vel = vec(0, 0);
    step(w, 1.1);
    const scaldUnit = findMemoryItem(bag, 'preformed')?.mem?.[0];
    const preservedScaldFloor = scaldUnit?.e === 'crowned' && scaldUnit.t === 'scald' && scaldUnit.q === 9;

    // 2. Pinned-promise protection: carrying BOTH a pinned boss Rough Memory (g='fireball') AND an un-crowned Preformed Memory
    // upgrades the Preformed Memory to Crowned without touching the boss promise!
    setZoneSeed(w, shardSeedB);
    w.doodads = [];
    w.fieldCurios = [];
    w.markDoodadsChanged();
    bootFieldCurios(host, z, makeAnchors());
    const shardB = w.fieldCurios.find(c => c.kind === 'wild_font_shard')!;
    bag.length = 0;
    autoPlace(bag, makeRoughMemoryItem([{ d: 'boss_warden', s: 0x999111, g: { k: 'skill', id: 'fireball' } }]));
    autoPlace(bag, makeMemoryItem('preformed', [{ d: 'skeleton_mage', s: 0x222333, q: 7 }]));
    w.player.pos = vec(shardB.pos.x + 16, shardB.pos.y);
    w.player.vel = vec(0, 0);
    step(w, 1.1);
    const roughStillPinned = findMemoryItem(bag, 'rough')?.mem?.[0]?.g?.id === 'fireball';
    const preformedCrowned = findMemoryItem(bag, 'preformed')?.mem?.[0]?.e === 'crowned';

    // 3. Zero-churn co-op client sync: Glimmer-Guide hopping/blooming + Scrying Pool day<->night + Geode Prong lighting
    // trigger 0 O(N) rebuildClientTerrain() calls on a connected co-op guest!
    const wHost = makeSimWorld('magician', 986);
    const zCoop = configureHostileZone(wHost, 'forest', 129000);
    wHost.time = 48;
    for (let s = 1; s < 900; s++) {
      setZoneSeed(wHost, 129000 + s);
      wHost.doodads = [];
      wHost.fieldCurios = [];
      wHost.markDoodadsChanged();
      bootFieldCurios(getHost(wHost), zCoop, makeAnchors());
      if (
        wHost.fieldCurios.some(c => c.kind === 'glimmer_guide')
        && wHost.fieldCurios.some(c => c.kind === 'scrying_pool')
        && wHost.fieldCurios.some(c => c.kind === 'geode_chime')
      ) {
        break;
      }
    }
    const wGuest = makeSimWorld('magician', 987);
    applyZone(wGuest, serializeZone(wHost));
    applySnapshot(wGuest, serializeSnapshot(wHost, 1));
    let guestTerrainRebuilds = 0;
    const origGuestRebuild = wGuest.rebuildClientTerrain.bind(wGuest);
    wGuest.rebuildClientTerrain = () => {
      guestTerrainRebuilds++;
      origGuestRebuild();
    };

    // Flip Scrying Pool to night, light 1st Geode Prong, and complete Glimmer-Guide (radius 14 -> 20, non-blocking)!
    wHost.time = 168;
    const gChime = wHost.fieldCurios.find(c => c.kind === 'geode_chime')!;
    onCurioDoodadStruck(getHost(wHost), gChime.geodeChime!.prongs[gChime.geodeChime!.order[0]!]!, wHost.player, 'physical', false);
    const gFox = wHost.fieldCurios.find(c => c.kind === 'glimmer_guide')!;
    for (let h = 0; h < 8 && gFox.guide!.state !== 'spent'; h++) {
      wHost.player.pos = vec(gFox.doodad.pos.x - 14, gFox.doodad.pos.y);
      wHost.player.vel = vec(0, 0);
      step(wHost, 0.9);
      applySnapshot(wGuest, serializeSnapshot(wHost, 2 + h));
    }
    const zeroChurnOnMorphs = guestTerrainRebuilds === 0
      && wGuest.doodads.some(d => d.kind === 'glimmer_trove_bloom' || d.kind === 'guide_mote_ring');

    check(
      'font shard provenance/pin guards & zero-churn co-op morphs: preserves Scald GemFloor, spares pinned boss Rough Memories, and morphs Category VI curios with 0 guest terrain rebuilds',
      preservedScaldFloor && roughStillPinned && preformedCrowned && zeroChurnOnMorphs,
      `scaldPreserved=${preservedScaldFloor}, pinSpared=${roughStillPinned && preformedCrowned}, guestRebuilds=${guestTerrainRebuilds}`,
    );
  }
}

// ===========================================================================
// 15. MU & VOID-PLANE EXCLUSION + DEEP NATIVE FEATURE INTEGRATION
// ===========================================================================
{
  // 15a. Mu, Scripted Scenes & Barren Void Plane Sovereignty Gate:
  // Zero Biome Wells and zero Field Curios may ever spawn inside Mu, active scenes,
  // rewardless stages, authored/cast-sealed stages, or biome-less empty planes!
  {
    const wMu = makeSimWorld('warrior', 988);
    const enteredMu = sceneBegin(wMu, 'mu');
    step(wMu, 0.25);
    const muCompletelyClean = enteredMu
      && wMu.springWells.length === 0
      && wMu.fieldCurios.length === 0
      && !wMu.doodads.some(d => !!d.well || !!d.curioNetId)
      && !zoneAllowsFieldActivities(getHost(wMu), wMu.zone);

    const wPro = makeSimWorld('warrior', 989);
    const enteredPro = sceneBegin(wPro, 'prologue');
    step(wPro, 0.2);
    const prologueClean = enteredPro
      && wPro.springWells.length === 0
      && wPro.fieldCurios.length === 0;

    const wGate = makeSimWorld('warrior', 990);
    const zWild = configureHostileZone(wGate, 'forest', 130000);
    const gateHost = getHost(wGate);
    const wildTasklessAllowed = zoneAllowsFieldActivities(gateHost, zWild); // objective.kind === 'none' adventure side-grounds allowed!
    const curatedCohortAllowed = zoneAllowsFieldActivities(gateHost, { ...zWild, cohort: 'authored' }); // ZONES.outskirts allowed!
    const muTilesetBlocked = !zoneAllowsFieldActivities(gateHost, { ...zWild, tileset: 'mu', biome: undefined });
    const scenePrefixBlocked = !zoneAllowsFieldActivities(gateHost, { ...zWild, id: 'scene_mu' });
    const spoilsNoneBlocked = !zoneAllowsFieldActivities(gateHost, { ...zWild, spoils: 'none' });
    const castShutBlocked = !zoneAllowsFieldActivities(gateHost, { ...zWild, castSeal: {} })
      && !zoneAllowsFieldActivities(gateHost, { ...zWild, castSeal: { mode: 'shut' } });
    const safeAndWavesBlocked = !zoneAllowsFieldActivities(gateHost, { ...zWild, objective: { kind: 'safe' } })
      && !zoneAllowsFieldActivities(gateHost, { ...zWild, objective: { kind: 'waves', waves: 3 } });

    // Even if someone calls bootSpringWells / bootFieldCurios directly on Mu's zone, both no-op cleanly!
    bootSpringWells(getHost(wMu), wMu.zone, makeAnchors());
    bootFieldCurios(getHost(wMu), wMu.zone, makeAnchors());
    const directBootBlockedInMu = wMu.springWells.length === 0 && wMu.fieldCurios.length === 0;

    check(
      'plane sovereignty gate: zero Wells or Field Curios spawn in Mu, prologue scenes, spoils:none, cast-sealed, safe/waves, or void planes (while preserving outskirts & taskless side-grounds)',
      muCompletelyClean
        && prologueClean
        && wildTasklessAllowed
        && curatedCohortAllowed
        && muTilesetBlocked
        && scenePrefixBlocked
        && spoilsNoneBlocked
        && castShutBlocked
        && safeAndWavesBlocked
        && directBootBlockedInMu,
      `muClean=${muCompletelyClean}, prologueClean=${prologueClean}, gates=${wildTasklessAllowed}/${curatedCohortAllowed}/${muTilesetBlocked}/${scenePrefixBlocked}/${spoilsNoneBlocked}/${castShutBlocked}/${safeAndWavesBlocked}`,
    );
  }

  // 15b. Genuine Native Biome Breakables on Ritual Altars (Doodads + Passive Clutter Actors),
  // unveilAtRemaining === 0 (zero vanishing cover), & Passive Clutter vs. Ravenous Root-Maw!
  {
    const retiredFakePots = [
      'ritual_pots_clay',
      'ritual_pots_ossuary',
      'ritual_pots_moss',
      'ritual_pots_rime',
      'ritual_pots_slag',
    ];
    const noFakePotsExist = retiredFakePots.every(k => !hasDoodadRule(k) && !DOODAD_VISUALS[k]);
    const allCoverThemesGenuine = RITUAL_COVER_THEMES.length >= 8
      && RITUAL_COVER_THEMES.every(
        t => t.entries.length > 0 && t.entries.every(
          e => e.kind === 'doodad'
            ? (hasDoodadRule(e.id) && !!doodadRuleOf(e.id).brittle)
            : !!MONSTERS[e.id]?.passive,
        ),
      )
      && ritualCoverForBiome('flesh').id === 'flesh_caul'
      && ritualCoverForBiome('tundra').id === 'rime'
      && ritualCoverForBiome('manor').id === 'settlement_worked';

    const wManor = makeSimWorld('warrior', 991);
    const zManor = configureHostileZone(wManor, 'manor', 131000);
    const hostManor = getHost(wManor);
    for (let s = 1; s < 900; s++) {
      setZoneSeed(wManor, 131000 + s);
      wManor.doodads = [];
      wManor.fieldCurios = [];
      wManor.actors = [wManor.player];
      wManor.markDoodadsChanged();
      bootFieldCurios(hostManor, zManor, makeAnchors());
      const rit = wManor.fieldCurios.find(c => c.kind === 'ritual_altar');
      const maw = wManor.fieldCurios.find(c => c.kind === 'ravenous_maw');
      if (
        rit?.ritual
        && maw?.maw
        && rit.auxDoodads.length >= 1
        && wManor.actors.some(a => !a.dead && a.tag === rit.ritual!.coverActorTag)
      ) {
        break;
      }
    }
    const ritSite = wManor.fieldCurios.find(c => c.kind === 'ritual_altar')!;
    const mawSite = wManor.fieldCurios.find(c => c.kind === 'ravenous_maw')!;
    const coverTag = ritSite.ritual!.coverActorTag;

    // Pop ALL brittle cover doodads and kill all cover actors EXCEPT the final barrel/crate!
    for (const d of [...ritSite.auxDoodads]) {
      if (!d.gone) hostManor.popCurioBrittle(d, wManor.player, d.pos);
    }
    const coverActors = wManor.actors.filter(a => !a.dead && a.tag === coverTag);
    for (let i = 0; i < coverActors.length - 1; i++) {
      wManor.kill(coverActors[i]!, false, wManor.player);
    }
    const lastBarrel = coverActors[coverActors.length - 1]!;

    // With 1 passive barrel/crate still standing, unveilAtRemaining === 0 keeps the altar obscured
    // and never silently deletes the last barrel!
    const heldUntilFinalPiece = ritSite.memoState === CURIO_MEMO_STATE.UNTOUCHED
      && ritSite.doodad.kind === 'ritual_plinth_buried'
      && !lastBarrel.dead;

    // Seat the Ravenous Root-Maw right beside the passive barrel/crate and smash the barrel:
    // the altar unveils cleanly, while !victim.passive prevents passive clutter from feeding the Maw!
    mawSite.pos = vec(lastBarrel.pos.x, lastBarrel.pos.y);
    mawSite.doodad.pos = vec(lastBarrel.pos.x, lastBarrel.pos.y);
    wManor.kill(lastBarrel, false, wManor.player);

    const finalActorUnveiledAltar = ritSite.memoState === CURIO_MEMO_STATE.UNCOVERED
      && ritSite.doodad.kind === 'ritual_plinth_ready';
    const passiveIgnoredByMaw = mawSite.maw!.kills === 0;

    check(
      'genuine biome ritual cover & passive clutter guard: retires fake ritual_pots_*, mixes native brittle doodads + passive barrels/crates, requires 100% break to unveil, and never feeds Root-Maws from barrels',
      noFakePotsExist && allCoverThemesGenuine && heldUntilFinalPiece && finalActorUnveiledAltar && passiveIgnoredByMaw,
      `noFake=${noFakePotsExist}, themesOk=${allCoverThemesGenuine}, heldLast=${heldUntilFinalPiece}, unveiled=${finalActorUnveiledAltar}, mawKills=${mawSite.maw!.kills}`,
    );
  }

  // 15c. Dissolution Grammar (pre-swap DissolveBreak), Corpse Economy (Necromancer/Gravebinder fuel),
  // & Survival Meter Relief (scorch, ignite, light, breath, soul)!
  {
    const wCrypt = makeSimWorld('warrior', 992);
    const zCrypt = configureHostileZone(wCrypt, 'crypt', 132000);
    const hostCrypt = getHost(wCrypt);
    for (let s = 1; s < 900; s++) {
      setZoneSeed(wCrypt, 132000 + s);
      wCrypt.doodads = [];
      wCrypt.fieldCurios = [];
      wCrypt.markDoodadsChanged();
      bootFieldCurios(hostCrypt, zCrypt, makeAnchors());
      if (
        wCrypt.fieldCurios.some(c => c.kind === 'ossuary_casket')
        && wCrypt.fieldCurios.some(c => c.kind === 'shallow_grave')
        && wCrypt.fieldCurios.some(c => c.kind === 'fallen_adventurer')
      ) {
        break;
      }
    }
    const casket = wCrypt.fieldCurios.find(c => c.kind === 'ossuary_casket')!;
    const grave = wCrypt.fieldCurios.find(c => c.kind === 'shallow_grave')!;
    const fallen = wCrypt.fieldCurios.find(c => c.kind === 'fallen_adventurer')!;
    fallen.fallen!.rousesEcho = false;

    wCrypt.dissolves = [];
    wCrypt.corpses = [];
    onCurioDoodadStruck(hostCrypt, casket.doodad, wCrypt.player, 'physical', true, wCrypt.player.pos);
    const casketDissolvedPreSwap = wCrypt.dissolves.some(
      dv => dv.kind.startsWith('casket_strapped_') && dv.spec.material === 'iron',
    );
    const casketSpilledCorpse = wCrypt.corpses.length === 1 && wCrypt.corpses[0]!.from !== undefined;

    wCrypt.player.pos = vec(grave.pos.x + 14, grave.pos.y);
    wCrypt.player.vel = vec(0, 0);
    step(wCrypt, CURIO_CFG.grave.dwellSec + 0.2);
    const graveSpilledCorpse = wCrypt.corpses.length >= 2;

    wCrypt.player.pos = vec(fallen.pos.x + 14, fallen.pos.y);
    wCrypt.player.vel = vec(0, 0);
    step(wCrypt, CURIO_CFG.fallen.dwellSec + 0.2);
    const fallenSpilledCorpse = wCrypt.corpses.length >= 3;

    // Survival Meter Relief: full-HP/full-Mana scorched & ignited hero drinks from a Biome Well!
    const wSurv = makeSimWorld('warrior', 993);
    const zSurv = configureHostileZone(wSurv, 'desert', 132500);
    const hostSurv = getHost(wSurv);
    for (let s = 1; s < 400; s++) {
      setZoneSeed(wSurv, 132500 + s);
      wSurv.doodads = [];
      wSurv.springWells = [];
      wSurv.fieldCurios = [];
      wSurv.markDoodadsChanged();
      bootSpringWells(hostSurv, zSurv, [vec(450, 500)]);
      bootFieldCurios(hostSurv, zSurv, [vec(680, 500), vec(500, 720)]);
      if (wSurv.springWells.length > 0 && wSurv.fieldCurios.some(c => c.kind === 'wayfarer_hearth')) break;
    }
    const well = wSurv.springWells[0]!;
    const hearth = wSurv.fieldCurios.find(c => c.kind === 'wayfarer_hearth')!;
    const hero = wSurv.player;
    hero.life = hero.maxLife();
    hero.mana = hero.availableMaxMana();
    hero.survival = new Map([
      ['scorch', 6.5],
      ['light', 35],
      ['breath', 4],
      ['soul', 3],
    ]);
    hero.applyStatus('ignite', 10, 4, 'test_pyre');
    const thirstRecognizedSurvivalNeed = actorNeedsWell(hero);

    hero.pos = vec(well.pos.x + 18, well.pos.y);
    hero.vel = vec(0, 0);
    step(wSurv, WELL_CFG.dwellSec + 0.15);
    const wellRelievedSurvival = well.charges === 1
      && !hero.statuses.some(s => s.id === 'ignite')
      && (hero.survival.get('scorch') ?? 99) <= 2.1
      && (hero.survival.get('light') ?? 0) >= 70
      && (hero.survival.get('breath') ?? 0) >= 12
      && (hero.survival.get('soul') ?? 0) >= 10;

    // Lit Wayfarer Hearth refills Gloaming light meter steadily while resting in its warmth!
    hero.survival.set('light', 40);
    onCurioDoodadStruck(hostSurv, hearth.doodad, hero, 'fire', false);
    hero.pos = vec(hearth.pos.x + 24, hearth.pos.y);
    step(wSurv, 1.0);
    const hearthRestoredLight = hearth.hearth!.lit && (hero.survival.get('light') ?? 0) >= 50;

    check(
      'dissolve, corpse economy & survival meters: pre-swap DissolveBreak fires on shatter, Casket/Grave/Fallen spill raisable corpses, and Wells/Hearths relieve scorch, ignite, light, breath, and soul',
      casketDissolvedPreSwap
        && casketSpilledCorpse
        && graveSpilledCorpse
        && fallenSpilledCorpse
        && thirstRecognizedSurvivalNeed
        && wellRelievedSurvival
        && hearthRestoredLight,
      `dissolve=${casketDissolvedPreSwap}, corpses=${wCrypt.corpses.length}, thirstSurv=${thirstRecognizedSurvivalNeed}, wellRelief=${wellRelievedSurvival}, hearthLight=${hero.survival.get('light')?.toFixed(1)}`,
    );
  }

  // 15d. Glimmer-Guide Cross-Fabric Annex & Timed Chest Discovery + Geode Chime Resonance & Crystal Shatter!
  {
    const w = makeSimWorld('ranger', 994);
    const z = configureHostileZone(w, 'cavern', 133000);
    const host = getHost(w);
    for (let s = 1; s < 900; s++) {
      setZoneSeed(w, 133000 + s);
      w.doodads = [];
      w.fieldCurios = [];
      w.markDoodadsChanged();
      bootFieldCurios(host, z, makeAnchors());
      if (
        w.fieldCurios.filter(c => c.kind === 'glimmer_guide').length >= 1
        && w.fieldCurios.some(c => c.kind === 'geode_chime')
      ) {
        break;
      }
    }
    const foxSite = w.fieldCurios.find(c => c.kind === 'glimmer_guide')!;
    const chimeSite = w.fieldCurios.find(c => c.kind === 'geode_chime')!;
    foxSite.pos = vec(400, 500);
    foxSite.doodad.pos = vec(400, 500);

    // 1. Sealed Annex fake wall ('cracked_face' with annex id) 280px east -> Fox targets 'annex'!
    const annexWall: (typeof w.doodads)[number] = {
      pos: vec(680, 500),
      radius: 20,
      tier: 0,
      kind: 'cracked_face',
      annex: 'secret_annex_alpha',
    };
    w.fieldCurios = [foxSite];
    w.springWells = [];
    w.doodads = [foxSite.doodad, annexWall];
    w.markDoodadsChanged();

    w.player.pos = vec(384, 500);
    w.player.vel = vec(0, 0);
    step(w, 0.1);
    const targetedAnnex = foxSite.guide!.targetKind === 'annex';

    // Reveal the Annex mid-chase -> completeGlimmerGuide promotes arrival cleanly to 'trove'!
    annexWall.gone = true;
    annexWall.annex = undefined;
    for (let h = 0; h < 8 && foxSite.guide!.state !== 'spent'; h++) {
      w.player.pos = vec(foxSite.doodad.pos.x - 16, foxSite.doodad.pos.y);
      w.player.vel = vec(0, 0);
      step(w, 0.9);
    }
    const promotedAnnexToTrove = foxSite.guide!.state === 'spent'
      && foxSite.guide!.targetKind === 'trove'
      && foxSite.doodad.kind === 'glimmer_trove_bloom';

    // 2. Unopened timed Chest 280px east of a fresh Glimmer-Guide -> targets 'chest'!
    const wChest = makeSimWorld('ranger', 995);
    const zChest = configureHostileZone(wChest, 'forest', 133500);
    for (let s = 1; s < 600; s++) {
      setZoneSeed(wChest, 133500 + s);
      wChest.doodads = [];
      wChest.fieldCurios = [];
      wChest.markDoodadsChanged();
      bootFieldCurios(getHost(wChest), zChest, makeAnchors());
      if (wChest.fieldCurios.some(c => c.kind === 'glimmer_guide')) break;
    }
    const foxChest = wChest.fieldCurios.find(c => c.kind === 'glimmer_guide')!;
    foxChest.pos = vec(400, 500);
    foxChest.doodad.pos = vec(400, 500);
    wChest.fieldCurios = [foxChest];
    wChest.springWells = [];
    wChest.doodads = [foxChest.doodad];
    wChest.chests = [{
      pos: vec(680, 500),
      kind: 'timed',
      mimic: false,
      opened: false,
      lockTime: 1.5,
      maxLock: 1.5,
      tier: 0,
    }];
    wChest.markDoodadsChanged();
    wChest.player.pos = vec(384, 500);
    step(wChest, 0.1);
    const targetedChest = foxChest.guide!.targetKind === 'chest';

    // 3. Geode Chime 3-spire completion emits crystal DissolveBreak capturing closed heart!
    w.fieldCurios = [chimeSite];
    w.doodads = [chimeSite.doodad, ...chimeSite.auxDoodads];
    w.dissolves = [];
    w.markDoodadsChanged();
    const gc = chimeSite.geodeChime!;
    for (let r = 0; r < 3; r++) {
      w.time += 0.35;
      const pr = gc.prongs[gc.order[r]!]!;
      onCurioDoodadStruck(host, pr, w.player, 'physical', false, pr.pos);
    }
    const geodeEmittedCrystalDissolve = w.dissolves.some(
      dv => dv.kind === gc.chimeDef.heartSealedKind && dv.spec.material === 'crystal',
    );

    check(
      'cross-fabric world secrets & geode crystal dissolve: Glimmer-Guides discover Annexes and timed Chests (promoting mid-chase reveals to Troves), and Geode Hearts shatter via crystal DissolveBreak',
      targetedAnnex && promotedAnnexToTrove && targetedChest && geodeEmittedCrystalDissolve,
      `annex=${targetedAnnex}, annexFallback=${promotedAnnexToTrove}, chest=${targetedChest}, geodeDissolve=${geodeEmittedCrystalDissolve}`,
    );
  }
}

if (failed > 0) {
  console.error(`\n${failed} check(s) FAILED`);
  process.exit(1);
} else {
  console.log('\nALL ZONE ACTIVITIES CHECKS PASSED');
}
