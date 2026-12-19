// Target less frequent recovery calls in the simulation. Set up each runtime
// condition directly, then use the corresponding game handler to resolve it.
const assert=require('node:assert/strict');
const {makeSimWorld}=require('../src/sim/arena.ts');
const {SKILLS}=require('../src/data/skills.ts');
const {worldMoment}=require('../src/data/worldMoments.ts');
const {PROCS}=require('../src/data/procs.ts');
const {makeSkillInstance}=require('../src/engine/skills.ts');
const {updateAI}=require('../src/engine/ai.ts');
const {mod}=require('../src/engine/stats.ts');
const {seedGlobalRandom}=require('../src/sim/rng.ts');
const {applyEliteAffixes}=require('../src/engine/eliteAffixes.ts');
const reset=seedGlobalRandom(853);
const errors=[];
function test(key,fn){
  try{
    const w=makeSimWorld('warrior',301);
    const p=w.player;p.pos={x:820,y:740};w.actors=[p];
    const wound=a=>{a.fillResources();a.life*=.35;return a};
    const add=(type='skeleton_warrior',team='enemy',owner,x=870,level=20)=>{
      const b=w.createMonster(type,level,team,owner);
      b.pos={x,y:740};b.tier=p.tier;b.aggroed=true;
      w.actors.push(b);return b;
    };
    const skill=id=>makeSkillInstance(SKILLS[id],1,3);
    const foe=add();
    const buff=(a,stats)=>a.sheet.setSource('recovery-test',Object.entries(stats).map(([s,v])=>mod(s,'override',v)));
    w.update(.001);wound(p);
    const a=fn({p,foe,w,add,wound,skill,buff})??p;
    if(a===false)return;
    const source=a.mendCue?.symbolSource;
    if(key==='leech')assert(a.resourceFlows.length);
    else if(key==='altar')assert(a.life>a.maxLife()*.35&&w.flashes.some(f=>f.fx?.includes('altarAnswers')));
    else assert.equal(source,key.startsWith('proc:')?key:'effect:recovery.'+key);
  }catch(e){errors.push([key,e.message,e.stack.split('\n')[1]])}
}
try{
  test('conduit',({p})=>p.tickConduit({from:'mana',to:'life',ratio:1,drainFlat:20},.2,1,1));
  test('retreat',({w,add,wound})=>{
    const a=wound(add('stone_sentinel'));a.aiPhase='leash_home';a.aiAnchor={x:1250,y:740};
    updateAI(a,w,.1);return a;
  });
  test('doctrine',({w,p,skill,buff})=>{
    buff(p,{doctrine_quarry:1,doctrineTrait_quarry_mend:1});
    w.transientDoodads.push({kind:'stone_cairns',owner:p,ttl:5,maxTtl:15,d:{pos:{...p.pos},tier:p.tier}});
    w.battleDoctrines.cast(p,skill('doctrine_faultcall'),p.pos);
  });
  for(const [key,id] of Object.entries({champion:'soul_eater',siphon:'crimson_siphon',pylon:'umbilical_totem',rewind:'chrono_anchor',devour:'taskmaster'})){
    test(key,({w,p,foe:a,add,wound})=>{
      a.rarity='rare';applyEliteAffixes(a,[id]);wound(a);
      const st=a.eliteState,b=add(undefined,'enemy',undefined,900);
      if(key==='champion')w.kill(b,false,p);
      else{
        if(key==='siphon'){st.siphonTargetId=p.id;st.siphonTickLeft=.01;st.siphonCdLeft=0}
        else if(key==='pylon')st.propIds[id]=[b.id];
        else st.marks.push({affixId:id,kind:key==='rewind'?'rewind':'ring',x:b.pos.x,y:b.pos.y,radius:30,
          left:.01,max:.4,color:'#fc8',pawnId:b.id});
        w.refreshEliteAffixes(.05);
      }
      return a;
    });
  }
  test('shelter',({w,p,skill})=>{
    const inst=skill('shield_up');
    inst.def={...inst.def,guardArts:{plates:{interval:.4,max:3},plateHeal:{radius:98,lifeFraction:.03}}};
    p.skills[0]=inst;p.casting={inst,mode:'guard',held:true};
    w.guardArts.update(.5);
  });
  for(const atCap of [false,true])test('soulPod',({w,p,add,wound})=>{
    const kin=[add(undefined,'enemy',undefined,1120,60),add(undefined,'enemy',undefined,1165,60),add(undefined,'enemy',undefined,1180,60)];
    for(const a of kin)a.fromZoneGen=true;
    assert(w.promoteMagicPack(kin,'soul_relay'));
    if(!atCap)kin.forEach(wound);
    w.kill(kin[0],false,p);
    for(let i=0;i<30;i++)w.refreshMagicPacks(.05);
    const target=kin.find(k=>k.plies>0);
    assert(target);
    assert.equal(w.flashes.some(f=>f.fx===worldMoment('healed')),!atCap);
    if(atCap){assert(!target.mendCue);return false}
    return target;
  });
  test('summonSiphon',({w,p,add,wound,skill})=>{
    const inst=skill('summon_skeleton');
    inst.def={...inst.def,delivery:{...inst.def.delivery,arts:{siphon:{ratio:.15,perSecond:.08,range:420}}}};
    const m=wound(add(undefined,'player',p));
    m.summonInst=inst;m.summonArtState={siphonCredit:16};
    w.summonArts.siphon(m,100);
    return m;
  });
  test('leech',({p,w,foe})=>{
    p.gripping={id:foe.id,verb:'carry',severed:0,struggle:0,statusAt:1,until:3,
      spec:{dot:{type:'physical',frac:.10},leech:1}};
    foe.heldBy=p.id;w.updateGrabs(.1);
  });
  for(const key of ['block','evade'])test(key,({p,foe,w,buff,skill})=>{
    buff(p,{life:10000,blockChance:key==='block'?1:0,lifeOnBlock:80,lifeOnEvade:80,evasion:key==='evade'?50000:0});
    p.life=5000;p.facing=0;
    const attack=skill('cleave');
    for(let i=0;i<36&&!p.mendCue;i++)w.resolveHit(foe,attack,p,.02,0);
  });
  test('onKill',({p,w,skill,foe,buff})=>{
    buff(p,{lifeOnKill:80,accuracy:9999});
    foe.life=1;
    for(let i=0;i<10&&!foe.dead;i++)w.resolveHit(p,skill('cleave'),foe,50,0);
  });
  test('sympathy',({p,w})=>{w.applySympathyEcho(p,{kind:'heal',n:20},.5)});
  test('proc:litany_woe',({p,w,foe,add,wound})=>{
    const ally=wound(add(undefined,'player',p));
    const proc=PROCS.litany_woe;
    w.executeProc({...proc,effect:{...proc.effect,onAppliedMend:{...proc.effect.onAppliedMend,chance:1}}},p,null,foe);
    return ally;
  });
  test('splinter',({p,w,add,wound,buff})=>{
    buff(p,{skelSplinterRally:.2});
    const m=wound(add(undefined,'player',p)),other=add(undefined,'player',p);
    w.kill(other,false);return m;
  });
  test('altar',({p,w})=>{
    w.altars=[{pos:{...p.pos},tier:p.tier,affected:new Set(),def:{color:'#8fc',radius:75,mods:[],mend:{base:10,perLevel:1,every:1}}}];
    w.updateAltars(1);
  });
}finally{reset()}
if(errors.length){console.log(JSON.stringify(errors));process.exitCode=1}
else console.log('PASS 19 conditional recovery routes');
