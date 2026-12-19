// node --import tsx balance/probe_holdSignals.ts
import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { applyZone, serializeZone, applySnapshot, serializeSnapshot } from '../src/net/snapshot';
import { collectAttention } from '../src/world/attention';
import { HOLD_BLEND, holdWeights, stampHoldSignal, type HoldPhase } from '../src/engine/holdSignal';
import { holdCount } from '../src/render/vis/holdSignal';

const undo=seedGlobalRandom(68412);
try{
  // A reversal during the first blend must start at the interpolated pose.
  let t=0,s=stampHoldSignal(undefined,'building',t);
  for(const p of ['contested','draining','contested','recouping','banked','idle'] as HoldPhase[]){
    t+=.044;
    const w=holdWeights(s,t);
    s=stampHoldSignal(s,p,t);
    assert.deepEqual(holdWeights(s,t),w);
    assert.equal(holdWeights(s,t+HOLD_BLEND+.01)[p],1);
    assert.equal(stampHoldSignal(s,p,t+.05),s);
  }
  const host=makeSimWorld('warrior',771003),peer=makeSimWorld('warrior',771003);
  const start=host.zone.id,id=host.devMintTileset('meadow',0,6,{seed:773311});
  assert(id);host.loadZone(start);
  host.zoneMap[id].objective={kind:'beacon',chargeSec:22,reinforce:false};
  host['zoneMemory'].delete(id);host.loadZone(id);
  peer.clientActionHook=()=>{};
  applyZone(peer,serializeZone(host));
  const echo=(n:number)=>JSON.parse(JSON.stringify(serializeSnapshot(host,n))) as ReturnType<typeof serializeSnapshot>;
  const a=echo(1);
  assert(a.hf?.[0]);
  const sample=a.hf[0];
  const row={...sample,f:.4447,st:2 as const,shift:s.change};
  const b={...a,hf:[row]};
  applySnapshot(peer,b);
  const live=peer.holdFocus()!;
  assert.equal(live.phase,'draining');assert.equal(holdCount(live),'Survey Spire · 44%');
  assert(collectAttention(peer).some(v=>v.hold?.phase==='draining'));
  applySnapshot(peer,b);
  assert.deepEqual(peer.holdSignals(),[live]);
  // Test an old host with only the original three state codes.
  for(const [st,phase] of [[1,'contested'],[2,'draining'],[3,'recouping'],[undefined,'banked']] as const){
    peer.applyNetHoldFixtures([{...sample,f:.42,st}]);
    assert.equal(peer.holdFocus()?.phase,phase);
  }
  peer.applyNetHoldFixtures([{...sample,f:0}]);assert.equal(peer.holdFocus()?.phase,'idle');
  peer.applyNetHoldFixtures([{...sample,f:.6,building:true}]);assert.equal(peer.holdFocus()?.phase,'building');
  peer.applyNetHoldFixtures([{x:sample.x,y:sample.y,k:'survey_spire_lit'}]);
  assert(peer.netHoldsComplete&&!peer.holdFocus());
  applyZone(peer,{...serializeZone(host),zoneId:'moved'});
  applySnapshot(peer,b);
  assert(!peer.holdFocus()&&!peer.netHoldsComplete);
  // A secondary site can drain while the nearer one advances.
  const far={...row,x:sample.x+220,y:sample.y,k:'night_pyre',tk:'pyre' as const};
  const at={...far,x:sample.x,st:undefined,building:true as const};
  peer.player.pos={x:at.x+14,y:at.y};
  peer.applyNetHoldFixtures([far,at]);
  assert.equal(peer.holdFocus()?.phase,'building');
  assert.equal(peer.holdSignals()[0].phase,'draining');
  peer.applyNetHoldFixtures(undefined);
  assert(!peer.holdFocus());
  console.log('Hold transitions, early reversal, old hosts, guest phases, room changes and independent sites passed');
}finally{undo();}
