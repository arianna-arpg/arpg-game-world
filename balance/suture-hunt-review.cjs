const batch=require('./combat-popup-batch.cjs'),shared=require('./bonewright-review.cjs');
exports.entry=shared.entry+`
import {AMALGAMATION as huntPkg} from './packages/defs/amalgamation';
import {packageSeed as huntPkgSeed} from './packages/registry';
import {Rng as HuntRng} from './core/rng';
window.huntField=seed=>huntPkg.world.overlay({seed,gate:()=>({active:false})});
window.huntSiteId=(seed,stage,roster,champion)=>{
 for(let i=0;i<100;i++){
   const id='review-hunt-'+i,token=id+':def:'+stage;
   let hash=0x811c9dc5;for(const ch of token)hash=Math.imul(hash^ch.charCodeAt(0),0x01000193);
   if(roster[new HuntRng((huntPkgSeed(seed,'amalgamation')^hash)>>>0).int(0,roster.length-1)]===champion)return id;
 }
 throw Error('Missing natural quarry roll');
};`;
exports.buildPlugins=shared.buildPlugins;
const roles=[["bonelord","cage"],["fleshweaver","loom"],["gravewarden","latch"]],organs=["heart","skull","ribs","claws","maw","legs","eyes","spine","gut","hide","lung","trigger_hand","powder_gut","chambered_eye"];
const labels={"issue":"The Bonewright chooses a quarry","chart":"A hunt is marked on the chart","mark":"The quarry wears its warrant","trail":"Locating the moving quarry","home":"The return journey","claim":"The recovered specimens","empty":"The search turns up empty"};
const cases=[...roles.flatMap(([name,cut])=>['issue','chart','mark','trail','home'].map(beat=>({id:'suture-hunt-'+name+'-'+beat,name,cut,beat,label:labels[beat]}))),
 ...organs.map((part,i)=>({id:'suture-hunt-sample-'+part.replaceAll('_','-'),name:roles[i%3][0],cut:roles[i%3][1],part,beat:'claim',label:labels.claim})),
 {id:'suture-hunt-empty',name:'bonelord',cut:'stitch',beat:'empty',label:labels.empty}];
function encounter({id,name,cut,beat,label,part,before,reference}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {arenaStage,camera,originalCaption}=window.pairedCombat,r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const reset=seedGlobalRandom(207317),settings=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 // A quarry name is also a legitimate boss-bar label. Observe the two announcement
 // painters directly so the text-off check still works with functional HUD labels present.
 const noticeMethods=['drawTexts','drawNoticeFeed'],popupRendered=new Set(),saved=noticeMethods.map(k=>r[k]);
 let inPopup=0;
 for(const [i,k] of noticeMethods.entries())r[k]=function(...args){
   inPopup++;try{return saved[i].apply(this,args);}finally{inPopup--;}
 };
 try{
   const w=makeSimWorld('warrior',2951),p=w.player;p.level=38;w.meta.xpNeeded=10000000;p.invulnerable=true;w.clientActionHook=()=>{};
   const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
   const target=w.devMintTileset('meadow',0,16,{seed:773311}),z=w.zone;
   const booking=['issue','chart','empty'].includes(beat),death=['claim','home'].includes(beat);
   const remote=beat==='home'||beat==='trail',champion='amalgam_'+name;
   const center=reference?.center??arenaStage(w),observer=w.findFreeSpot(w.clampPos({x:center.x-(remote?211:45),y:center.y+19},30),p.radius);
   p.pos={...observer};
   const home=booking?z:Object.values(w.zoneMap).find(n=>n.id!==z.id&&n.map&&(n.dimension??'surface')===(z.dimension??'surface')&&Math.hypot(n.map.x-z.map.x,n.map.y-z.map.y)>0);
   check(home,'no home zone');w.visited.add(home.id);
   const siteId=window.huntSiteId(w.manifest.seed,0,window.huntField(317).surge().minibossIds,champion);
   const active={id:siteId,zoneId:home.id,stage:0,partsNeeded:3,chosenParts:[],offered:[],quest:death?'hunt':'offer',
     minibossZoneId:death?z.id:null,minibossDefId:death?champion:null,bossLifeFrac:1};
   let seed=reference?.seed??317;
   if(part&&!reference){
     // Choose a natural roll containing this specimen. Run the actual kill against a fresh copy of that seed.
     for(let n=1;n<=2000;n++){
       const trial=window.huntField(Math.imul(n,2654435761)>>>0);trial.restore({seq:1,active});trial.onMinibossSlain();
       if(trial.peek()?.offered.includes(part)){seed=Math.imul(n,2654435761)>>>0;break;}
     }
   }
   const field=window.huntField(seed);field.restore({seq:1,active});w.sim.amalgamationField=field;
   const far=w.farPoint.bind(w);w.farPoint=(n,...args)=>n===420||n===field.surge().farFrom?{...center}:far(n,...args);
   const dwell=w.updateAmalgamation.bind(w);w.updateAmalgamation=()=>{};
   if(booking){w.placeAmalgamation(z);for(let j=0;j<35;j++)dwell(1/60);}
   if(death)w.placeAmalgamMiniboss(z);
   const quarry=()=>w.actors.find(a=>!a.dead&&a.tag==='amalgam_miniboss');
   let mob=quarry(),caption='',offers=[],where,impact;
   const key='world:suture_'+cut+'_'+beat,notice=booking?beat!=='empty':death;
   const shape={cage:'the Bonelord’s fan of ossuary ribs',loom:'the Fleshweaver’s red shuttle and spools',latch:'the Gravewarden’s iron coffin latch',stitch:'the empty needle case'}[cut];
   const detail={issue:'The Bonewright fits '+shape+' into the open warrant.',chart:'A folded chart opens to show the quarry’s zone relative to the Bonewright.',mark:'The warrant opens on the living quarry and remains on its body.',trail:'A fragment of the warrant turns toward the moving quarry.',claim:'The Bonewright’s folio opens on the fallen quarry to show the actual graft choices.',home:'A return chart unfolds with the Bonewright’s instrument wrap on the home pin.',empty:'The search needle tests the empty mounts and the case shuts without a destination.'}[beat];
   const tiles=[],frames=[],rendered=new Set(),cam=camera(w,r,before,480,300,false),birth=24;
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
   opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
   w.flashes=[];w.texts=[];w.notices=[];
   ctx.fillText=function(s,...a){rendered.add(s);if(inPopup)popupRendered.add(s);return fill.call(this,s,...a);};
   let found,original,visiblePixels=0;
   for(let i=0;i<=174;i++){
     const undo=seedGlobalRandom(552913+i);
     try{
       if(booking&&i<birth)dwell(1/60);
       if(i===birth){
         if(booking){
           const all=w.zoneMap;
           try{
             if(beat==='empty')w.zoneMap={[z.id]:z};
             for(let j=0;j<3;j++)dwell(1/60);
           }finally{w.zoneMap=all;}
           const dest=field.minibossTarget();where=dest?w.zoneMap[dest]:null;
           if(beat==='empty')check(!dest&&field.peek().quest==='offer','invented quarry');
           else check(field.minibossIn(dest)?.defId===champion&&where,'wrong quarry/destination '+dest);
           caption=dest?'Slay the undead at '+where.name+', then return. (M)':'The Bonewright finds no quarry nearby…';
         }else if(death){
           check(mob,'native hunt target missing');impact={...mob.pos};
           const cleave=makeSkillInstance(SKILLS.cleave,1);
           for(let j=0;j<30&&!mob.dead;j++)w.resolveHit(p,cleave,mob,1,0,{physical:mob.maxLife()*300},true);
           offers=field.peek().offered;where=home;check(mob.dead&&field.peek().quest==='choose'&&w.ledger.amalgam_parts_gathered===1&&offers.length>=2&&(!part||offers.includes(part)),'kill did not produce the real offers');
           caption='Slain. Return to the Bonewright to choose a part. (M)';
         }else{check(!quarry(),'quarry arrived before its cue');field.acceptQuest(z.id,champion);w.placeAmalgamMiniboss(z);mob=quarry();check(mob?.defId===champion,'native quarry missing');caption=mob.name;}
       }
       w.update(1/60);
     }finally{undo();}
     if(i<birth&&!booking&&!death)check(!quarry()&&!w.flashes.some(v=>v.fx===key),'premature arrival or guide');
     if(i===birth){
       if(before)check((notice?w.notices:w.texts).some(v=>v.text===caption),'original missing '+caption+' '+w.notices.map(n=>n.text)+' '+w.texts.map(n=>n.text));
       else{
         const snap=window.roadReview.roadSnapshot(w,1),fx=w.flashes.find(v=>v.fx===key),wire=snap.flashes.find(v=>v.fx===key);check(fx&&wire,'missing '+key+' '+w.flashes.map(f=>f.fx));
         if(beat==='mark')check(fx.arrivalActorId===mob.id&&snap.actors.some(a=>a.quarryCut===cut),'detached quarry token');
         if(beat==='trail')check(fx.arrivalActorId===p.id&&fx.bearingActorId===mob.id,'bearing has wrong endpoint');
         if(beat==='chart'||beat==='home')check(fx.arrivalActorId===p.id&&Math.cos(fx.chartBearing-Math.atan2(where.map.y-z.map.y,where.map.x-z.map.x))>.999,'wrong chart bearing');
         if(beat==='claim')check(JSON.stringify(wire.bonework?.parts)===JSON.stringify(offers)&&Math.hypot(fx.pos.x-impact.x,fx.pos.y-impact.y)<1,'folio has wrong specimens or origin');
         check(w.newsLog.some(n=>n.text===caption)&&!w.notices.some(n=>n.text===caption)&&!w.texts.some(n=>n.text===caption),'retired caption in combat '+caption);
         r.worldOnly=false;r.directorCinematic=false;rendered.clear();const restore=seedGlobalRandom(14213);try{r.render(w);}finally{restore();}
         check(!popupRendered.has(caption),'retired words on HUD');found=true;
       }
     }
     if(i%3)continue;
     const focus=remote||beat==='chart'?{x:p.pos.x-13,y:p.pos.y+8}:beat==='mark'&&mob?mob.pos:impact??center;
     const span=remote||beat==='chart'?155:170;
     r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);rendered.clear();
     const shot=()=>{const restore=seedGlobalRandom(82589+i);try{return cam.render(focus,span);}finally{restore();}};
     const tile=shot();
     if(!before&&([45,69,96,120].includes(i)||(beat==='mark'&&i===174))){
       const flashes=w.flashes,carried=mob?.quarryCut;let control;
       try{if(beat==='mark')mob.quarryCut=undefined;w.flashes=flashes.filter(v=>v.fx!==key);control=shot();}
       finally{w.flashes=flashes;if(beat==='mark')mob.quarryCut=carried;}
       const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=control.getContext('2d').getImageData(0,0,480,300).data;
       let count=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)count++;
       if(i===174)check(mob.quarryCut===cut&&count>=100,'settled shoulder mark disappeared '+count);else visiblePixels=Math.max(visiblePixels,count);
     }
     if(before&&caption&&(notice?w.notices:w.texts).some(n=>n.text===caption)){
       originalCaption(r,opt,w,tile,focus,span,notice,caption,rendered);
       if(!original&&rendered.has(caption))original=cam.still('Original announcement',caption,tile);
     }
     if(!before&&caption)check(!popupRendered.has(caption),'retired words on camera');
     tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Hunt detail',108:'Settling',174:'Aftermath'})[i],detail,tile));
   }
   check(before?original:found&&visiblePixels>=100&&!w.flashes.some(v=>v.fx===key),'missing visible transition, pixels '+visiblePixels);
   if(!before&&beat==='empty'){
     const all=w.zoneMap,count=()=>w.newsLog.filter(n=>n.text===caption).length,first=count();
     try{w.zoneMap={[z.id]:z};for(let j=0;j<130;j++)dwell(1/60);}
     finally{w.zoneMap=all;}
     check(count()===first&&field.peek().quest==='offer','empty search repeated while standing still');
     for(let j=0;j<65;j++)dwell(1/60);
     check(field.minibossTarget(),'available route never reopened');
   }
   if(!before&&beat==='chart'){
     w.loadZone(where.id,home.id);
     const marked=quarry();
     check(marked?.eventKey===siteId&&marked.defId===champion&&marked.quarryCut===cut,'quarry missing on travel');
     const strike=makeSkillInstance(SKILLS.cleave,1),takeDown=a=>{
       for(let j=0;j<30&&!a.dead;j++)w.resolveHit(p,strike,a,1,0,{physical:a.maxLife()*300},true);
       check(a.dead,'target survived verification hit');
     };
     const stray=w.createMonster(champion,1,'enemy');
     stray.tag=marked.tag;stray.eventKey='previous-hunt';stray.pos={...marked.pos};w.actors.push(stray);
     takeDown(stray);
     check(field.peek().quest==='hunt'&&!w.ledger.amalgam_parts_gathered,'stale quarry paid out');
     takeDown(marked);
     const choices=field.peek().offered.map(id=>field.partById(id).art);
     check(field.peek().quest==='choose'&&choices.length>=2&&w.ledger.amalgam_parts_gathered===1,'quarry handoff lost');
     w.loadZone(home.id,where.id);
     check(JSON.stringify(w.amalgamPickView().map(p=>p.art))===JSON.stringify(choices),'returned tools mismatch');
   }
   const pairing={center,seed,observer,offers,where:where?.id??null,name,beat,birth},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
   if(before)return {id,paired:true,pairing,motion,original};
   const sites=death?[{file:'src/packages/defs/amalgamation.ts',line:225}]:[{file:'src/engine/world.ts',line:booking?(beat==='empty'?16867:16873):16756}];
   const title=part?field.partById(part).label:beat==='empty'?'The Bonewright':name[0].toUpperCase()+name.slice(1);
   return {id,paired:true,motion,pairing,frames,defaultFrame:2,name:title+' · '+label,note:detail+(death?' Offered: '+offers.map(v=>field.partById(v).label).join(', ')+'.':''),previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;for(const [i,k] of noticeMethods.entries())r[k]=saved[i];[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=settings;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id)),before=process.argv.includes('--suture-hunt-before');
 if(!selected.length)throw Error('No matching suture-hunt encounter');
 if(!before){
   const fs=require('node:fs'),path=require('node:path');
   for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 }
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
