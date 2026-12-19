// node --import tsx balance/probe_recoveryPaths.ts
import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { mod } from '../src/engine/stats';
import { runAIActions } from '../src/engine/aiActions';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { makeSkillInstance, supportFitsInst } from '../src/engine/skills';
import { skillFieldVisual } from '../src/engine/skillFieldVisual';
import type { Actor } from '../src/engine/actor';
import type { Vec2 } from '../src/core/math';

function arena(){
  const w=makeSimWorld('warrior',2951);
  const p=w.player;
  p.pos={x:820,y:740};p.fillResources();p.life*=.35;
  const foe=w.createMonster('skeleton_warrior',12,'enemy');
  foe.tier=p.tier;foe.pos={x:860,y:740};foe.brain=undefined;foe.stationary=true;
  w.actors=[p,foe];w.update(.001);
  const cast=w as unknown as {
    executeSkill(a:Actor,inst:ReturnType<typeof makeSkillInstance>,aim:Vec2,opts:object):void;
    resolveTargeting(a:Actor,inst:ReturnType<typeof makeSkillInstance>,aim:Vec2):unknown;
  };
  const use=(id:string,echo=false)=>{
    const inst=makeSkillInstance(SKILLS[id],1,5);
    if(echo)inst.sockets[0]={def:SUPPORTS.consecrated_echo,level:1};
    const targetInfo=inst.def.targeting?cast.resolveTargeting(p,inst,foe.pos):undefined;
    cast.executeSkill(p,inst,foe.pos,{targetInfo,noCooldown:true,noRepeat:true});
    return inst;
  };
  return {w,p,foe,use};
}

function checkCasts(){
  const hosts=Object.values(SKILLS).filter(d=>supportFitsInst(SUPPORTS.consecrated_echo,makeSkillInstance(d,1,5)));
  assert(hosts.some(d=>d.id==='war_cry')&&hosts.some(d=>d.id==='battle_standard'));
  for(const d of hosts){
    const {p,w,use}=arena();
    const at={...p.pos};
    use(d.id,true);
    const zones=w.zones.filter(z=>z.healTick);
    assert.equal(zones.length,1,d.id);
    const z=zones[0];
    assert.equal(z.healSymbol,'support:consecrated_echo');
    assert.equal(skillFieldVisual(z,w.time).skillId,'consecration');
    assert.equal(z.dmgMult,0);
    assert.equal(skillFieldVisual(z,w.time).mendPhase,0);
    if(d.delivery.type==='self')assert.deepEqual(z.pos,at);
    if(d.id==='battle_standard'){
      const planted=w.actors.find(a=>a.construct && a.owner===p);
      assert(planted);assert.deepEqual(z.pos,planted.pos);
    }
    p.pos={...z.pos};
    for(let i=0;i<30;i++)w.update(1/48);
    assert.equal(p.mendCue?.symbolSource,z.healSymbol,d.id);
  }
  for(const id of ['war_cry','battle_standard']){
    const {w,use}=arena();use(id);
    assert(!w.zones.some(z=>z.healTick),id);
  }
  {
    const {w,p,foe,use}=arena();
    use('war_cry',true);
    const z=w.zones.find(z=>z.healTick)!;
    const friend=w.createMonster('skeleton_warrior',12,'player');
    friend.fillResources();friend.life*=.3;friend.tier=p.tier;
    friend.pos={x:z.pos.x+30,y:z.pos.y};friend.stationary=true;friend.brain=undefined;
    w.actors.push(friend);
    const at={...z.pos};
    p.pos.x+=200;foe.life*=.3;
    for(let i=0;i<20;i++)w.update(1/48);
    assert.equal(Boolean(friend.mendCue),false);
    assert((skillFieldVisual(z,w.time).mendPhase??0)>.8);
    for(let i=0;i<10;i++)w.update(1/48);
    assert.deepEqual(z.pos,at);
    assert.equal(friend.mendCue?.symbolSource,z.healSymbol);
    assert(!p.mendCue&&!foe.mendCue);
    for(let i=0;i<220;i++)w.update(1/48);
    assert(!w.zones.includes(z)&&!friend.mendCue);
  }
  for(const full of [false,true]){
    const {w,p,use}=arena();
    if(full)p.fillResources();
    const life=p.life,max=p.maxLife();
    for(const id of ['chill','silence','vulnerable','weaken'])p.applyStatus(id,0,1,'test');
    assert.equal(p.statuses.length,4);
    use('sanctus_sentinel_host');
    assert.equal(w.actors.filter(a=>a.owner===p&&a.defId==='ult_sanctus_sentinel').length,2);
    assert.equal(p.statuses.length,1);
    assert(Math.abs(p.life-life-(full?0:max*.24))<.00001,'single 24% caster heal');
    assert.equal(p.mendCue?.symbolSource,full?undefined:'art:sanctus_sentinel_host');
    assert.equal(w.texts.filter(t=>t.kind==='healing').length,full?0:1);
  }
  console.log('PASS',hosts.length,'Echo hosts, planting, no grant, timing, expiration, ally filtering, two sentinels, single heal and cleanse');
}

import { createRequire } from 'node:module';
import { paidRecovery } from '../src/engine/mendCue';
import { recoveryVisuals, recoverySource, type RecoveryPath } from '../src/engine/recoveryVisuals';
import { symbolSources } from '../src/data/combatSymbolSources';
import { dressedMend } from '../src/engine/combatSymbols';
import { tickRestoreGains,feedingCueState } from '../src/engine/feedingCues';
import { serializeSnapshot,applySnapshot } from '../src/net/snapshot';
import { PROCS } from '../src/data/procs';

function checkReceipts(){
  const {w,p,foe}=arena();
  p.life=p.maxLife()-.24;
  runAIActions(w,p,[{do:'heal',frac:.05}]);
  assert.equal(p.life,p.maxLife());
  assert.equal(p.mendCue?.symbolSource,'effect:script');
  assert(!w.texts.some(t=>t.kind==='healing'));
  const sources=new Set(symbolSources('healing').map(r=>r.key));
  const simultaneous=new Set<string>();
  for(const key of Object.keys(recoveryVisuals) as RecoveryPath[]){
    const source=key==='procHeal'?'proc:second_wind':key==='appliedMend'?'proc:litany_woe':recoverySource(key);
    assert(sources.has('healing/'+source),source);
    const {art,continuous}=recoveryVisuals[key];
    assert(!simultaneous.has(JSON.stringify(art)));simultaneous.add(JSON.stringify(art));
    p.fillResources();delete p.mendCue;
    const max=p.maxLife();
    assert.equal(paidRecovery(p,p.healBy(40),key,source),0);assert(!p.mendCue);
    p.life=max*.3;p.lifeSealAt=p.life+max*.1;
    const amount=paidRecovery(p,p.healBy(max),key,source);
    const cue=feedingCueState(p).mend!;
    assert.equal(cue.symbolSource,source);
    assert.equal(cue.shape,art.shape);
    assert(Math.abs(amount-.1*max)<.00001);
    assert(Math.abs(cue.from-.3)<.00001 && Math.abs(cue.to-.4)<.00001);
    assert(!dressedMend(cue,{['healing/'+source]:{mode:'hidden'}}));
    assert.equal(dressedMend(cue,{healing:{mode:'symbol',look:'symbol_ember'}})?.shape,'flame');
    p.lifeSealAt=undefined;
    if(continuous)for(let i=0;i<60;i++){
      tickRestoreGains(p,1/60);
      paidRecovery(p,p.healBy(.01),key,source);
      assert.equal(feedingCueState(p).mend,cue);
    }
    p.life=max*.1; tickRestoreGains(p,.01);assert(!p.mendCue);
    p.downed=true;paidRecovery(p,5,key,source);assert(!p.mendCue);p.downed=false;
  }
  for(const proc of Object.values(PROCS).filter(r=>r.effect.type==='heal')){
    p.life=p.maxLife()*.3;
    delete p.mendCue;
    (w as any).executeProc(proc,p,null,foe);
    assert.equal(feedingCueState(p).mend?.symbolSource,'proc:'+proc.id,proc.id);
  }
  console.log('PASS',simultaneous.size,'paid-only designs, cap, seal, injury, downing, continuous motion, Wardrobe overrides and direct healing procs');
}
function checkAreaEffects(){
  const {exercise}=createRequire(import.meta.url)('./recovery-stage.cjs');
  for(const key of ['heartwood','sanctuary','glass','lattice','converge','detonate','squall','harvest','dawn','spring']){
    const {w,p,foe}=arena();
    const ally=(x:number,y:number,full=false)=>{
      const a=w.createMonster('skeleton_warrior',12,'player');
      a.fillResources();a.stationary=true;a.brain=undefined;a.pos={x,y};a.tier=p.tier;
      if(!full)a.life*=.32;
      w.actors.push(a);return a;
    };
    const a=ally(861,740),full=ally(860,750,true),outside=ally(820,1080),other=ally(865,743);
    other.tier=p.tier+1;
    const before=a.life;
    w.update(.001);
    exercise(w,p,a,foe,key,{makeSkillInstance,SKILLS,SUPPORTS});
    assert(a.life>before,key);
    assert(!full.mendCue && !foe.mendCue && !outside.mendCue && !other.mendCue,key);
    assert.equal(a.mendCue?.symbolSource,recoverySource(key==='harvest'?'harvestKin':key as RecoveryPath),key);
    assert(!w.texts.some(t=>t.kind==='healing'));
    if(key==='harvest')assert.equal(p.mendCue?.symbolSource,recoverySource('harvest'));
    const snap=serializeSnapshot(w,2),client=makeSimWorld('warrior',423);
    applySnapshot(client,snap);
    const index=snap.actors.findIndex(r=>r.id===a.id);
    assert.equal(feedingCueState(client.actors[index]).mend?.symbolSource,a.mendCue?.symbolSource);
    tickRestoreGains(a,2);
    assert(!a.mendCue);
  }
  console.log('PASS garden, sanctuary, shatter, three Gestalt shapes, cloud, harvest, dawn, bloom and peer receipts');
}

// Exercise the press, cast time and scheduled follow-up as well as the
// individual deliveries. The parent lattice can heal before the summons.
function checkPress(){
  for(const id of ['war_cry','battle_standard','sanctus_of_the_seven_seals']){
    const {w,p}=arena();
    w.actors=[p];
    p.sheet.setSource('requirements',['willpower','charisma','strength','dexterity','mana'].map(s=>mod(s,'flat',250)));
    p.fillResources();p.life=p.maxLife()*.25;
    const inst=makeSkillInstance(SKILLS[id],1,5);
    p.skills[0]=inst;
    const sanctus=id==='sanctus_of_the_seven_seals';
    if(sanctus)for(const debuff of ['chill','vulnerable','weaken'])p.applyStatus(debuff,0,4,'test');
    else inst.sockets[0]={def:SUPPORTS.consecrated_echo,level:1};
    assert(w.useSkill(p,inst,{x:p.pos.x+40,y:p.pos.y},true),id);
    const observed=new Set<string>();
    for(let i=0;i<144;i++){
      w.update(1/48);
      const source=p.mendCue?.symbolSource;
      if(source)observed.add(source);
    }
    if(sanctus){
      assert.deepEqual([...observed],['effect:recovery.lattice','art:sanctus_sentinel_host']);
      assert.equal(w.actors.filter(a=>a.defId==='ult_sanctus_sentinel').length,2);
      assert.equal(p.statuses.length,0);
    }else{
      assert.equal(w.zones.filter(z=>z.healTick).length,1,id);
      assert.deepEqual([...observed],['support:consecrated_echo']);
    }
  }
  console.log('PASS seat presses and Sanctus lattice before the Sentinel follow-up');
}

const reset=seedGlobalRandom(57011);
try{
  checkCasts();
  checkReceipts();
  checkAreaEffects();
  checkPress();
}finally{reset()}
