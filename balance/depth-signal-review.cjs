// Native shafts, returns and overlapping fronts on the same seeded clock.
const batch=require('./combat-popup-batch.cjs'),shared=require('./saga-review.cjs');
const fs=require('node:fs'),path=require('node:path');
exports.buildPlugins=shared.buildPlugins;
exports.entry=shared.entry+`
import {DESCENT} from './packages/defs/descent';
import {GLOAMING} from './packages/defs/gloaming';
import {LONGCANDLE} from './packages/defs/longcandle';
import {mintCave} from './engine/worldgen';
import {serializeSnapshot as depthPacket} from './net/snapshot';
window.depthReview={DESCENT,GLOAMING,LONGCANDLE,mintCave,serializeSnapshot:depthPacket};`;
const cases=[["counter","climb","The Delver opens his counter","The stock-box latch lifts at the shaft-keeper and the parted lids reveal the wares.",17240,"stock"],
["spring","spring","A spring vents","A fan of water breaks over the vent and falls back into its pool.",17033],
["shaft","shaft","The Delver opens a shaft","A survey lamp pays out on a plumb line at the actual shaft.",17098],
["lower","lower","The lamp goes down","The hoist pays out while the lamp descends between the guides.",17198],
["climb","climb","Voluntary climb","The rungs catch the light one after another as the lamp rises.",17240],
["consumed","consumed","The dark takes the lamp","Dark tendrils close over the failing flame. Its last thread of smoke lifts away.",17240],
["hauled","hauled","Hauled from the deep","Slack rescue ropes tighten under the returning traveler.",17240],
["night","night","The deep Gloaming arrives","The dark crosses the moon as the front reaches its full depth.",18009],
["recede","recede","The Gloaming lifts","A pale sun emerges from the receding shadow.",17903],
["candles","candles","Candle-war in the Gloaming","Two opposed wicks lean inward. A third current of shadow drinks their light.",18021],
["vigil","candles","The Vigil under the Gloaming","A single wax candle leans as the Gloaming draws a thread from its flame.",18021,"vigil"],
["convene","candles","The Convene under the Gloaming","Pale coals spiral down into the Umbral Court's crescent brazier.",18021,"convene"],
["share","hauled","A partially banked haul","With half-retention configured, some essence falls away while the surviving crystals enter the pouch.",17240,"share"],
["lost","consumed","An empty payout pouch","With zero retention configured, all the carried crystals scatter past the open pouch.",17240,"lost"],
["laden","climb","A climb with a haul","The lantern clears the rungs and the crystals drop into the pouch as the full haul reaches the wallet.",17240,"laden"],
["spent","consumed","The dark breaks a laden return","The wick goes dark while the retained crystals settle into the pouch.",17240,"laden"],
["rescue","hauled","A laden party is recovered","The rescue sling pulls taut above the pouch that catches the retained crystals.",17240,"laden"]].map(([key,beat,name,note,line,variant])=>({id:'depth-'+key,beat,name,note,line,variant}));
function encounter({id,beat,name,note,line,variant,before,reference}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{arenaStage,camera,originalCaption}=window.pairedCombat;
 const {DESCENT,GLOAMING,LONGCANDLE,mintCave,serializeSnapshot}=window.depthReview,check=(v,s)=>{if(!v)throw Error(id+' '+s);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels],undo=seedGlobalRandom(39671);
 try{
  const w=makeSimWorld('warrior',31671),p=w.player;w.clientActionHook=()=>{};w.meta.xpNeeded=1e7;p.level=28;
  const gloom=['night','recede','candles'].includes(beat),dive=!gloom&&beat!=='spring',exit=['climb','consumed','hauled'].includes(beat);
  check(w.devMintTileset(gloom?'gloamwood':'meadow',0,19,{seed:53831}),'terrain');w.update(1/60);
  const overlay={seed:33451,gate:()=>({active:true,pressure:1,ignitionMul:1,share:1,severityMul:1,concurrencyMul:1})};
  const surface=w.zone;let cave,df,gf,lf,keep,wallet,origin,actual,caption,original,visible=0;
  const at=reference?.at??arenaStage(w);
  p.pos={...at};p.invulnerable=true;
  if(dive){
   df=w.sim.descentField??(w.sim.descentField=DESCENT.world.overlay(overlay));
   df.delverAllowed=()=>true;df.delverChanceNow=()=>1;
   cave=mintCave(surface,33459,'cave_review_shaft');cave.objective={kind:'clear'};cave.noDeeper=false;w.caveMap[cave.id]=cave;
   w.caveReturn={zoneId:surface.id,pos:{...at}};w.loadZone(cave.id,surface.id);
   check(w.descentSite,'no shaft owner '+cave.biome);
   if(beat==='shaft'){
    // Seat the next authentic landing in a known clearing, clear the setup instance first.
    const owner=w.actorById(w.descentSite.delverId);w.actors=w.actors.filter(a=>a!==owner);w.descentSite=null;
    const stage=arenaStage(w);w.farPoint=()=>({...stage});
   }
   if(exit){w.descend();check(w.descentRun&&w.zone.id!==cave.id,'dive did not start');
    const haul=w.descentRun.haul;
    if(['laden','share','lost'].includes(variant))haul.coarse=20;
    if(variant==='share'||variant==='lost'){
     const cfg={...df.surge(),payoutKeptOnDeath:variant==='share'?.5:0};df.surge=()=>cfg;
    }
    wallet=w.meta.essences.coarse??0;
    keep=beat==='climb'?1:df.surge().payoutKeptOnDeath;
   }
  }
  if(gloom){
   gf=w.sim.gloamingField??(w.sim.gloamingField=GLOAMING.world.overlay(overlay));
   lf=w.sim.overlayFor('longcandle')??LONGCANDLE.world.overlay(overlay);
   if(!w.sim.overlayFor('longcandle')){const lookup=w.sim.overlayFor.bind(w.sim);w.sim.overlayFor=(id,...args)=>id==='longcandle'?lf:lookup(id,...args);}
   if(gf.surge().bite){let i=0;for(;i<7200;i++){w.time=i;if(w.radianceCondHeld(gf.surge().bite))break;}check(i<7200,'no biting hours');}
   gf.restore({phase:'idle',ringF:0,witnessed:false,pairsTold:[]});w.gloamPrevPhase='idle';w.gloomZone=surface.id;w.gloomCur=0;
  }
  w.flashes=[];w.texts=[];w.notices=[];w.newsLog=[];
  const patterns={spring:/geyser roars/,shaft:/Delver lingers/,lower:/descend into the dark/,climb:/climb back into the light/,consumed:/dark consumes you/,hauled:/dragged from the deep/,night:/dark itself, risen/,recede:/gloaming is outlasted/,candles:/Candle-war under the gloaming/};
  const pat=patterns[beat],reward=['laden','share','lost'].includes(variant)?(keep===1?'whole':keep===0?'lost':'share'):null;
  const motif=variant==='stock'?'stock':beat==='candles'&&variant?variant:['share','lost'].includes(variant)?reward:beat;
  const fx='world:depth_'+motif,birth=24,ink=new Set(),tiles=[],frames=[];
  const cam=camera(w,r,before,480,300,before);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  let focus=reference?.focus??{...p.pos};
  function trigger(){
   if(beat==='spring'){check(w.devSpawnGeyser(),'no vent on the bank');const mouth=w.caveEntrances.filter(e=>e.kind==='sky_geyser').at(-1);check(mouth,'missing mouth');origin={...mouth.pos};}
   else if(beat==='shaft'){w.placeDescentDelver(cave);check(w.descentSite&&w.actorById(w.descentSite.delverId),'shaft not staffed');origin=w.descentSite.platform;}
   else if(beat==='lower'){p.pos={...w.descentSite.platform};w.descentShaftDwell=100;w.updateDelver(1/60);check(w.descentRun,'shaft dwell failed');origin=w.descentRun.origin;}
   else if(exit){
    if(beat==='climb')w.travelThrough({to:cave.id});
    if(beat==='consumed'){p.survival.set('light',0);w.updateDescent(1/60);}
    if(beat==='hauled'){p.life=0;p.dead=true;w.concludeWipe();}
    check(!w.descentRun&&w.zone.id===cave.id&&w.descentSpent.has(cave.id)&&!p.dead,'failed return');
    if(reward)check((w.meta.essences.coarse??0)-wallet===Math.round(20*keep),'retained haul does not agree with the wallet');
    origin=variant==='stock'?{...w.actorById(w.descentSite.delverId).pos}:{...p.pos};
   }else{
    if(beat==='recede'){gf.restore({phase:'idle',witnessed:true});w.gloamPrevPhase='waning';}
    else{
     gf.restore({phase:'holding',ringF:4,witnessed:beat==='candles',pairsTold:[]});
     gf.update(0,w.devOverlayView());check(gf.gloomOn(surface.id)>=.9,'front did not cover the wood');
     if(beat==='candles')lf.restore({claims:(variant?[variant]:['vigil','convene']).map(kind=>({id:'claim_'+kind,zoneId:surface.id,kind}))});
     w.gloomZone=''; // newly entered the covered ground
    }
    w.updateGloaming(1/60);origin={...p.pos};
    check(beat==='recede'?w.ledger.gloaming_survived:beat==='night'?w.ledger.gloaming_seen:gf.snapshot().pairsTold.includes('longcandle'),'missing front outcome');
   }
   if(!reference)focus={...origin};
  }
  for(let i=0;i<=180;i++){
   const reset=seedGlobalRandom(38991+i);try{if(i===birth)trigger();w.update(1/60);}finally{reset();}
   const f=w.flashes.find(f=>f.fx===fx),rows=[...w.texts,...w.notices],row=rows.find(v=>pat.test(v.text));
   if(i===birth){
    caption=(before?row:w.newsLog.find(v=>pat.test(v.text)))?.text;check(caption,'missing original wording '+rows.map(x=>x.text));
    if(!before){
     if(exit){
      check(w.flashes.some(v=>v.fx==='world:depth_stock')&&!w.flashes.some(v=>v.fx==='world:depth_shaft'),'return did not exclusively open the counter');
      const deposits=w.flashes.filter(v=>['world:depth_whole','world:depth_share','world:depth_lost'].includes(v.fx));
      check(reward?deposits.length===1&&deposits[0].fx==='world:depth_'+reward:deposits.length===0,'payout effect did not agree with the wallet');
     }
     check(f&&Math.hypot(f.pos.x-origin.x,f.pos.y-origin.y)<2&&serializeSnapshot(w,1).flashes.some(x=>x.fx===fx),'source or guest flash missing');check(reference.caption===caption,'wording mismatch');
     r.worldOnly=false;ink.clear();r.render(w);check(![...ink].some(s=>pat.test(s)),'HUD caption');}
   }
   if(!before)check(!row,'combat text still emitted');
   if(i%3)continue;
   const aim=i<birth?{...p.pos}:focus,span=beat==='shaft'?219:167;
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);const draw=()=>{const back=seedGlobalRandom(4277+i);try{return cam.render(aim,span);}finally{back();}};
   ink.clear();const shot=draw();
   if(before&&row){originalCaption(r,opt,w,shot,aim,span,w.notices.includes(row),row.text,ink);if(!original&&ink.has(row.text))original=cam.still('Original announcement',row.text,shot);}
   if(!before&&[39,57,75,93].includes(i)&&f){
    const all=w.flashes;let control;try{w.flashes=all.filter(v=>v!==f);control=draw();}finally{w.flashes=all;}
    const pix=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=pix(shot),b=pix(control);let n=0;
    for(let k=0;k<a.length;k+=4)if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>18)n++;
    if(n>85)visible++;
   }
   tiles.push({tile:shot});if([0,39,63,90,180].includes(i))frames.push(cam.still(({0:'Before',39:'Onset',63:'The sign',90:'Release',180:'Aftermath'})[i],note,shot));
  }
  check(before?original:visible>=3&&!w.flashes.some(v=>v.fx===fx),'unreadable or unexpired '+visible);
  const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]),pairing={at,focus};
  if(before)return {id,paired:true,pairing,original,motion};
  const sites=[{file:'src/engine/world.ts',line}];
  return {id,paired:true,pairing,previousCaption:caption,name,note,frames,motion,defaultFrame:2,archiveOwner:id,archiveSites:sites,recordedAt:sites};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const before=process.argv.includes('--depth-signals-before'),ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(c=>!ids||ids.includes(c.id));if(!selected.length)throw Error('No matching encounters');
 if(!before)for(const c of selected){const old=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8'));c.reference={...old.pairing,caption:old.original.cue};}
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
