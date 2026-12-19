const batch=require('./combat-popup-batch.cjs'), shared=require('./road-approach-review.cjs');
exports.buildPlugins=shared.buildPlugins;
exports.entry=shared.entry+`
import {MONSTERS} from './data/monsters';
import {WorldBossField} from './packages/overlays/worldboss';
import {WORLDBOSS_SURGE} from './packages/defs/worldboss';
window.apparitionReview={WorldBossField,WORLDBOSS_SURGE,MONSTERS};`;
const bosses={
 rimeheart:['hoarfrost','tundra','a comb of splitting glacial spears'],
 stormcrown:['conductor','grassland','paired copper lightning conductors'],
 cragmaw:['fault','crypt','overlapping shelves of fractured bedrock'],
 ashvein:['furnace','river_of_souls','furnace vents streaked with molten rock'],
 iron_bell:['bell','karst_reach','a swinging funeral bell of green bronze'],
};
const states={omen:'The first local omen',portend:'A distant omen',rise:'The sovereign takes shape',signal:'The breach seen from afar',sink:'An unbeaten retreat',limp:'A wounded retreat',fall:'The sovereign is slain',recede:'A distant withdrawal',scar:'A wounded sovereign escapes afar',bearing:'A breach elsewhere in the current zone'};
const cases=Object.entries(bosses).flatMap(([boss,[form,terrain,motif]])=>Object.entries(states).map(([beat,label])=>({id:'apparition-'+boss.replace('_','-')+'-'+beat,boss,form,terrain,motif,beat,label})));
function encounter({id,boss,form,terrain,motif,beat,label,before}){
 const check=(v,msg)=>{if(!v)throw Error(id+' '+msg);};
 const {WorldBossField,WORLDBOSS_SURGE:cfg}=window.apparitionReview,{makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,arenaStage,originalCaption}=window.pairedCombat;
 const reset=seedGlobalRandom(59279),r=__game.renderer,settings=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,settings.floatKinds,settings.noticeChannels];
 try{
  const w=makeSimWorld('warrior',3941),p=w.player;p.level=38;p.invulnerable=true;w.clientActionHook=()=>{};
  const remote=['portend','signal','recede','scar'].includes(beat),herald=['omen','portend'].includes(beat),rising=['rise','signal','bearing'].includes(beat);
  const target=w.devMintTileset(terrain,0,10,{seed:77128});check(target,'failed to mint encounter');
  const z=w.zoneMap[target],def=cfg.defs.find(d=>d.id===boss),dim=def.dimension||'surface';
  if(def.biomes)z.biome=def.biomes[0];
  check((z.dimension||'surface')===dim,'realm mismatch');
  if(remote)check(w.devMintTileset('grassland',0,10,{seed:87137}),'no observer zone');
  w.update(1/60);
  const f=new WorldBossField({seed:335,dimension:dim,gate:()=>({active:false,pressure:1,share:1,ignitionMul:0})},{...cfg,defs:[def]});
  w.sim.worldBossFieldsAll=()=>[f];w.sim.worldBossFieldFor=d=>(d||'surface')===dim?f:null;
  const view={...w.devOverlayView(),nodes:[z],byId:{[target]:z},visited:new Set([target]),charLevel:38};
  f.update(0,view);
  const stage=arenaStage(w),anchor=w.clearTransitSpot(w.clampPos(stage,80),110);
  const origin=w.findFreeSpot(w.clampPos({x:anchor.x-(beat==='bearing'?285:78),y:anchor.y+14},24),16);
  p.pos={...origin};
  const far=w.farPoint.bind(w);w.farPoint=(n,...args)=>n===340?{...anchor}:far(n,...args);
  const challenge=w.spawnEventActor([{id:'goblin_skirmisher',weight:1}],7,'enemy','goblin','review_opponent');challenge.pos=w.findFreeSpot({x:origin.x-60,y:origin.y+34},16);challenge.aiAwakened=true;
  const latest=()=>f.peekApparitions()[0],spawn=()=>w.materializeWorldBossFight(w.zone);
  const start=()=>{check(f.tryHerald(view),'herald was ineligible');return latest();};
  const advance=()=>{const a=latest();check(a,'clock missing');f.update(a.timeLeft+.005,view);};
  const skill=makeSkillInstance(SKILLS.cleave,1);let arc,body,caption,proof,original;
  if(!herald){
    arc=start();if(!rising){advance();spawn();}
    w.update(1/60);
    if(!remote&&!rising){body=w.wbBoss;check(body&&!body.dead&&body.eventKey===arc.id,'no fight body');}
    if(beat==='fall'&&boss==='iron_bell'){
      // His native hit cap is the fight. Bring the mausoleum into its last health band first.
      for(let j=0;j<600&&body.life>body.maxLife()*.12;j++)w.resolveHit(p,skill,body,1,0,{physical:body.maxLife()*4},true);
      check(body.life>0&&body.life<=body.maxLife()*.12,'Iron Bell did not reach its final health band');
    }
    if(beat==='scar'){
      const home=w.zone.id;w.loadZone(target);spawn();const m=w.wbBoss;
      check(m?.eventKey===arc.id,'no remotely witnessed foe before travel');
      for(let j=0;j<30&&m.life===m.maxLife();j++)w.resolveHit(p,skill,m,1,0,{physical:m.maxLife()*.095},true);
      w.updateWorldBosses(1/60);check(m.life<m.maxLife()&&!m.dead,'no wound before travel');
      w.loadZone(home);p.pos={...origin};w.update(1/60);check(!w.wbBoss,'boss followed the traveler');
    }
    if(beat==='limp'){
     for(let j=0;j<30&&body.life===body.maxLife();j++)w.resolveHit(p,skill,body,1,0,{physical:body.maxLife()*.095},true);
     w.updateWorldBosses(1/60);check(body.life<body.maxLife()&&!body.dead,'could not wound actual body');
    }
  }
  let collision;
  if(beat==='fall'&&dim==='underworld'){
    const surface=Object.values(w.zoneMap).find(n=>(n.dimension||'surface')==='surface'&&!n.special&&!n.eventOwned&&n.objective?.kind!=='safe'&&!n.caveDepth&&!n.floating);
    check(surface,'missing surface collision setup');if(surface){
      const other=new WorldBossField({seed:336,dimension:'surface',gate:()=>({active:false})},cfg);
      const sv={...view,nodes:[surface],byId:{[surface.id]:surface}};
      check(other.devManifest(sv,surface.id,'rimeheart'),'missing simultaneous surface sovereign');{other.drainBulletins();collision=other;if(!before)w.sim.worldBossFieldsAll=()=>[other,f];}
    }
  }
  const cam=camera(w,r,before,480,300,false),bodyScene=!remote&&!herald&&beat!=='bearing',key='world:sovereign_'+form+'_'+beat;
  const frames=[],tiles=[],rendered=new Set(),birth=24,notice=beat!=='rise';
  settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.notices=[];w.texts=[];w.flashes=[];ctx.fillText=function(s,...a){rendered.add(s);return fill.call(this,s,...a);};
  const detail=({omen:'A warning rises from the ground around the witness',portend:'A distant omen takes shape inside a small divining stone',bearing:'A short trail carries the signature in the direction of the actual breach',rise:'The body emerges between two banks of its own material',signal:'The divining stone opens to reveal the sovereign’s signature',sink:'The whole body sinks away and its intact signature settles after it',limp:'The wounded body lists to one side as its broken signature falls unevenly',fall:'The signature fractures and its pieces scatter from the defeated body',scar:'The wounded image tips askew and a chip breaks off the divining stone',recede:'The image shrinks into the divining stone and the facets close'})[beat]+': '+motif+'.';
  let focus=bodyScene?{...(body?.pos||anchor)}:{...origin};
  const span=bodyScene?Math.max(220,(body?.radius||window.apparitionReview.MONSTERS[def.monster].radius)*4.8):165;
  for(let i=0;i<=174;i++){
   const undo=seedGlobalRandom(74390+i);
   try{
    if(i===birth){
     if(herald)arc=start();else if(rising){advance();if(beat!=='bearing'&&before)spawn();}else if(beat==='fall'){
      for(let j=0;j<24&&!body.dead;j++)w.resolveHit(p,skill,body,1,0,{physical:body.maxLife()*400},true);
      check(body.dead&&w.ledger['worldboss_slain_'+boss]===1,'no credited native kill');
     }else advance();
     const template=herald?cfg.announce.herald:rising?(notice?cfg.announce.manifest:'{name} has RISEN!'):beat==='fall'?cfg.announce.apparitionSlain:(beat==='limp'||beat==='scar')?cfg.announce.departWounded:cfg.announce.depart;
     caption=template.replace('{name}',def.name).replace('{zone}',z.name).replace('{mins}',String(Math.max(1,Math.round(arc.timeLeft/60))));
    }
    for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
    w.update(1/60);
   }finally{undo();}
   if(i===birth){
    if(remote)check(!w.wbBoss&&w.zone.id!==target,'boss leaked to distant zone');
    if(herald||rising)check(latest()?.state===(herald?'herald':'manifest'),'wrong native phase');
    else check(!latest()&&!w.wbBoss,'boss or instance survived resolution');
    if(beat==='rise'){body=w.wbBoss;check(body?.eventKey===arc.id,'wrong manifest body');focus={...body.pos};}
    if(!herald&&!rising&&beat!=='fall')check(!w.ledger['worldboss_slain_'+boss],'retreat paid kill credit');
    if(before)check((notice?w.notices:w.texts).some(n=>n.text===caption),'no native original: '+caption+' '+w.notices.map(n=>n.text));
    else{
     if(collision)check(collision.peekApparitions()[0]?.id===arc.id,'credited the wrong realm');
     const fx=w.flashes.find(v=>v.fx===key);check(fx,'missing '+key+' '+w.flashes.map(v=>v.fx));
     const net=window.roadReview.roadSnapshot(w,1).flashes.find(v=>v.fx===key);check(net,'network cue absent');
     if(beat==='rise')check(fx.arrivalActorId===body.id,'no body attachment');
     if(beat==='bearing'){
      const m=w.wbBoss;check(m&&m.eventKey===arc.id&&w.actors.filter(a=>!a.dead&&a.tag==='worldboss_boss').length===1,'countdown failed to seat one boss with the player present');
      check(Math.cos(fx.facing-Math.atan2(m.pos.y-p.pos.y,m.pos.x-p.pos.x))>.99,'wrong direction to the breach');
     }
     if(beat==='sink'||beat==='limp')check(net.apparitionBody?.shape===body.shape&&(net.apparitionBody.parts?.length??0)===(body.partActors??[]).filter(a=>!a.dead).length,'retiring body or parts lost over network');
     if(remote)check(fx.arrivalActorId===p.id,'remote seal detached');
     check(![...w.notices,...w.texts].some(n=>n.text===caption)&&w.newsLog.some(n=>n.text===caption),'caption or history routing');
     rendered.clear();r.worldOnly=false;r.directorCinematic=false;const back=seedGlobalRandom(4456+i);try{r.render(w);}finally{back();}
     check(!rendered.has(caption),'normal HUD painted retired caption');proof=true;
    }
   }
   if(i%3)continue;
   r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);rendered.clear();
   const back=seedGlobalRandom(6720+i);let tile;try{tile=cam.render(focus,span);}finally{back();}
   if(before&&caption&&(notice?w.notices:w.texts).some(n=>n.text===caption)){
    originalCaption(r,settings,w,tile,focus,span,notice,caption,rendered);
    if(!original&&rendered.has(caption))original=cam.still('Original combat announcement',caption,tile);
   }
   if(!before&&caption)check(!rendered.has(caption),'caption painted in clip');
   tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'Before',39:'First movement',72:'Signature',108:'Release',174:'Aftermath'})[i],detail,tile));
  }
  check(before?original:proof&&!w.flashes.some(v=>v.fx===key),'missing comparison or cue persisted');
  const pairing={target,observerZone:w.zone.id,anchor,origin,birth,boss,beat},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const d='src/packages/defs/worldboss.ts',o='src/packages/overlays/worldboss.ts',world='src/engine/world.ts';
  const rows=beat==='rise'?[[world,23533],[d,73],[o,324]]:herald?[[d,72],[o,886]]:rising?[[d,73],[o,324],[o,725]]:beat==='fall'?[[d,76],[o,644]]:[[d,(beat==='limp'||beat==='scar')?75:74],[o,330]];
  const sites=rows.map(([file,line])=>({file,line}));
  return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:def.name+' · '+label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,settings.floatKinds,settings.noticeChannels]=saved;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const requested=process.env.POPUP_REVIEW_CASE?.split(','), selected=cases.filter(c=>!requested||requested.includes(c.id));
 if(!selected.length)throw Error('No matching sovereign');
 return batch.captureEncounters(win,base,refresh,process.argv.includes('--apparitions-before'),selected,encounter);
};
