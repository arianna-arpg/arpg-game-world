const batch=require('./combat-popup-batch.cjs'),path=require('node:path');
exports.entry=require('./passage-review.cjs').entry+`
import {HOLD_CLASSES,mintHoldState} from './data/harborholds';
import {CONCLAVE} from './packages/defs/conclave';
window.dispatchCourse={HOLD_CLASSES,mintHoldState,CONCLAVE};`;
const rewrites=[["          this.fieldDispatch(`${cls.signal ?? 'watch'}_siege`,`word comes: ${def.name} is under siege`,'#e8a050',def.id);","          this.notice(`word comes: ${def.name} is under siege`, '#e8a050', 14, 'war');"],["          this.fieldDispatch(`${cls.signal ?? 'watch'}_fall`,`${def.name} has fallen to the tide`,'#e85050',def.id);","          this.notice(`${def.name} has fallen to the tide`, '#e85050', 14, 'war');"],["      const rift=z.id.startsWith('demon_');\n      this.fieldDispatch(rift?'riftRoad':'questRoad',rift?'A path opens toward the demon rift!':'A path opens toward your quest!','#c8a8e8',z.id);","      this.notice(z.id.startsWith('demon_') ? 'A path opens toward the demon rift!'\n          : 'A path opens toward your quest!', '#c8a8e8', 15, 'world');"],["      if (info) this.fieldDispatch('observer',info.announce,info.color);","      if (info) this.notice(info.announce, info.color, 18, 'events');"]];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-field-reports',enforce:'pre',transform(src,id){
 if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
 for(const [now,then] of rewrites){if(!src.includes(now))throw Error('Field dispatch writer moved');src=src.replace(now,then);}
 return src;
}}]:[];
const cases=[
 {
  "form": "lantern_siege",
  "name": "Landing under siege",
  "note": "An alarm lantern rises on the landing’s davit as boarding hooks close in.",
  "id": "dispatch-lantern-siege",
  "line": 28927
 },
 {
  "form": "lantern_fall",
  "name": "Landing overrun",
  "note": "The lantern slips down the line and goes dark beside the jetty.",
  "id": "dispatch-lantern-fall",
  "line": 28936
 },
 {
  "form": "bell_siege",
  "name": "Harbor town under siege",
  "note": "A bell swings between its masonry piers as the attackers close.",
  "id": "dispatch-bell-siege",
  "line": 28927
 },
 {
  "form": "bell_fall",
  "name": "Harbor town overrun",
  "note": "The bell tears free and drops between the piers.",
  "id": "dispatch-bell-fall",
  "line": 28936
 },
 {
  "form": "flags_siege",
  "name": "Freeport under siege",
  "note": "Two signal pennants rise to call the fleet while hooks catch the yardarm.",
  "id": "dispatch-flags-siege",
  "line": 28927
 },
 {
  "form": "flags_fall",
  "name": "Freeport overrun",
  "note": "The halyards give and the two pennants slip to different heights.",
  "id": "dispatch-flags-fall",
  "line": 28936
 },
 {
  "form": "riftRoad",
  "name": "A road to the demon rift",
  "note": "Burnt stepping stones draw a road to a split ember fissure.",
  "id": "dispatch-rift-road",
  "line": 58813
 },
 {
  "form": "questRoad",
  "name": "A road to the quest",
  "note": "Survey marks connect into a trail ending at a turquoise expedition pennant.",
  "id": "dispatch-quest-road",
  "line": 58813
 },
 {
  "form": "observer",
  "name": "The Observer lands",
  "note": "Three falling traces converge; an eye opens at their point of impact. The landing’s hidden location stays concealed.",
  "id": "dispatch-observer",
  "line": 58679
 }
];
function encounter({id,form,name,note,line,before}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{arenaStage,camera,originalCaption}=window.pairedCombat;
 const {HOLD_CLASSES,mintHoldState,CONCLAVE}=window.dispatchCourse;
 const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),oldText=ctx.fillText;
 const prev=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds],undo=seedGlobalRandom(253369);
 const check=(v,m)=>{if(!v)throw Error(id+' '+m);};
 try{
  const w=makeSimWorld('warrior',253369),p=w.player,field=w.devMintTileset('meadow',0,8,{seed:6081});check(w.devTravelTo(field),'no field');
  p.pos=arenaStage(w);p.invulnerable=true;
  const guard=w.createMonster('yoke_mauler',3,'enemy');
  guard.pos=w.findFreeSpot({x:p.pos.x+83,y:p.pos.y+20},guard.radius,p.tier);w.actors.push(guard);
  const origin=w.zone.id,at={...p.pos},map=w.zone.map,fx='world:dispatch_'+form;
  const [instrument,beat]=form.split('_'),cls=Object.values(HOLD_CLASSES).find(k=>k.signal===instrument);
  let caption,target,fire,verify;
  if(cls){
   target='review_port_'+cls.id;
   const harbor={...w.zone,id:target,name:{lantern:'Wickwater Landing',bell:'Harrowbell',flags:'The Free Quay'}[instrument],map:{x:map.x+55,y:map.y-37},veiled:false,concealed:false,harborhold:mintHoldState(cls)};
   const hold=harbor.harborhold,fall=beat==='fall';hold.state=fall?'besieged':'open';
   if(fall)hold.fallAt=1e9;else hold.siegeAt=1e9;
   w.zoneMap[target]=harbor;w.visited.add(target);
   caption=fall?harbor.name+' has fallen to the tide':'word comes: '+harbor.name+' is under siege';
   fire=()=>{w.holdSweepAt=0;if(fall)hold.fallAt=w.time;else hold.siegeAt=w.time;};
   verify=()=>check(hold.state===(fall?'fallen':'besieged')&&(!fall||hold.falls===1),'incorrect remote harbor state');
  }else if(form==='observer'){
   const conclave=w.sim.conclaveField??CONCLAVE.world.overlay({seed:712,gate:()=>({active:true})});
   w.sim.conclaveField=conclave;const count=w.sim.incursionField.peek().length;
   caption='An observer has landed; something vast turns its gaze upon this world.';
   fire=()=>{conclave.devMaxIncubation();conclave.update(0,w.simView());};
   verify=()=>check(w.sim.incursionField.peek().length===count+1,'no actual incursion landing');
  }else{
   const demon=form==='riftRoad';
   target=demon?'demon_review_sounding':'review_quest_sounding';
   caption=demon?'A path opens toward the demon rift!':'A path opens toward your quest!';
   fire=()=>{w.zoneMap[target]={...w.zone,id:target,name:demon?'Ash Shoal':'Survey Camp',map:{x:map.x+61,y:map.y+26},floating:true,concealed:false,exits:[],berths:undefined};
    w.floatingZoneIds.add(target);};
   verify=()=>check(!w.zoneMap[target].floating&&w.zoneMap[target].exits.some(e=>e.to!=='?'),'no real road formed');
  }
  const collected=[],ink=new Set(),push=w.notice.bind(w);
  w.notice=(txt,...args)=>{collected.push(txt);return push(txt,...args);};
  ctx.fillText=function(txt,...args){ink.add(txt);return oldText.call(this,txt,...args);};
  s.noticeChannels=Object.fromEntries(['world','war','events','civic'].map(k=>[k,before]));
  s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  w.flashes=[];w.notices=[];w.texts=[];w.newsLog=[];
  const cam=camera(w,r,before,480,300,true),focus={x:at.x+8,y:at.y+9},span=170;
  r.worldOnly=true;r.directorCinematic=true;r.directorFocus=focus;r.setBaseZoom(2);
  const draw=i=>{const restore=seedGlobalRandom(11320+i);try{return cam.render(focus,span);}finally{restore();}};
  for(let k=0;k<8;k++)draw(k);
  const frames=[],tiles=[];let trigger=-1,shown=0,original;
  for(let i=0;i<=222;i++){
   const restore=seedGlobalRandom(22100+i);try{if(i===30)fire();w.update(1/60);}finally{restore();}
   const cues=w.flashes.filter(f=>f.fx===fx);
   if(trigger<0&&(before?collected.includes(caption):cues.length)){
    trigger=i;verify();check(w.zone.id===origin,'wrong viewing zone');
    if(!before){
     const packet=window.odysseyCourse.campaignPacket(w,1).flashes.find(f=>f.fx===fx);
     check(cues.length===1&&packet&&w.newsLog.some(n=>n.text===caption),'missing replicated signal or history');
     if(target){const goal=w.zoneMap[target].map;check(Math.cos(cues[0].chartBearing-Math.atan2(goal.y-map.y,goal.x-map.x))>.99,'wrong bearing');}
     else check(cues[0].chartBearing===undefined,'hidden landing revealed');
    }
   }
   if(i%3)continue;
   ink.clear();const tile=draw(i);const rel=i-trigger;
   if(before&&trigger>=0){
    originalCaption(r,s,w,tile,focus,span,true,caption,ink);
    if(!original&&ink.has(caption))original=cam.still('Original field report',caption,tile);
   }else if(!before){
    check(!collected.includes(caption)&&!ink.has(caption),'caption visible');
    if(cues.length&&rel>12&&i%15===0){
     const all=w.flashes;let other;try{w.flashes=all.filter(f=>f.fx!==fx);other=draw(i);}finally{w.flashes=all;}
     const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=other.getContext('2d').getImageData(0,0,480,300).data;
     let delta=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>24)delta++;
     if(delta>75)shown++;
    }
   }
   const title=({0:'Before',48:'First movement',84:'Fully expressed',126:'Settling',222:'Aftermath'})[i];
   if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
  }
  check(trigger===30&&(before?original:shown>=3&&!w.flashes.some(f=>f.fx===fx)),'trigger or visible lifetime '+JSON.stringify({trigger,shown,collected,form}));
  const motion=cam.pack(tiles,[{label:name,seconds:trigger/60}]),pairing={origin,at,focus,span,trigger};
  if(before)return{id,paired:true,pairing,motion,original};
  const sites=[{file:'src/engine/world.ts',line}];
  if(form==='observer')sites.push({file:'src/packages/overlays/incursion.ts',line:263});
  return{id,name,note,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites,frames,defaultFrame:2,paired:true,pairing,motion};
 }finally{ctx.fillText=oldText;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=prev;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(',');return batch.captureEncounters(win,dir,refresh,process.argv.includes('--field-dispatch-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);
};
