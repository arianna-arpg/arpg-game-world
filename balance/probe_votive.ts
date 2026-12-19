// node --import tsx balance/probe_votive.ts
import assert from 'node:assert/strict';
import { SHRINES, ALTARS } from '../src/data/shrines';
import type { Altar, Shrine } from '../src/engine/world';
import { votiveKind, votiveWake, drawVotiveAltar, drawVotiveGift, VOTIVE_VIS } from '../src/render/vis/votive';

const pos={x:24,y:48};
const gifts=new Set(SHRINES.map(d=>d.relic));
assert(!gifts.has(undefined));
assert.equal(gifts.size,SHRINES.length);
const fields=new Set<string>();
const draw=(paint:(c:CanvasRenderingContext2D)=>void)=>{
  const ops:string[]=[],stack:number[]=[];
  const c=new Proxy({
    globalAlpha:1,
    save(){stack.push(this.globalAlpha);},
    restore(){assert(stack.length);this.globalAlpha=stack.pop()!;},
    createRadialGradient(){return {addColorStop(){}};},
  },{
    get(obj,key,receiver){
      if(key in obj)return Reflect.get(obj,key,receiver);
      return (...args:number[])=>{
        assert(key!=='fillText'&&key!=='strokeText');
        assert(args.every(Number.isFinite));
        ops.push(String(key)+' '+args.join(','));
      };
    }
  }) as unknown as CanvasRenderingContext2D;
  paint(c);
  assert.equal(stack.length,0);
  assert.equal(c.globalAlpha,1);
  return ops;
};
for(const def of SHRINES){
  const s:Shrine={pos,def,used:false};
  const render=(time:number,quiet=false)=>draw(c=>drawVotiveGift(c,s,time,quiet));
  assert.notDeepEqual(render(1),render(1.23));
  assert.deepEqual(render(1,true),render(2,true));
  s.used=true;
  assert(!render(1).length,'persisted shrine must stay dark');
  s.drunkAt=1;
  assert(render(1.2).length);
  assert(!render(1.01+VOTIVE_VIS.claimSeconds).length);
}
for(const def of ALTARS){
  const al:Altar={pos,def,affected:new Set()};
  const kind=votiveKind(al);assert(kind);fields.add(kind);
  assert.equal(votiveWake(al,1),0);
  al.affected.add(5);assert.equal(votiveWake(al,1),0);
  const halfway=votiveWake(al,1+VOTIVE_VIS.wakeSeconds*.5);
  assert(Math.abs(.5-halfway)<1e-6);
  al.affected.clear();
  assert.equal(votiveWake(al,1+VOTIVE_VIS.wakeSeconds*.5),halfway);
  assert.equal(votiveWake(al,2),0);
  al.affected.add(5);votiveWake(al,2);
  al.affected.add(6);al.affected.delete(5);
  assert.equal(votiveWake(al,3),1);
  const render=(time:number,quiet=false)=>draw(c=>drawVotiveAltar(c,kind,al,time,quiet,1));
  assert(render(1).length);
  assert.deepEqual(render(1,true),render(2,true));
  assert.notDeepEqual(render(1),render(1.3));
}
assert.equal(fields.size,ALTARS.length);
assert.equal(votiveKind({pos,def:{...ALTARS[0],offeringArt:undefined},affected:new Set()}),undefined);
console.log('Passed',gifts.size,'shrine gifts and',fields.size,'altar ornaments');
