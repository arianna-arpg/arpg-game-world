// node --import tsx balance/probe_target_focus.ts
import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance } from '../src/engine/skills';
import { visitCastContacts } from '../src/render/vis/combatTargets';

// Launch real casts on fixed targets. Compare the forecast with direct
// hit attempts, before dodge, armour or damage distribution are rolled.
for(const id of ['cleave','showstopper','mocking_refrain','ironbell_step']){
  const w=makeSimWorld('warrior',2217),p=w.player;
  p.invulnerable=true;
  const art=makeSkillInstance(SKILLS[id]);
  const targets=[[46,0],[54,32],[-54,0],[106,-32],[154,0],[225,0]].map(([x,y])=>{
    const a=w.createMonster('skeleton_warrior',50,'enemy');
    a.pos={x:p.pos.x+x,y:p.pos.y+y};a.stationary=true;
    w.actors.push(a);
    return a;
  });
  const actual=new Set<number>(),expected=new Set<number>();
  const hit=w['resolveHit'].bind(w);
  w['resolveHit']=(...args)=>{
    const [caster,inst,target,,depth]=args;
    if(caster===p&&inst===art&&!depth)actual.add(targets.indexOf(target));
    return hit(...args);
  };
  const aim={x:p.pos.x+88,y:p.pos.y};
  assert(w.useSkill(p,art,aim),id+' did not start');
  assert(p.casting,id+' has no windup');
  visitCastContacts(w,p,a=>expected.add(targets.indexOf(a)));
  assert(expected.size>=2&&expected.size<targets.length,id+' should cover part of the group');
  for(let i=0;i<230;i++)w.update(1/60);
  assert.deepEqual(actual,expected,id+' preview disagrees with resolution');
  visitCastContacts(w,p,()=>assert.fail(id+' stale contact'));
  console.log('PASS',id,[...actual]);
}
