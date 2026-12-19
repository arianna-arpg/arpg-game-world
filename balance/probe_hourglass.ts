// node --import tsx balance/probe_hourglass.ts
import assert from 'node:assert/strict';
import type { ActiveEncounter } from '../src/engine/encounter';
import { encounterClockView } from '../src/render/encounterClockView';
import { clockHint, EncounterClock, type EncounterClockView } from '../src/render/vis/encounterClock';

const scale={label:'Test field',id:'new',maxBonusTime:10,maxRadius:250};
const e={scale,def:{scales:[scale],timePerKill:.5,trigger:{color:'#dd482c'}},
  phase:'open',timer:5,maxTimer:20,bonusUsed:6,radius:100} as ActiveEncounter;
const w={zone:{},time:12,actorById:(id:number)=>({dead:id===2})} as unknown as Parameters<typeof encounterClockView>[0];
const open=encounterClockView(w,e);
assert.equal(open.fill,.25);assert.equal(open.ceiling,.45);
assert.equal(open.reserve,4);
const dry=encounterClockView(w,{...e,bonusUsed:10});
assert.equal(dry.fill,dry.ceiling);assert.equal(dry.reserve,0);
const shut=encounterClockView(w,{...e,phase:'collapsing',timer:0,veil:{collapseFrom:160} as ActiveEncounter['veil']});
assert.equal(shut.fill,.625);assert.equal(shut.ceiling,shut.fill);
assert(!shut.canFeed);assert.match(clockHint(shut),/63% radius/);
const settlement={...e,def:{...e.def,borough:{assault:{graceSec:20}}},
  bo:{stage:'grace',graceUntil:17,folkIds:[1,2,3]},timer:0} as ActiveEncounter;
const grace=encounterClockView(w,settlement);
assert.equal(grace.seconds,5);assert.equal(grace.fill,.25);assert.equal(grace.ceiling,.25);
assert.equal(grace.alive,2);assert.equal(grace.total,3);assert.match(clockHint(grace),/Dispersal/);
assert.equal(encounterClockView({...w,time:20},settlement).fill,0);

const clock=new EncounterClock(),stack:number[]=[],calls:unknown[]=[],ink:string[]=[];
const ctx=new Proxy({globalAlpha:1,
  save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop()!;},
  measureText(){return {width:200};},fillText(label:string){ink.push(label);},
},{get(obj,k){return Reflect.get(obj,k)??((...args:unknown[])=>{
  assert(args.every(n=>typeof n!=='number'||Number.isFinite(n)),String(k));
  calls.push([k,obj.globalAlpha,...args]);
});}}) as unknown as CanvasRenderingContext2D;
function draw(time:number,v?:EncounterClockView,hover=false,width=480,owner:object=w){
  ink.length=calls.length=0;
  clock.draw(ctx,owner,v?e:undefined,v,time,width,81,{x:hover?width/2:-500,y:81},false);
  assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,1);
  if(hover&&v)assert.equal(ink[0],clockHint(v));else assert.equal(ink.length,0);
  return JSON.stringify(calls);
}
assert.equal(draw(0,open),'[]');
const entering=draw(.1,open);
assert.notEqual(entering,'[]');assert.equal(draw(.1,open),entering);
draw(.5,open,true);draw(.75,dry,false,266);
const collapse=draw(.83,shut);
assert.notEqual(collapse,draw(.94,shut));assert.equal(draw(.94,shut),draw(.94,shut));
assert.notEqual(draw(1,undefined,true),'[]');assert.equal(draw(1.4,undefined,true),'[]');
draw(2,grace);draw(2.25,grace,true);
assert.equal(draw(2.3,open,false,480,{}),'[]');
const samples:EncounterClockView[]=[
  ...(['rose','arc','hunger','rime'] as const).map(court=>({...open,court,kind:'veil' as const,door:.5})),
  {...open,kind:'mirror'}, ...(['grace','muster','assault'] as const).map(phase=>({...grace,phase})),
  ...(['sap','gill','slag','crystal','sinew','wisp','brine'] as const).map(material=>({...dry,kind:'seam' as const,material,life:.2})),
];
const shapes=samples.map(sample=>{
  draw(0,sample);const shape=draw(.4,sample);
  assert.notEqual(shape,draw(.56,sample));
  return shape;
});
assert.equal(new Set(shapes).size,samples.length);
console.log('Encounter timing, live inputs, inspection, smooth transitions and silhouettes passed.');
