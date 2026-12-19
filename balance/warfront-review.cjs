const batch=require('./combat-popup-batch.cjs'),garrison=require('./garrison-review.cjs');
exports.entry=garrison.entry;
exports.buildPlugins=garrison.buildPlugins;
const {banners}=garrison;
const stages={
 "discover": [
  "A warfront is discovered",
  365,
  "A travel chart unfolds. The faction device appears where the ink spreads across the parchment."
 ],
 "reach": [
  "The frontier advances",
  485,
  "Marching heelprints cross the chart edge. A boundary post drives into the last print."
 ],
 "overrun": [
  "Rivals exchange ground",
  485,
  "The incoming shield shoulders the old owner’s shield off its stand. Both devices belong to the actual contenders."
 ],
 "free": [
  "The road is liberated",
  489,
  "A striped toll arm lifts. Its faction seal drops away, leaving the road open."
 ],
 "throne": [
  "The throne takes root",
  347,
  "Steps settle in sequence, a high seat rises, and its faction device seats in the backrest."
 ],
 "gutter": [
  "An unrooted war gutters out",
  354,
  "A field brazier gives one last flare. The flame falls into embers and its smoke uncoils."
 ],
 "gate": [
  "The throne gate opens",
  377,
  "Twin iron leaves swing apart in a stone arch on the actual entrance to the sanctum."
 ]
};
const factions=Object.keys(banners);
const cases=factions.flatMap((faction,i)=>Object.entries(stages).map(([beat,[label,source,detail]])=>({
 id:'warfront-'+faction+'-'+beat,faction,crest:banners[faction][0],terrain:banners[faction][1],rival:factions[(i+1)%factions.length],beat,label,source,detail
})));
for(const c of cases.filter(c=>c.beat==='gate'))cases.push({...c,id:c.id+'-bearing',bearing:true,label:'A distant throne gate opens',detail:'A warded brass key turns beside the witness. Its faction crest stays upright while the teeth point toward the real entrance.'});
function encounter({id,faction,crest,terrain,rival,beat,label,source,detail,before,bearing,reference}){
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const {CrusadeField,CRUSADE_SURGE:cfg,FACTIONS}=window.campaignReview;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{arenaStage,camera,originalCaption}=window.pairedCombat;
 const reset=seedGlobalRandom(49134),r=__game.renderer,settings=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,settings.floatKinds,settings.noticeChannels];
 try{
  const w=makeSimWorld('warrior',2941),p=w.player;p.level=38;p.invulnerable=true;w.clientActionHook=()=>{};
  const target=w.devMintTileset(terrain,0,11,{seed:66731}),z=w.zoneMap[target];
  const remote=['reach','overrun','free','throne','gutter'].includes(beat);
  if(remote)check(w.devMintTileset('grassland',0,11,{seed:58927}),'missing observer ground');
  w.update(1/60);
  const stage=reference?.observer??arenaStage(w),point=(dx,dy)=>w.findFreeSpot(w.clampPos({x:stage.x+dx,y:stage.y+dy},24),16);
  const observer=point(0,0);p.pos={...observer};
  const gateSite=bearing?point(290,-18):point(51,-9),far=w.farPoint.bind(w);w.farPoint=(n,...args)=>n===440?{...gateSite}:far(n,...args);
  const enemy=w.spawnEventActor(FACTIONS[faction].table,7,'enemy',faction,'front_patrol');enemy.pos=point(54,32);enemy.aiAwakened=true;
  const f=new CrusadeField({seed:118,gate:()=>({active:false,severityMul:1,concurrencyMul:1,ignitionMul:0})},cfg);
  const view={...w.devOverlayView(),byId:w.zoneMap,nodes:[z],currentZoneId:remote?'':target,visited:new Set([target])};
  const plant=(n,side)=>check(f.devIgnite(view,target,n,side),'refused campaign');
  f.update(0,view);
  if(beat==='overrun'||beat==='free'){
    plant(36,beat==='free'?faction:rival);f.update(.51,view);
    check(f.snapshot().lastZoneOwner[target],'initial occupation missing');f.bulletins.length=0;
  }
  const title=side=>(FACTIONS[side].name??side).replace(/^the /,'');
  const name=title(faction),caption=({discover:'You have found '+name+' crusade, and its warfront burns on your map!',reach:"The crusade's front reaches "+z.name+'!',overrun:name+' overrun '+title(rival)+' at '+z.name+'!',free:z.name+' is free of the crusade.',throne:name+' crusade plants its THRONE: a seat of power rises!',gutter:'The '+name+' crusade gutters out; its banner never took root.',gate:'The '+name+" crusade's THRONE GATE stands at "+z.name+'!'})[beat];
  const key='world:warfront_'+crest+'_'+beat,birth=24,rendered=new Set(),cam=camera(w,r,before,480,300,false),tiles=[],frames=[];
  settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.flashes=[];w.notices=[];w.texts=[];ctx.fillText=function(s,...args){rendered.add(s);return fill.call(this,s,...args);};
  let proof,original,visiblePixels=0;
  for(let i=0;i<=174;i++){
   const rewind=seedGlobalRandom(8844+i);
   try{
    if(i===birth){
     if(beat==='discover'){plant(46,faction);const s=f.snapshot();s.crusades[0].discovered=false;f.restore(s);}
     if(beat==='reach'||beat==='overrun')plant(beat==='reach'?49:89,faction);
     if(beat==='throne')plant(99.99,faction);
     if(beat==='gate')plant(126,faction);
     if(beat==='gutter'){plant(16,faction);f.resolveCrusadeZone(target);}
     if(beat==='free')f.resolveCrusadeZone(target);
     w.sim.crusadeField=f;f.update(.51,view);
     check(f.bulletins.some(b=>b.text===caption),'field never produced '+caption+'; got '+f.bulletins.map(b=>b.text));
    }
    for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
    w.update(1/60);
   }finally{rewind();}
   if(i===birth){
    if(before)check(w.notices.some(n=>n.text===caption),'native notice missing');
    else{
     const gate=beat==='gate'&&!bearing,snap=window.roadReview.roadSnapshot(w,1);
     const fx=gate?w.realmGatesView().find(v=>v.crest===crest):w.flashes.find(v=>v.fx===key);
     check(fx,'missing '+key+' '+w.flashes.map(v=>v.fx));
     const wire=gate?snap.crusadeGates?.find(v=>v.crest===crest):snap.flashes.find(v=>v.fx===key);check(wire,'missing client cue');
     if(beat==='overrun')check(wire.campaignRival?.crest===cfg.heraldry[rival],'lost displaced device');
     if(gate)check(w.crusadePortals.some(v=>Math.hypot(v.pos.x-fx.pos.x,v.pos.y-fx.pos.y)<1),'gate position');
     if(bearing){const at=w.crusadePortals[0].pos;check(Math.cos(fx.chartBearing-Math.atan2(at.y-p.pos.y,at.x-p.pos.x))>.999,'wrong entrance bearing');}
     if(remote&&['reach','free','overrun'].includes(beat)&&Math.hypot(z.map.x-w.zone.map.x,z.map.y-w.zone.map.y)>0)check(Math.cos(fx.chartBearing-Math.atan2(z.map.y-w.zone.map.y,z.map.x-w.zone.map.x))>.999,'chart bearing');
     check(w.newsLog.some(n=>n.text===caption)&&!w.notices.some(n=>n.text===caption),'news routing');
     r.worldOnly=false;r.directorCinematic=false;rendered.clear();const undo=seedGlobalRandom(7309);try{r.render(w);}finally{undo();}check(!rendered.has(caption),'combat HUD painted text');proof=true;
    }
   }
   if(i%3)continue;
   const focus={x:observer.x+(beat==='gate'&&!bearing?22:0),y:observer.y-9},span=beat==='gate'?186:156;
   r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);rendered.clear();
   const shot=()=>{const undo=seedGlobalRandom(7299+i);try{return cam.render(focus,span);}finally{undo();}};
   const tile=shot();
   if(!before&&[45,69,96,120].includes(i)){
     const flashes=w.flashes,gates=w.crusadePortals;let control;
     try{w.flashes=flashes.filter(v=>v.fx!==key);if(beat==='gate'&&!bearing)w.crusadePortals=[];control=shot();}finally{w.flashes=flashes;w.crusadePortals=gates;}
     const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=control.getContext('2d').getImageData(0,0,480,300).data;
     let n=0;for(let k=0;k<a.length;k+=4)if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>20)n++;
     visiblePixels=Math.max(n,visiblePixels);
   }
   if(before&&w.notices.some(n=>n.text===caption)){originalCaption(r,settings,w,tile,focus,span,true,caption,rendered);if(!original&&rendered.has(caption))original=cam.still('Original war report',caption,tile);}
   if(!before){
    check(!rendered.has(caption),'retired notice painted');
    if(beat==='gate')check(!rendered.has('the sanctum gate stands open'),'unrequested gate prompt');
   }
   tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Faction device',108:'Settlement',174:'Aftermath'})[i],detail,tile));
  }
  check(before?original:proof&&visiblePixels>=120&&!w.flashes.some(v=>v.fx===key),'missing visible animation or release; changed pixels '+visiblePixels);
  if(!before&&beat==='gate')check(w.realmGatesView().some(g=>g.crest===crest),'open entrance disappeared');
  const motion=cam.pack(tiles,[{label,seconds:birth/60}]),pairing={target,faction,rival,beat,observer,birth,gateSite};
  if(before)return {id,paired:true,pairing,motion,original};
  const sites=[{file:'src/packages/overlays/crusade.ts',line:source}];
  if(beat==='gate'&&!bearing)sites.push({file:'src/data/gateVisuals.ts',line:95});
  return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:name+' · '+label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,settings.floatKinds,settings.noticeChannels]=saved;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const pick=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!pick||pick.includes(c.id));
 if(!selected.length)throw Error('No matching warfront encounter');
 const before=process.argv.includes('--warfront-before');
 // The baseline clearing is also the revised camera position, even when live terrain art changes the candidate ordering.
 if(!before){
   const fs=require('node:fs'),path=require('node:path');
   for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 }
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};