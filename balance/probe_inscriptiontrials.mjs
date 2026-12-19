// Conditions that should stay quiet are as important as the successful
// cases. Run in the simulation without any renderer or fabricated stamps.
import assert from 'node:assert/strict';
import { runTrial, trialList } from './inscriptionTrials.mjs';
import { reviewIds } from './inscriptionReview.mjs';
import { SKILLS } from '../src/data/skills';
import { INSCRIPTION_COMBAT_CUES } from '../src/data/inscriptionMotion';
import { SUPPORTS } from '../src/data/supports';
import { makeSkillGem } from '../src/engine/skills';
import { supportMarks } from '../src/engine/supportPresentation';
import { mod } from '../src/engine/stats';
import { prepareSkill } from './skillVisualFixture';

function scene(art, gem) {
  const {w,p,enemy,ally}=prepareSkill(SKILLS[art]);
  const inst=makeSkillGem(SKILLS[art],1,'legendary');
  inst.sockets[0]={def:SUPPORTS[gem],level:1};
  p.skills=[inst];
  w.meta.knownSkills.set(art,inst);
  const mark=()=>supportMarks(w,p,inst).find(m=>m.id===gem);
  const step=n=>{for(let i=0;i<n;i++)w.update(.05)};
  assert.ok(mark()?.serving);
  assert.ok(!mark().fired && mark().useAt===undefined);
  return {w,p,enemy,ally,inst,mark,step};
}

{
  const {w,p,enemy,inst,mark,step}=scene('earthquake','buried_charge');
  w.executeSkill(p,inst,enemy.pos);
  const z=w.zones.find(t=>t.inst===inst && t.pulse?.queue?.length);
  assert.ok(z);
  for(let i=0;i<60&&!z.pulse.appendedBeat;i++)step(1);
  assert.ok(z.pulse.appendedBeat);
  assert.ok(!mark().fired,'ordinary quake pulse stole the queued charge');
  for(let i=0;i<30&&!mark().fired;i++)step(1);
  assert.ok(mark().fired,'queued charge missed its own beat');
}
{
  const {w,p,enemy,inst,mark,step}=scene('shield_up','stoneblood_conduit');
  p.sheet.setSource('trial-poise',[mod('poise','flat',200)]);
  p.poise=p.maxPoise();
  assert.ok(w.useSkill(p,inst,enemy.pos));
  step(2);
  assert.ok(!mark().fired,'a full guard received a transfer cue');
  p.casting.shield*=.5;
  const before=p.casting.shield;
  step(1);
  assert.ok(p.casting.shield>before && mark().fired,'no cue for actual poise transfer');
}
{
  const {w,p,ally,inst,mark,step}=scene('war_cry','consecrated_echo');
  p.life=p.maxLife();ally.life=ally.maxLife();ally.pos={...p.pos};
  w.executeSkill(p,inst,p.pos);
  const field=w.zones.find(t=>t.inst===inst && t.healTick);
  assert.ok(field);
  assert.deepEqual(field.pos,p.pos);
  step(3);
  assert.ok(!mark().fired,'consecrated ground healed a full party');
  ally.life=1;
  for(let i=0;i<36&&!mark().fired;i++)step(1);
  assert.ok(ally.life>1 && mark().fired,'no heal at the self-cast field');
}
{
  const {w,p,enemy,inst,mark,step}=scene('cleave','time_fuse');
  w.executeSkill(p,inst,enemy.pos);
  assert.ok(w.pendingFuses.length>0);
  assert.ok(!mark().fired,'arming is not detonation');
  w.kill(enemy,false,p);
  step(48);
  assert.equal(inst.state?.supportFiredAt?.time_fuse,undefined,'vanished target still detonated');
}

// Keep the original index partition independent of the newer activation count.
for(const id of reviewIds)assert.ok(!INSCRIPTION_COMBAT_CUES.has(id),id+' escaped the socket');
assert.equal(INSCRIPTION_COMBAT_CUES.size,119);
const entries=trialList();
assert.deepEqual(entries.map(t=>t.id).sort(),[...reviewIds].sort());
let resolved=0;
for(const row of entries){
  const result=runTrial(row);
  assert.equal(result.fired,result.expected==='resolved',row.id);
  assert.ok(result.use||result.fired,row.id+' never resolved');
  if(result.fired)resolved++;
}
console.log('Passed four paired controls and',entries.length,'Inscription trials including',resolved,'independent effects');
