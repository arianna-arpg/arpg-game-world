// Run with node --require tsx/cjs balance/probe-monster-entrances.cjs
const assert=require('node:assert/strict');
const {makeSimWorld}=require('../src/sim/arena');
const {serializeSnapshot,applySnapshot}=require('../src/net/snapshot');
const {runAIActions}=require('../src/engine/aiActions');
const {MONSTERS}=require('../src/data/monsters');
const {TILESETS}=require('../src/data/tilesets');
const {ENTRY_SECONDS,resolveEntrance,burrowSurface}=require('../src/data/monsterEntrances');
const {cases}=require('./undertow-review.cjs');
const w=makeSimWorld('warrior',9137), guest=makeSimWorld('warrior',9137);
const forms=new Set(), pending=new Set(cases.map(c=>c.id));
let explicit=0,burrows=0,swarm=0,vents=0,historical=0;
function inspect(node,unit,seen){
  if(!node||typeof node!=='object'||seen.has(node))return;
  seen.add(node);
  if(node.announce||node.do==='announce'){
    assert(['summon','burrow'].includes(node.do),'Trace the announcement on '+unit);
    historical++;
  }
  if(node.do==='summon'&&!node.inheritSummon) {
    if(node.fx)explicit++;
    else {
      const form=resolveEntrance(node.monster,node.entryArt);
      assert(form&&ENTRY_SECONDS[form]>0,unit+' generic arrival '+node.monster);
      forms.add(form);
      const shot=cases.find(c=>c.unit===unit&&c.child===node.monster&&c.form===form);
      assert(shot&&pending.delete(shot.id),unit+' needs a comparison for '+form);
    }
  }
  if(node.do==='burrow'){
    burrows++;
    for(const ground of node.kinds)for(const dodge of [false,true]){
      const shot=cases.find(c=>c.unit===unit&&c.ground===ground&&c.dodge===dodge);
      assert(shot&&pending.delete(shot.id)&&shot.form===burrowSurface(ground),unit+' '+ground);
    }
  }
  for(const child of Object.values(node))inspect(child,unit,seen);
}
for(const [unit,m] of Object.entries(MONSTERS))inspect(m.brain,unit,new WeakSet());
assert.deepEqual([...pending],[],'retired or unverified cases');
for(const [key,tile] of Object.entries(TILESETS)){
  for(const row of tile.theme?.lite?.swarms??[]){
    assert(!row.announce,key+' has a swarm caption');
    if(row.seat==='vents')vents++;
    else {assert(row.appearance,key+' missing swarm art');swarm++;}
  }
}
console.log({summonForms:forms.size,explicit,burrows,historical,swarm,vents,cases:cases.length});

w.loadZone('crossroads');guest.loadZone('crossroads');
const p=w.player;p.invulnerable=true;
const a=w.createMonster('sand_wyrm',5,'enemy');
a.pos={x:600,y:540};a.tier=p.tier;p.pos={x:705,y:540};w.actors=[p,a];
const act=a.brain.rules[0].actions[0];
w.doodads=w.doodads.filter(d=>!act.kinds.includes(d.kind));
w.startBurrow(a,act,p);
assert(!a.burrow,'no dive off substrate');
w.doodads.push({pos:{...a.pos},kind:'sand',radius:42},{pos:{...p.pos},kind:'mud',radius:42});
w.startBurrow(a,act,p);
assert.equal(a.burrow.start,'dune');assert.equal(a.burrow.end,'mire');
const warn=world=>world.flashes.filter(f=>f.fx==='world:under_mire_rise');
for(let i=0;i<130&&!warn(w).length;i++)w.update(1/60);
assert.equal(warn(w).length,1);
const active=warn(w)[0];
assert.equal(active.radius,act.emergeRadius);
for(let i=0;i<8;i++){
  const previous=active.life;w.update(1/60);
  assert.equal(warn(w)[0],active);assert(active.life<previous&&active.life===a.burrow.t);
}
const snap=serializeSnapshot(w,10);
applySnapshot(guest,snap);
// Client bodies have local IDs. The snapshot index preserves correspondence.
const peer=guest.actors[snap.actors.findIndex(m=>m.id===a.id)];
assert.equal(peer.burrow.phase,'emerge');
assert.notEqual(peer.burrow.to,a.burrow.to);
assert.equal(warn(guest).length,1);
assert.equal(warn(guest)[0].radius,active.radius);
w.kill(a,true);w.update(1/60);
assert.equal(warn(w).length,0,'dead burrower still shows a danger area');
applySnapshot(guest,serializeSnapshot(w,11));
assert.equal(warn(guest).length,0,'stale guest warning');
const caster=w.createMonster('spider_nest',5,'enemy');w.actors.push(caster);
runAIActions(w,caster,[{do:'summon',monster:'spiderling',fx:'world:gorerHoof',fxDuration:.62}],p);
assert.equal(w.flashes.at(-1).fx,'world:gorerHoof');
assert.equal(w.flashes.at(-1).maxLife,.62);
assert.equal(resolveEntrance('unregistered'),undefined);
console.log('PASS authored coverage, mixed surfaces, cancellation, snapshot and action priority');
