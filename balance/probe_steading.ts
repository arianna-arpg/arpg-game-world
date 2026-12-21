import assert from 'node:assert/strict';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { generateLayout, type Doodad } from '../src/engine/levelgen';
import { Rng } from '../src/core/rng';
import { populateSteadings } from '../src/engine/steading';
import { houndReach } from '../src/data/steadingPlan';
import { movementTetherLimit, savedMovementTether, restoreMovementTether } from '../src/engine/movementTether';
import { bootSpringWells, updateSpringWells, type ZoneActivitiesHost } from '../src/engine/zoneActivitiesRuntime';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance, instanceChargeCost } from '../src/engine/skills';
import { seedGlobalRandom } from '../src/sim/rng';

bootSimEngine();
const reset = seedGlobalRandom(3644);
const w = makeSimWorld('warrior', 3644);
const size = { w: 1800, h: 1400 };
const zone = { ...w.zone, size, id: 'steading_test', layoutType: 'plains', exits: [], fixtures: [], layout: [], special: undefined };
function generate(seed: number, key: string) {
  const def = { ...zone, compositions: key === 'steading' ? [{ composition: 'beastwardens_steading', chance: 1 }] : [],
    layout: key === 'steading' ? [] : [{ kind: key === 'village_green' ? 'cluster' : 'formation', formation: key, cluster: key, count: [1, 1] as [number, number] }] };
  return generateLayout(def, size, new Rng(seed), { x: 120, y: 110 }, []).doodads;
}
function residents(doodads: Doodad[]) {
  const actors = [w.player];
  populateSteadings({
    actors, doodads, createMonster: w.createMonster.bind(w),
    nextSquadId: w.nextSquadId.bind(w), clampPos: w.clampPos.bind(w),
  }, 7);
  return actors.slice(1);
}

const counts: Record<string,number> = {};
let yardCount = 0, litterCount = 0;
for (const key of ['steading','wardens_kennels','whelping_hollow','village_green','iron_boundary','glowworm_court']) {
  counts[key] = 0;
  for (let i = 1; i <= 32; i++) {
    const ds = generate(i,key);
    assert.deepEqual(ds,generate(i,key));
    if (key === 'steading') counts[key] += Number(ds.some(d=>d.kind==='tether_post') && ds.some(d=>d.kind==='whelping_den'));
    if (key === 'steading') {
      // Run the generated fixtures through the actual population code too.
      const site = residents(ds);
      const dogs = site.filter(a => a.movementTether);
      if (dogs.length) yardCount++;
      if (site.some(a => a.defId === 'den_matron') && site.some(a => a.defId === 'den_whelp')) litterCount++;
      for (const dog of dogs) {
        const post = dog.movementTether!.point;
        assert(ds.some(d => d.kind === 'tether_post' && d.pos.x === post.x && d.pos.y === post.y));
        assert(site.some(a => a.defId === 'croft_warden' && a.squadId === dog.squadId && a.faction === dog.faction));
      }
    }
    if (key === 'village_green') counts[key] += Number(ds.some(d=>d.kind==='commons_well'));
    if (!['steading','village_green'].includes(key)) counts[key] += Number(ds.some(d=>d.kind===({iron_boundary:'iron_fence',whelping_hollow:'whelping_den',wardens_kennels:'kennel_hut',glowworm_court:'glowworm_veil'} as Record<string,string>)[key]));
    if (key === 'iron_boundary') assert(ds.filter(d=>d.kind==='iron_fence').every(d=>!d.rot));
    assert(ds.filter(d=>d.kind==='kennel_hut').length<=2);
    assert(ds.filter(d=>d.kind==='whelping_den').length<=3);
  }
}
console.log('32 seeds',counts,{yardCount,litterCount});
assert(yardCount >= 16 && litterCount >= 16);
assert(counts.steading>5 && counts.village_green>8);
const origin = { x: 480, y: 470 };
const d = (kind:string, x:number, y:number, yardOrigin=origin):Doodad => ({ kind, pos:{x,y}, yardOrigin, radius:12 });
const centre = { x: 790, y: 500 };
const posts=[d('tether_post',409,520),d('tether_post',530,523)];
const fixtures=[...posts,d('kennel_hut',440,420),d('whelping_den',720,460,centre),d('whelping_den',842,467,centre)];
const actors = residents(fixtures);
const dogs=actors.filter(a=>a.movementTether);
assert.equal(actors.length,6);assert.equal(dogs.length,2);
for (const [i,a] of dogs.entries()) {
  const t=a.movementTether!;
  assert.deepEqual(t.point,posts[i].pos);
  const far=movementTetherLimit(t,{x:t.point.x+300,y:t.point.y});
  assert(Math.abs(far.x-t.point.x-houndReach)<.01);
  assert.deepEqual(restoreMovementTether(savedMovementTether(a))?.point,t.point);
}
w.player.skills[0]=makeSkillInstance(SKILLS.life_flask,1);w.player.skills[1]=makeSkillInstance(SKILLS.mana_flask,1);
const hero=w.player;
const well = d('commons_well',hero.pos.x+32,hero.pos.y);
const host = {doodads:[well], time:1, springWells:[], flashes:[], currentZoneSeed:16, isSceneActive:()=>false,
  isVoidPlane:()=>false, interactSpot:()=>null, touchers:()=>[hero], dwellReachable:()=>true,markDoodadsChanged:()=>{} } as unknown as ZoneActivitiesHost;
const def={...zone,objective:{kind:'none' as const}};
bootSpringWells(host,def,[]);
assert.equal(host.springWells.length,1);
const banks=new Set<string>();
for(const s of hero.skills)if(s?.def.tags.includes('flask')){
  const c=instanceChargeCost(s);if(!c)continue;
  banks.add(c.charge);hero.charges.set(c.charge,hero.chargeCapFor(c.charge,s));
}
assert.equal(banks.size,2);
hero.life*=.5;
const life=hero.life;
updateSpringWells(host,1);assert.equal(host.springWells[0].charges,1);
for(const k of banks)hero.charges.set(k,0);
updateSpringWells(host,1);assert.equal(host.springWells[0].charges,0);
assert.equal(hero.life,life);assert.equal(well.kind,'commons_well_dry');
host.time=10;updateSpringWells(host,1);
assert.equal([...banks].reduce((n,k)=>n+(hero.charges.get(k)??0),0),1);
well.kind='commons_well';bootSpringWells(host,def,[ ],[0]);assert.equal(well.kind,'commons_well_dry');
reset();console.log('Steading population, tethers, charge and persistence passed');
