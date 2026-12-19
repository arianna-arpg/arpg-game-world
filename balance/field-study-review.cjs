const path=require('node:path'),batch=require('./combat-popup-batch.cjs');
const root=path.resolve(__dirname,'..');
exports.entry=require('./odyssey-atlas-review.cjs').entry+`
import {SKILLS as studySkills} from './data/skills';
import {MONSTERS as studyKinds} from './data/monsters';
import {bestiaryThreshold as studyNeed,bestiaryKey as studyKey} from './data/bestiary';
import {makeSkillInstance as studyInstance} from './engine/skills';
import {mod as studyMod} from './engine/stats';
import {FEATURE as studyFeatures} from './meta/account';
import {skillToLoot as studyLoot} from './meta/death';
window.studyCourse={skills:studySkills,kinds:studyKinds,need:studyNeed,key:studyKey,inst:studyInstance,mod:studyMod,features:studyFeatures,loot:studyLoot};`;
const originalWriters=[
 [
  "src/data/bestiary.ts",
  "      ctx.reportStudy('mastery', def.id, `BESTIARY MASTERED: ${def.name}`, '#e8c860');",
  "      ctx.text({ x: ctx.actor.pos.x, y: ctx.actor.pos.y - 44 },\n        `BESTIARY MASTERED: ${def.name}`, '#e8c860', 17);"
 ],
 [
  "src/data/bounties.ts",
  "    ctx.reportStudy('bounty', ctx.actor.defId, `the writ on ${ctx.actor.name} is claimed`, BOUNTY_CFG.accent);",
  "    ctx.text(ctx.actor.pos, `the writ on ${ctx.actor.name} is claimed`, BOUNTY_CFG.accent, 14);\n    ctx.flash(ctx.actor.pos, 60, BOUNTY_CFG.accent, 0.5, worldMoment('bountyPaid'));"
 ],
 [
  "src/engine/world.ts",
  "this.studyReport('witnessed', p.pos, p.tier, '#c8a0e8', `ART WITNESSED: ${def.name}`, def.id, p);",
  "this.notice(`ART WITNESSED: ${def.name}`, '#c8a0e8', 14, 'world'); // off the head, onto the feed (M-CRY: a ledger note is news)"
 ],
 [
  "src/engine/world.ts",
  "this.studyReport('captured', target.pos, target.tier, '#c8a0e8', `ART CAPTURED: ${def.name}`, def.id, target);",
  "this.notice(`ART CAPTURED: ${def.name}`, '#c8a0e8', 14, 'world'); // off the head, onto the feed"
 ],
 [
  "src/engine/world.ts",
  "      this.studyReport('clasped', seat.actor.pos, seat.actor.tier, '#ac9d86', \"the grimoire binds only at the Tracker's book\", undefined, seat.actor);",
  "      this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 20),\n        \"the grimoire binds only at the Tracker's book\", '#8a8678', 11);"
 ],
 [
  "src/engine/world.ts",
  "      const previousForm = inst.attunedForm;\n      inst.attunedForm = undefined;\n      this.charDirty = true;\n      if (previousForm) this.studyReport('released', seat.actor.pos, seat.actor.tier, '#a6c6bf', 'attunement released', previousForm, seat.actor);",
  "      inst.attunedForm = undefined;\n      this.charDirty = true;\n      this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 20), 'attunement released', '#8a8678', 11);"
 ],
 [
  "src/engine/world.ts",
  "    this.studyReport('bound', seat.actor.pos, seat.actor.tier, '#a8d8a0', `attuned: ${def.name}`, def.id, seat.actor);",
  "    this.text(vec(seat.actor.pos.x, seat.actor.pos.y - 20),\n      `attuned: ${def.name}`, '#a8d8a0', 12);"
 ],
 [
  "src/engine/world.ts",
  "    this.studyReport('recovered', c.pos, c.tier ?? 0, '#d8b048', 'You reclaim what death took.');",
  "    this.text(vec(c.pos.x, c.pos.y - 24), 'You reclaim what death took.', '#d8b048', 16);\n    this.flashes.push({\n      fx: worldMoment('reclaimCorpse'), recoveryCueTier: c.tier,\n      pos: vec(c.pos.x, c.pos.y), radius: 64,\n      color: '#d8b048', life: 0.5, maxLife: 0.5,\n    });"
 ],
 [
  "src/render/renderer.ts",
  "    const tracker = world.trackerHint();\n    if (tracker) paintTrackerGuide(this.ctx,tracker.pos,tracker.progress,tracker.strength);",
  ""
 ],
 [
  "src/render/renderer.ts",
  "      { h: world.oracleHint(), ink: '#d0a8e8' },",
  "      { h: world.oracleHint(), ink: '#d0a8e8' },\n      { h: world.trackerHint(), ink: '#c8e0a8' },"
 ],
 [
  "src/engine/world.ts",
  "    const distance = dist(this.player.pos,a.pos) / SALVAGE_CFG.stationRadius;\n    return { pos: a.pos, progress: this.trackerGate.spent ? 1 : this.trackerGate.frac(SALVAGE_CFG.stationDwell),\n      strength: clamp((1-distance)/.25,0,1) };",
  "    return { pos: a.pos, text: 'Linger to open the bestiary.' };"
 ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-field-study-reports',enforce:'pre',transform(src,id){
 const file=path.relative(root,id.split('?')[0]).split(path.sep).join('/');
 const writers=originalWriters.filter(([f])=>f===file);
 if(!writers.length)return;
 for(const [,revised,old] of writers){
  if(!src.includes(revised))throw Error('Field study writer moved in '+file);
  src=src.replace(revised,old);
 }
 if(file==='src/data/bounties.ts')src="import { worldMoment } from './worldMoments';\n"+src;
 return src;
}}]:[];
const sites={"mastery":["src/data/bestiary.ts",163],"bounty":["src/data/bounties.ts",59],"witnessed":["src/engine/world.ts",43663],"captured":["src/engine/world.ts",50398],"clasped":["src/engine/world.ts",36891],"bound":["src/engine/world.ts",36905],"released":["src/engine/world.ts",36898],"recovered":["src/engine/world.ts",31419]};
const cases=[
 {
  "id": "study-mastery-thrush",
  "form": "mastery",
  "subject": "mockthrush",
  "name": "Mockthrush · A completed page",
  "note": "The final field sketch takes the bird’s shape and a ribbon seals the page.",
  "combo": false
 },
 {
  "id": "study-mastery-understudy",
  "form": "mastery",
  "subject": "the_understudy",
  "name": "The Understudy · A completed boss page",
  "note": "The folio opens on the mastered boss’s own portrait.",
  "combo": false
 },
 {
  "id": "study-writ-claimed",
  "form": "bounty",
  "subject": "glasskin_aper",
  "name": "Glasskin Aper · The claimed writ",
  "note": "A field warrant unrolls beside the fallen quarry. Its wax seal takes the stamp before the paper curls up.",
  "combo": false
 },
 {
  "id": "study-writ-mastery",
  "form": "mastery",
  "subject": "glasskin_aper",
  "name": "Glasskin Aper · One kill, two records",
  "note": "The mastery page opens above the quarry while the bounty stamp lands beside it.",
  "combo": true
 },
 {
  "id": "study-witness-refrain",
  "form": "witnessed",
  "subject": "mocking_refrain",
  "name": "Mocking Refrain · By sight",
  "note": "The iris opens around the learned Art while the singing bird is still out of striking range.",
  "monster": "mockthrush",
  "combo": false
 },
 {
  "id": "study-witness-waltz",
  "form": "witnessed",
  "subject": "shard_waltz",
  "name": "Shard Waltz · By sight",
  "note": "The watcher catches the Glasskin Aper’s Art in an opening lens.",
  "monster": "glasskin_aper",
  "combo": false
 },
 {
  "id": "study-capture-refrain",
  "form": "captured",
  "subject": "mocking_refrain",
  "name": "Mocking Refrain · By contact",
  "note": "After the refrain lands, two steel leaves catch its Art at the struck player.",
  "monster": "mockthrush",
  "combo": false
 },
 {
  "id": "study-capture-waltz",
  "form": "captured",
  "subject": "shard_waltz",
  "name": "Shard Waltz · By contact",
  "note": "A landed shard strike sets the clasp around the captured Art.",
  "monster": "glasskin_aper",
  "combo": false
 },
 {
  "id": "study-grimoire-away",
  "form": "clasped",
  "subject": null,
  "name": "Grimoire · Away from the book",
  "note": "A chained cover tugs against its clasp when the player tries to bind a form in the field.",
  "combo": false
 },
 {
  "id": "study-grimoire-bind",
  "form": "bound",
  "subject": "glasskin_aper",
  "name": "Grimoire · Bind a mastered form",
  "note": "A likeness of the mastered Aper settles into the open book and two cords tie it to the page.",
  "combo": false
 },
 {
  "id": "study-grimoire-release",
  "form": "released",
  "subject": "glasskin_aper",
  "name": "Grimoire · Release a bound form",
  "note": "The bindings loosen and the same spirit lifts free of the book.",
  "combo": false
 },
 {
  "id": "study-kit-recovered",
  "form": "recovered",
  "subject": null,
  "name": "Corpse run · Recover the lost kit",
  "note": "The satchel opens and its empty pockets unfold beside the gear actually returned to the ground.",
  "combo": false
 }
];
function encounter({id,form,subject,monster,combo,name,note,site,otherSite,before}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,course=window.studyCourse;
 const {arenaStage,camera,originalCaption}=window.pairedCombat,{START_ZONE,campaignPacket}=window.odysseyCourse;
 const r=__game.renderer,opt=__game.settings(),brush=document.getElementById('game').getContext('2d'),oldFill=brush.fillText;
 const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels],oldDraw=r.drawFlash;
 const check=(v,m)=>{if(!v)throw Error(id+' '+m);},delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const undo=seedGlobalRandom(31419),fx='world:fieldStudy_'+form;
 try{
  const w=makeSimWorld('warrior',36891),p=w.player;
  const tracker=form==='bound'||form==='released',mimic=form==='captured'||form==='witnessed';
  w.account.features.add(course.features.TRACKER);
  if(tracker)w.loadZone(START_ZONE);
  else {const zid=w.devMintTileset('meadow',0,7,{seed:9031});check(zid,'no seeded meadow');w.devTravelTo(zid);}
  const at=tracker?w.townSeat('tracker'):arenaStage(w);
  p.pos=w.findFreeSpot({x:at.x+28,y:at.y+5},p.radius);
  if(tracker&&!w.nearTracker()){
   let found=false;
   for(let j=0;j<24&&!found;j++){p.pos=w.findFreeSpot({x:at.x+Math.cos(j)*34,y:at.y+Math.sin(j)*34},p.radius);found=w.nearTracker();}
   check(found,'no reachable book');
  }
  p.sheet.setBase('detectability',0);w.meta.xpNeeded=1e8;
  const book=course.inst(course.skills.raise_spectre,1);
  const getActor=key=>{check(w.devGrabSpawn(key),'no source '+key);const a=w.actors[w.actors.length-1];a.pos={x:p.pos.x-52,y:p.pos.y-5};return a;};
  let fire,verify,source,caption,also,actor,corpse,record,checkDuplicate;
  if(form==='mastery'||form==='bounty'){
   actor=getActor(subject);source={...actor.pos};
   if(form==='bounty'||combo)actor.tag='bounty_mark';
   const key=course.key(subject),need=course.need(course.kinds[subject]);
   w.account.ledger[key]=form==='mastery'?need-1:0;
   const merit=w.ledger.bounty_writs_claimed??0;
   caption=form==='mastery'?'BESTIARY MASTERED: '+actor.name:'the writ on '+actor.name+' is claimed';
   if(combo)also='the writ on '+actor.name+' is claimed';
   fire=()=>w.kill(actor,false,p);
   verify=()=>{check(actor.dead,'mark survived');if(form==='mastery')check(w.account.ledger[key]===need,'mastery missed');if(actor.tag==='bounty_mark')check(w.ledger.bounty_writs_claimed===merit+1,'unpaid writ');};
  }else if(mimic){
   actor=getActor(monster);const def=course.skills[subject];check(course.kinds[monster].skills.includes(subject),'foreign art');
   p.skills[0]=course.inst(course.skills.mimicry,1);p.sheet.setSource('review-evade',[course.mod('evasion','override',0)]);
   w.account.ledger[course.key(monster)]=course.need(course.kinds[monster]);
   if(form==='witnessed')p.sheet.setSource('review-witness',[course.mod('mimicWitness','flat',1)]);
   actor.pos={x:p.pos.x-(form==='witnessed'?235:22),y:p.pos.y};p.mimicWatchAt=0;
   check(w.lineOfSight(actor.pos,p.pos,actor.tier,p.tier),'obscured lesson');
   const life=p.life;source={...p.pos};caption=(form==='witnessed'?'ART WITNESSED: ':'ART CAPTURED: ')+def.name;
   fire=()=>{actor.useLock=0;actor.mana=actor.maxMana();w.executeSkill(actor,course.inst(def,1),{...p.pos});};
   verify=()=>{check(p.mimicBank?.some(e=>e.sid===subject&&e.src===monster),'art missing from bank');if(form==='witnessed')check(p.life===life,'witness took blow');};
   checkDuplicate=()=>{const count=p.mimicBank.length;fire();check(p.mimicBank.length===count&&!w.flashes.some(f=>f.fx===fx),'known art caused another capture');};
  }else if(form==='recovered'){
   record={schema:1,mapX:w.zone.map.x,mapY:w.zone.map.y,pos:{x:p.pos.x-50,y:p.pos.y},zoneId:w.zone.id,owner:'p0',timestamp:1,classId:'warrior',charLevel:1,zoneName:w.zone.name,loot:{items:[course.loot(course.inst(course.skills.fireball,2))]}};
   const ring=w.corpseRecords();ring.push(record);w.spawnPlayerCorpses(w.zone);corpse=w.playerCorpses.find(c=>c.recordIndex===ring.length-1);check(corpse,'no recoverable kit');
   source={...corpse.pos};caption='You reclaim what death took.';fire=()=>{w.updatePlayerCorpses(.52);check(!corpse.reclaimed,'early reclaim');w.updatePlayerCorpses(.5);};
   verify=()=>check(corpse.reclaimed&&!record.loot.items.length&&w.drops.some(d=>d.item.kind==='skill'&&d.item.inst.def.id==='fireball'&&d.item.inst.level===2),'lost kit not restored '+JSON.stringify(w.drops.map(d=>[d.kind,Object.keys(d)])));
  }else{
   source={...p.pos};w.meta.knownSkills.set(book.def.id,book);
   const who=subject??'glasskin_aper';w.account.ledger[course.key(who)]=course.need(course.kinds[who]);
   if(form==='released')w.attuneSpectre(book.def.id,who);
   check(form!=='released'||book.attunedForm===who,'no spirit to release');
   caption=form==='clasped'?"the grimoire binds only at the Tracker's book":form==='bound'?'attuned: '+course.kinds[who].name:'attunement released';
   fire=()=>w.attuneSpectre(book.def.id,form==='released'?'':who);
   verify=()=>check(form==='bound'?book.attunedForm===who:!book.attunedForm,'incorrect bound form');
  }
  const witness=form==='witnessed';
  const focus={x:witness?(actor.pos.x+source.x)/2:source.x,y:source.y-11},span=witness?354:tracker?164:mimic?198:178;
  const cam=camera(w,r,before,480,300,true);r.worldOnly=true;r.directorCinematic=true;r.directorFocus=focus;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(row=>[row.id,before]));opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,before]));
  const ink=new Set(),drawn=new Set(),words=[],frames=[],tiles=[];
  brush.fillText=function(s,...args){ink.add(s);return oldFill.call(this,s,...args);};
  r.drawFlash=function(f,...args){if(f.fx)drawn.add(f.fx);return oldDraw.call(this,f,...args);};
  const say=w.text.bind(w),news=w.notice.bind(w);
  w.text=(pos,s,...args)=>{words.push(s);return say(pos,s,...args);};w.notice=(s,...args)=>{words.push(s);return news(s,...args);};
  w.flashes=[];w.notices=[];w.texts=[];w.newsLog=[];let still,visible=0;
  for(let j=0;j<9;j++)cam.render(focus,span);
  for(let i=0;i<=198;i++){
   const s=seedGlobalRandom(19081+i);
   try{
    if(i===30){fire();verify();const reports=w.flashes.filter(f=>f.fx===fx);
     if(before)check(words.includes(caption)&&(!also||words.includes(also)),'missing original '+JSON.stringify(words.slice(-12)));
     else{
      check(!words.includes(caption)&&(!also||!words.includes(also))&&w.newsLog.some(n=>n.text===caption),'wrong journal or popup');
      check(reports.length===1&&reports[0].studySubject===(subject??undefined)&&delta(reports[0].pos,source)<1,'wrong report subject or source');
      const packet=campaignPacket(w,1).flashes.find(f=>f.fx===fx);check(packet&&packet.studySubject===reports[0].studySubject,'lost in replication');
      if(also)check(w.flashes.filter(f=>f.fx==='world:fieldStudy_bounty').length===1,'second report missing');
     }
    }
    if(i>30){w.clientActionHook=()=>{};w.update(1/60);}
   }finally{s();}
   if(i%3)continue;
   const draw=()=>{const s=seedGlobalRandom(11200+i);try{return cam.render(focus,span);}finally{s();}};
   ink.clear();drawn.clear();const tile=draw();
   if(before&&i>=30){
    originalCaption(r,opt,w,tile,focus,span,mimic,caption,ink);
    if(also)originalCaption(r,opt,w,tile,focus,span,false,also,ink);
    if(!still&&ink.has(caption))still=cam.still('Original report',caption,tile);
   }else if(!before){
    if(tracker)check(!ink.has('Linger to open the bestiary.'),'station hint covered the spirit');
    check(!ink.has(caption)&&!words.includes(caption),'text appeared');
    if([54,72,90,108].includes(i)){
     const shown=drawn.has(fx),all=w.flashes;let clean;try{w.flashes=all.filter(f=>f.fx!==fx);clean=draw();}finally{w.flashes=all;}
     const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=clean.getContext('2d').getImageData(0,0,480,300).data;let changed=0;
     for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>18)changed++;
     if(shown&&changed>80)visible++;
    }
   }
   tiles.push({tile});const title=({0:'Before',54:'Opening',90:'The outcome',120:'Settling',198:'Aftermath'})[i];
   if(title)frames.push(cam.still(title,note,tile));
  }
  check(before?still:visible>=3&&!w.flashes.some(f=>f.fx===fx),'unreadable or unretired '+visible);
  if(!before&&checkDuplicate)checkDuplicate();
  const motion=cam.pack(tiles,[{label:name,seconds:.5}]),pairing={focus,source,span,caption,birth:30};
  if(before)return{id,paired:true,pairing,motion,original:still};
  const sites=(combo?[site,otherSite]:[site]).map(([file,line])=>({file,line}));
  return{id,name,note,paired:true,pairing,motion,frames,original:still,defaultFrame:2,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites};
 }finally{r.drawFlash=oldDraw;brush.fillText=oldFill;[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}
function trackerEncounter({id,name,note,before}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview, {camera}=window.pairedCombat, {START_ZONE}=window.odysseyCourse;
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),oldFill=ctx.fillText;
 const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels];
 const undo=seedGlobalRandom(27751),caption='Linger to open the bestiary.',check=(x,m)=>{if(!x)throw Error(id+' '+m);};
 try{
  const w=makeSimWorld('warrior',36891),p=w.player;
  w.account.features.add(window.studyCourse.features.TRACKER);w.loadZone(START_ZONE);
  const anchor=w.stationAnchor('tracker').pos,focus={x:anchor.x+3,y:anchor.y-2},span=270;
  let route;
  for(let j=0;j<24&&!route;j++){
   const angle=j*Math.PI/12,dx=Math.cos(angle),dy=Math.sin(angle);
   const dots=[138,120,100,80,60,45].map(d=>({x:anchor.x+dx*d,y:anchor.y+dy*d}));
   if(dots.every(at=>Math.hypot(w.clampPos(at,p.radius).x-at.x,w.clampPos(at,p.radius).y-at.y)<2)
    &&w.lineOfSight(dots[0],dots[5],0,0)){p.pos={...dots[5]};if(w.nearTracker())route={start:dots[0],dx:-dx,dy:-dy};}
  }
  check(route,'no reachable approach');p.pos={...route.start};
  const cam=camera(w,r,before,480,300,true);r.directorFocus=focus;r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(o=>[o.id,before]));opt.noticeChannels={world:before,civic:before,war:before,events:before};
  let painted=false,original,entry=-1,opened=-1,middle=false,marked=0;
  ctx.fillText=function(s,...args){if(s===caption)painted=true;return oldFill.call(this,s,...args);};
  const frames=[],tiles=[];
  for(let j=0;j<8;j++)cam.render(focus,span);
  for(let i=0;i<=198;i++){
   const restore=seedGlobalRandom(10801+i);try{
    if(i>=12&&Math.hypot(p.pos.x-anchor.x,p.pos.y-anchor.y)>56)w.moveActor(p,route.dx,route.dy,1/60);
    w.update(1/60);
   }finally{restore();}
   const h=w.trackerHint();
   if(h&&entry<0)entry=i;
   if(w.trackerDwellRequested&&opened<0)opened=i;
   if(!before&&h?.progress>0&&h.progress<1)middle=true;
   if(i%3)continue;
   painted=false;
   const draw=()=>{const seed=seedGlobalRandom(5000+i);try{return cam.render(focus,span);}finally{seed();}};
   const tile=draw();
   if(before&&painted&&!original)original=cam.still('Original station prompt',caption,tile);
   if(!before){
    check(!painted,'retired linger prompt painted');
    if(h?.strength>.75&&i%15===0){
     const get=w.trackerHint;let empty;try{w.trackerHint=()=>null;empty=draw();}finally{w.trackerHint=get;}
     const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=empty.getContext('2d').getImageData(0,0,480,300).data;
     let changed=0;for(let k=0;k<a.length;k+=4)if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>18)changed++;
     if(changed>65)marked++;
    }
   }
   tiles.push({tile});const label=({0:'Outside the camp',54:'At the desk',90:'Opening',132:'Ready to read',198:'Aftermath'})[i];
   if(label)frames.push(cam.still(label,note,tile));
  }
  check(entry>0&&opened>entry&&(before?original:middle&&marked>=3&&w.trackerHint()?.progress===1),'dwell '+JSON.stringify({entry,opened,middle,marked,hero:p.pos,anchor}));
  const pairing={anchor,focus,span,entry,opened},motion=cam.pack(tiles,[{label:'Approach',seconds:entry/60},{label:'Book opens',seconds:opened/60}]);
  if(before)return{id,paired:true,pairing,motion,original};
  const sites=[{file:'src/engine/world.ts',line:27751}];
  return{id,name,note,paired:true,pairing,motion,frames,defaultFrame:2,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites};
 }finally{ctx.fillText=oldFill;[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}

exports.inspectBatches=async(win,dir,refresh)=>{
 const before=process.argv.includes('--field-study-before'),filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(c=>!filter||filter.includes(c.id)).map(c=>({...c,site:sites[c.form],otherSite:sites.bounty}));
 const guide={"id":"study-tracker-invitation","form":"invited","name":"Tracker’s fire · Open the field guide","note":"A feather marks the little guide beside the fire. Its covers open as the player stands still long enough to read."};
 if(!selected.length&&filter&&!filter.includes(guide.id))throw Error('No field studies selected');
 if(selected.length)await batch.captureEncounters(win,dir,refresh,before,selected,encounter);
 if(!filter||filter.includes(guide.id))await batch.captureEncounters(win,dir,refresh,before,[guide],trackerEncounter);
};
