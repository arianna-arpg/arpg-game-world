import assert from 'node:assert/strict';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { generateLayout, doodadRuleOf } from '../src/engine/levelgen';
import { sweepDoodadMove } from '../src/engine/doodadMovement';
import { boundsOf } from '../src/world/shape';
import { Rng } from '../src/core/rng';
import { seedGlobalRandom } from '../src/sim/rng';
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';

bootSimEngine();
const reset=seedGlobalRandom(593);
const w=makeSimWorld('warrior',593);
const size={w:2100,h:1800};
const zone={...w.zone,size,id:'iron_test',layoutType:'plains',exits:[],fixtures:[],special:undefined,compositions:[]};
const tally={free:0,pairs:0,casts:0,screens:0};
for(const k of ['hell_chain','hell_chain_pin']){
  const rule=doodadRuleOf(k);
  assert(rule.blocksMove && rule.blocksShot && rule.overlap==='solid');
}
assert(DOODAD_VISUALS.hell_chain.canopy?.live);
for(const key of ['hellforge_works','impaler_ring','stake_line','molting_ground']) {
  for(let seed=1;seed<=32;seed++){
    const kind=key==='hellforge_works'?'cluster':key==='molting_ground'?'landmark':'formation';
    const def={...zone,layout:[{kind,cluster:key,formation:key,landmark:key,count:[1,1] as [number,number]}]};
    const roll=()=>generateLayout(def,size,new Rng(seed),{x:110,y:110},[]).doodads;
    const ds=roll();
    assert.deepEqual(ds,roll());
    for(const d of ds){
      if(d.kind==='hell_chain'){
        const end=d.chainEnd;
        if(!end){tally.free++;continue}
        const pin=ds.find(p=>p.kind==='hell_chain_pin' && p.pos.x===end.x && p.pos.y===end.y);
        assert(pin);
        // Between the bases there is no chain body in the collision set.
        assert(Math.hypot(end.x-d.pos.x,end.y-d.pos.y)>d.radius+pin.radius+24);
        // Use the same movement sweep as the world. Isolate this span from
        // unrelated obstacles and cross perpendicular to its bearing.
        const pair=[d,pin],host={arena:boundsOf(size),doodadsAt:()=>pair,doodadsNear:()=>pair};
        const dx=end.x-d.pos.x,dy=end.y-d.pos.y,len=Math.hypot(dx,dy);
        const u=dy*45/len,v=-dx*45/len;
        for(const t of [0,.5,1]){
          const x=d.pos.x+t*dx,y=d.pos.y+t*dy;
          const to={x:x+u,y:y+v};
          assert(sweepDoodadMove(host,[],{x:x-u,y:y-v},to,12,0));
          assert.equal(Math.hypot(x+u-to.x,y+v-to.y)<.01,t===.5);
        }
        tally.pairs++;
      } else if(d.kind==='hell_chain_pin')assert(ds.some(p=>p.chainEnd===d.pos));
      if(d.kind==='molt_husk' && d.moltWear)tally.casts++;
      if(d.kind==='impaler_stake'){
        const timber=ds.filter(p=>p.kind==='palisade_spikes');
        if(timber.length)tally.screens++;
        assert(timber.every(p=>Math.hypot(p.pos.x-d.pos.x,p.pos.y-d.pos.y)>24));
      }
    }
  }
}
console.log(tally);
assert(Object.values(tally).every(n=>n>0));
reset();
