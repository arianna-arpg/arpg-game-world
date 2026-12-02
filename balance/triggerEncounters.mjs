import { arena } from './skillVisualFixture';
import { SKILLS } from '../src/data/skills';
import { PASSIVE_NODES } from '../src/data/passives';
import { makeSkillInstance } from '../src/engine/skills';
import { bootFieldCurios, onCurioDoodadStruck } from '../src/engine/zoneActivitiesRuntime';
import { newOdyssey } from '../src/world/odyssey';
import { occurrenceIds, occurrenceOf } from '../src/engine/occurrences';
import { runAIActions } from '../src/engine/aiActions';
import { doodadRuleOf } from '../src/engine/levelgen';
import { castingCueOf } from '../src/engine/castingCues';
import { mod } from '../src/engine/stats';
import { applySnapshot, serializeSnapshot } from '../src/net/snapshot';
import { actorVisualExtent } from '../src/render/vis/actorBounds';

// Draw from the real generation table. Visiting another full rack/still after
// accepting the first coating/brew is what reveals its quiet refusal cue.
function curios(collect) {
  const {w,p}=arena(), host=w.zoneActivitiesHost(), base=w.zoneMap.crossroads;
  let nextSeed=4010;
  function deal(biome, accepts) {
    const zone={...base,biome};
    for(const end=nextSeed+20000;nextSeed<end;) {
      const seed=nextSeed++;
      w.currentZoneSeed=seed; w.doodads=[];
      bootFieldCurios(host,zone,[{x:880,y:690},{x:820,y:770},{x:840,y:610}]);
      const site=w.fieldCurios.find(accepts);
      if(site)return site;
    }
    throw Error('No eligible field curiosity in '+biome);
  }
  function dwell(site, seconds, label, finishEffect) {
    p.pos={...site.pos};p.tier=site.tier;
    for(let i=0;i<Math.ceil(seconds*12);i++){
      w.update(1/12);collect(w,label);
      if(finishEffect&&w.flashes.some(f=>f.fx===finishEffect))break;
    }
  }
  for(const biome of ['field','forest']){
    const first=deal(biome,s=>s.rack);
    dwell(first,4,first.rack.rackDef.name+' · coat the weapon');
    if(!p.buffs.has(first.rack.rackDef.buffId))throw Error('Coating was not granted');
    const another=deal(biome,s=>s.rack?.rackDef.id===first.rack.rackDef.id);
    dwell(another,.5,'Approach a stocked rack while its coating is already full');
  }
  const first=deal('field',s=>s.still);
  dwell(first,4,'Bottle the alchemist’s brew');
  if(!p.buffs.has(first.still.brewDef.buffId))throw Error('Brew was not granted');
  const another=deal('field',s=>s.still?.brewDef.id===first.still.brewDef.id);
  dwell(another,.5,'Approach a fresh still carrying its full brew');
  const cage=deal('field',s=>s.cage&&s.cage.outcome!=='ally');
  p.pos={...cage.pos};p.tier=cage.tier;
  for(let i=0;i<3;i++){w.time+=1;onCurioDoodadStruck(host,cage.doodad,p,'physical');}
  collect(w,'Break all three chains on an occupied iron cage');
  const fire=deal('field',s=>s.hearth?.visitorOutcome==='stalkers');
  dwell(fire,90,'Light the wayfarer hearth and wait for its stalkers','world:hearthAmbush');
}

function summons(collect) {
  const {w,p,ally,enemy}=arena();
  w.meta.allocated.add('shepherds_rites');w.recalcSeat(w.localSeat);
  ally.pos={...p.pos};ally.life=ally.maxLife()*.4;
  w.executeSkill(p,makeSkillInstance(SKILLS.summon_skeleton),p.pos);
  collect(w,'Shepherd’s Rites · a new skeleton mends an injured ally');
  const node=Object.values(PASSIVE_NODES).find(n=>n.mods?.some(m=>m.stat==='channelEffigyRate'&&m.value>=1));
  w.meta.allocated.add(node.id);w.recalcSeat(w.localSeat);
  const skill=Object.values(SKILLS).find(d=>d.castMode==='channel'&&(!d.channel?.maxHold||d.channel.maxHold>3));
  const channel=makeSkillInstance(skill);p.skills=[channel];p.life*=.7;
  w.useSkill(p,channel,enemy.pos,true);
  for(let i=0;i<100;i++){
    if(p.casting)p.casting.held=true;
    w.update(.05);collect(w,node.name+' · a channel-born effigy reaches the enemy');
  }
}

function bonewright(collect) {
  const {w,p}=arena();w.loadZone('crossroads');
  const field=w.sim.amalgamationField,view=w.devOverlayView();
  const home=Object.values(w.zoneMap).find(z=>field.devOpen(view,z.id));
  if(!home)throw Error('No eligible Bonewright site');
  w.loadZone(home.id);w.placeAmalgamation(w.zone);
  const count=field.peek().partsNeeded;
  for(let i=0;i<count;i++){
    w.acceptAmalgamHunt();
    const target=field.minibossTarget();if(!target)throw Error('Missing hunt target');
    w.loadZone(target);w.placeAmalgamMiniboss(w.zone);
    const quarry=w.actors.find(a=>a.tag==='amalgam_miniboss'&&!a.dead);
    collect(w,'Bonewright hunt · encounter the marked undead champion');
    w.kill(quarry,false,p);
    w.loadZone(home.id);w.placeAmalgamation(w.zone);w.graftAmalgamPart(field.peek().offered[0]);
  }
  const boss=w.actors.find(a=>a.tag==='amalgam_boss'&&!a.dead);
  w.kill(boss,false,p);collect(w,'Defeat the Amalgamation assembled from the recovered parts');
  if(field.peek())throw Error('Bonewright encounter stayed active');
}

function scriptedDeaths(collect) {
  const {w,p}=arena();w.loadZone('crossroads');
  const view=w.devOverlayView(),zones=Object.values(w.zoneMap);
  const dead=w.sim.deadwakeField,z=zones.find(z=>dead.devForceNecropolis(view,z.id));
  if(!z)throw Error('No eligible Deadwake ground');
  w.loadZone(z.id);w.updateNecropolis();collect(w,'Two Deadwakes fuse and the drifting gate comes into reach');
  for(const id of ['gilded_scuttler','tidebound_regent']){
    const victim=w.createMonster(id,5,'enemy');victim.pos={x:p.pos.x+50,y:p.pos.y};w.actors.push(victim);
    w.kill(victim,false,p);collect(w,'Defeat '+victim.name+' in a combat encounter');
  }
  const field=w.sim.conclaveField;
  for(let i=0;i<20;i++){
    const site=zones.find(a=>field.devOpenRitual(view,a.id));
    if(!site)break;
    w.loadZone(site.id);w.placeRitualSite(w.zone);
    for(const id of w.ritualSite.cultistIds){
      w.kill(w.actorById(id),false,p);collect(w,'Conclave rite · a slain cultist erupts into a blood demon');
    }
    w.updateRitualSite();
    if(w.flashes.some(f=>f.fx==='world:bloodConclave'))break;
  }
  w.loadZone('crossroads');
  w.sim.weather.fronts=[{kind:'starfall',pos:{...w.zone.map},vel:{x:0,y:0},radius:5000,intensity:1,age:500,life:1000}];
  for(let i=0;i<30;i++){
    w.materializedStarfall.delete(w.zone.id);w.materializeStarfall(w.zone);
    const heart=w.actors.find(a=>a.tag==='fallen_star'&&!a.dead);
    if(heart){w.kill(heart,false,p);collect(w,'Starfall · shatter the fallen crystal heart');break;}
  }
}

function skyAndCrypt(collect) {
  const {w,p}=arena();
  w.time=60;w.devMintTileset('aether_vesper',16,8,{seed:952869});
  for(const hour of [60,160,60]){
    w.time=hour;
    for(let i=0;i<80;i++){w.time+=.1;w.updateSpans(.1);collect(w,'Vesperlands · a sky-held bridge fades as the hour changes');}
  }
  w.devMintTileset('crypt',3,9,{seed:777001});
  const door=w.caveEntrances.find(e=>e.kind==='lone_crypt_door');
  if(door){p.pos={...door.pos};w.caveExitGrace=false;w.time+=4;w.update(.04);collect(w,'Approach the sealed crypt while its grave puzzle is unsolved');}
}

function scout(collect){
  const {w,p}=arena();w.loadZone('crossroads');
  let seed=1,s;
  do {s=newOdyssey(seed++,{});}while(!s.roster.includes('bandit'));
  s.defeated=s.roster.filter(f=>f!=='bandit').slice(0,1);
  const exit=w.exits.find(e=>e.to!=='?'&&w.zoneMap[e.to]?.objective.kind!=='safe'&&w.zoneMap[e.to]);
  if(!exit)throw Error('No connected field exit for the messenger');
  s.scout={id:'odyssey_messenger',zoneId:w.zone.id,phase:'flee',fleeAt:w.time,x:exit.pos.x,y:exit.pos.y,life:1,exitTo:exit.to,exitX:exit.pos.x,exitY:exit.pos.y,seenX:p.pos.x,seenY:p.pos.y};
  w.odyssey.restore(s);w.odyssey.updateScouts();const messenger=w.actors.find(a=>a.tag==='odyssey_scout');
  w.onFleeArrive(messenger);collect(w,'Restored fleeing bandit messenger reaches its chosen portal and reports the player',true);
  if(!w.odyssey.state.report)throw Error('Messenger did not report the sighting');
}

function extensionVoices({voices,witness,keep}) {
  const {w,enemy}=arena();
  for(const id of ['glint','blur','ward']){
    const row=voices.get(id);if(!row)continue;
    w.cry(enemy.pos,'','#bbdef2',13,id,enemy.radius+5);
    const f=w.flashes.at(-1);
    if(f?.fx!==id)throw Error('Missing extension cry '+id);
    f.life=f.maxLife*.70;
    const n=witness(w,f);if(n<8)throw Error('Invisible extension cry '+id);
    keep(row,n);
    row.state='Extension callback';
    row.detail='World.cry requested '+id+' in a fight. Shipped combat uses the dedicated defense cues.';
  }
  const fallback=voices.get('world:occurrenceOpens');
  if(fallback?.state==='Extension callback'){
    const flashes=occurrenceIds().map(occurrenceOf).filter(def=>def.spring?.flash);
    if(!flashes.length||flashes.some(def=>!def.spring.flash.fx))throw Error('Encounter an occurrence with a default opening cue');
    fallback.detail='Every registered occurrence with an opening flash specifies its own art ('+flashes.map(d=>d.id+' → '+d.spring.flash.fx).join(', ')+'). The no-override extension callback was rendered.';
  }
}

function checkTelegraphFloor() {
  const {w,p,enemy}=arena();
  enemy.tier=p.tier=0;
  const upper=w.createMonster('zombie',1,'player',p);
  upper.tier=1;upper.pos={...p.pos};w.actors.push(upper);
  const hp=p.life, upperHp=upper.life;
  runAIActions(w,enemy,[{do:'attackPattern',at:'target',skill:'fireball',
    pattern:{points:[{x:0,y:0}],radius:52,delay:.2}}],p);
  enemy.tier=1;w.updateZones(.21);
  const hit=w.flashes.find(f=>f.fx==='skillFieldImpact:fireball');
  if(hit?.recoveryCueTier!==0||p.life>=hp||upper.life!==upperHp)
    throw Error('Placed warning, impact and damage must stay on the original floor');
}

function checkContactHealing() {
  const {w,enemy}=arena();
  const root=w.createMonster('root_snarl',3,'enemy');
  root.pos={...enemy.pos};root.life*=.4;w.actors.push(root);
  const patch={kind:'thicket',pos:{...root.pos},radius:18,tier:root.tier};
  w.doodads.push(patch);w.markDoodadsChanged();
  const effect={...doodadRuleOf('thicket').effect,chance:1};
  w.effectThicketHeal(patch,effect);
  if(!w.flashes.some(f=>f.fx==='world:thicketBloom'))throw Error('Missing healing petals at contact');
  root.pos.x+=55;w.effectThicketHeal(patch,effect);
  if(!w.flashes.some(f=>f.fx==='world:thicketMend'&&f.radius===55))throw Error('Missing healing link to the recipient');
}

function checkSealRelease() {
  const {w,p}=arena();
  w.raiseArenaWards({count:[2,2]},{monsterId:'skeleton_warrior',faction:'undead',tag:'trial-warden'});
  const seals=[...w.arenaWard.seals];
  for(const [i,seal] of seals.entries()){
    p.pos={...seal.pos};w.breakArenaSeal(seal);
    const broken=w.flashes.findLast(f=>f.fx==='world:sealBroken');
    if(!broken||broken.pos.x!==seal.pos.x||broken.pos.y!==seal.pos.y)throw Error('Seal fragments missed the broken seal');
    const boss=w.actors.find(a=>a.tag==='trial-warden'),link=w.flashes.find(f=>f.fx==='world:wardFalls');
    if(i===0&&(boss||link))throw Error('Warden appeared before the final seal');
    if(i===1&&(!boss||!link||link.pos.x!==boss.pos.x||link.pos.y!==boss.pos.y||link.recoveryCueTier!==boss.tier))
      throw Error('Warden release missed the manifestation');
  }
}

function checkCoopGuard() {
  const {w,p,enemy}=arena(), skill=makeSkillInstance(SKILLS.shield_up);
  p.skills=[skill];w.devIgnoreSkillAttributes=true;
  p.sheet.setSource('guard-encounter',[mod('poise','flat',47)]);
  if(!w.useSkill(p,skill,enemy.pos,true)||!p.isGuarding())throw Error('Guard encounter failed to start');
  const client=arena().w, snap=JSON.parse(JSON.stringify(serializeSnapshot(w,1)));
  const playerIndex=snap.actors.findIndex(a=>a.id===p.id), wire=snap.actors[playerIndex];
  if(!(wire.cast.poiseCap>0)||wire.cast.poiseCap!==p.maxPoise())throw Error('Host omitted guard poise');
  for(const legacy of [false,true]){
    if(legacy){
      delete wire.cast.poiseCap;
      delete wire.cast.castingCue;
    }
    applySnapshot(client,snap);
    const peer=client.actors[playerIndex];
    const cap=peer.maxPoise();
    if(!peer.casting?.renderOnly||!Number.isFinite(cap)||(!legacy&&cap!==p.maxPoise())
      ||JSON.stringify(castingCueOf(peer))!==JSON.stringify(wire.cast.castingCue)
      ||!Number.isFinite(actorVisualExtent(peer,client)))throw Error('Invalid co-op guard pose');
    __game.renderer.render(client);
  }
}

export function triggerEncounters(context) {
  const {collect}=context;
  const errors=[];
  for(const encounter of [curios,summons,bonewright,scriptedDeaths,skyAndCrypt,scout,
    checkTelegraphFloor,checkContactHealing,checkSealRelease,checkCoopGuard]){
    try{encounter(collect);}catch(e){errors.push(encounter.name+' · '+e.message);}
  }
  extensionVoices(context);
  if(errors.length)throw Error(errors.join('\n'));
}
