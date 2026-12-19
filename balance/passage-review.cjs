const batch=require('./combat-popup-batch.cjs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
exports.entry=require('./field-study-review.cjs').entry+`
import {TOWN_PORTAL_CFG as reviewPortal} from './data/townportals';
import {equipCosmetic as reviewDress} from './meta/cosmetics';
window.passageCourse={portal:reviewPortal,dress:reviewDress};`;
const original=[
 ["src/engine/world.ts","    const block = this.townPortalBlock(seat) ?? (seat.actor.casting?'occupied':\n      (seat.actor.cooldowns.get(TOWN_PORTAL_CFG.skillId)??0)>0?'waiting':null);","    const block = this.townPortalBlock(seat);"],
 ["src/engine/world.ts","if (seat.actor.casting) return this.denyTownPortal(seat,'occupied');","if (seat.actor.casting) return false;"],
 ["src/engine/world.ts","if (cast) { seat.actor.portalRefusal=undefined; return true; }\n    return this.denyTownPortal(seat,'waiting');","return cast;"],
 ["src/ui/portalbutton.ts","      b.setAttribute('aria-disabled',String(disabled));","      b.disabled=disabled;\n      b.setAttribute('aria-disabled',String(disabled));"],
 ["src/engine/world.ts","    if(this.nearCampfire() && this.campfireCd<=0) put(this.stationAnchor('campfire')?.pos","    if (this.nearCampfire()) put(this.stationAnchor('campfire')?.pos"],
 [
  "src/engine/world.ts",
  "    const block = this.townPortalBlock(seat);\n    if (block) {\n      void rand(-10,10); // Preserve the retired floater's simulation draw.\n      return this.denyTownPortal(seat,block);\n    }",
  "    const reason = this.townPortalRefusal(seat);\n    if (reason) { this.text(seat.actor.pos, reason, TOWN_PORTAL_CFG.color, 13); return false; }"
 ],
 [
  "src/engine/world.ts",
  "    void rand(-10,10); // former floater jitter\n    const mark = this.passageReport('opened',sourcePos,seat.actor.tier,'portal-open:'+seat.id);\n    mark.portalTrace = { kit: cosmeticPortalLoadout(this,seat.id), clock:this.time };",
  "    this.text(sourcePos, 'Town Portal', TOWN_PORTAL_CFG.color, 14);"
 ],
 [
  "src/engine/world.ts",
  "          const mark = this.passageReport('frayed',view.pos,view.tier,'portal-close:'+seat.id);\n          mark.portalTrace = { kit: view.cosmeticLoadout ?? cosmeticPortalLoadout(this,seat.id), clock:this.time };",
  "          this.notice('The old return passage has faded.', TOWN_PORTAL_CFG.color, 14, 'world');"
 ],
 [
  "src/engine/world.ts",
  "    const hearth = this.stationAnchor('campfire');\n    this.passageReport('banked',hearth?.pos ?? this.player.pos,hearth?.tier ?? this.player.tier,'campfire-banked');",
  "    this.notice('You bank the campfire — the wilds stir anew.', '#ffb84a', 16, 'world');\n    this.flashes.push({\n      fx: worldMoment('campfireBanked'),\n      pos: vec(this.player.pos.x, this.player.pos.y), radius: 120,\n      color: '#ff9a3a', life: 0.7, maxLife: 0.7,\n    });"
 ],
 [
  "src/engine/world.ts",
  "      this.passageRefusal('high',this.localSeat);\n      onBlocked?.('high');",
  "      this.text(this.player.pos, 'no road bends that high — the realm must be crossed', '#9fc0e8', 13);"
 ],
 [
  "src/engine/world.ts",
  "      this.passageRefusal('unmade',this.localSeat);\n      onBlocked?.('unmade');",
  "      this.text(this.player.pos, 'too close to the seat of the Unmade to attune a path', '#d05050', 13);"
 ],
 [
  "src/engine/world.ts",
  "      this.passageRefusal('hunted',this.localSeat);\n      onBlocked?.('hunted');",
  "      this.text(this.player.pos, 'cannot waypoint while hunted', '#d05050', 13);"
 ],
 [
  "src/engine/world.ts",
  "    const distance = dist(this.player.pos,a.pos) / CAMPFIRE_RADIUS;\n    return { pos:a.pos, progress:clamp(this.campfireDwell/CAMPFIRE_DWELL,0,1),\n      strength:clamp((1-distance)/.3,0,1), cooling:this.campfireCd>0 };",
  "    return { pos: a.pos, text: 'Linger to refresh the wilds.' };"
 ],
 [
  "src/render/renderer.ts",
  "    const fire = world.campfireHint();\n    if(fire) paintBankingTools(this.ctx,fire.pos,fire.progress,fire.strength,fire.cooling);\n    const tracker = world.trackerHint();",
  "    const tracker = world.trackerHint();"
 ],
 [
  "src/render/renderer.ts",
  "      ctx.save();\n      if(p.opening !== undefined){\n        const pose=passageOpenPose(p.opening);\n        ctx.scale(pose.width,pose.height);ctx.globalAlpha*=pose.alpha;\n      }\n      drawCosmeticPortal(ctx, p.cosmeticLoadout, world.time);\n      ctx.restore();",
  "      drawCosmeticPortal(ctx, p.cosmeticLoadout, world.time);"
 ],
 [
  "src/render/renderer.ts",
  "      { h: world.salvageHint(), ink: '#aac0f0' },",
  "      { h: world.campfireHint(), ink: '#ffc878' },\n      { h: world.salvageHint(), ink: '#aac0f0' },"
 ]
];
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-travel-reports',enforce:'pre',transform(src,id){
 const file=path.relative(root,id.split('?')[0]).split(path.sep).join('/');
 const rows=original.filter(([f])=>f===file);
 if(!rows.length)return;
 for(const [,now,then] of rows){if(!src.includes(now))throw Error('Travel writer moved '+file);src=src.replace(now,then);}
 return src;
}}]:[];
const cases=[
 {"id":"passage-casting","form":"casting","name":"Town Portal · Press during a cast","note":"The occupied hourglass acknowledges the second press while the first portal finishes opening."},
 {"id":"passage-waiting","form":"waiting","name":"Town Portal · Recovering","note":"A spark travels along an incomplete portal rim when a second cast is attempted during recovery."},
 {
  "id": "passage-fallen",
  "form": "fallen",
  "skin": false,
  "name": "Town Portal · A fallen hand",
  "note": "The key slips from a gauntlet that cannot hold it."
 },
 {
  "id": "passage-occupied",
  "form": "occupied",
  "skin": false,
  "name": "Town Portal · An occupied hand",
  "note": "An hourglass turns while another action holds the traveller."
 },
 {
  "id": "passage-home",
  "form": "home",
  "skin": false,
  "name": "Town Portal · Already in town",
  "note": "A lit house and returning thread point to the return-passage mechanic."
 },
 {
  "id": "passage-sealed",
  "form": "sealed",
  "skin": false,
  "name": "Town Portal · Sealed ground",
  "note": "An iron portcullis drops across a stone arch."
 },
 {
  "id": "passage-unmoored",
  "form": "unmoored",
  "skin": false,
  "name": "Town Portal · No safe destination",
  "note": "A brass compass needle hunts for a safe bearing."
 },
 {
  "id": "passage-severed",
  "form": "severed",
  "skin": false,
  "name": "Town Portal · Unstable cave route",
  "note": "A slat drops out of a rope bridge as its two ends come apart."
 },
 {
  "id": "passage-opened",
  "form": "opened",
  "skin": false,
  "name": "Town Portal · Cast the passage",
  "note": "Threads lift from the footing as the cast opens a traversable doorway."
 },
 {
  "id": "passage-petal-opened",
  "form": "opened",
  "skin": true,
  "name": "Town Portal · Cast the rose-petal passage",
  "note": "The Wardrobe’s petal rings unfold in the caster’s rose color."
 },
 {
  "id": "passage-frayed",
  "form": "frayed",
  "skin": false,
  "name": "Town Portal · Expired return",
  "note": "The spent return door pinches to a seam and loose strands fall away."
 },
 {
  "id": "passage-petal-frayed",
  "form": "frayed",
  "skin": true,
  "name": "Town Portal · Expired rose-petal return",
  "note": "The returning caster’s own Wardrobe effect collapses with the door."
 },
 {
  "id": "passage-high",
  "form": "high",
  "skin": false,
  "name": "Waypoint · Road to the Aetherial",
  "note": "A flight of stone steps climbs into cloud and runs out of road."
 },
 {
  "id": "passage-unmade",
  "form": "unmade",
  "skin": false,
  "name": "Waypoint · The Unmade’s exclusion",
  "note": "A broken crown takes root through the last stones of the route."
 },
 {
  "id": "passage-hunted",
  "form": "hunted",
  "skin": false,
  "name": "Waypoint · Hunted at the waypoint",
  "note": "A line of fresh claw prints closes around the waypoint stone."
 },
 {
  "id": "passage-banked",
  "form": "banked",
  "skin": false,
  "name": "Campfire · Bank the coals",
  "note": "Ash banks close over the hearth and sparks rise from the fire as the wilds refresh."
 },
 {
  "id": "passage-hearth",
  "form": "hearth",
  "skin": false,
  "name": "Campfire · Linger at the campfire",
  "note": "A rake draws coals toward the fire as the real campfire dwell builds."
 }
];
const captions={"fallen":"Cannot open a portal now.","occupied":"Finish the current action first.","home":"Use your return portal to leave town.","sealed":"Town portals are sealed here.","unmoored":"No safe portal destination is configured.","severed":"This passage has no stable return route.","high":"no road bends that high — the realm must be crossed","unmade":"too close to the seat of the Unmade to attune a path","hunted":"cannot waypoint while hunted","opened":"Town Portal","frayed":"The old return passage has faded.","banked":"You bank the campfire — the wilds stir anew.","hearth":"Linger to refresh the wilds."};
const lines={"high":62512,"unmade":62524,"hunted":62534,"banked":19081,"opened":19009,"frayed":19049,"hearth":25930};
function encounter({id,form,skin,name,note,caption,line,before}){
 const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera,arenaStage,originalCaption}=window.pairedCombat;
 const {START_ZONE,campaignPacket}=window.odysseyCourse,{portal,dress}=window.passageCourse;
 const r=__game.renderer,opt=__game.settings(),brush=document.getElementById('game').getContext('2d');
 const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels],oldDraw=r.drawFlash,oldText=brush.fillText;
 const undo=seedGlobalRandom(19009),check=(v,m)=>{if(!v)throw Error(id+' '+m);},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const waypoint=['high','unmade','hunted'].includes(form),hearth=['banked','hearth'].includes(form);
 const block=!waypoint&&!hearth&&form!=='opened'&&form!=='frayed',notice=form==='frayed'||form==='banked',fx='world:passage_'+form;
 try{
  const w=makeSimWorld('warrior',19009),p=w.player;
  w.account.features.add(window.studyCourse.features.CAMPFIRE);
  let field;
  if(hearth){field=w.devMintTileset('meadow',0,8,{seed:6081});check(field&&w.devTravelTo(field),'expedition setup');w.loadZone(START_ZONE);}
  else if(form==='home')w.loadZone(START_ZONE);
  else {const zid=w.devMintTileset('meadow',0,8,{seed:6081});check(zid,'no seeded field');w.devTravelTo(zid);}
  if(form==='severed'){
   w.enterSidezone({kind:'cave_entrance',pos:{...p.pos},seed:1844});check(w.caveReturn&&!w.zoneMap[w.zone.id],'expected an off-graph cave');
   // Reproduce an older incomplete return ladder while keeping the real minted cave.
   w.caveReturn={...w.caveReturn,kind:'review-missing-return-kind'};
  }
  p.pos=hearth?{...w.stationAnchor('campfire').pos}:arenaStage(w);
  p.facing=0;p.sheet.setBase('detectability',0);p.invulnerable=true;w.meta.xpNeeded=1e8;
  if(skin){check(dress(w.account,'portalSkin','portal_petals')&&dress(w.account,'portalRecolor','portal_rose'),'wardrobe setup');}
  const origin=w.zone.id,at={...p.pos};
  let source={...at},fire,verify,trigger=-1,priorDwell=false,blocked,entry=-1,armed=false,route,probeOpen,expectedSkin;
  if(hearth){
   const hearthAt=w.stationAnchor('campfire').pos;source={...hearthAt};
   for(let j=0;j<24&&!route;j++){
    const a=j*Math.PI/12,x=Math.cos(a),y=Math.sin(a);
    const stops=[98,79,62,44].map(d=>({x:source.x+x*d,y:source.y+y*d}));
    if(stops.every(v=>dist(w.clampPos(v,p.radius),v)<2)&&w.lineOfSight(stops[0],stops[3],0,0)){
     p.pos=stops[3];if(w.nearCampfire())route={start:stops[0],x:-x,y:-y};
    }
   }
   check(route,'no approach');p.pos={...route.start};
   // A remembered expedition gives the refresh a real, observable consequence.
   check(w.zoneMemory.has(field),'expedition was not remembered');
   verify=()=>check(!w.zoneMemory.has(field),'campfire failed to refresh');
   fire=()=>{};
  }else if(form==='opened'||form==='frayed'){
   const prepare=()=>{check(w.castTownPortal(),'eligible cast refused');for(let j=0;j<90;j++)w.update(1/60);
    check(w.townPortals.length===1,'cast did not open');};
   expectedSkin=skin?'portal_petals':undefined;
   if(form==='opened'){
    source=w.findFreeSpot({x:at.x+portal.spawnOffset,y:at.y},18,p.tier);
    fire=()=>{check(w.castTownPortal()&&!w.townPortals.length,'cast spawned before completion');};
    verify=()=>{const view=w.townPortalViews()[0];check(view&&dist(source,view.pos)<1&&view.cosmeticLoadout?.slots.portalSkin===expectedSkin,'incorrect portal endpoint or skin');};
   }else{
    prepare();const link=w.townPortals[0];p.pos={...link.sourcePos};w.localSeat.lastActedAt=-100;
    check(w.updateTownPortals(portal.dwellSeconds+.1)&&w.zone.id===START_ZONE,'outbound transit failed');
    const v=w.townPortalViews()[0];source={...v.pos};
    p.pos=w.findFreeSpot({x:source.x+125,y:source.y},p.radius);w.updateTownPortals(0);
    check(w.zoneMemory.delete(origin),'source had no remembered generation');
    p.pos={...source};
    fire=()=>{w.localSeat.lastActedAt=-100;w.updateTownPortals(portal.dwellSeconds-.15);
     check(w.townPortals.length===1,'expired without dwelling');w.updateTownPortals(.16);};
    verify=()=>check(!w.townPortals.length&&w.zone.id===START_ZONE,'expired door still traversable');
   }
  }else if(waypoint){
   const dest='review_waypoint_'+form,originMap=w.zone.map;
   w.zoneMap[dest]={...w.zone,id:dest,name:form==='high'?'Cloud Stair':form==='unmade'?'The Crown Road':'The Waystone',map:{x:originMap.x+50,y:originMap.y+5},dimension:form==='high'?'aetherial':'surface'};
   if(form==='unmade')w.zoneMap.review_unmade_seat={...w.zone,id:'review_unmade_seat',map:{x:originMap.x+58,y:originMap.y+5},wpExclusionRadius:28};
   if(form==='hunted'){check(w.devGrabSpawn('goblin_grunt')||w.devGrabSpawn('glasskin_aper'),'no hunter');w.actors.at(-1).pos=w.findFreeSpot({x:p.pos.x+58,y:p.pos.y+8},12);}
   w.discoveredWaypoints.add(dest);
   fire=()=>check(!w.travelToWaypoint(dest,k=>{blocked=k;}),'waypoint travel succeeded');
   verify=()=>check(w.zone.id===origin&&(before||blocked===form),'wrong waypoint refusal');
  }else{
   if(form==='fallen')p.downed=true;
   if(form==='occupied'){const holder=w.createMonster('yoke_mauler',Math.max(3,p.level),'enemy');holder.pos=w.findFreeSpot({x:at.x+27,y:at.y},holder.radius);p.invulnerable=false;w.actors.push(holder);check(w.devGrabSeizeMe('pin')&&holder.gripping?.id===p.id,'live clinch never landed');at.x=p.pos.x;at.y=p.pos.y;source={...at};}
   if(form==='sealed')w.zone.townPortals=false;
   if(form==='unmoored')w.townPortalDestination='review_missing_town';
   fire=()=>check(w.townPortalRefusal()===caption&&!w.castTownPortal(),'wrong refusal '+w.townPortalRefusal());
   verify=()=>check(!w.townPortals.length&&!p.casting,'refusal created a portal');
  }
  const focus={x:source.x,y:source.y-(hearth?5:form==='opened'||form==='frayed'?16:11)},span=hearth?238:form==='opened'||form==='frayed'?200:155;
  const cam=camera(w,r,before,480,300,true);r.worldOnly=true;r.directorCinematic=true;r.directorFocus=focus;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(o=>[o.id,before]));opt.noticeChannels=Object.fromEntries(['world','war','civic','events'].map(k=>[k,before]));
  const words=[],ink=new Set(),drawn=new Set(),tiles=[],frames=[];
  brush.fillText=function(s,...args){ink.add(s);return oldText.call(this,s,...args);};
  r.drawFlash=function(f,...args){if(f.fx)drawn.add(f.fx);return oldDraw.call(this,f,...args);};
  const say=w.text.bind(w),news=w.notice.bind(w);
  w.text=(at,s,...args)=>{words.push(s);return say(at,s,...args);};w.notice=(s,...args)=>{words.push(s);return news(s,...args);};
  w.flashes=[];w.notices=[];w.texts=[];w.newsLog=[];
  let still,shown=0,finished=false;
  for(let j=0;j<7;j++)cam.render(focus,span);
  const finalTick=hearth?270:228;
  for(let i=0;i<=finalTick;i++){
   const seed=seedGlobalRandom(20100+i);
   try{
    if(i===30&&!hearth)fire();
    if(hearth){if(i>=12&&dist(p.pos,source)>43)w.moveActor(p,route.x,route.y,1/60);w.update(1/60);}
    else if(i>30){if(form!=='opened')w.clientActionHook=()=>{};w.update(1/60);}
   }finally{seed();}
   const clue=hearth?w.campfireHint():null;if(clue&&entry<0)entry=i;
   if(clue?.progress>0&&clue.progress<1)priorDwell=true;
   const cues=w.flashes.filter(f=>f.fx===fx),happened=form==='hearth'?!!clue:before?words.includes(caption):cues.length>0;
   if(trigger<0&&happened){
    trigger=i;
    if(form!=='hearth')verify();
    if(!before&&form!=='hearth'){
     check(cues.length===1&&!words.includes(caption)&&w.newsLog.some(n=>n.text===caption),'unexpected popup or duplicate');
     const cue=cues[0],wire=campaignPacket(w,1).flashes.find(f=>f.fx===fx);
     check(wire&&dist(cue.pos,(block||waypoint)?{x:at.x,y:at.y-p.radius-14}:source)<1,'wrong origin');
     if(form==='opened'||form==='frayed')check(wire.portalTrace?.kit.slots.portalSkin===expectedSkin,'wardrobe lost on wire');
     if(form==='opened')check(w.townPortalViews()[0].opening<.1,'door popped in');
    }
   }
   if(i%3)continue;
   const draw=()=>{const seed=seedGlobalRandom(63890+i);try{return cam.render(focus,span);}finally{seed();}};
   ink.clear();drawn.clear();const tile=draw();
   if(before&&trigger>=0){
    if(form!=='hearth')originalCaption(r,opt,w,tile,focus,span,notice,caption,ink);
    if(!still&&ink.has(caption))still=cam.still('Original travel report',caption,tile);
   }else if(!before){
    check(!ink.has(caption)&&!words.includes(caption),'retired report printed');
    const test=form==='hearth'?clue&&!clue.cooling&&clue.strength>.45&&i%12===0:cues.length>0&&i>trigger+10&&i%9===0;
    if(test){
     const was=form==='hearth'||drawn.has(fx),all=w.flashes,get=w.campfireHint;let plain;
     try{if(form==='hearth')w.campfireHint=()=>null;else w.flashes=all.filter(f=>f.fx!==fx);plain=draw();}
     finally{w.flashes=all;w.campfireHint=get;}
     const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=plain.getContext('2d').getImageData(0,0,480,300).data;let count=0;
     for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>16)count++;
     if(was&&count>48)shown++;
    }
   }
   tiles.push({tile});const rel=trigger<0?-1:i-trigger;
   const title=i===0?'Before':rel>=15&&frames.length===1?'First movement':rel>=39&&frames.length===2?'Fully expressed':rel>=65&&frames.length===3?'Settling':i===finalTick?'Aftermath':null;
   if(title)frames.push(cam.still(title,note,tile));
  }
  if(hearth){verify();if(!before)check(priorDwell,'no partial campfire dwell');}
  check(trigger>=0&&(before?still:shown>=3&&!w.flashes.some(f=>f.fx===fx)),'legibility '+JSON.stringify({trigger,shown,words,pos:p.pos,source}));
  if(waypoint){
   // Exercise the player's actual SVG map button and its animated acknowledgement.
   const ui=__game.ui,oldWorld=ui.getWorld,oldRaf=window.requestAnimationFrame;
   const dest='review_waypoint_'+form,dim=w.zoneMap[dest].dimension,map=document.getElementById('world-map');
   const target='[data-wp="'+dest+'"]',sign=()=>document.querySelector('canvas[data-waypoint-block]');
   let tick;
   try{
    w.visited.add(dest);w.discoveredDimensions.add(dim);
    if(form==='hunted')w.actors.filter(a=>a.team==='enemy'&&!a.dead).at(-1).pos={x:p.pos.x+36,y:p.pos.y};
    ui.getWorld=()=>w;ui.openMapTab('map');ui.mapDimension=dim;ui.refreshMap();
    ui.mapZoom=2;const pos=w.zoneMap[dest].map,box=ui.mapBox;
    ui.mapPan={x:pos.x-box.minX-box.w/2,y:pos.y-box.minY-box.h/2};map.querySelector('#world-map-svg').setAttribute('viewBox',ui.mapViewBox());
    window.requestAnimationFrame=cb=>{tick=cb;return 1;};
    const node=map.querySelector(target);check(node&&node.getBoundingClientRect().width,'no visible waypoint on map');
    if(form==='unmade'){
     // Rendering a freshly discovered chart may lay out the nodes. Place the
     // exclusion seat alongside the waypoint in that actual chart layout.
     const pos=w.zoneMap[dest].map;
     w.zoneMap.review_unmade_seat.map={x:pos.x+8,y:pos.y};
    }
    const birth=performance.now();node.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    check(w.zone.id===origin,'map travelled on rejection');
    if(before)check(!sign(),'unexpected sign in historical map');
    else{
     const mark=sign();check(mark?.dataset.waypointBlock===form&&mark.getAttribute('aria-label')===caption,'map did not acknowledge '+form);
     tick(birth+600);const bits=mark.getContext('2d').getImageData(0,0,mark.width,mark.height).data;
     check(bits.some((v,i)=>i%4===3&&v>100),'empty animated map sign');
     const next=tick;ui.refreshMap();next(birth+800);check(mark.isConnected,'map refresh dropped sign');
     const bounds=map.querySelector(target).getBoundingClientRect(),b=mark.getBoundingClientRect();
     const panel=map.getBoundingClientRect(),scale=panel.width/map.offsetWidth;
     const min=panel.x+map.clientLeft*scale;
     const expectedLeft=Math.max(min,Math.min(min+map.clientWidth*scale-b.width,bounds.x+bounds.width/2-b.width/2));
     check(Math.abs(expectedLeft-b.x)<2,'map anchor '+JSON.stringify([bounds.toJSON(),b.toJSON(),expectedLeft,innerWidth,mark.style.left]));
     tick(birth+3000);check(!mark.isConnected,'map sign failed to clear');
    }
   }finally{window.requestAnimationFrame=oldRaf;if(ui.mapOpen)ui.toggleMap();ui.getWorld=oldWorld;}
  }
  const motion=cam.pack(tiles,[{label:name,seconds:trigger/60}]),pairing={source,focus,span,trigger,caption};
  if(before)return{id,paired:true,pairing,motion,original:still};
  const sites=[{file:'src/engine/world.ts',line}];
  return{id,name,note,paired:true,pairing,motion,frames,defaultFrame:2,previousCaption:caption,archiveOwner:id,archiveSites:sites,recordedAt:sites};
 }finally{r.drawFlash=oldDraw;brush.fillText=oldText;[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels]=saved;undo();}
}
exports.inspectBatches=async(win,dir,refresh)=>{
 const map=process.argv.some(a=>a.startsWith('--passage-map-'));
 const before=process.argv.includes(map?'--passage-map-before':'--passage-before'),filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(c=>!filter||filter.includes(c.id)).map(c=>({...c,caption:captions[c.form],line:lines[c.form]??18986}));
 if(!rows.length)throw Error('No passage cases selected');
 if(map)return require('./passage-map-clips.cjs').capture(win,dir,refresh,before,rows.filter(r=>['high','unmade','hunted'].includes(r.form)));
 const refusals=new Set(['fallen','occupied','home','sealed','unmoored','severed','casting','waiting']);
 const hud=rows.filter(r=>refusals.has(r.form)),field=rows.filter(r=>!refusals.has(r.form));
 if(hud.length)await require('./passage-map-clips.cjs').capture(win,dir,refresh,before,hud,true);
 if(field.length)await batch.captureEncounters(win,dir,refresh,before,field,encounter);
};
