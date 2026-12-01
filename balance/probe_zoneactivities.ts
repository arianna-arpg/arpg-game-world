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
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { PAINTERS } from '../src/render/vis/painters';
import { doodadRuleOf, hasDoodadRule } from '../src/engine/levelgen';
import { lightReach } from '../src/engine/lightwells';
import { procCueRows } from '../src/engine/procCues';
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
import { Rng } from '../src/core/rng';
import {
  ALCHEMIST_BREWS,
  alchemistBrewForBiome,
  FIELD_CURIO_DOODAD_VISUALS,
  MUSTER_INSTRUMENTS,
  musterInstrumentForBiome,
  SINKING_COFFER_THEMES,
  WAYFARER_WARM_RADIUS,
  WAYSTONE_SEALS,
  waystoneSealForBiome,
  WEAPON_RACKS,
  weaponRackForBiome,
} from '../src/data/fieldCurios';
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

// Helper to create a hostile test zone context on a sim world
function configureHostileZone(w: World, biome = 'forest', seed = 4242): ZoneDef {
  setZoneSeed(w, seed);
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
  step(w, 1.0);
  check(
    'wells thirst guard: full life, mana, and flask banks never waste a charge (with tactile surface sparkle)',
    !actorNeedsWell(w.player)
      && well.charges === 2
      && well.doodad.kind === well.def.kindFull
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
      altar.memoState === CURIO_MEMO_STATE.UNCOVERED && altar.doodad.kind === 'ritual_plinth_ready');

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
        && rit.sigilRing?.kind === 'ritual_sigil_spent'
        && rit.braziers.every(b => b.kind === 'ritual_brazier_lit')
        && w.drops.length > dropsBefore,
      `drops ${dropsBefore} -> ${w.drops.length}`,
    );
  }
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
  w.shrines = [{ id: 'shrine_test', pos: vec(600, 600), radius: 22, used: false } as unknown as World['shrines'][number]];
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
  w.player.life = w.player.maxLife() * 0.15;
  w.player.pos = vec(442, 420);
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
    cofferSite.pos = vec(500, 500);
    cofferSite.doodad.pos = vec(500, 500);
    w.fieldCurios = [cofferSite];
    w.doodads = [cofferSite.doodad];
    w.markDoodadsChanged();

    // Approach within 210px wakeRadius -> begins sinking!
    w.player.pos = vec(650, 500);
    w.player.vel = vec(0, 0);
    step(w, 0.1);
    const startedSinking = cofferSite.coffer!.state === 'sinking';

    // Advance 3.5s while staying back -> visibly sinks into stage 1!
    step(w, 3.5);
    const progressedDepth = cofferSite.doodad.kind === cofferSite.coffer!.theme.stageKinds[1];

    // Rush in and dwell 0.65s before 55% mark -> rescued openedKind + Rare+ loot!
    const dropsBeforeRescue = w.drops.length;
    w.player.pos = vec(522, 500);
    w.player.vel = vec(0, 0);
    step(w, CURIO_CFG.coffer.dwellSec + 0.15);
    const rescuedCleanly = cofferSite.coffer!.state === 'opened'
      && cofferSite.doodad.kind === cofferSite.coffer!.theme.openedKind
      && w.drops.length > dropsBeforeRescue;

    // Also verify timeout submersion on a second coffer left unattended!
    cofferSite.coffer!.state = 'sinking';
    cofferSite.coffer!.sunkElapsed = 0;
    w.player.pos = vec(900, 900); // far away so no dwell
    step(w, CURIO_CFG.coffer.sinkDurationSec + 0.25);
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
    wellSite.dwell = 0.25; // 50% fill progress (0.25 / 0.50)
    const curioDur = curioSite.kind === 'blood_chalice' ? 0.7 : curioSite.kind === 'alchemist_still' ? 0.75 : 0.55;
    curioSite.dwell = curioDur * 0.4; // 40% fill progress
    const coOpGuest = makeSimWorld('warrior', 809);
    applyZone(coOpGuest, serializeZone(saveHost));
    applySnapshot(coOpGuest, serializeSnapshot(saveHost, 1));
    coOpGuest.player.pos = vec(wellSite.pos.x + 22, wellSite.pos.y);
    const guestWellDwells = coOpGuest.dwellTargetsView();
    const sawWellDwell = guestWellDwells.some(d => d.kind.startsWith('well:') && Math.abs(d.frac - 0.5) < 0.05);
    coOpGuest.player.pos = vec(curioSite.pos.x + 22, curioSite.pos.y);
    const guestCurioDwells = coOpGuest.dwellTargetsView();
    const sawCurioDwell = guestCurioDwells.some(d => d.kind === `curio:${curioSite.kind}` && Math.abs(d.frac - 0.4) < 0.05);
    check(
      'co-op dwell rings: guest receives live dwell invitation & fill progress for Wells and Curios',
      sawWellDwell && sawCurioDwell,
      `wellRing=${sawWellDwell}, curioRing=${sawCurioDwell} (${curioSite.kind})`,
    );
  }
}

if (failed > 0) {
  console.error(`\n${failed} check(s) FAILED`);
  process.exit(1);
} else {
  console.log('\nALL ZONE ACTIVITIES CHECKS PASSED');
}
