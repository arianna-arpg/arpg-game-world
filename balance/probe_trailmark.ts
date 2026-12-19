// node --import tsx balance/probe_trailmark.ts
import assert from 'node:assert/strict';
import { DEN_RETURN_SECONDS,type DenReturn } from '../src/data/denReturn';
import { HUNT_SIGNATURES } from '../src/data/huntSigns';
import { TOLL_STANDS } from '../src/data/holdfastArt';
import { drawTrailmark } from '../src/render/vis/trailmark';
import { trailmarkHint,type Trailmark } from '../src/world/trailmark';

// Inspect paths and transforms, ignoring colour. A palette swap cannot
// satisfy the identity test. Browser captures check legibility separately.
function trace(m:Trailmark,t=.77){
  const calls:unknown[]=[],stack:number[]=[];
  const c=new Proxy({globalAlpha:1,
    save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop()!;},
  },{get(obj,k){
    return Reflect.get(obj,k)??((...args:number[])=>{
      assert(!String(k).includes('Text'),'automatic lettering');
      assert(args.every(n=>typeof n!=='number'||Number.isFinite(n)),'invalid canvas geometry');
      calls.push([k,obj.globalAlpha,...args]);
    });
  }}) as unknown as CanvasRenderingContext2D;
  drawTrailmark(c,m,t);
  assert.equal(stack.length,0);assert.equal(c.globalAlpha,1);
  assert(calls.length>0);
  return JSON.stringify(calls);
}
function distinct(marks:Trailmark[]){
  const paths=new Set(marks.map(m=>trace(m)));
  assert.equal(paths.size,marks.length,'duplicate silhouette');
}
distinct((Object.keys(DEN_RETURN_SECONDS) as DenReturn[]).map(art=>({kind:'den',phase:'mouth',art})));
distinct(Array.from({length:18},(_,i)=>({kind:'keepers',phase:i===0?'last':'pack',remaining:i+1,art:'mootCord'})));
distinct(HUNT_SIGNATURES.map(sign=>({kind:'quarry',phase:'standing',health:1,sign})));
distinct(TOLL_STANDS.map(stand=>({kind:'toll',phase:'ready',stand})));
const town={kind:'borough',title:'Hamlet',total:4,alive:3,clock:.67} as const;
distinct((['dormant','muster','assault','grace'] as const).map(phase=>({...town,phase})));
assert.match(trailmarkHint({...town,phase:'grace'}),/Drive off.*3 \/ 4/);
assert.match(trailmarkHint({kind:'tracks',phase:'trail',found:2,total:3}),/2 \/ 3/);
assert.equal(trailmarkHint({kind:'keepers',phase:'pack',remaining:14}),'14 keepers left');
assert.match(trailmarkHint({kind:'toll',phase:'ready',stand:'assay'},'Pay 12 brilliant'),/12 brilliant/);
assert.doesNotMatch(trailmarkHint({kind:'toll',phase:'hostile',stand:'assay'},'Pay 12 brilliant'),/12 brilliant/);
for(const mark of [
  {kind:'shaft',phase:'lower'}, {kind:'tracks',phase:'trail',found:0,total:2},
  {kind:'keepers',phase:'last',remaining:1}, {kind:'quarry',phase:'running',health:.41},
  {...town,phase:'muster'}, {kind:'den',phase:'mouth'}
] as const)assert.notEqual(trace(mark,.22),trace(mark,.58));
console.log('Encounter silhouettes, motion, fallback art, canvas state and inspection passed.');
