const batch=require('./combat-popup-batch.cjs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
exports.entry=require('./odyssey-atlas-review.cjs').entry+`
import {WILDLIFE as arrivalWild,MONSTERS as arrivalMonsters} from './data/monsters';
import {sidezoneOf as arrivalPocket} from './data/sidezones';
import {clockWindowsHit as arrivalWindow} from './engine/occurrences';
import {DAY_LENGTH as arrivalDay} from './world/daynight';
window.arrivalCourse={wild:arrivalWild,defs:arrivalMonsters,pocket:arrivalPocket,clock:arrivalWindow,day:arrivalDay};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-arrival-reports',enforce:'pre',transform(source,id){
 const file=path.relative(root,id.split('?')[0]).split(path.sep).join('/');
 if(file==='src/data/occurrences.ts')return require('node:child_process').execFileSync('git',['-c','safe.directory='+root.split(path.sep).join('/'),'show','9cb3544183ddc0dfb97fc888fc02eccc41faa19f:'+file],{cwd:root,encoding:'utf8',windowsHide:true}).replace("  id: 'caldera_wake',\n","  id: 'caldera_wake', arrivalAnchorKind: 'kiln_maw',\n");
 if(file==='src/data/monsters.ts')return source.replace(/arrivalArt: '(hoarder|reedChorus|tableScamp)', /g,'');
 if(file==='src/engine/world.ts'){
  const original="this.text(vec(this.player.pos.x, this.player.pos.y - 60), \`${boss.name} emerges!\`, '#ff5050', 20);";
  const pair=/void rand\(-10,10\); \/\/ preserve the former floater's jitter draw\s+this\.fieldArrival\(o\.bossArrival\?\?'challenge'[^\n]+;/;
  if(!pair.test(source))throw Error('Original wave writer no longer matches');return source.replace(pair,original);
 }
}}]:[];
const cases=[
 {
  "id": "arrival-banshee",
  "form": "banshee",
  "name": "Warchanter · Banshee",
  "note": "Pale burial veils lift into shoulders around the singer. A broken breath travels outward.",
  "caption": "Banshee emerges!",
  "family": "waves",
  "line": 75269,
  "far": false
 },
 {
  "id": "arrival-banshee-bearing",
  "form": "banshee",
  "name": "Warchanter · Banshee · Distant bearing",
  "note": "The directional sign follows the arrival’s bearing while its source is outside the camera.",
  "caption": "Banshee emerges!",
  "family": "waves",
  "line": 75269,
  "far": true
 },
 {
  "id": "arrival-pit-lord",
  "form": "pitLord",
  "name": "The Pit · Fifth-wave lord",
  "note": "Two iron grates slide apart under the lord. Furnace light catches their teeth before the ashes settle.",
  "caption": "Lord of the Pit emerges!",
  "family": "waves",
  "line": 75269,
  "far": false
 },
 {
  "id": "arrival-pit-lord-bearing",
  "form": "pitLord",
  "name": "The Pit · Fifth-wave lord · Distant bearing",
  "note": "The directional sign follows the arrival’s bearing while its source is outside the camera.",
  "caption": "Lord of the Pit emerges!",
  "family": "waves",
  "line": 75269,
  "far": true
 },
 {
  "id": "arrival-hoarder",
  "form": "hoarder",
  "name": "Gilded Hoarder · Heavy purse",
  "note": "Coins tumble against a bulging leather purse and settle beside the gilded animal.",
  "caption": "a heavy jingling rings out: something gilded lumbers nearby…",
  "family": "wild",
  "line": 13275,
  "far": false
 },
 {
  "id": "arrival-hoarder-bearing",
  "form": "hoarder",
  "name": "Gilded Hoarder · Heavy purse · Distant bearing",
  "note": "The directional sign follows the arrival’s bearing while its source is outside the camera.",
  "caption": "a heavy jingling rings out: something gilded lumbers nearby…",
  "family": "wild",
  "line": 13275,
  "far": true
 },
 {
  "id": "arrival-reed-chorus",
  "form": "reedChorus",
  "name": "Garden · Reed chorus",
  "note": "A reed bends as paired throat sacs swell at the waterline. Two interrupted ripples slip away.",
  "caption": "something vast croaks at the water's edge…",
  "family": "wild",
  "line": 13275,
  "far": false
 },
 {
  "id": "arrival-reed-chorus-bearing",
  "form": "reedChorus",
  "name": "Garden · Reed chorus · Distant bearing",
  "note": "The directional sign follows the arrival’s bearing while its source is outside the camera.",
  "caption": "something vast croaks at the water's edge…",
  "family": "wild",
  "line": 13275,
  "far": true
 },
 {
  "id": "arrival-table-scamp",
  "form": "tableScamp",
  "name": "Butteland · Tabletop flicker",
  "note": "A small gold glint skips along the chipped lip of a high ledge, leaving paw marks.",
  "caption": "a golden flicker crosses the tabletops above…",
  "family": "wild",
  "line": 13275,
  "far": false
 },
 {
  "id": "arrival-table-scamp-bearing",
  "form": "tableScamp",
  "name": "Butteland · Tabletop flicker · Distant bearing",
  "note": "The directional sign follows the arrival’s bearing while its source is outside the camera.",
  "caption": "a golden flicker crosses the tabletops above…",
  "family": "wild",
  "line": 13275,
  "far": true
 },
 {
  "id": "arrival-listening-ground",
  "form": "listeningGround",
  "name": "Abyssal Fracture · The warning",
  "note": "Hairline cracks creep out from under the bait chest. Loose grit lifts at the leading edge.",
  "caption": "The ground trembles — something below hears your footsteps…",
  "family": "occ",
  "line": 75177,
  "far": false
 },
 {
  "id": "arrival-abyss-mouth",
  "form": "abyssMouth",
  "name": "Abyssal Fracture · The breach",
  "note": "Dark rock lips part along the scar. Hooked fingers catch the rim as the first abyssals spill out.",
  "caption": "The floor breaches — the Abyss answers!",
  "family": "occ",
  "line": 75177,
  "far": false
 },
 {
  "id": "arrival-caldera-sigh",
  "form": "calderaSigh",
  "name": "Caldera · Nightfall",
  "note": "The caldera exhales a fan of ember-lit ash above its throat as something stirs below.",
  "caption": "The mountain exhales. Deep below, something vast uncoils.",
  "family": "occ",
  "line": 75177,
  "far": false
 },
 {
  "id": "arrival-kiln-draw",
  "form": "kilnDraw",
  "name": "Caldera · Return to the kiln",
  "note": "Loose ash and embers curve into the standing kiln. The lower rim glows as the last sparks disappear.",
  "caption": "The kiln-throat breathes in long, waking draws.",
  "family": "occ",
  "line": 75177,
  "far": false
 },
 {
  "id": "arrival-waking-coils",
  "form": "wakingCoils",
  "name": "Kilnhoard · The walking Urnfather",
  "note": "Overlapping kiln scales uncurl along the Urnfather’s flank. Glowing seams dim in sequence.",
  "caption": "The coils are not where you left them. The Urnfather walks.",
  "family": "occ",
  "line": 75177,
  "far": false
 }
];
function encounter({id,form,far,family,name,note,caption,line,before,reference}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,originalCaption}=window.pairedCombat,course=window.arrivalCourse;
 const {QUESTS,START_ZONE,campaignPacket}=window.odysseyCourse;
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels],previous=r.drawFlash;
 const check=(v,msg)=>{if(!v)throw Error(id+' '+msg);},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const seed=17834,fx='world:fieldArrival_'+form,undo=seedGlobalRandom(seed);
 const subjectId=({banshee:'banshee',pitLord:'pit_lord',hoarder:'gilded_hoarder',tableScamp:'gilded_scamp',reedChorus:'reed_frog',wakingCoils:'urnfather'})[form];
 function rig(){
  const w=makeSimWorld('warrior',seed),p=w.player;p.invulnerable=true;p.sheet.setBase('detectability',0);w.meta.xpNeeded=1e8;
  let fire,source,site,mon,expectTier=0,verify=()=>{},center;
  const born=()=>w.actors.filter(a=>a.defId===subjectId&&!a.dead);
  const native=()=>w.updateObjective(.02);
  if(family==='waves'){
   w.loadZone(START_ZONE);
   if(form==='banshee'){const q=QUESTS.voc_warchanter_1;w.enrollOdysseyQuest(q,true);w.loadZone(w.activeQuests.find(row=>row.questId===q.id).zoneId);}
   else{const zid='review_pit_chamber';w.zoneMap[zid]=course.pocket('pit_entrance').mint({parent:w.zone,id:zid,seed:7234,playerLevel:8});w.loadZone(zid);}
   const target=w.zone.objective.bossEveryWaves;check(target===(form==='banshee'?2:5),'incorrect boss cadence');
   while(w.wave<target-1){if(w.waveActive){for(const a of w.countedEnemies())w.kill(a,false,p);native();}if(!w.waveActive)w.updateObjective(w.waveTimer+.02);}
   for(const a of w.countedEnemies())w.kill(a,false,p);native();check(!w.waveActive&&!born().length,'boss present early');
   fire=()=>{w.updateObjective(w.waveTimer+.02);check(w.wave===target,'wrong assault');mon=born()[0];source=mon?.pos;};
   verify=()=>check(born().length===1,'wave spawned another boss');
  }else if(family==='wild'){
   const needsLedge=form==='tableScamp',rows=Object.values(course.wild).flat(),row=rows.find(v=>v.announce===caption);
   check(row?.id===subjectId,'wrong wildlife row');
   const zid=w.devMintTileset(needsLedge?'needles':'meadow',0,9,{seed:6151});
   check(zid,'missing wildlife zone');w.zoneMap[zid].fauna=[];w.devTravelTo(zid);
   if(row.near&&!w.doodads.some(d=>!d.gone&&d.kind===row.near)){
    const at=w.findFreeSpot({x:p.pos.x+260,y:p.pos.y+160},30);w.doodads.push({kind:row.near,pos:at,radius:60});w.markDoodadsChanged();
   }
   const ids=new Set(born().map(a=>a.id));w.zone.fauna=[{...row,chance:1}];expectTier=row.tier??0;
   fire=()=>{w.spawnWildlife(w.zone);mon=born().find(a=>!ids.has(a.id));source=mon?.pos;};
   verify=()=>check(mon?.tier===expectTier&&(!row.near||w.doodads.some(d=>d.kind===row.near)),'wrong arrival floor or habitat');
  }else{
   const fracture=form==='listeningGround'||form==='abyssMouth',key=fracture?'abyssal_fracture':'caldera_wake',zid='arrival_review_'+key;
   const params={id:key,...(fracture?{}:{den:'kilnhoard'})};
   const zone={...w.zone,id:zid,name:fracture?'Fracture court':'Kilnhoard ring',level:8,seed:fracture?0x11ab7:0x77b2,
    size:{w:2600,h:2000},layout:[],exits:[],fauna:[],objective:{kind:'none'},packs:undefined,map:{x:0,y:0},layoutType:'massif',
    layoutParams:{massifCoverage:[.2,.26],massifSizeR:[210,300],massifMasses:[{kind:'ruincourt',weight:1,
    over:{shapes:[{shape:'court',weight:1}],tenants:[{kind:'occurrence',weight:1,params}]}}]}};
   w.zoneMap[zid]=zone;w.loadZone(zid);site=w.occs.find(s=>s.def?.id===key && (fracture||s.arrivalAnchor));check(site,'no minted ring');
   const ground={x:site.x,y:site.y};source=fracture?ground:{x:site.arrivalAnchor.x,y:site.arrivalAnchor.y};
   const checkMouth=()=>check(w.doodads.some(d=>d.kind==='kiln_maw'&&dist(d.pos,source)<1),'no physical kiln mouth at source');
   if(!fracture)checkMouth();
   if(fracture){
    p.pos=w.findFreeSpot({x:site.x+43,y:site.y+18},p.radius);
    const spec=site.def.trigger,warning=spec.sec*site.def.telegraph.fromFrac;
    w.updateOccurrences(warning-.2);check(!site.told&&site.state==='armed','early warning');
    if(form==='abyssMouth'){w.updateOccurrences(.3);check(site.told,'missing approach warning');}
    fire=()=>{w.updateOccurrences(form==='abyssMouth'?spec.sec:.3);};
    verify=()=>{check(site.told,'unwarned ground');if(form==='abyssMouth')check(site.state==='sprung'&&w.doodads.some(d=>d.kind==='abyssal_rent'&&dist(d.pos,ground)<4)&&w.actors.some(a=>a.tag==='occ_born'),'breach paid no hazard or enemies');};
   }else{
    const spring=()=>{const spec=site.def.trigger;let k=1;
     while(k<1000&&!course.clock(spec,site.seed,k*course.day,(k+1)*course.day))k++;
     check(k<1000,'no natural waking night');w.time=(k+1)*course.day;
     for(const s of w.occs)s.clockMark=w.time;site.clockMark=k*course.day;
     w.updateOccurrences(.02);check(site.state==='sprung','nightfall did not stir');
    };
    if(form==='calderaSigh')fire=spring;
    else{spring();w.loadZone(START_ZONE);
     if(form==='kilnDraw')fire=()=>{w.loadZone(zid);site=w.occs.find(s=>s.state==='sprung'&&s.x===ground.x&&s.y===ground.y);check(site?.arrivalAnchor,'no remembered kiln');source={x:site.arrivalAnchor.x,y:site.arrivalAnchor.y};checkMouth();};
     else{const den='arrival_review_kiln_den';w.zoneMap[den]=course.pocket('kiln_maw').mint({parent:zone,id:den,seed:0x77c3,playerLevel:8});
      fire=()=>{w.loadZone(den);mon=born()[0];check(mon?.aiAwakened,'resident did not wake on den entry');source=mon.pos;};}
    }
   }
  }
  const start=()=>{w.flashes=[];w.notices=[];w.texts=[];w.newsLog=[];};
  return {w,p,start,activate(){const s=seedGlobalRandom(form==='banshee'?18483:53655);try{fire();}finally{s();}
   check(source,'native event had no source');verify();
   return {at:{...source},actor:mon,floor:mon?.tier??0,hero:{...p.pos}};}};
 }
 try{
  const build=()=>{const s=seedGlobalRandom(seed);try{return rig();}finally{s();}};
  // Scout the source through the same seed before positioning the camera. No spawn is moved for its portrait.
  const scout=build();scout.start();const loc=scout.activate(), scene=build(),{w,p}=scene;scene.start();
  const span=far?198:form==='abyssMouth'?250:form==='listeningGround'||form==='calderaSigh'||form==='kilnDraw'?212:Math.max(150,55+(loc.actor?.radius??18)*5);
  const spawnSeat={pos:{...p.pos},tier:p.tier};
  const distantPond=far&&form==='reedChorus';
  const onSite=!far&&(family==='waves'||form==='tableScamp');
  const distantSeat=distantPond?w.findFreeSpot({x:loc.at.x<w.arena.w/2?w.arena.w-400:400,y:loc.at.y<w.arena.h/2?w.arena.h-400:400},p.radius):null;
  const spectator=onSite?(loc.floor?w.tierViews[loc.floor].snapToWalkable({x:loc.at.x+52,y:loc.at.y+9}):w.findFreeSpot({x:loc.at.x+57,y:loc.at.y+12},p.radius)):distantSeat;
  const observe=()=>{if(spectator){p.pos={...spectator};p.tier=loc.floor;}};
  observe();
  const focus=far?{...p.pos}:{x:loc.at.x,y:loc.at.y-4},cam=camera(w,r,before,480,300,before);
  r.worldOnly=true;r.directorCinematic=true;r.directorFocus=focus;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(f=>[f.id,before]));opt.noticeChannels=Object.fromEntries(['world','war','civic','events'].map(k=>[k,before]));
  const ink=new Set(),drawn=new Set(),notes=[],frames=[],tiles=[],birth=30,end=207;
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  r.drawFlash=function(f,...args){
   if(f.fx)drawn.add(f.fx);
   if(f.fx===fx+'_bearing'){
    const carrier=w.actorById(f.arrivalActorId);
    check(carrier&&!carrier.dead,'orphaned arrival bearing');
    const direction=Math.atan2(carrier.pos.y-p.pos.y,carrier.pos.x-p.pos.x);
    check(Math.abs(Math.sin((f.chartBearing-direction)/2))<.001&&Math.abs(dist(f.pos,p.pos)-p.radius-24)<.05,'misdirected player bearing');
   }
   return previous.call(this,f,...args);
  };
  const float=w.text.bind(w),notice=w.notice.bind(w);w.text=(at,s,...rest)=>{notes.push(s);return float(at,s,...rest);};
  w.notice=(s,...rest)=>{notes.push(s);return notice(s,...rest);};
  let original,event,seen=0;const probes=[];for(let j=0;j<8;j++)cam.render(focus,span);
  for(let i=0;i<=end;i++){
   const s=seedGlobalRandom(21000+i);
   try{
    if(i===birth){if(spectator){p.pos=spawnSeat.pos;p.tier=spawnSeat.tier;}event=scene.activate();observe();check(dist(event.at,loc.at)<.01,'scout drift '+JSON.stringify([event.at,loc.at]));
     const cues=w.flashes.filter(f=>f.fx===fx);
     if(before)check(notes.includes(caption),'original report missing '+JSON.stringify(notes.slice(-8)));
     else{check(cues.length===1&&!notes.includes(caption),'missing or duplicate replacement '+cues.length);
      check(w.newsLog.some(n=>n.text===caption),'journal lost event');const f=cues[0];
      check(dist(f.pos,event.at)<2&&f.arrivalActorId===event.actor?.id&&f.recoveryCueTier===event.floor,'wrong source');
      const wire=campaignPacket(w,1).flashes.find(v=>v.fx===fx);check(wire&&wire.arrivalActorId===f.arrivalActorId,'co-op missed origin');
     }
    }
    if(i>birth){w.clientActionHook=()=>{};w.update(1/60);}
   }finally{s();}
   if(i%3)continue;
   const draw=()=>{const u=seedGlobalRandom(3719+i);try{return cam.render(focus,span);}finally{u();}};
   ink.clear();drawn.clear();const shot=draw();
   if(before&&i>=birth){
    // The historic wave shout lived over the hero even when the encounter camera followed the boss.
    // Read it from that viewport through the native text painter.
    const reader=Object.create(r);const saved=w.texts.find(v=>v.text===caption);if(saved)reader.cam={x:saved.pos.x-r.canvas.width/r.zoom/2,y:saved.pos.y-r.canvas.height/r.zoom/2};
    originalCaption(reader,opt,w,shot,focus,span,family==='wild',caption,ink);if(!original&&ink.has(caption))original=cam.still('Original combat report',caption,shot);}
   if(!before){check(!notes.includes(caption)&&!ink.has(caption),'retired report printed');
    if([54,75,96,126].includes(i)){const expected=far?fx+'_bearing':fx;
     const shown=drawn.has(expected),all=w.flashes;let plain;try{w.flashes=all.filter(f=>f.fx!==fx);plain=draw();}finally{w.flashes=all;}
     const a=shot.getContext('2d').getImageData(0,0,480,300).data,b=plain.getContext('2d').getImageData(0,0,480,300).data;let count=0;
     for(let k=0;k<a.length;k+=4)if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>16)count++;
     probes.push([shown,count,event.actor?.dead,Math.round(dist(event.at,event.actor?.pos??event.at)),Array.from(drawn).filter(k=>k.includes("Arrival"))]);if(shown&&count>45)seen++;
    }}
   tiles.push({tile:shot});const title=({0:'Before the arrival',54:'First movement',96:'The source',126:'Settling',207:'Aftermath'})[i];
   if(title)frames.push(cam.still(title,note,shot));
  }
  check(before?original:seen>=3&&!w.flashes.some(f=>f.fx===fx),'legibility or expiry '+JSON.stringify([seen,Array.from(drawn).slice(-6),event.at,p.pos,event.floor,p.tier,probes]));
  const pairing={source:event.at,focus,span,caption,birth,floor:event.floor},motion=cam.pack(tiles,[{label:name,seconds:.5}]);
  if(before)return{id,paired:true,pairing,motion,original};
  const sites=[{file:'src/engine/world.ts',line}];
  return {id,name,note,paired:true,pairing,motion,frames,defaultFrame:2,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites};
 }finally{r.drawFlash=previous;ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels]=save;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
 const before=process.argv.includes('--field-arrivals-before'),filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(x=>!filter||filter.includes(x.id));if(!rows.length)throw Error('No arrival cases');
 return batch.captureEncounters(win,dir,refresh,before,rows,encounter);
};
