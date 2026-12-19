const batch=require('./combat-popup-batch.cjs'),hunt=require('./hunt-retreat-review.cjs');
exports.entry=hunt.entry+`
import {serializeSnapshot as huntSignSnapshot} from './net/snapshot';
window.huntSignSnapshot=huntSignSnapshot;`;
exports.buildPlugins=hunt.buildPlugins;
const quarry=[
  ['wilds_behemoth','Gorehorn','splitHoof','split hooves and ochre clods'],
  ['hunt_knucker','Knucker','scaleLoop','overlapping scale ridges and beads of river water'],
  ['hunt_barghest','Barghest','sootPad','soot-black pads and rising ash'],
  ['hunt_wendigo','Wendigo','longDigits','long knuckle marks and pale splinters'],
  ['hunt_roc','Roc','downwash','wing-fanned dust and falling quills'],
  ['hunt_chimera','Chimera','mixedSpoor','mismatched paw, hoof and serpent marks'],
  ['hunt_draugr','Draugr','ironHeel','iron boot treads and loose rivet-shaped grit'],
];
const labels={trail:'The trail moves on',locate:'The lair is located',here:'The lair is here',arrival:'First sight',escape:'An open escape',stand:'A cornered stand'};
const notes={trail:'Flattened grass lifts in sequence toward the next road. The quarry is still unknown.',locate:'A resting hollow resolves into the quarry’s first identifiable sign. Outbound impressions lead toward the lair.',here:'The resting hollow settles in place. The quarry has been found on this ground.',arrival:'Incoming impressions converge on the newly sighted beast.',escape:'Widening strides carry the trail away through the exit.',stand:'A braking scrape ends in two planted marks that turn back toward the hunter.'};
const sites={arrival:8846,stand:15458,escape:15473,here:15498,locate:15498,trail:15501};
const cases=quarry.flatMap(([monster,name,shape,material],i)=>(i===0?['trail','locate','here','arrival','escape','stand']:['locate','arrival','escape','stand']).map(mode=>({
  id:'quarry-'+(mode==='trail'?'unknown':name.toLowerCase())+'-'+mode,monster,name,mode,shape,material,title:labels[mode],note:notes[mode],site:sites[mode]
})));
function encounter({id,monster,name,mode,shape,material,title,note,site,before,cameraPath}){
  const {camera,arenaStage,originalCaption}=window.pairedCombat,{seedGlobalRandom}=window.familyReview;
  const restore=seedGlobalRandom(19103),check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  const r=__game.renderer,c=document.getElementById('game').getContext('2d'),fill=c.fillText,settings=__game.settings();
  const saved=[settings.floatKinds,settings.noticeChannels];
  try{
    const w=window.startHuntReview(1907),hf=w.sim.huntField,zone='crossroads',p=w.player;
    w.loadZone(zone);p.invulnerable=true;const row=hf.surge().beasts.find(b=>b.defId===monster);
    const trail=['trail','locate','here'].includes(mode), blocked=mode==='stand'||mode==='here';
    const safe=e=>e.to!=='?'&&w.zoneMap[e.to]?.objective.kind==='safe';
    const good=e=>e.to==='?'||w.zoneMap[e.to]&&!safe(e)&&e.to!==zone&&!w.zoneMap[e.to].floating&&!w.zoneMap[e.to].eventOwned&&!w.zoneMap[e.to].pocket&&w.zoneMap[e.to].caveDepth==null;
    const exit=w.exits.find(blocked?safe:good);check(exit,'missing road for fixture');
    // Keep the real gate and its definition matched when narrowing this seeded crossroads to one available road.
    w.exits=[exit];const edge=w.zone.exits[exit.defIndex];w.zone={...w.zone,exits:[{...edge}]};w.exits=[{...exit,defIndex:0}];
    const center=arenaStage(w),theta=Math.atan2(exit.pos.y-center.y,exit.pos.x-center.x),out={x:Math.cos(theta),y:Math.sin(theta)};
    const mid=trail||mode==='arrival'?center:w.clampPos({x:exit.pos.x-44*out.x,y:exit.pos.y-44*out.y},24);
    const origin=w.findFreeSpot(mid,16,p.tier);
    const save={seq:2,hunt:{id:'hunt_sign_course',beastDefId:monster,faction:row.faction,lairZoneId:zone,lairCoord:{x:0,y:0},currentZoneId:zone,revealed:!trail,tracksTotal:mode==='trail'?3:1,tracksFound:trail?0:1,lifeFrac:trail||mode==='arrival'?1:.52,phaseIdx:trail||mode==='arrival'?-1:0}};
    // Keep both versions on the same traversable clearing; the native materializer still owns all spawned objects.
    w.farPoint=()=>({...origin});
    if(mode!=='arrival'){hf.restore(save);w.placeHuntContent(w.zone);}
    const beast=()=>w.huntBeast;let subject=beast(),point=trail?w.huntFootprintView()?.pos:subject?.pos??origin;
    check(point,'no native tracks');point={...point};p.pos=w.findFreeSpot({x:point.x-55*out.x-12*out.y,y:point.y-55*out.y+12*out.x},p.radius,p.tier);
    if(!trail&&mode!=='arrival')check(subject&&!subject.dead&&Math.hypot(point.x-exit.pos.x,point.y-exit.pos.y)<72,'quarry not at gate');
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['world','war','civic','events'].map(k=>[k,before]));
    w.texts=[];w.flashes=[];w.notices=[];const ink=new Set(),emitted=[];
    const text=w.text.bind(w),notice=w.notice.bind(w);
    w.text=(...a)=>{emitted.push(a[1]);return text(...a);};w.notice=(...a)=>{emitted.push(a[0]);return notice(...a);};
    c.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
    const cam=camera(w,r,before,480,300,false),tiles=[],frames=[],birth=18,last=174;
    let original,caption,dest,matched=false,bearing;
    const beat=mode==='here'?'den':mode==='locate'?'lair':mode;
    const key='world:huntSign_'+(mode==='trail'?'unread':shape)+'_'+beat;
    const span=mode==='here'?340:mode==='arrival'||mode==='stand'?295:260;
    const lead=mode==='here'?35:mode==='escape'||mode==='locate'?27:mode==='trail'?18:0;
    const focus={x:point.x+lead*out.x,y:point.y-4+lead*out.y};
    const follow=mode==='arrival'||mode==='stand',path=[],view={...focus,span};
    let visible=0,readFrames=0;
    for(let i=0;i<=last;i++){
      const reset=seedGlobalRandom(83762+i);
      try{
        if(i===birth){
          if(trail){
            p.pos=w.findFreeSpot({x:point.x-24*out.x,y:point.y-24*out.y},p.radius);
            // At a dead end the beast can field in THIS zone on the same tick. Give the two native
            // placements different clearings, just as the ordinary far-point search would.
            if(mode==='here')w.farPoint=()=>w.findFreeSpot({x:point.x+98*out.x,y:point.y+98*out.y},36);
            w.huntFootprintDwell=hf.surge().dwellSeconds-1/120;
            w.updateHunt(1/60);const state=hf.peek();dest=state.currentZoneId;
            check(!w.huntFootprintView()&&state.revealed===(mode!=='trail')&&(mode==='here'?dest===zone:dest!==zone),'track read did not advance');
            caption=(mode==='trail'?'Beast Tracks · ':'Cornered · ')+(w.zoneMap[dest]?.name??dest);
          }else if(mode==='arrival'){
            hf.restore(save);w.placeHuntContent(w.zone);subject=beast();
            check(subject?.defId===monster&&subject.tag==='hunt_beast','materialization');caption=subject.name+' — the hunt is on!';
          }else{
            subject.aiFleeing=true;subject.aiFleeGoal={...exit.pos};w.onFleeArrive(subject);dest=hf.peek().currentZoneId;
            check(mode==='stand'?dest===zone&&!subject.aiFleeing&&w.actors.includes(subject):dest!==zone&&!w.actors.includes(subject),'escape outcome');
            caption=mode==='stand'?subject.name+' is cornered — it turns to fight!':subject.name+' flees to '+(w.zoneMap[dest]?.name??dest)+'!';
          }
          if(!before){
            const fx=w.flashes.find(f=>f.fx===key);check(fx&&fx.recoveryCueTier===p.tier,'missing physical sign '+key);
            check(Math.hypot(fx.pos.x-point.x,fx.pos.y-point.y)<5,'sign did not originate at the read');
            const wire=window.huntSignSnapshot(w,1).flashes.find(f=>f.fx===key);
            check(wire&&wire.facing===fx.facing&&wire.recoveryCueTier===fx.recoveryCueTier,'co-op sign lost its floor or facing');
            if(trail)check(w.newsLog.some(n=>n.text===caption),'trail destination lost from history');
            check(w.flashes.filter(f=>f.fx===key).length===1,'duplicate hunt cue');
            bearing=fx.facing;
            if(['trail','locate','escape'].includes(mode))check(Math.cos(bearing-Math.atan2(exit.pos.y-point.y,exit.pos.x-point.x))>.98,'wrong road bearing');
            if(mode==='stand')check(Math.cos(bearing-Math.atan2(p.pos.y-point.y,p.pos.x-point.x))>.98,'wrong defensive facing');
            matched=true;
          }
        }
        for(const a of [...w.actors])if(a!==p&&!a.dead&&(a!==subject||i>=birth))window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
      }finally{reset();}
      if(i%3)continue;
      r.directorCinematic=false;r.worldOnly=false;ink.clear();
      // Match the original camera move exactly on the revised track. Keep the spoor AND a
      // charging quarry in view as the encounter opens, then settle back onto the ground.
      if(follow){
        if(cameraPath)Object.assign(view,cameraPath[i/3]);
        else{
          const hold=Math.max(0,Math.min(1,(158-i)/34)),body=subject?.pos??point;
          const dx=(body.x-point.x)*hold,dy=(body.y-point.y)*hold;
          const fit=Math.max(span,Math.abs(dx)+126,(Math.abs(dy)+108)/.625);
          const blend=.41;view.x+=(focus.x+dx*.5-view.x)*blend;view.y+=(focus.y+dy*.5-view.y)*blend;
          view.span+=(Math.min(1000,fit)-view.span)*blend;
        }
        path.push({...view});
        if(subject&&i>=birth&&i<=115){
          readFrames++;
          if(Math.abs(subject.pos.x-view.x)<view.span*.48&&Math.abs(subject.pos.y-view.y)<view.span*.29)visible++;
        }
      }
      // A leaping Chimera can more than double the field of view. Back the native camera
      // out before cropping, so a wide excerpt still consists entirely of rendered terrain.
      r.setBaseZoom(Math.min(2.1, 900/view.span));
      const tile=cam.render(view,view.span);
      if(before&&caption&&emitted.includes(caption)){
        originalCaption(r,settings,w,tile,view,view.span,trail,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original announcement',caption,tile);
      }
      if(!before)check(!(caption&&ink.has(caption))&&!ink.has('Beast Tracks'),'painted combat prompt');
      tiles.push({tile});
      if([0,39,72,105,168].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Reading the ground',105:'Settling',168:'Aftermath'})[i],note,tile));
    }
    check(before?original:matched&&!emitted.includes(caption)&&!w.flashes.some(f=>f.fx===key),'caption or sign lifetime: '+caption+' / '+emitted);
    if(follow)check(visible>=readFrames*.85,'quarry left the camera during its sign: '+visible+'/'+readFrames);
    const motion=cam.pack(tiles,[{label:title,seconds:birth/60}]),pairing={point,focus,span,gate:exit.pos,birth,mode,monster,...(follow?{cameraPath:path}:{}),...(dest?{dest}:{})};
    if(before)return {id,paired:true,pairing,original,motion};
    const refs=[{file:'src/engine/world.ts',line:site}];
    return {id,paired:true,pairing,motion,frames,defaultFrame:2,previousCaption:caption,name:'Great Hunt · '+(mode==='trail'?'Unknown quarry':name)+' · '+title,note:note+(mode==='trail'?'':' Look for '+material+'.'),archiveOwner:id,archiveSites:refs,recordedAt:refs};
  }finally{c.fillText=fill;[settings.floatKinds,settings.noticeChannels]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const chosen=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!chosen||chosen.includes(c.id));
  if(!selected.length)throw Error('Unknown quarry encounter');
  const before=process.argv.includes('--quarry-signs-before');
  const entries=selected.map(c=>{
    if(before||!['arrival','stand'].includes(c.mode))return c;
    const file=require('node:path').join(base,'combat-popup-review',c.id+'.original.json');
    const cameraPath=JSON.parse(require('node:fs').readFileSync(file,'utf8')).pairing.cameraPath;
    if(cameraPath?.length!==59)throw Error('Missing original camera path: '+c.id);
    return {...c,cameraPath};
  });
  return batch.captureEncounters(win,base,refresh,before,entries,encounter);
};
