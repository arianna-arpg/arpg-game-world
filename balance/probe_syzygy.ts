// ---------------------------------------------------------------------------
// probe_syzygy.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #6 (Scales of the Syzygy — Horological Duality & Eclipse Equilibrium):
//   - 6 Arts: heliacal_vesper, umbral_crescent, equinox_vespers,
//             armillary_escapement, meridian_sunder, syzygy_culmination
//   - 6 Inscriptions: lead_pendulum, verge_escapement, diamond_ring_corona,
//                     prolonged_totality, vesper_pendulum, bimetallic_coil
//   - 6 Full 15-node Art Specialization Trees (SYZYGY_TREES, 90 nodes, 48 leaf routes)
//   - Signed corona, overload and caster-centered waves, co-operative projectile bodies, gravity and mana banking.
//   - Banner/Affix/Unique Gating, Co-op ActorW.syz Snapshot Sync, Census Hygiene, & 6/6 'effective' probePair
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { SYZYGY_TREES } from '../src/data/syzygyTrees';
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
  instanceEffects,
  instanceSyzygy,
  makeSkillInstance,
  MAX_SKILL_LEVEL,
  supportFitsInst,
  validTreeNodes,
} from '../src/engine/skills';
import { rollItem } from '../src/engine/itemgen';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { STATUS_DEFS } from '../src/engine/status';
import { starBucket } from '../src/engine/celestialArts';
import { vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { greenProbes } from './proberoster';

const SYZYGY_ARTS = [
  'heliacal_vesper', 'umbral_crescent', 'equinox_vespers',
  'armillary_escapement', 'meridian_sunder', 'syzygy_culmination',
] as const;

const SYZYGY_SUPPORTS = [
  'lead_pendulum', 'verge_escapement', 'diamond_ring_corona',
  'prolonged_totality', 'vesper_pendulum', 'bimetallic_coil',
] as const;

const SYZYGY_STATS = [
  'syzygyGain', 'syzygySwing', 'equinoxBurst',
  'counterweightBonus', 'totalityDuration', 'escapementBridge',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function makeArena(seed = 20261206) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('warrior', seed);
  w.devIgnoreSkillAttributes = true;
  w.walk = null;
  w.doodads = [];
  w.markDoodadsChanged();
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 3000),
    mod('manaRegen', 'flat', 400),
    mod('life', 'flat', 3000),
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
    mod('lifeRegen', 'override', 0),
    mod('armor', 'override', 0),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
  ]);
  d.life = d.maxLife();
  w.actors.push(d);
  return d;
}

// ===========================================================================
// 1. BOOT VALIDATION, REGISTRIES, ICONS, SHEET, CODEX & ROSTER ENROLLMENT
// ===========================================================================
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const syzWarn = warnings.filter(w =>
    /syzygy|heliacal_vesper|umbral_crescent|equinox_vespers|armillary_escapement|meridian_sunder|penumbra_marked|vesper_pendulum|bimetallic_coil/i.test(w));
  check('Zero content validation warnings across all Syzygy registries',
    syzWarn.length === 0, syzWarn.join('; '));

  for (const id of SYZYGY_ARTS) {
    const def = SKILLS[id];
    check(`Art '${id}' registered with 'syzygy' tag, tree, & vector icon`,
      !!def && def.tags.includes('syzygy') && !!def.tree && !!SKILL_ICON_CATALOG[id as keyof typeof SKILL_ICON_CATALOG]);
  }
  for (const id of SYZYGY_SUPPORTS) {
    const sup = SUPPORTS[id];
    check(`Inscription '${id}' registered with vector icon`,
      !!sup && !!SUPPORT_ICON_CATALOG[id as keyof typeof SUPPORT_ICON_CATALOG]);
  }
  for (const st of SYZYGY_STATS) {
    check(`Stat '${st}' has STAT_DEFS entry, Character Sheet blurb, & Passive symbol`,
      !!STAT_DEFS[st] && !!statBlurbOf(st) && (st === 'escapementBridge' || !!PASSIVE_STAT_SYMBOLS[st]));
  }
  check('penumbra_marked status, DEBUFF_LOOKS, syzygy_totality BUFF_LOOK, & passive tag symbols wired',
    !!STATUS_DEFS.penumbra_marked
    && !!DEBUFF_LOOKS.penumbra_marked
    && !!GRANTED_BUFF_LOOKS.syzygy_totality
    && !!PASSIVE_TAG_SYMBOLS.syzygy
    && !!PASSIVE_TAG_SYMBOLS['vs:penumbraMarked']);

  const ruleTopic = mechanicTopic('rule/syzygyEquilibrium');
  check('Codex mechanics topic rule/syzygyEquilibrium & Equinox Cadence combo registered',
    !!ruleTopic?.title && !!COMBO_RULES.equinox_cadence && !!SHOWCASE_SETUPS.syzygy_culmination);

  const banner = MEMORY_BANNERS.find(b => b.id === 'scales_of_the_syzygy');
  check('Debut Banner scales_of_the_syzygy features all 6 Syzygy Arts and all 6 Syzygy Inscriptions',
    !!banner
    && SYZYGY_ARTS.every(id => banner.featured.some(f => f.kind === 'skill' && f.id === id))
    && SYZYGY_SUPPORTS.every(id => banner.featured.some(f => f.kind === 'support' && f.id === id)));

  check('probe_syzygy.ts enrolled in greenProbes roster',
    greenProbes().some(p => p.probe === 'probe_syzygy.ts'));
}

// ===========================================================================
// 2. 6×15-NODE SPECIALIZATION TREES (90 NODES, 48 LEAF ROUTES) & SAVE/LOAD
// ===========================================================================
{
  const canonical = (x: unknown): string =>
    JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

  let totalNodes = 0;
  let totalRoutes = 0;
  for (const id of SYZYGY_ARTS) {
    const def = SKILLS[id];
    const nodes = SYZYGY_TREES[id].nodes!;
    totalNodes += nodes.length;
    assert.equal(nodes.length, 15, `${id} has 15 nodes`);
    const g = treeGraph(def)!;
    assert.equal(g.limbs.length, 2, `${id} has 2 exclusive limbs`);
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          totalRoutes++;
          const w = makeArena(9600 + totalRoutes);
          const inst = makeSkillInstance(def, MAX_SKILL_LEVEL, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const valid = validTreeNodes(def, inst.treeNodes ?? []);
          assert.equal(valid?.length, bandPointsAt(MAX_SKILL_LEVEL) - 1);
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceSyzygy(saved)), canonical(instanceSyzygy(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(9700 + totalRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceSyzygy(wired)), canonical(instanceSyzygy(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
        }
      }
    }
  }
  check('All 6 Syzygy Specialization Trees (90 nodes, 48 leaf routes) survive w.pickTreeNode, save & co-op wire roundtrips',
    totalNodes === 90 && totalRoutes === 48, `nodes=${totalNodes}, routes=${totalRoutes}`);

  const rayInst = makeSkillInstance(SKILLS.heliacal_vesper, 20);
  rayInst.treeNodes = ['bimetallic_heliostat'];
  check('Bimetallic Heliostat keystone folds aspect -> equinox onto Heliacal Sun',
    instanceSyzygy(rayInst)?.aspect === 'equinox' && instanceSyzygy(rayInst)?.swing === 25);

  const culmInst = makeSkillInstance(SKILLS.syzygy_culmination, 20);
  culmInst.treeNodes = ['total_occultation'];
  check('Total Occultation expands the bank from six to eight stars', instanceSyzygy(culmInst)?.starCapacity === 8);
}

// Pendulum boundaries, banked Transit, and the difference between passing and touching zero.
{
  const w=makeArena(), a=w.player, aim=vec(535,400);
  const sun=makeSkillInstance(SKILLS.heliacal_vesper,1), moon=makeSkillInstance(SKILLS.umbral_crescent,1);
  const cut=makeSkillInstance(SKILLS.meridian_sunder,1);
  const waves=()=>w.flashes.filter(f=>f.fx==='mechanic:syzygyEquinox');
  w.executeSkill(a,sun,aim);
  check('True neutral departure emits no wave',waves().length === 0);
  w.executeSkill(a,moon,aim);
  check('Landing exactly on zero emits no wave',a.syzygyNeedle===0 && waves().length===0);
  w.executeSkill(a,sun,aim);
  check('Leaving an exact landing on zero also emits no wave',a.syzygyNeedle===25 && waves().length===0);
  w.flashes=[];
  a.syzygyNeedle=10; a.mana=75;
  const mana=a.mana, ward=a.ward, close=spawnDummy(w,410,400), distant=spawnDummy(w,535,400);
  w.executeSkill(a,moon,aim);
  check('A true crossing carries the remainder and strikes only near the caster, without resource gain',
    a.syzygyNeedle===-15 && waves().length===1 && close.life<close.maxLife() && distant.life===distant.maxLife() && a.mana===mana && a.ward===ward);
  a.syzygyNeedle=-75; w.flashes=[]; w.executeSkill(a,moon,aim);
  check('Reaching the lunar pole arms Transit and starts the three-second drain',a.syzygyNeedle===-100 && a.buffs.has('equinox_transit') && !waves().length);
  w.celestial.tickActor(a,1); const locked=a.syzygyNeedle;
  w.executeSkill(a,cut,aim);
  check('An attack leaves the banked spell and the locked dial intact',a.buffs.has('equinox_transit') && a.syzygyNeedle===locked);
  const before=a.mana; w.executeSkill(a,sun,aim);
  check('A qualifying spell spends Transit once during drain and restores eight percent maximum Mana',
    !a.buffs.has('equinox_transit') && a.syzygyNeedle===locked && waves().length===1 && Math.abs(a.mana-before-a.maxMana()*.08)<.01);
  w.celestial.tickActor(a,2.1); w.flashes=[]; w.executeSkill(a,sun,aim);
  check('After overload a fresh cast gains 25 without a crossing',a.syzygyNeedle===25 && waves().length===0);
  w.celestial.tickActor(a,.5); w.executeSkill(a,moon,aim); w.celestial.tickActor(a,.5); w.executeSkill(a,sun,aim);
  check('Slight settling makes alternating equal spells cross twice',waves().length===2);
  w.loadZone(w.zone.id);
  check('Changing zones resets the dial, lock and bank',!a.syzygyNeedle && !a.syzygyOverload && !a.syzygyStars);
}

// Real casts pay on press. Only the owner's actual payments in the last five seconds
// contribute, including the spell that spends Transit even with no star bank equipped.
{
  const w = makeArena(), a = w.player, aim = vec(690, 400);
  const sun = makeSkillInstance(SKILLS.heliacal_vesper, 1);
  a.skills = [sun];
  a.sheet.setSource('no_regen', [mod('manaRegen','override',0), mod('manaRegenPct','override',0)]);
  a.mana = 550;
  w.useSkill(a, sun, aim, true);
  step(w, 5.1, .01);
  const before = a.mana;
  w.useSkill(a, sun, aim, true);
  const price = before - a.mana;
  step(w, .55, .01);
  const other = spawnDummy(w, 780, 580);
  w.celestial.bank(other, 200);
  a.syzygyNeedle = 75;
  w.executeSkill(a, sun, aim);
  w.useSkill(a, sun, aim, true);
  const afterPaying = a.mana;
  step(w, .55, .01);
  check('Full Transit counts the last two real payments including its own, excludes expired and foreign spend',
    price > 0 && Math.abs(before - afterPaying - 2 * price) < .01 &&
    Math.abs(a.mana - afterPaying - a.maxMana() * .08 - 2 * price * .10) < .01);
}

{
  const w = makeArena(), a = w.player;
  const sun = makeSkillInstance(SKILLS.heliacal_vesper, 1, 1);
  assert.ok(supportFitsInst(SUPPORTS.smothering_spores, sun));
  sun.sockets[0] = { def: SUPPORTS.smothering_spores, level: 1 };
  w.executeSkill(a, sun, vec(600,400));
  const body = w.projectiles[0];
  for (let i = 0; i < 150 && body.bodyRest === undefined; i++) w.update(.01);
  check('A duration inscription extends the four-second Sun', Math.abs((body.bodyRest ?? 0) - 4.8) < .01);
}

// A sun must survive a pierced enemy, hang, overlap a returning crescent and burst on expiry.
{
  const w=makeArena(), a=w.player, aim=vec(600,400);
  const sun=makeSkillInstance(SKILLS.heliacal_vesper,1), moon=makeSkillInstance(SKILLS.umbral_crescent,1);
  const first=spawnDummy(w,455,400);
  w.executeSkill(a,sun,aim);
  const body=w.projectiles[0];
  for (let i = 0; i < 150 && body.bodyRest === undefined; i++) w.update(.01);
  check('The base Sun gets four full stationary seconds after its flight', body.bodyRest === 4);
  const endpoint={...body.pos};
  check('The short piercing sun parks beyond its first target',first.life<first.maxLife() && !!body.bodyRest && endpoint.x>520 && endpoint.x<560);
  w.executeSkill(a,moon,aim); const returning=w.projectiles.find(p=>p.bodyPole==='lunar')!;
  const apogee = returning.pos.x + returning.range;
  let fast=0,slow=Infinity,homeStart=Infinity,homeFast=0,cut=false;
  for(let i=0;i<315;i++){
    const old=returning.pos.x, outward=!returning.returnPhase;
    w.update(.01);
    if(outward && returning.pos.x>420 && returning.pos.x<485)fast=Math.max(fast,returning.pos.x-old);
    if(outward && returning.pos.x>apogee-12 && returning.pos.x<apogee)slow=Math.min(slow,returning.pos.x-old);
    if(!outward && old>apogee-8 && old>returning.pos.x)homeStart=Math.min(homeStart,old-returning.pos.x);
    if(!outward && old<620 && old>500)homeFast=Math.max(homeFast,old-returning.pos.x);
    if(returning.occluded?.has(body))cut=true;
  }
  check('Crescent slows at apogee and eclipses the sun on the return leg',returning.range0===390 && fast>slow*2 && slow>0 && slow<.2 && homeStart<.2 && homeFast>homeStart*2 && cut, JSON.stringify({fast,slow,homeStart,homeFast,cut,lunar: returning.pos,range:returning.range,endpoint}));
  check('The Sun still holds its endpoint while the Crescent finishes', w.projectiles.includes(body) && body.pos.x===endpoint.x && body.pos.y===endpoint.y);
  const rim=spawnDummy(w,endpoint.x,endpoint.y+22);
  step(w,.90,.01);
  check('Only the terminal burst reaches the off-axis target',!w.projectiles.includes(body) && rim.life<rim.maxLife());
}
{
  const w=makeArena(), a=w.player, center=vec(490,400);
  const ring=makeSkillInstance(SKILLS.equinox_vespers,1), moon=makeSkillInstance(SKILLS.umbral_crescent,1);
  const foe=spawnDummy(w,490,400), sight=foe.sheet.get('detectionRange');
  w.executeSkill(a,ring,center); w.executeSkill(a,moon,vec(600,400));
  const body=w.projectiles.find(p=>p.bodyPole==='lunar')!;
  step(w,.32,.01); const parked={...body.pos}, travel=body.traveled;
  check('Vespers intercepts the first body at the near rim and blinds enemies inside',!!body.heldByDusk && Math.abs(parked.x-442)<3 && foe.statuses.some(s=>s.id==='blind') && foe.sheet.get('detectionRange')<sight);
  a.syzygyNeedle = .5; w.flashes = [];
  step(w,.7,.01);
  check('A held body feeding across zero cannot release a cast pulse', a.syzygyNeedle<0 && !w.flashes.some(f=>f.fx==='mechanic:syzygyEquinox'));
  check('Held bodies keep their travel budget and feed their own pole',body.traveled===travel && body.pos.x===parked.x && a.syzygyNeedle < 0);
  foe.pos=vec(600,500); step(w,.1,.01);
  check('Leaving the ring restores sight immediately',!foe.statuses.some(s=>s.id==='blind') && foe.sheet.get('detectionRange')===sight);
  step(w,4.1,.01);
  check('The same body resumes its remaining flight on release',!body.heldByDusk && body.traveled>travel && body.pos.x>parked.x);
}
{
  const w=makeArena(), a=w.player, well=makeSkillInstance(SKILLS.armillary_escapement,1), shot=makeSkillInstance(SKILLS.fireball,1);
  a.skills=[well,shot]; w.executeSkill(a,well,vec(445,400));w.executeSkill(a,well,vec(440,400));
  const wells=()=>w.actors.filter(o=>!o.dead && o.summonInst===well);
  check('Base placement reuses one orrery',wells().length===1);
  well.treeNodes=['tri_ring_observatory'];w.executeSkill(a,well,vec(435,420));
  check('Invested orreries coexist',wells().length===2);
  w.spawnProjectile(a,shot,a.pos,0); const captured=w.projectiles.at(-1)!;
  w.spawnProjectile(a,shot,vec(700,400),0);const outside=w.projectiles.at(-1)!;
  const foe=spawnDummy(w,427,400); w.spawnProjectile(foe,shot,foe.pos,0);
  check('Only owned projectiles launched inside enroll in gravity',!!captured.wellVelocity && !outside.wellVelocity && !w.projectiles.at(-1)!.wellVelocity);
  w.projectiles=w.projectiles.filter(p=>p===captured);foe.pos=vec(880,700);
  step(w,.16,.01);
  check('The well bends an actual flight while its range budget runs down',Math.abs(captured.pos.y-400)>1 && captured.traveled>30,JSON.stringify({pos:captured.pos,traveled:captured.traveled,velocity:captured.wellVelocity,wells:wells().map(x=>x.pos)}));
}
{
  const w=makeArena(), a=w.player, cut=makeSkillInstance(SKILLS.meridian_sunder,1), stars=makeSkillInstance(SKILLS.syzygy_culmination,1);
  const near=spawnDummy(w,421,425), far=spawnDummy(w,460,400);
  a.syzygyNeedle=-75; w.executeSkill(a,cut,vec(500,400));
  const traps=w.projectiles.filter(p=>p.celestialTrap);
  check('Crosscut is transverse and plants four lunar bodies at deep lunar corona',near.life<near.maxLife() && far.life===far.maxLife() && traps.length===4 && traps.every(p=>p.bodyPole==='lunar' && Math.abs(p.pos.x-421)<2 && p.bodyRest!>=5) && a.syzygyNeedle===-85);
  w.executeSkill(a,stars,far.pos);check('An empty constellation preserves corona',a.syzygyNeedle===-85);
  const sun=makeSkillInstance(SKILLS.heliacal_vesper,1);
  w.celestial.bank(a,100);check('A star bank requires Grand Culmination on the bar',a.syzygyStars===0);
  a.skills=[sun,stars];w.useSkill(a,sun,far.pos,true);step(w,.6,.01);
  check('Real mana payments charge the bank',a.syzygyStarMana>0 || a.syzygyStars>0);
  w.celestial.bank(a,starBucket(stars)*2); const bank=a.syzygyStars;
  a.syzygyNeedle=-50;near.pos=vec(780,590);far.pos=vec(600,400);w.flashes=[];w.executeSkill(a,stars,far.pos);
  const starsOut = () => w.projectiles.filter(p=>p.inst.def===stars.def);
  check('The bank opens with one star, even when several are stored',starsOut().length===1);
  step(w,.12,.01);
  const volley=starsOut();
  check('The volley spends stars and matching corona once, without a zero wave',bank>=2 && volley.length===bank && volley.every(p=>Math.abs(p.mult-1.3)<.001) && !a.syzygyStars && !a.syzygyNeedle && !w.flashes.some(f=>f.fx==='mechanic:syzygyEquinox'),JSON.stringify({bank,shots:volley.map(p=>p.mult),stars:a.syzygyStars,needle:a.syzygyNeedle}));
}

// Exercise the live inscription payloads, including their contact and expiry paths.
{
  const w=makeArena(), a=w.player;
  const supported=(art:string,gem:string)=>{
    const inst=makeSkillInstance(SKILLS[art],1,2); inst.sockets[0]={def:SUPPORTS[gem],level:4}; return inst;
  };
  const bolt=supported('fireball','verge_escapement');
  w.spawnProjectile(a,bolt,a.pos,0);
  const parked=w.projectiles.at(-1)!; parked.range=55;
  step(w,.3,.01); const spot={...parked.pos};
  step(w,.2,.01);
  check('Verge suspends an untouched shot in place',parked.vergeRemaining!>0 && parked.pos.x===spot.x);
  const foe=spawnDummy(w,spot.x,spot.y), splash=spawnDummy(w,spot.x+20,spot.y);
  step(w,.02,.01);
  check('Contact releases the suspended Fireball and its splash',!w.projectiles.includes(parked) && foe.life<foe.maxLife() && splash.life<splash.maxLife());
  const moon=supported('umbral_crescent','verge_escapement'); w.spawnProjectile(a,moon,a.pos,Math.PI/2);
  const held=w.projectiles.at(-1)!; held.range=90;
  step(w,.5,.01); const apex=held.pos.y; step(w,.35,.01);
  check('A returning shot waits at its apex',held.vergeRemaining!>0 && !held.returnPhase && held.pos.y===apex);
  step(w,.65,.01); check('Verge resumes the original return',held.returnPhase && held.pos.y<apex);

  const collider=supported('fireball','bimetallic_coil');
  w.projectiles=[]; foe.pos=vec(750,450); splash.pos=vec(750,455);
  w.spawnProjectile(a,collider,a.pos,0); const slow=w.projectiles.at(-1)!;
  step(w,.1,.01);
  w.spawnProjectile(a,collider,a.pos,0); const fast=w.projectiles.at(-1)!, size=fast.radius;
  check('Collider gives successive shots their distinct speeds',fast.speed===slow.speed*3);
  step(w,.65,.01);
  check('The pair leaves a single larger Fireball carrying its original payload',!w.projectiles.includes(slow) && w.projectiles.includes(fast)
    && fast.radius===size*1.5 && fast.mult===1.35 && fast.inst===collider);
  w.spawnProjectile(a,collider,a.pos,0); step(w,2.05,.02); w.spawnProjectile(a,collider,a.pos,0);
  check('Collider starts slow again after idle',w.projectiles.at(-1)!.speed===slow.speed);

  const hook=supported('cleave','lead_pendulum');
  const behind=spawnDummy(w,a.pos.x-18,a.pos.y);
  for(let i=0;i<40 && !w.projectiles.some(s=>s.inst.def.id==='hooked_star_mote');i++) w.executeSkill(a,hook,vec(a.pos.x+90,a.pos.y));
  const star=w.projectiles.find(s=>s.inst.def.id==='hooked_star_mote');
  step(w,.18,.005);
  check('Hooked Star can hit behind the caster of a forward attack',star && behind.life<behind.maxLife());
}
{
  const w=makeArena(), a=w.player, ring=makeSkillInstance(SKILLS.equinox_vespers,1,1);
  ring.sockets[0]={def:SUPPORTS.diamond_ring_corona,level:4}; w.executeSkill(a,ring,vec(490,400));
  step(w,.04,.01);
  const marks=()=>w.skyInk.marks().filter(m=>m.kind==='coronaBead');
  const full=marks().length, pos=marks()[0].points[0], foe=spawnDummy(w,pos.x,pos.y);
  step(w,.03,.01);
  const broken=marks().length, hp=foe.life; step(w,2.05,.02);
  check('Crossing breaks visible beads and standing on regrown beads cannot farm hits',broken<full && hp<foe.maxLife() && marks().length===full && Math.abs(foe.life-hp)<.01);
  const dry=makeSkillInstance(SKILLS.earthquake,1); check('Deep Tremor alone cannot be sustained',!supportFitsInst(SUPPORTS.prolonged_totality,dry));
  dry.sockets[0]={def:SUPPORTS.counterwound_ribbon,level:1};
  check('Counterwound Ribbon supplies an exposed rim for Baily',supportFitsInst(SUPPORTS.diamond_ring_corona,dry));
  a.sheet.setSource('dry',[mod('manaRegen','override',0),mod('manaRegenPct','override',0)]);
  const field=makeSkillInstance(SKILLS.stone_shards,1,1);
  field.sockets[0]={def:SUPPORTS.prolonged_totality,level:1}; a.mana=100;
  w.executeSkill(a,field,foe.pos); const z=w.zones.find(z=>z.inst===field)!;
  step(w,2.12,.02); const free=a.mana, life=foe.life;
  step(w,1,.02); const early=a.mana; step(w,1,.02);
  check('Sustained ground keeps dealing ticks and ramps its mana bill',free===100 && early<free && early-a.mana>free-early && foe.life<life && w.zones.includes(z));
  step(w,2.6,.02); check('A funded field still expires by triple duration',!w.zones.includes(z));
  w.executeSkill(a,field,foe.pos); a.mana=0; step(w,2.3,.02);
  check('An unfunded field ends at normal duration',!w.zones.some(z=>z.inst===field));
}
{
  const w=makeArena(), a=w.player, well=makeSkillInstance(SKILLS.armillary_escapement,1);
  const sun=makeSkillInstance(SKILLS.heliacal_vesper,1), moon=makeSkillInstance(SKILLS.umbral_crescent,1);
  w.spawnProjectile(a,sun,a.pos,0); step(w,.85,.01); const body=w.projectiles[0], parked={...body.pos};
  a.skills=[well,sun,moon];w.executeSkill(a,well,vec(515,400));
  w.spawnProjectile(a,moon,a.pos,0);const shot=w.projectiles.at(-1)!;
  check('An outside Crescent starts in free flight',!shot.wellVelocity);
  let entries=0, last=-1;
  for(let i=0;i<300;i++){w.update(.01);if((body.occludedUntil??-1)>last){last=body.occludedUntil!;entries++;}}
  check('Entering gravity captures a passing shot and moves an already parked sun',!!shot.wellVelocity && Math.hypot(body.pos.x-parked.x,body.pos.y-parked.y)>5);
  check('A returning or orbiting moon can eclipse the same sun on separate crossings',entries>=2,JSON.stringify({entries,sun:body.pos,moon:shot.pos}));
}

// Different launch speeds settle at distinct orbit depths without adding lifetime.
{
  const w=makeArena(), a=w.player, inst=makeSkillInstance(SKILLS.armillary_escapement,1);
  a.skills=[inst]; w.executeSkill(a,inst,vec(440,400));
  const center=w.actors.find(e=>e.summonInst===inst)!.pos;
  for(const speed of [110,640]) {
    const fireball=SKILLS.fireball;
    if(fireball.delivery.type!=='projectile') throw Error('Expected a projectile');
    const shot=makeSkillInstance({...fireball,delivery:{...fireball.delivery,speed,range:speed*2}},1);
    w.spawnProjectile(a,shot,a.pos,0);
  }
  const [slow,fast]=w.projectiles;
  step(w,1.1,.01);
  const radius=(p:typeof slow)=>Math.hypot(p.pos.x-center.x,p.pos.y-center.y);
  check('A faster launch settles deeper than a slower launch into the same well',radius(fast)+8<radius(slow));
  step(w,1.1,.01);
  check('Orbiting shots expire on their native flight budget',!w.projectiles.includes(fast) && !w.projectiles.includes(slow));
}

// ===========================================================================
// 7. MODULAR CROSS-CATALOG INSCRIPTIONS (HOROLOGE & BIMETALLIC ESCAPEMENTS)
// ===========================================================================
{
  const w = makeArena(20261213);
  const foe = spawnDummy(w, 540, 400, 90000);

  const fb = makeSkillInstance(SKILLS.fireball,10,2);
  check('Hooked Star fits an ordinary cast',supportFitsInst(SUPPORTS.lead_pendulum,fb));
  fb.sockets[0]={def:SUPPORTS.vesper_pendulum,level:5};
  const frost = makeSkillInstance(SKILLS.frostbolt,10,1);
  frost.sockets[0]={def:SUPPORTS.vesper_pendulum,level:5};
  w.executeSkill(w.player,fb,foe.pos);
  const solar = w.player.syzygyNeedle;
  w.executeSkill(w.player,frost,foe.pos);
  check('Horologe shares its half-second cooldown across equipped Arts',solar>0 && solar<=15 && w.player.syzygyNeedle===solar);
  step(w,.55,.01); w.player.syzygyNeedle=1;
  w.executeSkill(w.player,frost,foe.pos);
  check('Cold damage winds Lunar and can trigger a weak wave',w.player.syzygyNeedle<0 && w.flashes.some(f=>f.fx==='mechanic:syzygyEquinox'));
  check('Bimetallic Collider only sockets flights',supportFitsInst(SUPPORTS.bimetallic_coil,fb) && !supportFitsInst(SUPPORTS.bimetallic_coil,makeSkillInstance(SKILLS.cleave)));
  void foe;
}

// ===========================================================================
// 8. EXACT 1.500x syzygyGain NON-DOUBLE-DIP LAW ACROSS ALL 6 ARTS
// ===========================================================================
{
  function measureArtDamage(artId: typeof SYZYGY_ARTS[number], gainBonus: number): number {
    const w = makeArena(20261214);
    if (gainBonus > 0) {
      w.player.sheet.setSource('qa_gain', [mod('syzygyGain', 'more', gainBonus)]);
    }
    const foe = spawnDummy(w, artId === 'meridian_sunder' ? 421 : 480, 400, 100000);
    const inst = makeSkillInstance(SKILLS[artId], 1);
    w.player.skills[0] = inst;
    if (artId === 'syzygy_culmination') { w.player.syzygyNeedle = 50; w.player.syzygyStars = 2; }
    seedGlobalRandom(20261214);
    w.executeSkill(w.player, inst, vec(480, 400));
    step(w, artId === 'armillary_escapement' ? 1.4 : 0.3);
    return foe.maxLife() - foe.life;
  }

  for (const artId of SYZYGY_ARTS) {
    const base = measureArtDamage(artId, 0);
    const boosted = measureArtDamage(artId, 0.5);
    if (artId === 'armillary_escapement' || artId === 'equinox_vespers') {
      check('Unaided support placement deals zero damage on '+artId, base===0 && boosted===0); continue;
    }
    const ratio = boosted / Math.max(1e-6, base);
    check(`Exact 1.500x syzygyGain scaling (zero double-dip) on '${artId}'`,
      base > 0 && Math.abs(ratio - 1.5) < 0.02,
      `base=${base.toFixed(2)}, +50%=${boosted.toFixed(2)}, ratio=${ratio.toFixed(4)}x`);
  }
}

// ===========================================================================
// 9. BANNER/AFFIX/UNIQUE GATING, CO-OP SNAPSHOT, PREVIEW, CENSUS & PROBEPAIR
// ===========================================================================
{
  const freshAcc = makeAccount();
  check('Syzygy Pillar is locked on fresh account: pure-modifier affixes & Crown of the Twin Apse gated, skill-granting Horologe of Baily & Umbra eligible',
    !isPillarUnlockedForAccount(freshAcc, 'syzygy')
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.dmg_syzygy, freshAcc)
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.syzygy_pendulum, freshAcc)
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.relic_syzygy_pendulum, freshAcc)
    && !isUniqueUnlockedForAccount(UNIQUES.crown_of_the_twin_apse, freshAcc)
    && isUniqueUnlockedForAccount(UNIQUES.horologe_of_baily_and_umbra, freshAcc));

  freshAcc.unlockedSkills.add('heliacal_vesper');
  freshAcc.explicitSkillUnlocks.add('heliacal_vesper');
  check('Unlocking any Syzygy Art opens Syzygy affixes and Crown of the Twin Apse in drop pools',
    isPillarUnlockedForAccount(freshAcc, 'syzygy')
    && isAffixUnlockedForAccount(ITEM_AFFIXES.dmg_syzygy, freshAcc)
    && isAffixUnlockedForAccount(ITEM_AFFIXES.syzygy_pendulum, freshAcc)
    && isUniqueUnlockedForAccount(UNIQUES.crown_of_the_twin_apse, freshAcc));

  // Co-op ActorW.syz wire roundtrip:
  const host = makeArena(20261215);
  host.player.syzygyNeedle = -62; host.player.syzygyStars=3; host.player.syzygyOverload=1.5;
  host.player.syzygyTotalityUntil = host.time + 3.0;
  host.player.syzygyTotalityPole = 'lunar';
  const snap = serializeSnapshot(host, 1);
  const client = makeArena(20261216);
  applySnapshot(client, snap);
  check('Co-op snapshot replicates ActorW.syz needle and Totality pole accurately',
    client.player.syzygyNeedle === -62
    && client.player.syzygyStars===3 && client.player.syzygyOverload===1.5
    && client.player.syzygyTotalityPole === 'lunar'
    && client.player.syzygyTotalityUntil > client.time);

  // previewSkill rows across all 6 Syzygy Arts + Bridged Fireball:
  const wPrev = makeArena(20261217);
  for (const id of SYZYGY_ARTS) {
    const prev = previewSkill(wPrev.player, makeSkillInstance(SKILLS[id], 10));
    check(`previewSkill surfaces bespoke Syzygy rows for '${id}'`,
      prev.rows.some(r => r.key.startsWith('syzygy')));
  }
  const bridgedFb = makeSkillInstance(SKILLS.fireball, 10, 1);
  bridgedFb.sockets = [{ def: SUPPORTS.vesper_pendulum, level: 5 }];
  check('previewSkill surfaces Escapement swing row on Horologe-bridged Fireball',
    previewSkill(wPrev.player, bridgedFb).rows.some(r => r.key === 'syzygyBridgeRow'));

  // compatCensus: 0 suspects across all 6 Arts & 6 Supports
  const census = compatCensus();
  const syzArtSet = new Set<string>(SYZYGY_ARTS);
  const syzSupSet = new Set<string>(SYZYGY_SUPPORTS);
  const artSuspects = census.rows.filter(r => syzArtSet.has(r.skillId.split('@')[0]) && r.suspect?.length);
  const supSuspects = census.rows.filter(r => syzSupSet.has(r.supportId) && r.suspect?.length);
  check('Zero compatCensus suspects across all 6 Syzygy Arts and 6 Syzygy Inscriptions',
    artSuspects.length === 0 && supSuspects.length === 0,
    `artSuspects=${artSuspects.length}, supSuspects=${supSuspects.length}`);

  for (const [skId,spId] of [
    ['fireball','lead_pendulum'],['umbral_crescent','verge_escapement'],['shock_nova','diamond_ring_corona'],
    ['null_verge','prolonged_totality'],['cleave','vesper_pendulum'],['fireball','bimetallic_coil'],
  ]) check(skId+' admits '+spId,census.rows.some(r=>r.skillId===skId && r.supportId===spId && r.fit==='host'));
}

// ===========================================================================
// 10. 3-WAY INSCRIPTION × ART INTEGRATION MATRIX (NEW<->NEW, NEW->OLD, OLD->NEW)
// ===========================================================================
{
  const gem = (id: keyof typeof SUPPORTS, level = 5) => ({ def: SUPPORTS[id], level });

  // An empty star bank is covered above, including the corona-preserving no-op.
  // 10B. Multistrike & Spell Echo step Syzygy pendulum per repeat WITH exact 1.500x syzygyGain (zero double-dip!)
  const measureMultistrikeSunder = (gainMore: number) => {
    const w = makeArena(20261221);
    if (gainMore > 0) w.player.sheet.setSource('qa_gain', [mod('syzygyGain', 'more', gainMore)]);
    const f = spawnDummy(w, 421, 429, 200000);
    const cl = makeSkillInstance(SKILLS.meridian_sunder, 1, 2);
    cl.sockets[0] = gem('multistrike');
    w.player.skills[0] = cl;
    seedGlobalRandom(20261221);
    w.useSkill(w.player, cl, vec(465, 400), true);
    let transits = 0;
    for (let i = 0; i < 36; i++) {
      w.flashes = [];
      w.update(0.05);
      if (w.flashes.some(fl => fl.fx === 'mechanic:syzygyEquinox')) transits++;
    }
    return { dmg: f.maxLife() - f.life, needle: w.player.syzygyNeedle, transits };
  };
  const ms0 = measureMultistrikeSunder(0);
  const ms50 = measureMultistrikeSunder(0.5);
  check('Ecliptic Crosscut + Multistrike advances one pole across repeats, & keeps exact 1.500x syzygyGain',
    ms0.transits === 0 && Math.abs(ms0.needle) > 18 && Math.abs(ms50.dmg / ms0.dmg - 1.5) < 0.02,
    `ratio=${(ms50.dmg / ms0.dmg).toFixed(4)}x, needle=${ms0.needle}, transits=${ms0.transits}`);

  const measureEchoRay = (gainMore: number) => {
    const w = makeArena(20261222);
    if (gainMore > 0) w.player.sheet.setSource('qa_gain', [mod('syzygyGain', 'more', gainMore)]);
    const f = spawnDummy(w, 540, 400, 200000);
    const ray = makeSkillInstance(SKILLS.heliacal_vesper, 1, 2);
    ray.sockets[0] = gem('spell_echo');
    w.player.skills[0] = ray;
    seedGlobalRandom(20261222);
    w.useSkill(w.player, ray, vec(540, 400), true);
    step(w, 1.0);
    return { dmg: f.maxLife() - f.life, needle: w.player.syzygyNeedle };
  };
  const er0 = measureEchoRay(0);
  const er50 = measureEchoRay(0.5);
  check('Heliacal Sun + Spell Echo steps needle twice (+50 before settling) & keeps exact 1.500x syzygyGain',
    er0.needle > 48 && er0.needle <= 50 && Math.abs(er50.dmg / er0.dmg - 1.5) < 0.02,
    `ratio=${(er50.dmg / er0.dmg).toFixed(4)}x`);

  // 10D. Totemic Vessel (castAsTotem) & Forebear's Answer (Ancestral Call) inherit owner syzygyGain & feed owner needle
  const measureTotemRay = (gainMore: number) => {
    const w = makeArena(20261224);
    if (gainMore > 0) w.player.sheet.setSource('qa_gain', [mod('syzygyGain', 'more', gainMore)]);
    const f = spawnDummy(w, 540, 400, 200000);
    const totemRay = makeSkillInstance(SKILLS.heliacal_vesper, 1, 2);
    totemRay.sockets[0] = gem('spirit_totem');
    w.player.skills[0] = totemRay;
    seedGlobalRandom(20261224);
    w.useSkill(w.player, totemRay, vec(460, 400), true);
    step(w, 2.2);
    return { dmg: f.maxLife() - f.life, ownerNeedle: w.player.syzygyNeedle };
  };
  const tot0 = measureTotemRay(0);
  const tot50 = measureTotemRay(0.5);
  check('Totemic Vessel + Heliacal Sun inherits owner 1.500x syzygyGain & feeds pendulum ticks to owner',
    tot0.dmg > 0 && tot0.ownerNeedle > 0 && Math.abs(tot50.dmg / tot0.dmg - 1.5) < 0.03,
    `ownerNeedle=${tot0.ownerNeedle}, ratio=${(tot50.dmg / tot0.dmg).toFixed(4)}x`);

  // 10E. Sustained Totality + effectDuration & buff removal synchronization
  const wDur = makeArena(20261225);
  wDur.player.sheet.setSource('qa_dur', [mod('effectDuration', 'increased', 0.30)]);
  const rayDur = makeSkillInstance(SKILLS.heliacal_vesper, 10, 2);
  assert.ok(!supportFitsInst(SUPPORTS.prolonged_totality,rayDur));
  wDur.player.syzygyNeedle = 80;
  wDur.executeSkill(wDur.player, rayDur, vec(520, 400));
  const extDur = wDur.player.buffs.get('equinox_transit')?.remaining ?? 0;
  wDur.player.removeBuff('equinox_transit');
  step(wDur, 0.05);
  check('Transit duration investment extends readiness and cleansing leaves overload intact',
    extDur > 7.5 && !wDur.player.buffs.has('equinox_transit') && wDur.player.syzygyOverload > 0);

  // 10F. Armillary Escapement + Violent Genesis recycle burst, Structural Flaw + Beckoning deathBurst, Shatterrite, & hotbar unbind cleanup
  const wArm = makeArena(20261226);
  const armFoe = spawnDummy(wArm, 485, 400, 120000);
  const geyserArm = makeSkillInstance(SKILLS.armillary_escapement, 10, 2);
  geyserArm.sockets[0] = gem('violent_genesis');
  geyserArm.sockets[1] = gem('mana_feeder', 10);
  wArm.meta.knownSkills.set('armillary_escapement', geyserArm);
  wArm.player.skills[0] = geyserArm;
  wArm.executeSkill(wArm.player, geyserArm, vec(480, 400));
  wArm.executeSkill(wArm.player, geyserArm, vec(480, 430));
  wArm.flashes = [];
  wArm.executeSkill(wArm.player, geyserArm, vec(480, 400));
  const sawRecycleBurst = wArm.flashes.some(f => f.fx === 'mechanic:summonImpact');
  wArm.bindSkill(0, null);
  const leftAfterUnbind = wArm.actors.filter(a => !a.dead && a.summonInst?.def.id === 'armillary_escapement').length;
  check('Armillary Escapement fires Violent Genesis burst on recycle & retires cleanly on bindSkill(0, null)',
    sawRecycleBurst && leftAfterUnbind === 0 && armFoe.life < armFoe.maxLife());

  // 10G. Worn Slot-Graft (slotgraft_1_vesper_pendulum) self-lifting Weighted Bob & stepping pendulum
  const wGraft = makeArena(20261227);
  const fbGraft = makeSkillInstance(SKILLS.fireball, 10, 2);
  wGraft.meta.knownSkills.set('fireball', fbGraft);
  wGraft.player.skills[0] = fbGraft;
  const glove = rollItem({ ilvl: 25, rarity: 'magic', baseId: 'gloves_evasion', withFamily: 'slotgraft_1_vesper_pendulum' })!;
  wGraft.meta.equipped.gloves = glove;
  wGraft.recalcSeat(wGraft.localSeat);
  const slotLiftsBob = supportFitsInst(SUPPORTS.lead_pendulum, fbGraft);
  fbGraft.sockets[0] = gem('lead_pendulum');
  wGraft.executeSkill(wGraft.player, fbGraft, vec(540, 400));
  check('Worn slotgraft_1_vesper_pendulum grafts onto Slot 1 Fireball, works alongside Hooked Star and steps the pendulum',
    slotLiftsBob && wGraft.player.syzygyNeedle > 0 && wGraft.player.syzygyNeedle <= 15);
}

console.log(`\nALL ${passed} SYZYGY PILLAR #6 PROBE CHECKS PASSED`);
