import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { collectActiveFx } from '../src/render/screenFx';
import { ControlRim, drawControlRim } from '../src/render/vis/controlRim';
import { drawMemorial, memorialName, memorialState } from '../src/render/vis/memorial';
import { drawShaftLamp, shaftBearing } from '../src/render/vis/shaftLamp';

bootSimEngine();
const world=makeSimWorld('warrior',108),p=world.player;
const kit={pos:{x:0,y:0},recordIndex:0,owner:'p0',who:{classId:'retired',level:27},dwell:0,reclaimed:false};
const state=(t:number,u:number)=>memorialState(kit,t,false,u);
assert.equal(state(1,0).open,0);
assert.equal(state(1.3,.5).open,.5);
assert.equal(state(1.4,0).open,.5);
assert.ok(state(1.52,0).open<.5);
assert.equal(state(1.7,0).open,0);
assert.equal(state(2,.9).release,0);
kit.reclaimed=true;
assert.equal(state(2.1,0).release,0);
assert.ok(state(2.3,0).release>0);
assert.equal(state(2.55,0).release,1);
assert.equal(state(0,0).release,1,'replay of old reclaim');
for(const cls of CLASSES){
  const name=memorialName({...kit,who:{classId:cls.id,level:4}});
  assert.ok(name.includes(cls.name)&&name.includes('4'));
}
assert.match(memorialName(kit),/retired/);
let depth=0;
const c=new Proxy({} as CanvasRenderingContext2D,{get:(_,k)=>k==='globalAlpha'?1:(...args:unknown[])=>{
  if(k==='save')depth++;if(k==='restore')depth--;
  for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));
}});
drawMemorial(c,{...kit,reclaimed:false},2,true,.5);
for(const [w,h,ui] of [[480,300,1],[1280,720,1],[1920,1080,1.5],[390,844,.9],[320,180,.6],[3840,1080,1.1]]){
  assert.equal(shaftBearing(w,h,w/2,h/2,ui),undefined);
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180,x=w/2+6000*Math.cos(a),y=h/2+6000*Math.sin(a);
    const b=shaftBearing(w,h,x,y,ui)!;
    assert.ok(b&&b.alpha===1);
    assert.ok(Math.min(b.x,w-b.x,b.y,h-b.y)>26*b.size);
    assert.ok(Math.abs(Math.sin(b.angle-a))<1e-6);
    assert.ok(Math.abs((b.x-w/2)*Math.sin(a)-(b.y-h/2)*Math.cos(a))<1e-4);
    if(i%45===0)drawShaftLamp(c,w,h,x,y,i/360,i/100,i%90===0,ui);
  }
}
assert.equal(shaftBearing(480,300,0,150)?.alpha,.5);
const rim=new ControlRim();
for(const key of ['chill','frozen','stun','widdershins'])p.applyStatus(key,0,1,'camera');
const fx=collectActiveFx(p.statuses);
const test=(t:number,f=fx,quiet=false,dead=false)=>rim.sample(p,t,f,quiet,dead);
const opening=test(1)!;
const full=test(1.3)!;
assert.ok(opening.fern>0&&opening.fern<full.fern&&full.fern<full.ice);
assert.ok(full.reverse>0&&full.daze>0);
assert.deepEqual(test(1.32),full,'refresh replayed entry');
const less=fx.filter(f=>f.id!=='frozen');
test(1.35,less);
const reduce=test(1.44,less)!;
assert.ok(reduce.ice>0&&reduce.ice<full.ice);
assert.equal(reduce.fern,full.fern);
assert.equal(test(1.6,less)?.ice,0);
test(1.7,[]);
assert.equal(test(1.91,[]),undefined);
assert.ok(!rim.active);
assert.deepEqual(test(2,fx,true),full);
assert.equal(test(2.01,[],true),undefined);
test(3);assert.equal(test(3.1,fx,false,true),undefined);
test(4);assert.equal(rim.sample({},4.02,[],false,false),undefined);
test(4);assert.equal(test(2,[]),undefined);
for(const f of [full,opening,reduce])for(const quiet of [true,false])drawControlRim(c,960,540,1.37,quiet,1.22,f);
assert.equal(depth,0);
console.log('Passed all class names, interrupted and completed memorials, 2160 bearings, concurrent controls, quiet and clock resets');
