import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { instanceDelivery, makeSkillInstance, supportFitsInstOrCrew, type SkillDef } from '../src/engine/skills';
import { visitCastContacts } from '../src/render/vis/combatTargets';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { GridWalkField } from '../src/world/gridWalk';
import { updateAI } from '../src/engine/ai';

// Re-stage the original non-contact rows. Use native movement, AI and
// detonation clocks. Only the training targets are kept stationary.
function encounter(def:SkillDef,augments:string[]=[],dry=false,prepared=false){
  const restore=seedGlobalRandom(9137);
  try{
    const w=makeSimWorld('warrior',825),p=w.player;
    const inst=makeSkillInstance(def,1,5);
    const sockets:string[]=[];
    for(const key of augments){
      const sup=SUPPORTS[key];
      assert(sup,key);
      if(!supportFitsInstOrCrew(sup,inst,w.summonCrewSkills(inst)))continue;
      inst.sockets[sockets.length]={def:sup,level:1};sockets.push(key);
      if(sockets.length===inst.sockets.length)break;
    }
    if(augments.length&&!sockets.length)return;
    p.sheet.setSource('coverage',[{stat:'mana',kind:'flat',value:180}]);p.mana=p.maxMana();
    p.skills[0]=inst;p.invulnerable=true;p.facing=0;
    const d=instanceDelivery(inst);
    const at=(x:number,y=0)=>({x:p.pos.x+x,y:p.pos.y+y});
    const targets=[[31,0],[83,0],[125,0],[169,0],[83,52],[122,-42],[-44,0],[29,-50]].map(([x,y],i)=>{
      const a=w.createMonster(i===0?'zombie':'skeleton_warrior',15,'enemy');
      a.stationary=true;
      if(prepared){
        a.sheet.setSource('station',[{stat:'life',kind:'flat',value:100000},{stat:'evasion',kind:'override',value:0}]);a.fillResources();
      }else a.invulnerable=true;
      a.pos=at(x,y);a.brain=undefined;
      w.actors.push(a);return a;
    });
    if(d.type==='ground'&&d.castRange===0&&d.radius<=10)targets[0].pos=at(12);
    if(prepared&&d.type==='storm'&&d.onGround?.length){
      const grid=new GridWalkField(1600,1200,10);
      grid.fillRegion(0,0,1599,1199,'ground');
      // The same radius crosses a wet bank and a dry bank.
      grid.fillRegion(p.pos.x+60,500,p.pos.x+150,700,d.onGround[0]);
      w.walk=grid;
    }
    const t=def.targeting;
    const need=t?.requiresStatus??(d.type==='nova'?d.requiresStatus:undefined);
    if(need&&!dry){
      const status=Array.isArray(need)?need[0]:need;
      for(const j of [0,3,5])targets[j].applyStatus(status,2,5,'Test');
    }
    let aim={...targets[1].pos};
    if(t?.target==='enemy')aim={...targets[0].pos};
    let patient: typeof p | undefined;
    if(t?.target==='ally'||t?.target==='minion'||d.type==='nova'&&d.affects==='allies'){
      const ally=w.createMonster('zombie',10,'player');ally.owner=p;
      ally.pos=at(36,45);ally.life=ally.maxLife()*.33;ally.brain=undefined;patient=ally;w.actors.push(ally);aim={...ally.pos};
    }
    if(!dry&&t?.target==='corpse')w.corpses.push({pos:{...aim},defId:'zombie',level:8,maxLife:80,remaining:10});
    if(!dry&&d.type==='detonate'){
      const mine=p.skills[1]=makeSkillInstance(SKILLS.fire_mine);
      w.executeSkill(p,mine,aim,{noCooldown:true,noRepeat:true});
      for(let i=0;i<72;i++)w.update(1/60);
      assert(w.actors.some(a=>a.owner===p&&a.construct?.kind==='mine'&&a.construct.timer<=0),'arming');
    }
    // Some Arts need a prior deployment. Reuse the showcase recipe.
    const prep=prepared?SHOWCASE_SETUPS[def.id]?.prep:undefined;
    const recall=def.effects.some(f=>f.type==='recallImpales');
    if(prep&&d.type!=='detonate'){
      const setup=p.skills[1]=makeSkillInstance(SKILLS[prep.skill]);
      for(let i=0;i<(prep.presses??1);i++){
        const pos=targets[i?2:1].pos;
        w.executeSkill(p,setup,pos,{targetInfo:setup.def.targeting?w.resolveTargeting(p,setup,pos)??undefined:undefined,noCooldown:true,noRepeat:true});
        for(let k=0;k<Math.ceil((prep.then??.4)*60);k++)w.update(1/60);
      }
    }
    if(prepared&&recall)targets[3].applyStatus('impaled',0,1,'Probe',{rupture:12,ruptureType:'physical'});
    const targetInfo=t?w.resolveTargeting(p,inst,aim)??undefined:undefined;
    const preview=new Set<number>(),seen=new Set<number>(),hit=new Set<number>(),crew=new Set<number>();
    const before=new Set(w.actors);
    let spawned=0,forwarded=0;
    const observe=()=>{
      visitCastContacts(w,p,(a,pos)=>{
        const k=targets.indexOf(a);
        assert(Number.isFinite(pos.x+pos.y));
        if(k>=0)seen.add(k);
      });
    };
    const planting=sockets.includes('spirit_totem');
    if(planting){
      assert(w.useSkill(p,inst,aim,true),'blocked totem '+def.id);
      assert(p.casting?.plantTotem,'not planting '+def.id);
    }else p.casting={inst,aim,lockedAim:aim,mode:'cast',elapsed:.15,total:.5,held:true,baseMult:1,targetInfo};
    const rng=Math.random;
    try{Math.random=()=>assert.fail('preview rolled');observe();}finally{Math.random=rng;}
    for(const i of seen)preview.add(i);
    if(!planting)p.casting=null;
    // Bomber deaths resolve through a radial damage packet, outside
    // resolveHit. Observe actual pool changes independently of the cue.
    const blast=w['burstDamage'].bind(w);
    w['burstDamage']=(...args)=>{
      const lives=targets.map(a=>a.life);
      blast(...args);
      const source=args[7];
      if(source?.owner===p||source?.owner?.owner===p){
        targets.forEach((a,i)=>{if(a.life<lives[i])crew.add(i);});
      }
    };
    const native=w['resolveHit'].bind(w);
    w['resolveHit']=(...args)=>{
      const [source,,a]=args,k=targets.indexOf(a);
      if(k>=0){
        if(source===p)hit.add(k);
        else if(source.owner===p||source.owner?.owner===p)crew.add(k);
      }
      return native(...args);
    };
    if(!planting&&(!t||targetInfo))w.executeSkill(p,inst,aim,{targetInfo,noCooldown:true,noRepeat:true});
    if(prepared&&recall)assert(!targets[3].statuses.some(s=>s.id==='impaled')&&w.projectiles.some(p=>p.inst.def.id==='impale_spear'));
    const aura=p.activeAuras.has(def.id);
    if(d.type==='aura')assert(aura,'aura inactive '+def.id);
    if(planting)assert.equal(preview.size,0,'totem plant forecast a direct hit');
    const ticks=planting?320:d.type==='summon'||d.type==='construct'?270:d.type==='self'||d.type==='aura'?66:148;
    for(let i=0;i<=ticks;i++){
      if(i===72&&d.type==='construct'&&d.kind==='mine'){
        const command=p.skills[1]=makeSkillInstance(SKILLS.detonate_mines);
        w.executeSkill(p,command,aim,{noCooldown:true,noRepeat:true});
      }
      for(const a of w.actors)if(!before.has(a)&&a.owner===p){
        before.add(a);spawned++;
        if(a.skills.some(s=>s?.sockets.some(g=>g?.forwarded)))forwarded++;
      }
      observe();
      if(i<ticks){
        for(const a of w.actors)if(a.owner&&a!==patient)updateAI(a,w,1/60);
        w.update(1/60);
      }
    }
    if(planting)assert(spawned>0,'totem did not deploy '+def.id);
    if(prepared&&d.type==='storm'&&d.onGround?.length)assert(hit.has(1)&&!seen.has(0),'ground restriction');
    const diff=(a:Set<number>,b:Set<number>)=>[...a].filter(k=>!b.has(k)).join('');
    const any=new Set([...hit,...crew]);
    return {id:def.id,aura,kind:d.type,sockets,spawned,forwarded,ready:!!targetInfo,need:!!need,
      open:[...preview].join(''),hit:[...hit].join(''),crew:[...crew].join(''),
      early:diff(preview,any),late:diff(seen,any),missing:diff(hit,seen),owned:diff(crew,seen)};
  }finally{restore();}
}

const combinations:[string[],string[]][]=[[["judgement","flash_freeze","combustion_strike","eviscerate","soul_glut"],
  ["forked_focus","concentrated","square_sigil","spell_echo","resounding_echo","splash","multistrike"]],
  [["fireball","ice_spear","chain_lightning","whirlaxe"],
  ["splitting","piercing","chaining","volley","plus_projectile","forking"]],
  [["fireball","ice_spear","chain_lightning","firebolt"],
  ["forking","nova_release","splitting","piercing","square_sigil","spell_echo"]],
  [["heavy_strike","static_strike","cleave","frenzy","scythe_sweep"],
  ["multistrike","splash","echoing_might","square_sigil","concentrated","armor_piercing"]],
  [["flame_totem","ballista_sentry","frost_trap","summon_skeleton_mage","summon_skeleton_archer","summon_skeleton","summon_sporeling","summon_flame_sprite","summon_fire_golem","summon_raging_spirit","raise_dead"],
  ["resonance","splitting","piercing","volley","chaining","plus_projectile","square_sigil","concentrated","splash","spell_cascade","spell_echo","resounding_echo","multistrike"]],
  [["fireball","flash_freeze","chain_lightning","cleave","judgement"],
  ["spirit_totem","forked_focus","plus_projectile","piercing","splitting","spell_echo","multistrike","splash"]]];
export function verifyAftercast(definitions:SkillDef[]){
  type Result=NonNullable<ReturnType<typeof encounter>>;
  const tested:Result[]=[], variants:Result[]=[], dry:Result[]=[];
  const check=(r:Result)=>{
    const msg=r.id+' '+r.sockets.join(', ');
    assert.equal(r.early,'','incorrect first target '+msg);
    assert.equal(r.late,'','unexpected highlight '+msg);
    assert.equal(r.missing,'','missing player hit '+msg);
    assert.equal(r.owned,'','missing owned hit '+msg);
    if(r.kind==='summon'||r.kind==='construct')assert(r.spawned>0,'no deployment '+msg);
  };
  for(const def of definitions){
    const r=encounter(def,[],false,true)!;tested.push(r);
    if(def.effects.some(f=>f.type==='recallImpales')||r.need||def.targeting?.target==='corpse'||r.kind==='detonate'){
      const control=encounter(def,[],true)!;
      dry.push(control);
      assert(!control.open&&!control.hit&&!control.crew,'incorrect dry cast '+def.id);
    }
  }
  for(const [ids,mix] of combinations)for(const id of ids){
    const r=encounter(SKILLS[id],mix,false,true);
    if(r)variants.push(r);
  }
  // Exercise the rest of the roster with compatible native sockets,
  // including inherited ones. An Art with no admissible mix stays standalone.
  const supplemented=new Set(variants.map(r=>r.id));
  for(const def of definitions){
    if(supplemented.has(def.id))continue;
    const delivery=def.delivery.type;
    const mix=delivery==='aura'?['fleeting_devotion','concentrated','square_sigil']:
      delivery==='construct'||delivery==='summon'?
        ['resonance','plus_minion','splitting','piercing','volley','chaining','plus_projectile','square_sigil','concentrated','splash','spell_cascade','spell_echo','resounding_echo','multistrike']:
      delivery==='melee'?['multistrike','splash','echoing_might','triangle_sigil','concentrated','armor_piercing']:undefined;
    if(!mix)continue;
    const r=encounter(def,mix,false,true);
    if(r)variants.push(r);
  }
  const count=(rows:Result[],predicate:(r:Result)=>unknown)=>rows.filter(predicate).length;
  console.log({retested:tested.length,direct:count(tested,r=>r.hit),owned:count(tested,r=>r.crew),
    any:count(tested,r=>r.hit||r.crew),dormantControls:dry.length,
    summons:count(tested,r=>r.kind==='summon'&&r.spawned),constructs:count(tested,r=>r.kind==='construct'&&r.spawned),
    auras:count(tested,r=>r.aura),totems:count(variants,r=>r.sockets.includes('spirit_totem')&&r.spawned),
    mixes:variants.length,five:count(variants,r=>r.sockets.length===5),forwarded:count(variants,r=>r.forwarded),
    quiet:Object.fromEntries([...new Set(tested.map(r=>r.kind))].map(k=>[k,count(tested,r=>r.kind===k&&!r.hit&&!r.crew)])),
    issues:[...tested,...variants].filter(r=>r.early||r.late||r.missing||r.owned).slice(0,6)});
  for(const r of [...tested,...variants])check(r);
  for(const id of ['flash_freeze','combustion_strike','judgement']){
    const row=variants.find(r=>r.id===id&&r.sockets.includes('forked_focus'));
    assert(row&&row.open.length>=3&&row.open.includes(id==='judgement'?'7':'3'),'missing eligible secondary '+id);
  }
  for(const r of tested)if(r.id==='infernal_bombardment'||r.id==='shambler_horde')assert(r.crew,'silent bomber '+r.id);
  assert(tested.some(r=>r.kind==='detonate'&&r.crew),'armed mine did not fire');
  assert(variants.some(r=>r.forwarded&&r.crew),'no inherited support attacks');
  assert(variants.some(r=>r.id==='whirlaxe'&&r.sockets.includes('piercing')&&r.open==='0'));
}
