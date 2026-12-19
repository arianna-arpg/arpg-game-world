// node --import tsx balance/probe_waymark.ts
import assert from 'node:assert/strict';
import { WaymarkLayer, waymarkAnchor, waymarkHint, WAYMARK_CFG } from '../src/render/vis/waymark';
import { ATTENTION_CFG, type AttentionPoint } from '../src/world/attention';

const pitch=WAYMARK_CFG.pitch*ATTENTION_CFG.chevronScale;
const constrain=({x,y}:{x:number;y:number})=>({x:Math.max(34,Math.min(446,x)),y:Math.max(96,Math.min(266,y))});
for(const pos of [{x:-100,y:0},{x:-100,y:200},{x:500,y:999},{x:190,y:-80},{x:120,y:380}]){
  // One unrelated source already occupies the best seat.
  const used=[constrain(pos)];
  for(let i=1;i<ATTENTION_CFG.max;i++){
    const next=waymarkAnchor(constrain(pos),pos,used,constrain,480);
    assert.deepEqual(next,constrain(next));
    assert(used.every(o=>Math.hypot(o.x-next.x,o.y-next.y)>=pitch-.01));
    used.push(next);
  }
}
assert.match(waymarkHint({kind:'cart',cargo:'colors',life:.42,phase:'return'}),/Rally.*42%/);
assert.match(waymarkHint({kind:'altar',tint:'blue',offered:17,need:98,phase:'hungry'}),/17 \/ 98/);
assert.match(waymarkHint({kind:'siphon',phase:'draining',life:.5},'Mire thief'),/Mire thief.*50%/);
for(const phase of ['pursuit','grace','falling','chasm'] as const){
  const hint=waymarkHint({kind:'fault',variant:'new',phase,time:.5});
  assert.equal(hint.includes('protected'),phase==='pursuit'||phase==='grace');
}

const layer=new WaymarkLayer(),world={time:0,zone:{}};
const p:AttentionPoint={id:'cart',pos:{x:600,y:150},glyph:'x',color:'white',
  waymark:{kind:'cart',cargo:'relief',life:1,phase:'moving'}};
const stack:number[]=[],ink:string[]=[],alphas:number[]=[];
const ctx=new Proxy({
  canvas:{width:480,height:300},globalAlpha:1,
  save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop()!;},
  measureText(){return {width:123};},fillText(str:string){ink.push(str);},
  fill(){alphas.push(this.globalAlpha);},
},{get(target,k){return Reflect.get(target,k)??(()=>{});}}) as unknown as CanvasRenderingContext2D;
function draw(time:number,points:AttentionPoint[],hover=false){
  world.time=time;ink.length=alphas.length=0;
  layer.draw(ctx,world,points,hover?{x:446,y:150}:{x:50,y:100},pos=>pos,constrain);
  assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,1);
  if(!hover)assert.equal(ink.length,0);
  return Math.max(0,...alphas);
}
assert.equal(draw(0,[p]),0);
const entering=draw(.1,[p]);assert(entering>0&&entering<1);
assert.equal(draw(.1,[p]),entering);
assert.equal(draw(.4,[p],true),1);assert.match(ink[0],/road/);
const exit=draw(.5,[],true);assert(exit>0&&exit<1);assert.equal(ink.length,0);
assert(draw(.55,[p])>exit);
assert.equal(draw(.9,[{...p,pos:{x:200,y:50}}]),0);
draw(1,[p]);draw(1.3,[p]);
world.zone={};assert.equal(draw(1.31,[]),0);
console.log('Waymark positioning, interruption, visibility, pause, inspection and zone reset passed.');
