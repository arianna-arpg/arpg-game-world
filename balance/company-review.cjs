// These encounters use the current and archived game with identical clocks and cameras.
const batch=require('./combat-popup-batch.cjs'),shared=require('./saga-review.cjs');
const fs=require('node:fs'),path=require('node:path');
exports.entry=shared.entry+`
import {factionStance as companyStance} from './data/monsters';
import {applySnapshot as companyReceive} from './net/snapshot';
window.companyReview={companyStance,companyReceive};`;
exports.buildPlugins=shared.buildPlugins;
const families=['goblin','undead','gnoll','sylvan','elemental','demon'];
const beats=['muster','depart','breach','contest','battle','approach','capital'];
const cases=families.flatMap(f=>beats.map(beat=>{
 // Elementals have no native hostile field pair. Show a real Nightkin rivalry in those two encounters.
 const family=f==='elemental'&&(beat==='contest'||beat==='battle')?'nightkin':f;
 return {id:'company-'+family+'-'+beat,family,beat};
}));
cases.push({id:'company-three-banners',family:'undead',beat:'contest',third:true},{id:'company-enclosed-border',family:'gnoll',beat:'approach',closed:true});

function encounter({id,family,beat,third,closed,before,reference,scout=false}){
 // The champion can enter far to either side of the portal. Scout the seeded arrival
 // before recording so the prelude and both reels use a single, stationary camera.
 const scoutFocus=beat==='muster'&&!reference&&!scout?encounter({id,family,beat,before,scout:true}).focus:undefined;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{FACTIONS}=window.sagaReview;
 const {camera,arenaStage,originalCaption}=window.pairedCombat,{companyStance,companyReceive}=window.companyReview;
 const reset=seedGlobalRandom(43619),r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels],check=(v,why)=>{if(!v)throw Error(id+' '+why);};
 const titles={muster:'The column arrives',depart:'The company marches on',breach:'The border breaks',contest:'A struggle for ground',battle:'A field already at war',approach:'A host bears down',capital:'The keys of the capital'};
 const notes={muster:'Two beaters strike a laced field drum that travels with the leader.',depart:'A standard rolls shut at the exit. Bootprints recede from the places its soldiers last stood.',breach:'The incoming shield knocks the timber border posts apart.',contest:'The shields of the actual contenders press together, then recoil.',battle:'Opposing pennoned pikes lean in and lock over the battle line.',approach:'A scout raises a bronze horn. Its pennon carries the approaching host’s colours.',capital:'A crown settles onto the ruling arms as the two city keys swing to rest.'};
 const sites={muster:8937,depart:8974,breach:19907,contest:19905,battle:7557,approach:8182,capital:8200};
 const rx={muster:/warband marches in from/,depart:/warband marches on/,breach:/invades!$/,contest:/ contests /,battle:/ wars with /,approach:/ storms /,capital:/warlord rules /};
 try{
  const w=makeSimWorld('warrior',2951),p=w.player;p.level=24;p.invulnerable=true;w.clientActionHook=()=>{};
  w.devMintTileset('meadow',0,16,{seed:773311});w.update(1/60);
  const z=w.zone,road=beat==='muster'||beat==='depart';
  const at=reference?.at??arenaStage(w);
  const hostile=['gnoll','undead','goblin','demon','sylvan','elemental','wild','nightkin','beastkin'].filter(f=>f!==family&&companyStance(family,f)==='hostile');
  const sides=beat==='contest'||beat==='battle'?[family,...hostile.slice(0,third?2:1)]:[family];
  const origin='crossroads',host={faction:family,arrived:false,fromZoneId:origin,targetZoneId:z.id,pos:{x:z.map.x+35,y:z.map.y},target:{...z.map},radius:60,age:1,life:200};
  let wb,focus,packet,caption,original,marks=0,ink=new Set();
  const cam=camera(w,r,before,480,300,before),tiles=[],frames=[],birth=30,fx='world:company_'+beat,notice=['breach','contest'].includes(beat);
  const note=notes[beat],label=titles[beat],name=FACTIONS[family].name+' · '+(closed?'Approach to a closed border':third?'Three contenders':label);
  const span=road?210:180;
  const markRows=()=>[...w.texts,...w.notices];
  // Stage a real road: the host gets an entry and an onward exit. The unopposed leader walks across the native threshold.
  if(road){
   w.actors=w.actors.filter(a=>a.team!=='enemy');
   p.pos={x:at.x-(beat==='muster'?310:235),y:at.y};
   w.exits=[{...w.exits[0],to:origin,pos:{x:at.x-(beat==='depart'?340:220),y:at.y}},{...w.exits[0],to:'onward',pos:{x:at.x+(beat==='depart'?0:240),y:at.y}}];
   if(beat==='depart'){
    w.spawnWarband(host);wb=w.warbandMarches.at(-1);check(wb,'initial company missing');
    wb.members.forEach((m,i)=>{m.pos={x:wb.goal.x-52-(i%3)*14,y:wb.goal.y+(Math.floor(i/3)-1)*14};});
    wb.leader.pos={x:wb.goal.x-52,y:wb.goal.y};
   }
   focus={x:at.x-(beat==='depart'?22:0),y:at.y-9};
  }else{
   // Use a first entry to frame the same doorway before the contested visit.
   w.loadZone(z.id);focus={x:p.pos.x,y:p.pos.y-12};
  }
  if(reference)focus=reference.focus;
  else if(scoutFocus)focus=scoutFocus;
  const tagOpts=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.floatKinds=tagOpts;opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.flashes=[];w.texts=[];w.notices=[];
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  for(let tick=0;tick<=174;tick++){
   const undo=seedGlobalRandom(57823+tick);
   try{
    if(tick===birth){
     if(beat==='muster'){w.sim.invasion.arrivals.push(host);}
     else if(beat==='depart')wb.leader.pos.x=wb.goal.x-45;
     else{
      // Return after the old population has expired, so this is a fresh entry for both builds.
      w.loadZone('crossroads');w.zoneMemory.delete(z.id);
      const powers=beat==='contest'?Object.fromEntries(sides.map((f,i)=>[f,99-i*8])):beat==='capital'||(beat==='approach'&&!closed)?{[family]:97}:{};
      w.sim.faction.restore({field:{[z.id]:powers},conquered:{}});
      if(beat==='battle')z.factionWar=sides;
      if(beat==='approach'||beat==='breach')w.sim.invasion.hosts.push(host);
      if(closed)z.cohort='authored';
      if(beat==='capital')w.sim.warlord.lords.set(family,{faction:family,capitalId:z.id,alive:true,suppressUntil:0});
      w.loadZone(z.id);
     }
    }
    w.update(1/60);
   }finally{undo();}
   if(scout && tick===birth){
    const march=w.warbandMarches.at(-1);check(march,'no champion for the camera');
    return {focus:{x:march.leader.pos.x-6,y:march.leader.pos.y+4}};
   }
   if(scout)continue;
   if(tick===birth){
    if(road)p.pos=w.findFreeSpot({x:at.x-140,y:at.y+45},p.radius);
    if(beat==='muster'){wb=w.warbandMarches.at(-1);check(wb&&wb.members.length>=6,'arrival pack missing');if(!before)check(wb.members.every(m=>m.faction===family),'wrong banner on a conscript');}
    if(beat==='depart')check(!w.warbandMarches.includes(wb)&&wb.members.every(m=>!w.actors.includes(m)),'column missed the exit');
    if(beat==='capital')check(w.actors.some(a=>a.tag==='warlord'&&a.faction===family&&a.defId===w.sim.warlord.bossId(family)),'ruling champion missing '+w.actors.filter(a=>a.tag==='warlord').map(a=>a.defId+'/'+a.monsterId));
    if(!before&&['battle','breach','contest'].includes(beat))check(sides.every(f=>w.actors.some(a=>a.team==='enemy'&&a.faction===f)),'field lacked an army '+sides);
    caption=(before?markRows():w.newsLog).find(row=>rx[beat].test(row.text))?.text;
    check(caption,'no source receipt '+JSON.stringify((before?markRows():w.newsLog).map(n=>n.text).slice(-10)));
    if(!before){
     const cue=w.flashes.find(f=>f.fx===fx);check(cue&&cue.companyDevices?.length===sides.length,'wrong device count '+w.flashes.map(f=>f.fx));
     check(JSON.stringify(cue.companyDevices)===JSON.stringify(sides.map(f=>w.companyDevice(f))),'wrong arms');
     if(beat==='depart')check(w.flashes.filter(f=>f.fx==='world:company_spoor').length===wb.members.length,'missing footprints');
     else check(cue.arrivalActorId===(road?wb.leader.id:p.id),'wrong bearer');
     if(beat==='breach')check(!w.flashes.some(f=>f.fx==='world:company_approach')&&w.newsLog.some(n=>n.text.includes(' storms ')),'duplicate or missing invasion receipt');
     check(!markRows().some(row=>rx[beat].test(row.text)),'retired popup emitted');
     r.worldOnly=false;ink.clear();r.render(w);
     check(![...ink].some(s=>rx[beat].test(s)),'retired report appeared in the HUD');
     packet=JSON.parse(JSON.stringify(window.roadReview.roadSnapshot(w,1)));check(packet.flashes.some(f=>f.fx===fx&&f.companyDevices?.length===sides.length),'network omitted devices');
    }
   }
   if(tick%3)continue;
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);
   const draw=()=>{const undo=seedGlobalRandom(8821+tick);try{return cam.render(focus,span);}finally{undo();}};
   ink.clear();const tile=draw();
   if(before&&caption&&markRows().some(v=>v.text===caption)){
    originalCaption(r,opt,w,tile,focus,span,notice,caption,ink);if(!original&&ink.has(caption))original=cam.still('Original field report',caption,tile);
   }
   if(!before){
    check(![...ink].some(s=>rx[beat].test(s)),'old report drew with text off');
    if([45,60,78,90].includes(tick)){
     const savedFx=w.flashes;let control;try{w.flashes=savedFx.filter(f=>f.fx!==fx);control=draw();}finally{w.flashes=savedFx;}
     const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
     for(let q=0;q<a.length;q+=4)if(Math.max(Math.abs(a[q]-b[q]),Math.abs(a[q+1]-b[q+1]),Math.abs(a[q+2]-b[q+2]))>20)n++;
     if(n>95)marks++;
    }
   }
   tiles.push({tile});if([0,45,66,87,174].includes(tick))frames.push(cam.still(({0:'Before',45:'Onset',66:'The field report',87:'Settling',174:'Aftermath'})[tick],note,tile));
  }
  check(before?original:marks>=3&&!w.flashes.some(f=>f.fx===fx),'field report failed camera/expiry '+marks+' '+JSON.stringify(focus)+' / '+JSON.stringify(p.pos));
  if(!before){
   if(beat==='battle'&&family==='goblin'){
    // Walk out of a cleared authored battle, then pass through it again while memory is fresh.
    w.actors=w.actors.filter(a=>a.team!=='enemy');w.loadZone('crossroads');w.loadZone(z.id);
    check(w.zoneMemoryFresh(z.id)&&!w.flashes.some(f=>f.fx===fx),'cleared return advertised the old battle');
   }
   const guest=makeSimWorld('warrior',9831);guest.clientSeatId='p0';companyReceive(guest,packet);
   check(guest.flashes.some(f=>f.fx===fx&&f.companyDevices?.length===sides.length),'guest lost the heraldry');
   if(beat==='muster'){const n=w.actors.length;w.spawnWarband(host);check(n===w.actors.length,'duplicate arrival');
    wb.leader.dead=true;w.updateWarbandMarches();check(!w.warbandMarches.includes(wb)&&wb.members.slice(1).every(m=>w.actors.includes(m))&&!w.flashes.some(f=>f.fx==='world:company_depart'),'broken company marched on');}
  }
  const pairing={at,focus,birth,sides,beat},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const addr=[{file:'src/engine/world.ts',line:sites[beat]}];
  return {id,paired:true,pairing,motion,frames,defaultFrame:2,name,note,previousCaption:reference.caption??caption,recordedAt:addr,archiveSites:addr,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;reset();}
}
exports.inspectBatches=async(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id)),before=process.argv.includes('--companies-before');
 if(!selected.length)throw Error('No matching field encounter');
 if(!before)for(const c of selected){const old=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8'));c.reference={...old.pairing,caption:old.original.cue};}
 await batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
