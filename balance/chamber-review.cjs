const batch=require('./combat-popup-batch.cjs'),shared=require('./riftwork-review.cjs');
exports.entry=shared.entry+`
import {FRACTURES as chamberFractures} from './packages/defs/fractures';
import {FACTION_COLORS as chamberColors} from './world/palette';
import {MONSTERS as chamberMonsters} from './data/monsters';
window.chamberReview={fractures:()=>chamberFractures.world.overlay({seed:819,gate:()=>true}),colors:chamberColors,monsters:chamberMonsters};`;
exports.buildPlugins=shared.buildPlugins;
const realms={
  imp_incursion:'steppe', hell_host:'foundry', flame_tide:'river', balor_rite:'sanctum'
};
const rooms=[
  ...Object.entries(realms).map(([type,name])=>[name,type]),
  ['surtash','flame_tide','pyre'], ['vormaul','hell_host','chain'],
  ['morgrath','imp_incursion','carrion'], ['vethriss','balor_rite','door'],
  ['ozrimoth','balor_rite','edict'], ['nyxara','imp_incursion','hush'],
  ['bhorog','hell_host','siege'], ['molochai','flame_tide','tithe'],
  ['abyssal','cleft'], ['leyline','prism'], ['hellion','slag']
];
const materials={
  steppe:['Forked ember pennons unfold from the champion’s shoulders.','The pennons dip. Embers lift from their scorched cloth.'],
  foundry:['Iron bellows draw apart, exposing the copper folds.','The bellows compress and release their last puffs of ash.'],
  river:['Basalt gates lift to expose two thin falls of molten rock.','The gates bed down over the flow. Steam drifts up through the cooling stone.'],
  sanctum:['Paired votives rise from their seals and catch flame.','The wicks gutter, the wax pools and the last smoke thins.'],
  cleft:['Pale teeth slide out of two ridged jaw plates.','The jaws close over the dark seam and bed into the stone.'],
  prism:['Two clusters of faceted ley crystals align over the shoulders.','The facets fold inward. Loose slivers gather at the spent seam.'],
  slag:['Obsidian plates lift to expose orange fissures.','The plates settle in sequence and the exposed heat cools to a red seam.']
};
const tools={pyre:'a banked flame',chain:'interlocked chain links',carrion:'a scavenger skull',door:'a key',
  edict:'an open writ',hush:'a bound chime',siege:'a siege hammer',tithe:'a counting frame'};
const labels={manifest:'The champion manifests',bearing:'The champion is beyond sight',release:'The chamber yields'};
const cases=rooms.flatMap(([name,type,house])=>Object.entries(labels).map(([beat,label])=>{
  const fracture=!realms[type],art=realms[type]??type;
  const detail=beat==='bearing'?'The chamber fragment pivots on its mount and points toward the moving champion.':materials[art][beat==='release'?1:0];
  return {id:'chamber-'+name+'-'+beat,name,type,house,fracture,art,beat,label,detail:detail+(house?' The marshal’s clasp carries '+tools[house]+'.':'')};
}));
function encounter({id,name,type,house,fracture,art,beat,label,detail,before,reference}){
 const check=(ok,message)=>{if(!ok)throw Error(id+' '+message);};
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview,{fractures,colors,monsters}=window.chamberReview;
 const {arenaStage,camera,originalCaption}=window.pairedCombat,r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const reset=seedGlobalRandom(207317),settings=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels];
 try{
   const w=makeSimWorld('warrior',2951),p=w.player;p.level=38;w.meta.xpNeeded=10000000;p.invulnerable=true;w.clientActionHook=()=>{};
   const target=w.devMintTileset('meadow',0,16,{seed:773311}),z=w.zone;
   const arrival=beat!=='release',remote=beat==='bearing',loot=!arrival;
   let field,mul,warded=false;
   const originalSpawn=w.spawnArenaBoss.bind(w),oldFar=w.farPoint.bind(w);
   let boss,spec,seat,observer,bossAt;
   const prepare=native=>{
     spec=native;seat=reference?.seat??arenaStage(w);
     observer=w.findFreeSpot(w.clampPos({x:seat.x-(remote?213:64),y:seat.y+18},35),18);p.pos={...observer};
     w.farPoint=(n,...args)=>n===(native.far??420)?{...seat}:oldFar(n,...args);
   };
   w.spawnArenaBoss=native=>{prepare(native);return arrival?null:(boss=originalSpawn(native));};
   if(fracture){
     field=fractures();w.sim.fractureField=field;
     const v=field.surge().variants.find(v=>v.variant===name);
     field.openRift({id:'review-'+name,zoneId:z.id,pos:{...p.pos},variant:name,level:z.level,cap:v.capstone,faction:v.faction,color:colors[v.faction]??'#865fc0'});
     w.placeFractureRiftContent(z);w.enterFractureRift(w.fractureRifts[0]);mul=v.capstone.rewardMul;
   }else{
     field=window.makeInvasionReviewField('surface');field.dimension='surface';w.sim.demonField=field;
     w.sim.overlays=w.sim.overlays.filter(o=>o.id!=='demon_invasion'||(o.dimension??'surface')!=='surface');w.sim.overlays.push(field);
     const cfg=field.surge(),owner={id:'review-'+name,typeId:type,coord:{...z.map},anchorZoneId:z.id,zoneId:z.id,age:cfg.stages[3].atSeconds+.1,radius:150,minted:true,lordId:house?name:null};
     field.restore({invasions:[owner],seq:30});field.update(.001,w.devOverlayView());
     w.maybeOpenDemonPortal();const gate=w.demonPortals[0];check(gate?.invId===owner.id,'realm gate missing');
     w.enterDemonRealm(owner.id,gate.pos);mul=w.realmContext.rewardMul;
     if(w.arenaWard){
       warded=true;while(w.arenaWard.seals.length>1)w.breakArenaSeal(w.arenaWard.seals[0]);
       prepare(w.arenaWard.boss);
       if(!arrival)w.breakArenaSeal(w.arenaWard.seals[0]);
     }
   }
   check(spec&&w.inCave&&(arrival||boss),'native arena boss missing');
   w.spawnArenaBoss=originalSpawn;
   const command=spec.announce.replace('{name}',monsters[spec.monsterId].name);
   const reward=(fracture?'The '+name+' rift collapses!':'The demon realm is purged!')+' (×'+mul.toFixed(1)+' spoils)';
   const caption=arrival?command:reward;
   const key='world:chamber_'+art+'_'+beat;
   const tiles=[],frames=[],rendered=new Set(),cam=camera(w,r,before,480,300,false),birth=24;
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
   opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
   w.flashes=[];w.texts=[];w.notices=[];
   ctx.fillText=function(s,...a){rendered.add(s);return fill.call(this,s,...a);};
   let found,original,visiblePixels=0,payout=0;
   const mint=w.dropGemAt.bind(w);w.dropGemAt=(...a)=>{const n=w.drops.length;const result=mint(...a);payout+=w.drops.length-n;return result;};
   for(let i=0;i<=174;i++){
     const undo=seedGlobalRandom(552913+i);
     try{
       if(i===birth){
         if(arrival){
           if(warded){w.breakArenaSeal(w.arenaWard.seals[0]);boss=w.actors.find(a=>a.tag===spec.tag&&!a.dead);}
           else boss=originalSpawn(spec);
           check(boss,'champion absent');
         }else{
           bossAt={...boss.pos};
           const cleave=makeSkillInstance(SKILLS.cleave,1);
           for(let j=0;j<30&&!boss.dead;j++)w.resolveHit(p,cleave,boss,1,0,{physical:boss.maxLife()*300},true);
           check(boss.dead&&(fracture?w.ledger.fracture_boss_slain===1&&!field.peekRift():w.ledger.balor_slain===1&&!field.activeCount()),'realm ownership or kill ledger');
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
         check(wire.realmHouse===house,'wrong house visible to client');
         if(beat==='manifest')check(fx.arrivalActorId===boss.id,'detached regalia');
         if(remote)check(fx.arrivalActorId===p.id&&fx.bearingActorId===boss.id&&Math.cos(fx.chartBearing-Math.atan2(boss.pos.y-p.pos.y,boss.pos.x-p.pos.x))>.99,'wrong champion bearing');
         if(loot)check(Math.hypot(fx.pos.x-bossAt.x,fx.pos.y-bossAt.y)<1,'collapse missed the defeated champion');
         check(w.newsLog.some(v=>v.text===caption)&&!w.notices.some(v=>v.text===caption)&&!w.texts.some(v=>v.text===caption),'history routing '+caption);
         r.worldOnly=false;r.directorCinematic=false;rendered.clear();const restore=seedGlobalRandom(14213);try{r.render(w);}finally{restore();}
         check(![command,reward].some(v=>rendered.has(v)),'retired words on HUD');found=true;
       }
     }
     if(i%3)continue;
     let focus=seat;const span=remote?158:loot?152:193;
     if(remote)focus={x:p.pos.x-9,y:p.pos.y+5};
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
     if(!before)check(![reward,command].some(v=>rendered.has(v)),'retired words on combat camera');
     tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Chamber detail',108:'Settlement',174:'Aftermath'})[i],detail,tile));
   }
   check(before?original:found&&visiblePixels>=100&&!w.flashes.some(v=>v.fx===key),'missing visible transition, pixels '+visiblePixels);
   const pairing={target,seat,observer,room:name,beat,monster:spec.monsterId,warded,birth},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
   if(before)return {id,paired:true,pairing,motion,original};
   const sites=(arrival?(fracture?[15815,20457]:[20457]):[fracture?55117:55058,54912]).map(line=>({file:'src/engine/world.ts',line}));
   return {id,paired:true,motion,pairing,frames,defaultFrame:2,name:(house?monsters[spec.monsterId].name:fracture?name[0].toUpperCase()+name.slice(1)+' rift':field.surge().types.find(v=>v.id===type).label)+' · '+label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=settings;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!filter||filter.includes(c.id)),before=process.argv.includes('--chambers-before');
 if(!selected.length)throw Error('No matching chambers encounter');
 if(!before){
   const fs=require('node:fs'),path=require('node:path');
   for(const c of selected)c.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',c.id+'.original.json'),'utf8')).pairing;
 }
 return batch.captureEncounters(win,base,refresh,before,selected,encounter);
};
