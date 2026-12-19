// Run with node --import tsx balance/probe_mendwork.ts
import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { PROCS } from '../src/data/procs';
import { runAIActions } from '../src/engine/aiActions';
import { makeSkillInstance } from '../src/engine/skills';
import { noteMend, mendStyles, type MendCue } from '../src/engine/mendCue';
import { feedingCueState, tickRestoreGains } from '../src/engine/feedingCues';
import { mendMeter, mendVessel } from '../src/render/vis/mendArt';
import { floatKindOn } from '../src/world/bulletins';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { createRequire } from 'node:module';
import type { Actor } from '../src/engine/actor';

const { stage, arts, extras }=createRequire(import.meta.url)('./mend-stage.cjs') as {
  arts:string[]; extras:Record<string,string>;
  stage:(w:ReturnType<typeof makeSimWorld>, at:{x:number;y:number}, key:string, kit:object)=>{
    tracked:Actor[]; a:Actor; frame:(i:number)=>void; receipt:[string,string,number][];
  };
};

const definitions=Object.values(SKILLS).filter(s=>s.effects.some(e=>e.type==='heal') ||
  (s.delivery.type==='aura' && s.delivery.aura.pulse?.healAllies) ||
  ('healBurst' in s.delivery && s.delivery.healBurst)).map(s=>s.id).sort();
assert.deepEqual(definitions,[...arts].sort());
assert.equal(new Set(definitions.map(k=>JSON.stringify(mendStyles[k as keyof typeof mendStyles]))).size,definitions.length);
assert.ok(floatKindOn(undefined,'healing') && floatKindOn({dmg:false},'healing'));
assert.ok(!floatKindOn({healing:false},'healing') && floatKindOn({healing:false},'dmg'));

const restore=seedGlobalRandom(8024);
try {
  for(const key of [...arts,...Object.keys(extras)]){
    const w=makeSimWorld('warrior',2951);
    const s=stage(w,{x:820,y:740},key,{SKILLS,SUPPORTS,PROCS,makeSkillInstance,runAIActions});
    const paid=new Set(),seen=new Set();
    for(let i=0;i<48;i++){
      const prior=s.tracked.map((a:typeof w.player)=>a.life);
      s.frame(i);
      for(const [j,a] of s.tracked.entries()){
        if(a.life>prior[j]+.001)paid.add(j);
        const cue=feedingCueState(a).mend;
        if(!cue)continue;
        assert.ok(cue.from>=0 && cue.to<=1 && cue.from<cue.to && cue.left>0,key);
        if(key==='crossover' && j===1)assert.equal(cue.shape,'link');
        if(key==='hurt' && i>=14 && j===1)assert.fail('eroded receipt persisted');
        seen.add(j);
      }
    }
    assert.deepEqual(seen,paid,key);
    if(key==='sanctus_sentinel_host')assert.deepEqual([...paid],[0],key);
    assert.ok(paid.size,key);
    assert.ok(s.receipt.every(r=>r[1]==='healing'),key);
    if(key==='returned')assert.equal(s.a.mendCue,undefined);
  }
}finally{restore()}
console.log('PASS Art registry, recipient selection, amounts, silence and follow-up hits');

const w=makeSimWorld('warrior',422),p=w.player;
const guest=w.addSeat('mend-guest',w.localSeat.meta.classDef,w.localSeat.input);
guest.couch={pad:1,side:'right'};
const other=guest.actor;
w.actors=[p,other];
for(const a of w.actors){a.fillResources();noteMend(a,a.healBy(10),'arrival');assert.equal(a.mendCue,undefined)}
noteMend(p,20,{...SKILLS.mend,mendArt:false});assert.equal(p.mendCue,undefined);
noteMend(p,20,{...SKILLS.mend,mendArt:{shape:'phial'}});
noteMend(other,7,SKILLS.greater_mending);
const snap=serializeSnapshot(w,1);
tickRestoreGains(p,.2);tickRestoreGains(other,.2);
const next=serializeSnapshot(w,2),client=makeSimWorld('warrior',423);
applySnapshot(client,next,snap,.5);
const from=(id:number)=>feedingCueState(client.actors[next.actors.findIndex(a=>a.id===id)]).mend;
assert.equal(from(p.id)?.shape,'phial');
assert.equal(from(other.id)?.trim,'plume');
assert.ok(Math.abs(from(other.id)!.left-(from(other.id)!.duration-.1))<.0001);
other.downed=true;tickRestoreGains(other,.01);tickRestoreGains(p,1);
applySnapshot(client,serializeSnapshot(w,3),next,.5);
assert.ok(!from(p.id)&&!from(other.id));
console.log('PASS clipping, overrides, couch ownership, co-op interpolation and retirement');

function trace(row:MendCue,reduced:boolean,t:number,frac=1){
  let stack=0;
  const path:unknown[]=[];
  const c=new Proxy({globalAlpha:1} as Record<string,unknown>,{
    get:(o,k)=>k in o?o[String(k)]:(...args:unknown[])=>{
      assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)));
      assert.notEqual(k,'fillText');assert.notEqual(k,'strokeText');
      if(k==='save')stack++;
      if(k==='restore')stack--;
      path.push([k,...args]);
    }
  }) as unknown as CanvasRenderingContext2D;
  const m={...row,left:1-t};
  mendMeter(c,m,10,5,30,frac,25,-7,reduced);
  mendVessel(c,m,60,80,32,frac,reduced);
  assert.equal(stack,0);return path;
}
for(const style of Object.values(mendStyles)){
  const row={...style,from:.3,to:.9,left:1,duration:1,quiet:false};
  assert.deepEqual(trace(row,true,.2),trace(row,true,.5));
  assert.notDeepEqual(trace(row,false,.12),trace(row,false,.5));
  assert.deepEqual(trace(row,false,.3,.25),[]);
}
console.log('PASS finite geometry, balanced save/restore, motion and reduced motion for each design');
