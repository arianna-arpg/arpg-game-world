// Run with tsx balance/probe_place_surfaces.ts. Verify the finished grid,
// including any post-processing performed after the initial carve.
import assert from 'node:assert/strict';
import { bootSimEngine } from '../src/sim/arena';
import { Rng } from '../src/core/rng';
import { generateLayout } from '../src/engine/levelgen';
import { TILESETS } from '../src/data/tilesets';
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { WATER_LOOK, ordinaryWater } from '../src/data/waterSurface';
import { regionKind } from '../src/world/regions';
import type { ZoneDef } from '../src/data/zones';

bootSimEngine({validate:false});
for (const k of ['water','mirage_oasis','spring_pool','tide_pool','rimstone_pool','weep_spring','soul_water']) {
  const p = DOODAD_VISUALS[k].params!;
  for (const key of ['core','rim','sheen','waterMotion'] as const) assert.equal(p[key], WATER_LOOK[key], k);
}
for (const k of ['water','deep_water','locale_river','lake_shallows','lake_deep','mere_water','cistern_water']) {
  assert(ordinaryWater(k) && regionKind(k), k);
}
for (const k of ['locale_bridge','boardwalk','air_pocket','mere_bed','chasm','ground']) assert(!ordinaryWater(k), k);

const pairs = [['edifice','townhouse'],['dungeon','catacombs'],['districts','courtland']] as const;
for (const [layout,tileset] of pairs) {
  let count=0, failures=0;
  for (let n=0;n<100;n++) {
    const seed=n===0?1187:n*907, t=TILESETS[tileset];
    const size=layout==='districts'?{w:2400,h:2100}:{w:t.sizeW[0],h:t.sizeH[0]};
    const riverSides=[['w','e'],['n','s'],['w','n'],['s','e']][n%4];
    const def: ZoneDef = {id:'surface_test',name:layout,layoutType:layout,seed,size,level:5,theme:t.theme,tileset,
      layoutParams:layout==='districts'?{locale:'river_fortress',riverSides}:t.layoutParams,
      objective:{kind:'clear'}, layout:[...t.layout??[],...t.common??[]],exits:[],map:{x:0,y:0}};
    const result=generateLayout(def,size,new Rng(seed),{x:120,y:size.h/2},[{x:size.w-120,y:size.h/2}]);
    const grid=result.walk!;
    if(layout==='districts'){
      const spans=result.localeReport!.crossings;
      assert(spans.length>0,'no bridge at '+seed);
      for(const p of spans){
        const vertical=n%4!==1;
        const at=(v:number)=>grid.regionAt!(p.x+(vertical?0:v),p.y+(vertical?v:0));
        if(at(0)!=='locale_bridge')failures++;
        for(const s of [-1,1]){
          let v=s*30;
          while(at(v)==='locale_bridge')v+=s*30;
          if(at(v)!=='ground')failures++;
        }
        count++;
      }
      continue;
    }
    const doors=result.doodads.filter(o=>o.kind==='door' && o.door?.id.startsWith('interior#0/'));
    for (const d of doors) {
      const {x,y}=d.pos,a=d.dir!,u=Math.round(Math.cos(a)),v=Math.round(Math.sin(a));
      const span=d.radius;
      for(const sign of [-1,1]){
        const l=sign*(span+15),k=grid.regionAt!(x-v*l,y+u*l);
        if(!regionKind(k)?.blocks){if(failures<3)console.log(layout,seed,d.pos,k);failures++}
      }
      for(let b=15-span;b<span;b+=30)for(const f of [-30,0,30]){
        if(!grid.isWalkable(x+u*f-v*b,y+v*f+u*b))failures++;
      }
      assert.equal(d.hitbox?.kind,'rect');
      count++;
    }
  }
  console.log(layout, count, 'checked,',failures,'failures');
  assert(count>0 && failures===0);
}
