// Seeded native comparisons for the estate ledger, coach and Countess.
const batch=require('./combat-popup-batch.cjs'),native=require('./reinforcement-review.cjs');
exports.entry=native.entry;exports.buildPlugins=native.buildPlugins;
const cases=[];
function add(key,stage,title,note,line,extra={}){
  cases.push({id:'nightcourt-'+key,stage,title,note,sites:[{file:[96,101,123].includes(line)?'src/packages/defs/longNight.ts':'src/engine/world.ts',line}],...extra});
}
for(const phase of ['day','night']){
  for(let fed=0;fed<3;fed++)add('coach-'+phase+'-'+(fed+1),'visit','Feeding night '+(fed+1)+' · '+phase,
    'The travelling cabinet unfolds. '+fed+' of its three wine cups are filled; the next empty cup is still at stake.',22752,{phase,fed});
  add('estate-'+phase,'visit','Converted estate · '+phase,'All the cups run red. The cabinet wears the estate’s seal and tasseled wine velvet.',22752,{phase,fed:3});
}
for(const hurt of [false,true])add(hurt?'countess-wounded':'countess-arrives','audience',hurt?'The wounded Countess returns':'The Countess takes the floor',
  hurt?'The torn train trails a broken pearl strand on the same Countess whose wounds persisted.':'A matched pair of pearl-trimmed velvet trains fans out beside the crowned figure.',22766,{hurt});
for(const remote of [false,true])for(const royal of [false,true])add((royal?'seat':'claim')+(remote?'-afar':'-here'),'dawn',
  (royal?'The Countess takes court':'The estate converts')+(remote?' · distant':' · local'),
  remote?'A bat-winged courier arrives from the real bearing of the estate, bearing '+(royal?'the coronet.':'its new key.'):
    (royal?'An ermine-trimmed canopy opens at the newly seated court.':'A liveried standard unfurls when the dawn ledger turns the land.'),royal?22719:22717,{remote,royal});
add('bloodmoon-claim','dawn','A blood moon feeds two nights','A marked feeding ground banks two nights at dawn and unfurls its estate standard on crossing the threshold.',22717,{blood:true});
for(const [phase,fed] of [['dawn',1],['day',3],['dusk',0],['night',3]]){
 const dark=phase==='dusk'||phase==='night';
 add('coach-falls-'+phase,'killCoach',(dark?'The coach re-knits':'The coach burns')+' · '+phase,
 dark?'Cold silk stitches the torn carriage curtain and wheel back together. The ground keeps its coach for the next visit.':
 fed===3?'The wheel burns as the estate standards fall outward. The reclaimed ground loses its warp.':'Fire consumes the spokes. This feeding ground is reclaimed before it can convert.',dark?101:96,{phase,fed});
}
add('court-breaks','killCourt','The Court loses every estate','The divided diadem falls and its strings of pearls scatter. The court ledger releases every feeding ground.',123);
for(const phase of ['dusk','dawn'])add('lamps-'+phase,'lamps','The coach ward · '+phase,
  phase==='dusk'?'Cold chains draw tight between the coach lamps as its nocturnal protection begins.':'The silver threads slacken and fade at first daylight, when burning a coach can reclaim the ground.',22752,{phase,silent:true});
function encounter({id,stage,title,note,sites,phase='day',fed=0,hurt=false,royal=false,remote=false,blood=false,silent=false,before}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,arenaStage,originalCaption}=window.pairedCombat;
 const undo=seedGlobalRandom(19406),r=__game.renderer,settings=__game.settings(),prefs=[settings.floatKinds,settings.noticeChannels];
 const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const assert=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 try{
  const w=makeSimWorld('warrior',19108),p=w.player;p.invulnerable=true;w.clientActionHook=()=>{};
  for(let i=1;i<50;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
  const zid=w.devMintTileset(blood?'meadow':'crypt',0,15,{seed:879117});assert(zid,'no arena');
  for(let i=0;i<3;i++)w.update(1/60);
  const field=w.sim.longNightField,cfg=field.surge(),view=()=>w.devOverlayView(),base=arenaStage(w),name=w.zone.name;
  const spot=(x,y)=>({x:base.x+x,y:base.y+y}),guard=w.createMonster('goblin_skirmisher',4,'enemy');
  p.pos=w.findFreeSpot(spot(-78,35),p.radius);guard.pos=w.findFreeSpot(spot(267,129),guard.radius);
  const residents=w.actors.filter(a=>a.tag==='bounty_mark');
  w.actors=[...new Set([p,guard,...w.livingSpawners(),...residents])];if(w.cull)w.cull.need=Math.max(24,w.cull.need);
  const far=w.farPoint.bind(w);
  w.farPoint=(n,...args)=>n===520?spot(0,0):n===420?spot(91,-23):far(n,...args);
  const bossCase=stage==='audience'||stage==='killCourt',killing=stage==='killCourt'||stage==='killCoach',dawn=stage==='dawn';
  const hours={day:52,dusk:102,night:175,dawn:226};
  const birth=24;
  w.time=stage==='lamps'?(phase==='dawn'?216:96)-birth/60:dawn?215.999-birth/60:hours[phase];
  const byTag=tag=>w.actors.find(a=>!a.dead&&a.tag===tag);
  const coach=()=>byTag('long_night_coach'),countess=()=>byTag('long_night_court');
  let dest=zid,other,focus,deadAt,bossOrigin,transitAt,verified=false,beforeCount=0,paid=0,original,poster;
  function establish(z){assert(field.devEstablish(view(),z),'ground could not be established '+z);}
  function second(){
    for(const z of Object.values(view().byId))if(z.id!==zid&&field.devEstablish(view(),z.id))return z.id;
    throw Error('no eligible second estate');
  }
  function initial(){
    if(remote){other=second();dest=other;if(royal)establish(zid);}
    else{establish(zid);if(royal||bossCase)other=second();}
    if(royal||bossCase){
      field.devFeed(dest,cfg.nightsToConvert+1);
      const secondId=remote?zid:other;
      field.devFeed(secondId,cfg.nightsToConvert-(dawn?1:0));
    }else if(dawn){
      field.devFeed(dest,cfg.nightsToConvert-(blood?cfg.bloodmoonWorth:1));
      if(blood){
        w.sim.weather.restore({fronts:[{kind:'bloodmoon',pos:{...w.zone.map},vel:{x:0,y:0},radius:60,age:12,life:120,intensity:1}]});
        assert(w.sim.weather.sample(w.zone)?.kind==='bloodmoon','no blood moon over the ground');
      }
    }else field.devFeed(zid,fed);
    if(hurt){const i=field.groundOn(zid);field.setCountessLife(i.id,.43);}
    field.consumeAnnouncements();
  }
  if(stage!=='visit'&&stage!=='audience'){
    initial();field.update(.001,view());const seeded=seedGlobalRandom(501);
    try{w.updateLongNight(.001);}finally{seeded();}
    if(killing||stage==='lamps'){
      const target=stage==='killCourt'?countess():coach();assert(target,'no body to test');
      bossOrigin={...target.pos};focus={...target.pos};
    }
    if(dawn){beforeCount=field.groundOn(dest).fedNights;focus={...p.pos};}
  }
  const destName=w.zoneMap[dest]?.name??name,caption=stage==='visit'?(fed>=cfg.nightsToConvert?
    'The Court holds '+name+' — its coach stands gloom-warded. Burn it by day.':
    'A gloom coach is parked in '+name+' — the Court is feeding here (night '+(fed+1)+' of '+cfg.nightsToConvert+').'):
    stage==='audience'?'The COUNTESS holds court here'+(hurt?', still wounded':'')+' — break it and the Long Night breaks.':
    dawn?(royal?'The COUNTESS takes court at '+destName+' — the Long Night deepens.':'Three nights fed — '+destName+' belongs to the Court now. Burn its coach by day.'):
    stage==='killCoach'?(phase==='dawn'||phase==='day'?(fed>=cfg.nightsToConvert?"The coach burns in the daylight, and the Court's hold on this ground breaks!":'The coach burns; the Court will not feed here again.'):'The gloom re-knits the carriage. Break it by DAYLIGHT and it stays broken.'):
    stage==='killCourt'?'The Countess falls, her court breaks, and every feeding ground with it!':'';
  const beat=stage==='visit'?(fed>=cfg.nightsToConvert?'estate':'coach'):stage==='audience'?(hurt?'wounded':'audience'):
    dawn?(remote?(royal?'royalHerald':'claimHerald'):(royal?'accession':'claim')):
    stage==='killCourt'?'downfall':(phase==='dawn'||phase==='day'?(fed>=cfg.nightsToConvert?'release':'burn'):'reknit');
  const seen=[],notice=w.notice.bind(w),text=w.text.bind(w),ink=new Set(),swing=makeSkillInstance(SKILLS.cleave,1);
  w.texts=[];w.notices=[];w.flashes=[];
  w.notice=(...args)=>{seen.push(args[0]);return notice(...args);};w.text=(...args)=>{seen.push(args[1]);return text(...args);};
  ctx.fillText=function(s,...args){ink.add(s);return fill.call(this,s,...args);};
  settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  settings.noticeChannels=Object.fromEntries(['events','world','civic','war'].map(k=>[k,before]));
  const cam=camera(w,r,before,480,300,false),tiles=[],markers=[{label:title,seconds:birth/60}];
  r.worldOnly=false;r.directorCinematic=false;
  for(let tick=0;tick<=birth+180;tick++){
    const seed=seedGlobalRandom(78200+tick);
    try{
      if(tick===birth){
        if(stage==='visit'||stage==='audience'){
          initial();field.update(.001,view());w.updateLongNight(.001);
          const target=bossCase?countess():coach();assert(target,'missing arrival');
          bossOrigin={...target.pos};focus={...target.pos};
          if(bossCase){
            const expected=hurt&&!before ? .43 : 1;
            assert(Math.abs(target.life/target.maxLife()-expected)<.01,'incorrect preserved wounds');
          }
        }
        if(dawn){w.time=216.001;field.update(.001,view());w.updateLongNight(.001);}
        if(killing){
          const target=stage==='killCourt'?countess():coach();
          assert(target&&!target.dead,'target unavailable');deadAt={...target.pos};
          for(let i=0;i<9&&!target.dead;i++)w.resolveHit(p,swing,target,1,0,{physical:target.maxLife()*40},true);
          assert(target.dead,'finisher failed');paid=w.ledger.long_night_reclaimed??0;
        }
      }
      for(const a of [...w.actors])if(a!==p&&!a.dead)window.popupBatch.updateAI(a,w,1/60);
      w.update(1/60);
      if(!before&&tick>=birth&&!silent){
        const f=w.flashes.find(f=>f.fx==='world:court_'+beat);
        if(f){
          verified=true;
          if(dawn&&!remote){
            const host=royal?countess():coach();assert(host&&Math.hypot(f.pos.x-host.pos.x,f.pos.y-host.pos.y)<host.radius+23||transitAt,'court sign not at the host');
          }
          if(stage==='visit')assert(f.arrivalActorId===coach()?.id&&f.courtCue.fed===fed&&f.courtCue.warded===(phase==='night'),'wrong cabinet or ward');
          if(dawn&&!transitAt){transitAt={...f.pos};if(remote){
            const d=w.zoneMap[dest].map,h=w.zone.map;assert(Math.cos(f.facing-Math.atan2(d.y-h.y,d.x-h.x))>.999,'wrong herald bearing');
          }}
        }
      }
    }finally{seed();}
    if(tick%3)continue;
    const target=stage==='visit'||stage==='lamps'?coach():stage==='audience'?countess():undefined;
    let at=deadAt??target?.pos??focus??(bossCase?spot(91,-23):base);
    if(dawn){
      const host=royal?spot(91,-23):base;
      const d=w.zoneMap[dest].map,h=w.zone.map,a=Math.atan2(d.y-h.y,d.x-h.x);
      const target=remote?{x:p.pos.x+Math.cos(a)*27,y:p.pos.y+Math.sin(a)*27-7}:{x:host.x+(royal?0:-16),y:host.y};
      const n=Math.max(0,Math.min(1,(tick-birth+3)/39)),k=n*n*(3-2*n);
      at={x:p.pos.x+(target.x-p.pos.x)*k,y:p.pos.y+(target.y-p.pos.y)*k};
    }
    at={x:at.x,y:at.y+1};
    const span=dawn?192:stage==='lamps'?145:stage==='killCourt'?197:179;
    r.setBaseZoom(2);ink.clear();const stable=seedGlobalRandom(7130+tick);let tile;
    try{tile=cam.render(at,span);}finally{stable();}
    if(before&&caption&&seen.includes(caption)){
      originalCaption(r,settings,w,tile,at,span,true,caption,ink);
      if(ink.has(caption)&&!original)original=cam.still('Original combat message',caption,tile);
    }
    if(before&&silent&&tick===birth+45)original=cam.still('Original coach at the light boundary','The same light change before the lamp chains.',tile);
    if(!before)assert(!(caption&&ink.has(caption))&&!w.texts.some(x=>!x.kind&&ink.has(x.text)),'combat text painted: '+w.texts.filter(x=>!x.kind&&ink.has(x.text)).map(x=>x.text));
    tiles.push({tick,tile});if(tick===birth+(dawn||killing?93:54))poster=cam.still(title,note,tile);
  }
  if(!silent)assert(seen.includes(caption)===before,'wrong notice: '+seen);
  assert(poster&&(before?original:verified||silent),'missing recorded visual '+beat);
  if(dawn){const final=field.groundOn(dest);assert(final?.converted&&(!royal||final.countessHere),'wrong estate');assert(final.fedNights-beforeCount===(blood?cfg.bloodmoonWorth:1),'wrong dawn ledger '+beforeCount+' to '+final.fedNights);}
  if(dawn&&royal&&!remote)assert(w.actors.filter(a=>a.tag==='long_night_court'&&!a.dead).length===(before?0:1),'wrong coronation attendance');
  if(stage==='killCoach'){const burning=phase==='day'||phase==='dawn';assert(burning?!field.groundOn(zid)&&paid===1:field.groundOn(zid)?.coachLifeFrac===1&&!paid,'wrong coach outcome');}
  if(stage==='killCourt')assert(field.groundZoneIds().length===0&&field.cooldownRemaining()>0&&w.ledger.long_night_court_broken===1,'Court still stands');
  if(silent)assert(coach()&&!coach().dead&&w.time>(phase==='dawn'?216:96),'coach lost at light boundary');
  const originalDescription=silent?'The same coach at '+phase+', before the lamp-chain animation.':undefined;
  const motion=cam.pack(tiles,markers),pairing={zid,dest,stage,birth,phase,fed,bossOrigin:bossOrigin??null,paid};
  if(before)return {id,paired:true,pairing,motion,original};
  return {id,paired:true,pairing,motion,name:'Long Night · '+title,previousCaption:caption||undefined,originalDescription,note,archiveOwner:id,archiveSites:sites,recordedAt:sites,
    frames:[cam.still('Before','Before the encounter beat.',tiles[0].tile),poster,cam.still('Settled',note,tiles.at(-1).tile)],defaultFrame:1};
 }finally{ctx.fillText=fill;[settings.floatKinds,settings.noticeChannels]=prefs;undo();}
}
exports.inspectBatches=(win,base,refresh)=>{const filter=process.env.POPUP_REVIEW_CASE?.split(',');
 return batch.captureEncounters(win,base,refresh,process.argv.includes('--court-before'),cases.filter(c=>!filter||filter.includes(c.id)),encounter);};
