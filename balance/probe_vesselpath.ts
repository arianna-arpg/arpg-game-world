import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { sceneBegin, type MuState } from '../src/engine/scenes';
import { CLASSES } from '../src/data/classes';
import { MU_CFG } from '../src/data/mu';
import { NullInput } from '../src/net/intent';
import { leydenAnswer } from '../src/render/vis/leydenAnswer';
import { GuestThreads } from '../src/render/vis/guestThread';
import { SceneGuide } from '../src/render/vis/sceneGuide';
import { PROLOGUE_SCENE, type SceneDrillStage } from '../src/data/scenes';

const w=makeSimWorld('warrior',7643),host=w.player;
const skill=host.skills[0]!;
host.leydenAnswer={at:1,slot:0,art:skill.def.id,committed:10,paid:10,complete:true,needle:false,ink:skill.def.color};
assert.equal(leydenAnswer(host,1.2)?.paid,10);
assert.equal(leydenAnswer(host,.99),undefined);
assert.equal(leydenAnswer(host,1.9),undefined);
host.skills[0]=null;
assert.equal(leydenAnswer(host,1.2),undefined);
host.skills[0]=skill;

w.account.ledger.prologue_lived=1;
w.account.unlockedClasses=new Set(CLASSES.slice(0,3).map(c=>c.id));
assert.ok(sceneBegin(w,'mu'));
const step=(n:number)=>{for(let i=0;i<n;i++)w.update(1/60);};
step(20);
const st=w.scene!.state as MuState;
const awake=st.apps!.filter(v=>v.rank==='awake');
const join=(id:string)=>{
  const g=w.addSeat(id,CLASSES[4],new NullInput(),{startingCompanions:false});
  g.couch={pad:1,side:'right'};return g;
};
const a=join('a'),b=join('b');
const beside=(i:number)=>{
  const v=w.actorById(awake[i].id)!;
  return {x:v.pos.x+v.radius+MU_CFG.dwell.radius-12,y:v.pos.y};
};
a.actor.pos=beside(0);b.actor.pos=beside(1);
step(30);
assert.equal(st.guestDwell?.size,2);
a.actor.pos={...host.pos};
step(1);
assert.ok(!st.guestDwell?.has(a.actor));
assert.equal(st.guestDwell?.size,1);
step(36);
assert.equal(b.meta.classDef.id,awake[1].classId);
assert.equal(b.actor.guestVessel?.id,awake[1].id);
assert.equal(a.actor.guestVessel,undefined);
assert.equal(leydenAnswer(b.actor,1.2),undefined);
assert.ok(!st.classReq&&!w.texts.some(t=>t.text===b.meta.name));
const at=b.actor.guestVessel!.at;
// After a completed transfer the old thread must never reappear as a cancellation.
const guestLight=new GuestThreads();
let draws=0;
const paper=new Proxy({globalAlpha:1,save(){draws++;}},
  {get:(o,k)=>Reflect.has(o,k)?Reflect.get(o,k):()=>{}}) as unknown as CanvasRenderingContext2D;
while(w.time-at<.92){
  guestLight.draw(paper,w,st,false);
  step(1);
}
assert.ok(draws>0);
draws=0;
guestLight.draw(paper,w,st,false);
assert.equal(draws,0);
a.actor.pos=beside(0);step(14);w.removeSeat(a.id);step(60);
assert.equal(st.guestDwell?.size,0);
assert.equal(b.actor.guestVessel?.at,at);
assert.equal(w.meta.classDef.id,'warrior');

const lesson=PROLOGUE_SCENE.stages.find((s):s is SceneDrillStage=>s.kind==='drill'&&Array.isArray(s.goals));
assert.ok(lesson);
const drill=lesson;
const g=new SceneGuide(),sc=w.scene!;
sc.state={goalIx:0,acc:0};sc.bar={label:'',frac:0};
const words:string[]=[],positions:number[][]=[];
const c=new Proxy({globalAlpha:1,translate(x:number,y:number){positions.push([x,y]);},
  measureText(s:string){return {width:s.length*6};},fillText(s:string){words.push(s);}},
  {get:(o,k)=>Reflect.has(o,k)?Reflect.get(o,k):()=>{}}) as unknown as CanvasRenderingContext2D;
function paint(x:number,y:number,t:number,text=true){
  words.length=positions.length=0;sc.stageT=t;
  g.drill(c,sc,drill,x,y,860,['W','D','S','A'],'LMB',true,text,600);
}
paint(340,270,0);paint(340,270,1);
assert.ok(positions.some(([x,y])=>x===340&&y===292));
paint(509,314,2.5);
assert.ok(words.includes('Keep walking in any direction.'));
assert.ok(positions.some(([x,y])=>x===509&&y===336));
paint(15,314,2.6,false);
assert.equal(positions[0][0],118);
assert.ok(!words.some(v=>v.length>1));
paint(329,477,3.1);
assert.ok(positions[0][1]<477);
console.log('Guest choice, interruption, departure, host isolation, slot ownership, lesson tracking and edge placement passed.');
