// Native map comparisons. Capture Chromium's actual composited map and anchored
// acknowledgement at the same viewport, input tick and 20 Hz in both builds.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
async function stage({form,before}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview;
 const {arenaStage}=window.pairedCombat,ui=__game.ui,settings=__game.settings();
 const restoreSeed=seedGlobalRandom(19009),w=makeSimWorld('warrior',19009),priorWorld=ui.getWorld;
 const flags=[settings.floatKinds,settings.noticeChannels,settings.mapLabels,settings.mapChart];
 const zid=w.devMintTileset('meadow',0,8,{seed:6081});w.devTravelTo(zid);
 const p=w.player;p.pos=arenaStage(w);
 const dest='review_waypoint_'+form,dim=form==='high'?'aetherial':'surface';
 const places={high:'Cloud Stair',unmade:'The Crown Road',hunted:'The Waystone'};
 const at=w.zone.map;
 w.zoneMap[dest]={...w.zone,id:dest,name:places[form],dimension:dim,veiled:false,concealed:false,map:{x:at.x+110,y:at.y+32}};
 w.visited.add(dest);w.discoveredWaypoints.add(dest);w.discoveredDimensions.add(dim);
 if(form==='hunted'){
  const foe=w.createMonster('yoke_mauler',3,'enemy');foe.pos={x:p.pos.x+48,y:p.pos.y};w.actors.push(foe);
 }
 settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(o=>[o.id,before]));
 settings.noticeChannels=Object.fromEntries(['world','war','civic','events'].map(k=>[k,before]));
 ui.getWorld=()=>w;ui.openMapTab('map');ui.mapDimension=dim;ui.refreshMap();
 const map=document.getElementById('world-map'),svg=map.querySelector('#world-map-svg');
 // Use the normal map camera, focused on the selected stone, with room above it.
 const pos=w.zoneMap[dest].map,box=ui.mapBox;
 ui.mapZoom=2;ui.mapPan={x:pos.x-box.minX-box.w/2,y:pos.y-box.minY-box.h/2};svg.setAttribute('viewBox',ui.mapViewBox());
 if(form==='unmade')w.zoneMap.review_unmade_seat={...w.zone,id:'review_unmade_seat',wpExclusionRadius:28,map:{x:pos.x+8,y:pos.y}};
 // Finish painting the real chart before either take. Its asynchronous raster
 // must not arrive halfway through a comparison and mask the acknowledgement.
 const wanted=settings.mapChart==='painted'?ui.atlasInputs(w,dim):null;
 if(wanted){
  let ready=false;
  for(let n=0;n<600&&!ready;n++){
   ui.syncAtlas(svg);
   ready=ui.atlasShown.base===wanted.base.key&&(!wanted.window||ui.atlasShown.window===wanted.window.key);
   if(!ready)await new Promise(resolve=>setTimeout(resolve,12));
  }
  if(!ready)throw Error('map tiles failed to settle');
  await new Promise(resolve=>setTimeout(resolve,170));
 }
 const node=map.querySelector('[data-wp="'+dest+'"]'),rect=node?.getBoundingClientRect(),mapRect=svg.getBoundingClientRect();
 if(!rect?.width||!mapRect.width)throw Error('missing waypoint '+dest);
 const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
 const width=360,height=225;
 const crop={x:Math.round(Math.max(0,Math.min(innerWidth-width,cx-width/2))),y:Math.round(Math.max(0,Math.min(innerHeight-height,cy-132))),width,height};
 const oldRaf=window.requestAnimationFrame;let frame,birth=0;
 window.requestAnimationFrame=cb=>{frame=cb;return 1;};
 const mark=()=>document.querySelector('canvas[data-waypoint-block]');
 window.passageMapTake={
  step(i){
   if(i===7){
    if(!map.contains(document.elementFromPoint(cx,cy)))throw Error('waypoint behind another panel '+document.elementFromPoint(cx,cy)?.id);
    birth=performance.now();node.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:cx,clientY:cy}));
    if(w.zone.id!==zid||(!before&&mark()?.dataset.waypointBlock!==form))throw Error('wrong map outcome '+form);
   }
   if(i>7&&frame&&mark())frame(birth+(i-7)*50);
   if(i===19&&!before){
    const el=mark(),b=el?.getBoundingClientRect();
    const pulse=map.querySelector('[data-waypoint-pulse="'+form+'"]');
    if(!pulse || Number(pulse.getAttribute('stroke-opacity'))<=.2)throw Error('selected waypoint never lit');
    const rgb=getComputedStyle(pulse).fill.match(/\d+/g).map(Number);
    if(rgb[0]<=rgb[1]+45||rgb[0]<=rgb[2]+45)throw Error('blocked waypoint lost its warning red');
    if(!b||!el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((n,j)=>j%4===3&&n>100)||
       b.left<crop.x||b.right>crop.x+width||b.top<crop.y||b.bottom>crop.y+height)throw Error('map animation outside the capture '+JSON.stringify([b,crop]));
   }
   if(i===50&&(mark()||map.querySelector('[data-waypoint-pulse]')))throw Error('unexpected lingering map cue');
  },
  close(){window.requestAnimationFrame=oldRaf;if(ui.mapOpen)ui.toggleMap();ui.getWorld=priorWorld;[settings.floatKinds,settings.noticeChannels,settings.mapLabels,settings.mapChart]=flags;restoreSeed();}
 };
 return crop;
}
function stagePortal({form,before}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{arenaStage}=window.pairedCombat;
 const undo=seedGlobalRandom(19009),w=makeSimWorld('warrior',19009),p=w.player;
 const ctl=__game.ui.portalButton,oldWorld=ctl.world,s=__game.settings(),oldOptions={...s.portalButton},oldKinds=s.floatKinds,oldNews=s.noticeChannels;
 if(form==='home')w.loadZone(window.odysseyCourse.START_ZONE);
 else {const z=w.devMintTileset('meadow',0,8,{seed:6081});w.devTravelTo(z);}
 p.pos=arenaStage(w);
 if(form==='fallen')p.downed=true;
 if(form==='occupied'){
  const m=w.createMonster('yoke_mauler',3,'enemy');m.pos={x:p.pos.x+24,y:p.pos.y};w.actors.push(m);
  if(!w.devGrabSeizeMe('pin'))throw Error('no live pin');
 }
 if(form==='sealed')w.zone.townPortals=false;
 if(form==='unmoored')w.townPortalDestination='unconfigured';
 if(form==='severed'){
  w.enterSidezone({kind:'cave_entrance',pos:{...p.pos},seed:1844});
  w.caveReturn={...w.caveReturn,kind:'missing-return-kind'};
 }
 const retry=form==='casting'||form==='waiting',expected=form==='casting'?'occupied':form;
 if(retry){
  if(!w.castTownPortal())throw Error('initial cast was refused');
  if(form==='waiting'){
   for(let j=0;j<120&&!w.townPortals.length;j++)w.update(1/60);
   if(!w.townPortals.length||!(p.cooldowns.get('town_portal')>0))throw Error('no live portal recovery');
  }else if(!p.casting)throw Error('no live utility cast');
 }
 if(!(before&&retry)&&!w.townPortalRefusal())throw Error('portal test did not reach refusal');
 s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(o=>[o.id,before]));
 s.noticeChannels=Object.fromEntries(['world','war','events','civic'].map(x=>[x,before]));
 Object.assign(s.portalButton,{visibility:'always',anchor:({home:'menu',occupied:'right',sealed:'beside',fallen:'right',casting:'beside',waiting:'right',unmoored:'menu',severed:'beside'})[form]});
 ctl.world=()=>w;ctl.sync(true,false);ctl.seat();
 const b=ctl.element,initial=b.getBoundingClientRect(),start=w.time;
 const width=208,height=130;
 const crop={x:Math.round(Math.max(0,Math.min(innerWidth-width,initial.x+initial.width/2-width/2))),y:Math.round(Math.max(0,Math.min(innerHeight-height,initial.y+initial.height/2-88))),width,height};
 let motion=false,lit=false,peak;
 window.passageMapTake={
  step(i){
   if(!retry||i<=10)w.time=start+i/20;else for(let j=0;j<3;j++)w.update(1/60);
   if(i===10){
    if(form==='occupied'||form==='fallen'||form==='severed')w.requestMeta({t:'townPortal'});
    else b.click();
   }
   ctl.sync(true,false);ctl.seat();
   const sign=b.querySelector('[data-portal-block]');
   if(!before&&i>=10&&i<26){
    if(sign?.dataset.portalBlock!==expected || (i===10 && b.getAttribute('aria-disabled')!=='true')||(!retry&&w.townPortals.length)||w.flashes.some(f=>f.fx==='world:passage_'+expected))throw Error(form+' refusal was not exclusive to the HUD');
    if(Math.abs(b.getBoundingClientRect().x-initial.x)>.5)motion=true;
    if(sign.getContext('2d').getImageData(0,0,sign.width,sign.height).data.some((v,j)=>j%4===3&&v>90))lit=true;
    if(i===21){
     const rect=sign.getBoundingClientRect();
     if(rect.top<crop.y||rect.bottom>crop.y+height||rect.left<crop.x||rect.right>crop.x+width)throw Error('HUD cue cropped '+form);
     peak=w.player.portalRefusal?.form;
     const packet=window.odysseyCourse.campaignPacket(w,1);
     if(!packet.actors.some(actor=>actor.portalRefusal?.form===expected))throw Error('peer lost the portal refusal');
    }
   }
   if(i===76&&retry&&(w.townPortals.length!==1||p.casting||p.cooldowns.get('town_portal')>0))throw Error('retry interfered with utility cast');
   if(i===76&&!before&&(!motion||!lit||sign||b.style.translate||peak!==expected))throw Error(form+' recoil, ink or expiry failed');
  },
  close(){ctl.world=oldWorld;Object.assign(s.portalButton,oldOptions);s.floatKinds=oldKinds;s.noticeChannels=oldNews;ctl.sync(true,false);ctl.seat();undo();}
 };
 return crop;
}
async function pack({images,name,note,portal}){
 const width=portal?480:360,height=portal?300:225,last=images.length-1;
 const {camera}=window.pairedCombat,cam=camera(__game.world(),__game.renderer,true,width,height),tiles=[];
 for(const url of images){const im=new Image();im.src=url;await im.decode();tiles.push({tile:im});}
 const still=(i,title)=>{const c=document.createElement('canvas');c.width=width;c.height=height;c.getContext('2d').drawImage(tiles[i].tile,0,0,width,height);return cam.still(title,note,c);};
 return {motion:cam.pack(tiles,[{label:portal?name:'Waypoint pressed',seconds:portal?.5:.35}]),frames:[still(0,portal?'Portal ready for input':'Map open'),still(12,'First movement'),still(22,'Fully expressed'),still(35,'Settling'),still(last,'Aftermath')],original:still(22,'Original control response')};
}
exports.capture=async(win,base,refresh,before,rows,portal=false)=>{
 const dir=path.join(base,'combat-popup-review');fs.mkdirSync(dir,{recursive:true});
 const wc=win.webContents,js=source=>wc.executeJavaScript(source);
 await js('__game.hydrated()');
 await js("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
 for(const row of rows){
  refresh();const {form,line,caption}=row,id=portal?row.id:'passage-map-'+form,name=portal?row.name:row.name+' · Map view';
  const note=(portal?'The Town Portal control recoils under the refusal sign. ':'The selected waypoint lights up on the open map. ')+row.note;
  const crop=await js('('+(portal?stagePortal:stage).toString()+')('+JSON.stringify({form,before})+')');
  try{
   const images=[];
   for(let i=0;i<=(portal?76:50);i++){
    const error=await js('(()=>{try{window.passageMapTake.step('+i+');return null;}catch(e){return e.stack;}})()');
    if(error)throw Error(error);
    const image=await wc.capturePage(crop,{stayHidden:true});
    assert.ok(!image.isEmpty(),'empty native map capture');
    images.push(image.resize({width:portal?480:360,height:portal?300:225}).toDataURL());
   }
   const {motion,frames,original}=await js('('+pack.toString()+')('+JSON.stringify({images,name,note,portal})+')');
   const first=path.join(dir,id+'.original.json');
   if(before)fs.writeFileSync(first,JSON.stringify({original,originalMotion:motion,crop}));
   else{
    const prior=JSON.parse(fs.readFileSync(first,'utf8'));assert.deepEqual(crop,prior.crop);delete prior.crop;
    assert.deepEqual(motion.markers,prior.originalMotion.markers);assert.notEqual(motion.image,prior.originalMotion.image);
    const sites=['casting','waiting'].includes(form)?[]:[{file:'src/engine/world.ts',line}];
    fs.writeFileSync(path.join(dir,id+'.encounter.json'),JSON.stringify({id,name,note,previousCaption:caption,defaultFrame:2,...(sites.length?{archiveOwner:'passage-'+form,archiveSites:sites,recordedAt:sites}:{}),motion,frames,...prior}));
   }
   console.log(id+' · '+motion.count+' native UI '+(before?'original':'text-off')+' frames');
  }finally{await js('window.passageMapTake.close(); delete window.passageMapTake');}
 }
 assert.equal(await js('__game.crash().fatal'),null);
};