// node --import tsx balance/probe_art_coverage.ts
// Every registered definition gets a committed cast and a native delivery.
// This checks attempted contacts on the caster, not damage or independent
// summons. Some spells need an additional payload or have no hostile target.
import assert from 'node:assert/strict';
import { verifyAftercast } from './artAftercast';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { SKILLS } from '../src/data/skills';
import { instanceDelivery, instanceCaparison, instanceSyzygy, makeSkillInstance } from '../src/engine/skills';
import { visitCastContacts } from '../src/render/vis/combatTargets';
import { deliveryCoverage } from '../src/render/vis/flightContacts';

const counts:Record<string,number>={},different:string[]=[],errors:string[]=[];
let launches=0,compared=0,forecasted=0,steps=0,hits=0;
const omitted:string[]=[],unseen:string[]=[],inactive:string[]=[],empty:string[]=[],extra:string[]=[];
const index=Object.values(SKILLS);
const followup:typeof index=[];
let shots=0,shotHits=0,shotPreviews=0,secondaryShots=0;
function stage(w:ReturnType<typeof makeSimWorld>,areaPass:boolean){
  const p=w.player;
  p.facing=0;
  p.invulnerable=true;
  const layout=areaPass?[[85,0],[155,0],[232,0],[73,-66],[87,65],[222,82],[-72,0],[38,-28]]:[[78,0],[145,0],[222,0],[73,-40],[87,48],[222,82],[-72,0],[46,-15]];
  return layout.map(([x,y],i)=>{
    const a=w.createMonster(['goblin_brute','skeleton_warrior','zombie','goblin_skirmisher','goblin_skirmisher','zombie','skeleton_warrior','zombie'][i],50,'enemy');
    a.pos={x:p.pos.x+x,y:p.pos.y+y};a.stationary=true;w.actors.push(a);return a;
  });
}
for(const def of index){
  const restore=seedGlobalRandom(74);
  try{
    const inst=makeSkillInstance(def),d=instanceDelivery(inst);
    assert(Object.hasOwn(deliveryCoverage,d.type));
    counts[d.type]=(counts[d.type]??0)+1;
    const areaPass=d.type!=='projectile';
    const w=makeSimWorld('warrior',8611);
    const targets=stage(w,areaPass);
    const p=w.player,aim={x:p.pos.x+(d.type==='projectile'&&d.origin==='cursor'?72:282),y:p.pos.y};
    // Scatter can point away from a forward group. Give random bearings
    // nearby bodies around the full circle for this cast.
    if(d.type==='projectile'&&def.aim?.random){
      targets.forEach((a,i)=>{const ang=i*Math.PI*2/targets.length;
        a.pos={x:p.pos.x+40*Math.cos(ang),y:p.pos.y+40*Math.sin(ang)};});
    }
    if(def.targeting?.target==='corpse'){
      w.corpses.push({pos:{...aim},defId:'zombie',level:8,maxLife:80,remaining:10});
    }
    const resolved=areaPass&&def.targeting?w.resolveTargeting(p,inst,aim)??undefined:undefined;
    p.casting={inst,targetInfo:resolved,aim,lockedAim:aim,mode:'cast',elapsed:.15,total:.5,held:true,baseMult:1};
    const scan=()=>{
      const actors=new Set<number>();
      const old=Math.random;
      try{
        Math.random=()=>assert.fail(def.id+' consumed randomness on preview');
        visitCastContacts(w,p,(a,pos)=>{
          assert(targets.includes(a)&&Number.isFinite(pos.x)&&Number.isFinite(pos.y));
          actors.add(targets.indexOf(a));
        });
      }finally{Math.random=old;}
      return [...actors].sort().join(',');
    };
    const counter=instanceCaparison(inst)?.counterUpkeep;
    const spur=instanceCaparison(inst)?.kind==='spur';
    const lash=def.id==='amber_discharge';
    if(instanceSyzygy(inst)?.kind==='stars'){
      assert.equal(scan(),'','an empty pendulum cannot shoot');
      p.syzygyStars=1;
    }
    const first=scan();
    if(counter||lash||spur)assert.equal(first,'',def.id+' advertised a premature hit');
    assert.equal(scan(),first,def.id+' unstable');
    if(first)forecasted++;
    p.casting=null;

    // Run the native firing pattern and collision clock, sampling
    // at the damage boundary so evasion cannot be mistaken for a miss.
    const got=new Set<number>(),owned=new Set<number>();
    const native=w['resolveHit'].bind(w);
    // Targets keep their hit and proc mechanics. Invulnerability keeps
    // bodies present across later legs of the same flight.
    for(const a of targets)a.invulnerable=true;
    w['resolveHit']=(...args)=>{
      const [caster,,a]=args;
      if(caster===p&&targets.includes(a))got.add(targets.indexOf(a));
      if((caster.owner===p||caster.owner?.owner===p)&&targets.includes(a))owned.add(targets.indexOf(a));
      return native(...args);
    };

    const caroms=d.type==='projectile'?d.caroms:undefined;
    const sites=caroms?caroms.anchors+(caroms.hang?1:0):1;
    if(lash){
      p.skills=[inst];
      p.aimPos=aim;
      assert.ok(w.useSkill(p,inst,aim));
    }else for(let j=0;j<sites;j++){
      const pos=caroms?{x:p.pos.x+40+j*50,y:p.pos.y}:aim;
      const targetInfo=areaPass?resolved:def.targeting?w.resolveTargeting(p,inst,pos)??undefined:undefined;
      w.executeSkill(p,inst,pos,{noCooldown:true,noRepeat:true,targetInfo});
    }
    if(counter){
      assert.ok(p.activeAuras.has(def.id)&&!w.projectiles.length);
      w['fireParthianCounter'](p,targets[0]);
    }
    if(!areaPass&&!w.projectiles.length){inactive.push(def.id);continue;}
    launches++;
    const shown=new Set(first?first.split(',').map(Number):[]);
    // A held current grows over several ticks, and a kick sweeps after release.
    if(lash||spur){
      for(let i=0;i<(lash?80:15);i++){
        if(lash)w.update(1/60);
        else{ w.time+=1/60; w['cavalry'].update(1/60); }
        visitCastContacts(w,p,a=>shown.add(targets.indexOf(a)));steps++;
      }
      assert.ok(got.size>0,def.id+' made no contacts after windup');
    }
    const flying=()=>areaPass?(w.zones.length||p.leap||p.dash):w.projectiles.length;
    for(let i=0;i<240&&flying();i++){
      visitCastContacts(w,p,a=>shown.add(targets.indexOf(a)));steps++;
      // Dashes need the full movement and separation pass.
      if(p.dash){w.update(1/60);continue;}
      w.time+=1/60;
      if(areaPass){w['updateZones'](1/60);w['updateLeaps'](1/60);}
      else w['updateProjectiles'](1/60);
    }
    visitCastContacts(w,p,a=>shown.add(targets.indexOf(a)));
    const actual=[...got].sort().join(',');
    if(!actual)followup.push(def);
    if(actual)hits++;else if(first||!areaPass)empty.push(def.id);
    if(!areaPass){
      shots++;
      if(actual)shotHits++;
      if(first)shotPreviews++;
      if(first&&actual!==first)secondaryShots++;
    }
    for(const ix of got)if(!shown.has(ix))unseen.push(def.id+' '+ix);
    for(const ix of shown)if(!got.has(ix)&&!owned.has(ix))extra.push(def.id+' '+ix);
    for(const ix of first?first.split(',').map(Number):[])if(!got.has(ix))omitted.push(def.id+' '+ix);
    if(first){
      compared++;
      if(first!==actual)different.push(def.id+' '+first+' => '+actual);
    }
  }catch(e){errors.push(def.id+' '+String(e));}finally{restore();}
}
console.log({catalogue:index.length,counts,forecasted,launches,hits,steps,compared,expanded:different.length,shots,shotHits,shotPreviews,secondaryShots,errors,inactive,empty,omitted,unseen,extra:extra.slice(0,40),extras:extra.length});
assert.deepEqual(errors,[]);
assert.equal(launches,index.length);
assert.equal(shots,counts.projectile);
assert.equal(shotHits,shots);
assert.deepEqual(inactive,[]);
assert.deepEqual(empty,[]);
assert.deepEqual(omitted,[]);
assert.deepEqual(unseen,[]);
assert.deepEqual(extra,[]);
// The longer course is opt-in for local iteration. Derive the cohort
// from today's registry so new content cannot fall outside the list.
if(process.argv.includes('--followup'))verifyAftercast(followup);
