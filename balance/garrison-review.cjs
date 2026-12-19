const batch=require('./combat-popup-batch.cjs'),shared=require('./road-approach-review.cjs');
exports.buildPlugins=shared.buildPlugins;
exports.entry=shared.entry+`
import {CrusadeField} from './packages/overlays/crusade';
import {CRUSADE_SURGE} from './packages/defs/crusade';
import {factionsInContext} from './world/traits';
import {FACTIONS} from './data/monsters';
window.campaignReview={CrusadeField,CRUSADE_SURGE,factionsInContext,FACTIONS};`;
const banners={
 crusade:['pike','farmland','a winged iron spear'],goblin:['hook','grassland','a hooked scrap-blade'],gnoll:['fang','grassland','notched ivory fangs'],
 wild:['antler','deepwood','a forked antler'],elemental:['facet','tundra','a floating split crystal'],sylvan:['leaf','deepwood','a copper-veined leaf'],
 undead:['relic','crypt','a bone reliquary'],beastkin:['horn','karst_reach','a ram’s curled horns'],nightkin:['chalice','crypt','a silver blood-cup'],
};
exports.banners=banners;
const stages={picket:[1,'Outpost signal'],tent:[2,'War camp musters'],wall:[3,'Fortress raises its crest'],city:[4,'The converted city dresses its gate'],cut:[2,'Camp commander falls'],lower:[3,'Fortress commander falls']};
const cases=Object.entries(banners).flatMap(([faction,[crest,terrain,device]])=>Object.entries(stages).map(([beat,[tier,label]])=>({id:'garrison-'+faction+'-'+beat,faction,crest,terrain,device,beat,tier,label,far:false})));
for(const c of cases.filter(c=>c.faction==='crusade'&&['picket','tent','wall','city'].includes(c.beat)))cases.push({...c,id:c.id+'-bearing',far:true,label:c.label+' from the approach'});
function encounter({id,faction,crest,terrain,device,beat,tier,label,far,before}){
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);},kill=beat==='cut'||beat==='lower';
 const {CrusadeField,CRUSADE_SURGE:cfg,factionsInContext,FACTIONS}=window.campaignReview;
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview,{camera,originalCaption}=window.pairedCombat;
 const r=__game.renderer,settings=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText,reset=seedGlobalRandom(98257);
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,settings.floatKinds,settings.noticeChannels];
 try{
  const w=makeSimWorld('warrior',2941),p=w.player;p.level=38;p.invulnerable=true;w.clientActionHook=()=>{};
  check(factionsInContext('crusade').includes(faction)&&FACTIONS[faction]?.table.length,'not a natural campaign faction');
  const field=()=>new CrusadeField({seed:118,gate:()=>({active:false,severityMul:1,concurrencyMul:1,ignitionMul:0})},cfg);
  let f,info,center,nativeLeader,planted;
  const enter=w.loadZone.bind(w),muster=w.materializeCrusade.bind(w),entrants=[];
  const musterNow=info=>{
    const old=new Set(w.actors);muster(info);
    entrants.push(...w.actors.filter(a=>!old.has(a)&&a.faction===faction));
    nativeLeader=entrants.find(a=>a.tag===info.leaderTag);
  };
  w.materializeCrusade=read=>{info=read;center=w.crusadeWorksAt&&{...w.crusadeWorksAt};if(kill&&!entrants.length)musterNow(read);};
  w.loadZone=(zid,...args)=>{
    const z=w.zoneMap[zid],view={...w.devOverlayView(),byId:{...w.zoneMap,[zid]:z},nodes:[z],currentZoneId:zid,visited:new Set([zid])};
    // Find the actual field power for this tier on this ground. The original and revised builds use the shipped ladder.
    const powers=[];
    for(let power=1;power<=cfg.power.cap;power+=2){
      const candidate=field();candidate.update(0,view);check(candidate.devIgnite(view,zid,power,faction),'zone refused campaign');
      if(candidate.crusadeOn(zid)?.tier===tier)powers.push(power);
    }
    check(powers.length,'no eligible power for tier '+tier);planted=powers[Math.floor(powers.length/2)];
    f=field();f.update(0,view);check(f.devIgnite(view,zid,planted,faction),'campaign failed to ignite');w.sim.crusadeField=f;
    enter(zid,...args);
  };
  const target=w.devMintTileset(terrain,0,11,{seed:66731});w.loadZone=enter;
  check(target&&info?.tier===tier&&info.faction===faction&&center,'no generated garrison works '+target+' '+JSON.stringify(info));
  const point=(dx,dy)=>w.findFreeSpot(w.clampPos({x:center.x+dx,y:center.y+dy},28),16);
  let observer=far?[point(-280,23),point(280,23),point(-33,290)].sort((a,b)=>Math.hypot(b.x-center.x,b.y-center.y)-Math.hypot(a.x-center.x,a.y-center.y))[0]:point(-50,36);
  if(!far&&!kill){
    const seat=w.clampPos(center,p.radius);
    if(!w.lineOfSight(observer,seat,p.tier,0)){
      const inside=w.findFreeSpot(seat,p.radius);
      if(!w.walk||w.walk.isWalkable(inside.x,inside.y))observer=inside;
    }
  }
  p.pos={...observer};if(kill)check(nativeLeader&&!nativeLeader.dead,'no native tier commander');
  const foe=w.spawnEventActor([{id:'goblin_skirmisher',weight:1}],7,'enemy','goblin','review_skirmisher');foe.pos=w.findFreeSpot({x:observer.x-53,y:observer.y+25},14);foe.aiAwakened=true;
  if(kill){
    const at=nativeLeader.pos;
    const viable=[];
    for(const radius of [40,28,18,9,0])for(let i=0;i<12;i++){
      const a=(i+5)*Math.PI/6,q=w.clampPos({x:at.x+radius*Math.cos(a),y:at.y+radius*Math.sin(a)},p.radius);
      if((!w.walk||w.walk.isWalkable(q.x,q.y))&&!w.pointInSolid(q.x,q.y,p.radius*.45)&&w.lineOfSight(q,at,p.tier,nativeLeader.tier))viable.push(q);
    }
    check(viable.length,'commander without a clear approach: on mesh '+w.walk?.isWalkable(at.x,at.y)+' solid '+w.pointInSolid(at.x,at.y,1)?.kind);
    p.pos={...viable[0]};
  }
  const birth=24,tiles=[],frames=[],cam=camera(w,r,before,480,300,false),rendered=new Set();
  const countBefore=w.ledger.crusade_seen||0,clearedBefore=w.ledger.crusade_zones_cleared||0,modBefore=f.snapshot().mods.length;
  const key='world:campaign_'+crest+'_'+(far?'to_':'')+beat;
  const name=(FACTIONS[faction].name??faction).replace(/^the /,'');
  const caption=kill?'The crusade is driven from '+w.zone.name+'! (×'+info.rewardMul.toFixed(1)+' spoils)':name+' — '+info.label+' crusade ground!';
  const line={picket:'A single waystaff straightens and opens its little signal cloth.',tent:'Guy ropes pull a forked field standard taut above its two stakes.',wall:'An iron plate climbs its chains and seats between two battlements.',city:'A processional canopy unrolls in three lengths above the central gate.',cut:'The commander’s guy rope parts. The staff tips and its loose cloth settles.',lower:'The fortress chain pays out. Its armored crest tilts, drops and settles.'}[beat];
  const detail=(far?'The witness sees a traveling field sign on the real bearing to the works. ':line+' ')+'The faction device is '+device+'.';
  settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.flashes=[];w.texts=[];w.notices=[];ctx.fillText=function(s,...a){rendered.add(s);return fill.call(this,s,...a);};
  let original,proof,visiblePixels=0,signalAt,where=kill?{...nativeLeader.pos}:far?observer:center;
  for(let i=0;i<=174;i++){
   const back=seedGlobalRandom(22331+i);
   try{
    if(i===birth){
     if(kill){
      where={...nativeLeader.pos};const skill=makeSkillInstance(SKILLS.cleave,1);
      for(let k=0;k<100&&!nativeLeader.dead;k++)w.resolveHit(p,skill,nativeLeader,1,0,{physical:nativeLeader.maxLife()*300},true);
      check(nativeLeader.dead&&w.ledger.crusade_zones_cleared===clearedBefore+1&&f.snapshot().mods.length===modBefore+1,'commander defeat failed to suppress ground');
     }else{
      musterNow(info);check(entrants.length>=info.garrison[0]&&w.ledger.crusade_seen===countBefore+1,'garrison count '+entrants.length+' required '+info.garrison[0]+' ledger '+countBefore+'->'+w.ledger.crusade_seen+' zone '+w.zone.id+' vs '+target);
      check(!info.leaderTag||nativeLeader,'wrong commander for the works');
     }
    }
    for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
    w.update(1/60);
   }finally{back();}
   if(i===birth){
    if(before)check(w.notices.some(n=>n.text===caption),'original missing: '+caption+' '+w.notices.map(v=>v.text));
    else{
     const fx=w.flashes.find(v=>v.fx===key);signalAt=fx?.pos;check(fx,'missing '+key+' '+w.flashes.map(v=>v.fx));
     check(window.roadReview.roadSnapshot(w,1).flashes.some(v=>v.fx===key),'cue lost in snapshot');
     if(far){check(Math.cos(fx.facing-Math.atan2(center.y-p.pos.y,center.x-p.pos.x))>.99,'wrong bearing');}
     else if(kill)check(Math.hypot(fx.pos.x-where.x,fx.pos.y-where.y)<1.5,'misplaced fallen standard');
     else check(Math.hypot(fx.pos.x-center.x,fx.pos.y-center.y)<=101,'standard left the works');
     check(w.newsLog.some(n=>n.text===caption)&&!w.notices.some(n=>n.text===caption),'history routing');
     r.worldOnly=false;r.directorCinematic=false;rendered.clear();const undo=seedGlobalRandom(1908+i);try{r.render(w);}finally{undo();}
     check(!rendered.has(caption),'normal HUD still painted announcement');proof=true;
    }
   }
   if(i%3)continue;
   const span=far?175:kill?220:beat==='city'?295:255,focus={x:where.x,y:where.y-(far?4:12)};
   r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);rendered.clear();
   const undo=seedGlobalRandom(4656+i);let tile;try{tile=cam.render(focus,span);}finally{undo();}
   if(!before&&[42,66,96,120].includes(i)){
    const flashes=w.flashes;let control;
    try{
      w.flashes=flashes.filter(v=>v.fx!==key);
      const rewind=seedGlobalRandom(4656+i);try{control=cam.render(focus,span);}finally{rewind();}
    }finally{w.flashes=flashes;}
    const a=tile.getContext('2d').getImageData(0,0,480,300).data,b=control.getContext('2d').getImageData(0,0,480,300).data;
    let different=0;for(let n=0;n<a.length;n+=4)if(Math.max(Math.abs(a[n]-b[n]),Math.abs(a[n+1]-b[n+1]),Math.abs(a[n+2]-b[n+2]))>20)different++;
    visiblePixels=Math.max(visiblePixels,different);
   }
   if(before&&w.notices.some(n=>n.text===caption)){
    originalCaption(r,settings,w,tile,focus,span,true,caption,rendered);if(!original&&rendered.has(caption))original=cam.still('Original war announcement',caption,tile);
   }
   if(!before)check(!rendered.has(caption),'retired announcement on combat crop');
   tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Faction device',108:'Release',174:'Aftermath'})[i],detail,tile));
  }
  check(before?original:proof&&!w.flashes.some(v=>v.fx===key),'track missing or cue lingered');
  if(!before)check(visiblePixels>=(far?45:120),'cue obscured, only '+visiblePixels+' pixels on camera. Center '+JSON.stringify(center)+' observer '+JSON.stringify(p.pos)+' signal '+JSON.stringify(signalAt));
  const motion=cam.pack(tiles,[{label,seconds:birth/60}]),pairing={target,tier,faction,center,observer,beat,birth,planted,far};
  if(before)return {id,paired:true,pairing,motion,original};
  const sites=kill?[{file:'src/packages/defs/crusade.ts',line:272}]:[{file:'src/engine/world.ts',line:20642}];
  return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:name+' · '+label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,settings.floatKinds,settings.noticeChannels]=saved;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const requested=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!requested||requested.includes(c.id));
 if(!selected.length)throw Error('No matching garrison');return batch.captureEncounters(win,base,refresh,process.argv.includes('--garrisons-before'),selected,encounter);
};
