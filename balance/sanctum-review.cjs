const batch=require('./combat-popup-batch.cjs'),shared=require('./garrison-review.cjs');
exports.entry=shared.entry+`
import {MONSTERS as sanctumMonsters} from './data/monsters';
window.sanctumMonsters=sanctumMonsters;`;
exports.buildPlugins=shared.buildPlugins;
const stages={
 "command": [
  "crown",
  "The leader takes command",
  "The faction crown fits itself to the living champion."
 ],
 "herald": [
  "horn",
  "The herald sounds across the sand",
  "The pennon hangs upright while the horn turns toward the living leader."
 ],
 "collapse": [
  "broken",
  "The throne stands empty",
  "The high back cracks apart. The faction crest tips from the empty seat."
 ],
 "tribute": [
  "tribute",
  "The leader yields tribute",
  "The tribute purse loosens over the fallen leader and releases its stones above the actual drops."
 ],
 "treasury": [
  "tribute",
  "A powerful campaign yields tribute",
  "The stronger campaign pays its higher reward. Each newly minted drop adds a stone to the scattering."
 ]
};
const cases=Object.entries(shared.banners).flatMap(([faction,[crest,terrain]])=>Object.entries(stages).map(([mode,[beat,label,detail]])=>({
  id:'sanctum-'+faction+'-'+mode,faction,crest,terrain,mode,beat,label,detail
})));
function encounter({id,faction,crest,terrain,mode,beat,label,detail,before,reference}){
 const check=(ok,message)=>{if(!ok)throw Error(id+' '+message);};
 const {CrusadeField,CRUSADE_SURGE:cfg,FACTIONS}=window.campaignReview,{makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {arenaStage,camera,originalCaption}=window.pairedCombat,r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const reset=seedGlobalRandom(207317),settings=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 try{
   const w=makeSimWorld('warrior',2951),p=w.player;p.level=38;w.meta.xpNeeded=10000000;p.invulnerable=true;w.clientActionHook=()=>{};
   const target=w.devMintTileset(terrain,0,11,{seed:66731}),f=new CrusadeField({seed:118,gate:()=>({active:false,severityMul:1,concurrencyMul:1,ignitionMul:0})},cfg);
   const view=w.devOverlayView();f.update(0,view);w.sim.crusadeField=f;
   const power=mode==='treasury'?198:102;check(f.devIgnite(view,target,power,faction),'could not anchor the real campaign');
   const arc=f.crusadeOn(target);check(arc?.sanctumReady,'no throne gate');w.maybeOpenCrusadePortal();
   const entrance=w.crusadePortalsView()[0];check(entrance?.crusadeId===arc.crusadeId,'portal missing');
   const arrival=beat==='crown'||beat==='horn',remote=beat==='horn',loot=beat==='tribute';
   const originalSpawn=w.spawnArenaBoss.bind(w),oldFar=w.farPoint.bind(w);
   let boss,spec,seat,observer,bossAt;
   w.spawnArenaBoss=(native)=>{
     spec=native;seat=reference?.seat??arenaStage(w);
     const free=(dx,dy)=>w.findFreeSpot(w.clampPos({x:seat.x+dx,y:seat.y+dy},35),18);
     observer=free(remote?-208:beat==='broken'?-114:-56,remote?17:20);p.pos={...observer};
     w.farPoint=(n,...args)=>n===420?{...seat}:oldFar(n,...args);
     if(arrival)return null;
     boss=originalSpawn(native);return boss;
   };
   w.enterCrusadeSanctum(arc.crusadeId,entrance.pos);
   check(w.zone.id==='cave_crusade_'+arc.crusadeId&&spec&&w.arenaCrowd,'failed to enter the native colosseum');
   w.spawnArenaBoss=originalSpawn;
   const name=(FACTIONS[faction].name??faction).replace(/^the /,'');
   const command=spec.announce.replace('{name}',window.sanctumMonsters[spec.monsterId].name);
   const end='The '+name+' crusade is BROKEN; its throne stands empty.';
   const mul=cfg.sanctum.rewardMul*(1+cfg.sanctum.rewardPerPower*(f.peek()[0].power/cfg.power.anchorAt));
   const reward='The Crusade is broken! (×'+mul.toFixed(1)+' spoils)';
   const caption=arrival?command:loot?reward:end,key='world:'+(beat==='broken'?'warfront_':'sanctum_')+crest+'_'+beat;
   const tiles=[],frames=[],rendered=new Set(),cam=camera(w,r,before,480,300,false),birth=24;
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
   opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
   w.flashes=[];w.texts=[];w.notices=[];
   ctx.fillText=function(s,...a){rendered.add(s);return fill.call(this,s,...a);};
   let found,original,visiblePixels=0,payout=0;const paid=[];
   const mint=w.dropGemAt.bind(w);w.dropGemAt=(...a)=>{const n=w.drops.length;const result=mint(...a);payout+=w.drops.length-n;paid.push(...w.drops.slice(n));return result;};
   for(let i=0;i<=174;i++){
     const undo=seedGlobalRandom(552913+i);
     try{
       if(i===birth){
         if(arrival){boss=originalSpawn(spec);check(boss,'leader absent');w.arenaCrowd.bossId=boss.id;}
         else{
           bossAt={...boss.pos};
           const cleave=makeSkillInstance(SKILLS.cleave,1);
           for(let j=0;j<30&&!boss.dead;j++)w.resolveHit(p,cleave,boss,1,0,{physical:boss.maxLife()*300},true);
           check(boss.dead&&w.ledger.crusade_leaders_slain===1&&f.activeCount()===0,'kill did not break the campaign');
           check(payout>=3+Math.floor(mul),'missing gem payout '+payout);
         }
       }
       if(boss&&(arrival||i>=birth))for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
       w.update(1/60);
     }finally{undo();}
     if(i===birth){
       if(before)check((loot?w.texts:w.notices).some(n=>n.text===caption),'original missing '+caption+' '+w.notices.map(v=>v.text)+' '+w.texts.map(v=>v.text));
       else{
         const fx=w.flashes.find(v=>v.fx===key),wire=window.roadReview.roadSnapshot(w,1).flashes.find(v=>v.fx===key);
         check(fx&&wire,'missing world or client '+key+' '+w.flashes.map(v=>v.fx));
         if(beat==='crown')check(fx.arrivalActorId===boss.id,'detached crown');
         if(remote)check(fx.arrivalActorId===p.id&&fx.bearingActorId===boss.id&&Math.cos(fx.chartBearing-Math.atan2(boss.pos.y-p.pos.y,boss.pos.x-p.pos.x))>.99,'wrong horn bearing');
         if(beat==='broken')check(fx.arrivalActorId===p.id,'missing witness');
         if(loot){
           check(wire.tributeDrops?.length===3+Math.floor(mul)&&Math.hypot(fx.pos.x-bossAt.x,fx.pos.y-bossAt.y)<1,'wrong tribute count or origin');
           check(wire.tributeDrops.every(mark=>paid.some(d=>Math.hypot(d.pos.x-bossAt.x-mark.x,d.pos.y-bossAt.y-mark.y)<.01&&mark.kind===(d.item.kind==='gear'?'memory':d.item.kind))),'staged stone missed its actual drop');
         }
         for(const text of arrival?[command]:[end,reward])check(w.newsLog.some(v=>v.text===text)&&!w.notices.some(v=>v.text===text)&&!w.texts.some(v=>v.text===text),'history routing '+text);
         r.worldOnly=false;r.directorCinematic=false;rendered.clear();const restore=seedGlobalRandom(14213);try{r.render(w);}finally{restore();}
         check(![command,end,reward].some(v=>rendered.has(v)),'retired words on HUD');found=true;
       }
     }
     if(i%3)continue;
     let focus=seat;const span=remote||beat==='broken'?158:loot?152:193;
     if(remote||beat==='broken')focus={x:p.pos.x-9,y:p.pos.y+5};
     else if(bossAt)focus={x:bossAt.x,y:bossAt.y-8};
     else if(boss)focus={x:boss.pos.x,y:boss.pos.y-9};
     else focus={x:seat.x,y:seat.y-9};
     r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);rendered.clear();
     const shot=()=>{const restore=seedGlobalRandom(82589+i);try{return cam.render(focus,span);}finally{restore();}};
     const tile=shot();
     if(!before&&[45,69,96,120].includes(i)){
       const flashes=w.flashes;let control;try{w.flashes=flashes.filter(v=>v.fx!==key);control=shot();}finally{w.flashes=flashes;}
       const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=control.getContext('2d').getImageData(0,0,480,300).data;
       let count=0;for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)count++;
       visiblePixels=Math.max(visiblePixels,count);
     }
     if(before&&(loot?w.texts:w.notices).some(n=>n.text===caption)){
       originalCaption(r,opt,w,tile,focus,span,!loot,caption,rendered);
       if(!original&&rendered.has(caption))original=cam.still('Original announcement',caption,tile);
     }
     if(!before)check(![end,reward,command].some(v=>rendered.has(v)),'retired words on combat camera');
     tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Faction detail',108:'Settlement',174:'Aftermath'})[i],detail,tile));
   }
   check(before?original:found&&visiblePixels>=100&&!w.flashes.some(v=>v.fx===key),'missing visible transition, pixels '+visiblePixels);
   const pairing={target,seat,observer,faction,mode,monster:spec.monsterId,power,birth},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
   if(before)return {id,paired:true,pairing,motion,original};
   const sites=arrival?[{file:'src/engine/world.ts',line:23643}]:loot?[{file:'src/engine/world.ts',line:55074},{file:'src/engine/world.ts',line:54912}]:[{file:'src/packages/overlays/crusade.ts',line:614}];
   return {id,paired:true,motion,pairing,frames,defaultFrame:2,name:name+' · '+label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=settings;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id)),before=process.argv.includes('--sanctum-before');
 if(!selected.length)throw Error('No matching sanctum encounter');
 if(!before){
   const fs=require('node:fs'),path=require('node:path');
   for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 }
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};