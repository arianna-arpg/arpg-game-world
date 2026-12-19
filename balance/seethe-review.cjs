// Native paired encounters for the Seethe's local brood, wing and wake.
const batch=require('./combat-popup-batch.cjs'),native=require('./reinforcement-review.cjs');
exports.entry=native.entry;exports.buildPlugins=native.buildPlugins;
const cases=[];
const add=(key,stage,title,note,line,props={})=>cases.push({id:'seethe-'+key,stage,title,note,sites:[{file:line<1000?'src/packages/defs/swarming.ts':'src/engine/world.ts',line}],...props});
for(let n=1;n<=4;n++)add('brood-'+n,'brood',n+' standing hive throat'+(n===1?'':'s'),'Burrowing grit points to the nearest living mouth. Horn vents flex on every standing hive with the current brood pressure.',23104,{n});
for(const [stage,title,n,away] of [['pinch','One mouth is crushed',3,1],['sealed','This ground falls silent',1,2],['spent','The last standing mouth',1,0]])
 add(stage,stage,title,stage==='pinch'?'A crushed throat vents its last drop; the remaining mouths here are still active.':stage==='sealed'?'The local seam closes while other grounds continue to brood.':'The final cluster of horn lips folds flat and its fissure fills with sand. No throats remain standing in this cycle at this moment.',108,{n,away});
for(let n=1;n<=2;n++){
 add('wake-'+n,'cache',n===1?'A solitary royal-jelly cache':'Two caches in the wing’s wake','A short amber trail points to the nearest cache. Split husk leaves expose the hanging jelly on each real pod.',23125,{n});
 add('harvest-'+n,'spill',n===1?'The last cache opens':'One of two caches opens','The shell peels back and heavy amber beads settle into the sand as the actual cache pays out.',23125,{n,silent:true});
}
for(const [variant,label] of [['veil','Thin Veil'],['swarm','Swarming'],['great','Great Swarming']]){
 for(const home of [false,true])add(variant+(home?'-home':'-out'),'pass',label+(home?' · homebound':' · outbound'),
 'The overflight crosses the player and the upstream entry on the actual heading. Its spacing and density come from this wing.',23147,{variant,home});
 add(variant+'-break','wheel',label+' · the wing breaks','Two royal wing cases fall as a fan of fliers banks toward the real roost. The field reverses course on this kill.',132,{variant});
}
add('alate-down','shed','An alate falls below the break threshold','The royal wing cases fall away independently. The surviving wing stays on course.',132,{silent:true});
add('straggler','stray','A survivor of an earlier wing','The dry folded case drops beside the straggler. Killing this survivor leaves the current wing and its guard count intact.',132);
function encounter({id,stage,title,note,sites,n=1,away=0,variant='swarm',home=false,silent=false,before}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,arenaStage,originalCaption}=window.pairedCombat;
 const undo=seedGlobalRandom(813722),r=__game.renderer,settings=__game.settings(),saved=[settings.floatKinds,settings.noticeChannels];
 const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const assert=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 try{
  const w=makeSimWorld('warrior',23971),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
  for(let i=1;i<50;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
  const zid=w.devMintTileset('hivesands',0,16,{seed:773311});assert(zid,'no arena');
  for(let i=0;i<3;i++)w.update(1/60);
  const sf=w.sim.swarmingField,cfg=sf.surge(),view=()=>w.devOverlayView(),stageAt=arenaStage(w),spot=(x,y)=>({x:stageAt.x+x,y:stageAt.y+y});
  const place=(a,v)=>{a.pos=w.findFreeSpot(w.clampPos(v,a.radius),a.radius);},guard=w.createMonster('goblin_skirmisher',4,'enemy');
  place(guard,spot(315,128));place(p,spot(-180,46));w.time=58;
  const keep=w.actors.filter(a=>a.tag==='bounty_mark');w.actors=[...new Set([p,guard,...keep,...w.livingSpawners()])];if(w.cull)w.cull.need=Math.max(24,w.cull.need);
  const initial=sf.snapshot();const clean={...initial,phase:'rest',broods:[],flight:null,wake:[],restLeft:900};
  sf.restore(clean);sf.update(.001,view());
  const offsets=[[0,0],[49,25],[-36,-25],[36,-38]],far=w.farPoint.bind(w);let positions=0;
  w.farPoint=(d,...args)=>d===380||d===420?spot(...offsets[positions++%offsets.length]):far(d,...args);
  const throat=['brood','pinch','sealed','spent'].includes(stage),pod=stage==='cache'||stage==='spill';
  const death=!['brood','cache','pass'].includes(stage),pick=cfg.variants.find(v=>v.id===variant);
  const live=tag=>w.actors.filter(a=>!a.dead&&a.tag===tag),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const swing=makeSkillInstance(SKILLS.cleave,1);
  let target,focus,dir,wingId,heading,expectedTally=0,origin,deathAt,observed=false,guided=false,individual=false,bodyCount=0,remaining=-1;
  function brood(){
    assert(sf.devIgnite(view(),zid),'no eligible sand');
    const s=sf.snapshot(),here=s.broods.find(b=>b.zoneId===zid);assert(here,'no local ledger');
    here.quota=n;here.broken=0;here.growAcc=0;
    const others=s.broods.filter(b=>b!==here);
    const off=stage==='brood'?Math.min(4,n):away;
    s.broods=[here];
    if(off){
      const other=others[0]??{zoneId:Object.keys(view().byId).find(k=>k!==zid),seen:false};
      assert(view().byId[other.zoneId],'no other ground');s.broods.push({...other,quota:off,broken:0,growAcc:0});
    }
    sf.restore(s);sf.update(.001,view());
    expectedTally=sf.broodOn(zid).tally;
  }
  function launch(){
    assert(sf.devIgnite(view(),zid),'roost unavailable');
    const s=sf.snapshot();s.broods=s.broods.filter(b=>b.zoneId===zid);s.broods[0].quota=cfg.quotaCap;sf.restore(s);sf.update(.001,view());
    const weighted=sf.rng.weighted;sf.rng.weighted=function(table,...args){return table===cfg.variants?pick:weighted.call(this,table,...args);};
    try{assert(sf.devWing(view()),'failed to launch');}finally{sf.rng.weighted=weighted;}
    const state=sf.snapshot();assert(state.flight?.variant===pick.name,'wrong wing');
    state.flight.headT=.75;state.flight.phase=home?'home':'out';
    if(stage==='wheel'||stage==='stray')state.flight.alatesDown=cfg.alateGuard-1;
    sf.restore(state);sf.update(.001,view());
    const info=sf.swarmOn(zid);assert(info?.variant===pick.name,'wing misses the ground');
    wingId=info.id;dir=info.dir;heading=Math.atan2(dir.y,dir.x);
    sf.drainBulletins();
  }
  function wake(){
    launch();const s=sf.snapshot();s.flight.phase='home';s.flight.headT=.00001;s.flight.broken=true;s.flight.passed=[zid];
    sf.restore(s);const randint=sf.rng.int;sf.rng.int=function(a,b){return a===cfg.cachesPerZone[0]&&b===cfg.cachesPerZone[1]?n:randint.call(this,a,b);};
    try{sf.update(.5,view());}finally{sf.rng.int=randint;}
    assert(sf.cachesIn(zid)===n&&!sf.peekFlight(),'return did not bank its wake');
  }
  let forceRoyal=true;const picker=w.weightedPick.bind(w);
  w.weightedPick=(table,...args)=>{if(table===cfg.flightRoster&&forceRoyal){forceRoyal=false;return cfg.alateId;}return picker(table,...args);};
  function stream(){
    w.swarmStreamTimer=0;w.updateSwarmStream(.001);const group=live('swarm_alate');assert(group.length,'no live royal');
    target=group[0];origin={...target.pos};
  }
  if(throat){
    brood();if(death){w.materializeBrood(w.zone);target=live('swarm_brood_node')[0];}
  }else if(pod){
    wake();if(death){w.materializeSwarmWake(w.zone);target=live('royal_cache')[0];}
  }else if(stage==='pass'){
    launch();
    const entry=w.bandFlow(dir).entry,c={x:w.arena.w*.5,y:w.arena.h*.5},len=dist(entry,c)||1;
    place(p,{x:entry.x+(c.x-entry.x)*180/len,y:entry.y+(c.y-entry.y)*180/len});
  }else if(death){
    const fixed=seedGlobalRandom(18763);try{launch();stream();}finally{fixed();}
    if(stage==='stray'){
      const oldId=wingId,prior=sf.snapshot();sf.restore({...clean,seq:prior.seq});sf.update(.001,view());launch();
      assert(oldId!==wingId,'wing identity reused');
    }
  }
  if(target&&death){focus={...target.pos};place(p,{x:focus.x-83,y:focus.y+29});}
  // Keep the native entry trigger pending until its marked tick.
  const had=w.updateSwarmStream.bind(w);let allow=stage!=='pass';
  w.updateSwarmStream=(dt)=>{if(allow)had(dt);};
  w.texts=[];w.notices=[];w.flashes=[];
  const name=w.zone.name,caption=stage==='brood'?'The sand hums — '+n+' hive throat'+(n===1?'':'s')+' stand here ('+expectedTally+'/'+cfg.wingThreshold+' and the swarm wings)':
    stage==='cache'?"Amber glistens in the swarm's wake…":stage==='pass'?'The sky crawls — the Swarming pours over '+name+'!':
    stage==='pinch'?'A hive throat is stamped; '+(n-1)+' still stand here':stage==='sealed'?'This brood ground falls silent; others still hum':
    stage==='spent'?'The brood grounds fall SILENT: the swarming is stamped out':stage==='wheel'||stage==='stray'?'The wing BREAKS, and the Swarming turns for home, spent!':'';
  const beat=stage==='brood'?'throat':stage==='pass'?'passage':stage,notice=w.notice.bind(w),text=w.text.bind(w),seen=[],ink=new Set();
  w.notice=(...args)=>{seen.push(args[0]);return notice(...args);};w.text=(...args)=>{seen.push(args[1]);return text(...args);};
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  settings.noticeChannels=Object.fromEntries(['events','world','civic','war'].map(k=>[k,before]));
  const cam=camera(w,r,before,480,300,false),tiles=[],birth=21,markers=[{label:title,seconds:birth/60}];let poster,original;
  r.worldOnly=false;r.directorCinematic=false;
  for(let tick=0;tick<=birth+171;tick++){
    const seed=seedGlobalRandom(293571+tick);
    try{
      if(tick===birth){
        if(stage==='pass'){allow=true;stream();}
        if(stage==='brood'||stage==='cache'){
          if(throat)w.materializeBrood(w.zone);else w.materializeSwarmWake(w.zone);
          const bodies=live(throat?'swarm_brood_node':'royal_cache');assert(bodies.length===n,'wrong standing bodies');
          target=bodies[0];origin={...target.pos};bodyCount=bodies.length;
        }
        if(death){
          assert(target&&!target.dead,'no target at marker');deathAt={...target.pos};
          for(let i=0;i<10&&!target.dead;i++)w.resolveHit(p,swing,target,1,0,{physical:target.maxLife()*50},true);
          assert(target.dead,'kill did not land');
        }
      }
      for(const a of [...w.actors])if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
      w.update(1/60);
      if(tick===birth){
        if(throat)remaining=sf.broodOn(zid)?.standing??-1;
        else if(pod)remaining=sf.cachesIn(zid);
        else if(death)remaining=sf.snapshot().flight?.alatesDown??-1;
      }
      if(!before&&tick>=birth){
        const cues=w.flashes.filter(f=>f.life>0&&f.fx==='world:seethe_'+beat);
        if(cues.length){observed=true;
          if(stage==='brood')assert(cues.length===n&&cues.every(f=>Math.abs(f.seetheCue.load-expectedTally/cfg.wingThreshold)<.0001),'wrong pressure');
          if(stage==='sealed'&&tick===birth){
            const other=sf.peekBroods().find(b=>b.zoneId!==zid&&b.standing),a=view().byId[zid]?.map,b=view().byId[other?.zoneId]?.map;
            assert(a&&b&&Math.cos(cues[0].facing-Math.atan2(b.y-a.y,b.x-a.x))>.999,'wrong remaining brood bearing');
          }
          if(stage==='pass')assert(cues.every(f=>f.seetheCue.form===pick.formation&&Math.cos(f.facing-heading)>.999),'wrong air lane');
          if(stage==='wheel')assert(cues[0].seetheCue?.form===pick.formation&&Math.cos(cues[0].facing-heading)<-.999,'wrong formation or turn for home');
        }
        if(stage==='pass'&&w.flashes.some(f=>f.fx==='world:seethe_alate'&&f.arrivalActorId===target.id))individual=true;
        if(stage==='brood'||stage==='cache'){
          const g=w.flashes.find(f=>f.fx==='world:seethe_'+(throat?'tremor':'nectar'));
          if(g){const nearest=live(throat?'swarm_brood_node':'royal_cache').sort((a,b)=>dist(g.pos,a.pos)-dist(g.pos,b.pos))[0];
            if(nearest&&Math.cos(g.facing-Math.atan2(nearest.pos.y-g.pos.y,nearest.pos.x-g.pos.x))>.97)guided=true;}
        }
        if(stage==='stray'||stage==='shed')assert(!w.flashes.some(f=>f.fx==='world:seethe_wheel'),'false rout');
      }
    }finally{seed();}
    if(tick%3)continue;
    let at=deathAt??focus??p.pos,span=death?174:204;
    if(!death){
      const n=Math.min(1,Math.max(0,(tick-birth-40)/35)),k=n*n*(3-2*n);
      const dest=stage==='pass'?target?.pos:origin;
      if(dest){const dx=stage==='brood'||stage==='cache'?6:0;at={x:p.pos.x+(dest.x+dx-p.pos.x)*k,y:p.pos.y+(dest.y-p.pos.y)*k};}
      span=190+28*k;
    }
    at={x:at.x,y:at.y-2};r.setBaseZoom(2);ink.clear();
    const stable=seedGlobalRandom(8603+tick);let tile;try{tile=cam.render(at,span);}finally{stable();}
    if(before&&caption&&seen.includes(caption)){
      originalCaption(r,settings,w,tile,at,span,!['pinch','sealed','spent'].includes(stage),caption,ink);
      if(ink.has(caption)&&!original)original=cam.still('Original combat message',caption,tile);
    }
    if(before&&silent&&tick===birth+45)original=cam.still('Original encounter','The same kill before the physical cue.',tile);
    if(!before)assert(!(caption&&ink.has(caption))&&!w.texts.some(x=>!x.kind&&ink.has(x.text)),'unclassified combat text painted: '+w.texts.filter(x=>!x.kind&&ink.has(x.text)).map(x=>x.text));
    tiles.push({tick,tile});if(tick===birth+(death?54:81))poster=cam.still(title,note,tile);
  }
  assert(poster&&(before?original:observed),'missing native '+beat+' or original lettering');
  if(!silent)assert(seen.includes(caption)===before,'wrong emission '+seen);
  if(!before&&!death&&stage!=='pass')assert(guided,'missing real nearest bearing');
  if(stage==='wheel'||stage==='stray')sites=[...sites,{file:'src/packages/overlays/swarming.ts',line:482},{file:'src/packages/overlays/swarming.ts',line:483}];
  if(stage==='pass'&&!before)assert(individual,'alate arrival absent');
  if((throat||pod)&&death)assert(remaining===n-1,'wrong surviving count');
  if(stage==='wheel'||stage==='stray'||stage==='shed'){
    const rout=stage==='wheel'||(before&&stage==='stray');assert((w.ledger.swarming_broken??0)===Number(rout),'wrong break credit');
    assert(remaining===(stage==='shed'?1:rout?cfg.alateGuard:cfg.alateGuard-1),'wrong alate tally '+remaining);
    if(!before)assert(!w.notices.some(item=>item.text.startsWith('The wing BREAKS')),'duplicate break notice');
  }
  const pairing={zid,stage,n,birth,origin:origin??deathAt,bodyCount,variant,home};
  const motion=cam.pack(tiles,markers);
  if(before)return {id,paired:true,pairing,motion,original};
  return {id,paired:true,pairing,motion,name:'The Swarming · '+title,previousCaption:caption||undefined,originalDescription:silent?'The same encounter before the physical cue.':undefined,
    note,archiveOwner:id,archiveSites:sites,recordedAt:sites,frames:[cam.still('Before','The encounter before the transition.',tiles[0].tile),poster,cam.still('Settled',note,tiles.at(-1).tile)],defaultFrame:1};
 }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels]=saved;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{const filter=process.env.POPUP_REVIEW_CASE?.split(',');
 return batch.captureEncounters(win,base,refresh,process.argv.includes('--seethe-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);};
