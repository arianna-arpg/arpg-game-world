// Matched native field clears. Restore just the original quest definitions for the caption reel.
const path=require('node:path'),fs=require('node:fs'),batch=require('./combat-popup-batch.cjs');
const course=require('./odyssey-atlas-review.cjs');
exports.entry=course.entry;
exports.buildPlugins=mode=>{
 if(!mode.endsWith('-before'))return [];
 const original=new Set(['src/quests/defs.ts','src/quests/revenge.ts','src/quests/reliquary.ts','src/data/oracle.ts']);
 const root=path.resolve(__dirname,'..');
 return [{name:'original-field-objective-notices',enforce:'pre',load(id){
  const rel=path.relative(root,id).split(path.sep).join('/');if(!original.has(rel))return;
  return require('node:child_process').execFileSync('git',['-c','safe.directory='+root.split(path.sep).join('/'),'show','9cb3544183ddc0dfb97fc888fc02eccc41faa19f:'+rel],{cwd:root,encoding:'utf8',windowsHide:true});
 }}];
};
const factions=[
  ["goblin","Goblinkin","ratchet","the teeth of a siege ratchet"],
  ["undead","Undead","fetters","a pair of grave shackles"],
  ["beastkin","Horned tribes","rawhide","a rawhide hitch between horn toggles"],
  ["demon","Pit legion","brand","an iron brand and its ember seam"],
  ["carven","Carven","briar","a thorned knot of living wood"],
  ["chitin","Brood","husk","the ribs of a silk-lined chrysalis"],
  ["gnoll","Gnolls","jaw","a hinged jawbone snare"]
];
const stages=[
  ['trail','revenge_cull_','the road to camp',mark=>"The trail points toward the commander's actual camp, marked by "+mark+'.'],
  ['release','revenge_commander_','the Oracle unbound',mark=>'The Oracle breaks free of '+mark+'. The standing stones mark where to meet again.'],
  ['memory','oracle_commander_','a Memory to claim',mark=>'An echo of '+mark+' flows into an empty Memory setting at the standing stones. The reward awaits a choice in town.'],
];
const handoffs=[
  ["gravecall","undead_south_l5","Gravecaller · the last toll","The last bell falls silent as its rope unravels. The Quartermaster’s timber cottage comes into view."],
  ["keepsakes","relic_east_l8","Shrine · recovered keepsakes","Three unclaimed charms rise from the open case. The Oracle’s standing stones mark where to choose one."],
  ["depths","relic_depths_l8","Guarded depths · the last echo","A sounding weight reaches the bottom of the shaft. As its echoes die, the Quartermaster’s cottage comes into view."],
  ["unmade","unmade_l20","The Unmade · time released","The hourglass parts and releases its grains. The open door of the Quartermaster’s cottage marks the return."]
];
const cases=stages.flatMap(([mode,questPrefix,title,describe])=>factions.map(([f,faction,device,mark])=>({
  id:'oracle-'+mode+'-'+f,mode,f,device,qid:questPrefix+f,name:faction+' · '+title,note:describe(mark),
})));
cases.push(...handoffs.map(([device,qid,name,note])=>({id:'oracle-handoff-'+device,mode:'handoff',device,qid,name,note})));
cases.push({...cases.find(row=>row.id==='oracle-release-goblin'),id:'oracle-release-distant',distant:true,
  name:'Oracle rescue · beyond the gate',note:'From outside the clearing, a broken ratchet points back toward the freed captive.'});
function encounter({id,mode,f,device,qid,name,note,distant,before,reference}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,originalCaption}=window.pairedCombat;
 const {QUESTS,START_ZONE,campaignPacket}=window.odysseyCourse;
 const check=(test,msg)=>{if(!test)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels],undo=seedGlobalRandom(56431);
 try{
  const w=makeSimWorld('warrior',56431),p=w.player,q=QUESTS[qid],release=mode==='release',trail=mode==='trail';
  w.account.ledger={['tutorial_faction:'+(f??'goblin')]:1};
  if(mode==='memory'||device==='keepsakes')w.account.ledger.oracle_rescued=1;
  w.loadZone(START_ZONE);w.odyssey.update();
  if(!w.activeQuests.some(a=>a.questId===qid))w.enrollOdysseyQuest(q,true);
  const aq=w.activeQuests.find(a=>a.questId===qid);
  check(aq&&!aq.fieldDone,'missing field objective');
  w.loadZone(aq.zoneId);p.invulnerable=true;w.meta.xpNeeded=1e8;w.questRescues.update();
  const captive=w.actors.find(a=>a.tag==='quest_rescue:'+qid&&!a.dead);
  if(release)check(captive&&captive.look===q.rescue.captiveLook,'oracle was not bound');
  if(release&&!before){check(captive.questBinding===device,'wrong restraint');check(campaignPacket(w,1).actors.find(a=>a.id===captive.id)?.questBinding===device,'missing network restraint');}
  if(mode==='memory')check(!captive&&!q.rescue,'settled Oracle was recaptured');
  const enemies=w.actors.filter(a=>a.team==='enemy'&&!a.dead&&!a.invulnerable);
  const boss=w.zone.objective.kind==='boss'?enemies.find(a=>a.defId===w.zone.objective.id):undefined;
  if(w.zone.objective.kind==='boss')check(boss,'missing real boss');
  check(enemies.length,'no defenders');
  const at=captive?.pos??boss?.pos??p.pos;
  if(distant){
   const corners=[{x:135,y:145},{x:w.arena.w-135,y:145},{x:135,y:w.arena.h-145},{x:w.arena.w-135,y:w.arena.h-145}];
   const far=corners.sort((a,b)=>Math.hypot(b.x-at.x,b.y-at.y)-Math.hypot(a.x-at.x,a.y-at.y))[0];
   p.pos=w.findFreeSpot(far,p.radius);check(Math.hypot(p.pos.x-at.x,p.pos.y-at.y)>530,'no distant view');
  }else if(mode==='memory'||(release&&f==='chitin')){
   // The observer needs a line of sight and a clear place to stand after the kill.
   // An idle hero on a gate or a harvest node can leave or pause the encounter.
   const obstacles=[...w.exits.map(e=>e.pos),...w.harvestNodes.map(n=>n.pos),...w.doodads.filter(d=>!d.gone).map(d=>d.pos)];
   let best;
   for(const reach of (release?[40,50,62]:[85,100,115]))for(let j=0;j<24;j++){
    const angle=j*Math.PI/12,spot=w.findFreeSpot({x:at.x+reach*Math.cos(angle),y:at.y+reach*Math.sin(angle)},p.radius);
    if(Math.hypot(spot.x-at.x,spot.y-at.y)>reach+15||!w.lineOfSight(spot,at,p.tier,p.tier))continue;
    const clearance=Math.min(150,...obstacles.map(v=>Math.hypot(v.x-spot.x,v.y-spot.y)),
      ...enemies.map(e=>Math.hypot(e.pos.x-spot.x,e.pos.y-spot.y)-e.radius));
    if(!best||clearance>best.clearance)best={spot,clearance};
   }
   check(best,'no clear sightline');p.pos=best.spot;
  }else if(captive||boss)p.pos=w.findFreeSpot({x:at.x-31,y:at.y+21},p.radius);
  const focus=release&&!distant?{...captive.pos}:{x:p.pos.x+(mode==='trail'?-13:6),y:p.pos.y-9};
  const simOnly=()=>{};w.clientActionHook=simOnly;w.notices=[];w.newsLog=[];w.flashes=[];w.texts=[];
  r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);r.directorFocus=focus;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  const cam=camera(w,r,before,480,300,before),ink=new Set(),tiles=[],frames=[],captured=[];
  ctx.fillText=function(text,...args){ink.add(text);return fill.call(this,text,...args);};
  const notice=w.notice.bind(w);w.notice=(text,...args)=>{captured.push(text);return notice(text,...args);};
  const caption=release?q.rescue.message:trail?'Quest complete: '+q.offerLabel+'!':q.turnIn.prompt;
  const related=release?[q.turnIn.prompt]:[];
  const fx='world:questField_'+mode+'_'+device,birth=18,end=195;
  let original,visible=0;const samples=[];
  for(let k=0;k<18;k++){w.time+=.05;r.render(w);}
  function clear(){
   w.clientActionHook=undefined;
   for(const a of boss?[boss]:enemies)if(!a.dead)w.kill(a,false,p);
   w.update(1/60);w.questRescues.update();w.clientActionHook=simOnly;
   check(w.completedObjectives.has(aq.zoneId),'real objective did not clear');
   if(trail){
    check(w.completedQuests.has(qid)&&w.ledger['revenge_trail:'+f]>0,'trail reward missing');
    check(w.activeQuests.find(a=>a.questId==='revenge_commander_'+f)?.directionsKnown,'commander bearing not revealed');
   }else check(aq.fieldDone&&!w.completedQuests.has(qid),'turn-in paid out early');
   if(release)check(w.ledger.oracle_rescued&&w.account.ledger.oracle_rescued&&captive.look===q.rescue.freeLook,'rescue receipt or unbinding missing');
   if(mode==='memory')check(!w.ledger.oracle_rescued&&!w.ledger.oracle_commander_done,'Memory paid in field');
  }
  for(let i=0;i<=end;i++){
   const back=seedGlobalRandom(6602+i);try{if(i===birth)clear();w.update(1/60);}finally{back();}
   const row=w.notices.find(n=>n.text===caption),cue=w.flashes.find(v=>v.fx===fx);
   if(i===birth){
    if(before)check(row&&related.every(c=>captured.includes(c)),'original popups missing: '+captured.join(' | '));
    else{
     check(caption===reference.caption&&cue,'no native cue');
     check(cue.arrivalActorId===(release?captive:p).id,'signal on wrong body');
     if(trail){
      const home=w.zoneMap['quest_revenge_commander_'+f].map,here=w.zone.map;
      check(cue.chartBearing===Math.atan2(home.y-here.y,home.x-here.x),'false map bearing');
     }
     check(w.flashes.filter(v=>v.fx===fx).length===1,'doubled transition');
     const packet=campaignPacket(w,1),wire=packet.flashes.find(v=>v.fx===fx);
     check(wire&&wire.arrivalActorId===cue.arrivalActorId&&wire.chartBearing===cue.chartBearing,'lost guest anchor or direction');
     if(release)check(!captive.questBinding&&!packet.actors.find(a=>a.id===captive.id)?.questBinding,'restraint persisted on release');
     if(distant){
      const guest=makeSimWorld('warrior',56431);window.atlasCourse.applyAtlasSnapshot(guest,packet);
      const copy=guest.flashes.find(v=>v.fx===fx),body=guest.actors.find(a=>a.id===copy?.arrivalActorId);
      check(body?.defId===captive.defId&&body.look===q.rescue.freeLook&&!body.questBinding,'guest rescue lost its freed body');
     }
     r.worldOnly=false;ink.clear();r.render(w);check(![caption,...related].some(t=>ink.has(t)),'old HUD prompt');r.worldOnly=true;
    }
   }
   if(!before&&i>birth)check(aq.zoneId===w.zone.id,'observer travelled to '+w.zone.id+' at tick '+i);
   if(!before)check(![caption,...related].some(t=>captured.includes(t)),'old popup emitted');
   if(i%3)continue;
   const draw=()=>{const back=seedGlobalRandom(701+i);try{return cam.render(focus,release&&!distant?167:182);}finally{back();}};
   ink.clear();const shot=draw();
   if(before&&row){
    originalCaption(r,opt,w,shot,focus,182,true,row.text,ink);
    for(const [index,text] of related.entries())if(w.notices.some(n=>n.text===text)){
     const strip=document.createElement('canvas');strip.width=480;strip.height=28;
     originalCaption(r,opt,w,strip,focus,182,true,text,ink);
     shot.getContext('2d').drawImage(strip,0,27*(index+1));
    }
    if(!original&&ink.has(caption))original=cam.still('Original announcement',caption,shot);
   }
   if(!before&&cue&&[39,63,90,111,135].includes(i)){
    const all=w.flashes;let plain;try{w.flashes=all.filter(v=>v!==cue);plain=draw();}finally{w.flashes=all;}
    const px=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=px(shot),b=px(plain);let changed=0;
    for(let k=0;k<a.length;k+=4)if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>18)changed++;
    samples.push([i,changed,Math.round(cue.life*100),Math.round(p.pos.x-focus.x),Math.round(p.pos.y-focus.y),w.zone.id]);if(changed>75)visible++;
   }
   tiles.push({tile:shot});const title=({0:'Before',39:'Onset',72:'The transition',120:'Outcome',195:'Aftermath'})[i];
   if(title)frames.push(cam.still(title,note,shot));
  }
  check(before?original:visible>=4&&!w.flashes.some(v=>v.fx===fx),'signal obscured or unexpired: '+JSON.stringify({visible,samples,remaining:w.flashes.find(v=>v.fx===fx)?.life,scene:w.scene?.id,holds:w.timeflow.holds.map(v=>v.id),zone:w.zone.id,gameOver:w.gameOver}));
  const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]),pairing={caption,related,focus};
  if(before)return {id,paired:true,original,pairing,motion};
  const sites=[{file:'src/engine/world.ts',line:trail?31205:31065}];
  if(release)sites.push({file:'src/engine/questRescues.ts',line:44},{file:'src/quests/revenge.ts',line:102});
  if(mode==='memory')sites.push({file:'src/quests/revenge.ts',line:121});
  if(mode==='handoff')sites.push(device==='keepsakes'?{file:'src/quests/reliquary.ts',line:48}:{file:'src/quests/defs.ts',line:({gravecall:46,depths:70,unmade:100})[device]});
  return{id,paired:true,name,note,previousCaption:caption,relatedCaptions:related,archiveOwner:id,archiveSites:sites,recordedAt:sites,pairing,motion,frames,defaultFrame:2};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const before=process.argv.includes('--oracle-fields-before'),filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(row=>!filter||filter.includes(row.id));if(!selected.length)throw Error('No matching Oracle field case');
 if(!before)for(const row of selected)row.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',row.id+'.original.json'),'utf8')).pairing;
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
