// These staged encounters exercise the same delivery functions in the simulator and game.
function stage(w,at,key,kit){
  const {SKILLS,SUPPORTS,PROCS,makeSkillInstance,runAIActions}=kit;
  const p=w.player, special={thicket:'mend',briar:'mend',enemy:'mend',arrival:'summon_skeleton',
    departure:'summon_skeleton',bond:'guardian_bond',share:'seraph_lance',echo:'challenging_shout',reprisal:'sanctified_strike',
    cascade:'sanctified_strike',ash:'sanctified_strike',chain:'mend',returned:'greater_mending',crossover:'guardian_bond',hurt:'mend'};
  const source=special[key]??key;
  const make=(id,support)=>{
    if(!SKILLS[id])throw Error(id);
    const g=makeSkillInstance(SKILLS[id],1,5);
    if(support){
      if(!SUPPORTS[support])throw Error(support);
      g.sockets[0]={def:SUPPORTS[support],level:1};
    }
    return g;
  };
  const art=make(source,({departure:'last_rites',echo:'consecrated_echo'})[key]);
  // Relief Pulse is a zero-amount template. Supply the funded cohort cast's payload.
  if(key==='court_relief_pulse'){
    art.def={...art.def,effects:[{type:'heal',amount:72}]};
    art.cohortHeal={remaining:72,base:72,cap:.06};
  }
  const def=art.def,d=def.delivery;
  const pos=(x,y)=>({x:at.x+x,y:at.y+y});
  const framePulse=key==='frame_repair'||key==='frame_mending';
  const self=(d.type==='self'&&!framePulse)||key==='sanctus_sentinel_host';
  const hostile=['enemy','thicket','briar'].includes(key);
  w.actors=[p];w.orbs=[];w.zones=[];w.drops=[];w.flashes=[];w.texts=[];w.encounters=[];w.notices=[];
  w.shrines=[];w.altars=[];w.exits=[];w.zone.objective={kind:'none'};
  w.nextBearingAt=w.classClaimNextAt=Infinity;w.meta.xpNeeded=1e7;
  p.level=24;p.pos=pos(-40,4);p.facing=0;p.skills.fill(null);p.skills[0]=art;
  const mod=(stat,value,kind='override')=>({stat,kind,value});
  const setup=(a,life,max=450)=>{
    a.sheet.setSource('mend-stage',[mod('life',max),mod('mana',520),mod('lifeRegen',0),mod('manaRegen',0),mod('healTaken',1),
      mod('healPower',1.5),mod('critChance',0),mod('energyShield',0),mod('blockChance',0),mod('evasion',0)]);
    a.fillResources();a.life=a.maxLife()*life;
  };
  setup(p,self ? .39 : 1);p.invulnerable=true;
  const add=(type,x,y,life,hostile=false,owned=false)=>{
    const a=w.createMonster(type,12,hostile?'enemy':'player',owned?p:undefined);
    a.pos=pos(x,y);a.stationary=true;a.brain=undefined;a.tier=p.tier;a.facing=hostile?Math.PI:0;
    w.actors.push(a);setup(a,life,hostile?1200:450);
    return a;
  };
  const isStrike=key==='sanctified_strike'||key==='share'||key==='bond'||key==='crossover';
  const a=add(framePulse?'bone_golem':hostile?'sylvan_warden':'skeleton_warrior',12,-17,key==='returned'? .995:.39,hostile,framePulse||key==='departure');
  const b=add('skeleton_archer',-19,55,key==='frame_mending' ? .955 : .61,false,key==='departure');
  const c=add('skeleton_warrior',73,28,.72);
  const foe=add('skeleton_warrior',isStrike?0:105,isStrike?9:-40,1,true);
  if(key==='cleansing_light')a.applyStatus('chill',1,4,'Venom');
  if(key==='arrival')p.sheet.setSource('gift',[mod('summonMend',42)]);
  if(key==='bond'||key==='crossover')p.sheet.setSource('gift',def.equipMods);
  if(key==='court_relief_pulse')a.owner=p;
  if(key==='chain')p.sheet.setSource('chain',[mod('chainCount',2,'flat')]);
  const use=(inst,where=a.pos)=>{
    const aim={...where};
    const targetInfo=inst.def.targeting?w.resolveTargeting(p,inst,aim):undefined;
    w.executeSkill(p,inst,aim,{targetInfo,noCooldown:true,noRepeat:true});
  };
  let tree,victim;
  if(key==='departure'){
    use(art);
    victim=w.actors.find(x=>x.owner===p&&x!==a&&x!==b);
    if(!victim)throw Error('no summoned minion');
    victim.pos=pos(-68,-44);victim.brain=undefined;
  }else if(key==='tree_of_life'){
    use(art,pos(-20,10));tree=w.actors.find(x=>x.construct?.healBurst);
    if(!tree)throw Error('missing tree');
    tree.construct.stored=132;
  }else if(key==='bond'||key==='crossover'){
    use(art);
    p.skills[1]=make(key==='bond'?'cleave':'seraph_lance');
  }else if(key==='briar'||key==='thicket'){
    w.doodads.push({kind:'bramble',radius:20,pos:key==='briar'?{...a.pos}:pos(76,-23),tier:p.tier});
  }
  const receipt=[],fallen=[],cast=()=>{
    if(framePulse){
      const share=key==='frame_mending';
      const budget=a.maxLife()*(share ? .06*1.5 : .08);
      w.frameArts.healingPulse(a,art,budget,budget,share);
    }else if(key==='court_relief_pulse')w.executeSkill(a,art,a.pos,{noCooldown:true,noRepeat:true});
    else if(key==='enemy')runAIActions(w,a,[{do:'heal',frac:.32}]);
    else if(key==='thicket'||key==='briar')w.effectThicketHeal(w.doodads.at(-1),{
      id:'thicket_heal',target:'ally',faction:'sylvan',interval:2.6,radius:130,chance:1,power:18});
    else if(key==='arrival')w.spawnMinion(p,art,{pos:pos(-10,0),tier:p.tier});
    else if(tree||victim)w.kill(tree??victim,false,foe);
    else if(['reprisal','cascade','ash'].includes(key))w.executeProc(PROCS[({reprisal:'radiant_reprisal',cascade:'radiant_cascade',ash:'sainted_ash'})[key]],p,art,a);
    else if(key==='bond'||key==='crossover')use(p.skills[1],foe.pos);
    else use(art,isStrike?foe.pos:a.pos);
    if(d.type==='aura')for(const aura of p.activeAuras.values())aura.pulseTimer=.18;
  };
  const tracked=[p,a,b,c,foe];
  const text=w.text.bind(w);
  w.text=(...args)=>{
    if(/^\+\d+$/.test(args[1]))receipt.push([args[1],args[4]??'',w.time]);
    return text(...args);
  };
  const trace=[];
  function frame(i){
    if(i===6)cast();
    if(i===14&&key==='hurt')a.life-=95;
    for(let j=0;j<2;j++)w.update(1/48);
    trace.push(tracked.map(t=>[t.life,t.pos.x,t.pos.y,t.dead]));
    if(i===7)for(const u of [tree,victim])if(u)fallen.push(u.dead);
  }
  return {p,a,b,c,foe,tracked,frame,trace,receipt,fallen,self,hostile,art};
}
exports.stage=stage;
exports.arts=["frame_repair","frame_mending","court_relief_pulse","court_relief_aura","sentinel_relief","ossuary_mending","pact_mend","nectar_mend","halo_of_light","lay_on_hands","choir_of_light","preservation","mend","greater_mending","benediction","communion","healing_rain","consecration","healing_stream","cleansing_light","sanctified_strike","tree_of_life","mending_pulse","soothing_touch","relic_mend","marrow_communion","relic_pulse","votive_ward","last_rites","hush_of_the_wake","litany_of_dawn_mend","doom_bell_sanctuary","last_rites_sanctuary","martyrs_ledger","last_bastion_sanctuary","sanguine_covenant_jubilee","sky_sovereign_mend","imperial_rally_mend","ragnarok_valkyrie_mend","apotheosis_dawn_benediction","panacea_elixir_wave","dying_choir_undying_benediction","great_hunt_pack_mend","broodmother_royal_nursery","living_sky_silver_rain","sanctus_sentinel_host"];
exports.extras={"thicket":"Briar thicket","briar":"Briar thicket · Underfoot","enemy":"Enemy self-heal · Scripted action","arrival":"Summoning Mend · Reinforcement","departure":"Parting Solace · Death rites","bond":"Guardian Bond · Shared life","share":"Seraph Lance · Vampiric share","echo":"Consecrated Echo · Challenging Shout","reprisal":"Radiant Reprisal","cascade":"Radiant Cascade","ash":"Sainted Ash","chain":"Mend · Two additional bounces","returned":"Greater Mending · Back to full","crossover":"Life Bond and Vampiric Share","hurt":"Mend · Taking another hit"};
