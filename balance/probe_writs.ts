// ---------------------------------------------------------------------------
// probe_writs.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #1 (Scrolls of the Living Writ):
//   - 6 Arts: fulgur_writ, cinder_writ, arraignment_writ, hoarfrost_writ,
//             rot_writ, revoke_writ
//   - 6 Inscriptions: fevered_clause, double_indictment, codicil_array,
//                     severance_toll, bailiffs_hand, summary_judgment
//   - 6 Full 15-node Art Specialization Trees (WRIT_TREES) + Thresholds
//   - Live Skill Previews (previewSkill) & Codex Mechanics (rule/livingWrit)
//   - Item Affixes, Reliquary Debut, Chancery Cadence Combo & 2 Uniques
//   - Co-op Snapshot Replication & Live compat.ts probePair Verification
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { WRIT_TREES } from '../src/data/writTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { validateContent } from '../src/data/validate';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus, makeProbeSession, probePair } from '../src/sim/compat';
import {
  instanceCastCycle, instanceChannel, instanceChargeCost, instanceDelivery,
  instanceEffects, instanceMods, instanceWrit, makeSkillInstance,
  skillContextTags, treeNodeRefusal,
} from '../src/engine/skills';
import { COMMON_WRITS, writTollInterval } from '../src/engine/writs';
import { previewSkill } from '../src/engine/skillPreview';
import { forgeItem } from '../src/engine/itemgen';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';

const WRIT_ARTS = [
  'fulgur_writ', 'cinder_writ', 'arraignment_writ', 'hoarfrost_writ', 'rot_writ', 'tolling_writ', 'arrester_writ', 'revoke_writ',
] as const;

const WRIT_SUPPORTS = [
  'fevered_clause', 'double_indictment', 'codicil_array',
  'severance_toll', 'bailiffs_hand', 'summary_judgment',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

const canonical = (x: unknown): string =>
  JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

function makeArena(seed = 2026) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('sorcerer', seed);
  w.devIgnoreSkillAttributes = true;
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 1500),
    mod('manaRegen', 'flat', 250),
    mod('life', 'flat', 1500),
    mod('accuracy', 'flat', 50000),
  ]);
  w.player.mana = w.player.maxMana();
  w.player.life = w.player.maxLife();
  return w;
}

function step(w: ReturnType<typeof makeSimWorld>, seconds: number, dt = 0.05) {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i++) w.update(dt);
}

function spawnFoe(w: ReturnType<typeof makeSimWorld>, id: string, dx: number, dy = 0, hpOverride?: number) {
  const foe = w.createMonster(id, 5, 'enemy');
  foe.skills = [];
  foe.pos.x = w.player.pos.x + dx;
  foe.pos.y = w.player.pos.y + dy;
  foe.sheet.setSource('qa_foe', [
    mod('moveSpeed', 'override', 0),
    mod('lifeRegen', 'override', 0),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
    ...(hpOverride ? [mod('life', 'override', hpOverride)] : []),
  ]);
  foe.fillResources();
  w.actors.push(foe);
  return foe;
}

// 1. Boot Content Validation & Banner Coverage
{
  const warns: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warns.push(args.map(String).join(' ')); };
  try {
    validateContent();
  } finally {
    console.warn = origWarn;
  }
  const writWarns = warns.filter(s =>
    /writ|fevered_clause|double_indictment|codicil_array|severance_toll|bailiffs_hand|summary_judgment|bailiffs_docket|scriveners_mitre|chancery_cadence/i.test(s));
  check('validateContent() emits zero warnings for Living Writs, trees, affixes, combos, and Uniques',
    writWarns.length === 0, writWarns.join(' | '));

  const writBanner = MEMORY_BANNERS.find(b => b.id === 'codex_of_writs');
  check('Scrolls of the Living Writ banner exists and features all 8 arts and 6 inscriptions',
    !!writBanner
    && WRIT_ARTS.every(id => writBanner.featured.some(f => f.kind === 'skill' && f.id === id))
    && WRIT_SUPPORTS.every(id => writBanner.featured.some(f => f.kind === 'support' && f.id === id)));
}

// 2. Ground Waiting, Binding, Cast-Speed Scaling & All 4 Writ Modes
{
  // Unbound ground waiting -> binds when enemy enters bindRadius
  const w = makeArena(101);
  const inst = makeSkillInstance(SKILLS.tolling_writ, 5, 3);
  w.player.skills[0] = inst;
  const castOk = w.useSkill(w.player, inst, { x: w.player.pos.x + 150, y: w.player.pos.y });
  step(w, 0.6);
  check('Storm Bell spawns an unbound waiting scroll on the ground',
    castOk && w.unboundWrits.length === 1 && w.unboundWrits[0].host === null);

  const foe = spawnFoe(w, 'zombie', 155, 0, 800);
  const foe2 = spawnFoe(w, 'zombie', 215, 0, 800);
  step(w, 0.2);
  check('unbound writ binds onto foe entering bindRadius and sets writCount=1',
    w.unboundWrits[0]?.host === foe && foe.writCount === 1);

  step(w, 1.0);
  check('Storm Bell tolls bound host AND arcs to nearby enemy',
    foe.life < 800 && foe2.life < 800,
    `host=${foe.life.toFixed(1)} secondary=${foe2.life.toFixed(1)}`);

  // Cast speed + fevered_clause scale toll frequency
  const measureTolls = (castInc: number, socketFevered: boolean) => {
    const aw = makeArena(102);
    if (castInc > 0) aw.player.sheet.setSource('qa_speed', [mod('castSpeed', 'increased', castInc)]);
    const target = spawnFoe(aw, 'zombie', 140, 0, 5000);
    const wInst = makeSkillInstance(SKILLS.tolling_writ, 5, 2);
    if (socketFevered) wInst.sockets[0] = { def: SUPPORTS.fevered_clause, level: 3 };
    aw.player.skills[0] = wInst;
    aw.useSkill(aw.player, wInst, { ...target.pos });
    step(aw, 3.2);
    return 5000 - target.life;
  };
  const dmgBase = measureTolls(0, false);
  const dmgFastCast = measureTolls(1.0, false);
  const dmgFevered = measureTolls(1.0, true);
  check('castSpeed and Fevered Clause both increase real Writ DPS over 3.2s',
    dmgFastCast > dmgBase * 1.35 && dmgFevered > dmgFastCast * 1.1,
    `base=${dmgBase.toFixed(1)} fastCast=${dmgFastCast.toFixed(1)} +fevered=${dmgFevered.toFixed(1)}`);

  // Meteor mode (cinder_writ) & Pulse mode (rot_writ) & Ramp Verdict mode (arraignment_writ)
  for (const id of ['cinder_writ', 'arraignment_writ', 'rot_writ'] as const) {
    const mw = makeArena(105);
    const target = spawnFoe(mw, 'zombie', 140, 0, 2000);
    const mInst = makeSkillInstance(SKILLS[id], 5, 2);
    mw.player.skills[0] = mInst;
    mw.useSkill(mw.player, mInst, { ...target.pos });
    step(mw, 2);
    if (id !== 'rot_writ') check(id + ' holds its damage while building', target.life === 2000);
    step(mw, 4.2);
    check(`${id} binds, executes its autonomous mode, and deals damage`,
      target.life < 2000, `dealt=${(2000 - target.life).toFixed(1)}`);
  }
}

// Active seals exercise real projectile flight, collision, body contact and recasts.
{
  const w = makeArena(110);
  const upper = spawnFoe(w, 'zombie', 135, -30, 3000);
  const lower = spawnFoe(w, 'zombie', 135, 30, 3000);
  const rod = makeSkillInstance(SKILLS.fulgur_writ);
  const bolt = makeSkillInstance(SKILLS.firebolt);
  w.executeSkill(w.player, rod, upper.pos);
  w.executeSkill(w.player, rod, lower.pos);
  step(w, 3.1);
  check('both rods visibly bank three sparks without dealing passive damage',
    w.magnetism.marks().filter(m => m.seal === 'rod' && m.stages === 3).length === 2 && upper.life === 3000 && lower.life === 3000);
  w.spawnProjectile(w.player, bolt, { ...w.player.pos }, 0);
  step(w, .1, .01);
  check('an approaching projectile spends neither spark', w.unboundWrits.every(b => b.stages === 3));
  step(w, .35, .01);
  check('one clean miss between two bearers discharges each rod exactly once',
    upper.life < 3000 && lower.life < 3000 && w.unboundWrits.every(b => b.stages === 2),
    'sparks=' + w.unboundWrits.map(b => b.stages));
}
{
  const w = makeArena(111);
  const host = spawnFoe(w, 'zombie', 135, 0, 3000);
  const rod = makeSkillInstance(SKILLS.fulgur_writ);
  const bolt = makeSkillInstance(SKILLS.firebolt);
  w.executeSkill(w.player, rod, host.pos);
  step(w, 3.1);
  w.spawnProjectile(w.player, bolt, { ...w.player.pos }, 0);
  step(w, .5, .01);
  check('a direct shot hits its bearer and leaves all three sparks intact', host.life < 3000 && w.unboundWrits[0].stages === 3);
  const between = spawnFoe(w, 'zombie', 135, 42, 3000);
  const end = spawnFoe(w, 'zombie', 135, 88, 3000);
  const before = host.life;
  w.unboundWrits[0].tickTimer = .8; // Isolate the discharge from the next natural recharge.
  w.spawnProjectile(w.player, bolt, { x: end.pos.x - 24, y: end.pos.y }, 0);
  step(w, .12, .01);
  check('hitting a second foe draws lightning through both endpoints and the intervening body',
    w.unboundWrits[0].stages === 2 && between.life < 3000 && end.life < 3000 && host.life < before, JSON.stringify({ sparks: w.unboundWrits[0].stages, between: between.life, end: end.life, host: host.life, before }));
}
{
  const w = makeArena(112);
  const cinder = makeSkillInstance(SKILLS.cinder_writ);
  const host = spawnFoe(w, 'zombie', 190, 0, 2000);
  w.player.sheet.setSource('short_fuse', [mod('effectDuration', 'more', -.5)]);
  w.executeSkill(w.player, cinder, host.pos);
  step(w, 1.5);
  check('shortened wax fuse is still intact before 1.6 seconds', host.life === 2000 && w.unboundWrits.length === 1);
  step(w, .2);
  const landing = { ...host.pos };
  host.pos.x += 120;
  const catchMeteor = spawnFoe(w, 'zombie', landing.x - w.player.pos.x, 0, 2000);
  step(w, .4);
  check('the single meteor lands on the melt spot even when the former bearer moves',
    catchMeteor.life < 2000 && host.life === 2000 && !w.unboundWrits.length);
}
{
  const w = makeArena(113);
  const frost = makeSkillInstance(SKILLS.hoarfrost_writ);
  const host = spawnFoe(w, 'zombie', 140, 0, 2000);
  w.executeSkill(w.player, frost, host.pos);
  step(w, 4.52, .02);
  check('Hoarfrost visibly banks five shards before any hit', host.life === 2000 && w.unboundWrits[0].stages === 5);
  step(w, w.unboundWrits[0].remain + .01, .01);
  check('expiry launches five real ice projectiles', w.projectiles.filter(p => p.skillVisualId === 'writ_ice_shard').length === 5, JSON.stringify({remaining: w.unboundWrits[0]?.remain, shots: w.projectiles.map(p => [p.inst.def.id,p.skillVisualId]), hp:host.life}));
  step(w, .19, .01);
  check('the converging shards damage and pin their bearer', host.life < 2000 && host.statuses.some(s => s.id === 'rooted'));
}
{
  const w = makeArena(114);
  const host = spawnFoe(w, 'zombie', 140, 0, 2000);
  const frost = makeSkillInstance(SKILLS.hoarfrost_writ);
  w.executeSkill(w.player, frost, host.pos);
  step(w, 2.5);
  const seal = w.unboundWrits[0];
  seal.remain = .001;
  w.kill(host, true);
  step(w, .01, .01);
  const shards = w.projectiles.filter(p => p.skillVisualId === 'writ_ice_shard');
  check('simultaneous bearer death and expiry launches one inward volley, once', shards.length === 3 && !w.unboundWrits.length);
  const flight = shards[0];
  step(w, .30, .01);
  check('an orphaned shard crosses the empty center', flight.pos.x < host.pos.x);
}
{
  const w = makeArena(119);
  const at = { x: w.player.pos.x + 160, y: w.player.pos.y };
  w.executeSkill(w.player, makeSkillInstance(SKILLS.hoarfrost_writ), at);
  step(w, w.unboundWrits[0].remain + .01, .01);
  const shards = w.projectiles.filter(p => p.skillVisualId === 'writ_ice_shard');
  check('a ground seal builds and releases five shards without a bearer', shards.length === 5);
  step(w, .24, .01);
  check('each shard flies past the empty seal to its opposite side', shards.every(p =>
    (p.pos.x - at.x) * (p.origin.x - at.x) + (p.pos.y - at.y) * (p.origin.y - at.y) < 0));
}
for (const id of ['rot_writ', 'arrester_writ'] as const) {
  const w = makeArena(115);
  const first = spawnFoe(w, 'zombie', 140, 0, 3000);
  const next = spawnFoe(w, 'zombie', 245, 0, 3000);
  w.executeSkill(w.player, makeSkillInstance(SKILLS[id]), first.pos);
  step(w, 1.85);
  const seal = w.unboundWrits[0];
  check(id + ' stays put until bodies touch', seal.host === first);
  const firstMarks = seal.tallies?.get(first) ?? 0;
  next.pos.x = first.pos.x + first.radius + next.radius - 1;
  step(w, .15);
  check(id + ' transfers once on contact and stays on its new bearer', seal.host === next);
  first.pos.y += 110;
  step(w, 1.1);
  if (id === 'rot_writ') {
    check('the previous bearer remains poisoned after separation', first.statuses.some(s => s.id === 'poison'));
    continue;
  }
  check('separate tallies stay on both foes without tick damage', firstMarks > 1 && seal.tallies!.get(first) === firstMarks
    && (seal.tallies!.get(next) ?? 0) >= 2 && first.life === 3000 && next.life === 3000);
  w.executeSkill(w.player, makeSkillInstance(SKILLS.revoke_writ), next.pos);
  check('recall cashes out both tallies at their own bearers', first.life < 3000 && next.life < 3000 && !seal.tallies);
}
{
  const w = makeArena(116);
  const a = spawnFoe(w, 'zombie', 135, -80, 3000);
  const b = spawnFoe(w, 'zombie', 135, 80, 3000);
  const rod = makeSkillInstance(SKILLS.fulgur_writ);
  const frost = makeSkillInstance(SKILLS.hoarfrost_writ);
  const revoke = makeSkillInstance(SKILLS.revoke_writ);
  w.executeSkill(w.player, rod, a.pos);
  w.executeSkill(w.player, rod, b.pos);
  const mana = w.player.mana;
  check('paid recasts at capacity leave both existing seals and mana intact',
    !w.useSkill(w.player, rod, w.player.pos) && mana === w.player.mana && w.unboundWrits.length === 2);
  w.executeSkill(w.player, frost, w.player.pos);
  check('another Art has its own independent allowance', w.unboundWrits.length === 3);
  check('the hotbar accepts a targeted recall', w.useSkill(w.player, revoke, a.pos));
  check('aiming at a bearer recalls exactly its scroll', w.unboundWrits[0].host === null && w.unboundWrits[1].host === b);
  w.executeSkill(w.player, revoke, { x: w.player.pos.x - 70, y: w.player.pos.y + 40 });
  check('aiming at empty ground recalls every scroll', w.unboundWrits.every(s => s.host === null && s.pos.x === w.player.pos.x));
}

{
  const w = makeArena(117);
  const revoke = makeSkillInstance(SKILLS.revoke_writ);
  const aim = { x: w.player.pos.x + 190, y: w.player.pos.y + 55 };
  check('standalone Revoke casts into an empty encounter', w.useSkill(w.player, revoke, aim));
  const fresh = w.unboundWrits[0];
  check('standalone Revoke creates one ordinary fresh scroll at the aimed point', w.unboundWrits.length === 1
    && COMMON_WRITS.some(id => id === fresh.inst.def.id) && fresh.host === null
    && Math.hypot(fresh.pos.x - aim.x, fresh.pos.y - aim.y) < 1);
  check('ordinary Writs have no innate recall', COMMON_WRITS.every(id => !SKILLS[id].meta));
}
{
  const run = (seconds: number) => {
    const w = makeArena(118);
    const seal = makeSkillInstance(SKILLS.arraignment_writ);
    const center = spawnFoe(w, 'zombie', 170, 0, 3000);
    const rim = spawnFoe(w, 'zombie', 170, 52, 3000);
    w.player.sheet.setSource('deterministic_verdict', [mod('critChance', 'override', 0)]);
    w.executeSkill(w.player, seal, center.pos);
    step(w, seconds);
    const stages = w.unboundWrits[0].stages;
    check('the ' + stages + '-stamp verdict deals no damage before recall', center.life === 3000 && rim.life === 3000);
    w.executeSkill(w.player, makeSkillInstance(SKILLS.revoke_writ), center.pos);
    return { stages, hit: 3000 - center.life, rim: 3000 - rim.life };
  };
  const early = run(1.1), late = run(4.0);
  check('later verdicts hit harder and reach the outer foe', late.stages > early.stages && late.hit > early.hit
    && early.rim === 0 && late.rim > 0, JSON.stringify({early, late}));
}

// 3. Host-Death Passage + Severance Toll + Double Indictment + Codicil Array + Bailiff's Hand + Summary Judgment
{
  // Host-death passage + Severance Toll
  const runPassage = (withSeverance: boolean) => {
    const w = makeArena(201);
    const frail = spawnFoe(w, 'zombie', 130, 0, 2);
    const nextHost = spawnFoe(w, 'zombie', 210, 0, 1000);
    const bystander = spawnFoe(w, 'zombie', 145, 25, 1000);
    const inst = makeSkillInstance(SKILLS.tolling_writ, 5, 2);
    if (withSeverance) inst.sockets[0] = { def: SUPPORTS.severance_toll, level: 3 };
    w.player.skills[0] = inst;
    w.useSkill(w.player, inst, { ...frail.pos });
    step(w, 1.3);
    return {
      frailDead: frail.dead,
      passedToNext: w.unboundWrits.some(b => b.host === nextHost || b.host === bystander),
      bystanderDmg: 1000 - bystander.life,
    };
  };
  const barePass = runPassage(false);
  const sevPass = runPassage(true);
  check('living writ slays frail bearer and passes sentence onto a surviving nearby host',
    barePass.frailDead && barePass.passedToNext);
  check('Severance Toll erupts on bearer death for extra burst damage to nearby foes',
    sevPass.bystanderDmg > barePass.bystanderDmg,
    `bare=${barePass.bystanderDmg.toFixed(1)} severance=${sevPass.bystanderDmg.toFixed(1)}`);

  // Double Indictment: 2 Writs bind onto a single boss
  {
    const w = makeArena(205);
    const boss = spawnFoe(w, 'zombie', 140, 0, 5000);
    const inst = makeSkillInstance(SKILLS.fulgur_writ, 5, 2);
    inst.sockets[0] = { def: SUPPORTS.double_indictment, level: 1 };
    inst.sockets[1] = { def: SUPPORTS.codicil_array, level: 1 };
    w.player.skills[0] = inst;
    w.useSkill(w.player, inst, { ...boss.pos });
    step(w, 0.55);
    w.useSkill(w.player, inst, { ...boss.pos });
    step(w, 0.6);
    check('Double Indictment allows 2 Writs to bind onto the same enemy simultaneously',
      boss.writCount === 2, `writCount=${boss.writCount}`);
  }

  // Open Codicil: +1 maxActive Writ (3 -> 4)
  {
    const w = makeArena(206);
    const inst = makeSkillInstance(SKILLS.fulgur_writ, 5, 2);
    inst.sockets[0] = { def: SUPPORTS.codicil_array, level: 1 };
    w.player.skills[0] = inst;
    for (let i = 0; i < 4; i++) {
      w.useSkill(w.player, inst, { x: w.player.pos.x + 80 + i * 35, y: w.player.pos.y });
      step(w, 0.55);
    }
    check('Open Codicil expands active Writ fleet cap from 2 to 3',
      w.unboundWrits.length === 3, `active=${w.unboundWrits.length}`);
  }

  // Bailiff's Hand: unbound writ drifts across floor toward out-of-bind-range foe
  {
    const w = makeArena(207);
    const distant = spawnFoe(w, 'zombie', 205, 0, 1000);
    const inst = makeSkillInstance(SKILLS.tolling_writ, 5, 2);
    inst.sockets[0] = { def: SUPPORTS.bailiffs_hand, level: 3 };
    w.player.skills[0] = inst;
    w.useSkill(w.player, inst, { x: w.player.pos.x + 80, y: w.player.pos.y });
    step(w, 2.2);
    check("Bailiff's Hand drifts unbound Writ across the arena to bind onto distant enemy",
      w.unboundWrits[0]?.host === distant && distant.life < 1000,
      `hostMatch=${w.unboundWrits[0]?.host === distant} hp=${distant.life.toFixed(1)}`);
  }

  // Spell Cascade spawns 3 Writs in one cast (capped by writMaxCount)
  {
    const w = makeArena(208);
    const inst = makeSkillInstance(SKILLS.fulgur_writ, 5, 2);
    inst.sockets[0] = { def: SUPPORTS.spell_cascade, level: 1 };
    w.player.skills[0] = inst;
    w.useSkill(w.player, inst, { x: w.player.pos.x + 150, y: w.player.pos.y });
    step(w, 0.9);
    check('Spell Cascade respects the two-scroll cap on one cast',
      w.unboundWrits.length === 2, `active=${w.unboundWrits.length}`);
  }

  // Summary Judgment amplifies secondary spell hits against a Writ-bound enemy
  {
    const runFollowUp = (withSummary: boolean) => {
      const w = makeArena(209);
      w.player.sheet.setSource('no_crit', [mod('critChance', 'override', 0)]);
      const foe = spawnFoe(w, 'zombie', 140, 0, 3000);
      const writInst = makeSkillInstance(SKILLS.hoarfrost_writ, 1, 0);
      const boltInst = makeSkillInstance(SKILLS.firebolt, 5, 2);
      if (withSummary) boltInst.sockets[0] = { def: SUPPORTS.summary_judgment, level: 3 };
      w.player.skills[0] = writInst;
      w.player.skills[1] = boltInst;
      w.useSkill(w.player, writInst, { ...foe.pos });
      step(w, 0.75);
      const hpBeforeBolt = foe.life;
      const boltFired = w.useSkill(w.player, boltInst, { ...foe.pos });
      assert.ok(boltFired, 'firebolt fired after writ cast recovery');
      step(w, 1.15);
      return hpBeforeBolt - foe.life;
    };
    const bareBolt = runFollowUp(false);
    const judgedBolt = runFollowUp(true);
    check('Summary Judgment amplifies Firebolt damage against a Writ-bound enemy',
      bareBolt > 5 && judgedBolt > bareBolt * 1.08, `bare=${bareBolt.toFixed(1)} judged=${judgedBolt.toFixed(1)}`);
  }
}

// 4. Revoke Writ: Unbinding, Duration Refresh, Early Arraignment Verdict & AoE Scaling
{
  const w = makeArena(301);
  const farFoe = spawnFoe(w, 'zombie', 280, 0, 2000);
  const nearCasterFoe = spawnFoe(w, 'zombie', 55, 0, 2000);
  const writInst = makeSkillInstance(SKILLS.arraignment_writ, 5, 2);
  const revokeInst = makeSkillInstance(SKILLS.revoke_writ, 5, 2);
  revokeInst.sockets[0] = { def: SUPPORTS.widening, level: 3 };
  w.player.skills[0] = writInst;
  w.player.skills[1] = revokeInst;

  w.useSkill(w.player, writInst, { ...farFoe.pos });
  step(w, 1.4);
  const stagesBefore = w.unboundWrits[0]?.stages ?? 0;
  const boundBefore = w.unboundWrits[0]?.boundRemain ?? 0;
  const farHpBefore = farFoe.life;
  check('arraignment_writ accrues indictment stages on far enemy before revocation',
    stagesBefore >= 1, `stages=${stagesBefore}`);

  const revoked = w.useSkill(w.player, revokeInst, { ...w.player.pos });
  const wrRightAfterRevokeHost = w.unboundWrits[0]?.host;
  step(w, 0.1);
  const wr = w.unboundWrits[0];
  check('Revoke Writ cashes out indictment stages on former host, unbinds at cast, carries remaining time home and rebinds without collateral',
    revoked && farFoe.life < farHpBefore && wrRightAfterRevokeHost === null
    && wr.host === nearCasterFoe && wr.boundRemain <= boundBefore && nearCasterFoe.life === 2000,
    `farDelta=${(farHpBefore - farFoe.life).toFixed(1)} nearDelta=${(2000 - nearCasterFoe.life).toFixed(1)} boundRemain=${boundBefore.toFixed(2)}->${wr.boundRemain.toFixed(2)}`);
}

// 5. All 6 Writ Art Specialization Trees (90 Nodes, 48 Leaf Routes, Commutativity, Save & Wire)
{
  let leafRoutes = 0;
  for (const id of WRIT_ARTS) {
    const spec = WRIT_TREES[id];
    check(`${id}: has registered WRIT_TREES specialization tree`, !!spec && SKILLS[id].tree === spec);
    const nodes = spec.nodes!;
    const roots = nodes.filter(n => n.excludes?.length);
    const neutral = nodes.find(n => !n.links?.length && !n.excludes?.length)!;
    check(`${id}: 15 nodes, 4-rank passive, 2 exclusive keystones, 8 leaves`,
      nodes.length === 15 && neutral.ranks === 4 && roots.length === 2
      && nodes.filter(n => n.links?.length && !nodes.some(o => o.links?.includes(n.id))).length === 8);
    check(`${id}: every modifier stat in tree is registered and finite`,
      nodes.every(n => [...(n.mods ?? []), ...(n.buffs ?? []).flatMap(b => b.mods ?? [])]
        .every(m => !!STAT_DEFS[m.stat] && Number.isFinite(m.value))));

    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      const setupTree = (picks: string[]) => {
        const w = makeArena(400);
        const inst = makeSkillInstance(SKILLS[id], 20, 3);
        w.meta.knownSkills.set(id, inst);
        w.player.skills[0] = inst;
        for (const p of picks) w.pickTreeNode(id, p);
        return { w, inst };
      };
      const a = setupTree([root.id, mids[0].id, mids[1].id, neutral.id]);
      const b = setupTree([neutral.id, root.id, mids[1].id, mids[0].id]);
      check(`${id}/${root.id}: rival keystone locks and allocation order commutes`,
        a.inst.treeNodes?.length === 4
        && !!treeNodeRefusal(a.inst, root.excludes![0])
        && canonical(instanceMods(a.inst)) === canonical(instanceMods(b.inst))
        && canonical(instanceEffects(a.inst)) === canonical(instanceEffects(b.inst))
        && canonical(instanceWrit(a.inst)) === canonical(instanceWrit(b.inst)));

      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          leafRoutes++;
          const s = setupTree([root.id, mid.id, leaf.id]);
          const saved = rebuildSkill(serializeCharacter(s.w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceWrit(saved)), canonical(instanceWrit(s.inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(s.inst)));
          const other = makeArena(401);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(s.w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceWrit(wired)), canonical(instanceWrit(s.inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(s.inst)));
          assert.equal(canonical(instanceDelivery(wired)), canonical(instanceDelivery(s.inst)));
          assert.equal(canonical(instanceChannel(wired)), canonical(instanceChannel(s.inst)));
          assert.equal(canonical(instanceCastCycle(wired)), canonical(instanceCastCycle(s.inst)));
          assert.equal(canonical(instanceChargeCost(wired)), canonical(instanceChargeCost(s.inst)));
        }
      }
    }
  }
  check('all 64 Writ Art Tree leaf routes pass save & co-op wire roundtrips', leafRoutes === 64, `routes=${leafRoutes}`);

  // Verify Singled Bailiff (0 arcs, 185% host damage) vs base Writ of Fulgur
  {
    const w = makeArena(410);
    const host = spawnFoe(w, 'zombie', 130, 0, 2000);
    const bystander = spawnFoe(w, 'zombie', 180, 0, 2000);
    const inst = makeSkillInstance(SKILLS.fulgur_writ, 20, 2);
    w.meta.knownSkills.set('fulgur_writ', inst);
    w.player.skills[0] = inst;
    w.pickTreeNode('fulgur_writ', 'singled_bailiff');
    w.useSkill(w.player, inst, { ...host.pos });
    step(w, 1.2);
    check('Singled Bailiff stores stronger bearer discharges until triggered',
      host.life === 2000 && bystander.life === 2000 && instanceWrit(inst)?.mode.hostMult === 1.45 && w.unboundWrits[0].stages > 0, `host=${host.life.toFixed(1)} bystander=${bystander.life.toFixed(1)}`);
  }

  // Verify Revoke Writ Bailiff's Zeal tree buff grants castSpeed buff on cast
  {
    const w = makeArena(411);
    const inst = makeSkillInstance(SKILLS.revoke_writ, 20, 2);
    w.meta.knownSkills.set('revoke_writ', inst);
    w.player.skills[0] = inst;
    w.pickTreeNode('revoke_writ', 'violent_foreclosure');
    w.pickTreeNode('revoke_writ', 'bailiffs_zeal');
    w.pickTreeNode('revoke_writ', 'zealous_verdict');
    w.useSkill(w.player, inst, { ...w.player.pos });
    step(w, 0.1);
    check("Revoke Writ tree grants Bailiff's Zeal buff on cast",
      w.player.buffs.has('bailiffs_zeal'));
  }
}

// 6. Live Skill Preview Parity
{
  const w = makeArena(501);
  const inst = makeSkillInstance(SKILLS.arraignment_writ, 20, 3);
  w.meta.knownSkills.set('arraignment_writ', inst);
  const p0 = previewSkill(w.player, inst);
  const cap0 = p0.rows.find(r => r.key === 'writCap')?.value;
  const verdict0 = p0.rows.find(r => r.key === 'writVerdict')?.value;
  const interval0 = p0.rows.find(r => r.key === 'writInterval')?.value;
  w.pickTreeNode('arraignment_writ', 'grand_indictment');
  inst.sockets[0] = { def: SUPPORTS.codicil_array, level: 1 };
  const capWithCodicil = previewSkill(w.player, inst).rows.find(r => r.key === 'writCap')?.value;
  inst.sockets[1] = { def: SUPPORTS.double_indictment, level: 1 };
  inst.sockets[2] = { def: SUPPORTS.severance_toll, level: 1 };
  const p1 = previewSkill(w.player, inst);
  const capWithBoth = p1.rows.find(r => r.key === 'writCap')?.value;
  const perHost1 = p1.rows.find(r => r.key === 'writPerHost')?.value;
  const verdict1 = p1.rows.find(r => r.key === 'writVerdict')?.value;
  const surge1 = p1.rows.find(r => r.key === 'writSurge')?.value;
  const expectedToll = writTollInterval(
    instanceWrit(inst)!.interval,
    w.player.speedFactor(inst),
    w.player.sheet.get('writTickRate', skillContextTags(inst), instanceMods(inst)),
  );
  check('previewSkill dynamically reflects Writ capacity, per-host cap, verdict stages, toll interval, and passage burst',
    cap0 === '2' && capWithCodicil === '3' && capWithBoth === '2' && perHost1 === '2'
    && verdict0 === 'At 6 stages' && verdict1 === 'At 8 stages'
    && !!interval0 && !!surge1 && expectedToll > 0,
    `cap=${cap0}->${capWithCodicil}->${capWithBoth}, perHost=${perHost1}, verdict=${verdict0}->${verdict1}, surge=${surge1}`);
}

// 7. Affixes, Chancery Cadence Combo & Unique Items Live Equip Test
{
  check('Writ equipment & relic affixes registered in ITEM_AFFIXES',
    !!ITEM_AFFIXES.dmg_writ && !!ITEM_AFFIXES.relic_dmg_writ
    && !!ITEM_AFFIXES.writ_cadence && !!ITEM_AFFIXES.writ_inquisition);
  check('Chancery Cadence combo registered in COMBO_RULES', !!COMBO_RULES.chancery_cadence);
  check("The Bailiff's Docket and The Scrivener's Mitre registered in UNIQUES",
    !!UNIQUES.bailiffs_docket && !!UNIQUES.scriveners_mitre);

  const w = makeArena(601);
  const docket = forgeItem({ uniqueId: 'bailiffs_docket', ilvl: 20, quality: 1 })!;
  const mitre = forgeItem({ uniqueId: 'scriveners_mitre', ilvl: 20, quality: 1 })!;
  w.localSeat.meta.equipped.amulet = docket;
  w.localSeat.meta.equipped.helmet = mitre;
  w.recalcPlayer();
  w.player.mana = w.player.maxMana();
  check("equipping Bailiff's Docket + Scrivener's Mitre grants Arraignment Writ, Revoke Writ, +1 writMaxCount, +1 writPerTarget, and Chancery Cadence",
    w.localSeat.grantedInsts?.has('arraignment_writ')
    && w.localSeat.grantedInsts?.has('revoke_writ')
    && w.player.sheet.get('writMaxCount') === 1
    && w.player.sheet.get('writPerTarget') === 1
    && w.player.sheet.get('combo_chancery_cadence') >= 1);

  // Trigger Chancery Cadence by casting two distinct Writ arts in succession
  const foe = spawnFoe(w, 'zombie', 135, 0, 2000);
  const w1 = w.localSeat.grantedInsts!.get('arraignment_writ')!;
  const w2 = w.localSeat.grantedInsts!.get('revoke_writ')!;
  w.player.skills[0] = w1;
  w.player.skills[1] = w2;
  w.useSkill(w.player, w1, { ...foe.pos });
  step(w, 0.7);
  w.useSkill(w.player, w2, { ...w.player.pos });
  step(w, 0.2);
  check('casting Arraignment Writ -> Revoke Writ triggers Chancery Cadence (docket_closed buff)',
    w.player.buffs.has('docket_closed'));
}

// 8. Co-op Snapshot Parity
{
  const host = makeArena(701);
  const peer = makeArena(702);
  const foe = spawnFoe(host, 'zombie', 130, 0, 2000);
  const inst = makeSkillInstance(SKILLS.fulgur_writ, 5, 2);
  host.player.skills[0] = inst;
  host.useSkill(host.player, inst, { x: host.player.pos.x + 260, y: host.player.pos.y });
  step(host, 0.55);
  host.useSkill(host.player, inst, { ...foe.pos });
  step(host, 0.55);

  const snap = serializeSnapshot(host, 1);
  applySnapshot(peer, snap);
  const foeIdx = snap.actors.findIndex(a => a.id === foe.id);
  const peerFoe = foeIdx >= 0 ? peer.actors[foeIdx] : undefined;
  check('co-op snapshot replicates unbound ground Writs and writBound mark on bound foes',
    (peer.mirroredMechanicFields ?? []).some(f => f.kind === 'unboundWrits')
    && !!peerFoe && (peerFoe.mirroredMechanicMarks ?? []).some(m => m.id === 'writBound'));
}

// 9. Live compat.ts probePair Verification Across All 6 Writ Inscriptions
{
  const census = compatCensus('tolling_writ', '');
  const sess = makeProbeSession({ seeds: 2 });
  for (const supId of WRIT_SUPPORTS) {
    const row = census.rows.find(r => r.skillId === 'tolling_writ' && r.supportId === supId);
    check(`compatCensus fits tolling_writ + ${supId}`, !!row && row.fit === 'host');
    const res = probePair(sess, row!).result;
    check(`probePair proves tolling_writ + ${supId} is non-inert (${res.verdict})`,
      res.verdict === 'effective',
      `verdict=${res.verdict} moved=[${res.moved.map(m => m.key).join(',')}]`);
  }
}

console.log(`\nALL PASS (${passed} Living Writ & Ecosystem checks)`);
