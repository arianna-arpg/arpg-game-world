// A seeded ship sails, lands and encounters the Drowned Court in the native world.
const batch=require('./combat-popup-batch.cjs'),shared=require('./saga-review.cjs');
const fs=require('node:fs'),path=require('node:path');
exports.buildPlugins=shared.buildPlugins;
exports.entry=shared.entry+`
import {WRAITHSAIL} from './packages/defs/wraithsail';
import {islandAtCell,VOYAGE_CFG} from './world/voyage';
import {serializeSnapshot as voyagePacket} from './net/snapshot';
window.voyageCourse={WRAITHSAIL,islandAtCell,VOYAGE_CFG,voyagePacket};`;
const cases=[
 ["castoff","castoff","Leaving the harbor","The bow parts the water and trails two curling wakes.","you cast off aboard",29124],
 ["harbor","harbor","Making a mainland port","A thrown line uncoils, catches a dock cleat and takes the weight.","you make landfall",29502],
 ["breakers","breakers","A coast with no harbor","White water folds across the rock face facing the boat.","breakers — no landing along",29280],
 ["lost-berth","breakers","A landing lost to the breakers","Surf closes across the attempted landing as the boat stays at sea.","breakers — no landing here",29474],
 ["sail","sighting","A ghost sail on the water","A torn mainsail fills above the spectral hull; trailing pennants slip into mist.","a ghost sail crosses",29341],
 ["horizon","sighting","The Wraithsail on the horizon","A pale sail beside the boat points toward the ship while her hull is offscreen.","a ghost sail crosses",29341],
 ["board","boarding","Boarding the Wraithsail","A grapnel finds purchase; the line draws taut against the weather deck.","you come alongside",29391],
 ["court","court","The Drowned Court walks ashore","Wet planks roll out in succession and seawater drains between them.","the Drowned Court walks ashore",29420],
 ["retreat","retreat","The Court slips its mooring","The mooring loop lifts off its post, then whips away, shedding drops.","the court is driven back",29425],
 ["beastfang","beastfang","Beastfang Isle","A heavy paw depresses the bank; hooked claws rake out of the impression.","An overgrown island",29504,"beastfang_isle"],
 ["corsair","corsair","Corsair Haven","A torn black pennant unfurls from a boarding pike and catches the wind.","A pirate den",29504,"corsair_haven"],
 ["reliquary","reliquary","Drowned Reliquary","Barnacled altar stones rise around a cold flame that reaches upward like a hand.","The dead were buried",29504,"drowned_reliquary"],
 ["atoll","atoll","Ember Atoll","A charcoal vent opens at its glowing lip; steam curls away with the wind.","A volcanic crown",29504,"ember_atoll"],
 ["siren","siren","Siren’s Expanse","Successive surf crests bring drowned silhouettes to the beach.","Something in the mist",29504,"sirens_expanse"],
 ["refuge","refuge","Verdant Refuge","Two fern fronds uncurl slowly over still water.","A rare quiet shore",29504,"verdant_refuge"],
 ["leviathan","leviathan","Leviathan’s Grave","A buried spine flexes along the strand and a lid opens between its ribs.","The sea itself buries",29504,"leviathans_grave"],
 ["court-inland","court","The Court arrives while you are inland","A small gangplank on the harbor side of the traveler points back to the landing party.","the Drowned Court walks ashore",29420],
 ["retreat-inland","retreat","The Wraithsail departs beyond view","A slipping line on the harbor side of the traveler marks the repelled Court.","the court is driven back",29425]
].map(([key,beat,name,note,match,line,island])=>({id:'voyage-'+key,key,beat,name,note,match,line,island}));
function encounter({id,key,beat,name,note,match,line,island,before,reference}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,originalCaption}=window.pairedCombat;
 const {WRAITHSAIL,islandAtCell,VOYAGE_CFG,voyagePacket}=window.voyageCourse;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels],undo=seedGlobalRandom(41891);
 try{
  const w=makeSimWorld('warrior',41891),p=w.player; p.level=24;p.invulnerable=true;w.meta.xpNeeded=1e8;
  const portId=w.devMintTileset('beach',0,16,{seed:45419});check(portId,'no shore');
  const port=w.zoneMap[portId];port.port=true;port.objective={kind:'clear'};w.zoneMemory.delete(portId);w.loadZone(portId);
  const dock=w.portDock();check(dock,'port has no dock');p.pos={...dock.pos};
  const isDock=beat==='court'||beat==='retreat',ghost=isDock||['sail','horizon','board'].includes(key);
  const remote=key.endsWith('-inland');
  const field=WRAITHSAIL.world.overlay({seed:812,gate:()=>({active:true,pressure:1,ignitionMul:1,share:1,severityMul:1,concurrencyMul:1})});
  w.sim.wraithsailField=null;
  if(!isDock&&key!=='castoff'){w.enterSailing();check(w.voyage,'cast-off refused');}
  let shore,spot,ship;
  if(island){
   const seed=w.sim.biomeField.fieldSeed;
   const cache=window.voyageSpots??=new Map();let atlas=cache.get(seed);
   if(!atlas){atlas=new Map();cache.set(seed,atlas);
    for(let ring=0;ring<110&&atlas.size<7;ring++)for(let y=-ring;y<=ring;y++)for(let x=-ring;x<=ring;x++){
     if(Math.max(Math.abs(x),Math.abs(y))!==ring)continue;
     const s=islandAtCell(x,y,seed);if(s&&!atlas.has(s.def.id))atlas.set(s.def.id,s);
    }}
   spot=atlas.get(island);check(spot,'island site was not found');p.pos=w.seaFromNode(spot.coord);w.streamCoast(true);
   shore=w.doodads.find(d=>d.land?.islandId===spot.id);check(shore,'island has no streamed shore');
  }else if(key==='harbor'){
   p.pos=w.seaFromNode(port.map);w.streamCoast(true);
   shore={kind:'landmass',rot:0,radius:90,pos:{x:p.pos.x+84,y:p.pos.y}};check(w.landingSiteFor(shore),'no mainland landing');
  }else if(beat==='breakers'){
   // Find a genuine unlicensed stretch of the streamed coastline.
   const origin={...p.pos};
   for(let j=0;j<100&&!shore;j++){
    p.pos={x:origin.x+Math.cos(j*2.4)*j*1380,y:origin.y+Math.sin(j*2.4)*j*1380};w.streamCoast(true);
    for(const d of w.doodads.filter(d=>d.kind==='landmass'&&!d.land?.islandId)){
     p.pos={x:d.pos.x+d.radius+9,y:d.pos.y};const sh=w.nearestShore();
     if(sh&&sh.gap>=2&&sh.gap<VOYAGE_CFG.landingProbe&&!w.landingSiteFor(sh.d)){shore=sh.d;break;}
    }}
   check(shore,'no closed shore');w.voyage.grace=100;
  }
  if(ghost){
   const center=isDock?port.map:w.nodeFromSea(p.pos);
   ship={id:'review_court',coord:{x:center.x+(key==='horizon'?113:key==='sail'?39:0),y:center.y},heading:0,mode:isDock?'docked':'running',dockZoneId:port.id,dockSeq:1,dockLeft:240};
   if(beat==='retreat'){field.restore({ship});w.sim.wraithsailField=field;w.updateWraithsailDock();check(w.actors.some(a=>a.tag==='wraithsail_ashore'),'no landing party');w.sim.wraithsailField=null;}
  }
  if(remote){
   const at=w.findFreeSpot(w.clampPos({x:dock.pos.x+(dock.pos.x>w.arena.w/2?-1000:1000),y:dock.pos.y},p.radius),p.radius);
   p.pos=at;check(Math.hypot(at.x-dock.pos.x,at.y-dock.pos.y)>600,'distant viewpoint is too close');
  }
  w.clientActionHook=()=>{};w.flashes=[];w.notices=[];w.texts=[];w.newsLog=[];
  const cam=camera(w,r,before,480,300,before),tiles=[],frames=[],ink=new Set(),samples=[];
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  r.worldOnly=true;r.directorCinematic=true;
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  let caption,original,focus={...p.pos},origin,visible=0;const birth=21,fx='world:voyage_'+beat;
  const matches=s=>s.toLowerCase().includes(match.toLowerCase());
  function trigger(){
   w.clientActionHook=undefined;
   if(ghost){w.sim.wraithsailField=field;field.restore({ship});}
   if(key==='castoff'){w.enterSailing();check(w.voyage&&w.ledger.voyages_sailed,'no voyage');}
   else if(island||key==='harbor'){w.landAshore(shore);check(!w.voyage&&w.zone.port,'no landfall');if(island)check(w.zone.id===spot.id&&w.ledger.islands_landed,'wrong island');}
   else if(key==='lost-berth'){w.landAshore(shore);check(w.voyage&&!w.voyage.landDwell,'lost berth accepted');}
   else if(key==='breakers'){w.streamCoast(true);shore=w.nearestShore().d;w.voyage.grace=0;w.updateSailing(1/60);check(w.voyage?.breakerHintAt>w.time,'breaker cooldown missing');}
   else if(beat==='sighting'){w.updateWraithsailAtSea();check(w.wraithsailSighted&&w.doodads.some(d=>d.kind==='ghost_hull'),'ship not sighted');}
   else if(key==='board'){w.beginWraithsailBoarding();check(w.zone.id.endsWith('_deck')&&w.ledger.wraithsail_boarded,'deck not reached');}
   else if(beat==='court'){w.updateWraithsailDock();check(w.actors.some(a=>a.tag==='wraithsail_ashore'),'missing court');}
   else if(beat==='retreat'){for(const a of w.actors.filter(a=>a.tag==='wraithsail_ashore'))a.dead=true;w.updateWraithsailDock();check(w.ledger.wraithsail_repelled,'court not repelled');}
   w.clientActionHook=()=>{};
   const vessel=beat==='sighting'?w.seaFromNode(ship.coord):null;
   origin=vessel??(isDock?{x:dock.pos.x+dock.radius*.75,y:dock.pos.y+dock.radius*.5}:p.pos);
   if(island||key==='harbor'){const landing=w.portDock();if(landing)origin={x:landing.pos.x+landing.radius*.75,y:landing.pos.y+landing.radius*.5};}
   if(beat==='breakers'){
    const dd=Math.hypot(p.pos.x-shore.pos.x,p.pos.y-shore.pos.y)||1;
    origin={x:shore.pos.x+(p.pos.x-shore.pos.x)*shore.radius/dd,y:shore.pos.y+(p.pos.y-shore.pos.y)*shore.radius/dd};
   }
   focus=key==='horizon'?{...p.pos}:island||key==='harbor'?{x:(origin.x+p.pos.x)/2,y:(origin.y+p.pos.y)/2}:key==='sail'?{x:origin.x-28,y:origin.y}:{...origin};
   if(isDock)focus=remote?{...p.pos}:{x:origin.x-6,y:origin.y};
  }
  for(let i=0;i<=165;i++){
   const reset=seedGlobalRandom(67121+i);try{if(i===birth)trigger();w.update(1/60);}finally{reset();}
   const f=w.flashes.find(v=>v.fx===fx),source=[...w.notices,...w.texts].find(v=>matches(v.text));
   if(i===birth){
    caption=(before?source:w.newsLog.find(v=>matches(v.text)))?.text;check(caption,'missing announcement '+JSON.stringify([w.notices,w.texts].map(a=>a.map(v=>v.text))));
    if(!before){
     check(caption===reference.caption&&f&&Math.hypot(f.pos.x-origin.x,f.pos.y-origin.y)<3,'source position or announcement mismatch '+JSON.stringify([origin,f?.pos,caption,reference.caption]));
     check(voyagePacket(w,1).flashes.some(v=>v.fx===fx),'guest event missing');
     r.worldOnly=false;ink.clear();r.render(w);check(![...ink].some(s=>matches(s)),'old HUD text');r.worldOnly=true;
    }
   }
   if(!before){
    check(!source,'caption still emitted');
    if(i>=birth&&beat==='breakers')check(!w.voyageLandingView(),'landing prompt on an impassable shore');
    if(i>=birth&&beat==='sighting')check(w.voyage,'sighting turned into boarding');
    if(i>=birth&&beat==='retreat')check(w.flashes.filter(v=>v.fx===fx).length<=1&&w.ledger.wraithsail_repelled===1,'retreat repeated before the next sea tick');
   }
   if(i%3)continue;
   const aim=i<birth?{...p.pos}:focus,span=key==='sail'?280:beat==='breakers'?200:isDock?225:175;
   r.setBaseZoom(2);const draw=()=>{const back=seedGlobalRandom(3711+i);try{return cam.render(aim,span);}finally{back();}};
   ink.clear();const shot=draw();if(before&&source){originalCaption(r,opt,w,shot,aim,span,w.notices.includes(source),source.text,ink);if(!original&&ink.has(source.text))original=cam.still('Original announcement',source.text,shot);}
   if(!before&&f&&[36,48,60,72].includes(i)){
    const all=w.flashes;let control;try{w.flashes=all.filter(v=>v!==f);control=draw();}finally{w.flashes=all;}
    const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(shot),b=bytes(control);let n=0;
    for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>18)n++;
    if(remote||key==='horizon'){
     draw();
     const guide=r.raisedMoments.find(v=>v.fx==='world:'+({court:'voyageCourtBearing',retreat:'voyageRetreatBearing',sighting:'voyageSailBearing'}[beat]));
     check(guide&&Math.cos(guide.chartBearing-Math.atan2(f.pos.y-p.pos.y,f.pos.x-p.pos.x))>.99,'incorrect bearing to the encounter');
    }
    samples.push([i,n,w.zone.id,+f.life.toFixed(2)]);if(n>65)visible++;
   }
   tiles.push({tile:shot});if([0,36,60,87,165].includes(i))frames.push(cam.still(({0:'Approach',36:'Onset',60:'The signal',87:'Release',165:'Aftermath'})[i],note,shot));
  }
  check(before?original:visible>=3&&!w.flashes.some(v=>v.fx===fx),'insufficient visible motion or missing original '+JSON.stringify({visible,samples,focus,zone:w.zone.id}));
  const pairing={focus:{x:Math.round(focus.x),y:Math.round(focus.y)},caption};
  const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);if(before)return{id,paired:true,original,pairing,motion};
  const sites=[{file:'src/engine/world.ts',line}];
  return{id,name,note,paired:true,pairing,motion,frames,defaultFrame:2,previousCaption:caption,archiveOwner:id,recordedAt:sites,archiveSites:sites};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const before=process.argv.includes('--voyages-before'),filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(c=>!filter||filter.includes(c.id));if(!selected.length)throw Error('No matching voyage');
 if(!before)for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
