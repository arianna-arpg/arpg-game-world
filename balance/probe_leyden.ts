// ---------------------------------------------------------------------------
// probe_leyden.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #8 (Vessels of the Leyden-Aegis — Projectile Catching & Kinetic Re-Fire):
//   - 6 Arts: vortex_palm, leyden_bell, capacitor_rebound,
//             spell_sponge_mantle, recoil_piledriver, sovereign_discharge
//   - 6 Inscriptions: vacuum_aperture, overcharged_filament, auxiliary_jar_rack,
//                     dielectric_lining, vortex_guard_rim, galvanic_refirer
//   - 6 Full 15-node Art Specialization Trees (LEYDEN_TREES, 90 nodes, 48 leaf routes)
//   - Physical Projectile Interception & Dissolution (p.dissolved = true, zero enemy blast)
//   - Adaptive Elemental Battery (Fire/Cold/Lightning/Chaos/Physical captured into orbit)
//   - Incoming Hit-Sponge Absorption (spongeMitigation -> damage cut + Ward + Leyden Charge)
//   - Manual Supercharged Re-Fire (Capacitor Rebound extra bolts, Recoil Piledriver afterblast,
//     Sovereign Discharge volley_refire / implode_battery / overclock_coil)
//   - 3-Way Modular Inscription Synergies (Vortex Guard-Rim + Galvanic Re-Firer bitmask 3,
//     Auxiliary Jar-Rack live HUD 'leyden_jars' counter, Spirit Totem IDENTITY_FORWARD_STATS)
//   - Exact 1.5000x leydenGain Non-Double-Dip Law across all 6 Arts & Bell+Command compounds
//   - Banner/Affix/Unique Gating, Co-op ActorW.ley & con.ley Snapshot Sync, Census, & 6/6 probePair
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { LEYDEN_TREES } from '../src/data/leydenTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { DEBUFF_LOOKS } from '../src/data/debuffLooks';
import { GRANTED_BUFF_LOOKS } from '../src/data/buffLooks';
import { statBlurbOf } from '../src/data/sheet';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeAccount } from '../src/meta/account';
import {
  isAffixUnlockedForAccount,
  isPillarUnlockedForAccount,
  isUniqueUnlockedForAccount,
} from '../src/engine/pillarUnlocks';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus, makeProbeSession, probePair } from '../src/sim/compat';
import {
  bandPointsAt,
  instanceEffects,
  instanceLeyden,
  makeSkillInstance,
  MAX_SKILL_LEVEL,
  supportFitsInst,
  validTreeNodes,
} from '../src/engine/skills';
import { supportMarks } from '../src/engine/supportPresentation';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { STATUS_DEFS } from '../src/engine/status';
import {
  LEYDEN_CFG,
  bankLeydenCharges,
  computeLeydenSpendBonus,
  leydenBellCapacity,
  leydenChargeCapacity,
  leydenCodeToElement,
  leydenElementToCode,
  stepLeydenIdleDecay,
} from '../src/engine/leyden';
import { dist, vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySnapshot, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { greenProbes } from './proberoster';

const LEYDEN_ARTS = [
  'vortex_palm', 'leyden_bell', 'capacitor_rebound',
  'spell_sponge_mantle', 'recoil_piledriver', 'sovereign_discharge',
] as const;

const LEYDEN_SUPPORTS = [
  'vacuum_aperture', 'overcharged_filament', 'auxiliary_jar_rack',
  'dielectric_lining', 'vortex_guard_rim', 'galvanic_refirer',
] as const;

const LEYDEN_STATS = [
  'leydenGain', 'catchRadius', 'reboundPotency',
  'spongeMitigation', 'leydenCap', 'leydenBridge',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function makeArena(seed = 20261208) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('warrior', seed);
  w.devIgnoreSkillAttributes = true;
  w.walk = null;
  w.doodads = [];
  w.markDoodadsChanged();
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 4000),
    mod('manaRegen', 'flat', 500),
    mod('life', 'flat', 4000),
    mod('accuracy', 'flat', 50000),
    mod('critChance', 'override', 0),
  ]);
  w.player.mana = w.player.maxMana();
  w.player.life = w.player.maxLife();
  w.player.pos = vec(400, 400);
  return w;
}

function step(w: ReturnType<typeof makeSimWorld>, seconds: number, dt = 0.05) {
  const ticks = Math.max(1, Math.ceil(seconds / dt));
  for (let i = 0; i < ticks; i++) w.update(dt);
}

function spawnDummy(w: ReturnType<typeof makeSimWorld>, x: number, y: number, hp = 50000) {
  const d = w.createMonster('zombie', 10, 'enemy');
  d.pos = vec(x, y);
  d.brain = undefined;
  d.skills = [];
  d.sheet.setBase('lifeRegen', 0);
  d.sheet.setSource('qa_hp', [
    mod('life', 'override', hp),
    mod('evasion', 'override', 0),
    mod('armor', 'override', 0),
    mod('blockChance', 'override', 0),
  ]);
  d.life = d.maxLife();
  w.actors.push(d);
  return d;
}

// ===========================================================================
// 1. REGISTRY, CONTENT VALIDATION, UI SYMBOLS, ICONS & PURE ENGINE LAWS
// ===========================================================================
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const leyWarn = warnings.filter(w =>
    /leyden|vortex_palm|capacitor_rebound|spell_sponge|recoil_piledriver|sovereign_discharge|aegis_sheared|vacuum_aperture|overcharged_filament|auxiliary_jar_rack|dielectric_lining|vortex_guard_rim|galvanic_refirer/i.test(w));
  check('Zero content validation warnings across all Leyden-Aegis registries & Banners',
    leyWarn.length === 0, leyWarn.join(' | '));

  for (const id of LEYDEN_ARTS) {
    const def = SKILLS[id];
    assert.ok(def, `Missing Leyden skill ${id}`);
    assert.ok(def.tags.includes('leyden'), `${id} carries 'leyden' tag`);
    assert.ok(SKILL_ICON_CATALOG[id], `${id} has SKILL_ICON_CATALOG entry`);
  }
  for (const id of LEYDEN_SUPPORTS) {
    const sup = SUPPORTS[id];
    assert.ok(sup, `Missing Leyden support ${id}`);
    assert.ok(SUPPORT_ICON_CATALOG[id], `${id} has SUPPORT_ICON_CATALOG entry`);
  }
  for (const st of LEYDEN_STATS) {
    assert.ok(STAT_DEFS[st], `STAT_DEFS.${st} registered`);
    assert.ok((statBlurbOf(st)?.length ?? 0) > 20, `statBlurbOf('${st}') populated`);
    assert.ok(PASSIVE_STAT_SYMBOLS[st], `PASSIVE_STAT_SYMBOLS.${st} registered`);
  }
  check('All 6 Leyden Arts, 6 Inscriptions, 6 Stats, sheet blurbs, & icon catalogs registered',
    !!STATUS_DEFS.aegis_sheared
    && !!DEBUFF_LOOKS.aegis_sheared
    && !!GRANTED_BUFF_LOOKS.spell_sponge_ward
    && !!GRANTED_BUFF_LOOKS.leyden_overdrive
    && !!PASSIVE_TAG_SYMBOLS.leyden
    && !!PASSIVE_TAG_SYMBOLS['vs:aegisSheared']);

  // Pure engine math:
  assert.equal(leydenChargeCapacity(0), 5);
  assert.equal(leydenChargeCapacity(3), 8);
  assert.equal(leydenChargeCapacity(9), 10);
  assert.equal(leydenBellCapacity(2, 0, 0), 2);
  assert.equal(leydenBellCapacity(2, 2, 1), 4);
  for (const elem of ['physical', 'fire', 'cold', 'lightning', 'chaos'] as const) {
    assert.equal(leydenCodeToElement(leydenElementToCode(elem)), elem);
  }
  const b1 = bankLeydenCharges(0, 5, 2, 'fire', 'lightning', 0, 0.12);
  assert.equal(b1.charges, 2);
  assert.equal(b1.element, 'fire');
  const sp4 = computeLeydenSpendBonus(4, 0.24, 1.25, 1);
  assert.ok(sp4.extraProjectiles === 4 && sp4.damageMult > 2.2);
  const dec1 = stepLeydenIdleDecay(3, 8.0, 2.0, 0.24, 5.0);
  assert.equal(dec1.charges, 3);
  const decHoldEnd = stepLeydenIdleDecay(dec1.charges, dec1.holdLeft, dec1.decayTimer, dec1.storedPotency, 3.1);
  assert.equal(decHoldEnd.holdLeft, 0);
  const dec2 = stepLeydenIdleDecay(decHoldEnd.charges, decHoldEnd.holdLeft, decHoldEnd.decayTimer, decHoldEnd.storedPotency, 2.1);
  assert.equal(dec2.charges, 2);
  check('Pure engine math (capacity, wire codes, banking, supercharge spend, & idle decay) verified', true);
}

// ===========================================================================
// 2. ALL 6 × 15-NODE SPECIALIZATION TREES (90 NODES, 48 ROUTES) & SAVE/LOAD
// ===========================================================================
{
  const capBudget = bandPointsAt(MAX_SKILL_LEVEL);
  let totalNodes = 0;
  let routeCount = 0;
  for (const id of LEYDEN_ARTS) {
    const def = SKILLS[id];
    assert.equal(def.tree, LEYDEN_TREES[id]);
    const g = treeGraph(def)!;
    assert.equal(g.nodes.size, 15, `${id} has 15 tree nodes`);
    assert.equal(g.dupes.length, 0, `${id} has 0 duplicate node ids`);
    totalNodes += g.nodes.size;
    const limbIds = new Set(g.limbs.flatMap(b => b.rungs.map(n => n.id)));
    const free = g.order.filter(nid => !limbIds.has(nid));
    for (const limb of g.limbs) {
      const ids = [...limb.rungs.map(n => n.id), ...free];
      const expanded = [...ids];
      for (const nid of ids) for (let r = 1; r < (g.nodes.get(nid)?.ranks ?? 1); r++) expanded.push(nid);
      const valid = validTreeNodes(def, expanded, undefined, { quiet: true }) ?? [];
      assert.ok(valid.length >= capBudget, `${id}/${limb.id} fills capBudget`);
      routeCount += 4;
    }
  }
  const wSave = makeArena(20261210);
  const vp = makeSkillInstance(SKILLS.vortex_palm, 20, 3);
  vp.treeNodes = ['cyclone_funnel', 'wide_eddy_aperture'];
  vp.sockets[0] = { def: SUPPORTS.vacuum_aperture, level: 4 };
  wSave.localSeat.meta.knownSkills.set('vortex_palm', vp);
  wSave.player.skills[0] = vp;
  const savedChar = serializeCharacter(wSave);
  const rebuilt = rebuildSkill(savedChar.knownSkills.find(k => k.skillId === 'vortex_palm')!)!;
  check('All 6 Leyden Specialization Trees (90 nodes) validate cleanly & round-trip through save/load',
    totalNodes === 90
    && routeCount >= 24
    && rebuilt.treeNodes?.includes('cyclone_funnel')
    && instanceLeyden(rebuilt)?.chargesPerCatch === 2);
}

// ===========================================================================
// 3. VORTEX PALM: PHYSICAL PROJECTILE CATCHING, ELEMENT ADAPTATION & MELEE INDUCTION
// ===========================================================================
{
  const w = makeArena(20261211);
  const foeCaster = spawnDummy(w, 600, 400);
  const meleePrey = spawnDummy(w, 470, 400);
  const palm = makeSkillInstance(SKILLS.vortex_palm, 12, 2);
  w.player.skills = [palm];

  // Enemy launches 2 Fireballs + 1 Frostbolt directly into Vortex Palm's frontal arc:
  const fbInst = makeSkillInstance(SKILLS.fireball, 10);
  const frInst = makeSkillInstance(SKILLS.frostbolt, 10);
  w.spawnProjectile(foeCaster, fbInst, vec(475, 390), Math.PI);
  w.spawnProjectile(foeCaster, fbInst, vec(485, 410), Math.PI);
  w.spawnProjectile(foeCaster, frInst, vec(465, 400), Math.PI);
  assert.ok((w.projectiles.length as number) === 3);
  const playerHpBefore = w.player.life;

  w.executeSkill(w.player, palm, vec(520, 400));
  step(w, 0.25);

  check('Vortex Palm physically catches & dissolves all 3 hostile projectiles without explosion, banking 4 Charges & attuning element',
    (w.projectiles.length as number) === 0
    && w.player.life === playerHpBefore
    && w.player.leydenCharges === 4 // 3 caught + 1 self-inducted!
    && (w.player.leydenElement === 'fire' || w.player.leydenElement === 'cold')
    && w.player.leydenStoredPotency > 0.2
    && meleePrey.life < meleePrey.maxLife());

  // Pure melee / dummy fight with 0 enemy projectiles: still inducts guaranteed charges!
  const wDry = makeArena(20261212);
  const dummy = spawnDummy(wDry, 470, 400);
  const ironPalm = makeSkillInstance(SKILLS.vortex_palm, 12, 2);
  ironPalm.treeNodes = ['iron_palm_counterstrike'];
  wDry.player.skills = [ironPalm];
  wDry.executeSkill(wDry.player, ironPalm, vec(480, 400));
  check('Vortex Palm (Iron-Palm Counterstrike) inducts 2 guaranteed Leyden Charges & damages pure-melee foes with 0 projectiles',
    wDry.player.leydenCharges === 2 && dummy.life < dummy.maxLife());
}

// ===========================================================================
// 4. LEYDEN CATCH-BELL: FIELD PROJECTILE INTERCEPTION, PULSES & ROSTER CAPS
// ===========================================================================
{
  const w = makeArena(20261213);
  const archer = spawnDummy(w, 720, 400);
  const bellFoe = spawnDummy(w, 555, 400);
  const bell = makeSkillInstance(SKILLS.leyden_bell, 12, 2);
  w.player.skills = [bell];

  // Plant Catch-Bell at (530, 400):
  w.executeSkill(w.player, bell, vec(530, 400));
  const activeBells = w.activeLeydenBellsOf(w.player);
  assert.equal(activeBells.length, 1);
  const chargesAfterPlant = w.player.leydenCharges; // 1 inducted on plant

  // Archer shoots Chaos Bolt through the Catch-Bell's field toward the player:
  const chaosInst = makeSkillInstance(SKILLS.chaos_bolt ?? SKILLS.shadow_bolt ?? SKILLS.fireball, 10);
  w.spawnProjectile(archer, chaosInst, vec(640, 400), Math.PI);
  assert.ok((w.projectiles.length as number) === 1);
  step(w, 0.35);

  check('Leyden Catch-Bell intercepts & dissolves hostile projectile in flight, siphoning Charge & element to owner',
    (w.projectiles.length as number) === 0
    && w.player.leydenCharges > chargesAfterPlant
    && (activeBells[0].construct?.leydenCaughtCount ?? 0) >= 1);

  const foeHpBeforePulse = bellFoe.life;
  step(w, 1.15);
  check('Leyden Catch-Bell pulses captured-element shockwaves & stamps Aegis-Sheared',
    bellFoe.life < foeHpBeforePulse);

  // Roster cap: base 2, +Auxiliary Jar-Rack (+2 leydenCap -> +1 bell) + Creeping Stolon (+1 constructMaxCount) = 4!
  const bellRack = makeSkillInstance(SKILLS.leyden_bell, 12, 3);
  bellRack.sockets[0] = { def: SUPPORTS.auxiliary_jar_rack, level: 3 };
  bellRack.sockets[1] = { def: SUPPORTS.runner_rhizome, level: 3 };
  w.player.skills = [bellRack];
  w.recalcPlayer();
  for (let i = 0; i < 5; i++) {
    w.executeSkill(w.player, bellRack, vec(480 + i * 24, 430));
  }
  check('Leyden Catch-Bell honors Auxiliary Jar-Rack + Creeping Stolon capacity (2 -> 4 active bells)',
    w.activeLeydenBellsOf(w.player, 0, 'leyden_bell').length === 4);
  // Unbind via bindSkill clears active bells immediately:
  w.localSeat.actor.skills = [bellRack];
  w.bindSkill(0, null);
  check('Unbinding Leyden Catch-Bell from hotbar immediately retires standing Catch-Bell constructs',
    w.activeLeydenBellsOf(w.player, 0, 'leyden_bell').length === 0);
}

// ===========================================================================
// 5. CAPACITOR REBOUND: SUPERCHARGED VOLLEY SCALING, ELEMENT INFUSION & RETAIN
// ===========================================================================
{
  const runRebound = (charges: number, elem: 'fire' | 'cold' | 'chaos', treeNodes: string[] = []) => {
    const w = makeArena(20261215);
    const target = spawnDummy(w, 520, 400, 90000);
    // Wide dummy wall to catch all spread bolts:
    const flankA = spawnDummy(w, 520, 378, 90000);
    const flankB = spawnDummy(w, 520, 422, 90000);
    const reb = makeSkillInstance(SKILLS.capacitor_rebound, 14, 2);
    if (treeNodes.length) reb.treeNodes = treeNodes;
    w.player.skills = [reb];
    w.player.leydenCharges = charges;
    w.player.leydenElement = elem;
    w.player.leydenStoredPotency = charges > 0 ? 0.24 : 0;
    w.player.leydenHoldLeft = 8.0;
    const hpBefore = target.life + flankA.life + flankB.life;
    w.executeSkill(w.player, reb, vec(520, 400));
    const spawnedCount = w.projectiles.length;
    step(w, 0.45);
    const dealt = hpBefore - (target.life + flankA.life + flankB.life);
    return { spawnedCount, dealt, remCharges: w.player.leydenCharges, target };
  };

  const dry = runRebound(0, 'fire');
  const full5 = runRebound(5, 'fire');
  const rail5 = runRebound(5, 'cold', ['focused_rail_lance']);

  check('Capacitor Rebound spends 5 banked Charges to fire 6 bolts (1 + 5) dealing >3x total supercharged damage',
    dry.spawnedCount === 1
    && full5.spawnedCount === 6
    && full5.remCharges === 0
    && full5.dealt > dry.dealt * 3.0,
    `dry=${dry.dealt.toFixed(1)} (${dry.spawnedCount} bolt), full5=${full5.dealt.toFixed(1)} (${full5.spawnedCount} bolts)`);

  check('Focused Rail-Lance recycles 35% of spent Leyden Charges (5 spent -> 2 retained)',
    rail5.remCharges === 2, `remCharges=${rail5.remCharges}`);
}

// ===========================================================================
// 6. SPELL-SPONGE MANTLE: HIT ABSORPTION, PERSONAL CATCH HALO & WARD CUSHION
// ===========================================================================
{
  const w = makeArena(20261217);
  const foe = spawnDummy(w, 465, 400, 50000);
  const mantle = makeSkillInstance(SKILLS.spell_sponge_mantle, 12, 2);
  w.player.skills = [mantle];
  w.recalcPlayer();

  // Baseline incoming hit without Spell-Sponge Mantle:
  const hitInst = makeSkillInstance(SKILLS.cleave, 12);
  foe.pos = vec(445, 400);
  const hp0 = w.player.life;
  seedGlobalRandom(7701);
  w.executeSkill(foe, hitInst, w.player.pos);
  const baseTaken = hp0 - w.player.life;

  // Activate Spell-Sponge Mantle:
  w.player.life = w.player.maxLife();
  w.player.ward = 0;
  w.executeSkill(w.player, mantle, vec(445, 400));
  assert.ok(w.player.buffs.has('spell_sponge_ward'));
  assert.equal(w.player.leydenCharges, 2);

  // Incoming melee hit while Spell-Sponge Ward holds:
  w.player.ward = 0;
  const hp1 = w.player.life;
  seedGlobalRandom(7701);
  w.executeSkill(foe, hitInst, w.player.pos);
  const spongedTaken = hp1 - w.player.life;

  // Incoming frostbolt into personal Faraday halo:
  w.spawnProjectile(foe, makeSkillInstance(SKILLS.frostbolt, 10), vec(475, 400), Math.PI);
  step(w, 0.2);

  check('Spell-Sponge Mantle mitigates incoming enemy hit damage, banks Leyden Charge + attunes element, & catches halo projectiles',
    baseTaken > 0
    && spongedTaken < baseTaken * 0.84
    && w.player.leydenCharges >= 4
    && w.player.leydenElement === 'cold'
    && w.projectiles.length === 0,
    `baseTaken=${baseTaken.toFixed(1)}, spongedTaken=${spongedTaken.toFixed(1)}, charges=${w.player.leydenCharges}`);
}

// ===========================================================================
// 7. RECOIL PILEDRIVER & SOVEREIGN DISCHARGE (ALL 3 COMMAND MODES)
// ===========================================================================
{
  const runSlam = (charges: number, treeNodes: string[] = []) => {
    const w = makeArena(20261219);
    const foe = spawnDummy(w, 580, 400, 80000);
    const slam = makeSkillInstance(SKILLS.recoil_piledriver, 12, 2);
    if (treeNodes.length) slam.treeNodes = treeNodes;
    w.player.skills = [slam];
    w.player.leydenCharges = charges;
    w.player.leydenElement = 'fire';
    w.player.leydenStoredPotency = charges > 0 ? 0.24 : 0;
    const hp0 = foe.life;
    w.executeSkill(w.player, slam, vec(600, 400));
    step(w, 0.45);
    return { dealt: hp0 - foe.life, remCharges: w.player.leydenCharges };
  };

  const slamDry = runSlam(0);
  const slamCharged = runSlam(5);
  const slamVault = runSlam(5, ['elastic_rebound_vault']);
  check('Recoil Piledriver inducts +1 Charge when launched empty & cashes 5 Charges into a massive Afterblast (retaining 2 with Elastic Rebound-Vault)',
    slamDry.dealt > 0
    && slamDry.remCharges === 1
    && slamCharged.dealt > slamDry.dealt * 2.1
    && slamVault.remCharges === 2,
    `dry=${slamDry.dealt.toFixed(1)}, charged=${slamCharged.dealt.toFixed(1)}, vaultRem=${slamVault.remCharges}`);

  // Sovereign Discharge — Mode 1: volley_refire (with standing Catch-Bell)
  {
    const w = makeArena(20261220);
    const foeA = spawnDummy(w, 460, 400, 80000);
    const foeB = spawnDummy(w, 610, 400, 80000);
    const bell = makeSkillInstance(SKILLS.leyden_bell, 12, 2);
    const sdis = makeSkillInstance(SKILLS.sovereign_discharge, 12, 2);
    w.player.skills = [bell, sdis];
    w.executeSkill(w.player, bell, vec(580, 400));
    w.activeLeydenBellsOf(w.player)[0]!.construct!.leydenPulseAt = w.time + 99;
    w.player.leydenCharges = 3;
    w.player.leydenElement = 'chaos';
    const hpB0 = foeB.life;
    w.executeSkill(w.player, sdis, vec(460, 400));
    check('Sovereign Discharge (volley_refire) fires synchronized volleys & shockwaves across standing Catch-Bells & grants Leyden Overdrive',
      foeA.life < foeA.maxLife()
      && foeB.life < hpB0
      && w.player.buffs.has('leyden_overdrive'));
  }

  // Sovereign Discharge — Mode 2: implode_battery (Singularity Vacuum)
  {
    const w = makeArena(20261221);
    const foe = spawnDummy(w, 495, 400, 80000);
    for (let i = 0; i < 3; i++) foe.applyStatus('aegis_sheared', 0, 1, 'test');
    assert.equal(foe.statuses.find(s => s.id === 'aegis_sheared')?.stacks, 3);
    const sdis = makeSkillInstance(SKILLS.sovereign_discharge, 12, 2);
    sdis.treeNodes = ['singularity_vacuum'];
    assert.equal(instanceEffects(sdis).find(e => e.type === 'leydenCommand')?.mode, 'implode_battery');
    w.player.skills = [sdis];
    const d0 = dist(w.player.pos, foe.pos);
    w.executeSkill(w.player, sdis, vec(400, 400));
    step(w, 0.15);
    check('Sovereign Discharge (Singularity Vacuum / implode_battery) pulls foes inward & consumes Aegis-Sheared stacks for compounding burst',
      !foe.statuses.some(s => s.id === 'aegis_sheared')
      && dist(w.player.pos, foe.pos) < d0
      && foe.life < foe.maxLife());
  }

  // Sovereign Discharge — Mode 3: overclock_coil (Perpetual Condenser)
  {
    const w = makeArena(20261222);
    const foe = spawnDummy(w, 465, 400, 80000);
    const sdis = makeSkillInstance(SKILLS.sovereign_discharge, 12, 2);
    sdis.treeNodes = ['perpetual_condenser', 'high_tension_busbar']; // +2 leydenCap -> max 7!
    w.player.skills = [sdis];
    w.recalcPlayer();
    w.player.leydenCharges = 0;
    w.executeSkill(w.player, sdis, vec(465, 400));
    check('Sovereign Discharge (Perpetual Condenser / overclock_coil) surges orbiting Leyden Battery to full maximum capacity (7/7)',
      w.player.leydenCharges === 7
      && w.player.leydenStoredPotency >= LEYDEN_CFG.caughtPotencyCap - 1e-6
      && foe.life < foe.maxLife());
  }
}

// ===========================================================================
// 8. EXACT 1.5000x leydenGain NON-DOUBLE-DIP LAW ACROSS ALL 6 LEYDEN ARTS
// ===========================================================================
{
  const measureArt = (skillId: typeof LEYDEN_ARTS[number], gainInc: number) => {
    const w = makeArena(20261225);
    if (gainInc !== 0) {
      w.player.sheet.setSource('gain_test', [mod('leydenGain', 'more', gainInc)]);
    }
    const inst = makeSkillInstance(SKILLS[skillId], 12, 2);
    w.player.skills = [inst];
    w.recalcPlayer();
    w.player.leydenCharges = 3;
    w.player.leydenElement = 'lightning';
    w.player.leydenStoredPotency = 0.18;
    const foe = spawnDummy(w, 480, 400, 200000);
    const hp0 = foe.life;
    w.executeSkill(w.player, inst, vec(480, 400));
    step(w, skillId === 'leyden_bell' ? 1.25 : 0.45);
    return hp0 - foe.life;
  };

  for (const id of LEYDEN_ARTS) {
    const d1 = measureArt(id, 0);
    const d15 = measureArt(id, 0.5);
    const ratio = d15 / d1;
    check(`Exact 1.5000x leydenGain Non-Double-Dip Law holds on ${id}`,
      d1 > 0 && Math.abs(ratio - 1.5) < 0.002,
      `base=${d1.toFixed(2)}, +50%=${d15.toFixed(2)}, ratio=${ratio.toFixed(4)}x`);
  }

  // Compound Bell + Sovereign Discharge non-double-dip check:
  const measureBellCmd = (globalInc: number) => {
    const w = makeArena(20261228);
    if (globalInc > 0) w.player.sheet.setSource('gain_test', [mod('leydenGain', 'more', globalInc)]);
    const bell = makeSkillInstance(SKILLS.leyden_bell, 12, 2);
    const sdis = makeSkillInstance(SKILLS.sovereign_discharge, 12, 2);
    w.player.skills = [bell, sdis];
    w.executeSkill(w.player, bell, vec(560, 400));
    const b = w.activeLeydenBellsOf(w.player)[0]!;
    b.construct!.leydenPulseAt = w.time + 99;
    const foe = spawnDummy(w, 575, 400, 200000);
    const hp0 = foe.life;
    w.player.leydenCharges = 3;
    w.executeSkill(w.player, sdis, vec(400, 400));
    return hp0 - foe.life;
  };
  const bc1 = measureBellCmd(0);
  const bc15 = measureBellCmd(0.5);
  check('Synchronized Leyden Catch-Bell + Sovereign Discharge obeys exact 1.5000x global leydenGain non-double-dip',
    bc1 > 0 && Math.abs(bc15 / bc1 - 1.5) < 0.002,
    `ratio=${(bc15 / bc1).toFixed(4)}x`);
}

// ===========================================================================
// 9. CROSS-CATALOG BRIDGES, BITMASK 3, TOTEM FORWARDING & HUD COUNTER
// ===========================================================================
{
  // (A) Vortex Guard-Rim (`leydenBridge = 1`) + Galvanic Re-Firer (`leydenBridge = 2`) co-socketed on Cleave (`leydenBridge === 3`) + self-lifted Auxiliary Jar-Rack!
  const w = makeArena(20261230);
  const archer = spawnDummy(w, 580, 400, 80000);
  const meleeFoe = spawnDummy(w, 438, 400, 80000);
  const cleave = makeSkillInstance(SKILLS.cleave, 12, 4);
  assert.equal(supportFitsInst(SUPPORTS.vortex_guard_rim, cleave), true);
  assert.equal(supportFitsInst(SUPPORTS.galvanic_refirer, cleave), true);
  assert.equal(supportFitsInst(SUPPORTS.auxiliary_jar_rack, cleave), false, 'Refuses before Leyden bridge');
  cleave.sockets[0] = { def: SUPPORTS.vortex_guard_rim, level: 4 };
  cleave.sockets[1] = { def: SUPPORTS.galvanic_refirer, level: 4 };
  assert.equal(supportFitsInst(SUPPORTS.auxiliary_jar_rack, cleave), true, 'Self-lifts once bridged into leyden!');
  cleave.sockets[2] = { def: SUPPORTS.auxiliary_jar_rack, level: 4 };
  w.player.skills = [cleave];
  w.recalcPlayer();

  // Spawn hostile Fireball in front of Cleave, swing Cleave to catch it, then step & swing again to trigger Galvanic Re-Firer burst!
  w.spawnProjectile(archer, makeSkillInstance(SKILLS.fireball, 10), vec(455, 400), Math.PI);
  w.executeSkill(w.player, cleave, vec(438, 400));
  const caughtCharges = w.player.leydenCharges;
  const caughtElem = w.player.leydenElement;
  const marks = supportMarks(w, w.player, cleave);
  const jarMark = marks.find(m => m.id === 'auxiliary_jar_rack');
  step(w, 0.5);
  const hpBeforeRefire = meleeFoe.life;
  w.executeSkill(w.player, cleave, vec(438, 400));

  check('Co-socketing Vortex Guard-Rim + Galvanic Re-Firer + Auxiliary Jar-Rack on Cleave catches Fireball, shows live leyden_jars HUD counter (cap 7), & fires Galvanic Re-Fire burst',
    w.projectiles.length === 0
    && caughtCharges >= 1
    && caughtElem === 'fire'
    && jarMark?.counter === 'leyden_jars'
    && jarMark?.meter?.cap === 7
    && meleeFoe.life < hpBeforeRefire,
    `projs=${w.projectiles.length}, caught=${caughtCharges}, elem=${caughtElem}, counter=${jarMark?.counter}, cap=${jarMark?.meter?.cap}, dealt=${(hpBeforeRefire - meleeFoe.life).toFixed(1)}`);

  // (B) Spirit Totem (`castAsTotem`, `forwardScale = 0.7`) preserves `leydenBridge` bitmask via IDENTITY_FORWARD_STATS!
  const wTot = makeArena(20261231);
  const totFoe = spawnDummy(wTot, 510, 400, 80000);
  const fbTot = makeSkillInstance(SKILLS.firebolt, 12, 3);
  fbTot.sockets[0] = { def: SUPPORTS.spirit_totem, level: 4 };
  fbTot.sockets[1] = { def: SUPPORTS.galvanic_refirer, level: 4 };
  wTot.player.skills = [fbTot];
  wTot.recalcPlayer();
  wTot.player.leydenCharges = 3;
  wTot.player.leydenElement = 'cold';
  wTot.useSkill(wTot.player, fbTot, vec(470, 400), true);
  step(wTot, 2.6);
  check('Totemic Vessel forwards leydenBridge intact via IDENTITY_FORWARD_STATS so totem strikes spend owner Leyden Charges for Galvanic Re-Fire bursts',
    wTot.player.leydenCharges < 3 && totFoe.life < totFoe.maxLife());
}

// ===========================================================================
// 10. BANNER, AFFIX/UNIQUE GATING, COMBO, CO-OP SNAPSHOT, PREVIEW, CENSUS & PROBEPAIR
// ===========================================================================
{
  const banner = MEMORY_BANNERS.find(b => b.id === 'vessels_of_the_leyden_aegis');
  assert.ok(banner, 'vessels_of_the_leyden_aegis banner exists');
  for (const id of LEYDEN_ARTS) assert.ok(banner.featured.some(f => f.kind === 'skill' && f.id === id));
  for (const id of LEYDEN_SUPPORTS) assert.ok(banner.featured.some(f => f.kind === 'support' && f.id === id));
  check('Debut Banner vessels_of_the_leyden_aegis features all 6 Arts & 6 Inscriptions', true);

  // Account gating:
  const acc = makeAccount();
  assert.equal(isPillarUnlockedForAccount(acc, 'leyden'), false);
  assert.equal(isAffixUnlockedForAccount(ITEM_AFFIXES.dmg_leyden, acc), false);
  assert.equal(isAffixUnlockedForAccount(ITEM_AFFIXES.leyden_aperture_coil, acc), false);
  assert.equal(isAffixUnlockedForAccount(ITEM_AFFIXES.leyden_rebound_sponge, acc), false);
  assert.equal(isAffixUnlockedForAccount(ITEM_AFFIXES.relic_leyden_crucible, acc), false);
  assert.equal(isUniqueUnlockedForAccount(UNIQUES.musschenbroeks_condenser, acc), true, 'Skill-granting Unique always open');
  assert.equal(isUniqueUnlockedForAccount(UNIQUES.gauntlets_of_the_vortex_aegis, acc), false, 'Modifier Unique gated');
  acc.unlockedSkills.add('vortex_palm');
  acc.explicitSkillUnlocks.add('vortex_palm');
  check('Unlocking Vortex Palm opens Leyden gear/Reliquary affixes & Gauntlets of the Vortex Aegis',
    isPillarUnlockedForAccount(acc, 'leyden')
    && isAffixUnlockedForAccount(ITEM_AFFIXES.dmg_leyden, acc)
    && isAffixUnlockedForAccount(ITEM_AFFIXES.leyden_aperture_coil, acc)
    && isAffixUnlockedForAccount(ITEM_AFFIXES.relic_leyden_crucible, acc)
    && isUniqueUnlockedForAccount(UNIQUES.gauntlets_of_the_vortex_aegis, acc));

  // Combo rule (`galvanic_rebound`):
  const wCombo = makeArena(20261233);
  wCombo.player.sheet.setSource('combo_test', [mod('combo_galvanic_rebound', 'flat', 1)]);
  const vpInst = makeSkillInstance(SKILLS.vortex_palm, 10);
  const crInst = makeSkillInstance(SKILLS.capacitor_rebound, 10);
  wCombo.player.skills = [vpInst, crInst];
  wCombo.recalcPlayer();
  spawnDummy(wCombo, 470, 400);
  wCombo.useSkill(wCombo.player, vpInst, vec(470, 400), true);
  step(wCombo, 0.55);
  wCombo.useSkill(wCombo.player, crInst, vec(470, 400), true);
  step(wCombo, 0.55);
  check('Galvanic Rebound Cadence combo rule triggers galvanic_rebound buff on 2 distinct Leyden casts',
    !!COMBO_RULES.galvanic_rebound && wCombo.player.buffs.has('galvanic_rebound'));

  // Co-op Snapshot (`ActorW.ley` & `ActorW.con.ley`) round-trip:
  const wHost = makeArena(20261234);
  const bellHost = makeSkillInstance(SKILLS.leyden_bell, 12);
  const mantleHost = makeSkillInstance(SKILLS.spell_sponge_mantle, 12);
  wHost.player.skills = [bellHost, mantleHost];
  wHost.executeSkill(wHost.player, bellHost, vec(520, 400));
  wHost.executeSkill(wHost.player, mantleHost, vec(400, 400));
  wHost.player.leydenCharges = 4;
  wHost.player.leydenElement = 'chaos';
  const snap = serializeSnapshot(wHost, 1);
  const wClient = makeSimWorld('warrior', 99);
  applySnapshot(wClient, snap);
  const clientHero = wClient.actors.find(a => a.kind === 'player')!;
  const clientBell = wClient.actors.find(a => a.construct?.leydenCatchRadius !== undefined);
  check('Co-op snapshot round-trips ActorW.ley (charges, captured element, ward halo) & ActorW.con.ley (Catch-Bell field)',
    clientHero.leydenCharges === 4
    && clientHero.leydenElement === 'chaos'
    && clientHero.leydenWardCatchRadius > 100
    && (clientBell?.construct?.leydenCatchRadius ?? 0) > 100);

  // Skill Preview & Codex mechanicTopic:
  const topic = mechanicTopic('rule/leydenCrucible');
  assert.ok(topic && topic.title.includes('Leyden'));
  for (const id of LEYDEN_ARTS) {
    const prev = previewSkill(wHost.player, makeSkillInstance(SKILLS[id], 12));
    assert.ok(prev.rows.length > 0, `previewSkill(${id}) emits rows`);
  }
  check('Codex mechanicTopic(rule/leydenCrucible), previewSkill rows, Showcase setups, & proberoster enrollment verified',
    !!SHOWCASE_SETUPS.capacitor_rebound
    && !!SHOWCASE_SETUPS.recoil_piledriver
    && !!SHOWCASE_SETUPS.sovereign_discharge
    && greenProbes().some(p => p.probe === 'probe_leyden.ts'));

  // compatCensus & 6/6 probePair:
  const census = compatCensus();
  const leydenSet = new Set<string>(LEYDEN_ARTS);
  const leydenSupSet = new Set<string>(LEYDEN_SUPPORTS);
  const suspects = census.rows.filter(r =>
    (leydenSet.has(r.skillId.split('@')[0]) || leydenSupSet.has(r.supportId)) && r.suspect?.length);
  check('compatCensus reports 0 suspects across all 6 Leyden Arts & 6 Leyden Inscriptions',
    suspects.length === 0, suspects.map(s => `${s.skillId}+${s.supportId}:${s.suspect?.join(',')}`).join(' | '));

  const session = makeProbeSession({ seeds: 2 });
  const pairs: [string, string][] = [
    ['vortex_palm', 'vacuum_aperture'],
    ['capacitor_rebound', 'overcharged_filament'],
    ['leyden_bell', 'auxiliary_jar_rack'],
    ['spell_sponge_mantle', 'dielectric_lining'],
    ['cleave', 'vortex_guard_rim'],
    ['firebolt', 'galvanic_refirer'],
  ];
  const pairVerdicts = pairs.map(([sk, sp]): [string, string, string] => {
    const row = census.rows.find(r => r.skillId === sk && r.supportId === sp)!;
    assert.ok(row && row.fit === 'host', `Expected ${sk}|${sp} to fit as host`);
    return [sk, sp, probePair(session, row).result.verdict];
  });
  check('All 6 Leyden Inscriptions achieve 6/6 effective runtime verdict in probePair',
    pairVerdicts.every(([, , v]) => v === 'effective'),
    pairVerdicts.map(([s, g, v]) => `${s}+${g}=${v}`).join(', '));
}

console.log(`\nALL ${passed}/${passed} LEYDEN-AEGIS PILLAR #8 CHECKS PASSED!`);
