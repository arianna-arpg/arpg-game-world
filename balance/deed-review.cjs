const batch=require('./combat-popup-batch.cjs'), shared=require('./saga-review.cjs');
const fs=require('node:fs'),path=require('node:path');
exports.entry=shared.entry;
exports.buildPlugins=shared.buildPlugins;
const families=['goblin','undead','gnoll','wild','sylvan','beastkin','elemental','nightkin','crusade'];
const ranks=['marked','risen','dreaded','tyrant','deathless'];
const cases=[...families.flatMap((f,i)=>['slayer','survivor'].map(beat=>({id:'deed-'+f+'-'+beat,f,beat,i}))),
 ...ranks.flatMap((rank,i)=>['mortal','sworn'].map(mode=>({id:'deed-'+rank+'-'+mode,f:families[i],beat:'rank',i,mode}))),
 {id:'deed-distant-slayer',f:'goblin',beat:'slayer',i:0,remote:true}];

function encounter({id,f,beat,i,mode,remote,before,reference}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {touchSaga,formNemesis,NEMESIS_RANKS,FACTIONS}=window.sagaReview;
 const {arenaStage,camera,originalCaption}=window.pairedCombat,r=__game.renderer,opt=__game.settings();
 const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText,reset=seedGlobalRandom(197923);
 const settings=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const firstRoll=(v,run)=>{const fn=Math.random;let first=true;Math.random=()=>{if(!first)return fn();first=false;return v;};try{return run();}finally{Math.random=fn;}};
 try{
  const w=makeSimWorld('warrior',2951),p=w.player;p.level=22;p.invulnerable=true;w.meta.xpNeeded=1e7;w.clientActionHook=()=>{};
  const zId=w.devMintTileset('meadow',0,16,{seed:773311});w.update(1/60);
  const z=w.zone,dest=z.exits.map(e=>e.to).find(to=>to!=='?'&&w.zoneMap[to])??'crossroads';
  const at=reference?.at??arenaStage(w),travel=beat==='survivor';
  w.actors=w.actors.filter(a=>a.team!=='enemy');
  p.pos=w.findFreeSpot(w.clampPos({x:at.x-(remote?230:58),y:at.y+12},24),p.radius);
  const observer={...p.pos};
  const defId=(FACTIONS[f]?.table??[]).map(row=>row.id).find(id=>{const a=w.createMonster(id,15,'enemy');return w.nemesisEligible(a);});
  check(defId,'no eligible faction combatant');
  if(mode==='sworn'){w.meta.modeId='immortal';w.meta.modeStage=0;}
  const saga=touchSaga(w.account,w.meta.name);
  let foe,rec;
  if(beat==='rank'){
   rec=formNemesis(saga,defId,f,'escaped',Math.random,{name:'Vesper Ash-Tooth'});rec.rank=i;
   const free=w.findFreeSpot.bind(w);
   try{w.findFreeSpot=(_pos,radius)=>free(at,radius);firstRoll(.001,()=>w.manifestNemeses(z));}finally{w.findFreeSpot=free;}
   foe=w.actors.find(a=>a.nemesis?.id===rec.id);check(foe,'missing remembered foe');
  }else{
   foe=w.createMonster(defId,15,'enemy');foe.pos=w.findFreeSpot(at,foe.radius);
   if(i%2){foe.name='Ash-Bound Vesper';}
   w.actors.push(foe);
  }
  foe.faction=f;
  const expected=travel?'scar':beat==='slayer'?'claim':i<NEMESIS_RANKS.length-1?'rise':'temper';
  const fxKey='world:'+({scar:'sagaScarBook',claim:'sagaFirstSeal',rise:'sagaRefit',temper:'sagaVictoryStitch'})[expected];
  const title={claim:'A new slayer takes an impression',scar:'A survivor remembers the crossing',rise:'A rival fits its new rank',temper:'One more victory at the highest rank'}[expected];
  const detail={claim:'The naming die presses the first mask into wax on the slayer’s own ribbon.',scar:'A torn strip bearing the survivor’s device is sewn into a book on the new ground.',rise:'The former mask gives way to the new silhouette as two brass fittings lock.',temper:'The Deathless mask holds its shape while a needle stitches a new victory into its ribbon.'}[expected];
  const captionSet=new Set(),cam=camera(w,r,before,480,300,false),tiles=[],frames=[];
  const birth=24,strike=makeSkillInstance(SKILLS.cleave,1);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.flashes=[];w.texts=[];w.notices=[];
  ctx.fillText=function(s,...args){captionSet.add(s);return fill.call(this,s,...args);};
  let caption='',original,observed=false,changedPixels=0,arrival=null,spotted=[];
  const expectedMask=['notch','tusk','horn','crown','shroud'];
  for(let step=0;step<=174;step++){
   const undo=seedGlobalRandom(391169+step);
   try{
    if(step===birth-4&&travel){
     w.resolveHit(p,strike,foe,.01,0,{physical:1},true);
     check(foe.grudgeMark&&!foe.dead,'no traded blow before leaving');
    }
    if(step===birth){
     if(travel){
      const scan=w.scanNemesisSurvivors.bind(w);
      w.scanNemesisSurvivors=()=>firstRoll(.001,scan);
      try{w.loadZone(dest,zId);}finally{w.scanNemesisSurvivors=scan;}
      arrival={...p.pos};rec=saga.nemeses[0];
      check(w.zone.id===dest&&rec?.marks.includes('escaped')&&rec.faction===f,'lost survivor');
      caption='Something you left alive will remember the name '+w.meta.name+'.';
     }else{
      p.invulnerable=false;
      const fall=w.recordNemesisFall.bind(w);
      w.recordNemesisFall=()=>firstRoll(.001,fall);
      try{for(let j=0;j<20&&!p.dead&&!w.gameOver&&!w.pendingRespawn;j++)w.resolveHit(foe,strike,p,1,0,{physical:p.maxLife()*500},true);}
      finally{w.recordNemesisFall=fall;}
      rec=saga.nemeses[0];
      check(rec?.slays===1&&saga.fallen===1&&(mode==='sworn'?w.pendingRespawn:w.gameOver),'native wipe missing');
      caption=beat==='rank'?foe.name+' RISES.':rec.name+', '+NEMESIS_RANKS[0].title+' will remember the name '+w.meta.name+'.';
      if(beat==='rank')check(rec.rank===Math.min(i+1,NEMESIS_RANKS.length-1),'incorrect promotion');
     }
    }
    w.update(1/60);
   }finally{undo();}
   if(step===birth){
    if(before)check((travel?w.notices:w.texts).some(v=>v.text===caption),'original absent '+caption+' '+w.texts.map(v=>v.text)+' '+w.notices.map(v=>v.text));
    else{
     const fx=w.flashes.filter(v=>v.fx===fxKey),packet=window.roadReview.roadSnapshot(w,1);
     const sign=fx[0]?.sagaDeed,crest={goblin:'hook',undead:'relic',gnoll:'fang',wild:'antler',sylvan:'leaf',beastkin:'horn',elemental:'facet',nightkin:'chalice',crusade:'pike'}[f];
     check(sign?.kind===expected&&sign.crest===crest&&packet.flashes.some(v=>v.fx===fxKey&&v.sagaDeed?.crest===crest),'missing deed or wrong device');
     check(sign.mask===expectedMask[rec.rank]&&(beat!=='rank'||sign.oldMask===expectedMask[i]),'wrong mask transition');
     check(fx.some(v=>v.arrivalActorId===(travel?p.id:foe.id)),'wrong bearer');
     if(remote)check(fx.some(v=>v.arrivalActorId===undefined&&Math.hypot(v.pos.x-p.pos.x,v.pos.y-p.pos.y)<55),'distant slayer gave no witness');
     if(!travel)check(w.lastSagaFall.sign.kind===expected,'epilogue lost the deed');
     const news=expected==='temper'?foe.name+' claims another victory.':caption;
     check(w.newsLog.some(n=>n.text===news)&&!w.texts.some(n=>n.text===caption)&&!w.notices.some(n=>n.text===caption),'history or combat channels');
     r.worldOnly=false;captionSet.clear();r.render(w);check(!captionSet.has(caption),'caption remains on HUD');observed=true;
    }
   }
   if(step%3)continue;
   const center=travel&&step>=birth?{x:p.pos.x-10,y:p.pos.y+7}:remote?{x:p.pos.x-9,y:p.pos.y+5}:{x:(foe.pos.x*2+p.pos.x)/3,y:(foe.pos.y*2+p.pos.y)/3};
   const span=travel&&step>=birth||remote?148:171;
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);
   const shot=()=>{const undo=seedGlobalRandom(3511+step);try{return cam.render(center,span);}finally{undo();}};
   captionSet.clear();const tile=shot();
   if(!before&&[39,54,72,93,111].includes(step)){
    const old=w.flashes;let control;
    try{w.flashes=old.filter(v=>v.fx!==fxKey);control=shot();}finally{w.flashes=old;}
    const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let count=0;
    for(let q=0;q<a.length;q+=4)if(Math.max(Math.abs(a[q]-b[q]),Math.abs(a[q+1]-b[q+1]),Math.abs(a[q+2]-b[q+2]))>20)count++;
    if(count>100)spotted.push(step);changedPixels=Math.max(changedPixels,count);
   }
   if(before&&caption&&(travel?w.notices:w.texts).some(n=>n.text===caption)&&w.screenFade<.85){
    const brush=tile.getContext('2d');brush.save();brush.globalAlpha*=1-w.screenFade;
    originalCaption(r,opt,w,tile,center,span,travel,caption,captionSet);brush.restore();
    if(!original&&captionSet.has(caption))original=cam.still('Original announcement',caption,tile);
   }
   if(!before&&caption)check(!captionSet.has(caption),'retired words in camera');
   tiles.push({tile});if([0,39,66,96,174].includes(step))frames.push(cam.still(({0:'Before',39:'First movement',66:'The impression',96:'Settling',174:'Aftermath'})[step],detail,tile));
  }
  check(before?original:observed&&spotted.length>=2&&!w.flashes.some(v=>v.fx===fxKey),'visual unreadable or never retired '+changedPixels+' '+spotted);
  if(!before&&mode==='sworn'){
   const rank=rec.rank,deeds=rec.deeds.length;
   for(let j=0;j<420&&w.pendingRespawn;j++)w.update(1/60);
   check(!w.pendingRespawn&&!p.dead&&w.zone.id!==z.id&&saga.nemeses.length===1&&rec.rank===rank&&rec.deeds.length===deeds,'forced return credited a second deed');
  }
  const pairing={at,observer,arrival,f,defId,beat,mode:mode??'mortal',birth};
  const motion=cam.pack(tiles,[{label:title,seconds:birth/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const line=travel?30351:beat==='rank'?30309:30315,sites=[{file:'src/engine/world.ts',line}];
  return {id,paired:true,pairing,motion,original,frames,defaultFrame:2,name:(beat==='rank'?NEMESIS_RANKS[i].title:(FACTIONS[f]?.name??f))+' · '+title+(mode==='sworn'?' · Sworn crossing':remote?' · distant witness':''),note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=settings;reset();}
}
// The Undying covenant transfers the party to sanctuary immediately. Exercise the actual
// epilogue on that path and capture the native DOM for the gallery's extra two steps.
function openCovenantCard({id,beat,i,f,before,negative=false}){
 const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview;
 const {touchSaga,formNemesis,FACTIONS}=window.sagaReview;
 const reset=seedGlobalRandom(702481),w=makeSimWorld('warrior',2951),ui=__game.ui,opt=__game.settings();
 const originals=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels];
 const check=(v,msg)=>{if(!v)throw Error(id+' epilogue '+msg);};
 try{
  w.devMintTileset('meadow',0,16,{seed:773311});const ground=w.zone.id;
  w.meta.modeId='immortal';w.meta.modeStage=1;w.meta.charId='recap-vessel';w.meta.name='Aster';
  w.account.roster.push({charId:w.meta.charId,modeId:'immortal',slot:11,classId:'warrior',name:'Aster',level:15,stage:1,savedAt:0});
  w.actors=w.actors.filter(a=>a.team!=='enemy');
  const p=w.player,saga=touchSaga(w.account,'Aster'),def=FACTIONS[f].table[0].id;
  const first=(v,run)=>{const old=Math.random;let used=false;Math.random=()=>{if(used)return old();used=true;return v;};try{return run();}finally{Math.random=old;}};
  let foe;
  if(beat==='rank'&&!negative){
    const rec=formNemesis(saga,def,f,'escaped',Math.random,{name:'Vesper Ash-Tooth'});rec.rank=i;
    first(.001,()=>w.manifestNemeses(w.zone));foe=w.actors.find(a=>a.nemesis?.id===rec.id);
  }else{foe=w.createMonster(def,16,'enemy');foe.faction=f;w.actors.push(foe);}
  check(foe,'no slayer');foe.pos=w.findFreeSpot({x:p.pos.x+30,y:p.pos.y},foe.radius);
  const fall=w.recordNemesisFall.bind(w),scan=w.scanNemesisSurvivors.bind(w);
  let fatalRecap;
  w.recordNemesisFall=()=>{fatalRecap=p.woundHistory?.recap;return first(negative?.999:.001,fall);};
  let scanned=false;w.scanNemesisSurvivors=(...args)=>{scanned=true;return first(.001,()=>scan(...args));};
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,before]));
  const strike=makeSkillInstance(SKILLS.cleave,1);
  for(let j=0;j<20&&!w.gameOver;j++)w.resolveHit(foe,strike,p,1,0,{physical:1e7},true);
  check(w.gameOver&&w.runEndReason==='fall'&&w.zone.id!==ground&&w.account.roster[0].fallen,'fall covenant failed');
  if(before){
    check(scanned,'original wipe failed to exercise the zone-leave scan');
  }else{
    check(!scanned&&saga.nemeses.length===(negative?0:1),'forced return credited an escape');
    const kind=beat==='rank'?(i===4?'temper':'rise'):'claim';
    check(negative?!w.lastSagaFall:w.lastSagaFall?.sign.kind===kind,'incorrect death impression');
  }
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  ui.showDeath({...w.fallReckoning,minted:0,renown:0,standing:null},()=>{});
  const root=document.querySelector('#death-screen'),title=root.querySelector('h1'),badge=root.querySelector('.saga-impression');
  check(!root.classList.contains('hidden')&&title?.textContent.includes('VESSEL FALLS'),'native epilogue not open');
  if(!before&&!negative){
    const a=badge?.getContext('2d')?.getImageData(0,0,badge.width,badge.height).data;
    check(a&&a.filter((v,k)=>k%4===3&&v>100).length>320&&badge.title===w.lastSagaFall.title,'empty epilogue badge');
    const title=w.lastSagaFall.title;
    check(fatalRecap,'fatal hit did not produce a wound report');
    for(const recap of [fatalRecap,undefined]){
      let continued=false;
      ui.showGuestDeath(recap,()=>{continued=true;},JSON.parse(JSON.stringify(w.lastSagaFall)));
      check(root.querySelector('.saga-impression')?.title===title,'guest recap lost impression');
      check(Boolean(root.querySelector('.recap-entry'))===Boolean(recap),'incorrect guest report access');
      root.querySelector('#reckon-btn').click();
      check(continued,'guest could not continue');
    }
    ui.showDeath({...w.fallReckoning,minted:0,renown:0,standing:null},()=>{});
  }else check(!badge,'unexpected epilogue badge');
  const heading=root.querySelector('h1').getBoundingClientRect(),box=root.getBoundingClientRect();
  const width=Math.min(Math.floor(box.width),window.innerWidth),height=Math.min(Math.round(width*300/480),Math.floor(box.height));
  const x=Math.max(0,Math.min(Math.floor(box.x),window.innerWidth-width));
  const y=Math.max(0,Math.min(Math.floor(heading.top-12),window.innerHeight-height));
  return{x,y,width,height};
 }finally{[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels]=originals;reset();}
}
async function appendEpilogues(win,base,selected,before,refresh){
 const ids=['deed-goblin-slayer','deed-dreaded-mortal','deed-deathless-mortal'];
 for(const c of selected.filter(c=>ids.includes(c.id))){
  refresh();
  const open=negative=>win.webContents.executeJavaScript('('+openCovenantCard.toString()+')('+JSON.stringify({...c,before,negative})+')');
  try{
   if(!before)await open(true);
   const rect=await open(false);
   // Chromium paints this surfaced panel on the next compositor turn.
   await new Promise(done=>setTimeout(done,150));
   const capture=await win.webContents.capturePage(rect), image=capture.resize({width:480}).toDataURL();
   if(capture.isEmpty())throw Error('Empty native epilogue capture');
   const gallery=path.join(base,'combat-popup-review'),priorPath=path.join(gallery,c.id+'.original.json');
   const prior=JSON.parse(fs.readFileSync(priorPath,'utf8'));
   const still={title:before?'Original Undying epilogue':'Revised Undying epilogue',
    cue:before?'The immediate covenant fall has already taken the slayer off screen.':'The earned impression survives the forced return and is inspectable on the appraisal.',image};
   if(before){prior.deedRecapBefore=still;fs.writeFileSync(priorPath,JSON.stringify(prior));}
   else{
    if(!prior.deedRecapBefore)throw Error('Missing original epilogue');
    const file=path.join(gallery,c.id+'.encounter.json'),report=JSON.parse(fs.readFileSync(file,'utf8'));
    report.frames=report.frames.filter(s=>!s.title.endsWith('Undying epilogue'));
    report.frames.push(prior.deedRecapBefore,still);delete report.deedRecapBefore;
    fs.writeFileSync(file,JSON.stringify(report));
   }
   console.log(c.id+' · native covenant epilogue checked');
  }finally{await win.webContents.executeJavaScript('__game.ui.hideAll()');}
 }
}

exports.inspectBatches=async(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id));
 const before=process.argv.includes('--deeds-before')||process.argv.includes('--deed-recaps-before');
 const recapOnly=process.argv.some(arg=>arg.startsWith('--deed-recaps-'));
 if(!selected.length)throw Error('No matching saga deed');
 if(!before)for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 if(!recapOnly)await batch.captureEncounters(win,base,refresh,before,selected,encounter);
 else await win.webContents.executeJavaScript("__game.hydrated().then(()=>{window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);})");
 await appendEpilogues(win,base,selected,before,refresh);
};
