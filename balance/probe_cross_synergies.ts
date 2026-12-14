// ---------------------------------------------------------------------------
// EXHAUSTIVE MULTI-INSCRIPTION CROSS-SYNERGY PROBE
// Verifies both socket-time tag/mechanism unlocking (across slot orders) AND
// live combat runtime composition across all 5 cross-synergy domains:
//   1. Lifted Ground, Wake, Consecration, & Curse-Field Surfaces
//   2. Projectile, Tether, Fissure, & AoE Blast Compositions
//   3. Movement, Shove, & Wall-Collision Chains
//   4. Multi-Step Elemental Conversions & Per-Element Scaling
//   5. Bespoke Wave A-D DoTs, Contagion, Hexbrand, Economies, Vessels & Broods
// Run: node .\node_modules\tsx\dist\cli.mjs balance\probe_cross_synergies.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { rollSkillDamage } from '../src/engine/damage';
import { guardCapacity } from '../src/engine/guardArtsSpec';
import { mod } from '../src/engine/stats';
import {
  AOE_SHAPE, makeSkillInstance, supportFitsInst,
  type SkillInstance,
} from '../src/engine/skills';

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
  else passed++;
}
const near = (a: number, b: number, eps = 1e-4): boolean => Math.abs(a - b) <= eps;

/** Sequentially sockets `gemIds` one by one, asserting `supportFitsInst` at each step AND after all are seated. */
function canSocketChain(skillId: string, gemIds: string[]): { ok: boolean; inst: SkillInstance; failedAt?: string } {
  const def = SKILLS[skillId];
  const inst = makeSkillInstance(def, 10, Math.max(6, gemIds.length));
  inst.sockets = Array(Math.max(6, gemIds.length)).fill(null);
  for (let i = 0; i < gemIds.length; i++) {
    const sup = SUPPORTS[gemIds[i]];
    if (!sup || !supportFitsInst(sup, inst)) {
      return { ok: false, inst, failedAt: `step ${i} (${gemIds[i]})` };
    }
    inst.sockets[i] = { def: sup, level: 1 };
  }
  for (let i = 0; i < gemIds.length; i++) {
    const sup = SUPPORTS[gemIds[i]];
    if (!supportFitsInst(sup, inst)) {
      return { ok: false, inst, failedAt: `post-seat check (${gemIds[i]})` };
    }
  }
  return { ok: true, inst };
}

seedGlobalRandom(0x514E267);
bootSimEngine();

// ============================================================================
// 1. LIFTED SURFACES, WAKES, CONSECRATIONS, & CURSE FIELDS
// ============================================================================
{
  // 1a. Frost Nova (non-duration AoE) + No Man's Land unlocks duration surface evolutions
  const c1 = canSocketChain('frost_nova', ['no_mans_land', 'tidal_ground', 'overgrowth', 'maddening_miasma', 'lingering']);
  check('1a. Frost Nova + No Man\'s Land unlocks Tidal Ground, Overgrowth, Maddening Miasma & Lingering',
    c1.ok, c1.failedAt ?? '');

  const w = makeSimWorld('magician', 101), p = w.player;
  p.skills[0] = c1.inst;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000)]); p.fillResources();
  w.executeSkill(p, c1.inst, { x: p.pos.x + 40, y: p.pos.y });
  const field = w.zones.find(z => z.inst === c1.inst && z.linger > 0);
  check('1b. No Man\'s Land field inherits sizeOver, zoneGrow, madden bank, and Lingering duration (>2.0s)',
    !!field && !!field.sizeOver && !!field.grow && !!field.madden && field.linger > 2.2,
    field ? `linger=${field.linger.toFixed(2)}` : 'no zone');
}

{
  // 1c. War Cry + Consecrated Echo + Scouring Grit + Apotheosis + Overmend
  const c = canSocketChain('war_cry', ['consecrated_echo', 'scouring_grit', 'apotheosis', 'overmend', 'tidal_ground']);
  check('1c. War Cry + Consecrated Echo unlocks Scouring Grit, Apotheosis, Overmend & Tidal Ground',
    c.ok, c.failedAt ?? '');

  const w = makeSimWorld('warrior', 102), p = w.player;
  p.skills[0] = c.inst;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000)]); p.fillResources();
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = true;
  foe.pos = { x: p.pos.x + 25, y: p.pos.y }; foe.tier = p.tier;
  w.actors.push(foe);

  w.executeSkill(p, c.inst, p.pos);
  for (let i = 0; i < 30; i++) w.update(0.05);
  check('1d. Consecrated Echo + Overmend + Scouring Grit grants absorb ward on overheal AND scours enemies inside',
    p.absorb > 0 && foe.statuses.some(s => s.id === 'scouring_grit_debuff'),
    `absorb=${p.absorb.toFixed(1)}, scoured=${foe.statuses.some(s => s.id === 'scouring_grit_debuff')}`);
}

{
  // 1e. Firebolt + Scorched Wake + Triangle Sigil + Tidal Ground + Maddening Miasma
  const c = canSocketChain('firebolt', ['scorched_wake', 'triangle_sigil', 'tidal_ground', 'maddening_miasma', 'lingering']);
  check('1e. Firebolt + Scorched Wake unlocks Triangle Sigil, Tidal Ground, Maddening Miasma & Lingering',
    c.ok, c.failedAt ?? '');

  const w = makeSimWorld('magician', 103), p = w.player;
  p.skills[0] = c.inst;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000)]); p.fillResources();
  w.executeSkill(p, c.inst, { x: p.pos.x + 300, y: p.pos.y });
  for (let i = 0; i < 20; i++) w.update(0.03);
  const wake = w.zones.find(z => z.inst === c.inst && z.linger > 0);
  check('1f. Scorched Wake patches honor Triangle Sigil shape, Tidal Ground sizeOver, and Maddening Miasma bank',
    !!wake && wake.shape === AOE_SHAPE.triangle && !!wake.sizeOver && !!wake.madden,
    wake ? `shape=${wake.shape}, sizeOver=${!!wake.sizeOver}, madden=${!!wake.madden}` : 'no wake zone');
}

{
  // 1g. Dash + Fire Walker + Tidal Ground + Maddening Miasma + Scouring Grit
  const c = canSocketChain('dash', ['fire_walker', 'tidal_ground', 'maddening_miasma', 'scouring_grit']);
  check('1g. Dash + Fire Walker unlocks Tidal Ground, Maddening Miasma & Scouring Grit',
    c.ok, c.failedAt ?? '');

  // 1h. Despair + Miasmic Ground + Tidal Ground + Overgrowth
  const cm = canSocketChain('despair', ['miasmic_ground', 'tidal_ground', 'overgrowth']);
  check('1h. Despair + Miasmic Ground lifts bare surface to unlock Tidal Ground & Overgrowth',
    cm.ok, cm.failedAt ?? '');
}

// ============================================================================
// 2. PROJECTILE, TETHER, FISSURE, & AOE BLAST COMPOSITIONS
// ============================================================================
{
  // 2a. Firebolt + Linked Flight (chaining) + Taut Wire + Siphoning Strand + Conductive Wire
  const c = canSocketChain('firebolt', ['chaining', 'taut_wire', 'siphoning_strand', 'conductive_wire', 'splitting']);
  check('2a. Firebolt + Linked Flight grants tether tag, unlocking Taut Wire, Siphoning Strand & Conductive Wire',
    c.ok, c.failedAt ?? '');

  const w = makeSimWorld('magician', 201), p = w.player;
  p.skills[0] = c.inst;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000)]); p.fillResources();
  w.executeSkill(p, c.inst, { x: p.pos.x + 260, y: p.pos.y });
  const projs = w.projectiles.filter(pr => pr.caster === p);
  const bareInst = makeSkillInstance(SKILLS.firebolt, 10, 2);
  bareInst.sockets = [{ def: SUPPORTS.chaining, level: 1 }, { def: SUPPORTS.splitting, level: 1 }];
  const w2 = makeSimWorld('magician', 201);
  w2.player.skills[0] = bareInst;
  w2.executeSkill(w2.player, bareInst, { x: w2.player.pos.x + 260, y: w2.player.pos.y });
  const bareLinkDps = w2.projectiles[0]?.linkDps ?? 0;
  check('2b. Linked Flight projectiles gain Taut Wire (+18% more tetherDamage) and Conductive Wire phasing',
    projs.length >= 2 && !!projs[0].phase && (projs[0].linkDps ?? 0) > bareLinkDps * 1.17,
    `linkDps=${projs[0]?.linkDps?.toFixed(2)} vs bare=${bareLinkDps.toFixed(2)}, phase=${projs[0]?.phase}`);
}

{
  // 2c. Firebolt + Sundering Flight + Widening + Lingering + Cloven Flight (forking) + Restless Wound
  const c = canSocketChain('firebolt', ['sundering_flight', 'widening', 'lingering', 'forking', 'restless_wound']);
  check('2c. Firebolt + Sundering Flight grants [fissure, aoe, duration], unlocking Widening, Lingering & Restless Wound',
    c.ok, c.failedAt ?? '');

  const w = makeSimWorld('magician', 202), p = w.player;
  p.skills[0] = c.inst;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000), mod('accuracy', 'override', 99999)]); p.fillResources();
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = true;
  foe.sheet.setSource('qa', [mod('life', 'flat', 50000)]); foe.fillResources();
  foe.pos = { x: p.pos.x + 90, y: p.pos.y }; foe.tier = p.tier;
  w.actors.push(foe);
  w.executeSkill(p, c.inst, foe.pos);
  for (let i = 0; i < 20; i++) w.update(0.02);
  const children = w.projectiles.filter(pr => pr.caster === p);
  check('2d. Forked Sundering Flight children maintain distinct non-aliased fisChain arrays',
    children.length === 2 && children[0].fisChain !== children[1].fisChain,
    `children=${children.length}`);
}

{
  // 2e. Firebolt + Colossal Projectiles + Pulsating Missiles
  const c = canSocketChain('firebolt', ['colossal', 'pulsating_missiles']);
  const w = makeSimWorld('magician', 203), p = w.player;
  p.skills[0] = c.inst;
  w.executeSkill(p, c.inst, { x: p.pos.x + 200, y: p.pos.y });
  const pr = w.projectiles[0];
  const baseR = (SKILLS.firebolt.delivery as { radius: number }).radius;
  check('2e. Pulsating Missiles breathes multiplicatively off Colossal Projectiles\' 1.35x hitbox radius',
    c.ok && !!pr && near(pr.radius0 ?? 0, baseR * 1.35, 0.01) && (pr.pulse ?? 0) > 0,
    `radius0=${pr?.radius0} vs expected=${baseR * 1.35}`);

  // 2f. AoE blast-granting inscriptions unlock Widening on non-AoE projectile/strike hosts
  check('2f. Rolling Detonation, Detonating Passage, Splintering Impact & Exterminator unlock Widening on Firebolt',
    canSocketChain('firebolt', ['fulminate', 'widening']).ok
    && canSocketChain('firebolt', ['detonating_passage', 'widening']).ok
    && canSocketChain('firebolt', ['splash', 'widening']).ok
    && canSocketChain('firebolt', ['exterminator', 'widening']).ok);
}

// ============================================================================
// 3. MOVEMENT, SHOVE, & WALL-COLLISION SYNERGIES
// ============================================================================
{
  // 3a. Bare Dash refuses Crushing Impact & Battering Ram; Dash + Terminal Velocity unlocks BOTH + Widening!
  const bareDash = makeSkillInstance(SKILLS.dash, 10, 4);
  const refusedBare = !supportFitsInst(SUPPORTS.crushing_impact, bareDash)
    && !supportFitsInst(SUPPORTS.battering_ram, bareDash);
  const c = canSocketChain('dash', ['terminal_velocity', 'crushing_impact', 'battering_ram', 'widening']);
  check('3a. Bare Dash refuses Crushing Impact/Battering Ram, while Dash + Terminal Velocity unlocks both + Widening',
    refusedBare && c.ok, c.failedAt ?? '');

  // Live collision proc test on 0-baseDamage Dash + Terminal Velocity + Crushing Impact + Battering Ram:
  const w = makeSimWorld('warrior', 301), p = w.player;
  p.skills[0] = c.inst;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000), mod('accuracy', 'override', 99999)]); p.fillResources();
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = false;
  foe.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0)]); foe.fillResources();
  foe.pos = { x: p.pos.x + 60, y: p.pos.y }; foe.tier = p.tier;
  w.actors.push(foe);

  (w as any).moveBlast(p, c.inst, { x: foe.pos.x - 12, y: foe.pos.y }, 'arrive');
  const gotPushed = !!foe.push && Math.hypot(foe.push.vx, foe.push.vy) > 40;
  const lifeBefore = foe.life;
  (w as any).rollCollisionProcs(p, c.inst, foe);
  check('3b. Dash + Terminal Velocity + Battering Ram + Crushing Impact shoves foes and deals real wall-crush damage',
    gotPushed && foe.life < lifeBefore,
    `pushed=${gotPushed}, crushDmg=${(lifeBefore - foe.life).toFixed(1)}`);

  // 3c. Firebolt + Heavy Caliber unlocks Crushing Impact on ranged projectiles
  const hc = canSocketChain('firebolt', ['heavy_caliber', 'crushing_impact']);
  check('3c. Firebolt + Heavy Caliber lifts meleeOrShove to unlock Crushing Impact',
    !supportFitsInst(SUPPORTS.crushing_impact, makeSkillInstance(SKILLS.firebolt, 10, 2)) && hc.ok,
    hc.failedAt ?? '');
}

// ============================================================================
// 4. MULTI-STEP ELEMENTAL CONVERSIONS & PER-ELEMENT DAMAGE SCALING
// ============================================================================
{
  // 4a. Cleave + Flameforged unlocks Fire supports (Ashen Corruption, Brimstone Tithe, Fanned Embers, Sunbaked Edge)
  const c = canSocketChain('cleave', ['flameforged', 'ashen_corruption', 'brimstone_tithe', 'combustion']);
  check('4a. Cleave + Flameforged unlocks Ashen Corruption, Brimstone Tithe & Fanned Embers',
    c.ok, c.failedAt ?? '');

  // 4b. Verify Brimstone Tithe (+20% more ['fire']) scales ONLY converted Fire, NOT unconverted Physical!
  const w = makeSimWorld('warrior', 401), p = w.player;
  const synthPhys = makeSkillInstance({
    ...SKILLS.cleave,
    id: '__conv_test',
    baseDamage: { physical: [100, 100] },
  }, 1, 4);
  p.sheet.setSource('zero', [mod('critChance', 'override', 0), mod('strength', 'override', 0)]);
  synthPhys.sockets = [{ def: SUPPORTS.flameforged, level: 1 }];
  const pktNoTithe = rollSkillDamage(p, synthPhys);
  synthPhys.sockets = [{ def: SUPPORTS.flameforged, level: 1 }, { def: SUPPORTS.brimstone_tithe, level: 1 }];
  const pktTithe = rollSkillDamage(p, synthPhys);
  check('4b. Brimstone Tithe (+20% more Fire) scales converted Fire slice by 1.20x while leaving unconverted Physical untouched',
    near(pktTithe.amounts.physical ?? 0, pktNoTithe.amounts.physical ?? 0, 0.01)
    && near(pktTithe.amounts.fire ?? 0, (pktNoTithe.amounts.fire ?? 0) * 1.20, 0.01),
    `phys: ${pktNoTithe.amounts.physical?.toFixed(2)} -> ${pktTithe.amounts.physical?.toFixed(2)}; fire: ${pktNoTithe.amounts.fire?.toFixed(2)} -> ${pktTithe.amounts.fire?.toFixed(2)}`);

  // 4c. Verify Refraction brightens each 10% elemental slice by 1.06x without triple-stacking on Physical!
  const baseOnly = makeSkillInstance({ ...SKILLS.cleave, id: '__refr_base', baseDamage: { physical: [100, 100] } }, 1, 2);
  const pktBase = rollSkillDamage(p, baseOnly);
  const refrInst = makeSkillInstance({ ...SKILLS.cleave, id: '__refr_test', baseDamage: { physical: [100, 100] } }, 1, 2);
  refrInst.sockets = [{ def: SUPPORTS.refraction, level: 1 }];
  const pktRefr = rollSkillDamage(p, refrInst);
  const rawP = pktBase.amounts.physical ?? 100;
  check('4c. Refraction converts 10% each to Fire/Cold/Lightning at 1.06x each while leaving 70% Physical uninflated',
    near(pktRefr.amounts.physical ?? 0, rawP * 0.70, 0.02)
    && near(pktRefr.amounts.fire ?? 0, rawP * 0.10 * 1.06, 0.02)
    && near(pktRefr.amounts.cold ?? 0, rawP * 0.10 * 1.06, 0.02)
    && near(pktRefr.amounts.lightning ?? 0, rawP * 0.10 * 1.06, 0.02),
    `phys=${pktRefr.amounts.physical?.toFixed(2)}, fire=${pktRefr.amounts.fire?.toFixed(2)}`);

  // 4d. Full 3-step conversion chain: Lightning Bolt + Cryo-Conduction -> Thermic Inversion -> Ashen Corruption
  const chain3 = canSocketChain('lightning_bolt', ['cryo_conduction', 'thermic_inversion', 'ashen_corruption']);
  const lb = makeSkillInstance({ ...SKILLS.lightning_bolt, id: '__lb_chain', baseDamage: { lightning: [160, 160] } }, 1, 4);
  lb.sockets = [
    { def: SUPPORTS.cryo_conduction, level: 1 },
    { def: SUPPORTS.thermic_inversion, level: 1 },
    { def: SUPPORTS.ashen_corruption, level: 1 },
  ];
  const pktChain = rollSkillDamage(p, lb);
  check('4d. 3-step conversion chain (Lightning -> Cold -> Fire -> Chaos) splits 50% / 25% / 12.5% / 12.5% in one hit',
    chain3.ok
    && near(pktChain.amounts.lightning ?? 0, 80, 0.1)
    && near(pktChain.amounts.cold ?? 0, 40, 0.1)
    && near(pktChain.amounts.fire ?? 0, 20, 0.1)
    && near(pktChain.amounts.chaos ?? 0, 20, 0.1),
    JSON.stringify(pktChain.amounts));

  // 4e. Cleave + Flameforged + Fanned Embers spawns Ember Fans on cast; Frostbolt + Thermic Inversion consumes Hallowed Flame!
  const wf = makeSimWorld('warrior', 402), pf = wf.player;
  const flCleave = canSocketChain('cleave', ['flameforged', 'combustion', 'hallowed_flames']).inst;
  const convFrost = canSocketChain('frostbolt', ['thermic_inversion']).inst;
  pf.skills[0] = flCleave; pf.skills[1] = convFrost;
  pf.sheet.setSource('qa', [mod('mana', 'flat', 5000), mod('accuracy', 'override', 99999)]); pf.fillResources();
  const foe = wf.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = true;
  foe.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0)]); foe.fillResources();
  foe.pos = { x: pf.pos.x + 35, y: pf.pos.y }; foe.tier = pf.tier;
  wf.actors.push(foe);

  wf.executeSkill(pf, flCleave, foe.pos);
  const fanSpawned = ((wf as any).emberFans?.length ?? 0) > 0;
  (wf as any).resolveHit(pf, flCleave, foe, 1, 0, undefined, true);
  const branded = foe.statuses.some(s => s.id === 'hallowed_flame');
  const lifePreConsume = foe.life;
  (wf as any).resolveHit(pf, convFrost, foe, 1, 0, undefined, true);
  const consumed = !foe.statuses.some(s => s.id === 'hallowed_flame') && (lifePreConsume - foe.life) > 0;
  check('4e. Converted Fire Cleave spawns Fanned Embers, and Frostbolt + Thermic Inversion consumes Hallowed Flame',
    fanSpawned && branded && consumed,
    `fan=${fanSpawned}, branded=${branded}, consumed=${consumed}`);
}

// ============================================================================
// 5. BESPOKE DOTS, CONTAGION, HEXBRAND, ECONOMIES, VESSELS, & BROODS
// ============================================================================
{
  // 5a. Firebolt + Envenomed Tips unlocks Virulence, Final Bloom, Septic Bargain, Malpractice & feeds Cast on Poison
  const c = canSocketChain('firebolt', ['envenomed_tips', 'virulence', 'final_bloom', 'septic_bargain', 'malpractice']);
  check('5a. Firebolt + Envenomed Tips lifts affliction, unlocking Virulence, Final Bloom, Septic Bargain & Malpractice',
    c.ok, c.failedAt ?? '');

  const w = makeSimWorld('magician', 501), p = w.player;
  const trigNova = canSocketChain('frost_nova', ['cast_on_poison']).inst;
  p.skills[0] = c.inst;
  p.skills[1] = trigNova;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000), mod('accuracy', 'override', 99999), mod('dotPropagates', 'flat', 1), mod('finalBloomChance', 'flat', 1)]);
  p.fillResources();

  const foeA = w.createMonster('zombie', 10, 'enemy');
  const foeB = w.createMonster('zombie', 10, 'enemy');
  const foeC = w.createMonster('zombie', 10, 'enemy');
  for (const [idx, f] of [foeA, foeB, foeC].entries()) {
    f.skills = []; f.brain = undefined; f.anchored = true; f.tier = p.tier;
    f.sheet.setSource('qa', [mod('life', 'flat', 5000), mod('evasion', 'override', 0)]); f.fillResources();
    f.pos = { x: p.pos.x + 80 + idx * 32, y: p.pos.y };
    w.actors.push(f);
  }

  // Cast 1 arms Envenomed Tips; immediate Cast 2 (0.2s later) must NOT re-arm (6s cooldown!)
  w.executeSkill(p, c.inst, foeA.pos);
  for (let i = 0; i < 12; i++) w.update(0.02);
  const vc = foeA.statuses.find(s => s.id === 'venom_coat');
  const cast1Armed = !!vc && (vc.finalBloomChance ?? 0) > 0 && (vc.rupture ?? 0) > 0 && (trigNova.state?.trigAccum ?? 0) >= 1;

  w.executeSkill(p, c.inst, foeC.pos);
  const immediateProj = w.projectiles.find(pr => pr.caster === p);
  const cdRespected = !immediateProj?.envenomedDps;
  check('5b. Envenomed Tips stamps Final Bloom + Malpractice rupture, feeds Cast on Poison, and enforces 6s cooldown across direct casts',
    cast1Armed && cdRespected,
    `armed=${cast1Armed}, cdRespected=${cdRespected}, trigAccum=${trigNova.state?.trigAccum}`);

  // 5c. Virulence + Final Bloom contagion chain: killing foeA spreads venom_coat to foeB WITH finalBloomChance preserved,
  // and killing foeB detonates Final Bloom onto adjacent foeC!
  w.projectiles.length = 0;
  w.kill(foeA, false, p);
  const spreadVc = foeB.statuses.find(s => s.id === 'venom_coat');
  const cLifeBefore = foeC.life;
  w.kill(foeB, false, p);
  check('5c. Virulence contagion preserves Final Bloom metadata so secondary infected corpses also detonate',
    !!spreadVc && (spreadVc.finalBloomChance ?? 0) > 0 && foeC.life < cLifeBefore,
    `spreadBloom=${spreadVc?.finalBloomChance}, foeCDmg=${(cLifeBefore - foeC.life).toFixed(1)}`);
}

{
  // 5d. Seize + Crushing Hold unlocks Sanguine Feast (affliction:bleed) and triggers Bloodletter's Rhythm Fury gain
  const c = canSocketChain('seize', ['crushing_hold', 'sanguine_feast', 'bloodletters_rhythm']);
  check('5d. Seize + Crushing Hold lifts affliction:bleed to unlock Sanguine Feast', c.ok, c.failedAt ?? '');

  // 5e. Cleave + Stunning Blows lifts status:stacking to unlock Suppuration (+max Off-Balance stacks)
  const cs = canSocketChain('cleave', ['stunning', 'suppuration']);
  check('5e. Cleave + Stunning Blows lifts status:stacking to unlock Suppuration', cs.ok, cs.failedAt ?? '');

  // 5f. Despair + Hexbrand + Grim Sentence + Profane Detonation + Umbral Penetration (Grim Sentence lifts strikes!)
  const ch = canSocketChain('despair', ['curse_on_hit', 'grim_sentence', 'hex_blast', 'umbral_penetration']);
  check('5f. Despair + Hexbrand + Grim Sentence + Profane Detonation lifts strikes to unlock Umbral Penetration',
    ch.ok, ch.failedAt ?? '');

  const w = makeSimWorld('magician', 502), p = w.player;
  const bolt = makeSkillInstance({ ...SKILLS.firebolt, id: '__fixed_bolt', baseDamage: { fire: [10, 10] } }, 10, 2);
  p.skills[0] = bolt;
  p.skills[1] = ch.inst;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000), mod('accuracy', 'override', 99999), mod('critChance', 'override', 0), mod('willpower', 'flat', 30), mod('intelligence', 'flat', 30)]);
  p.fillResources();
  w.useSkill(p, ch.inst, p.pos, true); // toggle Hexbrand on
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = true; foe.tier = p.tier;
  foe.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0)]); foe.fillResources();
  foe.pos = { x: p.pos.x + 50, y: p.pos.y };
  w.actors.push(foe);

  const preHit1 = foe.life;
  (w as any).resolveHit(p, bolt, foe, 1, 0, undefined, true); // Hit 1 applies curse + plants Hexbrand Profane Detonation zone!
  const hit1Dmg = preHit1 - foe.life;
  const hexZonePlanted = w.zones.some(z => z.color === '#b06bd4' && !z.exploded);

  const preHit2 = foe.life;
  (w as any).resolveHit(p, bolt, foe, 1, 0, undefined, true); // Hit 2 triggers Grim Sentence flat Chaos hit on already-cursed foe!
  const hit2Dmg = preHit2 - foe.life;
  check('5g. Hexbrand plants Profane Detonation delayed blast on hit AND triggers Grim Sentence flat Chaos burst on cursed re-hit',
    hexZonePlanted && hit2Dmg > hit1Dmg + 5,
    `hexZone=${hexZonePlanted}, hit2Dmg=${hit2Dmg.toFixed(1)} vs hit1Dmg=${hit1Dmg.toFixed(1)}`);
}

// ============================================================================
// 6. ECONOMIES: MULTI-FEAST CHARGES, UNTOUCHED MIGHT + SERENE POWER, & CAST BARS
// ============================================================================
{
  // 6a. Gyre Hurl (native optional fury spender) + Slow Brew + Ravening keeps native blades AND multiplies both feasts!
  const c = canSocketChain('gyre_hurl', ['slow_brew', 'ravening']);
  const w = makeSimWorld('warrior', 601), p = w.player;
  p.skills[0] = c.inst;
  p.charges.set('gyre', 3);
  p.charges.set('frenzy', 3);
  p.charges.set('brew', 4);
  const cc = (w as any).consumeChargeCost(p, c.inst) as { mult: number; consumed: number };
  check('6a. Gyre Hurl + Slow Brew + Ravening consumes all three charge pools via instanceSideFeasts while preserving native consumed count',
    c.ok && cc.consumed === 3 && (p.charges.get('gyre') ?? 0) === 0 && (p.charges.get('frenzy') ?? 0) === 0 && (p.charges.get('brew') ?? 0) === 0 && cc.mult > 1.70,
    `consumed=${cc.consumed}, mult=${cc.mult.toFixed(3)}, brewLeft=${p.charges.get('brew')}`);
}

{
  // 6b. Untouched Might + Serene Power: spending ES clears fullEs immediately on payCost unless Ward covers the 35% cost share!
  const c = canSocketChain('firebolt', ['untouched_might', 'serene_power']);
  const costlySpell = makeSkillInstance({ ...SKILLS.firebolt, id: '__costly_bolt', manaCost: 30, baseDamage: { fire: [20, 20] } }, 10, 4);
  costlySpell.sockets = c.inst.sockets;
  const w = makeSimWorld('magician', 602), p = w.player;
  p.skills[0] = costlySpell;
  p.sheet.setSource('qa', [mod('mana', 'flat', 500), mod('energyShield', 'flat', 80), mod('critChance', 'override', 0)]);
  p.fillResources();
  p.ward = 0;
  p.refreshConditions();

  // Without Ward: payCost drains 10.5 ES below maxEs and refreshes conditions -> Serene Power ('fullEs') turns OFF!
  p.payCost(p.skillCost(costlySpell));
  const pktDrainedEs = rollSkillDamage(p, costlySpell);

  // With Ward >= 35% mana cost: Ward absorbs the share, ES stays at 100%, BOTH Untouched Might AND Serene Power stay ON!
  p.fillResources();
  p.ward = 100;
  p.refreshConditions();
  p.payCost(p.skillCost(costlySpell));
  const pktWardProtected = rollSkillDamage(p, costlySpell);
  check('6b. Untouched Might + Serene Power disables fullEs bonus when ES pays the share, and rewards Ward builds with both bonuses',
    c.ok && p.es === p.maxEs() && near(pktWardProtected.amounts.fire ?? 0, (pktDrainedEs.amounts.fire ?? 0) * 1.18, 0.05),
    `wardProtected=${pktWardProtected.amounts.fire?.toFixed(2)} vs esDrained=${pktDrainedEs.amounts.fire?.toFixed(2)}`);
}

{
  // 6c. Clustered Salvo (+0.22s addedCastTime) lifts longCast on 0.35s skills & castTime on instant skills
  const fb = makeSkillInstance({ ...SKILLS.firebolt, id: '__long_proj', useTime: 0.35 }, 10, 4);
  fb.sockets = [{ def: SUPPORTS.volley, level: 1 }, { def: SUPPORTS.cast_on_crit, level: 1 }, null, null];
  const unlocksSeq = supportFitsInst(SUPPORTS.sequenced_invocation, fb);
  const bareFb = makeSkillInstance({ ...SKILLS.firebolt, id: '__short_proj', useTime: 0.35 }, 10, 4);
  const refusesBareSeq = !supportFitsInst(SUPPORTS.sequenced_invocation, bareFb);
  check('6c. Clustered Salvo (+0.22s addedCastTime) lifts longCast above 0.50s so Sequenced Invocation unlocks alongside Trigger Meta-Gems',
    refusesBareSeq && unlocksSeq);
}

// ============================================================================
// 7. TOTEMIC VESSELS, CONSTRUCT FRACTURE BUILDS, & SUPPORT-SPAWNED MINIONS
// ============================================================================
{
  // 7a. Firebolt + Totemic Vessel unlocks Construct & Duration supports and spawns a Waxy Shell totem!
  const c = canSocketChain('firebolt', ['spirit_totem', 'scion_wax', 'load_bearing_flaw', 'shatterrite', 'lingering']);
  check('7a. Firebolt + Totemic Vessel unlocks Grafting Wax, Structural Flaw, Shatterrite & Lingering',
    c.ok, c.failedAt ?? '');

  const w = makeSimWorld('magician', 701), p = w.player;
  p.skills[0] = c.inst;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000)]); p.fillResources();
  (w as any).plantSpiritTotem(p, c.inst, { x: p.pos.x + 40, y: p.pos.y });
  const totem = w.actors.find(a => a.construct && a.owner === p && !a.dead);
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = true; foe.tier = p.tier;
  foe.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0)]); foe.fillResources();
  foe.pos = { x: (totem?.pos.x ?? p.pos.x + 40) + 15, y: totem?.pos.y ?? p.pos.y };
  w.actors.push(foe);
  const hadWaxyAndBreakable = !!totem && !!totem.waxyShell && !!totem.construct?.breakable && totem.lifespan > 8.5;
  const foePreShatter = foe.life;
  const shatterInst = makeSkillInstance(SKILLS.shatter_totem, 10, 0);
  (w as any).relocationHosts.set(shatterInst, c.inst);
  w.executeSkill(p, shatterInst, p.pos);
  check('7b. Totemic Vessel construct receives Waxy Shell + Structural Flaw + Lingering AND detonates all three payloads under Shatterrite',
    hadWaxyAndBreakable && !!totem?.dead && (foePreShatter - foe.life) > 25,
    `waxyBreak=${hadWaxyAndBreakable}, dead=${totem?.dead}, shatterDmg=${(foePreShatter - foe.life).toFixed(1)}`);
}

{
  // 7c. Resonant Bellow + Structural Flaw + Grafting Wax + Shatterrite construct shatter build!
  const cage = canSocketChain('bone_cage', ['load_bearing_flaw', 'scion_wax', 'shatterrite']).inst;
  const bellow = canSocketChain('war_cry', ['commanding_presence', 'apotheosis']).inst;
  const w = makeSimWorld('warrior', 702), p = w.player;
  p.skills[0] = cage; p.skills[1] = bellow;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000)]); p.fillResources();
  w.executeSkill(p, cage, { x: p.pos.x + 45, y: p.pos.y });
  const segs = w.actors.filter(a => a.construct && a.owner === p && !a.dead);
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = true; foe.tier = p.tier;
  foe.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0)]); foe.fillResources();
  foe.pos = { x: (segs[0]?.pos.x ?? p.pos.x + 45) + 18, y: segs[0]?.pos.y ?? p.pos.y };
  w.actors.push(foe);
  for (const s of segs) s.life = s.maxLife() * 0.30; // next 35% Resonant Bellow fracture will shatter the constructs!
  const foeBefore = foe.life;
  w.executeSkill(p, bellow, p.pos);
  check('7c. Resonant Bellow shattering Structural Flaw + Grafting Wax + Shatterrite constructs triggers violent death & shrapnel explosions',
    segs.length > 0 && segs.every(s => s.dead) && (foeBefore - foe.life) > 40,
    `segs=${segs.length}, dead=${segs.filter(s => s.dead).length}, foeDmg=${(foeBefore - foe.life).toFixed(1)}`);
}

{
  // 7d. Support-spawned minions unlock [minion, duration] supports AND inherit socketed Vicious Brood / Hardy Brood / Lingering!
  const cVein = canSocketChain('firebolt', ['teeming_vein', 'vicious_brood', 'hardy_brood', 'lingering']);
  const cHive = canSocketChain('corpse_explosion', ['hiveborn', 'vicious_brood', 'hardy_brood', 'lingering']);
  const cDom = canSocketChain('cleave', ['dominating_blow', 'vicious_brood', 'hardy_brood', 'lingering']);
  const cBrood = canSocketChain('despair', ['broodclutch', 'vicious_brood', 'hardy_brood', 'lingering']);
  const cPhant = canSocketChain('firebolt', ['summon_phantasm', 'vicious_brood', 'hardy_brood', 'lingering']);
  check('7d. All 5 non-summon minion-spawning inscriptions unlock Vicious Brood, Hardy Brood & Lingering',
    cVein.ok && cHive.ok && cDom.ok && cBrood.ok && cPhant.ok,
    [cVein, cHive, cDom, cBrood, cPhant].find(x => !x.ok)?.failedAt ?? '');

  // Live stat inheritance check on Teeming Vein + Vicious Brood + Hardy Brood + Lingering vs bare Teeming Vein:
  const wBare = makeSimWorld('magician', 703);
  const bareVein = canSocketChain('firebolt', ['teeming_vein']).inst;
  wBare.player.skills[0] = bareVein;
  const mBare = wBare.birthAt(wBare.player, null, { type: 'birth', monsterId: 'broodling', count: [1, 1], cap: 3, duration: 8 }, wBare.player.pos, { host: true, capKey: '__qa_bare', hostInst: bareVein })[0];

  const wBuff = makeSimWorld('magician', 703);
  wBuff.player.skills[0] = cVein.inst;
  const mBuff = wBuff.birthAt(wBuff.player, null, { type: 'birth', monsterId: 'broodling', count: [1, 1], cap: 3, duration: 8 }, wBuff.player.pos, { host: true, capKey: '__qa_buff', hostInst: cVein.inst })[0];

  check('7e. Support-spawned broodlings inherit socketed Vicious Brood damage, Hardy Brood max life, and Lingering lifespan',
    !!mBare && !!mBuff
    && mBuff.maxLife() > mBare.maxLife() * 1.15
    && mBuff.sheet.get('damage') > mBare.sheet.get('damage') * 1.12
    && mBuff.lifespan > mBare.lifespan * 1.20,
    mBare && mBuff ? `life: ${mBare.maxLife().toFixed(1)} -> ${mBuff.maxLife().toFixed(1)}, dmg: ${mBare.sheet.get('damage').toFixed(2)} -> ${mBuff.sheet.get('damage').toFixed(2)}, span: ${mBare.lifespan.toFixed(1)} -> ${mBuff.lifespan.toFixed(1)}` : 'missing broodling');

  // 7f. Live Thrallmaker (dominating_blow) kill-conversion check with Vicious Brood + Hardy Brood + Lingering:
  const wDom = makeSimWorld('warrior', 704), pDom = wDom.player;
  const domInst = makeSkillInstance({ ...SKILLS.cleave, id: '__dom_cleave', baseDamage: { physical: [500, 500] } }, 10, 4);
  domInst.sockets = [
    { def: { ...SUPPORTS.dominating_blow, dominate: { chance: 1, duration: 20, max: 3 } }, level: 1 },
    { def: SUPPORTS.vicious_brood, level: 1 },
    { def: SUPPORTS.hardy_brood, level: 1 },
    { def: SUPPORTS.lingering, level: 1 },
  ];
  pDom.skills[0] = domInst;
  const victim = wDom.createMonster('zombie', 5, 'enemy');
  victim.skills = []; victim.brain = undefined; victim.anchored = true; victim.tier = pDom.tier;
  victim.sheet.setSource('qa', [mod('evasion', 'override', 0)]);
  victim.pos = { x: pDom.pos.x + 25, y: pDom.pos.y };
  wDom.actors.push(victim);
  const rawZombie = wDom.createMonster('zombie', 5, 'enemy');
  (wDom as any).resolveHit(pDom, domInst, victim, 1, 0, undefined, true);
  const thrall = wDom.actors.find(a => a.owner === pDom && !a.dead && a.defId === 'zombie');
  check('7f. Thrallmaker kill-conversion spawns a thrall inheriting Hardy Brood max life, Vicious Brood damage, and Lingering lifespan',
    !!thrall && thrall.maxLife() > rawZombie.maxLife() * 1.20 && thrall.lifespan > 24,
    thrall ? `thrallLife=${thrall.maxLife().toFixed(1)} vs raw=${rawZombie.maxLife().toFixed(1)}, span=${thrall.lifespan.toFixed(1)}` : 'no thrall');

  // 7g. Non-colliding grantsTags: Totemic Vessel and minion-spawning inscriptions never trip excludeTags:['construct'/'minion'] on payload inscriptions!
  const cTotEpi = canSocketChain('firebolt', ['spirit_totem', 'epiphyte_spores', 'scion_wax', 'load_bearing_flaw']);
  const cVeinEpi = canSocketChain('firebolt', ['teeming_vein', 'epiphyte_spores', 'vicious_brood', 'hardy_brood']);
  const cDomMana = canSocketChain('cleave', ['dominating_blow', 'mana_feeder', 'vicious_brood']);
  check('7g. Totemic Vessel and minion-spawning inscriptions compose with Epiphyte Seed-Coat & Mana Feeder without tripping excludeTags',
    cTotEpi.ok && cVeinEpi.ok && cDomMana.ok,
    [cTotEpi, cVeinEpi, cDomMana].find(x => !x.ok)?.failedAt ?? '');
}

// ============================================================================
// 8. UNIFIED SECONDARY PAYLOADS: CONVERSIONS, PENETRATION, SIGILS & POTENCY
// ============================================================================
{
  // 8a. Opportunist's Blade honors host attack/melee tags, Flameforged conversion, Brimstone Tithe, AND socketed Cinder Penetration!
  const wNoPen = makeSimWorld('warrior', 801), pNoPen = wNoPen.player;
  const cleaveConv = canSocketChain('cleave', ['opportunists_blade', 'flameforged', 'brimstone_tithe']).inst;
  const cleavePen = canSocketChain('cleave', ['opportunists_blade', 'flameforged', 'brimstone_tithe', 'cinder_penetration']).inst;
  pNoPen.skills[0] = cleaveConv;
  const foeA = wNoPen.createMonster('zombie', 10, 'enemy');
  foeA.skills = []; foeA.brain = undefined; foeA.anchored = true; foeA.tier = pNoPen.tier;
  foeA.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0), mod('fireRes', 'override', 0.75), mod('armor', 'override', 0)]);
  foeA.fillResources();
  foeA.applyStatus('stun', 0, 5, 'qa');
  wNoPen.actors.push(foeA);
  const preA = foeA.life;
  (wNoPen as any).resolveInscriptionHit(pNoPen, cleaveConv, foeA, { physical: 40 }, "Opportunist's Blade");
  const dmgNoPen = preA - foeA.life;

  const wPen = makeSimWorld('warrior', 801), pPen = wPen.player;
  pPen.skills[0] = cleavePen;
  const foeB = wPen.createMonster('zombie', 10, 'enemy');
  foeB.skills = []; foeB.brain = undefined; foeB.anchored = true; foeB.tier = pPen.tier;
  foeB.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0), mod('fireRes', 'override', 0.75), mod('armor', 'override', 0)]);
  foeB.fillResources();
  foeB.applyStatus('stun', 0, 5, 'qa');
  wPen.actors.push(foeB);
  const preB = foeB.life;
  (wPen as any).resolveInscriptionHit(pPen, cleavePen, foeB, { physical: 40 }, "Opportunist's Blade");
  const dmgWithPen = preB - foeB.life;

  check("8a. Opportunist's Blade converts Physical->Fire via Flameforged, scales Fire slice with Brimstone Tithe, and penetrates Fire Resist via Cinder Penetration",
    dmgNoPen > 0 && dmgWithPen > dmgNoPen * 1.10,
    `withPen=${dmgWithPen.toFixed(2)} vs noPen=${dmgNoPen.toFixed(2)}`);
}

{
  // 8b. Rolling Detonation (fulminate) pierce blast forwards socketed Cinder Penetration & Ashen Corruption conversion!
  const wA = makeSimWorld('magician', 802), pA = wA.player;
  const fbNoPen = canSocketChain('firebolt', ['fulminate']).inst;
  const fbPen = canSocketChain('firebolt', ['fulminate', 'cinder_penetration']).inst;
  pA.skills[0] = fbNoPen;
  const foe1 = wA.createMonster('zombie', 10, 'enemy');
  const foe2 = wA.createMonster('zombie', 10, 'enemy');
  for (const f of [foe1, foe2]) {
    f.skills = []; f.brain = undefined; f.anchored = true; f.tier = pA.tier;
    f.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0), mod('fireRes', 'override', 0.75)]);
    f.fillResources();
    wA.actors.push(f);
  }
  foe1.pos = { x: pA.pos.x + 35, y: pA.pos.y };
  foe2.pos = { x: pA.pos.x + 52, y: pA.pos.y + 14 }; // hit ONLY by the 36u Rolling Detonation blast, off the bolt line!
  const pre2A = foe2.life;
  wA.executeSkill(pA, fbNoPen, { x: pA.pos.x + 200, y: pA.pos.y });
  for (let i = 0; i < 8; i++) wA.update(0.02);
  const blastNoPen = pre2A - foe2.life;

  const wB = makeSimWorld('magician', 802), pB = wB.player;
  pB.skills[0] = fbPen;
  const foe1B = wB.createMonster('zombie', 10, 'enemy');
  const foe2B = wB.createMonster('zombie', 10, 'enemy');
  for (const f of [foe1B, foe2B]) {
    f.skills = []; f.brain = undefined; f.anchored = true; f.tier = pB.tier;
    f.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0), mod('fireRes', 'override', 0.75)]);
    f.fillResources();
    wB.actors.push(f);
  }
  foe1B.pos = { x: pB.pos.x + 35, y: pB.pos.y };
  foe2B.pos = { x: pB.pos.x + 52, y: pB.pos.y + 14 };
  const pre2B = foe2B.life;
  wB.executeSkill(pB, fbPen, { x: pB.pos.x + 200, y: pB.pos.y });
  for (let i = 0; i < 8; i++) wB.update(0.02);
  const blastWithPen = pre2B - foe2B.life;

  check('8b. Rolling Detonation pierce explosion forwards socketed Cinder Penetration against high-resist foes',
    blastNoPen > 0 && blastWithPen > blastNoPen * 1.35,
    `blastWithPen=${blastWithPen.toFixed(2)} vs blastNoPen=${blastNoPen.toFixed(2)}`);
}

{
  // 8c. Final Bloom grants 'aoe', unlocking Widening on single-target DoTs, AND scales corpse explosion radius!
  const cBloom = canSocketChain('firebolt', ['envenomed_tips', 'final_bloom', 'widening']);
  check('8c. Firebolt + Envenomed Tips + Final Bloom unlocks Widening on single-target DoT host',
    cBloom.ok, cBloom.failedAt ?? '');
}

{
  // 8d. Static Buildup unlocks Widening & Lingering, AND magnetizes Stormforged-converted Lightning projectiles!
  const cRod = canSocketChain('cleave', ['stormforged', 'static_buildup', 'widening', 'lingering']);
  const convBolt = canSocketChain('bone_arrow', ['stormforged']).inst;
  const w = makeSimWorld('warrior', 804), p = w.player;
  p.skills[0] = cRod.inst; p.skills[1] = convBolt;
  const rodFoe = w.createMonster('zombie', 10, 'enemy');
  rodFoe.skills = []; rodFoe.brain = undefined; rodFoe.anchored = true; rodFoe.tier = p.tier;
  rodFoe.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0)]);
  rodFoe.fillResources();
  rodFoe.pos = { x: p.pos.x + 90, y: p.pos.y + 45 };
  w.actors.push(rodFoe);
  (w as any).resolveHit(p, cRod.inst, rodFoe, 1, 0, undefined, true); // stamps Lightning Rod!
  w.executeSkill(p, convBolt, { x: p.pos.x + 300, y: p.pos.y }); // shoot due East (dy=0)
  for (let i = 0; i < 6; i++) w.update(0.02);
  const pulledDy = (w.projectiles[0]?.pos.y ?? p.pos.y) - p.pos.y;
  check('8d. Stormforged + Static Buildup unlocks Widening/Lingering AND magnetizes converted Physical->Lightning projectiles',
    cRod.ok && !!rodFoe.lightningRod && rodFoe.lightningRod.remaining > 4.0 && pulledDy > 0.5,
    `rodRem=${rodFoe.lightningRod?.remaining.toFixed(2)}, pulledDy=${pulledDy.toFixed(2)}`);
}

// ============================================================================
// 9. PROJECTILE RIDERS (LIVING MISSILE, HELD NOTE) & KEEN STUDY MIMIC FORWARDING
// ============================================================================
{
  // 9a & 9b. Seize + Living Missile grants 'projectile' & lifts flight:mints, unlocking Volley/Colossal/Piercing/Forking AND boarding them onto the radial ring!
  const cLm = canSocketChain('seize', ['living_missile', 'volley', 'colossal', 'piercing', 'forking']);
  check('9a. Seize + Living Missile lifts projectile & flight:mints to unlock Clustered Salvo, Colossal Projectiles, Piercing & Forking',
    cLm.ok, cLm.failedAt ?? '');

  const wBare = makeSimWorld('warrior', 901);
  const bareLm = canSocketChain('seize', ['living_missile']).inst;
  wBare.player.skills[0] = bareLm;
  const fBare = wBare.createMonster('zombie', 10, 'enemy');
  fBare.tier = wBare.player.tier; fBare.pos = { x: wBare.player.pos.x + 30, y: wBare.player.pos.y };
  wBare.actors.push(fBare);
  (wBare as any).fireLivingMissileRing(wBare.player, bareLm, fBare, 10, true);

  const wBuff = makeSimWorld('warrior', 901);
  wBuff.player.skills[0] = cLm.inst;
  const fBuff = wBuff.createMonster('zombie', 10, 'enemy');
  fBuff.tier = wBuff.player.tier; fBuff.pos = { x: wBuff.player.pos.x + 30, y: wBuff.player.pos.y };
  wBuff.actors.push(fBuff);
  (wBuff as any).fireLivingMissileRing(wBuff.player, cLm.inst, fBuff, 10, true);

  const p0Bare = wBare.projectiles[0], p0Buff = wBuff.projectiles[0];
  // Note: Clustered Salvo applies 0.70x projSize (5.0 -> 3.5) and Colossal multiplies by 1.35x (3.5 -> 4.725)!
  check('9b. Living Missile radial shards inherit Clustered Salvo projectileCount (+2) & size (0.70x), Colossal (1.35x -> 4.73), Piercing, and Forking',
    wBare.projectiles.length === 5
    && wBuff.projectiles.length === 7
    && !!p0Bare && !!p0Buff
    && near(p0Buff.radius, p0Bare.radius * 0.70 * 1.35, 0.05)
    && p0Buff.pierce > p0Bare.pierce
    && p0Buff.forks > 0,
    `count: ${wBare.projectiles.length} -> ${wBuff.projectiles.length}, rad: ${p0Bare?.radius.toFixed(2)} -> ${p0Buff?.radius.toFixed(2)}, forks=${p0Buff?.forks}`);
}

{
  // 9c. Held Note cascade projectiles inherit host socketed Forking & Colossal Projectiles!
  const noteSlot = canSocketChain('firebolt', ['held_note', 'forking', 'colossal']).inst;
  const triggerSlot = makeSkillInstance(SKILLS.frost_nova, 10, 0);
  const w = makeSimWorld('magician', 902), p = w.player;
  p.skills[0] = noteSlot; p.skills[1] = triggerSlot;
  (noteSlot.state ??= {}).heldNotes = 2;
  w.executeSkill(p, triggerSlot, { x: p.pos.x + 80, y: p.pos.y });
  const notes = w.projectiles.filter(pr => pr.inst.def.id.startsWith('__held_note:'));
  check('9c. Held Note cascade projectiles inherit host Forking and Colossal Projectiles hitbox scaling',
    notes.length === 2 && notes[0].forks > 0 && notes[0].radius > 8.5,
    `notes=${notes.length}, forks=${notes[0]?.forks}, radius=${notes[0]?.radius.toFixed(2)}`);
}

{
  // 9d. Keen Study mimic forwards compatible sibling sockets (Flameforged + Brimstone Tithe + Apotheosis) onto the captured enemy skill!
  const keenCleave = canSocketChain('cleave', ['keen_study', 'flameforged', 'brimstone_tithe', 'apotheosis']).inst;
  const w = makeSimWorld('warrior', 903), p = w.player;
  p.sheet.setSource('qa', [mod('mana', 'flat', 5000), mod('strength', 'flat', 100), mod('intelligence', 'flat', 100)]);
  p.fillResources();
  p.skills[0] = keenCleave;
  (keenCleave.state ??= {}).keenStudyCaptured = 'beast_hound_art'; // Physical melee enemy strike -> Flameforged + Brimstone Tithe + Apotheosis all fit!
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = true; foe.tier = p.tier;
  foe.sheet.setSource('qa', [mod('life', 'flat', 50000), mod('evasion', 'override', 0), mod('fireRes', 'override', -0.5), mod('armor', 'override', 99999)]);
  foe.fillResources(); // Huge armor, negative fire resist -> ONLY converted Fire damage can wound meaningfully!
  foe.pos = { x: p.pos.x + 28, y: p.pos.y };
  w.actors.push(foe);
  const pre = foe.life;
  w.useSkill(p, keenCleave, foe.pos, true);
  for (let i = 0; i < 30; i++) w.update(0.03);
  const dealt = pre - foe.life;
  check('9d. Keen Study forwards compatible Flameforged, Brimstone Tithe & Apotheosis sockets onto the mimicked enemy Art',
    dealt > 12 && keenCleave.state?.keenStudyCaptured === undefined,
    `mimicFireDealt=${dealt.toFixed(2)}`);
}

// ============================================================================
// 10. UNIVERSAL APOTHEOSIS, CLOUDBORNE + SLOW WEATHER, CISTERN & COHORT CAPS
// ============================================================================
{
  // 10a. Universal Apotheosis (`artPotency` +25% more): scales Guard capacity, Restore-over-Time streams, and Aura outputs!
  const w = makeSimWorld('warrior', 1001), p = w.player;
  const bareGuard = makeSkillInstance(SKILLS.shield_up, 10, 2);
  const apothGuard = canSocketChain('shield_up', ['apotheosis']).inst;
  const capBare = guardCapacity(p, bareGuard);
  const capApoth = guardCapacity(p, apothGuard);

  // Restore-over-Time stream with artPotency:
  const streamFx = { resource: 'life' as const, amount: 100, duration: 4 };
  (w as any).startRestoreStream(p, p, bareGuard, streamFx, 0, 1);
  const streamBare = p.restoreStreams.pop()!.remaining;
  (w as any).startRestoreStream(p, p, apothGuard, streamFx, 0, 1);
  const streamApoth = p.restoreStreams.pop()!.remaining;

  // Aura enemyDps with artPotency:
  const auraBare = makeSkillInstance(SKILLS.court_ember_halo, 10, 0);
  const auraPot: SkillInstance = { ...makeSkillInstance(SKILLS.court_ember_halo, 10, 0), extraMods: [mod('artPotency', 'more', 0.25)] };
  const foe = w.createMonster('zombie', 10, 'enemy');
  foe.skills = []; foe.brain = undefined; foe.anchored = true; foe.tier = p.tier;
  foe.sheet.setSource('qa', [mod('life', 'flat', 50000)]); foe.fillResources();
  foe.pos = { x: p.pos.x + 20, y: p.pos.y };
  w.actors.push(foe);
  (w as any).activateAura(p, auraBare, SKILLS.court_ember_halo.delivery, 1);
  const preAura1 = foe.life;
  (w as any).updateAuras(0.5);
  const auraDmgBare = preAura1 - foe.life;
  w.deactivateAura(p, auraBare.def.id);
  (w as any).activateAura(p, auraPot, SKILLS.court_ember_halo.delivery, 1);
  const preAura2 = foe.life;
  (w as any).updateAuras(0.5);
  const auraDmgPot = preAura2 - foe.life;
  w.deactivateAura(p, auraPot.def.id);

  check('10a. Universal artPotency (Apotheosis +25%) scales Guard shield capacity, Restore-over-Time streams, and Aura outputs by 1.25x',
    near(capApoth, capBare * 1.25, 0.02)
    && near(streamApoth, streamBare * 1.25, 0.02)
    && auraDmgBare > 0 && near(auraDmgPot, auraDmgBare * 1.25, 0.03),
    `guard: ${capBare.toFixed(1)}->${capApoth.toFixed(1)}, stream: ${streamBare.toFixed(1)}->${streamApoth.toFixed(1)}, aura: ${auraDmgBare.toFixed(2)}->${auraDmgPot.toFixed(2)}`);
}

{
  // 10b. Cloudborne grants [conjure, aoe, duration], unlocking Slow Weather + Widening + Lingering, AND spawns Slow Weather wisps on Blink/Dash!
  const cCloud = canSocketChain('teleport', ['cloudborne', 'slow_weather', 'widening', 'lingering']);
  const w = makeSimWorld('magician', 1002), p = w.player;
  p.skills[0] = cCloud.inst;
  w.executeSkill(p, cCloud.inst, { x: p.pos.x + 90, y: p.pos.y });
  const wisps = (w as any).slowWeatherWisps as { life: number }[];
  check('10b. Teleport + Cloudborne unlocks Slow Weather, Widening & Lingering AND spawns duration-scaled Slow Weather wisps',
    cCloud.ok && wisps.length >= 1 && wisps[0].life > 7.0,
    `wisps=${wisps.length}, life=${wisps[0]?.life.toFixed(2)}`);
}

{
  // 10c. Shield Up + Crystal Cistern grants [aoe, cold] & lifts strikes, unlocking Thermic Inversion (Cold->Fire spikes!) & Widening!
  const cCistern = canSocketChain('shield_up', ['crystal_cistern', 'thermic_inversion', 'widening', 'cinder_penetration']);
  check('10c. Shield Up + Crystal Cistern grants [aoe, cold] and lifts strikes to unlock Thermic Inversion, Widening & Cinder Penetration',
    cCistern.ok, cCistern.failedAt ?? '');
}

{
  // 10d & 10e. Expanded minion cohort/ailment/cap/carapace gems unlock on Thrallmaker & Hiveborn AND scale spawned minion caps & Titanic body size!
  const cCohort = canSocketChain('cleave', ['dominating_blow', 'hellhunger', 'brood_tender', 'vital_bond', 'transfusion_bond']);
  const cCap = canSocketChain('corpse_explosion', ['hiveborn', 'commanding', 'chitinous_brood', 'stormbound_legion', 'rimebound_legion']);
  const cTitan = canSocketChain('cleave', ['dominating_blow', 'titanic']);
  check('10d. Hellhunger, Brood Tender, Vital/Transfusion Bond, Marshal\'s Writ, Chitinous Brood & Titanic Command unlock on support-spawned minions',
    cCohort.ok && cCap.ok && cTitan.ok,
    [cCohort, cCap, cTitan].find(x => !x.ok)?.failedAt ?? '');

  // Live Titanic Command cap (-50%: 3 -> 2) & size (+30% radius) + Marshal's Writ cap (+1: 3 -> 4) check on Thrallmaker:
  const runThrallBatch = (extraGemId: string) => {
    const w = makeSimWorld('warrior', 1005), p = w.player;
    const inst = makeSkillInstance({ ...SKILLS.cleave, id: '__cap_cleave', baseDamage: { physical: [500, 500] } }, 10, 4);
    inst.sockets = [
      { def: { ...SUPPORTS.dominating_blow, dominate: { chance: 1, duration: 20, max: 3 } }, level: 1 },
      { def: SUPPORTS[extraGemId], level: 1 },
      null,
      null,
    ];
    p.skills[0] = inst;
    for (let k = 0; k < 5; k++) {
      const v = w.createMonster('zombie', 5, 'enemy');
      v.skills = []; v.brain = undefined; v.anchored = true; v.tier = p.tier;
      v.sheet.setSource('qa', [mod('evasion', 'override', 0)]);
      v.pos = { x: p.pos.x + 25 + k * 4, y: p.pos.y };
      w.actors.push(v);
      (w as any).resolveHit(p, inst, v, 1, 0, undefined, true);
    }
    return w.actors.filter(a => a.owner === p && !a.dead && a.defId === 'zombie');
  };
  const marshalThralls = runThrallBatch('commanding'); // base 3 + 1 = 4
  const titanicThralls = runThrallBatch('titanic');    // round(3 * 0.5) = 2, radius * 1.3
  check("10e. Marshal's Writ raises Thrallmaker cap (3 -> 4) while Titanic Command halves cap (3 -> 2) and enlarges thrall radius by 1.30x",
    marshalThralls.length === 4
    && titanicThralls.length === 2
    && titanicThralls[0].radius > marshalThralls[0].radius * 1.25,
    `marshalCount=${marshalThralls.length} (r=${marshalThralls[0]?.radius.toFixed(1)}), titanicCount=${titanicThralls.length} (r=${titanicThralls[0]?.radius.toFixed(1)})`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
