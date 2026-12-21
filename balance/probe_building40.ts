import assert from 'node:assert/strict';
import {bootSimEngine,makeSimWorld} from '../src/sim/arena';
import {seedGlobalRandom} from '../src/sim/rng';
import {STRUCTURES,legendCell} from '../src/data/structures';
import {generateLayout,structureMaxFootprint} from '../src/engine/levelgen';
import {settlementPlan,wallJoins} from '../src/engine/settlementPlan';
import {Rng} from '../src/core/rng';
bootSimEngine();
const reset=seedGlobalRandom(601),w=makeSimWorld('warrior',601);
const size={w:1800,h:1800};
for(const id of ['goblin_hut','sealed_grave','crusade_camp']){
  const def=STRUCTURES[id],kit=def.buildingKit!,original=def.plan!,limit=structureMaxFootprint(id)!;
  const shapes=new Set<string>(),plans=new Set<string>(),placements=new Set<string>();
  let preserved=0,angles=0;
  for(let seed=1;seed<=512;seed++){
    const a=settlementPlan(original,kit,seed);
    assert.deepEqual(a,settlementPlan(original,kit,seed));
    const key=a.join('\n');
    if(key===original.join('\n'))preserved++;
    plans.add(key);shapes.add(key.replace(/[^#XD \n]/g,'.'));
    assert(a.length*30<=limit.h&&a.every(row=>row.length*30<=limit.w));
    for(const c of key)if(c!==' '&&c!=='\n')assert(legendCell(c,def.legend),id+' '+c);
    for(const c of new Set(original.join('')))if(!' #_.'.includes(c))assert(key.split(c).length>=original.join('').split(c).length);
    const y=a.length-1,x=a[y].search(/[XD]/);
    assert(x>0&&a[y-1][x]!=='#');
    const seen=new Set<string>(),q=[[x,y]];
    while(q.length){
      const [x,y]=q.pop()!;
      if(!a[y]?.[x]||' #'.includes(a[y][x])||seen.has(x+','+y))continue;
      seen.add(x+','+y);q.push([x+1,y],[x-1,y],[x,y-1],[x,y+1]);
    }
    assert.equal(seen.size,key.replace(/[ #\n]/g,'').length);
    assert.equal(wallJoins(a).length,key.split('#').length-1);
    if(a.some(row=>row.includes(' ')))angles++;
    if(seed>64)continue;
    const zone={...w.zone,size,id:'plan_probe',layoutType:'plains',layout:[],exits:[],fixtures:[{structure:id,x:900,y:900}],special:undefined,compositions:[]};
    const roll=()=>generateLayout(zone,size,new Rng(seed),{x:110,y:110},[]);
    const res=roll(),s=res.structures?.find(t=>t.defId===id);
    assert(s&&s.wallTiles?.length,id+' '+seed);
    assert.equal(s.doors.length,1);
    assert.equal(s.wallFinish,kit.edge);
    assert.equal(res.doodads.find(d=>d.kind==='door')?.furnishing,kit.edge);
    assert.deepEqual(roll().structures,s?[s]:[]);
    if(id==='sealed_grave')assert.equal(res.doodads.filter(d=>d.kind==='lone_crypt_door').length,1);
    placements.add(JSON.stringify(s.wallTiles));
  }
  // Explicit fixtures bypass the placement RNG. Neighbours must not clone
  // a whole street simply because those cells were selected ahead of time.
  const fixtures=Array.from({length:9},(_,i)=>({structure:id,x:300+600*(i%3),y:300+600*Math.floor(i/3)}));
  const street={...w.zone,size,id:'street_probe',layoutType:'plains',layout:[],exits:[],fixtures,special:undefined,compositions:[]};
  const sites=generateLayout(street,size,new Rng(91),{x:30,y:30},[]).structures?.filter(s=>s.defId===id)??[];
  const adjacentShapes=new Set(sites.map(s=>JSON.stringify(s.wallTiles))).size;
  console.log(id,{sites:sites.length,adjacentShapes});
  assert.equal(sites.length,fixtures.length);
  assert(adjacentShapes>=3,'Fixed neighbours lack layout variety for '+id);
  console.log(id,{plans:plans.size,shapes:shapes.size,angles,preserved,placedShapes:placements.size});
  assert(placements.size>8&&shapes.size>12&&preserved>0&&angles>0);
}
reset();
