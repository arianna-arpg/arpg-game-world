// Record host-owned quest discoveries and objective receipts with the ordinary game renderer.
const batch=require('./combat-popup-batch.cjs'), prior=require('./odyssey-signals-review.cjs');
const fs=require('node:fs'),path=require('node:path');
// Replay the committed campaign's own notice writers while keeping the same
// surrounding combat, actor art, visibility and camera on both sides.
exports.buildPlugins=mode=>{
 if(!mode.endsWith('-before'))return [];
 const root=path.resolve(__dirname,'..'),source='src/engine/odyssey.ts';
 return [{name:'original-odyssey-announcements',enforce:'pre',load(id){
  if(path.relative(root,id).split(path.sep).join('/')!==source)return;
  return require('node:child_process').execFileSync('git',['-c','safe.directory='+root.split(path.sep).join('/'),
   'show','9cb3544183ddc0dfb97fc888fc02eccc41faa19f:'+source],{cwd:root,encoding:'utf8',windowsHide:true});
 }}];
};
exports.entry=prior.entry+`
import {odysseyFaction,ODYSSEY_SURVEY} from './data/odyssey';
import {applySnapshot as applyAtlasSnapshot} from './net/snapshot';
window.atlasCourse={odysseyFaction,ODYSSEY_SURVEY,applyAtlasSnapshot};`;
const cases=[
 {"id":"atlas-crossed-leads","key":"crossed-leads","mode":"crossed","f":"goblin","name":"Crossed leads · Goblin and Bandit","note":"Two credited field kills reveal different pursuits in quick succession. Their bearings share one chart."},
 {"id":"atlas-direct-victory","key":"direct-victory","mode":"victory","f":"undead","act":1,"direct":true,"name":"Nhal · discovered on the killing blow","note":"Identifying the Undead on the leader’s final blow pays the actual reward and presents the recovered fragment once."},
 {
  "id": "atlas-field-goblin",
  "key": "field-goblin",
  "mode": "field",
  "f": "goblin",
  "name": "Goblins · field intelligence",
  "note": "A credited faction kill reveals both pursuits. The map opens on the faction relic and traces the bearing to its operation."
 },
 {
  "id": "atlas-field-bandit",
  "key": "field-bandit",
  "mode": "field",
  "f": "bandit",
  "name": "Bandits · field intelligence",
  "note": "A credited faction kill reveals both pursuits. The map opens on the faction relic and traces the bearing to its operation."
 },
 {
  "id": "atlas-field-undead",
  "key": "field-undead",
  "mode": "field",
  "f": "undead",
  "name": "Undead · field intelligence",
  "note": "A credited faction kill reveals both pursuits. The map opens on the faction relic and traces the bearing to its operation."
 },
 {
  "id": "atlas-field-beastkin",
  "key": "field-beastkin",
  "mode": "field",
  "f": "beastkin",
  "name": "Beastkin · field intelligence",
  "note": "A credited faction kill reveals both pursuits. The map opens on the faction relic and traces the bearing to its operation."
 },
 {
  "id": "atlas-field-demon",
  "key": "field-demon",
  "mode": "field",
  "f": "demon",
  "name": "Demons · field intelligence",
  "note": "A credited faction kill reveals both pursuits. The map opens on the faction relic and traces the bearing to its operation."
 },
 {
  "id": "atlas-field-carven",
  "key": "field-carven",
  "mode": "field",
  "f": "carven",
  "name": "Carven · field intelligence",
  "note": "A credited faction kill reveals both pursuits. The map opens on the faction relic and traces the bearing to its operation."
 },
 {
  "id": "atlas-field-chitin",
  "key": "field-chitin",
  "mode": "field",
  "f": "chitin",
  "name": "Chitin · field intelligence",
  "note": "A credited faction kill reveals both pursuits. The map opens on the faction relic and traces the bearing to its operation."
 },
 {
  "id": "atlas-field-gnoll",
  "key": "field-gnoll",
  "mode": "field",
  "f": "gnoll",
  "name": "Gnolls · field intelligence",
  "note": "A credited faction kill reveals both pursuits. The map opens on the faction relic and traces the bearing to its operation."
 },
 {
  "id": "atlas-victory-goblin",
  "key": "victory-goblin",
  "mode": "victory",
  "f": "goblin",
  "act": 1,
  "name": "Grask · fragment 1 of 4",
  "note": "A notched siege stone splits along its glowing seam. Its fragment settles into the campaign compass."
 },
 {
  "id": "atlas-victory-bandit",
  "key": "victory-bandit",
  "mode": "victory",
  "f": "bandit",
  "act": 2,
  "name": "Veyra · fragment 2 of 4",
  "note": "The Road Sovereign’s ribbon loosens and the sealed orders unfold. Its fragment settles into the campaign compass."
 },
 {
  "id": "atlas-victory-undead",
  "key": "victory-undead",
  "mode": "victory",
  "f": "undead",
  "act": 3,
  "name": "Nhal · fragment 3 of 4",
  "note": "The processional bell swings once and its clapper falls free. Its fragment settles into the campaign compass."
 },
 {
  "id": "atlas-victory-beastkin",
  "key": "victory-beastkin",
  "mode": "victory",
  "f": "beastkin",
  "act": 4,
  "name": "Orun · fragment 4 of 4",
  "note": "The bindings on the tribute antler slip and its two tines separate. Its fragment settles into the campaign compass."
 },
 {
  "id": "atlas-victory-demon",
  "key": "victory-demon",
  "mode": "victory",
  "f": "demon",
  "act": 1,
  "name": "Azrath · fragment 1 of 4",
  "note": "The Regent’s crucible tips and a hot ember spills from the lip. Its fragment settles into the campaign compass."
 },
 {
  "id": "atlas-victory-carven",
  "key": "victory-carven",
  "mode": "victory",
  "f": "carven",
  "act": 2,
  "name": "The Root-Crowned Sovereign · fragment 2 of 4",
  "note": "The rings of a split heartwood burl part around its bright core. Its fragment settles into the campaign compass."
 },
 {
  "id": "atlas-victory-chitin",
  "key": "victory-chitin",
  "mode": "victory",
  "f": "chitin",
  "act": 3,
  "name": "The Amber Matriarch · fragment 3 of 4",
  "note": "Two facets of the Matriarch’s amber slide away from the inclusion. Its fragment settles into the campaign compass."
 },
 {
  "id": "atlas-victory-gnoll",
  "key": "victory-gnoll",
  "mode": "victory",
  "f": "gnoll",
  "act": 4,
  "name": "Rakh · fragment 4 of 4",
  "note": "The war horn dips and its last breath leaves the bell. Its fragment settles into the campaign compass."
 },
 {
  "id": "atlas-briefing-four",
  "key": "briefing-four",
  "mode": "briefing",
  "f": "goblin",
  "count": 4,
  "name": "Quartermaster · four fresh leads",
  "note": "One open map holds four faction seals. Each thread follows the map bearing to its operation."
 },
 {
  "id": "atlas-briefing-two",
  "key": "briefing-two",
  "mode": "briefing",
  "f": "goblin",
  "count": 2,
  "name": "Quartermaster · two remaining leads",
  "note": "Only newly learned factions mark the chart when the other two are already known."
 },
 {
  "id": "atlas-discovery",
  "key": "discovery",
  "mode": "explore",
  "f": "undead",
  "name": "Walking into the mustering crypt",
  "note": "Discovering the operation underfoot plants the Undead seal at the chart’s centre."
 },
 {
  "id": "atlas-survey",
  "key": "survey",
  "mode": "survey",
  "f": "goblin",
  "name": "Survey ground · the shared signal",
  "note": "Four recovered fragments lock around the survey lens. Its sights fold into alignment."
 }
];
function encounter({id,mode,f,act,count,direct,name,note,before,reference}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,arenaStage,originalCaption}=window.pairedCombat;
 const {newOdyssey,ODYSSEY_CFG:C,odysseyQuestId,QUESTS,START_ZONE,campaignPacket}=window.odysseyCourse;
 const {odysseyFaction,ODYSSEY_SURVEY}=window.atlasCourse;
 const check=(v,msg)=>{if(!v)throw Error(id+' '+msg)};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels],undo=seedGlobalRandom(39761);
 try{
  const w=makeSimWorld('warrior',39761),p=w.player,o=w.odyssey,def=odysseyFaction(f);
  w.loadZone(START_ZONE);
  const s=o.state=newOdyssey(39761,{});
  s.initialized=true;s.roster=[...new Set([f,'goblin','bandit','undead','carven'])].slice(0,4);
  const victory=mode==='victory',survey=mode==='survey',complete=victory||survey;
  s.defeated=survey?[...s.roster]:victory?s.roster.filter(x=>x!==f).slice(0,act-1):[];
  s.leads=complete?[...s.roster]:mode==='briefing'?s.roster.slice(count):s.roster.filter(x=>x!==f);
  s.nextScoutAt=s.nextSiegeAt=1e7;p.level=34;p.invulnerable=true;w.meta.xpNeeded=1e9;
  const simOnly=()=>{};w.clientActionHook=simOnly;
  for(const group of s.roster)for(const step of ['operation','leader'])
   w.enrollOdysseyQuest(QUESTS[odysseyQuestId(group,step)],s.leads.includes(group));
  const quest=survey?ODYSSEY_SURVEY:odysseyQuestId(f,victory?'leader':'operation');
  if(survey)w.enrollOdysseyQuest(QUESTS[quest],true);
  if(mode==='crossed')s.leads=s.roster.filter(x=>x!==f&&x!=='bandit');
  if(direct){s.leads=s.leads.filter(x=>x!==f);s.kills[f]=C.leadsFromKills-1;}
  let victim,firstScout,others=[];
  if(complete||mode==='explore'){
   w.loadZone('quest_'+quest);
   const foes=w.actors.filter(a=>a.team==='enemy'&&!a.dead&&!a.invulnerable);
   if(victory){
    victim=foes.find(a=>a.defId===def.leader);
    if(!victim)victim=foes.find(a=>a.name===def.leaderName);
    check(victim,'real leader missing: '+foes.map(a=>a.name));others=direct?[]:foes.filter(a=>a!==victim);
    p.pos=w.findFreeSpot({x:victim.pos.x-38,y:victim.pos.y+16},p.radius);
   }else if(survey){others=foes;check(others.length,'no survey defenders');}
  }else if(mode==='field'||mode==='crossed'){
   check(w.devMintTileset(def.tileset,0,15,{seed:6709}),'missing field');
   const at=arenaStage(w);p.pos=at;
   victim=w.createMonster(def.escort,20,'enemy');victim.pos=w.findFreeSpot({x:at.x+30,y:at.y+14},victim.radius);
   w.actors.push(victim);s.kills[f]=C.leadsFromKills-1;
   if(mode==='crossed'){
    firstScout=w.createMonster(odysseyFaction('bandit').escort,20,'enemy');firstScout.pos={x:at.x-24,y:at.y+10};
    w.actors.push(firstScout);s.kills.bandit=C.leadsFromKills-1;
   }
  }
  p.invulnerable=true;
  const reader=mode==='briefing'?s.roster.filter(x=>!s.leads.includes(x)):mode==='crossed'?['bandit',f]:[f];
  const captures=[],notify=w.notice.bind(w);
  w.notice=(...args)=>{captures.push(args[0]);return notify(...args);};
  w.flashes=[];w.texts=[];w.notices=[];w.newsLog=[];
  const prefix=survey?'The signal is charted.':victory?def.leaderName+' falls.':def.name+': '+def.operation+' to remove';
  const cam=camera(w,r,before,480,300,before),tiles=[],frames=[],ink=new Set(),focus={x:p.pos.x+16,y:p.pos.y-8};
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  r.worldOnly=true;r.directorCinematic=true;
  ctx.fillText=function(line,...args){ink.add(line);return fill.call(this,line,...args)};
  const birth=18,end=204,points=w.meta.vocationPoints,priorLeads=s.leads.length,phase=survey?'survey':victory?'victory':'lead';
  let original,caption,visible=0,related=[];
  function trigger(){
   if(complete){
    w.clientActionHook=undefined;
    for(const a of others)if(!a.dead)w.kill(a,false,p);
    if(victim&&!victim.dead)w.kill(victim,false,p);
    w.update(1/60);w.clientActionHook=simOnly;
    check(w.completedQuests.has(quest)&&w.completedObjectives.has('quest_'+quest),'missing real objective receipt');
    if(victory)check(s.defeated.length===act&&s.defeated.includes(f)&&w.meta.vocationPoints===points+C.pointsPerLeader,'wrong leader reward or act');
    else check(s.surveyDone,'survey not charted');
   }else{
    if(mode==='field'||mode==='crossed')w.kill(victim,false,p);
    else if(mode==='briefing')o.localLeads();
    else {w.clientActionHook=undefined;o.update();w.clientActionHook=simOnly;}
    check(s.leads.length===priorLeads+reader.length,'unexpected leads: '+s.leads);
    for(const group of reader)for(const step of ['operation','leader'])
     check(w.activeQuests.some(q=>q.questId===odysseyQuestId(group,step)&&q.directionsKnown),'missing bearing');
   }
  }
  // Settle roofs and sight from this exact viewpoint before the clip starts.
  r.setBaseZoom(2);r.directorFocus=focus;
  for(let tick=0;tick<18;tick++){w.time+=.05;r.render(w);}
  for(let i=0;i<=end;i++){
   const reset=seedGlobalRandom(8553+i);try{if(i===3&&firstScout)w.kill(firstScout,false,p);if(i===birth)trigger();w.update(1/60);}finally{reset();}
   const row=w.notices.find(n=>n.text.startsWith(prefix));
   const cue=w.flashes.find(v=>v.fx==='world:odyssey_atlas'&&v.arrivalActorId===p.id);
   if(i===birth){
    if(before){
     check(row,'original caption missing: '+captures.join(' / '));caption=row.text;
     related=captures.filter(v=>v!==caption&&(v.includes(' to remove the leader')||v===def.clue||v.startsWith('Four fragments')||v.startsWith('Act ')||v.startsWith('Quest complete:')||v.startsWith('Quest: Trace the shared signal')||v.startsWith('Bandits press')));
    }else{
     caption=reference.caption;related=reference.related;
     check(!captures.some(x=>x===caption||related.includes(x)),'old caption emitted');
     check(cue?.odysseyAtlas?.kind===phase&&w.flashes.filter(v=>v.odysseyAtlas&&v.arrivalActorId===p.id).length===1,'missing or overlapping atlas');
     const marks=cue.odysseyAtlas.marks,expected=complete?s.defeated:reader;
     check(marks.length===expected.length&&marks.every((m,j)=>m.relic===odysseyFaction(expected[j]).campaignRelic),'wrong faction marks');
     if(!complete)for(let j=0;j<marks.length;j++){
      const target=w.zoneMap['quest_'+odysseyQuestId(reader[j],'operation')].map,here=w.zone.map;
      const bearing=target.x===here.x&&target.y===here.y?undefined:Math.atan2(target.y-here.y,target.x-here.x);
      check(marks[j].bearing===bearing&&marks[j].atSite===(w.zone.id==='quest_'+odysseyQuestId(reader[j],'operation')),'wrong world-map direction or arrival mark');
     }
     if(victory)check(!!cue.odysseyAtlas.claims===related.some(v=>v.startsWith('Bandits press')),'wrong road pressure');
     const packet=campaignPacket(w,1);
     if(direct||mode==='crossed'){
      const copy=makeSimWorld('warrior',39761);window.atlasCourse.applyAtlasSnapshot(copy,packet);
      const replicated=copy.flashes.find(v=>v.odysseyAtlas?.kind===phase);
      check(JSON.stringify(replicated?.odysseyAtlas)===JSON.stringify(cue.odysseyAtlas),'guest lost receipt on snapshot application');
     }
     if(victory){
      check(o.clues().some(v=>v.includes(def.clue))&&caption.includes(o.leaderRewardText()),'journal lacks recovered clue or reward');
      if(act===4){const ground=w.zoneMap['quest_'+ODYSSEY_SURVEY];check(ground&&cue.odysseyAtlas.surveyBearing===Math.atan2(ground.map.y-w.zone.map.y,ground.map.x-w.zone.map.x),'false survey direction');}
     }
     const guest=packet.flashes.find(v=>v.fx===cue.fx&&v.arrivalActorId===p.id);
     check(JSON.stringify(guest?.odysseyAtlas)===JSON.stringify(cue.odysseyAtlas),'guest lost artwork');
     r.worldOnly=false;ink.clear();r.render(w);check(!ink.has(caption)&&!related.some(v=>ink.has(v)),'retired caption painted');r.worldOnly=true;
    }
   }
   if(!before)check(!row&&!captures.includes(caption),'old popup remained');
   if(i%3)continue;
   const span=188;r.setBaseZoom(2);
   const draw=()=>{const back=seedGlobalRandom(5501+i);try{return cam.render(focus,span);}finally{back();}};
   ink.clear();const shot=draw();
   if(before&&row){
    originalCaption(r,opt,w,shot,focus,span,true,row.text,ink);
    if(!original&&ink.has(row.text))original=cam.still('Original announcement',row.text,shot);
   }
   if(!before&&cue&&[42,69,93,120,144].includes(i)){
    const all=w.flashes;let control;try{w.flashes=all.filter(v=>v!==cue);control=draw();}finally{w.flashes=all;}
    const px=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=px(shot),b=px(control);let n=0;
    for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
    if(n>100)visible++;
   }
   tiles.push({tile:shot});const title=({0:'Before',42:'Opening',75:'The relic',129:'Bearing',204:'Aftermath'})[i];
   if(title)frames.push(cam.still(title,note,shot));
  }
  check(before?original:visible>=4&&!w.flashes.some(v=>v.odysseyAtlas),'obscured or unexpired: '+visible);
  const pairing={caption,related,focus},motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
  if(before)return{id,paired:true,original,pairing,motion};
  const lines=survey?[133]:victory?[155,156,act===4?161:162]:[121];
  if(related.some(v=>v.startsWith('Bandits press')))lines.push(186);
  const sites=lines.map(line=>({file:'src/engine/odyssey.ts',line}));
  if(direct&&related.some(v=>v.includes(' to remove the leader')))sites.push({file:'src/engine/odyssey.ts',line:121});
  if(complete)sites.push({file:'src/engine/world.ts',line:31205});
  if(related.some(v=>v.startsWith('Quest: Trace the shared signal')))sites.push({file:'src/engine/world.ts',line:31022});
  return{id,paired:true,name,note,previousCaption:caption,relatedCaptions:related,archiveOwner:id,archiveSites:sites,recordedAt:sites,pairing,motion,frames,defaultFrame:2};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const before=process.argv.includes('--odyssey-atlas-before'),filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(row=>!filter||filter.includes(row.id));if(!selected.length)throw Error('No matching atlas case');
 if(!before)for(const row of selected)row.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',row.id+'.original.json'),'utf8')).pairing;
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};