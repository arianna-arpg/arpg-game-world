// Run with node --import tsx balance/probe_assaultStandard.ts
import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { assaultStandard, RELEASE_SECONDS } from '../src/engine/assaultStandard';
import { serializeSnapshot, applySnapshot, serializeZone, applyZone } from '../src/net/snapshot';
import { WAVE_CFG } from '../src/data/waves';
import { TILESETS } from '../src/data/tilesets';
import { MONSTERS } from '../src/data/monsters';
import { CRYPT_RESIDENTS } from '../src/data/lonecrypt';
import { QUESTS } from '../src/quests/defs';
import { ASSAULT_BY_TILESET } from '../src/data/assaultFinish';
import { fieldFinishSeconds } from '../src/data/fieldFinish';
import { BEACON_CFG } from '../src/data/beacons';

const undo=seedGlobalRandom(61439);
try {
  const host=makeSimWorld('warrior',7317),client=makeSimWorld('warrior',7317);
  const objectives=Object.values(QUESTS).filter(q=>q.zone?.objective?.kind==='waves');
  const forms=new Set<string>();
  host.zone={...host.zone,objective:{kind:'waves',waves:4}};
  assert.deepEqual(Object.keys(TILESETS).filter(k=>TILESETS[k].objectives?.some(o=>o.kind==='waves'&&o.weight>0)).sort(),
    Object.keys(ASSAULT_BY_TILESET).sort());
  for(const [key,art] of Object.entries(ASSAULT_BY_TILESET)){
    host.zone.tileset=key;
    const cue=assaultStandard(host)!;
    assert.equal(cue.art,art);assert.equal(cue.next,1);assert.equal(cue.total,4);
    assert.equal(cue.duration,WAVE_CFG.firstDelay);forms.add(cue.art);
  }
  for(const q of objectives){
    host.zone.tileset=q.zone!.tileset;
    const cue=assaultStandard(host)!;
    assert.notEqual(cue.art,'foldedStandard',q.id);
    forms.add(cue.art);
  }
  host.zone.tileset='constructor';
  assert.equal(assaultStandard(host)?.art,'foldedStandard');
  host.zone.objective={kind:'waves',waves:0,bossEveryWaves:5,bossId:'pit_lord',bossArrival:'pitLord'};
  host.wave=4;
  host.waveTimer=1.75;
  const read=()=>assaultStandard(host);
  assert.equal(read()?.art,'pitLantern');assert(read()?.boss);
  assert.equal(read()?.duration,WAVE_CFG.firstDelay,'returning to the Pit');
  host.zone.objective.assaultFinish='reedChoir';
  assert.equal(read()?.art,'reedChoir');
  const packet=(n:number)=>JSON.parse(JSON.stringify(serializeSnapshot(host,n))) as ReturnType<typeof serializeSnapshot>;
  const a=packet(1);
  host.time+=.05;host.waveTimer-=.05;
  const b=packet(2);
  client.clientActionHook=()=>{};
  applyZone(client,serializeZone(host));
  applySnapshot(client,b,a,.5);
  assert.deepEqual(assaultStandard(client),read());
  assert(Math.abs(assaultStandard(client)!.at-client.time-1.725)<1e-6);
  applySnapshot(client,{...b,assaultStandard:undefined});
  assert(!assaultStandard(client),'old host or cleared cue');
  applySnapshot(client,b);
  applyZone(client,{...serializeZone(host),zoneId:'different-room'});
  assert(!assaultStandard(client),'stale room');
  applySnapshot(client,b);
  assert(!assaultStandard(client),'late packet');
  host.waveActive=true;host.wave=5;
  assert(!read(),'restoring live attackers should not signal their arrival again');
  host.waveReleasedAt=host.time;
  assert.equal(read()?.next,5);assert(read()?.boss);
  host.time+=RELEASE_SECONDS+.01;assert(!read(),'fade should be over');
  host.waveActive=false;host.waveDuration=WAVE_CFG.intermission;
  assert(!read()?.boss);assert.equal(read()?.next,6);
  host.objectiveDone=true;assert(!read());host.objectiveDone=false;
  host.gameOver=true;assert(!read());host.gameOver=false;
  host.zone.objective={kind:'waves',waves:5};assert(!read(),'no phantom sixth wave');
  host.zone.objective={kind:'clear'};assert(!read());

  // These all reach the shared objective fallback. A missing finish here would
  // put the victory sentence back into combat even with the new HUD.
  for(const row of CRYPT_RESIDENTS)assert(fieldFinishSeconds(MONSTERS[row.id]?.bossFinish),row.id);
  const bosses=Object.values(QUESTS).filter(q=>q.zone?.objective?.kind==='boss');
  for(const q of bosses){
    const o=q.zone?.objective;
    if(o?.kind==='boss')assert(q.fieldCue?.kind==='deed'||fieldFinishSeconds(MONSTERS[o.id]?.bossFinish),q.id);
  }
  const spawners=new Set(Object.values(TILESETS).filter(t=>t.objectives?.some(o=>o.kind==='spawners'&&o.weight>0)).map(t=>t.spawnerId));
  for(const key of spawners)assert(fieldFinishSeconds(MONSTERS[key]?.spawnerFinish),key);
  assert(fieldFinishSeconds(BEACON_CFG.finishArt)&&fieldFinishSeconds(BEACON_CFG.circuitFinish));
  console.log(forms.size,'ground crests + Pit,',objectives.length,'wave quests,',bosses.length,'boss quests,',
    CRYPT_RESIDENTS.length,'crypt rows,',spawners.size,'spawners, surveys, overrides, replay, boss cadence and co-op passed');
} finally {undo();}
