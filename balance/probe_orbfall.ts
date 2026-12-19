// Real pickup rules, accounting, co-op, presentation and reduced motion.
import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { mod } from '../src/engine/stats';
import { makeSkillInstance } from '../src/engine/skills';
import { SKILLS } from '../src/data/skills';
import { ORB_POUR, feedingCueState, noteOrbPour, tickRestoreGains, type OrbPour } from '../src/engine/feedingCues';
import { applySnapshot, serializeSnapshot } from '../src/net/snapshot';
import { drawOrbPour, drawOrbKindling, drawOrbSlot } from '../src/render/vis/orbfall';
import { guardLayout } from '../src/render/vis/vitalHud';

const w=makeSimWorld('warrior',3372),p=w.player;
const guest=w.addSeat('orb-guest',w.localSeat.meta.classDef,w.localSeat.input);
guest.couch={pad:1,side:'right'};
const other=guest.actor;
w.actors=[p,other];w.orbs=[];p.pos={x:400,y:420};other.pos={x:650,y:420};
for(const a of w.actors){
  a.sheet.setSource('orb-test',[mod('mana','override',130),mod('life','override',200),mod('energyShield','override',100),
    mod('healTaken','override',1),mod('wardGain','override',1)]);
  a.fillResources();a.skills.fill(null);a.charges.clear();a.gainEvents.length=0;
}
const scoop=(kind:string,amount=36,a=p)=>{
  w.shedOrb(kind,a.pos,{amount,tier:a.tier,clamp:false});
  (w as unknown as {updateOrbs(dt:number):void}).updateOrbs(1/60);
  assert.equal(w.orbs.length,0);
};
const gains=()=>w.texts.filter(t=>t.kind==='gains').map(t=>t.text);
const rows=(a=p)=>feedingCueState(a).pours??[];
p.life-=3;
p.skills[0]=makeSkillInstance(SKILLS.life_flask);
p.skills[1]=makeSkillInstance(SKILLS.mana_flask);
scoop('life');
assert.deepEqual(gains(),['+3 life']);
assert.deepEqual(rows().map(r=>r.target),['life','flask_life']);
assert.equal(p.gainEvents.filter(e=>e.kind==='orb').length,1);
assert.equal(p.gainEvents.find(e=>e.kind==='orb')?.n,36);
tickRestoreGains(p,1);
scoop('life');
assert.deepEqual(gains(),['+3 life']);
assert.deepEqual(rows().map(r=>r.target),['flask_life']);
scoop('life');assert.equal(rows().length,1);
tickRestoreGains(p,1);scoop('life');
assert.equal(rows().length,0);
p.sheet.setSource('conversion',[mod('overhealToWard','override',.5)]);
p.life-=10;scoop('life');assert.equal(p.ward,13);
assert.deepEqual(rows().map(r=>r.target),['life','ward']);
assert.equal(gains().at(-1),'+10 life');
assert.equal(rows(other).length,0);
other.mana-=16;scoop('mana',40,other);
assert.deepEqual(rows(other).map(r=>r.target),['mana']);
assert.equal(gains().at(-1),'+16 mana');
assert.ok(!rows().some(r=>r.target==='mana'));
console.log('PASS measured gains, caps, Ward, charge taps and couch ownership');

const snap=serializeSnapshot(w,1);
tickRestoreGains(p,.2);tickRestoreGains(other,.2);
const next=serializeSnapshot(w,2),client=makeSimWorld('warrior',3373);
applySnapshot(client,next,snap,.5);
// Client actors have local ids. The decoder preserves the wire's roster order.
const from=(id:number)=>feedingCueState(client.actors[next.actors.findIndex(a=>a.id===id)]).pours??[];
assert.deepEqual(from(p.id).map(r=>r.target),['life','ward']);
assert.deepEqual(from(other.id).map(r=>r.target),['mana']);
assert.ok(Math.abs(from(other.id)[0].left-(ORB_POUR.duration-.1))<.0001);
tickRestoreGains(p,1);tickRestoreGains(other,1);
applySnapshot(client,serializeSnapshot(w,3),next,.5);
assert.equal(from(p.id).length+from(other.id).length,0);
console.log('PASS snapshot interpolation, identity and expiry');

p.skills[2]=makeSkillInstance(SKILLS.cindershell);
p.skills[3]=makeSkillInstance(SKILLS.requiem);
p.cooldowns.set('cindershell',5);p.cooldowns.set('requiem',.6);
p.charges.set('wakeflame',5);
scoop('wakeflame',0);
assert.equal(p.cooldowns.get('cindershell'),4);
assert.ok(!p.cooldowns.has('requiem'));
assert.deepEqual(rows().map(r=>[r.target,r.ready]),[['cindershell',false],['requiem',true]]);
for(let i=0;i<40;i++)noteOrbPour(p,'life','gauge','probe-'+i,1);
assert.equal(rows().length,ORB_POUR.rows);
p.downed=true;tickRestoreGains(p,.01);assert.equal(rows().length,0);
console.log('PASS charge cap, partial and complete cooldowns, burst limit and downed cleanup');

function trace(lane:OrbPour['lane'],target:string,quiet:boolean,t:number,ready=false){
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
  const row={lane,target,source:'life',strength:1,left:(1-t)*ORB_POUR.duration,ready};
  if(lane==='pool')drawOrbPour(c,row,40,40,36,guardLayout({es:.3,poise:.6,absorb:.5,insight:.4,endurance:.2}),quiet);
  else if(target==='wakeflame')drawOrbKindling(c,row,0,0,26,quiet);
  else drawOrbSlot(c,row,0,0,36,quiet,!ready);
  assert.equal(stack,0);assert.ok(path.length>3);
  return JSON.stringify(path);
}
const kinds:[OrbPour['lane'],string,boolean?][]=[['pool','life'],['pool','mana'],['pool','es'],['pool','ward'],
  ['charge','wakeflame'],['charge','flask_life'],['clock','cindershell'],['clock','requiem',true]];
const marks=new Set<string>();
for(const [lane,id,ready] of kinds){
  const render=(quiet:boolean,t:number)=>trace(lane,id,quiet,t,ready);
  assert.notEqual(render(false,.2),render(false,.45));
  assert.equal(render(true,.2),render(true,.45));
  marks.add(render(false,.4));
}
assert.equal(marks.size,kinds.length);
console.log('PASS distinct paths in one source colour, animated and reduced motion, no captions or leaked transforms');
