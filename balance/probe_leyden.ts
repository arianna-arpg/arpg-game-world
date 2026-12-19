// Leyden counterforms, their existing inscriptions and save compatibility.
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
import { compatCensus } from '../src/sim/compat';
import {
  bandPointsAt,
  instanceLeyden,
  makeSkillInstance,
  MAX_SKILL_LEVEL,
  supportFitsInst,
  validTreeNodes,
} from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { skillDamageBands } from '../src/engine/damage';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { STATUS_DEFS } from '../src/engine/status';
import {
  bankLeydenCharges,
  computeLeydenSpendBonus,
  leydenBellCapacity,
  leydenChargeCapacity,
  leydenCodeToElement,
  leydenElementToCode,
  stepLeydenIdleDecay,
} from '../src/engine/leyden';
import { vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySnapshot, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { greenProbes } from './proberoster';

const LEYDEN_ARTS = [
  'vortex_palm', 'leyden_bell', 'capacitor_rebound',
  'spell_sponge_mantle', 'recoil_piledriver', 'sovereign_discharge', 'leyden_needle',
] as const;

const LEYDEN_SUPPORTS = [
  'vacuum_aperture', 'overcharged_filament', 'auxiliary_jar_rack',
  'dielectric_lining', 'vortex_guard_rim', 'galvanic_refirer', 'meridian_sight',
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
    /leyden|vortex_palm|capacitor_rebound|spell_sponge|recoil_piledriver|sovereign_discharge|aegis_sheared|vacuum_aperture|overcharged_filament|auxiliary_jar_rack|dielectric_lining|vortex_guard_rim|galvanic_refirer|meridian_sight/i.test(w));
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
  check('All 7 Leyden Arts, 7 Inscriptions, 6 Stats, sheet blurbs, & icon catalogs registered',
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
// 2. Specialization topology and save compatibility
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
  check('All 7 Leyden Specialization Trees (105 nodes) validate cleanly & round-trip through save/load',
    totalNodes === 105
    && routeCount >= 24
    && rebuilt.treeNodes?.includes('cyclone_funnel')
    && instanceLeyden(rebuilt)?.kind === 'flow');
}

// ===========================================================================
// Deflections, ripostes and combat-form input use the same world paths as a player.
function formStage(id: string, charges = 0, mark = false, boundSlot = 2, extraSupport?: string) {
  const w = makeArena(711);
  const hero = w.player;
  const inst = makeSkillInstance(SKILLS[id], 1, 2);
  if (mark) inst.sockets[0] = { def: SUPPORTS.wandering_mark, level: 1 };
  if (extraSupport) inst.sockets[1] = { def: SUPPORTS[extraSupport], level: 1 };
  hero.skills[boundSlot] = inst;
  hero.leydenCharges = charges;
  hero.leydenHoldLeft = 8;
  const aim = vec(442, 400);
  const cost = hero.skillCost(inst).mana;
  assert.ok(w.useSkill(hero, inst, aim, true), id + ' opens');
  function press(slot: number) {
    const edge = Array<boolean>(6).fill(false);
    edge[slot] = true;
    w.applyInputs(new Map([[w.localSeat.id, { dx: 0, dy: 0, aim, edge, held: edge }]]), 1/60);
    w.applyInputs(new Map([[w.localSeat.id, { dx: 0, dy: 0, aim, edge: [], held: [] }]]), 1/60);
  }
  return { w, hero, inst, press, cost };
}

{
  const w = makeArena();
  const shooter = spawnDummy(w, 550, 400);
  const palm = makeSkillInstance(SKILLS.vortex_palm);
  w.executeSkill(w.player, palm, vec(500, 400));
  const zone = w.zones.find(z => z.inst.def.id === palm.def.id)!;
  assert.ok(zone.sweep && zone.struck && zone.follow);
  assert.equal(w.player.leydenCharges, 0);
  const bearing = zone.sweep.base - zone.sweep.arc / 2;
  const at = vec(400 + Math.cos(bearing)*42, 400 + Math.sin(bearing)*42);
  w.spawnProjectile(shooter, makeSkillInstance(SKILLS.fireball), at, 0);
  const shot = w.projectiles[w.projectiles.length - 1];
  shot.speed = 0;
  const before = shot.mult;
  step(w, .12, .01);
  check('The moving palm softens a shot exactly once and leaves it in flight', Number(w.player.leydenCharges) === 1
    && shot.palmSoftened && !shot.dissolved && Math.abs(shot.mult / before - .35) < .001);
  check('Palm has compressed, frontal coverage', zone.radius <= 65 && !!zone.sweep && zone.sweep.arc < Math.PI);
}

{
  const w = makeArena();
  const bell = makeSkillInstance(SKILLS.leyden_bell, 4, 1);
  assert.equal(supportFitsInst(SUPPORTS.auxiliary_jar_rack, bell), false);
  w.player.skills = [bell];
  w.player.leydenCharges = 5;
  w.player.leydenHoldLeft = 8;
  w.executeSkill(w.player, bell, w.player.pos);
  const peer = makeArena(); applySnapshot(peer,serializeSnapshot(w,1));
  assert.ok(peer.player.remoteRiposte && peer.player.remoteRiposte.until > peer.time);
  const attacker = spawnDummy(w, 435, 400);
  w['resolveHit'](attacker, makeSkillInstance(SKILLS.firebolt), w.player);
  applySnapshot(peer,serializeSnapshot(w,2));
  assert.equal(peer.player.remoteRiposte, undefined, 'a caught hit immediately drops the remote brace');
  check('Bell-Hand Riposte respects the battery cap and refuses the spender inscription', w.player.leydenCharges === 5);
}
for (const distance of [32, 220]) {
  const w = makeArena();
  const source = spawnDummy(w, 400 + distance, 400);
  const bell = makeSkillInstance(SKILLS.leyden_bell, 2);
  w.executeSkill(w.player, bell, w.player.pos);
  w.player.sheet.setSource('qa_riposte', [mod('evasion','override',0),mod('blockChance','override',0),mod('thorns','flat',9)]);
  w.player.life = 3;
  const hit = makeSkillInstance({ ...SKILLS.firebolt, baseDamage: { fire: [500, 500] } });
  w['resolveHit'](source, hit, w.player);
  if (distance === 32) {
    check('A lethal direct spell from inside the window leaves one life, retaliates and pays one charge',
      w.player.life === 1 && source.life < source.maxLife() && !w.player.leydenRiposte && w.player.leydenCharges === 1);
    w['resolveHit'](source, hit, w.player);
    assert.ok(w.player.dead || w.player.life <= 0);
  } else check('A distant spell bypasses the riposte', (w.player.dead || w.player.life <= 0) && w.player.leydenCharges === 0);
}
{
  const {w, hero, inst, press} = formStage('recoil_piledriver', 0, true);
  assert.ok(supportFitsInst(SUPPORTS.wandering_mark, inst));
  const cast = hero.casting!;
  assert.ok(cast.leydenSequence && cast.indicatorAt !== undefined);
  cast.elapsed = cast.total * cast.indicatorAt;
  press(2);
  check('One rebound press can score Wandering Mark and the first jab', cast.leydenSequence.matched === 1 && (cast.empowered ?? 1) > 1);
  press(3); press(3);
  step(w, .95, .02);
  assert.equal(hero.leydenCharges, 1);
}
for (const [boundSlot, wrong, mistimed] of [[3,false,false], [4,false,false], [3,true,false], [3,false,true]] as const) {
  const { w, hero, press } = formStage('sovereign_discharge', 0, true, boundSlot);
  const cast = hero.casting!;
  cast.indicatorAt = .5;
  if (boundSlot === 4) {
    press(3); // Numbered 2 is a combo edge only here.
    assert.equal(cast.pressUsed, undefined);
  }
  cast.elapsed = cast.total * (mistimed ? .05 : .5);
  press(wrong ? 4 : boundSlot);
  if (!wrong) {
    if (boundSlot === 3) press(4);
    press(5);
  }
  assert.equal(cast.leydenSequence!.matched, wrong ? 0 : 3);
  assert.equal((cast.empowered ?? 1) > 1, !wrong && !mistimed);
  cast.elapsed = cast.total - .005;
  w.update(.01);
  const kick = w.zones.find(z => z.inst.def.id === 'sovereign_discharge')!;
  assert.ok(kick && Math.abs(kick.radius - (wrong ? 49 : 49 * 1.18)) < .01);
  assert.equal(w.pendingSteps.some(s => s.inst.def.id === 'sovereign_discharge'), !wrong);
  assert.equal(hero.leydenCharges, wrong ? 0 : 1);
}
check('Turning Heel on 2 or 3 shares the bound edge with Wandering Mark, with independent timing and ordered failure', true);
{
  const {w,hero,press} = formStage('sovereign_discharge');
  const chord = [false,false,false,true,true,true];
  w.applyInputs(new Map([[w.localSeat.id, {dx:0,dy:0,aim:vec(440,400),edge:chord,held:chord}]]),1/60);
  press(3); press(4); press(5);
  assert.equal(hero.casting?.leydenSequence?.matched,0);
  assert.equal(hero.casting?.leydenSequence?.closed,true);
}
for (const [id, route] of [['recoil_piledriver',[2,3,3]], ['sovereign_discharge',[3,4,5]]] as const) {
  for (let prefix = 0; prefix <= 3; prefix++) {
    const { w, hero, press } = formStage(id);
    for (const slot of route.slice(0,prefix)) press(slot);
    const cast = hero.casting!;
    assert.equal(cast.leydenSequence!.matched, prefix);
    const total = cast.total;
    cast.elapsed = total - .005;
    w.update(.01);
    const steps = w.pendingSteps.filter(s => s.inst.def.id === id);
    assert.equal(steps.length, id === 'recoil_piledriver' ? [0,1,1,2][prefix] : [0,0,1,1][prefix]);
    if (id === 'recoil_piledriver') assert.equal(steps.some(s => s.inst.def.effects.some(e => e.type === 'knockback')), prefix >= 2);
    assert.equal(hero.leydenCharges, prefix === 3 ? 1 : 0, id + ' battery on prefix ' + prefix);
    if (id === 'sovereign_discharge') {
      const kick = w.zones.find(z => z.inst.def.id === id);
      assert.ok(kick && kick.sweep && kick.sweep.arc > 0);
      assert.ok(Math.abs(kick.radius - (prefix === 1 || prefix === 3 ? 49*1.18 : 49)) < .01);
      if (prefix >= 2) {
        step(w, .3, .01);
        const reverse = w.zones.find(z => z.inst.def.id === id && z.sweep && z.sweep.arc < 0);
        assert.ok(reverse && Math.abs(reverse.radius - 49*1.18) < .01);
      }
    }
  }
  const { w, hero, press } = formStage(id, 2);
  route.forEach(press); step(w, 1.0);
  assert.equal(hero.leydenCharges, 2);
}
check('All eight combo prefixes resolve and only a full empty-bank route earns a charge', true);
for (const id of ['capacitor_rebound','leyden_needle']) {
  function strike(charges: number, taps: number, rare = false, health = 1) {
    const {w, hero, press, cost} = formStage(id, charges);
    assert.equal(hero.leydenCharges, 0);
    const victim = spawnDummy(w, 435, 400);
    if (rare) victim.rarity = 'rare';
    victim.life *= health;
    const before = victim.life;
    for (let i = 0; i < taps; i++) press(0);
    // Balance comparisons use the same roll for each cast. Different bar lengths
    // otherwise advance the world's random stream by different frame counts.
    const random = Math.random;
    Math.random = () => .5;
    try { step(w, 1, .01); } finally { Math.random = random; }
    return { damage: before - victim.life, cost };
  }
  const empty = strike(0,0);
  const failed = strike(3,1);
  const paid = strike(3,3);
  assert.equal(failed.cost, paid.cost);
  assert.ok(failed.cost < empty.cost);
  assert.ok(empty.damage > 0 && Math.abs(failed.damage - empty.damage) < .01, id + ' baseline / missed ' + empty.damage + ' / ' + failed.damage);
  assert.ok(paid.damage > failed.damage && paid.damage <= 2.2 * empty.damage, id + ' charged hit ' + paid.damage);
  if (id === 'leyden_needle') {
    assert.ok(strike(3,3,true).damage < paid.damage);
    assert.ok(strike(3,3,false,.25).damage < paid.damage);
  }
}
check('Both spenders commit and discount at press, then fire at the deadline even after missing taps', true);
{
  const w = makeArena();
  w.player.leydenCharges = 2;
  w.player.leydenHoldLeft = 8;
  const bystander = spawnDummy(w,445,422);
  w.executeSkill(w.player, makeSkillInstance(SKILLS.spell_sponge_mantle), vec(510,400));
  step(w,.3,.01);
  check('Empty Step changes spacing and preserves the battery', w.player.pos.x > 460 && bystander.life === bystander.maxLife() && w.player.leydenCharges === 2 && !w.player.leydenWardCatchRadius, 'travel ' + (w.player.pos.x - 400).toFixed(1) + ', bystander damage ' + (bystander.maxLife()-bystander.life).toFixed(1));
}

function inscribe(id: string, ...supportIds: string[]) {
  const inst = makeSkillInstance(SKILLS[id], 1, supportIds.length);
  for (const [i, support] of supportIds.entries()) {
    assert.ok(supportFitsInst(SUPPORTS[support], inst), id + ' fits ' + support);
    inst.sockets[i] = { def: SUPPORTS[support], level: 1 };
  }
  return inst;
}

{
  const w = makeArena(), hero = w.player;
  const cut = inscribe('cleave','vacuum_aperture','vortex_guard_rim');
  const front = spawnDummy(w,435,400), back = spawnDummy(w,365,400);
  w.executeSkill(hero, cut, front.pos);
  w.update(.016);
  assert.equal(front.pos.x, 435);
  assert.ok(back.pos.x > 365, 'Only the rear target is pulled');
  const rim = w.martial.marks().find(r => r.kind === 'rim')!;
  assert.ok(rim);
  w.executeSkill(hero, cut, front.pos);
  assert.equal(w.martial.marks().filter(r => r.kind === 'rim').length,1);
  const start = { x: rim.x + Math.cos(rim.facing) * (rim.radius + 4), y: rim.y + Math.sin(rim.facing) * (rim.radius + 4) };
  const shotInst = makeSkillInstance(SKILLS.firebolt);
  w.spawnProjectile(back, shotInst, start, rim.facing + Math.PI);
  const p = w.projectiles[w.projectiles.length - 1];
  p.speed = 170;
  step(w,.04,.01);
  assert.equal(p.inst.guardRimReduction,4.75);
  assert.equal(shotInst.guardRimReduction,undefined);
  assert.equal(hero.leydenCharges,0);
  step(w,.82,.025);
  assert.equal(w.martial.marks().some(r => r.kind === 'rim'),false);
  check('Vacuum Aperture moves the unstruck flank and a short-lived Guard-Rim weakens just the crossing shot', true);
}
{
  const w = makeArena(), hero = w.player;
  const art = inscribe('rootstock_bulb','overcharged_filament');
  w.executeSkill(hero, art, vec(475,400));
  const flora = w.activeCultivarsOf(hero)[0];
  assert.equal(flora.construct!.cultivarStage,'canopy');
  assert.ok((hero.cooldowns.get(art.def.id) ?? 0) >= 3);
  w['advanceObjectStage'](flora,.4);
  assert.equal(flora.construct!.cultivarStage,'sapling');
  w['advanceObjectStage'](flora,.7);
  assert.equal(flora.construct!.cultivarStage,'radicle');
  const tree = inscribe('tree_of_life','overcharged_filament');
  hero.skills = [art, tree];
  w.executeSkill(hero, tree, vec(488,400));
  const reservoir = w.actors.find(a => a.summonInst === tree && a.construct?.healBurst)!;
  assert.equal(reservoir.construct!.stored, reservoir.construct!.healBurst!.cap);
  step(w,.25);
  assert.ok(reservoir.construct!.stored! < reservoir.construct!.healBurst!.cap);
  const writArt = inscribe('arraignment_writ','overcharged_filament');
  hero.skills.push(writArt);
  const host = spawnDummy(w,560,400);
  w.executeSkill(hero,writArt,host.pos);
  const writ = w.unboundWrits.find(b => b.inst === writArt)!;
  const mode = writArt.def.writ!.mode;
  assert.ok(mode.kind === 'ramp');
  assert.equal(writ.stages,mode.maxStages);
  step(w,1.1);
  assert.ok(writ.stages < mode.maxStages);
  const over = inscribe('firebolt','overcharge','overcharged_filament');
  hero.skills[2] = over;
  assert.ok(w.useSkill(hero,over,vec(550,400),true));
  const cast = hero.casting!;
  assert.equal(cast.stage,3);
  step(w,.10,.01);
  assert.equal(cast.stage,3);
  step(w,.05,.01);
  assert.equal(cast.stage,2);
  step(w,cast.total,.01);
  assert.equal(cast.stage,0);
  check('Reversing Filament pays its cooldown, regresses a canopy and unwinds held Overcharge after its release window',true);
}
{
  for (const [opening, pressed] of [[0,0],[2,0],[2,2]]) {
    const { w, hero, press, inst } = formStage('capacitor_rebound',opening,false,2,'auxiliary_jar_rack');
    for (let i=0;i<pressed;i++) press(2);
    const cast = hero.casting!;
    cast.elapsed = cast.total - .005;
    w.update(.01);
    const shot = w.projectiles.find(p => p.inst.def.id === inst.def.id)!;
    assert.equal(shot.inst.leydenPaid,pressed || 1);
    assert.ok(w.flashes.some(f=>f.fx==='mechanic:'+(pressed?'leydenFinisher':'leydenReserve')));
    assert.ok(!w.texts.some(t=>['Charged','Reserve charge','Base strike'].includes(t.text)));
    assert.equal(inst.state?.supportFiredAt?.auxiliary_jar_rack !== undefined, pressed === 0);
    assert.equal((hero.cooldowns.get(inst.def.id) ?? 0) > 7, opening === 0);
    assert.equal(hero.leydenCharges,0);
    assert.equal(cast.leydenSequence!.nativeLength,opening);
  }
  const w = makeArena(), hero = w.player;
  const ins = inscribe('cleave','slow_brew','auxiliary_jar_rack');
  const paid = w['consumeChargeCost'](hero, ins);
  assert.equal(paid.consumed,1);
  assert.ok(paid.mult > 1);
  const flask = inscribe('life_flask','auxiliary_jar_rack');
  hero.skills[1] = flask; hero.life = hero.maxLife() * .2;
  hero.charges.set('flask_life',0);
  assert.ok(w.useSkill(hero,flask,hero.pos,true));
  assert.equal(hero.cooldowns.get('life_flask'),8);
  assert.equal(w.useSkill(hero,flask,hero.pos,true),false);
  step(w,8.1,.05); hero.life = hero.maxLife() * .2; hero.charges.set('flask_life',1);
  assert.ok(w.useSkill(hero,flask,hero.pos,true));
  assert.ok((hero.cooldowns.get('life_flask') ?? 0) < 8);
  check('Reserve Vessel grants the one-charge payoff on an empty or failed spend and preserves larger earned spends',true);
}
{
  const w = makeArena(), hero = w.player, target = spawnDummy(w,458,400);
  const art = inscribe('cleave','dielectric_lining');
  const fixed = { ...art, def: { ...art.def, tags: ['lightning','attack','melee'] as typeof art.def.tags,
    baseDamage: {physical:[100,100] as [number,number], lightning:[100,100] as [number,number]} } };
  const plain = { ...fixed, sockets: [] };
  const before = skillDamageBands(hero,plain), after = skillDamageBands(hero,fixed);
  const retuned = skillDamageBands(hero, { ...fixed, fieldElement: 'lightning' });
  assert.ok(Math.abs(retuned.total.lo - before.total.lo * .65) < .0001);
  assert.equal(skillDamageBands(hero, { ...fixed, fieldElement: 'cold' }).total.lo, before.total.lo);
  assert.equal(after.bands.physical!.lo,before.bands.physical!.lo);
  assert.ok(Math.abs(after.bands.lightning!.lo / before.bands.lightning!.lo - .65) < .0001);
  w['resolveHit'](hero,fixed,target);
  assert.ok(fixed.state?.supportFiredAt?.dielectric_lining !== undefined);
  assert.ok(hero.ward > 0 && hero.ward < (target.maxLife()-target.life)*.08);
  hero.ward=0;
  target.life=1;
  w['resolveHit'](hero,fixed,target);
  assert.ok(hero.ward > 0 && hero.ward <= .08);
  check('Dielectric Lining preserves physical damage and pays Ward from actual lightning wounds, capped by overkill',true);
}
{
  const w = makeArena(), hero = w.player, target = spawnDummy(w,444,400);
  const art = inscribe('firebolt','meridian_sight');
  hero.skills[2] = art;
  step(w,1.2);
  target.pos.x = 750;
  w.update(.01);
  target.pos.x = 444;
  step(w,1.2);
  assert.ok(!w.martial.marks().some(m => m.kind === 'point'));
  step(w,.85);
  const mark = w.martial.marks().find(m => m.kind === 'point')!;
  assert.ok(mark);
  const peer = makeArena(1002);
  applySnapshot(peer,serializeSnapshot(w,1));
  assert.ok(peer.martial.marks().some(m => m.ownerId === peer.player.id && m.x === mark.x && m.y === mark.y));
  const v = {x: (mark.x-target.pos.x)/target.radius, y:(mark.y-target.pos.y)/target.radius};
  const otherSide = {x:target.pos.x-v.x*target.radius, y:target.pos.y-v.y*target.radius};
  const shoot = (skill: typeof art, at: typeof otherSide) => {
    w.spawnProjectile(hero,skill,at,0);
    const projectile = w.projectiles[w.projectiles.length-1];
    projectile.speed=0;
    projectile.radius=1;
    step(w,.02,.01);
  };
  shoot(art,otherSide);
  assert.ok(w.martial.marks().some(m => m.kind === 'point'),'A body hit missed the small mark');
  shoot(makeSkillInstance(SKILLS.firebolt),mark);
  assert.ok(w.martial.marks().some(m => m.kind === 'point'),'Wrong Art cannot rupture');
  shoot(art,mark);
  assert.ok(w.flashes.some(f=>f.fx==='mechanic:chiRupture' && f.pos.x===mark.x && f.pos.y===mark.y));
  assert.ok(!w.martial.marks().some(m => m.kind === 'point'),'Marked hit ruptures');
  step(w,1.8);
  assert.ok(!w.martial.marks().some(m => m.kind === 'point'));
  step(w,.25);
  assert.equal(w.martial.marks().filter(m => m.kind === 'point').length,1);
  check('Meridian Sight requires uninterrupted study and an inscribed hit on the separate point, then rearms',true);
}

// Inscription behavior exercised through the same combat and input paths as the player.
for (const id of ['cleave', 'one_two', 'sovereign_discharge']) {
  for (const extra of [0,1,2]) {
    const { w, hero, press } = formStage(id, 0, true, 3, 'galvanic_refirer');
    const cast = hero.casting!;
    const seq = cast.leydenSequence!;
    const target = spawnDummy(w,423,400);
    assert.equal(seq.slots.length, id === 'sovereign_discharge' ? 5 : 2);
    cast.elapsed = cast.total * cast.indicatorAt!;
    seq.slots.slice(0, seq.nativeLength + extra).forEach(press);
    if (id === 'sovereign_discharge') assert.ok((cast.empowered ?? 1) > 1);
    cast.elapsed = cast.total - .005;
    w.update(.01);
    if (id !== 'sovereign_discharge') {
      assert.equal(w.pendingSteps.some(step => step.inst.def.id === id), extra === 2);
      assert.equal(w.pendingSteps.some(step => step.inst.def.name === 'Kata jab'), extra === 1);
      assert.equal(w.pendingSteps.some(step => step.inst.def.name === 'Kata sweep'), extra === 2);
      if (id === 'one_two') {
        const before = hero.charges.get('fury') ?? 0;
        step(w,.36,.01);
        assert.equal(hero.charges.get('fury') ?? 0, before + (extra === 2 ? 1 : 0));
        assert.ok(target.life < target.maxLife());
      }
    } else {
      assert.equal(hero.leydenCharges, 1);
      assert.equal(w.pendingSteps.some(step => step.inst.def.name === 'Kata sweep'), extra === 2);
      if (extra === 2) assert.equal([...w.pendingSteps].sort((a,b) => b.timer-a.timer)[0].inst.def.id, id);
    }
  }
}
check('Galvanic Kata adds a repeatable two-beat form to Cleave and One-Two, including its Fury on hit, and two further beats to Turning Heel', true);

{
  const banner = MEMORY_BANNERS.find(b => b.id === 'vessels_of_the_leyden_aegis');
  assert.ok(banner, 'vessels_of_the_leyden_aegis banner exists');
  for (const id of LEYDEN_ARTS) assert.ok(banner.featured.some(f => f.kind === 'skill' && f.id === id));
  for (const id of LEYDEN_SUPPORTS) assert.ok(banner.featured.some(f => f.kind === 'support' && f.id === id));
  check('Debut Banner vessels_of_the_leyden_aegis features all 7 Arts & 7 Inscriptions', true);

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
  check('Co-op snapshot carries four visible charges and the captured element', clientHero.leydenCharges === 4 && clientHero.leydenElement === 'chaos');
  const active = formStage('recoil_piledriver');
  active.hero.casting!.inputSlot = 2;
  active.press(2);
  applySnapshot(wClient, serializeSnapshot(active.w, 2));
  const remoteCast = wClient.actors.find(a => a.kind === 'player')?.casting;
  assert.equal(remoteCast?.leydenSequence?.matched, 1);
  assert.equal(remoteCast?.inputSlot, 2);

  // Skill Preview & Codex mechanicTopic:
  const topic = mechanicTopic('rule/leydenCrucible');
  assert.ok(topic && topic.title.includes('Leyden'));
  for (const id of LEYDEN_ARTS) {
    const prev = previewSkill(wHost.player, makeSkillInstance(SKILLS[id], 12));
    assert.ok(prev.rows.length > 0, `previewSkill(${id}) emits rows`);
  }
  check('Codex mechanicTopic(rule/leydenCrucible), previewSkill rows, Showcase setups, & proberoster enrollment verified',
    !!SHOWCASE_SETUPS.vortex_palm && !!SHOWCASE_SETUPS.leyden_bell
    && greenProbes().some(p => p.probe === 'probe_leyden.ts'));

  // compatCensus & 6/6 probePair:
  const census = compatCensus();
  const leydenSet = new Set<string>(LEYDEN_ARTS);
  const leydenSupSet = new Set<string>(LEYDEN_SUPPORTS);
  const suspects = census.rows.filter(r =>
    (leydenSet.has(r.skillId.split('@')[0]) || leydenSupSet.has(r.supportId)) && r.suspect?.length);
  check('compatCensus reports 0 suspects across all 7 Leyden Arts & 7 Leyden Inscriptions',
    suspects.length === 0, suspects.map(s => `${s.skillId}+${s.supportId}:${s.suspect?.join(',')}`).join(' | '));

  for (const [art, support] of [
    ['vortex_palm','vacuum_aperture'], ['rootstock_bulb','overcharged_filament'],
    ['capacitor_rebound','auxiliary_jar_rack'], ['leyden_needle','auxiliary_jar_rack'],
    ['firebolt','dielectric_lining'], ['cleave','vortex_guard_rim'], ['cleave','galvanic_refirer'],
    ['firebolt','meridian_sight'],
  ]) assert.ok(census.rows.some(r => r.skillId === art && r.supportId === support && r.fit === 'host'), art + ' / ' + support);

}

console.log(`\nALL ${passed}/${passed} LEYDEN-AEGIS PILLAR #8 CHECKS PASSED!`);
