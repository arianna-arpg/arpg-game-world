// Both cameras replay native field materialization or lethal hits on the same clock.
const fs=require('node:fs'),path=require('node:path');
const batch=require('./combat-popup-batch.cjs'),shared=require('./saga-review.cjs');
exports.buildPlugins=shared.buildPlugins;
exports.entry=shared.entry+`
import {traitsOf as omenTraits} from './world/traits';
import {TILESETS as omenTilesets} from './data/tilesets';
import {WARLORD_OF} from './world/warlord';
import {RESERVED_KIN} from './data/monsters';
import {UNSEALING} from './packages/defs/unsealing';
import {CONCLAVE} from './packages/defs/conclave';
import {applySnapshot as receive} from './net/snapshot';
window.omenReview={omenTraits,omenTilesets,WARLORD_OF,RESERVED_KIN,UNSEALING,CONCLAVE,receive};`;
const cases=[
 {
  "id": "omen-goblin-sceptre",
  "beat": "sceptre",
  "family": "goblin"
 },
 {
  "id": "omen-gnoll-sceptre",
  "beat": "sceptre",
  "family": "gnoll"
 },
 {
  "id": "omen-sylvan-sceptre",
  "beat": "sceptre",
  "family": "sylvan"
 },
 {
  "id": "omen-undead-sceptre",
  "beat": "sceptre",
  "family": "undead"
 },
 {
  "id": "omen-elemental-sceptre",
  "beat": "sceptre",
  "family": "elemental"
 },
 {
  "id": "omen-wild-sceptre",
  "beat": "sceptre",
  "family": "wild"
 },
 {
  "id": "omen-demon-sceptre",
  "beat": "sceptre",
  "family": "demon"
 },
 {
  "id": "omen-beastkin-sceptre",
  "beat": "sceptre",
  "family": "beastkin"
 },
 {
  "id": "omen-flesh-sceptre",
  "beat": "sceptre",
  "family": "flesh"
 },
 {
  "id": "omen-fungal-sceptre",
  "beat": "sceptre",
  "family": "fungal"
 },
 {
  "id": "omen-nightkin-sceptre",
  "beat": "sceptre",
  "family": "nightkin"
 },
 {
  "id": "omen-carven-sceptre",
  "beat": "sceptre",
  "family": "carven"
 },
 {
  "id": "omen-emberkin-sceptre",
  "beat": "sceptre",
  "family": "emberkin"
 },
 {
  "id": "omen-junglekin-sceptre",
  "beat": "sceptre",
  "family": "junglekin"
 },
 {
  "id": "omen-sirocco-sceptre",
  "beat": "sceptre",
  "family": "sirocco"
 },
 {
  "id": "omen-rimebound-sceptre",
  "beat": "sceptre",
  "family": "rimebound"
 },
 {
  "id": "omen-coilborn-sceptre",
  "beat": "sceptre",
  "family": "coilborn"
 },
 {
  "id": "omen-crowned-sceptre",
  "beat": "sceptre",
  "family": "gnoll",
  "crowned": true
 },
 {
  "id": "omen-chattel-sceptre",
  "beat": "sceptre",
  "family": "chattel"
 },
 {
  "id": "omen-rival-regicide",
  "beat": "sceptre",
  "family": "goblin",
  "rival": true
 },
 {
  "id": "omen-distant-regicide",
  "beat": "sceptre",
  "family": "undead",
  "rival": true,
  "far": true
 },
 {
  "id": "omen-broodmother-humming",
  "beat": "brood",
  "body": "broodmother"
 },
 {
  "id": "omen-chrysalid-broodmother-humming",
  "beat": "brood",
  "body": "chrysalid_broodmother"
 },
 {
  "id": "omen-brood-sovereign-humming",
  "beat": "brood",
  "body": "brood_sovereign"
 },
 {
  "id": "omen-lady-repose",
  "beat": "repose"
 },
 {
  "id": "omen-observer-gaze",
  "beat": "gaze"
 },
 {
  "id": "omen-observer-recoil",
  "beat": "recoil"
 },
 {
  "id": "omen-festered-epicenter",
  "beat": "recoil",
  "old": true
 },
 {
  "id": "omen-occult-conclave",
  "beat": "rite"
 },
 {
  "id": "omen-fallen-crystal",
  "beat": "star",
  "heart": true
 },
 {
  "id": "omen-shower-pack",
  "beat": "star"
 },
 {
  "id": "omen-far-impact",
  "beat": "star",
  "heart": true,
  "far": true
 },
 {
  "id": "omen-buried-regent",
  "beat": "tomb"
 },
 {
  "id": "omen-lit-threshold",
  "beat": "tomb",
  "lit": true
 },
 {
  "id": "omen-canopic-jackal",
  "beat": "jackal"
 },
 {
  "id": "omen-distant-jackal",
  "beat": "jackal",
  "far": true
 },
 {
  "id": "omen-canopic-falcon",
  "beat": "falcon"
 },
 {
  "id": "omen-distant-falcon",
  "beat": "falcon",
  "far": true
 },
 {
  "id": "omen-canopic-ape",
  "beat": "ape"
 },
 {
  "id": "omen-distant-ape",
  "beat": "ape",
  "far": true
 },
 {
  "id": "omen-canopic-vizier",
  "beat": "vizier"
 },
 {
  "id": "omen-distant-vizier",
  "beat": "vizier",
  "far": true
 },
 {"id":"omen-rite-interrupted","beat":"rite","interrupt":true}
];
function encounter({id,beat,family,body,far=false,heart=false,old=false,rival=false,lit=false,crowned=false,interrupt=false,before,reference,scout=false,roll=1291}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,originalCaption,arenaStage}=window.pairedCombat;
 const {WARLORD_OF,RESERVED_KIN,UNSEALING,CONCLAVE,receive}=window.omenReview;
 const {FACTIONS}=window.sagaReview;
 const check=(v,msg)=>{if(!v)throw Error(id+' '+msg);};
 // Find a real shower roll with the requested outcome; recording never overrides the heart chance.
 let starFocus;
 if(beat==='star'&&!scout&&!reference){
  for(let n=0;n<48;n++,roll++){
   const probe=encounter({id,beat,far,heart,before,scout:true,roll});
   if(probe.heart===heart){starFocus=probe.focus;break;}
  }
  check(starFocus,'could not find authored shower outcome');
 }
 if(reference)roll=reference.roll;
 const reset=seedGlobalRandom(beat==='sceptre'?43619:40419),r=__game.renderer,opt=__game.settings();
 const game=document.getElementById('game'),ctx=game.getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 const address={sceptre:198,brood:242,recoil:261,repose:303,gaze:18749,rite:16113,star:21252,tomb:16595};
 const captionTest={sceptre:/warlord slain!/,brood:/swarm keeps humming/,recoil:/presence recoils/,repose:/house exhales/,gaze:/Observer turns its gaze/,rite:/Occult ritual is underway/,star:/sky is coming down in crystal/,tomb:/REGENT'S TOMB/}[beat]??/talisman/;
 const titles={sceptre:'The sceptre breaks',brood:'The swarm outlives its mother',repose:'The Lady is laid to rest',gaze:'The Observer looks back',recoil:'The epicenter recoils',rite:'The rite is underway',star:heart?'A fallen star takes root':'The shower fields its court',tomb:'The buried threshold'};
 const notes={sceptre:'The staff snaps at the grip. Its crowned head and the ruler’s own pennon fall together.',brood:'A split pod opens and the surviving swarm rises on beating wings.',repose:'Curtains of mourning part. The latch lifts and the house settles.',gaze:'The lids open, the feelers unfurl, and the pupil searches.',recoil:'The tendrils draw inward as the green eye closes to a seam.',rite:'Candlewicks catch in sequence and light travels along the edges of the actual ritual star.',star:'A falling shard plants itself. Two facets grow from its base.',tomb:'Sand slips from a stone cartouche, uncovering the Regent’s likeness.'};
 const ward=['jackal','falcon','ape','vizier'].includes(beat),death=['sceptre','brood','recoil','repose'].includes(beat);
 const note=(notes[beat]??('The '+beat+' stopper swings on the bearer’s gold talisman.'))+(far?' Brass points toward the distant site.':'')+(interrupt?' The opening dies away as the last cultist falls.':'');
 const label=titles[beat]??('The '+beat+' talisman'),fx='world:omen_'+beat,birth=30;
 try{
  const w=makeSimWorld('warrior',beat==='sceptre'?2951:93051),p=w.player; p.level=beat==='sceptre'?24:20;p.invulnerable=true;w.clientActionHook=()=>{};w.meta.xpNeeded=1e8;
  const traits=family?window.omenReview.omenTraits(family):undefined;
  const homeland=traits?.homeBiome;
  const homeFace=homeland&&Object.values(window.omenReview.omenTilesets).find(x=>x.biome===homeland&&!x.realm&&x.frontier!==false);
  const tileset=homeFace?homeFace.id:ward||beat==='tomb'?'sepulcher_sands':beat==='repose'?'gloam_manor':['gaze','recoil'].includes(beat)?'eldritch':'meadow';
  check(w.devMintTileset(tileset,0,16,{seed:773311}),'missing tileset '+tileset);
  w.update(1/60);
  const z=w.zone,at=reference?.at??arenaStage(w),field=far?w.clampPos({x:at.x+910,y:at.y+65},80):at;
  let subject,killer=p,site,focus=far?at:{x:at.x-5,y:at.y-1},packet,receipt,original,visible=0,sourceAt;
  if(reference)focus=reference.focus;
  else if(starFocus)focus=starFocus;
  const span=beat==='rite'?310:beat==='tomb'?212:far?165:184;
  const cam=camera(w,r,before,480,300,before);
  const overlayContext={seed:1431,gate:()=>({active:true,pressure:1})};
  const observer=()=>{
   const field=w.sim.incursionField,coord={...z.map},ep={id:'eye',coord,zoneId:z.id,pods:[{angle:0,len:75,target:80}]};
   const epicenters=old?[ep,{...ep,id:'other',zoneId:'crossroads'}]:[ep];
   field.restore({incursions:[{id:'review-incursion',archetype:'eldritch',origin:coord,center:coord,age:old?400:5,epicenters}]});
   w.materializeObserver(z);return w.actors.find(a=>a.tag==='eldritch_observer');
  };
  if(beat==='sceptre'){
   check(!Object.keys(RESERVED_KIN).includes(family)&&WARLORD_OF[family],'reserved or unregistered warlord');
   // Two owned territories are needed to crown. Rooted factions must actually own home ground.
   const outpost=w.devMintTileset('meadow',3,12,{seed:781094});check(outpost&&outpost!==z.id,'no second territory');
   w.loadZone('crossroads');w.zoneMemory.delete(z.id);
   if(homeland)z.biome=homeland;
   z.objective={kind:'clear'};
   w.sim.faction.restore({field:{[z.id]:{[family]:72},[outpost]:{[family]:63}},conquered:{[outpost]:family}});
   w.sim.warlord.update(0,w.devOverlayView());check(w.sim.warlord.lordAt(z.id),'no native coronation '+family+' '+homeland);
   w.loadZone(z.id);
   subject=w.actors.find(a=>a.tag==='warlord'&&a.faction===family&&a.defId===WARLORD_OF[family]);
   check(subject,'capital did not seat its ruler '+z.objective.kind+' '+JSON.stringify(w.sim.faction.owner(z.id)));
  }else if(beat==='recoil')subject=observer();
  else if(beat==='repose'||beat==='brood'){subject=w.createMonster(body??'lady_of_the_house',16,'enemy');w.actors.push(subject);}
  w.actors=w.actors.filter(a=>a.team!=='enemy'||a===subject);
  w.farPoint=()=>({...field}); w.findUnsealingSpot=()=>({...field});
  p.pos=w.findFreeSpot(far?{...at}:{x:at.x-47,y:at.y+17},p.radius);
  if(subject)subject.pos={...field};
  if(crowned)w.promoteRarity(subject,'crowned');
  if(rival){
   killer=w.createMonster(family==='undead'?'goblin_skirmisher':'barrow_shambler',16,'enemy');
   killer.pos={x:field.x-32,y:field.y+13}; w.actors.push(killer);
  }
  const strike=makeSkillInstance(SKILLS.cleave,1),ink=new Set(),tiles=[],frames=[];
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.flashes=[];w.texts=[];w.notices=[];w.newsLog=[];
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  let wardField;
  const stage=()=>{
   if(death){
    check(subject&&!subject.dead,'no living quarry');subject.life=Math.max(1,subject.maxLife()*.16);
    for(let j=0;j<12&&!subject.dead;j++)w.resolveHit(killer,strike,subject,1,0,{physical:1e7},true);
    check(subject.dead,'lethal hit failed '+subject.name);
    if(crowned)check(w.ledger.crowned_killed>=1&&w.flashes.some(f=>f.fx==='world:crownBreak'),'elite crown lost its own consequence');
    if(beat==='sceptre'){const lord=w.sim.warlord.lords.get(family);check(lord&&!lord.alive&&lord.suppressUntil>w.time&&w.ledger.warlords_killed>=1,'capital still holds');}
    if(beat==='brood')check(w.ledger.broodmothers_slain===1,'missing discovery');
    if(beat==='repose')check(w.ledger.manor_lady_faced===1,'lady did not resolve');
    if(beat==='recoil')check(!w.sim.incursionField.epicenterInfo(z.id)&&!!w.sim.incursionField.epicenterInfo('crossroads')===old&&w.ledger.eldritch_repelled===1,'wrong epicenter resolved');
   }else if(beat==='gaze'){subject=observer();check(subject?.rarity==='crowned','unseated Observer');}
   else if(beat==='rite'){
    const cf=w.sim.conclaveField=CONCLAVE.world.overlay(overlayContext);cf.restore({rituals:[{id:'office',zoneId:z.id}]});
    w.placeRitualSite(z);site=w.ritualSite;check(site?.cultistIds.length===cf.surge().ritual.cultistCount,'incomplete cultist circle');
   }else if(beat==='star'){
    w.sim.weather.fronts.length=0;w.sim.weather.fronts.push({kind:'starfall',pos:{...z.map},vel:{x:0,y:0},radius:60,intensity:.9,age:22,life:100});
    w.materializeStarfall(z);
    const core=w.actors.find(a=>a.tag==='fallen_star');subject=core??w.actors.find(a=>a.tag==='starfall');
    check(subject&&w.ledger.starfall_seen,'shower produced no court');if(!scout)check(!!core===heart,'shower roll diverged');
   }else{
    wardField=w.sim.unsealingField=UNSEALING.world.overlay(overlayContext);
    let seed=0;for(;seed<10000;seed++){const role=wardField.roleFor(seed);if(ward?role.kind==='canopic'&&role.ward===beat:role.kind==='tomb')break;}
    check(seed<10000,'missing pocket seed');
    if(lit)for(const row of wardField.surge().wards)wardField.flare(row.id);
    w.materializeUnsealing({...z,seed,biome:'sepulcher',caveDepth:1,exits:[{to:'crossroads'}]},false);
    if(ward){subject=w.actors.find(a=>a.tag==='canopic_seal'&&a.eventKey===beat);check(subject,'wrong seal bearer');}
    else {site=w.unsealingSite;check(site&&site.opened===lit&&w.ledger.unsealing_tomb_found===1,'wrong state of the door');}
   }
   sourceAt=subject?.pos??site?.center??site?.doorPos;
  };
  for(let tick=0;tick<=174;tick++){
   const undo=seedGlobalRandom(tick===birth?roll:43033+tick);
   try{
    if(tick===birth){stage();if(scout)return {heart:subject.tag==='fallen_star',focus:far?at:{x:subject.pos.x-2,y:subject.pos.y-5}};}
    if(interrupt&&tick===61){
     for(const id of site.cultistIds){
      const cultist=w.actorById(id);
      for(let j=0;j<12&&!cultist.dead;j++)w.resolveHit(p,strike,cultist,1,0,{physical:1e7},true);
     }
    }
    w.update(1/60);
    if(interrupt&&tick===62)check(site.subdued&&(!w.flashes.some(f=>f.fx===fx)||w.flashes.find(f=>f.fx===fx).life<=.14),'broken rite still drawing the opening');
   }finally{undo();}
   if(scout)continue;
   if(tick===birth){
    receipt=(before?[...w.notices,...w.texts]:w.newsLog).find(row=>captionTest.test(row.text))?.text;
    check(receipt,'missing original/chronicle row '+JSON.stringify([...w.notices,...w.texts,...w.newsLog].map(x=>x.text)));
    if(!before){
     const cue=w.flashes.find(f=>f.fx===fx);
     check(cue&&w.flashes.filter(f=>f.fx===fx).length===1,'missing or duplicate source '+fx);
     check(cue.arrivalActorId!==undefined?cue.arrivalActorId===subject?.id:Math.hypot(cue.pos.x-sourceAt.x,cue.pos.y-sourceAt.y)<3,'misplaced source');
     check(![...w.texts,...w.notices].some(x=>captionTest.test(x.text)),'old popup emitted');
     packet=JSON.parse(JSON.stringify(window.roadReview.roadSnapshot(w,33)));
     check(packet.flashes.some(f=>f.fx===fx&&(!family||f.companyDevices?.[0]?.color===w.companyDevice(family).color)),'guest packet dropped a source or its colours');
     r.worldOnly=false;ink.clear();r.render(w);check(![...ink].some(s=>captionTest.test(s)),'popup painted in the HUD');
    }
   }
   if(tick%3)continue;
   r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
   const draw=()=>{const restore=seedGlobalRandom(7423+tick);try{return cam.render(focus,span);}finally{restore();}};
   ink.clear();const tile=draw();
   if(before&&receipt&&[...w.notices,...w.texts].some(v=>v.text===receipt)){
    originalCaption(r,opt,w,tile,focus,span,!!w.notices.find(v=>v.text===receipt),receipt,ink);
    if(!original&&ink.has(receipt))original=cam.still('Original announcement',receipt,tile);
   }
   if(!before){
    check(![...ink].some(s=>captionTest.test(s)),'old lettering on the field');
    if((interrupt?[42,48,54,60]:[45,63,81,93]).includes(tick)){
     const guide=r.raisedMoments.find(f=>f.fx===fx+'_bearing');check(far?guide&&guide.omenAlpha>.9:!guide,'wrong viewport bearing '+!!guide);
     const painted=w.flashes;let control;try{w.flashes=painted.filter(f=>f.fx!==fx);control=draw();}finally{w.flashes=painted;}
     const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let changed=0;
     for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>20)changed++;
     if(changed>110)visible++;
    }
   }
   tiles.push({tile});if([0,45,66,93,174].includes(tick))frames.push(cam.still(({0:'Before',45:'Onset',66:'The sign',93:'Settling',174:'Aftermath'})[tick],note,tile));
  }
  check(before?original:visible>=3&&!w.flashes.some(f=>f.fx===fx),'failed visibility or expiry '+visible);
  if(!before){
   const guest=makeSimWorld('warrior',73011);guest.clientSeatId='p0';receive(guest,packet);
   check(guest.flashes.some(f=>f.fx===fx),'client lost the event');
   if(beat==='gaze'){w.materializeObserver(z);check(!w.flashes.some(f=>f.fx===fx),'duplicate Observer discovery');}
   if(beat==='star'){w.materializeStarfall(z);check(!w.flashes.some(f=>f.fx===fx),'duplicate shower discovery');}
  }
  const pairing={at,focus,roll,birth},motion=cam.pack(tiles,[{label,seconds:birth/60},...(interrupt?[{label:'Rite broken',seconds:61/60}]:[])]);
  if(before)return {id,paired:true,pairing,motion,original};
  const name=(far?'Distant · ':'')+(family?FACTIONS[family].name+' · ':body?subject.name+' · ':'')+(interrupt?'The cultists fall before the star finishes':crowned?'A Crowned warlord falls':rival?'A rival breaks the sceptre':old?'A festered epicenter collapses':lit?'The lit threshold':label);
  const sites=[{file:death?'src/engine/killHandlers.ts':'src/engine/world.ts',line:address[beat]??16657}];
  return {id,paired:true,pairing,name,note,previousCaption:reference.caption,motion,frames,defaultFrame:2,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;reset();}
}
exports.inspectBatches=async(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id)),before=process.argv.includes('--omens-before');
 if(!selected.length)throw Error('No matching encounter');
 if(!before)for(const c of selected){const j=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8'));c.reference={...j.pairing,caption:j.original.cue};}
 await batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
