// A seal's center can snap to a walkable cell inside a chasm lip. This seed
// reproduced a soft lock in the Rose Furnace. Check actual dwell reach and
// the fittings guests see at each transition through the final break.
import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { allEncounterSpecs } from '../src/packages/registry';
import { transitRadius, transitReach } from '../src/data/transit';
import { applySnapshot, applyZone, serializeSnapshot, serializeZone } from '../src/net/snapshot';
import type { Doodad } from '../src/engine/levelgen';
import type { EncounterDef } from '../src/packages/encounters';
import type { Vec2 } from '../src/core/math';

interface Ritual {
  arenaWard: { seals: Doodad[]; total: number };
  enterCourtDomain(e: { def: EncounterDef; lordId: string; phase: 'door'; doorAt: Vec2 }): void;
}
for (const [index,lordId] of ['ashkarra','nulgrave'].entries()) {
  const seed=10893+index, restore=seedGlobalRandom(seed);
  try {
    const world=makeSimWorld('warrior',seed);
    world.loadZone('crossroads');world.player.invulnerable=true;
    const ritual=world as unknown as Ritual, def=allEncounterSpecs().find(e=>e.id==='breach')!;
    ritual.enterCourtDomain({def,lordId,phase:'door',doorAt:{...world.player.pos}});
    const ward=ritual.arenaWard, hero=world.player;
    const remote=makeSimWorld('magician',seed+1);
    applyZone(remote,JSON.parse(JSON.stringify(serializeZone(world))));
    let tick=0;
    function sync(held:number):void {
      const snapshot=JSON.parse(JSON.stringify(serializeSnapshot(world,++tick)));
      applySnapshot(remote,snapshot);
      const seats=remote.doodads.filter(d=>d.curioNetId?.startsWith('arena_ward_'));
      assert.equal(seats.length,ward.total+1,'one entrance tally and exactly one display per seal');
      assert.equal(seats.filter(d=>d.kind.endsWith('_broken')).length,ward.total-held);
      assert(seats.every(d=>d.wardCount?.held===held&&d.wardCount?.total===ward.total));
    }
    sync(ward.total);
    world.actors=[hero];
    for(const seal of [...ward.seals]){
      const kind='ward_seal:'+seal.kind,reach=transitRadius(kind,30)+hero.radius-1;
      let spot:Vec2|undefined;
      for(let ring=0;ring<=6&&!spot;ring++)for(let i=0;i<36&&!spot;i++){
        const a=i*Math.PI/18, r=reach*ring/6;
        const p={x:seal.pos.x+Math.cos(a)*r,y:seal.pos.y+Math.sin(a)*r};
        if ((!world.walk || world.walk.isWalkable(p.x,p.y)) && !world.pointInSolid(p.x,p.y,hero.radius,0)
          && world.dwellReachable(p,seal.pos,transitReach(kind),{from:0,to:0})) spot=p;
      }
      assert(spot,lordId+' has an unreachable seal at '+JSON.stringify(seal.pos)+' (center solid '+world.pointInSolid(seal.pos.x,seal.pos.y,hero.radius,0)?.kind+')');
      hero.pos=spot;hero.tier=0;
      const count=ward.seals.length;
      let sawDwell=false;
      for(let f=0;f<95&&ward.seals.length===count;f++){
        world.update(1/60);
        const active=world.wardDwellView();
        if(!sawDwell && active && active.frac>.1){
          sync(count);
          assert(remote.doodads.some(d=>d.curioNetId===seal.curioNetId && d.curioNetDwell?.kind===kind && Math.abs(d.curioNetDwell.frac-active.frac)<.002));
          sawDwell=true;
        }
      }
      assert(sawDwell && ward.seals.length===count-1,'the native dwell must release one seal');
      sync(count-1);
      assert.equal(world.actors.filter(a=>a.tag==='court_vessel').length,count===1?1:0);
      if(count>1)world.actors=[hero]; // the next approach tests clearance, independent of guards
    }
    console.log(lordId+' · '+ward.total+' native dwells, seal faces, counters and guest transitions verified');
  } finally {restore();}
}
