// node --import tsx balance/probe_fieldguide.ts
import assert from 'node:assert/strict';
import { COURT_FINISHES, type CourtFinish } from '../src/data/puzzleFinish';
import { SPAWNER_FINISH_SECONDS, type SpawnerFinish } from '../src/data/populationFinish';
import { gatherMark } from '../src/data/contractArt';
import { drawFieldGuide } from '../src/render/vis/fieldGuide';
import { fieldGuideHint, type FieldGuide } from '../src/world/fieldGuide';
import { collectAttention, registerAttentionSource, ATTENTION_CFG } from '../src/world/attention';

// Inspect paths and transforms, ignoring colour. A palette swap cannot
// satisfy the identity test. Browser captures check legibility separately.
function trace(m:FieldGuide,t=.77){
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
  drawFieldGuide(c,m,t);
  assert.equal(stack.length,0);assert.equal(c.globalAlpha,1);
  assert(calls.length>0);
  return JSON.stringify(calls);
}
function distinct(marks:FieldGuide[]){
  const paths=new Set(marks.map(m=>trace(m)));
  assert.equal(paths.size,marks.length,'duplicate silhouette');
}

const resources=['amberbole','gloomcap','geode','sunstone','frostvein','marrowheap','cinderbloom','tideglass','cropstone','aetherbloom'];
const gather={kind:'gather',phase:'collecting',claimed:2,need:5,tint:'white'} as const;
const materials=resources.map(id=>({...gather,art:gatherMark(id)}));
const courts=(Object.keys(COURT_FINISHES) as CourtFinish[]).map(art=>({kind:'court',phase:'unsolved',art,status:''} as const));
const enemy={actorId:51,remaining:1};
const all:FieldGuide[]=[
  ...(Object.keys(SPAWNER_FINISH_SECONDS) as SpawnerFinish[]).map(art=>({...enemy,kind:'nest',phase:'spawning',art} as const)),
  ...materials,...courts,{kind:'board',phase:'introduction'},
  {...enemy,kind:'writ',phase:'local'},{...enemy,kind:'writ',phase:'posted'},
  {...enemy,kind:'straggler',phase:'clear'},{...enemy,kind:'nest',phase:'spawning'},
  {...gather,art:gatherMark('constructor')},{kind:'court',phase:'unsolved',status:''}
];
distinct(all);
for(const m of all)assert.notEqual(trace(m,.21),trace(m,.52),m.kind+' needs motion');
assert.equal(gatherMark('__proto__'),'gather');
assert.equal(fieldGuideHint(materials[1]),'Gloomcap · 2 / 5 gathered');
assert.equal(fieldGuideHint({...courts[0],status:'The great chord · 1 / 4'},'the great chord'),'The great chord · 1 / 4');
assert.match(fieldGuideHint({...enemy,kind:'writ',phase:'posted'},'Thorn'),/Thorn.*Board writ.*1 left/);

// An on-screen stand cannot steal the last off-screen bearing.
const group=Array.from({length:ATTENTION_CFG.max+1},(_,i)=>({
  id:'node-'+i,pos:{x:i,y:0},color:'white',glyph:'',z:i===0?9:3,
}));
registerAttentionSource(()=>group);
const world={} as Parameters<typeof collectAttention>[0];
assert.deepEqual(collectAttention(world),group.slice(0,-1));
assert.deepEqual(collectAttention(world,p=>p.pos.x>0),group.slice(1));
const target={id:'fighter',pos:{x:80,y:40},color:'white',glyph:'',z:10};
registerAttentionSource(()=>[
  {...target,waymark:{...enemy,kind:'straggler',phase:'clear'}},
  {...target,id:'reward',waymark:{...enemy,kind:'writ',phase:'posted'}},
]);
assert.deepEqual(collectAttention(world).map(p=>p.id),['reward','node-0','node-1','node-2']);
console.log('Field guide silhouettes, animation, inspection and crowded viewport passed.');
