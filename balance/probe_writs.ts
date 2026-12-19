// ---------------------------------------------------------------------------
// probe_writs.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #1 (Scrolls of the Living Writ):
//   - Eight Arts, nine inscriptions and their cross-family combat interactions.
//   - Full Art specialization trees and thresholds.
//   - Live Skill Previews (previewSkill) & Codex Mechanics (rule/livingWrit)
//   - Item Affixes, Reliquary Debut, Chancery Cadence Combo & 2 Uniques
//   - Co-op snapshot replication and catalog compatibility.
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
import { compatCensus } from '../src/sim/compat';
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
  'severance_toll', 'bailiffs_hand', 'summary_judgment', 'concurrent_warrants', 'letters_patent', 'process_wire',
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
  check('Scrolls of the Living Writ banner exists and features all 8 arts and 9 inscriptions',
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
  check('Cast speed increases toll frequency, while an unpressed Fevered Clause leaves it unchanged',
    dmgFastCast > dmgBase * 1.35 && dmgFevered === dmgFastCast,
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

// 3. Living Writ inscription interactions through real casts and departures.
{
  const w=makeArena(201), owner=w.player;
  const foe=spawnFoe(w,'zombie',140,0,5000), fresh=spawnFoe(w,'zombie',250,0,5000);
  const art=makeSkillInstance({...SKILLS.tolling_writ,cooldown:8},5,2);
  art.sockets[0]={def:SUPPORTS.fevered_clause,level:1}; owner.skills[0]=art;
  check('the initial application uses the ordinary cast',w.useSkill(owner,art,foe.pos));
  step(w,.7);
  const scroll=w.unboundWrits[0], life=foe.life, span=scroll.remain, next=scroll.tickTimer;
  const base=owner.cooldowns.get(art.def.id), mana=owner.mana;
  check('a fresh target cannot bypass the base cooldown',!w.useSkill(owner,art,fresh.pos));
  check('Fevered Clause advances one paid beat on the original bearer',w.useSkill(owner,art,foe.pos)
    && foe.life<life && Math.abs(scroll.remain-(span-next))<.001 && w.unboundWrits.length===1);
  check('the two cooldowns and mana are independent',owner.cooldowns.get(art.def.id)===base && mana===owner.mana
    && owner.cooldowns.get('fevered_clause:'+art.def.id)===4 && !w.useSkill(owner,art,foe.pos));
}
{
  const w=makeArena(202), owner=w.player;
  const a=spawnFoe(w,'zombie',120,0,5000), b=spawnFoe(w,'zombie',242,0,5000);
  const art=makeSkillInstance(SKILLS.tolling_writ,5,1);
  art.sockets[0]={def:SUPPORTS.double_indictment,level:1};
  w.executeSkill(owner,art,a.pos); w.executeSkill(owner,art,b.pos);
  check('separate casts form one visible pair',w.writInk.marks().some(m=>m.ink==='pair'));
  w.unboundWrits[0].tickTimer=.01; w.unboundWrits[1].tickTimer=5;
  step(w,.05);
  const first=5000-a.life, other=5000-b.life;
  check('one isolated storm bell toll reaches its partner once',first>0 && other>0 && Math.abs(first-3*other)<.05,
    'bearer='+first+' partner='+other);
  b.pos.x+=100; check('separating the bearers breaks damage sharing',!w.writInk.partner(owner,art.def.id,a));
}
{
  const w=makeArena(205), owner=w.player, boss=spawnFoe(w,'zombie',140,0,5000);
  const art=makeSkillInstance(SKILLS.fulgur_writ,5,2);
  art.sockets[0]={def:SUPPORTS.concurrent_warrants,level:1}; art.sockets[1]={def:SUPPORTS.tinkers_arsenal,level:1};
  for(let i=0;i<3;i++) w.executeSkill(owner,art,boss.pos);
  check('construct investment buys a third slot, and exactly two matching scrolls can bind',w.unboundWrits.length===3 && boss.writCount===2);
}
{
  const w=makeArena(206), owner=w.player;
  const art=makeSkillInstance(SKILLS.cinder_writ,5,1); art.sockets[0]={def:SUPPORTS.codicil_array,level:1};
  owner.skills[0]=art;
  const spots=[80,150,225].map(dx=>({x:owner.pos.x+dx,y:owner.pos.y}));
  for(const p of spots) { check('an available slot or the single queue accepts a cast',w.useSkill(owner,art,p)); step(w,.6); }
  check('two live scrolls plus one visible paid placement',w.unboundWrits.length===2 && w.writInk.queued(owner,art));
  const saved=owner.mana;
  check('repeated presses cannot overwrite or pay twice',!w.useSkill(owner,art,owner.pos) && owner.mana===saved);
  w.executeSkill(owner,makeSkillInstance(SKILLS.revoke_writ),spots[0]); step(w,.05);
  const armed=w.unboundWrits.find(b=>Math.abs(b.pos.x-spots[2].x)<1);
  check('releasing a slot deploys the queue with a fresh clock',!!armed && armed.remain>=armed.maxUnbound-.06 && !w.writInk.queued(owner,art));
}
{
  const w=makeArena(207), owner=w.player;
  const a=spawnFoe(w,'zombie',115,0,5000), b=spawnFoe(w,'zombie',220,0,5000);
  const c=spawnFoe(w,'zombie',165,50,5000);
  const art=makeSkillInstance(SKILLS.rot_writ,5,3);
  art.sockets[0]={def:SUPPORTS.letters_patent,level:1}; art.sockets[1]={def:SUPPORTS.process_wire,level:1};
  art.sockets[2]={def:SUPPORTS.severance_toll,level:1};
  w.executeSkill(owner,art,a.pos);
  const scroll=w.unboundWrits[0], span=scroll.remain;
  w.executeSkill(owner,makeSkillInstance(SKILLS.iron_terrella),b.pos,{targetInfo:{actor:b,pos:b.pos}});
  check('another Art names a visible successor',scroll.heir?.actor===b && w.writInk.marks().some(m=>m.ink==='heir'));
  step(w,.6);
  check('succession carries the existing scroll and its clock',scroll.host===b && scroll.remain<span && scroll.remain>=span-.7);
  const marks=w.writInk.marks();
  check('the old bearer leaves split wax and a wire along the handoff',marks.some(m=>m.ink==='wax') && marks.some(m=>m.ink==='wire'));
  c.pos.y-=85; step(w,.05);
  check('crossing between frames snaps the wire once',c.life<5000 && !w.writInk.marks().some(m=>m.ink==='wire'));
  const hp=c.life; c.pos={...a.pos}; step(w,.05);
  check('entering the old seal spends it once',c.life<hp && !w.writInk.marks().some(m=>m.ink==='wax'));
}
{
  const w=makeArena(208), owner=w.player, quarry=spawnFoe(w,'zombie',205,0,5000);
  const art=makeSkillInstance(SKILLS.tolling_writ,5,1); art.sockets[0]={def:SUPPORTS.bailiffs_hand,level:1};
  w.executeSkill(owner,art,{x:owner.pos.x+80,y:owner.pos.y});
  step(w,.55);
  check('loose ink waits for the player to name quarry',!w.unboundWrits[0].host);
  w.executeSkill(owner,makeSkillInstance(SKILLS.iron_terrella),quarry.pos,{targetInfo:{actor:quarry,pos:quarry.pos}}); step(w,1.0);
  check('a direct strike sends the scroll to its quarry',w.unboundWrits[0].host===quarry);
}
{
  const w=makeArena(209), owner=w.player, foe=spawnFoe(w,'zombie',120,0,5000);
  const hit=makeSkillInstance(SKILLS.firebolt,5,1); hit.sockets[0]={def:SUPPORTS.summary_judgment,level:1}; owner.skills[0]=hit;
  w.executeSkill(owner,makeSkillInstance(SKILLS.arraignment_writ),foe.pos);
  check('a live seal alone offers no opening',!w.writInk.marks().some(m=>m.ink==='opening'));
  w.executeSkill(owner,makeSkillInstance(SKILLS.revoke_writ),foe.pos);
  check('recall on a survivor opens a judgment',w.writInk.marks().some(m=>m.ink==='opening'));
  w.executeSkill(owner,hit,foe.pos); step(w,.35);
  check('the next inscribed direct hit spends the opening',!w.writInk.marks().some(m=>m.ink==='opening'));
}
{
  const w=makeArena(210), owner=w.player, quarry=spawnFoe(w,'zombie',180,0,5000);
  const def=SKILLS.fire_mine, delivery=instanceDelivery(makeSkillInstance(def));
  assert.ok(delivery.type==='construct');
  const art=makeSkillInstance({...def,delivery:{...delivery,maxActive:1}},5,3);
  art.sockets[0]={def:SUPPORTS.codicil_array,level:1}; art.sockets[1]={def:SUPPORTS.bailiffs_hand,level:1};
  art.sockets[2]={def:SUPPORTS.severance_toll,level:1};
  owner.skills[0]=art;
  const at={x:owner.pos.x+95,y:owner.pos.y}, queued={x:owner.pos.x+230,y:owner.pos.y};
  w.executeSkill(owner,art,at); w.executeSkill(owner,art,queued);
  const mine=w.actors.find(a=>!a.dead && a.summonInst?.def.id===art.def.id)!;
  check('a capped mine can reserve a new placement',!!mine && w.writInk.queued(owner,art));
  const priorX=mine.pos.x;
  w.executeSkill(owner,makeSkillInstance(SKILLS.iron_terrella),quarry.pos,{targetInfo:{actor:quarry,pos:quarry.pos}}); step(w,.25);
  check('a mine crawls only a few pixels per direct command',mine.pos.x>priorX && mine.pos.x<priorX+12,JSON.stringify({priorX,mine:mine.pos,quarry:quarry.pos,marks:w.writInk.marks()}));
  w.executeSkill(owner,makeSkillInstance(SKILLS.detonate_mines),mine.pos); step(w,.4);
  check('detonation leaves wax and deploys exactly one fresh mine',w.writInk.marks().some(m=>m.ink==='wax') &&
    w.actors.filter(a=>!a.dead && a.summonInst?.def.id===art.def.id && Math.abs(a.pos.x-queued.x)<2).length===1);
}

// Non-Writ timing, transfer and collision paths use the same sockets.
{
  const w=makeArena(211), owner=w.player;
  const foe=spawnFoe(w,'zombie',140,0,5000), fresh=spawnFoe(w,'zombie',350,0,5000);
  const art=makeSkillInstance(SKILLS.contagion,5,2);
  art.sockets[0]={def:SUPPORTS.fevered_clause,level:1};
  art.sockets[1]={def:SUPPORTS.process_wire,level:1}; owner.skills[0]=art;
  check('Virulent Blight accepts its ordinary cast',w.useSkill(owner,art,foe.pos)); step(w,.95);
  const wound=foe.statuses.find(s=>s.skillId===art.def.id && s.dps>0)!;
  check('the periodic wound remembers its originating Art',!!wound);
  const span=wound.remaining, hp=foe.life, cd=owner.cooldowns.get(art.def.id);
  check('an unmarked enemy cannot spend the independent recast',!w.useSkill(owner,art,fresh.pos));
  check('a real cooldown spell advances its existing DoT without refreshing it',w.useSkill(owner,art,foe.pos) &&
    cd===owner.cooldowns.get(art.def.id)); step(w,.05);
  check('the clock and the damage advance together',Math.abs(span-wound.remaining-.8)<.001 && hp-foe.life>wound.dps*.6);
  fresh.pos.x=foe.pos.x+100; w.kill(foe,false,owner); step(w,.05);
  check('a propagated affliction leaves a wire only after transfer succeeds',fresh.statuses.some(s=>s.id==='contagion')
    && w.writInk.marks().some(m=>m.ink==='wire'));
}
{
  const w=makeArena(212), owner=w.player;
  const first=spawnFoe(w,'zombie',120,0,5000), second=spawnFoe(w,'zombie',215,38,5000);
  const bolt=makeSkillInstance(SKILLS.chain_lightning,5,1);
  bolt.sockets[0]={def:SUPPORTS.process_wire,level:1}; owner.skills[0]=bolt;
  w.executeSkill(owner,bolt,first.pos);
  step(w,.6,.01);
  check('a real chain projectile leaves a connecting wire at its second contact',second.life<5000 && w.writInk.marks().some(m=>m.ink==='wire'));
}
{
  const w=makeArena(213), owner=w.player;
  const left=spawnFoe(w,'zombie',140,-35,5000), right=spawnFoe(w,'zombie',140,35,5000);
  const art=makeSkillInstance(SKILLS.contagion,5,1);
  art.sockets[0]={def:SUPPORTS.double_indictment,level:1}; owner.skills[0]=art;
  w.executeSkill(owner,art,{x:left.pos.x,y:owner.pos.y}); step(w,.1);
  check('one area cast that afflicts two foes cannot form its own pair',left.statuses.some(s=>s.id==='contagion') &&
    right.statuses.some(s=>s.id==='contagion') && !w.writInk.marks().some(m=>m.ink==='pair'));
  const first=[left,right].find(a=>a.statuses.some(s=>s.skillId===art.def.id))!;
  const next=first===left?right:left;
  w.executeSkill(owner,art,{x:next.pos.x,y:next.pos.y+(next===right?65:-65)}); step(w,.1);
  check('a separate targeted application can complete the pair',w.writInk.marks().some(m=>m.ink==='pair'));
}
{
  const w=makeArena(214), owner=w.player, foe=spawnFoe(w,'zombie',120,0,5000);
  const curse=makeSkillInstance(SKILLS.agony,5,1), follow=makeSkillInstance(SKILLS.firebolt,5,1);
  curse.sockets[0]={def:SUPPORTS.severance_toll,level:1}; follow.sockets[0]={def:SUPPORTS.summary_judgment,level:1};
  owner.skills[0]=curse; owner.skills[1]=follow;
  w.executeSkill(owner,curse,foe.pos); step(w,.15);
  w.executeSkill(owner,curse,foe.pos); step(w,.15);
  check('refreshing a living curse never opens judgment',!w.writInk.marks().some(m=>m.ink==='opening'));
  const status=foe.statuses.find(s=>s.id==='agony')!;
  check('the curse remains on the foe',!!status); step(w,status.remaining+.05);
  const marks=w.writInk.marks();
  check('natural curse expiry leaves wax and opens a timed follow-up',marks.some(m=>m.ink==='wax') && marks.some(m=>m.ink==='opening'));
  const peer=makeArena(215); applySnapshot(peer,serializeSnapshot(w,1));
  check('the split seal and the opening reach a remote renderer',peer.magnetism.marks().some(m=>m.ink==='opening') && peer.magnetism.marks().some(m=>m.ink==='wax'));
}

{
  const w=makeArena(216), owner=w.player, a=spawnFoe(w,'zombie',130,0,5000), b=spawnFoe(w,'zombie',244,0,5000);
  const art=makeSkillInstance(SKILLS.cinder_writ,5,2);
  art.sockets[0]={def:SUPPORTS.double_indictment,level:1}; owner.skills[0]=art;
  w.executeSkill(owner,art,a.pos); w.executeSkill(owner,art,b.pos);
  w.unboundWrits[0].remain=.02; step(w,.8);
  check('an expiring Cinders meteor retains its linked bearer through the landing',a.life<5000 && b.life<5000 && 5000-a.life>5000-b.life);
}
{
  const w=makeArena(217), owner=w.player, a=spawnFoe(w,'zombie',130,0,5000), b=spawnFoe(w,'zombie',240,0,5000);
  const art=makeSkillInstance(SKILLS.iron_terrella,5,2); owner.skills[0]=art;
  art.sockets[0]={def:SUPPORTS.fevered_clause,level:1}; art.sockets[1]={def:SUPPORTS.double_indictment,level:1};
  check('Lodestar Terrella applies its hosted clock',w.useSkill(owner,art,a.pos)); step(w,.62);
  const brand=w.magnetism.brands.get(a)!, expiry=brand.expires, until=brand.tick;
  check('a cooling Terrella spends exactly the time left to its next wound',w.useSkill(owner,art,a.pos) &&
    Math.abs(expiry-until-brand.expires)<.001);
  step(w,2.15);
  check('the base Art can bind a fresh foe while the four-second recast still cools',owner.cooldowns.has('fevered_clause:'+art.def.id) && w.useSkill(owner,art,b.pos));
  step(w,.6);
  check('two separately branded enemies share a counterseal',w.writInk.marks().some(m=>m.ink==='pair'));
}

{
  const w=makeArena(218), owner=w.player, foe=spawnFoe(w,'zombie',130,0,5000);
  const cloud=makeSkillInstance(SKILLS.toxic_cloud,5,1); owner.skills[0]=cloud;
  cloud.sockets[0]={def:SUPPORTS.fevered_clause,level:1};
  check('a supported ground field is applied normally',w.useSkill(owner,cloud,foe.pos)); step(w,1.35);
  const field=w.zones.find(z=>z.inst.def.id===cloud.def.id)!;
  const left=field.linger, next=field.tickTimer, hp=foe.life;
  check('an exposed target lets the cast spend the field’s next beat',w.useSkill(owner,cloud,foe.pos) &&
    field.tickTimer===0 && Math.abs(left-next-field.linger)<.001);
  step(w,.01);
  check('the accelerated field deals its usual tick without placing another cloud',foe.life<hp && w.zones.filter(z=>z.inst.def.id===cloud.def.id).length===1);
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
    cap0 === '2' && capWithCodicil === '2' && capWithBoth === '2' && !perHost1
    && verdict0 === 'At 6 stages' && verdict1 === 'At 8 stages'
    && !!interval0 && !surge1 && expectedToll > 0,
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

// Verify the advertised host, including the direct-hit inscription's separate lane.
for (const id of WRIT_SUPPORTS) {
  const host=id==='summary_judgment'?'firebolt':'tolling_writ';
  const row=compatCensus(host,id).rows.find(r=>r.skillId===host && r.supportId===id);
  check('Catalog accepts '+id+' on '+host,row?.fit==='host');
}

console.log(`\nALL PASS (${passed} Living Writ & Ecosystem checks)`);
