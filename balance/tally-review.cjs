// Replay actor ownership changes through actual hits, skill presses, holds and the seat clock.
const batch=require('./combat-popup-batch.cjs'),shared=require('./saga-review.cjs');
const fs=require('node:fs'),path=require('node:path');
exports.entry=shared.entry+`
import {hivecallState as reviewHive} from './engine/hivecall';
import {NullInput as ReviewIdle} from './net/intent';
import {applySnapshot as reviewApplySnapshot} from './net/snapshot';
window.tallyReview={reviewHive,ReviewIdle,reviewApplySnapshot};`;
exports.buildPlugins=shared.buildPlugins;
const families=['goblin','undead','gnoll','wild','sylvan','beastkin','elemental','nightkin','crusade'];
const cases=families.map(family=>({id:'tally-'+family+'-indenture',family,reason:'contract'}));
const endings={press:'release',duration:'expiry',huskPain:'wound',huskSeized:'seizure',bodyDied:'backlash',huskDying:'snuffed'};
for(const body of ['dire_wolf','vacant_shell'])
 for(const [reason,ending] of Object.entries(endings))
  cases.push({id:'tally-'+body.replaceAll('_','-')+'-'+ending,body,reason});
for(const [animal,skill] of Object.entries({wolf:'form_of_the_dire_wolf',boar:'form_of_the_boar',hawk:'form_of_the_hawk',serpent:'form_of_the_serpent'}))
 for(const reason of ['press','bodyDied'])cases.push({id:'tally-'+animal+'-form-'+endings[reason],skill,reason});
cases.push({id:'tally-released-vessel',reason:'released'});

function encounter({id,body,skill,family,reason,reference,before}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {FACTIONS,sagaKey}=window.sagaReview;
 const {arenaStage,camera,originalCaption}=window.pairedCombat;
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d');
 const fill=ctx.fillText,saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 const reset=seedGlobalRandom(28421),check=(v,msg)=>{if(!v)throw Error(id+' '+msg);};
 const titles={contract:'A hireling earns a named rival',press:'A willing return',duration:'The last grain falls',huskPain:'A wound draws the soul home',huskSeized:'The abandoned body is seized',bodyDied:'The borrowed body breaks',huskDying:'The last light is covered',released:'The binding unravels'};
 const captions={press:'you return to yourself',duration:'you return to yourself',released:'you return to yourself',huskDying:'you return to yourself',bodyDied:'the body fails you',huskPain:'the pain calls you home',huskSeized:'torn back to your flesh'};
 const notes={contract:'Two matching tallies shear apart. The downed hireling carries the corded half and the foe keeps the mask-stamped half.',press:'Open palms receive the returning breath.',duration:'Pale sand drains through a brass hourglass as the borrowed time runs out.',huskPain:'The torn wound draws shut on three tightening sutures.',huskSeized:'Iron jaws fasten around the returning breath and the chain drops taut.',bodyDied:'The emptied face splits and falls away beneath the escaping spirit.',huskDying:'A metal snuffer descends over the last wick. This return ends in the loss of the original body.',released:'A loosened binding comes undone as the rider leaves the vessel.'};
 const map={press:'open',duration:'clock',huskPain:'pain',huskSeized:'pin',bodyDied:'shatter',huskDying:'snuff',released:'unwind'};
 const fx=family?'world:sagaRetainerTally':'world:soulReturn_'+map[reason],foeFx='world:sagaCreditorTally';
 try{
  const w=makeSimWorld(reason==='released'?'hivecaller':'warrior',2951),hero=w.player;w.clientActionHook=()=>{};hero.level=22;w.meta.xpNeeded=1e7;
  w.devMintTileset('meadow',0,16,{seed:773311});w.update(1/60);w.actors=w.actors.filter(a=>a.team!=='enemy');
  const at=reference?.at??arenaStage(w),place=(a,x,y)=>{a.pos=w.findFreeSpot(w.clampPos({x:at.x+x,y:at.y+y},24),a.radius);};
  const spawn=(def,x,y)=>{const a=w.createMonster(def,12,'enemy');place(a,x,y);w.actors.push(a);return a;};
  place(hero,-27,8);
  const quiet=(a)=>{a.sheet.setSource('review-steady',[{stat:'evasion',op:'override',value:0}]);};
  quiet(hero);let source,bearer=hero,target,outer,host,defId,caption=captions[reason],actualReason;
  const title=titles[reason],note=notes[reason],birth=30;
  if(family){
   w.restoreHiredMerc({name:'Orris',snapshot:{classId:'warrior',level:8,baseAttrs:{str:12,dex:8,int:8},allocated:[],vocations:[],knownSkills:[],bar:[],equipped:{}}});
   bearer=w.hiredMercs[0].seat.actor;place(bearer,-16,4);place(hero,-55,16);quiet(bearer);
   defId=FACTIONS[family].table.map(t=>t.id).find(v=>w.nemesisEligible(w.createMonster(v,12,'enemy')));
   source=spawn(defId,24,-3);source.faction=family;
  }else{
   if(reason==='released'){
    host=makeSkillInstance(SKILLS.summon_swarmlings,1,3);host.treeNodes=['royal_guard'];
    hero.skills=[host];w.meta.knownSkills.set(host.def.id,host);w.executeSkill(hero,host,hero.pos);
    w.update(1/60);window.tallyReview.reviewHive(host).meter=100;
    w.useMetaSkill(hero,host,hero.pos);outer=w.player;check(outer.hiveForm,'Royal Guard did not answer');
   }else if(skill){
    w.executeSkill(hero,makeSkillInstance(SKILLS[skill],1),{...hero.pos});outer=w.player;
   }else{
    target=spawn(body,26,-4);quiet(target);target.life=Math.max(1,Math.round(target.maxLife()*.20));
    w.executeSkill(hero,makeSkillInstance(SKILLS.possession,1),{...target.pos});outer=target;
   }
   check(w.player===outer&&outer!==hero&&outer.possession,'entry skill failed');
   source=spawn('yoke_mauler',-8,38);source.faction='gnoll';quiet(outer);
   w.events.on('possess/eject',e=>{actualReason=e.reason;});
  }
  source.useLock=1.1;
  const display=family?FACTIONS[family].name:skill?SKILLS[skill].name:outer.name;
  const focus={x:at.x-4,y:at.y+4};
  const hit=(victim,damage)=>w.resolveHit(source,makeSkillInstance(SKILLS.cleave,1),victim,1,0,{physical:damage},true);
  // Stage the opening, then let the engine simulate freely from the trigger onward.
  const cam=camera(w,r,before,480,300,false);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.flashes=[];w.texts=[];w.notices=[];
  const tiles=[],frames=[],ink=new Set();let original,shown=0,otherShown=0,triggerTick;
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  for(let tick=0;tick<=174;tick++){
   const undo=seedGlobalRandom(19792+tick);
   try{
    if(tick===birth){
     if(family){
      const down=w.onPlayerDown.bind(w);w.onPlayerDown=(...args)=>{const roll=Math.random;let used=false;Math.random=()=>{if(used)return roll();used=true;return .001;};try{return down(...args);}finally{Math.random=roll;}};
      for(let j=0;j<12&&!bearer.downed;j++)hit(bearer,1e6);
      const rec=w.account.sagas[sagaKey('Orris')]?.nemeses[0];check(bearer.downed&&!w.gameOver&&rec?.marks.includes('felled_hireling')&&rec.faction===family,'hireling deed failed');
      caption=(before?w.texts:w.newsLog).find(v=>v.text.endsWith(' marks Orris.'))?.text;check(caption,'contract lost its attribution');
     }else if(reason==='press'){
      outer.useLock=0;const guest=outer.skills[outer.possession.guestSlot];check(w.useSkill(outer,guest,{...outer.pos}),'return press rejected');
     }else if(reason==='duration')outer.possession.until=w.time;
     else if(reason==='bodyDied'||reason==='huskDying'){
      const victim=reason==='bodyDied'?outer:hero;
      for(let j=0;j<12&&!victim.dead;j++)hit(victim,1e6);
     }else if(reason==='huskPain'){
      for(let j=0;j<20&&hero.life>hero.maxLife()*.56;j++)hit(hero,hero.maxLife()*.11);
      check(hero.life>0&&hero.life<=hero.maxLife()*.65,'husk damage missed the interrupt window '+hero.life+'/'+hero.maxLife());
     }else if(reason==='huskSeized'){
      const inst=makeSkillInstance(SKILLS.mauler_clinch,1),spec=inst.def.effects.find(f=>f.type==='grabSeize').grab;hero.grabProofUntil=0;
      check(w.grabSeize(source,inst,hero,spec),'live clinch failed');
     }else hero.skills=[]; // the native Hivecall observer releases the form when the host leaves the bar
    }
    w.update(1/60);
   }finally{undo();}
   if(tick>=birth&&triggerTick===undefined&&(family||actualReason)){
    triggerTick=tick;
    if(!family){check(w.player===hero&&!hero.vacated&&actualReason===reason,'incorrect native return '+actualReason);
     if(reason==='bodyDied')check(outer.dead&&!hero.dead,'backlash killed wrong body');
     if(reason==='huskDying')check(hero.dead&&w.gameOver,'lethal husk survived');
    }
    if(before)check(w.texts.some(v=>v.text===caption),'missing archived popup '+caption+' '+w.texts.map(v=>v.text).join(';'));
    else{
     const packet=window.roadReview.roadSnapshot(w,1),sign=w.flashes.find(f=>f.fx===fx);
     const pinned=reason==='huskDying';
     check(sign&&(pinned?sign.arrivalActorId===undefined&&Math.hypot(sign.pos.x-bearer.pos.x,sign.pos.y-bearer.pos.y)<50:sign.arrivalActorId===bearer.id)
       &&packet.flashes.some(f=>f.fx===fx),'missing bearer or network sign');
     if(family)check(w.flashes.some(f=>f.fx===foeFx&&f.arrivalActorId===source.id)&&sign.sagaDeed.crest&&packet.flashes.some(f=>f.fx===foeFx&&f.sagaDeed.crest===sign.sagaDeed.crest),'missing matching half');
     check(!w.texts.some(v=>v.text===caption)&&!w.notices.some(v=>v.text===caption),'old announcement emitted');
     r.worldOnly=false;ink.clear();r.render(w);check(!ink.has(caption),'old announcement in HUD');
    }
   }
   if(tick===birth+22)check(triggerTick!==undefined,'return failed to finish '+reason+' / '+actualReason+' / '+w.player.name);
   if(tick%3)continue;
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);
   const shot=()=>{const undo=seedGlobalRandom(4217+tick);try{return cam.render(focus,184);}finally{undo();}};
   ink.clear();const tile=shot();
   if(!before&&[42,57,72,84,96].includes(tick)){
    const active=w.flashes;
    const visible=key=>{try{w.flashes=active.filter(f=>f.fx!==key);const ctrl=shot();const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data;
      const a=bytes(tile),b=bytes(ctrl);let count=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>20)count++;return count;
     }finally{w.flashes=active;}};
    if(visible(fx)>90)shown++;if(family&&visible(foeFx)>75)otherShown++;
   }
   if(before&&caption&&w.texts.some(v=>v.text===caption)){
    originalCaption(r,opt,w,tile,focus,184,false,caption,ink);
    if(!original&&ink.has(caption))original=cam.still('Original announcement',caption,tile);
   }
   if(!before&&caption)check(!ink.has(caption)&&!ink.has('Pinned')&&![...ink].some(s=>String(s).startsWith('Linger to revive ')),'retired caption on field');
   tiles.push({tile});if([0,45,66,87,174].includes(tick))frames.push(cam.still(({0:'Before',45:'Onset',66:'The sign',87:'Settling',174:'Aftermath'})[tick],note,tile));
  }
  check(before?original:shown>=2&&(!family||otherShown>=2)&&!w.flashes.some(f=>f.fx===fx||f.fx===foeFx),'unreadable sign '+shown+'/'+otherShown);
  // Negative controls use the real down and transit routes after the final frame.
  if(!before&&family==='goblin'){
   const seat=w.hiredMercs[0].seat,ledger=w.account.sagas[sagaKey('Orris')],count=ledger.nemeses.length;
   w.reviveSeat(seat);
   const raw=Object.getPrototypeOf(w).onPlayerDown; // the positive fixture wrapped the first roll
   w.onPlayerDown=(...args)=>{const rand=Math.random;Math.random=()=>.999;try{return raw.call(w,...args);}finally{Math.random=rand;}};
   const foe=spawn(defId,22,4);foe.faction=family;
   for(let i=0;i<12&&!bearer.downed;i++)w.resolveHit(foe,makeSkillInstance(SKILLS.cleave,1),bearer,1,0,{physical:1e6},true);
   check(bearer.downed&&ledger.nemeses.length===count&&!w.flashes.some(f=>f.fx===fx||f.fx===foeFx),'ordinary down minted an indenture');
  }
  if(!before&&id==='tally-hawk-form-release'){
   hero.cooldowns.clear();hero.useLock=0;
   w.executeSkill(hero,makeSkillInstance(SKILLS[skill],1),{...hero.pos});
   check(w.localSeat.home===hero,'could not re-enter for transit check');
   w.loadZone('crossroads');
   check(w.player===hero&&actualReason==='travel'&&!w.flashes.some(f=>f.fx?.startsWith('world:soulReturn_')),'zone travel announced a combat return');
  }
  const pairing={at,focus,reason,body:body??null,skill:skill??null,family:family??null,birth,triggerTick};
  const motion=cam.pack(tiles,[{label:title,seconds:triggerTick/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const sites=[{file:'src/engine/world.ts',line:family?5981:5435}];
  return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:display+' · '+title,note,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;reset();}
}
const grips=['carry','drag','pin','swallow'].map(verb=>({id:'tally-grip-'+verb,verb}));
function gripEncounter({id,verb,before,reference}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {arenaStage,camera}=window.pairedCombat,r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d');
 const fill=ctx.fillText,restore=seedGlobalRandom(729763),saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 const check=(v,msg)=>{if(!v)throw Error(id+' '+msg);};
 const spec={carry:['Carried','A buckled sling takes the weight'],drag:['Dragged','A hook takes up the hauling rope'],pin:['Pinned','An iron pin seats between two clamps'],swallow:['Swallowed','The jaws close over the catch']}[verb];
 try{
  const w=makeSimWorld('warrior',2951),p=w.player;w.clientActionHook=()=>{};
  w.devMintTileset('meadow',0,16,{seed:773311});w.update(1/60);
  const at=reference?.at??arenaStage(w);w.actors=w.actors.filter(a=>a.team!=='enemy');p.pos=w.findFreeSpot(at,p.radius);
  const foe=w.createMonster(verb==='swallow'?'gorge_gulper':'yoke_mauler',10,'enemy');w.actors.push(foe);
  foe.pos=w.findFreeSpot({x:at.x+34,y:at.y+2},foe.radius);foe.useLock=8;
  const inst=makeSkillInstance(SKILLS.cleave,1),birth=30,focus={x:at.x+12,y:at.y+3};
  const cam=camera(w,r,before,480,300,false),tiles=[],frames=[],ink=new Set();let original,seen=0,peak=0,escaped=false,actualEnd;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.flashes=[];w.texts=[];w.notices=[];
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  for(let tick=0;tick<=174;tick++){
   const undo=seedGlobalRandom(88932+tick);
   try{
    if(tick===birth)check(w.devGrabSeizeMe(verb)&&foe.gripping?.verb===verb,'native hold refused');
    if(tick>=60&&tick%4===0&&p.heldBy!==undefined)w.useSkill(p,inst,{...foe.pos});
    w.update(1/60);
   }finally{undo();}
   if(tick<birth)check(!foe.gripping,'unexpected hold before trigger');
   const hold=foe.gripping;
   if(hold){peak=Math.max(peak,hold.struggle);
    if(!before&&tick===birth+5){
     const gr=window.roadReview.roadSnapshot(w,1).actors.find(v=>v.id===p.id)?.gb;
     check(gr?.[0]===spec[0]&&gr[2]===verb&&gr[3]===hold.since&&Math.abs(gr[1]-hold.struggle)<.006,'wrong network struggle');
    }
   }else if(tick>birth&&!escaped){escaped=true;actualEnd=tick;}
   if(tick%3)continue;
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);
   const shot=()=>{const undo=seedGlobalRandom(2031+tick);try{return cam.render(focus,190);}finally{undo();}};
   ink.clear();const tile=shot();
   if(before&&ink.has(spec[0])&&!original)original=cam.still('Original struggle meter',spec[0],tile);
   if(!before){check(!ink.has(spec[0]),'old grip label survived');if(hold&&[45,57,72,81].includes(tick)){
    const since=hold.since;let ctrl;try{hold.since=w.time;ctrl=shot();}finally{hold.since=since;}
    const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(ctrl);let count=0;
    for(let q=0;q<a.length;q+=4)if(Math.max(Math.abs(a[q]-b[q]),Math.abs(a[q+1]-b[q+1]),Math.abs(a[q+2]-b[q+2]))>22)count++;
    if(count>70)seen++;
   }}
   tiles.push({tile});if([0,45,66,87,174].includes(tick))frames.push(cam.still(({0:'Before',45:'The hold closes',66:'Struggling',87:'Breaking free',174:'After release'})[tick],spec[1],tile));
  }
  check(escaped&&peak>.65&&(before?original:seen>=2),'meter did not read or release '+peak+'/'+seen+'/'+escaped);
  const pairing={at,focus,birth,verb,actualEnd},motion=cam.pack(tiles,[{label:spec[0],seconds:birth/60},{label:'Break free',seconds:actualEnd/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const sites=[{file:'src/render/renderer.ts',line:6163}];
  return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:spec[1],note:spec[1]+'. The restraint loosens as the held player fills the escape meter.',previousCaption:spec[0],recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;restore();}
}

const revives=["tally-revive-ally","tally-revive-beast","tally-revive-interrupted"].map(id=>({id,beast:id==='tally-revive-beast',interrupted:id==='tally-revive-interrupted'}));
function reviveEncounter({id,beast,interrupted,before,reference}){
 const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview;
 const {arenaStage,camera}=window.pairedCombat,r=__game.renderer,opt=__game.settings();
 const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText,restore=seedGlobalRandom(710398);
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 const check=(v,m)=>{if(!v)throw Error(id+' '+m);};
 try{
  const w=makeSimWorld(beast?'tamer':'warrior',2951),p=w.player;
  w.clientActionHook=()=>{};w.devMintTileset('meadow',0,16,{seed:773311});w.update(1/60);
  w.actors=w.actors.filter(a=>a.team!=='enemy');const at=reference?.at??arenaStage(w);
  const place=(a,dx,dy)=>{a.pos=w.findFreeSpot(w.clampPos({x:at.x+dx,y:at.y+dy},24),a.radius);};
  place(p,-40,12);p.invulnerable=true;
  let target;
  if(beast){
   const inst=makeSkillInstance(SKILLS.tame_beast,20,3);w.meta.knownSkills.set(inst.def.id,inst);
   p.skills.fill(null);p.skills[0]=inst;w.recalcPlayer();
   target=w.createMonster('plains_wolf',1,'enemy');place(target,3,3);
   w.springAmbush(target,true);target.untargetable=false;target.fillResources();w.actors.push(target);
   w.tameCompanion(p,target,'tame_beast');w.companionBonds.refresh();
   check(target.companion,'keeper has no bond');
  }else{
   const seat=w.addSeat('p1',w.meta.classDef,new window.tallyReview.ReviewIdle(),{startingCompanions:false});
   target=seat.actor;place(target,4,2);
  }
  const attacker=w.createMonster('goblin_brute',12,'enemy');place(attacker,43,-8);w.actors.push(attacker);attacker.useLock=10;
  const strike=makeSkillInstance(SKILLS.cleave,1);
  const ink=new Set(),tiles=[],frames=[],birth=30,focus={x:at.x-4,y:at.y+3},kind=beast?'revive:companion':'revive';
  const caption='Linger to revive '+target.name+'.', label=beast?'Tending a bonded beast':interrupted?'Interrupted tending':'Helping an ally rise';
  const note=beast?'The keeper supports a paw. The linen draws up as the real tending clock fills.':interrupted?'A step out of reach breaks the rescue. On returning, the hand starts the wrap again.':'A waiting palm supports the fallen wrist. The bandage tightens over the existing progress ring until the ally stands.';
  const cam=camera(w,r,before,480,300,false);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.flashes=[];w.texts=[];w.notices=[];let original,mid=0,resolved=false,lost=false,spotted=0,aidPacket;
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  for(let tick=0;tick<=174;tick++){
   const undo=seedGlobalRandom(3817+tick);
   try{
    if(tick===birth){
     for(let j=0;j<15&&!target.downed;j++)w.resolveHit(attacker,strike,target,1,0,{physical:1e6},true);
     check(target.downed&&!p.dead&&!w.gameOver,'down did not occur');
    }
    // Crossing the reach boundary resets the real dwell. Both cameras stay with the patient.
    if(interrupted&&tick===54)place(p,-160,5);
    if(interrupted&&tick===76)place(p,-40,12);
    w.update(1/60);
   }finally{undo();}
   const hint=w.reviveHint(),row=w.reviveTargetsView().find(t=>t.kind===kind);
   if(tick>=birth&&target.downed&&row){
    mid=Math.max(mid,row.frac);
    if(!before){const snap=window.roadReview.roadSnapshot(w,tick),seat=snap.seats.p0;
     if(!aidPacket&&row.frac>.30)aidPacket=JSON.parse(JSON.stringify(snap));
     check(hint?.id===target.id&&Math.abs(hint.frac-row.frac)<1e-6&&seat.reviveTargets?.some(v=>v.id===target.id&&Math.abs(v.frac-row.frac)<1e-6),'network or invitation progress diverged');}
   }
   if(interrupted&&tick===65){lost=target.downed&&!hint;check(lost,'range failed to cancel tending');}
   if(tick>birth&&!target.downed)resolved=true;
   if(tick%3)continue;
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);
   const shot=()=>{const undo=seedGlobalRandom(3791+tick);try{return cam.render(focus,184);}finally{undo();}};
   ink.clear();const tile=shot();if(before&&ink.has(caption)&&!original)original=cam.still('Original field prompt',caption,tile);
   if(!before){
    check(![...ink].some(s=>String(s).startsWith('Linger to revive ')),'field text survived');
    if(row&&[42,48,81,87].includes(tick)){
     const hand=r.tendingHand,paint=hand.paint;let control;
     try{hand.paint=()=>{};control=shot();}finally{hand.paint=paint;}
     const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
     for(let q=0;q<a.length;q+=4)if(Math.max(Math.abs(a[q]-b[q]),Math.abs(a[q+1]-b[q+1]),Math.abs(a[q+2]-b[q+2]))>22)n++;
     if(n>=80)spotted++;
    }
   }
   tiles.push({tile});
   if([0,45,66,87,162].includes(tick))frames.push(cam.still(({0:'Before',45:'A hand offered',66:interrupted?'Out of reach':'The wrap tightens',87:'Tending',162:'On their feet'})[tick],note,tile));
  }
  check(mid>.7&&resolved&&(!interrupted||lost)&&(before?original:spotted>=2),'unverified tending '+mid+'/'+resolved+'/'+spotted);
  if(!before){
   check(aidPacket,'no mid-rescue guest packet');
   const last=JSON.parse(JSON.stringify(window.roadReview.roadSnapshot(w,180)));
   const client=makeSimWorld('warrior',8931);client.clientSeatId='p0';
   window.tallyReview.reviewApplySnapshot(client,aidPacket);
   const read=client.reviveHint(),entry=aidPacket.seats.p0.reviveTargets[0];
   check(read?.id===entry.id&&read.kind===kind&&read.radius===target.radius&&read.frac===entry.frac,'guest lost the real patient or clock');
   if(aidPacket.seats.p1){client.clientSeatId='p1';window.tallyReview.reviewApplySnapshot(client,aidPacket);check(!client.reviveHint(),'downed guest was shown a rescue to perform');}
   client.clientSeatId='p0';window.tallyReview.reviewApplySnapshot(client,last);
   check(!client.reviveHint(),'completed rescue persisted on guest');
  }
  const pairing={at,focus,birth,beast,interrupted},motion=cam.pack(tiles,[{label,seconds:birth/60},...(interrupted?[{label:'Out of reach',seconds:.9},{label:'Return to help',seconds:76/60}]:[])]);
  if(before)return {id,paired:true,pairing,motion,original};
  const sites=[{file:'src/engine/world.ts',line:61803}];
  return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:label,note,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;restore();}
}

exports.inspectBatches=async(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=[...cases,...revives,...grips].filter(c=>!filter||filter.includes(c.id));
 const before=process.argv.includes('--tallies-before');
 if(!selected.length)throw Error('No matching encounter');
 if(!before)for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 for(const [group,inspect] of [[selected.filter(c=>cases.includes(c)),encounter],[selected.filter(c=>revives.includes(c)),reviveEncounter],[selected.filter(c=>grips.includes(c)),gripEncounter]])
  if(group.length)await batch.captureEncounters(win,base,refresh,before,group,inspect);
};