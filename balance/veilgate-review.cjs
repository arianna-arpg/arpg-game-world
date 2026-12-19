// Capture the live court door and the actual ward release. Only hold the
// initial spawn until the camera is ready. Use the same ground on both runs.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./chamber-review.cjs').entry+`
import {courtLord as vCourt} from './packages/courts';
import {allEncounterSpecs as vSpecs} from './packages/registry';
import {serializeSnapshot as vPacket} from './net/snapshot';
window.gateReview={vCourt,vPacket,breach:()=>vSpecs().find(d=>d.id==='breach')};`;
// Replay the former announcement, including the old behind-body ward.
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
 name:'previous-vessel-introductions',enforce:'pre',
 transform(src,id){
   const path=id.split('?')[0].replaceAll('\\','/');
   if(path.endsWith('/src/engine/world.ts'))return src.replace("        announceCue: lord.arrivalArt ? COURT_ENTRANCES[lord.arrivalArt] : undefined,",'');
   if(path.endsWith('/src/render/vis/arenaBindings.ts'))return src.replace("      if(material==='kiln'||material==='palate')paintCourtMantle(c,material==='kiln'?'rose':'hunger',age);",'').replace('else { c.translate(0,16-7','{ c.translate(0,16-7');
   if(path.endsWith('/src/data/worldMoments.ts'))return src.replaceAll("stage: 'manifest', worn:true, upright:true, raised:true","stage: 'manifest'");
 }
}];
const cases=[
 ['ashkarra','Rose Furnace','kilnManifest','The last binding releases its furnace. A petal of flame points toward the vessel.'],
 ['thulvane','The Stillness','veilgate_rime','Cold climbs the vessel in shelves of rime. The distant frost needle points toward its source.'],
 ['vexira','Arclight Span','veilgate_arc','Separated conductors close the circuit around the vessel. A fork of current indicates its direction.'],
 ['nulgrave','The Gnawing Dark','palateManifest','The last binding releases its hunger. Curled tendrils open toward the vessel.'],
].flatMap(([lord,title,form,note])=>[false,true].map(far=>({
 lord,form,far,note,name:title+' · '+(far?'distant bearing':'vessel appears'),id:'veilgate-'+lord+(far?'-bearing':'-arrival')
})));
function encounter({lord,form,far,note,id,name,before}){
 const {seedGlobalRandom,makeSimWorld}=window.familyReview,{clearing,camera,originalCaption}=window.pairedCombat;
 const {vCourt,vPacket,breach}=window.gateReview,meta=vCourt(lord),def=breach();
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const opt=__game.settings(),r=__game.renderer,restore=seedGlobalRandom(20891);
 const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom];
 try{
   const w=makeSimWorld('warrior',11037),p=w.player;
   w.loadZone('crossroads');p.invulnerable=true;w.classClaimNextAt=1e8;w.meta.xpNeeded=1e8;
   const spawn=w.spawnArenaBoss.bind(w);
   let pending;
   w.spawnArenaBoss=spec=>{pending=spec;return null;};
   w.enterCourtDomain({lordId:lord,phase:'door',doorAt:{...p.pos},def});
   w.spawnArenaBoss=spawn;
   const ward=w.arenaWard;
   if(ward)while(ward.seals.length>1)w.breakArenaSeal(ward.seals[0]);
   check(ward||pending,'court missing');
   const at=clearing(w,p,80,[],235);
   check(at,'no arena stage');
   const near={x:at.x-90,y:at.y+18};
   let there=at;
   if(far){
     let best=0;
     for(let y=35;y<w.arena.h-35;y+=26)for(let x=35;x<w.arena.w-35;x+=26){
       const pt={x,y},d=Math.hypot(x-at.x,y-at.y);
       if(d>best&&!w.pointInSolid(x,y,30,0)&&(!w.walk||w.walk.isWalkable(x,y))&&w.clampPos(pt,30).x===x&&w.clampPos(pt,30).y===y){
         there=pt;best=d;
       }
     }
     check(best>150,'no distant spot '+[best,w.arena.w,w.arena.h]);
   }
   p.tier=0;p.pos={...(far?at:near)};
   w.farPoint=()=>({...there});
   const focus=far?{x:at.x,y:at.y-15}:{x:at.x-20,y:at.y-3},span=far?243:303;
   const expected='world:'+form,guide='world:veilgate_'+lord+'_guide';
   const calls=[],feed=w.notice.bind(w);
   w.notice=(msg,...args)=>{calls.push(msg);return feed(msg,...args);};
   w.flashes=[];w.notices=[];w.texts=[];
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
   opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,before]));
   r.worldOnly=true;r.directorCinematic=true;r.setBaseZoom(2);
   const cam=camera(w,r,before,480,300,true),frames=[],tiles=[],ink=new Set();
   const draw=i=>{const end=seedGlobalRandom(7239+i);try{return cam.render(focus,span);}finally{end();}};
   for(let i=0;i<4;i++)draw(i);
   let boss,caption,original,visible=0,position;
   for(let i=0;i<180;i++){
     const end=seedGlobalRandom(7520+i);
     try{
       if(i===27){
         if(ward)w.breakArenaSeal(ward.seals[0]);else spawn(pending);
         boss=w.actors.find(a=>a.tag==='court_vessel'&&!a.dead);
         check(boss?.defId===meta.vessel,'wrong vessel');
         position={...boss.pos};
         caption=meta.deeds.manifest.replace('{name}',window.chamberReview.monsters[boss.defId].name);
         check(calls.includes(caption)===before,'wrong announcement '+[caption,...calls]);
         check(w.newsLog.some(e=>e.text===caption),'missing history');
         if(!before){
           const wire=vPacket(w,1).flashes;
           check(wire.filter(f=>f.fx===expected).length===1,'wrong number of body effects');
           check(wire.filter(f=>f.fx===guide).length===Number(far),'wrong guide count');
           if(far)check(w.flashes.find(f=>f.fx===guide)?.bearingActorId===boss.id,'lost direction');
         }
       }
       if(i>=27)w.update(1/60);else w.time+=1/60;
     }finally{end();}
     if(i%3)continue;
     const tile=draw(i);
     if(before&&caption){
       originalCaption(r,opt,w,tile,focus,span,true,caption,ink);
       if(!original&&ink.has(caption))original=cam.still('Announcement',caption,tile);
     }
     const key=far?guide:expected;
     if(!before&&i%12===0&&w.flashes.some(f=>f.fx===key)){
       const all=w.flashes;let base;
       try{w.flashes=all.filter(f=>f.fx!==key);base=draw(i);}finally{w.flashes=all;}
       const pix=x=>x.getContext('2d').getImageData(0,0,480,300).data,a=pix(tile),b=pix(base);
       let n=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>48)n++;
       if(n>50)visible++;
     }
     const k=[12,39,66,99,177].indexOf(i);
     if(k>=0)frames.push(cam.still(['Before','Opening','Arrival','Settling','Aftermath'][k],note,tile));
     tiles.push({tile});
   }
   check(before?original:visible>=3&&!w.flashes.some(f=>[expected,guide].includes(f.fx)),'visibility '+visible);
   const motion=cam.pack(tiles,[{label:name,seconds:27/60}]);
   const result={paired:true,id,pairing:{position,focus,span,zone:w.zone.id,caption},motion};
   if(before)return {...result,original};
   const sites=[{file:'src/engine/world.ts',line:20457}];
   return {...result,name,note,frames,defaultFrame:2,recordedAt:sites,archiveSites:sites,archiveOwner:'spawnArenaBoss',previousCaption:caption,relatedCaptions:[caption]};
 }finally{
   [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels]=saved;
   r.setBaseZoom(saved[5]);restore();
 }
}
exports.inspectBatches=(win,dir,refresh)=>{
 const selected=process.env.POPUP_REVIEW_CASE?.split(',');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--veilgate-before'),cases.filter(c=>!selected||selected.includes(c.id)),encounter);
};
