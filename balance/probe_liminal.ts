// node --import tsx balance/probe_liminal.ts
import assert from 'node:assert/strict';
import { COURT_ENTRANCES, type CourtArrival } from '../src/data/veilgate';
import { CRESTS } from '../src/data/campaignArt';
import { RIFTWORK_FORMS } from '../src/data/riftworkArt';
import { RIFT_MATERIALS } from '../src/data/riftWake';
import { gateLookOf } from '../src/data/gateVisuals';
import type { RealmGateView, World } from '../src/engine/world';
import { drawLiminalArch, drawLiminalInterior, drawLiminalSeam, LiminalCrossing } from '../src/render/vis/liminal';

const draw=(paint:(c:CanvasRenderingContext2D)=>void)=>{
  const ops:string[]=[],stack:number[]=[];
  const c=new Proxy({
    globalAlpha:1,
    createPattern(){return null;},
    save(){stack.push(this.globalAlpha);},
    restore(){assert(stack.length);this.globalAlpha=stack.pop()!;},
    createLinearGradient(...values:number[]){ops.push('gradient '+values.join(','));return {addColorStop(){}};},
    createRadialGradient(){ops.push('alpha '+this.globalAlpha);return {addColorStop(){}};},
  },{
    get(obj,key,receiver){
      if(key in obj)return Reflect.get(obj,key,receiver);
      return (...args:(number|boolean)[])=>{
        assert(key!=='fillText'&&key!=='strokeText');
        assert(args.every(a=>typeof a==='boolean'||Number.isFinite(a)));
        ops.push(String(key)+' '+args.join(','));
      };
    }
  }) as unknown as CanvasRenderingContext2D;
  // Stone swatches use a separate backing canvas. Keep that cache work
  // out of the geometry trace, including the first cold paint.
  const previous=Object.getOwnPropertyDescriptor(globalThis,'document');
  const surface={scale(){},translate(){},createLinearGradient(){return {addColorStop(){}};},fillRect(){}};
  Object.defineProperty(globalThis,'document',{configurable:true,value:{
    createElement:()=>({getContext:()=>surface})
  }});
  try{paint(c);}finally{
    if(previous)Object.defineProperty(globalThis,'document',previous);
    else Reflect.deleteProperty(globalThis,'document');
  }
  assert.equal(stack.length,0);
  assert.equal(c.globalAlpha,1);
  return ops;
};

const pos={x:40,y:73},tint='#dd5533';
const courts=Object.keys(COURT_ENTRANCES) as CourtArrival[];
const entrances:RealmGateView[]=[
  ...courts.map(court=>({pos,kind:'court',court})),
  {pos,kind:'necropolis'},
  ...CRESTS.map(crest=>({pos,kind:'crusade',crest,color:tint})),
  ...RIFTWORK_FORMS.map(riftForm=>({pos,kind:'demon',riftForm,color:tint})),
  ...Object.keys(RIFT_MATERIALS).map(variant=>({pos,kind:'fracture',variant,color:tint}))
];
const marks=new Set<string>(),arches=new Set<string>();
for(const g of entrances){
  const look=gateLookOf(g.kind),arch=g.court??look.arch;
  if(arch||g.variant){
    const render=(time:number,quiet=false,gate=g)=>draw(c=>arch?
      drawLiminalArch(c,gate,arch,look.radius,tint,time,quiet):
      drawLiminalSeam(c,gate,tint,look.radius,time,quiet));
    const fresh={...g,openedAt:1};
    assert.equal(render(1,false,fresh).length,0);
    assert(render(1.12,false,fresh).length);
    assert.notDeepEqual(render(1.12,false,fresh),render(1.51,false,fresh));
    assert.deepEqual(render(4),render(4,false,fresh),'revisits should be fully open');
    assert.deepEqual(render(4,true),render(8,true));
    assert.notDeepEqual(render(4),render(4.15));
    arches.add(JSON.stringify(render(4)));
  }
  if(g.crest||g.riftForm){
    const render=(time:number,quiet=false)=>draw(c=>drawLiminalInterior(c,{...g,openedAt:0},look.radius,tint,time,quiet));
    assert(!render(0).length);
    assert(render(.89).length);
    assert.deepEqual(render(4,true),render(8,true));
  }
  const w={player:{},zone:{},time:7,realmGatesView:()=>[g]} as unknown as World;
  const ring={pos:{...pos},frac:.58,kind:'realm_gate:'+g.kind};
  const cue=new LiminalCrossing();
  const paint=()=>draw(c=>cue.paint(c,w,false));
  assert(!paint().length,'idle');
  assert(!cue.offer(w,{...ring,kind:'zone_exit'}));
  assert(!cue.offer(w,{...ring,pos:{...pos,x:41}}));
  assert(cue.offer(w,ring));
  const first=paint();
  assert(first.length);
  marks.add(JSON.stringify(first));
  w.time+=.09;
  const fading=paint();
  assert(fading.length);
  assert.notDeepEqual(fading,first);
  assert(cue.offer(w,{...ring,frac:0}));
  assert(!paint().length,'new attempt cannot inherit old progress');
  assert(cue.offer(w,ring));paint();
  w.time+=.4;
  assert(!paint().length);
  for(const change of [{player:{}},{zone:{}},{time:5},{realmGatesView:()=>[]}]){
    assert(cue.offer(w,ring));paint();
    const other=Object.assign({},w,change);
    assert(!draw(c=>cue.paint(c,other,false)).length,'stale crossing survived a swap');
  }
}
assert.equal(marks.size,entrances.length);
assert.equal(arches.size,courts.length+1+Object.keys(RIFT_MATERIALS).length);
const legacy={realmGatesView:()=>[{kind:'court',pos}]} as unknown as World;
assert(!new LiminalCrossing().offer(legacy,{kind:'realm_gate:court',pos,frac:.2}));
console.log('Checked',arches.size,'standing entrances and',marks.size,'crossings including the unassigned demonic scar.');
