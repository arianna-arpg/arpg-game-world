// Independently separate legal fits, a real host release and a confirmed
// Inscription event. A passive, missed roll or unmet gate earns no pulse.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { INSCRIPTION_COMBAT_CUES } from '../src/data/inscriptionMotion';
import { SUPPORTS } from '../src/data/supports';
import { PROCS } from '../src/data/procs';
import { mod } from '../src/engine/stats';
import { SKILLS } from '../src/data/skills';
import { supportBaseActive, veinLines } from '../src/engine/supportbase';
import { supportMarks, copySupportPresentation, type SupportMark } from '../src/engine/supportPresentation';
import { makeSkillInstance, makeSkillGem, supportFitsInst, type SupportDef } from '../src/engine/skills';
import { auditSupports } from '../scripts/hotbar-study/supportCoverage';
import { prepareSkill } from './skillVisualFixture';

// Exercise a real frontal strike with and without the guard-specific rolls.
// A parry also answers the actor's own block bonuses, an ordinary shield hit does not.
for (const parry of [false,true]) for (const fitted of [false,true]) {
  const {w,p,enemy}=prepareSkill(SKILLS.shield_up);
  const inst=makeSkillGem(SKILLS.shield_up,1,'legendary');
  if (fitted) inst.sockets[0]={def:SUPPORTS.stalwart_rhythm,level:1};
  if (parry) inst.sockets[fitted?1:0]={def:SUPPORTS.perfect_timing,level:1};
  p.skills=[inst]; w.meta.knownSkills.set(inst.def.id,inst);
  enemy.pos.x=p.pos.x+21; enemy.aiTargetId=p.id;
  assert.ok(w.useSkill(p,inst,{...enemy.pos}));
  const shield=p.casting!.shield!;
  p.sheet.setSource('test-block',[mod('proc_guarded_heart','flat',1)]);
  const before=p.life=p.maxLife()/2;
  p.cooldowns.set('cleave',5);
  w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),{...p.pos});
  assert.equal(p.casting!.shield===shield,parry);
  assert.equal(p.life>before,parry,'unrelated actor block effects retain their original gates');
  assert.ok(Math.abs((p.cooldowns.get('cleave') ?? 0) - (fitted ? 4.2 : 5)) < 1e-6);
  const events=supportMarks(w,p,inst).filter(m=>m.fired).map(m=>m.id).sort();
  assert.deepEqual(events,[...(parry?['perfect_timing']:[]),...(fitted?['stalwart_rhythm']:[])]);
  if (fitted) {
    w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),{...p.pos});
    assert.ok(Math.abs((p.cooldowns.get('cleave') ?? 0) - 4.2) < 1e-6,'repeated block ignored the internal cooldown');
  }
}

const definitions=Object.values(SUPPORTS);
// Opt in on the isolated copies only. The production switch and data stay untouched.
const preview=definitions.map(d=>d.rollBase?{...d,rollBase:{...d.rollBase,forceEnabled:true}}:d);
const rows=auditSupports(preview);
let levels=0;
const trials=rows.flatMap((row,index)=>row.variants.map(({rolled,levels:cases},variant)=>{
  const source=SUPPORTS[row.id], def:SupportDef=preview[index];
  const previewOnly=!!variant && !supportBaseActive(source.rollBase);
  // The first legal socket can still need a permit to trigger a long cast.
  // Prefer an instant, unencumbered Art for direct trigger trials.
  const fast=def.trigger && Object.values(SKILLS).find(d=>!d.requirements && !d.noDrop &&
    d.useTime<=.5 && d.delivery.type==='nova' && supportFitsInst(def,makeSkillGem(d,1,'legendary')));
  const proc=def.mods.filter(m=>m.stat.startsWith('proc_')).map(m=>PROCS[m.stat.slice(5)]).find(Boolean);
  const guard=proc?.trigger==='block' || def.mods.some(m=>m.stat==='guardParry');
  const host=guard?'shield_up':fast?.id??cases[0].host, links=fast||guard?[]:cases[0].links;
  const {w,p,enemy,target}=prepareSkill(SKILLS[host]);
  const fit=(item:SupportDef,level:number)=>{
    const inst=makeSkillGem(SKILLS[host],1,'legendary');
    for (const [i,id] of links.entries()) inst.sockets[i]={def:SUPPORTS[id],level:1};
    inst.sockets[links.length]={def:item,rolled,level};
    p.skills=[inst]; w.meta.knownSkills.set(host,inst);
    return inst;
  };
  const mark=()=>supportMarks(w,p,p.skills[0]!).find(m=>m.id===def.id)!;
  for(const test of cases) {
    levels++;
    assert.ok(test.roles.length);
  }
  const inst=fit(def,1);
  const initial=mark();
  assert.ok(initial?.serving && !initial.fired,def.id+' invalid initial state');
  if (proc?.when==='lowMana') p.mana=50;
  if (def.mods.some(m=>m.stat==='orbOnHit_es')) {
    p.sheet.setSource('inspection-es',[mod('energyShield','flat',120)]);
    p.es=0;
  }
  if (def.mods.some(m=>m.stat==='hemorrhageOnBleed' || m.stat==='bloodletterFuryOnBleedHit')) {
    enemy.applyStatus('bleed',2,12,'inspection');
  }
  const lunge=def.mods.some(m=>m.stat==='autoLungeIcd');
  if (lunge) {
    enemy.pos.x=p.pos.x+110;
    target.pos={...enemy.pos};
  }
  if (proc?.trigger==='kill') {
    // Keep the target alive and exercise the standard rare-hit route.
    enemy.rarity='rare';
    p.sheet.setSource('inspection-rare',[mod('killProcOnHit','flat',1)]);
  }
  if (guard) {
    enemy.pos.x=p.pos.x+21; enemy.aiTargetId=p.id;
    assert.ok(w.useSkill(p,inst,{...enemy.pos}));
    w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),{...p.pos});
  } else if (def.trigger) {
    (inst.state??={}).triggerOff=false;
    const spec=def.trigger, ctx={aim:target.pos,rollT:1};
    for(let i=0;i<80 && !mark().fired;i++) {
      if (spec.on==='statusApply') w.bankStatusTriggers(p,typeof spec.status==='string'?spec.status:spec.status?.[0]??'burn',target.pos);
      else if (spec.on==='damageTaken') w.bankDamageTakenTriggers(p,p.maxLife(),enemy);
      else w.rollTriggers(p,spec.on,ctx);
    }
  } else {
    w.executeSkill(p,inst,{...target.pos},lunge?{targetInfo:{actor:enemy,pos:{...enemy.pos}}}:undefined);
    // Exercise the collision handler directly, as in probe_cleavecomponents.
    if (proc?.trigger==='collision') w['rollCollisionProcs'](p,inst,enemy);
    // Reach the longest hit bank through the same strikes as the live skill.
    if (initial.cut?.kind==='brood') for(let i=0;i<100 && !mark().fired;i++) w.executeSkill(p,inst,{...target.pos});
  }
  const linked=mark().useAt!==undefined;
  assert.ok(linked || mark().fired,def.id+' gave no host feedback');
  // A release alone misses delayed salvos, travel and rolls at contact.
  // Keep the host and the native chance. Never accept a manufactured pulse.
  if (!def.trigger && !mark().fired) {
    const onContact=def.mods.some(m=>/^(apply_|proc_|orbOnHit_|hemorrhageOnBleed|bloodletterFuryOnBleedHit|aureateWritDamage)/.test(m.stat));
    const grip=def.mods.some(m=>m.stat==='crushingHoldBleed');
    const stepDt=def.mods.some(m=>m.stat==='orbOnHit_es')?0.2:0.05;
    for (let i=0;i<(onContact?60:grip?40:18) && !mark().fired;i++) {
      if (onContact && i>0 && !enemy.dead) w.executeSkill(p,inst,{...target.pos});
      if (mark().fired) break;
      w.update(stepDt);
    }
  }
  const live=mark();
  if (guard) assert.ok(live.fired,def.id+' missed guard feedback');
  if (live.fired) {
    assert.ok(live.pulse && Number.isFinite(live.pulse.at));
    const network=copySupportPresentation({[host]:[live]})[host][0];
    assert.deepEqual(network.pulse,live.pulse);
    assert.deepEqual(network.cut,live.cut);
    w.time+=.6;
    assert.ok(!mark().fired && !mark().pulse,def.id+' stale event');
  }
  const {id,name,color,role,roles,cut}=initial;
  const design:Pick<SupportMark,'id'|'name'|'color'|'role'|'roles'|'cut'>={id,name,color,role,roles,cut};
  return {...design,host,links,rolled,previewOnly,levelCount:cases.length,
    lines:def.rollBase?veinLines(def.rollBase,rolled):[],description:def.description,
    trial:guard?'Frontal hit on a raised guard':def.trigger?'Trigger handler':proc?.trigger==='collision'?'Collision handler':
      proc?.trigger==='kill'?'Rare enemy hit':proc?.when==='lowMana'?'Cast at low mana':'Art use and follow-up',
    event:!!live.fired,linked,stat:live.pulse?.stat,trigger:def.trigger?.on};
}));
// An opt-in combat cue must still be reachable in each of its original
// encounters. Test the defaults and every rolled cut independently.
for(const id of INSCRIPTION_COMBAT_CUES)assert.ok(SUPPORTS[id],id+' is not registered');
for(const t of trials)if(INSCRIPTION_COMBAT_CUES.has(t.id))assert.ok(t.event,t.id+' lost its combat cue');
const missed=trials.filter(t=>(t.trigger||t.cut||t.role==='proc') && !t.event).map(t=>t.id);
const counts={names:rows.length,configurations:trials.length,levels,preview:trials.filter(t=>t.previewOnly).length,
  triggered:trials.filter(t=>t.trigger && t.event).length,observed:trials.filter(t=>t.event).length};
console.log(counts,'Missed',missed);
if (process.argv.includes('--report')) {
  mkdirSync('balance/reports',{recursive:true});
  writeFileSync('balance/reports/census-fits.json',JSON.stringify(trials));
}
assert.deepEqual(missed,[]);
assert.equal(rows.length,definitions.length);
