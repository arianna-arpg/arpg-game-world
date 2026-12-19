// Native campaign objectives, sight/escape checks and siege clocks. The camera and seed are shared by both builds.
const batch=require('./combat-popup-batch.cjs'),shared=require('./saga-review.cjs');
const fs=require('node:fs'),path=require('node:path');
exports.buildPlugins=shared.buildPlugins;
exports.entry=shared.entry+`
import {newOdyssey} from './world/odyssey';
import {ODYSSEY_CFG,odysseyQuestId} from './data/odyssey';
import {START_ZONE} from './data/zones';
import {QUESTS} from './quests/defs';
import {serializeSnapshot as campaignPacket} from './net/snapshot';
window.odysseyCourse={newOdyssey,ODYSSEY_CFG,odysseyQuestId,QUESTS,START_ZONE,campaignPacket};`;
const cases=[
 ["spotted","spotted","The messenger sees you","A messenger raises the dispatch tube. A line of wax burns toward its seal during the interception window.","A Bandit messenger spotted",254],
 ["second-seat","spotted","The messenger sees your companion","The scout prepares the dispatch on seeing the second player, with the tube pointed toward the chosen exit.","A Bandit messenger spotted",254],
 ["intercept","intercept","Intercepted before flight","The wax seal shears and an undelivered sheet unfurls at the fallen scout.","Messenger intercepted",194],
 ["in-flight","intercept","Intercepted on the run","The seal breaks along the escape route. No hunt is dispatched.","Messenger intercepted",194],
 ["escaped","escaped","The dispatch gets through","A sealed roll shoots across the exit and trails two loose binding ribbons.","The messenger escaped",284],
 ["hunt","hunt","The reported-zone hunt is broken","A sprung snare unwinds and its severed cord falls slack.","The reported-zone hunt is broken",263],
 ["march","march","Goblins march on Lastlight","A small town watch bell rocks in its yoke; two blows announce the march.","Goblins march on Lastlight",298],
 ["assault","assault","The attack reaches Lastlight","An iron-shod ram drives into the barred town gate.","Lastlight is under attack",304],
 ["raided","raided","The town stores are taken","A storage chest shuts and a red iron clasp locks its lid.","Goblins raided Lastlight",308],
 ["secure","secure","Lastlight holds","The clasp falls open and the store chest reveals its provisions.","Lastlight is secure",316],
 ["retaken","secure","The raided stores are recovered","Breaking the last raiders releases the clasp and restores trade.","Lastlight is secure",316],
 ["wave-1","wave","Lastlight siege · wave 1 of 4","A goblin standard unfurls at the arriving troop. Its braid records the current wave.","Defend Lastlight",322,1],
 ["wave-2","wave","Lastlight siege · wave 2 of 4","A goblin standard unfurls at the arriving troop. Its braid records the current wave.","Defend Lastlight",322,2],
 ["wave-3","wave","Lastlight siege · wave 3 of 4","From town centre, a three-stitch standard points toward the approaching third wave.","Defend Lastlight",322,3],
 ["wave-4","wave","Lastlight siege · wave 4 of 4","A goblin standard unfurls at the arriving troop. Its braid records the current wave.","Defend Lastlight",322,4],
 ["prepared-wave","wave","One wave after burning the stores","A single pennon opens on the siege standard for the reduced one-wave attack.","Defend Lastlight",322,1],
 ["operation-goblin","stores","Burn the siege stores","Fire catches the lashings on a stack of siege bolts and its timbers settle.","preparations complete",138,"goblin"],
 ["operation-bandit","ledger","Seize the dispatch ledger","The open ledger folds shut and its brass buckle catches.","preparations complete",138,"bandit"],
 ["operation-undead","crypt","Silence the mustering crypt","The light recedes between the slats as the stone crypt door sinks into its sill.","preparations complete",138,"undead"],
 ["operation-beastkin","convoy","Break the tribute convoy","A loaded wheel sheds its axle pin and drops its bound tribute.","preparations complete",138,"beastkin"],
 ["operation-demon","furnace","Quench the offering furnace","The last coals darken behind the grate and a plume of steam lifts.","preparations complete",138,"demon"],
 ["operation-carven","tithe","Break the root tithe","A bound root parts under tension; the cut ends curl away from the split.","preparations complete",138,"carven"],
 ["operation-chitin","brood","Destroy the brood provisions","A faceted amber store splits and its honey drains from the emptied cells.","preparations complete",138,"chitin"],
 ["operation-gnoll","feast","Scatter the war feast","The roasting spit tilts off its fork and the bones tumble from it.","preparations complete",138,"gnoll"]
].map(([key,beat,name,note,match,line,variant])=>({id:'odyssey-'+key,key,beat,name,note,match,line,variant}));
function encounter({id,key,beat,name,note,match,line,variant,before,reference}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,arenaStage,originalCaption}=window.pairedCombat;
 const {newOdyssey,ODYSSEY_CFG:C,odysseyQuestId,QUESTS,START_ZONE,campaignPacket}=window.odysseyCourse;
 const check=(value,msg)=>{if(!value)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels],undo=seedGlobalRandom(61247);
 try{
  const w=makeSimWorld('warrior',61247),p=w.player,o=w.odyssey;
  p.level=26;p.invulnerable=true;w.meta.xpNeeded=1e8;
  const op=key.startsWith('operation-'),road=['spotted','intercept','escaped','hunt'].includes(beat);
  const town=beat==='wave'||beat==='secure';
  if(op||town)w.loadZone(START_ZONE);
  else check(w.devMintTileset('meadow',0,15,{seed:51227}),'no field');
  const s=o.state=newOdyssey(61247,{});
  s.roster=[...new Set([...(op?[variant]:[]),'goblin','bandit','undead','chitin'])].slice(0,4);
  s.initialized=true;s.leads=[...s.roster];s.defeated=op?[]:road?['chitin','undead']:key==='prepared-wave'?['undead']:['bandit','undead','chitin'];s.nextScoutAt=s.nextSiegeAt=1000000;
  const simOnly=()=>{};w.clientActionHook=simOnly;
  let at,scout,exit,target=p,lastHunter,quest,stagedEnemies;
  const campaignTick=()=>{w.clientActionHook=undefined;try{o.update();}finally{w.clientActionHook=simOnly;}};
  if(op){
   quest=odysseyQuestId(variant,'operation');w.enrollOdysseyQuest(QUESTS[quest],false);w.loadZone('quest_'+quest);
   stagedEnemies=w.actors.filter(a=>a.team==='enemy'&&!a.dead&&!a.invulnerable);check(stagedEnemies.length,'empty quest');
  }else if(road){
   at=arenaStage(w);p.pos={x:at.x+24,y:at.y+14};
   exit={pos:{x:at.x+112,y:at.y-15},to:'crossroads',radius:24,label:'Road out',defIndex:0};
   check(w.zoneMap.crossroads,'no connected destination');w.exits=[exit];
   if(key==='second-seat'){target=w.addSeat('p1',w.localSeat.meta.classDef,w.localSeat.input).actor;target.pos={...p.pos};p.untargetable=true;p.pos={x:at.x-125,y:at.y+55};}
   s.scout={id:'odyssey_messenger',zoneId:w.zone.id,x:at.x-28,y:at.y+2,life:1,phase:'watch'};
   p.untargetable=true;target.untargetable=true;campaignTick();
   scout=w.actors.find(a=>a.tag==='odyssey_scout'&&!a.dead);check(scout&&s.scout.phase==='watch','no watching scout');
   scout.pos={x:at.x-25,y:at.y};
   if(beat!=='spotted'){
    target.untargetable=false;scout.facing=Math.atan2(target.pos.y-scout.pos.y,target.pos.x-scout.pos.x);campaignTick();
    check(s.scout.phase==='spotted','setup did not spot player');
    if(key!=='intercept'){s.scout.fleeAt=w.time;campaignTick();check(s.scout.phase==='flee','no escape order');}
    if(beat==='escaped')scout.pos={x:exit.pos.x-14,y:exit.pos.y+2};
    if(beat==='hunt'){
     scout.pos={...exit.pos};w.onFleeArrive(scout);check(s.report,'no dispatch');
     s.report.arrivesAt=w.time;campaignTick();
     const hunters=w.actors.filter(a=>a.tag?.startsWith('odyssey_hunt:')&&!a.dead);
     check(hunters.length===s.report.remaining.length&&hunters.length>1,'no search party');
     lastHunter=hunters.pop();for(const a of hunters)w.kill(a,false,p);
     lastHunter.pos={...at};
    }
   }
  }else{
   const launch=()=>{s.nextSiegeAt=w.time||.01;if(!w.time)w.time=.01;campaignTick();check(s.siege?.phase==='warning','no siege warning');};
   if(key==='prepared-wave')s.prepared=['goblin'];
   if(beat!=='march')launch();
   if(beat==='raided'||beat==='wave'||beat==='secure'){
    s.siege.phase=key==='retaken'?'raided':'active';s.siege.deadline=w.time+300;
    if(beat==='wave')s.siege.wave=variant-1;
    if(beat==='secure'){
     s.siege.wave=s.siege.waves;s.siege.remaining=['odyssey_siege:'+s.siege.wave+':0'];
     campaignTick();lastHunter=w.actors.find(a=>a.tag===s.siege.remaining[0]);check(lastHunter,'missing last raider');
     w.kill(lastHunter,false,p);check(!s.siege.remaining.length,'last raider survived');
    }
   }
  }
  // One wave is witnessed from town centre. In the others the hero meets
  // the vanguard on its actual spawn ground, under the normal sight veils.
  const distantWave=key==='wave-3';
  if(beat==='wave'&&!distantWave){
   const gate=w.exits[0].pos;
   p.pos=w.findFreeSpot({x:gate.x+32,y:gate.y+10},p.radius);
  }
  p.invulnerable=true;w.flashes=[];w.notices=[];w.texts=[];w.newsLog=[];
  const fx='world:odyssey_'+beat,cam=camera(w,r,before,480,300,before),tiles=[],frames=[],ink=new Set();
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  r.worldOnly=true;r.directorCinematic=true;
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  let caption,original,focus={...p.pos},origin,visible=0,checked=false;
  const birth=21,end=171,workspace=()=>w.actors.find(a=>a.tag==='odyssey_siege:'+variant+':0');
  const matches=text=>beat==='wave' ? text.startsWith('Defend Lastlight — Goblin wave ') : text.toLowerCase().includes(match.toLowerCase());
  function trigger(){
   if(op){
    w.clientActionHook=undefined;
    for(const a of stagedEnemies)if(!a.dead)w.kill(a,false,p);
    w.update(1/60);w.clientActionHook=simOnly;
    check(s.prepared.includes(variant)&&w.completedObjectives.has('quest_'+quest)&&w.completedQuests.has(quest),'operation unresolved');
   }else if(beat==='spotted'){
    target.untargetable=false;if(target!==p)p.untargetable=true;
    scout.facing=Math.atan2(target.pos.y-scout.pos.y,target.pos.x-scout.pos.x);campaignTick();
    check(s.scout.phase==='spotted'&&s.scout.fleeAt>w.time&&!scout.aiFleeing,'missing interception window');
    if(!before)check(Math.hypot(s.scout.seenX-target.pos.x,s.scout.seenY-target.pos.y)<1,'report follows the wrong seat');
   }else if(beat==='intercept'){w.kill(scout,false,p);check(!s.scout&&!s.report,'interception left a report');}
   else if(beat==='escaped'){scout.facing=Math.atan2(exit.pos.y-scout.pos.y,exit.pos.x-scout.pos.x);w.onFleeArrive(scout);check(!s.scout&&s.report?.remaining.length>0&&!w.actors.includes(scout),'no delivered report');}
   else if(beat==='hunt'){w.kill(lastHunter,false,p);campaignTick();check(!s.report,'hunt still active');}
   else if(beat==='march'){s.nextSiegeAt=w.time;campaignTick();check(s.siege?.phase==='warning','warning missing');}
   else if(beat==='assault'||beat==='raided'){s.siege.deadline=w.time;campaignTick();check(s.siege.phase===(beat==='assault'?'active':'raided'),'wrong siege phase');}
   else if(beat==='wave'){s.siege.nextWaveAt=w.time;campaignTick();check(s.siege.wave===variant&&workspace()&&s.siege.remaining.length===C.goblin.waveSize,'wave mismatch');}
   else{const locked=o.tradeRefusal();s.siege.nextWaveAt=w.time;campaignTick();check(!s.siege&&s.defenses===1&&!o.tradeRefusal()&&(key!=='retaken'||locked),'stores still closed');}
   origin=beat==='wave'?(distantWave?p.pos:workspace().pos):beat==='hunt'?at:road?scout.pos:p.pos;
   focus={...origin};if(beat!=='wave'&&(!road||beat==='hunt'))focus.x+=14;
  }
  for(let i=0;i<=end;i++){
   const back=seedGlobalRandom(9421+i);
   try{if(i===birth)trigger();w.update(1/60);}finally{back();}
   const row=[...w.notices,...w.texts].find(v=>matches(v.text));
   const f=w.flashes.find(v=>v.fx===fx);
   if(i===birth){
    caption=(before?row:w.newsLog.find(v=>matches(v.text)))?.text;check(caption,'no announcement: '+JSON.stringify(w.notices.map(n=>n.text)));
    if(!before){
     check(caption===reference.caption&&f,'missing native cue');
     const received=campaignPacket(w,1).flashes.find(v=>v.fx===fx&&v.arrivalActorId===f.arrivalActorId);
     check(received&&received.facing===f.facing&&received.harborWave?.current===f.harborWave?.current&&received.harborWave?.total===f.harborWave?.total,'guest lost cue direction, owner or wave tally');
     if(beat==='spotted')check(Math.abs(f.maxLife-C.bandit.warningSec)<.01&&Math.cos(f.facing-Math.atan2(exit.pos.y-scout.pos.y,exit.pos.x-scout.pos.x))>.99,'scout clock or exit bearing');
     if(beat==='wave')check(f.harborWave.current===s.siege.wave&&f.harborWave.total===s.siege.waves,'visual does not count the actual waves');
     r.worldOnly=false;ink.clear();r.render(w);check(![...ink].some(matches),'old HUD caption');r.worldOnly=true;
    }
    checked=true;
   }
   if(!before){
    check(!row,'old caption emitted');
    if(beat==='spotted')check(!w.texts.some(x=>x.text.includes('SPOTTED!')),'duplicate scout text');
    if(op)check(!w.notices.some(x=>x.text.startsWith('Quest complete:')),'duplicate operation completion');
   }
   if(i%3)continue;
   const spawnView=beat==='wave'&&!distantWave?w.exits[0]?.pos:undefined;
   const aim=i<birth?(spawnView??(beat==='hunt'?at:road&&scout?scout.pos:p.pos)):focus;
   const span=beat==='wave'?230:184;
   r.setBaseZoom(2);const draw=()=>{const reset=seedGlobalRandom(6731+i);try{return cam.render(aim,span);}finally{reset();}};
   ink.clear();const shot=draw();
   if(before&&row){
    originalCaption(r,opt,w,shot,aim,span,w.notices.includes(row),row.text,ink);
    if(!original&&ink.has(row.text))original=cam.still('Original warning',row.text,shot);
   }
   if(!before&&f&&[39,51,63,75].includes(i)){
    const all=w.flashes;let control;try{w.flashes=all.filter(v=>v!==f);control=draw();}finally{w.flashes=all;}
    const pixels=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=pixels(shot),b=pixels(control);let n=0;
    for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>18)n++;
    if(n>65)visible++;
   }
   tiles.push({tile:shot});if([0,39,63,96,end].includes(i))frames.push(cam.still(({0:'Before',39:'Onset',63:'The signal',96:'Release',171:'Aftermath'})[i],note,shot));
  }
  check(checked&&(before?original:visible>=3&&!w.flashes.some(v=>v.fx===fx)),'cue missing, obscured or unexpired: '+visible);
  const pairing={caption,focus:{x:Math.round(focus.x),y:Math.round(focus.y)}};
  const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);if(before)return{id,paired:true,original,pairing,motion};
  const sites=[{file:'src/engine/odyssey.ts',line}];
  if(op)sites.push({file:'src/engine/world.ts',line:31205});
  if(beat==='spotted')sites.push({file:'src/engine/odyssey.ts',line:253});
  return{id,paired:true,name,note,frames,defaultFrame:2,motion,pairing,previousCaption:caption,relatedCaptions:beat==='spotted'?['SPOTTED! Stop the messenger!']:[],archiveOwner:id,archiveSites:sites,recordedAt:sites};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const before=process.argv.includes('--odyssey-signals-before'),filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(row=>!filter||filter.includes(row.id));if(!selected.length)throw Error('No matching campaign case');
 if(!before)for(const row of selected)row.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',row.id+'.original.json'),'utf8')).pairing;
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
