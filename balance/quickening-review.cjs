const batch=require('./combat-popup-batch.cjs'),shared=require('./road-approach-review.cjs');
exports.entry=shared.entry;
exports.buildPlugins=shared.buildPlugins;
const grounds={"farmland":["grain","Farmland","ears of grain"],"deepwood":["wood","Deepwood","leafing branches"],"crypt":["stone","Crypt","courses of cut stone"],"tundra":["ice","Tundra","ice blades"]},modes={"call":["A distant window opens","mapOpen"],"wake":["The ground awakens underfoot","wake"],"form":["The Surge Echo takes shape","form"],"bearing":["An Echo beyond sight","bearing"],"break":["The Echo falls on living ground","break"],"fade":["The local window closes","rest"],"quiet":["A distant window closes","mapClose"],"afterglow":["The Echo outlasts its window","spent"]};
const cases=Object.entries(grounds).flatMap(([biome,[rig,place,material]])=>Object.entries(modes).map(([mode,[label,beat]])=>({id:'quicken-'+biome+'-'+mode,biome,rig,place,material,mode,label,beat})));
function encounter({id,biome,rig,place,material,mode,label,beat,before}){
 const check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview,{arenaStage,camera,originalCaption}=window.pairedCombat;
 const restore=seedGlobalRandom(93111),r=__game.renderer,settings=__game.settings(),c=document.getElementById('game').getContext('2d'),fill=c.fillText;
 const saved=[settings.floatKinds,settings.noticeChannels,r.worldOnly,r.directorCinematic,r.directorFocus];
 try{
  const w=makeSimWorld('warrior',3941),p=w.player;p.level=38;p.xpNeeded=120000;p.invulnerable=true;w.clientActionHook=()=>{};
  const remote=beat==='mapOpen'||beat==='mapClose',death=beat==='break'||beat==='spent';
  const target=w.devMintTileset(biome,0,10,{seed:781024});check(target,'missing eligible terrain');
  if(remote)check(w.devMintTileset('grassland',0,11,{seed:680299}),'missing observer zone');
  w.update(1/60);
  const f=w.sim.quickeningField,cfg=f.surge(),z=w.zoneMap[target],base=z.level;
  const stage=arenaStage(w),point=(dx,dy)=>w.findFreeSpot(w.clampPos({x:stage.x+dx,y:stage.y+dy},24),16);
  const observer=point(0,0),close=point(49,-4);
  const far=[point(-455,100),point(455,40),point(20,-465)].sort((a,b)=>Math.hypot(b.x-observer.x,b.y-observer.y)-Math.hypot(a.x-observer.x,a.y-observer.y))[0];
  const echoAt=beat==='bearing'||beat==='wake'||beat==='rest'?far:close;
  p.pos={...observer};
  const oldFar=w.farPoint.bind(w);w.farPoint=(n,...rest)=>n===520?{...echoAt}:oldFar(n,...rest);
  const foe=w.spawnEventActor([{id:'goblin_skirmisher',weight:1}],9,'enemy','goblin','review_opponent');foe.pos=point(-60,33);foe.aiAwakened=true;
  const echo=()=>w.actors.find(a=>a.tag==='surge_echo'&&!a.dead);
  const activate=()=>{const view=w.devOverlayView();f.update(0,view);check(f.devIgnite(view,target),'surge did not seat');w.quickenSweepAcc=.5;return f.quickeningOn(target);};
  const expire=()=>{check(f.devFade(target),'expiry without a window');f.update(0,w.devOverlayView());w.quickenSweepAcc=.5;};
  const birth=24;let arc,caption,corpseAt,hit,proof=false,original;
  const initial=death||beat==='rest'||beat==='mapClose';
  if(initial){
    arc=activate();w.update(1/60);check(z.quickened?.key===arc.id,'level stamp missing');
    if(death){hit=echo();check(hit&&Math.hypot(hit.pos.x-close.x,hit.pos.y-close.y)<5,'missing real echo');}
    if(beat==='spent'){expire();w.update(1/60);check(!z.quickened&&!f.quickeningOn(target),'window still active');}
  }
  const rendered=new Set(),tiles=[],frames=[],cam=camera(w,r,before,480,300,false);
  settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  w.notices=[];w.flashes=[];w.texts=[];c.fillText=function(s,...a){rendered.add(s);return fill.call(this,s,...a);};
  const key='world:quicken_'+rig+'_'+beat;
  const detail={
   mapOpen:'A folded relief map opens beside the witness. Its '+material+' stand up from the distant ground.',
   wake:'A seam of buried gilt branches across the ground and lifts '+material+' from its surface.',
   form:'Filaments rise from the soil and assemble the champion’s faceted silhouette around its moving body.',
   bearing:'Successive shards of the Echo’s amber lattice travel inward along its actual bearing.',
   break:'The Echo splits above its point of death. Gold runs back into the still-awakened terrain.',
   rest:'The '+material+' subside in sequence, and the last glint withdraws into the ground.',
   mapClose:'The '+material+' settle into the relief map. The two leaves fold shut.',
   spent:'The Echo’s shell falls apart. The fragments cool on ground whose window has already closed.'
  }[beat];
  for(let i=0;i<=174;i++){
   const undo=seedGlobalRandom(39841+i);
   try{
    if(i===birth){
      if(!initial)arc=activate();
      if(beat==='rest'||beat==='mapClose')expire();
      if(death){
        corpseAt={...hit.pos};const cleave=makeSkillInstance(SKILLS.cleave,1);
        for(let k=0;k<16&&!hit.dead;k++)w.resolveHit(p,cleave,hit,1,0,{physical:hit.maxLife()*300},true);
        check(hit.dead&&w.ledger.surge_echoes_slain===1,'no native echo kill');
      }
      const open=cfg.announce.surge.replace('{zone}',z.name).replace('{level}',String(arc.level)).replace('{mins}',String(Math.max(1,Math.round(arc.timeLeft/60))));
      caption=({mapOpen:open,wake:'The ground here runs QUICK — level '+arc.level+' while the window holds. Reap it.',form:cfg.echo.announce.replace('{zone}',z.name),bearing:cfg.echo.announce.replace('{zone}',z.name),
        break:'The echo breaks; the surge howls on without it.',spent:'The echo breaks; the surge howls on without it.',mapClose:cfg.announce.fade.replace('{zone}',z.name),rest:cfg.announce.fade.replace('{zone}',z.name)})[beat];
    }
    for(const a of w.actors)if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
    w.update(1/60);
   }finally{undo();}
   if(i===birth){
    if(remote)check(!echo()&&w.zone.id!==target,'distant window materialized here');
    if(beat==='wake')check(w.ledger.quickenings_seen===1&&z.level===arc.level,'no awakening');
    if(beat==='rest'||beat==='mapClose')check(!f.quickeningOn(target)&&!z.quickened&&z.level===base,'ground did not revert');
    if(beat==='form'||beat==='bearing'){hit=echo();check(hit&&f.quickeningOn(target).echoStaged,'no real champion');}
    if(beat==='break')check(f.quickeningOn(target)?.echoDown&&z.quickened,'kill wrongly ended the window');
    if(before)check(w.notices.some(n=>n.text===caption),'original did not fire on cue: '+caption+' '+w.notices.map(n=>n.text));
    else{
      const fx=w.flashes.find(a=>a.fx===key);check(fx&&fx.life>=fx.maxLife-.04,'missing fresh '+key+' '+w.flashes.map(f=>f.fx));proof=true;
      check(window.roadReview.roadSnapshot(w,1).flashes.some(v=>v.fx===key),'co-op transition missing');
      if(beat==='form')check(fx.arrivalActorId===hit.id,'formation lost the Echo');
      if(beat==='bearing')check(Math.cos(fx.facing-Math.atan2(hit.pos.y-p.pos.y,hit.pos.x-p.pos.x))>.98,'wrong bearing');
      if(remote){
        check(fx.arrivalActorId===p.id,'the relief map lost its witness');
        if(z.map.x!==w.zone.map.x||z.map.y!==w.zone.map.y)check(Math.cos(fx.chartBearing-Math.atan2(z.map.y-w.zone.map.y,z.map.x-w.zone.map.x))>.999,'wrong map route');
      }
      if(death)check(Math.hypot(fx.pos.x-corpseAt.x,fx.pos.y-corpseAt.y)<1,'misplaced fracture');
      const words=beat==='spent'?'The last afterimage of the surge breaks.':caption;
      check(w.newsLog.some(n=>n.text===words),'missing event history '+words);
      check(!w.notices.some(n=>n.text===caption),'announcement still emitted');
      r.worldOnly=false;r.directorCinematic=false;rendered.clear();const back=seedGlobalRandom(544+i);try{r.render(w);}finally{back();}
      check(!rendered.has(caption),'announcement on normal HUD');
    }
   }
   if(i%3)continue;
   const center=death?close:beat==='form'?close:observer;
   const focus={x:center.x,y:center.y-4},span=beat==='wake'||beat==='rest'?195:180;
   r.worldOnly=true;r.directorCinematic=false;r.setBaseZoom(2);rendered.clear();
   const undoRender=seedGlobalRandom(6902+i);let tile;try{tile=cam.render(focus,span);}finally{undoRender();}
   if(before&&caption&&w.notices.some(n=>n.text===caption)){originalCaption(r,settings,w,tile,focus,span,true,caption,rendered);if(!original&&rendered.has(caption))original=cam.still('Original combat announcement',caption,tile);}
   if(!before&&caption)check(!rendered.has(caption),'retired caption painted in crop');
   tiles.push({tile});if([0,39,72,108,174].includes(i))frames.push(cam.still(({0:'The ground before',39:'First movement',72:'At full form',108:'Release',174:'Aftermath'})[i],detail,tile));
  }
  check(before?original:proof&&!w.flashes.some(f=>f.fx===key),'comparison missing or cue persisted');
  if(!before&&beat==='mapOpen'){
    const signals=['writ_wax_issue_1','quicken_'+rig+'_mapOpen','writ_bone_raise_2','quicken_'+rig+'_mapClose','writ_iron_issue_1']
      .map((key,i)=>w.witnessedMoment(p,key,'#dfbd73',2,'review-slot-'+i));
    check(signals.every(s=>Number.isFinite(s.pos.x)&&Number.isFinite(s.pos.y))&&new Set(signals.map(s=>s.facing)).size===signals.length,'two concurrent world notices used the same slot');
  }
  if(!before&&beat==='form'){
    // Keep the old champion alive across a CLOSED and subsequently REOPENED native window.
    const old=hit;expire();w.update(1/60);const replacement=activate();w.update(1/60);
    const successor=w.actors.find(a=>a.tag==='surge_echo'&&!a.dead&&a.eventKey===replacement.id);
    check(successor&&successor!==old&&replacement.id!==arc.id,'no independent successor');
    const strike=a=>{const skill=makeSkillInstance(SKILLS.cleave,1);for(let k=0;k<16&&!a.dead;k++)w.resolveHit(p,skill,a,1,0,{physical:a.maxLife()*300},true);check(a.dead,'test strike failed');};
    strike(old);check(!f.quickeningOn(target).echoDown&&w.flashes.some(v=>v.fx==='world:quicken_'+rig+'_spent'),'old Echo claimed the replacement window');
    strike(successor);check(f.quickeningOn(target).echoDown&&w.flashes.some(v=>v.fx==='world:quicken_'+rig+'_break'),'current Echo lost its window');
  }
  const pairing={target,zone:w.zone.id,mode,birth,level:arc.level,observer,close,far},motion=cam.pack(tiles,[{label,seconds:birth/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const defs='src/packages/defs/quickening.ts',overlay='src/packages/overlays/quickening.ts',world='src/engine/world.ts';
  const sites=(beat==='wake'?[[world,22282],[defs,75],[overlay,263],[overlay,352]]:beat==='mapOpen'?[[defs,75],[overlay,263],[overlay,352]]:beat==='rest'||beat==='mapClose'?[[defs,76],[overlay,193],[overlay,352]]:death?[[defs,180]]:[[defs,71],[world,22309]]).map(([file,line])=>({file,line}));
  return {id,paired:true,pairing,motion,frames,defaultFrame:2,name:place+' · '+label,note:detail,previousCaption:caption,recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }finally{c.fillText=fill;[settings.floatKinds,settings.noticeChannels,r.worldOnly,r.directorCinematic,r.directorFocus]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const requested=process.env.POPUP_REVIEW_CASE?.split(','),selected=cases.filter(c=>!requested||requested.includes(c.id));
 if(!selected.length)throw Error('No matching Quickening encounter');
 return batch.captureEncounters(win,base,refresh,process.argv.includes('--quickening-before'),selected,encounter);
};
