// Native HUD plates, wire state and actual return thresholds.
import assert from 'node:assert/strict';
import {bootSimEngine,makeSimWorld} from '../src/sim/arena';
import {SKILLS} from '../src/data/skills';
import {makeSkillInstance,skillCooldownSeconds} from '../src/engine/skills';
import {hivecallState,HIVECALL} from '../src/engine/hivecall';
import {ASSAULT} from '../src/engine/assault';
import {bondLife,broodView,retinueView} from '../src/render/retinueView';
import {serializeSnapshot} from '../src/net/snapshot';
import {drawRetinue,drawThrongEgg,trancePip} from '../src/render/vis/retinue';
import {landLifeDamage} from '../src/engine/damage';

bootSimEngine();
const w=makeSimWorld('hivecaller',123),seat=w.localSeat,p=w.player;
const host=makeSkillInstance(SKILLS.summon_swarmlings,1,3);
const cmd=makeSkillInstance(SKILLS.command_assault,1,3);
host.treeNodes=['crowded_cells'];
cmd.treeNodes=['patient_signal'];
p.skills=[host,cmd];
for(const g of p.skills)if(g)w.meta.knownSkills.set(g.def.id,g);
const view=(quiet=false,slot=54)=>retinueView(seat,w.time,12,slot*2+6,slot,6,140,quiet);
const step=(n:number)=>{for(let i=0;i<n;i++)w.update(1/60);};
step(2);
assert.equal(p.hivecallHud?.active,false);
assert.equal(view()[0].enter,0);
w.executeSkill(p,host,p.pos);step(30);
const h=p.hivecallHud!;
assert.equal(h.active,true);
assert.equal(h.rebirthDuration,4);
assert.ok(h.rebirth!<4&&h.rebirth!>3);
assert.equal(broodView(h,false,false).state.incubation,1-h.rebirth!/4);
const both=broodView({...h,meter:50,ready:1},true,false);
assert.equal(both.state.crown,.5);
assert.ok(both.lines.some(s=>s.includes('hatch'))&&both.lines.some(s=>s.includes('Recovering')));
assert.equal(broodView({meter:0,rebirth:2},false,false).state.incubation,undefined);
assert.equal(broodView({meter:0,remaining:9},true,true).state.form,9/HIVECALL.duration);
assert.equal(broodView({meter:101},true,true).state.crown,1);

const unit=skillCooldownSeconds(p,cmd);
for(const bank of [1.25,.5,1,9]){
  w.assaults.refund(p,cmd,bank*unit);
  const marks=view(),sig=marks.find(m=>m.kind==='signal');
  assert.ok(sig&&sig.kind==='signal');
  assert.equal(sig.hits,p.assaultHud!.hits);
  assert.equal(sig.fraction,p.assaultHud!.progress);
  for(const size of [14,26,38,54]){
    const [a,b]=view(false,size);
    assert.ok(a.x-a.w/2>=12&&b.x+b.w/2<=12+2*size+6&&a.x+a.w/2<b.x-b.w/2);
  }
}
assert.equal(p.assaultHud!.hits,ASSAULT.maxHits);
assert.equal(view(true)[1].pulse,1);
const state=serializeSnapshot(w,1);
assert.equal(state.actors.find(a=>a.id===p.id)?.hive?.rebirthDuration,4);
let depth=0;
const path:string[]=[];
const c=new Proxy({} as CanvasRenderingContext2D,{get:(_,k)=>(...args:unknown[])=>{
  if(k==='save')depth++;
  if(k==='restore')depth--;
  for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg));
  path.push(String(k)+JSON.stringify(args));
}});
function paint(quiet:boolean,clock:number){
  path.length=0;
  const hover=drawRetinue(c,view(quiet),clock,{x:99,y:120},quiet);
  assert.equal(hover?.lines[0],'Patient Signal');
  assert.equal(depth,0);
  return path.join(' ');
}
assert.notEqual(paint(false,1),paint(false,2));
assert.equal(paint(true,1),paint(true,2));
drawThrongEgg(c,0,0,12,4,0);
assert.ok(path.some(x=>x.startsWith('fillText["4"')));
assert.equal(depth,0);
step(213);
assert.equal(p.hivecallHud?.rebirthDuration,HIVECALL.rapidInterval);
assert.ok(p.hivecallHud!.rebirth!<=HIVECALL.rapidInterval);
assert.equal(hivecallState(host).meter,0);
// The last rapid hatch opens the wings once. A later meter gain must
// never replay the birth or fabricate a new egg.
view();
for(let i=0;i<120&&p.hivecallHud?.rebirth!==undefined;i++){step(1);view();}
const open=view()[0];
assert.ok(open.kind==='hive'&&open.emerged&&open.hatch===undefined);
step(27);
const settled=view()[0];
assert.ok(settled.kind==='hive'&&!settled.emerged);
const away=drawRetinue(c,view(),w.time,{x:-20,y:-20},false);
assert.equal(away,undefined);
trancePip(c,0,0,w.time);
assert.equal(depth,0);
cmd.treeNodes=[];
step(2);
const retiring=view().find(m=>m.kind==='signal');
assert.ok(retiring?.leaving);
step(14);
assert.equal(view().filter(m=>m.kind==='signal').length,0);
assert.equal(bondLife(40,100,70,.35).threshold,.35);
assert.ok(bondLife(40,100,70,.35).danger);
assert.equal(bondLife(15,100,20,.35).threshold,undefined);
assert.equal(bondLife(70,100,100,0).threshold,undefined);
const other=makeSimWorld('warrior',19);
const a=other.player,foe=other.createMonster('vacant_shell',1,'enemy');
foe.pos={...a.pos};other.actors.push(foe);
assert.equal(other.devPossess(foe),null);
const ride=foe.possession!;
assert.equal(ride.embodiedAt,other.time);
const vital=bondLife(a.life,a.maxLife(),ride.huskLifeAt,ride.huskLostFrac);
assert.ok(vital.threshold);
landLifeDamage(a,a.maxLife()*(1-vital.threshold-.02));other.update(1/60);
assert.equal(other.player===foe,true);
landLifeDamage(a,a.maxLife()*.06);other.update(1/60);
assert.equal(other.player===a,true);
console.log('Retinue HUD passed');
