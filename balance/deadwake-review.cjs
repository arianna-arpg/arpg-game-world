// Play both revisions through the same field, kill, realm-entry and return gates.
const batch=require('./combat-popup-batch.cjs'), native=require('./reinforcement-review.cjs');
exports.entry=native.entry;exports.buildPlugins=native.buildPlugins;
const tides=[['steady','file','Risen Host','weathered headstones advance in files'],['flood','surge','Swelling Flood','successive banks of ribs heave out of the soil'],['vanguard','pikes','Grave Vanguard','grave shields rise against ranked pikes']];
const leaders=[['deadwake_pale_shepherd','crook','Pale Shepherd','a hooked crook bearing a grave lantern'],['deadwake_gravemaw','jaw','Gravemaw','a hinged jaw of long fangs'],['deadwake_hollow_choir','choir','Hollow Choir','three ivory singing masks']];
const cases=[],add=(id,stage,title,note,line,props={})=>cases.push({id:'deadwake-'+id,stage,title,note,...props,sites:[{file:line===209?'src/packages/defs/deadwake.ts':'src/engine/world.ts',line}]});
for(const [variant,formation,name,sign] of tides)for(const [monster,emblem,label,mark] of leaders)
  add(variant+'-'+emblem,'entry',name+' · '+label,'On approach, '+sign+'. The column enters from the actual avenue. Its leader carries '+mark+'.',21481,{variant,formation,monster,emblem});
for(const [monster,emblem,label,mark] of leaders){
  add(emblem+'-rout','rout',label+' falls · the tide breaks','The fall of '+mark+' is followed by command pennants buckling down both sides of the column.',209,{monster,emblem});
  add(emblem+'-fallen','fallen',label+' falls after the ebb','Only '+mark+' falls. This leader survived the end of its tide.',209,{monster,emblem});
}
add('spent','ebb','The Deadwake spends itself','The ribs of the last breach sink into the road. The host already on the ground keeps fighting.',21462);
add('gate','gateClose','The Necropolis drifts out of reach','The vertebrae of the open gate fold down as the travelling seat passes beyond reach.',23569);
add('throne','throne','The Bonelord holds court','A throne of splayed ribs rises about the crowned Bonelord in its own ossuary.',23597);
add('purge','purge','The Bonelord is defeated','The crown breaks, the vertebrae of the throne fall away, and a short bone path shows the bearing to the real return exit.',55101);
add('crown','crown','A Bonelord without a travelling seat','Recovery case. A retained boss with no active Necropolis drops its crown without signaling that the seat was purged.',55101);
add('crumble','crumble','The Necropolis crumbles on departure','The last lengths of the bone arch settle into the ground as the party returns. The cycle clears on this return.',6693);
function encounter({id,stage,title,note,variant='steady',formation='file',monster='deadwake_gravemaw',emblem='jaw',sites,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview,{camera,arenaStage,originalCaption}=window.pairedCombat;
  const undo=seedGlobalRandom(71248),r=__game.renderer,settings=__game.settings(),saved=[settings.floatKinds,settings.noticeChannels];
  const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const assert=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',71148),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
    // Keep the separate level-up milestone out of the realm reward comparisons.
    const level=['purge','crown','crumble'].includes(stage)?60:25;
    for(let i=1;i<level;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    const zid=w.devMintTileset('crypt',0,15,{seed:773311});assert(zid,'no surface');
    for(let i=0;i<3;i++)w.update(1/60);
    const field=w.sim.deadwakeField,cfg=field.surge(),home=w.zone,arena=arenaStage(w),view=()=>w.devOverlayView();
    const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y),toward=(a,b,d)=>{const n=dist(a,b)||1;return {x:a.x+(b.x-a.x)*d/n,y:a.y+(b.y-a.y)*d/n};};
    const place=(a,pos)=>{a.pos=w.findFreeSpot(w.clampPos(pos,a.radius),a.radius);};
    const guard=w.createMonster('goblin_skirmisher',4,'enemy');place(guard,toward(arena,{x:0,y:0},405));guard.untargetable=true;
    w.actors=[p,guard,...w.livingSpawners()];if(w.cull)w.cull.need=Math.max(24,w.cull.need);
    const leaderKill=stage==='rout'||stage==='fallen',inside=['throne','purge','crown','crumble'].includes(stage);
    const tide=!inside&&stage!=='gateClose',bossKill=stage==='purge'||stage==='crown';
    const origin=w.deadwakeEntryPoint({coord:home.map}),entryGuess=toward(origin,arena,226);place(p,entryGuess);
    const row=cfg.variants.find(v=>v.id===variant);
    const normalRoll=w.weightedPick.bind(w);
    w.weightedPick=(table,...rest)=>table===cfg.leaderPool?monster:normalRoll(table,...rest);
    field.update(.001,view());
    let boss,gate,exit,death,land,anchored,arrival,leaderBefore=0,remaining=0;
    const leaderTag=inside?'necropolis_boss':'deadwake_leader',swing=makeSkillInstance(SKILLS.cleave,1);
    const getBoss=()=>w.actors.find(a=>a.tag===leaderTag&&!a.dead);
    function exhaust(){
      const save=field.snapshot();assert(save.wakes.length===1,'expected a live wake');
      save.wakes[0].pouredSec=cfg.pourBudgetSec-.012;
      field.restore(save);field.update(.025,view());w.updateDeadwakeStream(.001);
      assert(!field.deadwakeOn(zid),'pour not exhausted');
    }
    function loose(){
      // Pick a real variant at creation. Its full strength, growth, color and
      // pour budget are minted by the same field method as a natural wake.
      const pick=field.pickVariant;field.pickVariant=()=>row;
      try{assert(field.devIgnite(view(),zid),'no wake');}finally{field.pickVariant=pick;}
      field.update(.001,view());assert(field.deadwakeOn(zid)?.variant===row.name,'wrong tide');
      w.deadwakeStreamTimer=0;w.updateDeadwakeStream(.001);boss=getBoss();assert(boss?.defId===monster,'wrong commander');
      arrival={...boss.pos};anchored={...boss.pos};assert(w.actors.some(a=>a.tag==='deadwake_spawn'),'no real column');
    }
    function seat(){
      assert(field.devForceNecropolis(view(),zid),'no fused seat');
      const far=w.farPoint;w.farPoint=(n,...args)=>n===440?arena:far.call(w,n,...args);
      try{w.updateNecropolis();}finally{w.farPoint=far;}
      gate=w.necropolisPortalsView()[0]?.pos;assert(gate,'missing access gate');gate={...gate};
      place(p,toward(gate,origin,85));
    }
    function enter(){
      w.enterNecropolis(gate);boss=getBoss();
      assert(w.inCave&&boss?.defId==='deadwake_bonelord','not in Bonelord arena');
      exit=w.exits.find(e=>e.to===zid);assert(exit,'missing physical exit');
      arrival={...boss.pos};anchored={...boss.pos};
    }
    function defeat(){
      assert(boss&&!boss.dead,'boss already dead');
      death={...boss.pos};for(let i=0;i<6&&!boss.dead;i++)w.resolveHit(p,swing,boss,1,0,{physical:boss.maxLife()*30},true);
      assert(boss.dead,'finisher failed');
    }
    if(tide&&stage!=='entry'){
      const seeded=seedGlobalRandom(94017);
      try{loose();}finally{seeded();}
      if(stage==='fallen')exhaust();
      if(leaderKill)place(p,toward(boss.pos,arena,p.radius+boss.radius+7));
    }else if(!tide){
      seat();
      if(inside&&stage!=='throne'){
        enter();place(p,toward(boss.pos,exit.pos,p.radius+boss.radius+6));
        if(stage==='crown'){
          // A saved-state fallback: the real realm and its live boss remain
          // while the world layer has no travelling seat to mark defeated.
          const save=field.snapshot();save.necropolis=null;field.restore(save);assert(!field.necropolisInfo(),'seat still present');
        }
        if(stage==='crumble'){
          defeat();assert(field.necropolisInfo()?.defeated,'no defeated seat to leave');place(p,toward(exit.pos,arena,43));
        }
      }
    }
    // Opening and closure share one comparison. The body and gate both come
    // from native handlers; the accelerated drift moves the real seat.
    if(stage==='gateClose'){w.necropolisPortals.length=0;}
    w.texts=[];w.notices=[];w.flashes=[];
    const caption=({
      entry:'An undead tide pours into '+home.name+' — the Deadwake breaks!',rout:'The Deadwake breaks, and its tide recedes!',fallen:'The undead host-leader falls!',
      ebb:cfg.ebbText,gateClose:'The Necropolis drifts beyond reach…',throne:'The Bonelord holds the Necropolis!',
      purge:'The Bonelord falls — leave the Necropolis and the cycle breaks anew!',crown:'The Bonelord falls!',
      crumble:'The Necropolis crumbles behind you — the tides disperse, the cycle begins anew.',
    })[stage],isNotice=!bossKill;
    const seen=[],fxs=new Set(),ink=new Set(),textCall=w.text.bind(w),notice=w.notice.bind(w);
    w.text=(...args)=>{seen.push(args[1]);return textCall(...args);};w.notice=(...args)=>{seen.push(args[0]);return notice(...args);};
    ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','civic','war'].map(k=>[k,before]));
    const cam=camera(w,r,before,480,300,before&&!isNotice),tiles=[],birth=stage==='gateClose'?69:21,markers=[{label:title,seconds:birth/60}];
    r.worldOnly=false;r.directorCinematic=false;
    let poster,original,fired=-1,guide=false;
    for(let tick=0;tick<=birth+147;tick++){
      const sim=seedGlobalRandom(35821+tick);
      try{
        if(stage==='gateClose'&&tick===0){
          const far=w.farPoint;w.farPoint=(n,...args)=>n===440?arena:far.call(w,n,...args);
          try{w.updateNecropolis();}finally{w.farPoint=far;}
          gate={...w.necropolisPortalsView()[0].pos};
        }
        if(tick===birth){
          if(stage==='entry')loose();
          if(leaderKill||bossKill)defeat();
          if(stage==='ebb'){leaderBefore=boss.id;exhaust();assert(!boss.dead,'ebb killed the commander');}
          if(stage==='gateClose'){
            const save=field.snapshot();save.necropolis.coord.x=home.map.x+cfg.necropolis.accessRadius+9;
            field.restore(save);w.updateNecropolis();assert(!w.necropolisPortalsView().length,'transit still open');
          }
          if(stage==='throne')enter();
          if(stage==='crumble'){
            w.travelThrough(exit);p.invulnerable=true;land={...p.pos};
            assert(!w.inCave&&w.zone.id===zid&&!field.necropolisInfo()&&field.peek().length===0,'return did not clear the cycle');
          }
        }
        for(const a of [...w.actors])if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
        w.update(1/60);
        for(const f of w.flashes)if(f.life>0){
          fxs.add(f.fx);
          if(stage==='entry'&&f.fx==='world:wake_bearing_'+formation&&dist(f.pos,p.pos)<3&&Math.cos(f.facing-Math.atan2(arrival.y-f.pos.y,arrival.x-f.pos.x))>.97)guide=true;
          if(stage==='purge'&&f.fx==='world:wake_escape'&&exit&&Math.cos(f.facing-Math.atan2(exit.pos.y-f.pos.y,exit.pos.x-f.pos.x))>.99)guide=true;
        }
        if(tick===birth){fired=tick;remaining=w.actors.filter(a=>a.tag==='deadwake_spawn'&&!a.dead).length;}
      }finally{sim();}
      if(tick%3)continue;
      let focus=stage==='gateClose'?gate:stage==='crumble'?(land??p.pos):death??boss?.pos??origin;
      let span=218;
      if(stage==='entry'){
        const n=Math.min(1,Math.max(0,(tick-birth-39)/32)),k=n*n*(3-2*n);
        const dest=boss?.pos??p.pos;
        focus={x:p.pos.x+(dest.x-p.pos.x)*k,y:p.pos.y+(dest.y-p.pos.y)*k};span=188+30*k;
      }
      if(stage==='throne'&&tick<birth)focus=gate;
      if(stage==='ebb')focus=w.deadwakeEntryPoint({coord:home.map});
      if(leaderKill||bossKill)span=184;
      if(stage==='purge'&&tick>birth+66){
        const n=Math.min(1,(tick-birth-66)/22),k=n*n*(3-2*n);focus={x:death.x+(p.pos.x-death.x)*k,y:death.y+(p.pos.y-death.y)*k};span=198;
      }
      focus={x:focus.x,y:focus.y-7};
      r.setBaseZoom(2);ink.clear();const stable=seedGlobalRandom(8671+tick);let tile;
      try{tile=cam.render(focus,span);}finally{stable();}
      if(before&&seen.includes(caption)){
        originalCaption(r,settings,w,tile,focus,span,isNotice,caption,ink);
        if(ink.has(caption)&&!original)original=cam.still('Original combat message',caption,tile);
      }
      if(!before)assert(!ink.has(caption)&&!w.texts.some(x=>!x.kind&&ink.has(x.text)),'combat text painted: '+w.texts.filter(x=>!x.kind&&ink.has(x.text)).map(x=>x.text).join(' | '));
      tiles.push({tick,tile});if(tick===birth+(stage==='entry'?78:42))poster=cam.still(title,note,tile);
    }
    const expected=stage==='entry'?'entry_'+formation:leaderKill?stage+'_'+emblem:stage;
    assert(fired===birth&&poster&&seen.includes(caption)===before,'missing gameplay or incorrect emission '+seen);
    assert(before?original:fxs.has('world:wake_'+expected),'missing '+(before?'original lettering':'world:wake_'+expected)+' / '+[...fxs]);
    if(stage==='entry'&&!before){
      assert(guide&&fxs.has('world:wake_muster_'+emblem)&&fxs.has('world:wake_track_'+formation),'missing bearing, commander or rank');
    }
    if(leaderKill)assert((w.ledger.deadwake_routed??0)===(stage==='rout'?1:0)&&!field.deadwakeOn(zid),'wrong rout');
    if(stage==='ebb')assert(boss.id===leaderBefore&&!boss.dead&&remaining>0&&!w.ledger.deadwake_routed,'ebb cleared the standing host');
    if(stage==='gateClose'&&!before)assert(fxs.has('world:wake_gateOpen'),'no opening before drift');
    if(bossKill)assert((w.ledger.necropolis_purged??0)===(stage==='purge'?1:0)&&(!w.necropolisRealmContext),'wrong reward outcome');
    if(stage==='purge')assert(field.necropolisInfo()?.defeated&&(before||guide),'missing return bearing or defeated seat');
    const pairing={zid,stage,variant,monster,birth,origin:anchored??gate??origin,remaining,credit:w.ledger.deadwake_routed??0};
    const motion=cam.pack(tiles,markers);
    if(before)return {id,paired:true,pairing,motion,original};
    return {id,paired:true,pairing,motion,name:(inside||stage==='gateClose'?'Necropolis':'Deadwake')+' · '+title,
      previousCaption:caption,note,archiveOwner:id,archiveSites:sites,recordedAt:sites,
      frames:[cam.still('Before','The encounter before the transition.',tiles[0].tile),poster,cam.still('Settled',note,tiles.at(-1).tile)],defaultFrame:1};
  }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--wake-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);};
