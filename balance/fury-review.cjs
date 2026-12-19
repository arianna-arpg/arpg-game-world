// Native threshold strikes, periodic orders and a six-site ground forecast.
// The before build swaps only the old presentation back in, on the same clock.
const batch=require('./combat-popup-batch.cjs');
const cases=[["tomb_regent","Tomb Regent · enrage","","fury",0.45,1716],
  ["conclave_eldritch_horror","Eldritch Horror · enrage","","fury",0.4,1716],
  ["amalgam_bonelord","Bonelord · enrage","","fury",0.4,1716],
  ["amalgam_horror","Amalgamation · enrage","","fury",0.35,1716],
  ["depthkin_brute","Depth Brute · enrage","","fury",0.4,1716],
  ["deep_leviathan","Drowned Leviathan · enrage","","fury",0.4,1716],
  ["bone_colossus","Bone Colossus · enrage","","fury",0.35,1716],
  ["tundra_behemoth","Tundra Behemoth · enrage","","fury",0.4,1716],
  ["warband_chieftain","Warband Chieftain · focus fire","the warband answers as one!","muster",0,1716],
  ["plague_bloat","Bloated Husk · enrage","","fury",0.4,1716],
  ["bandit_bruiser","Bandit Bruiser · enrage","","fury",0.4,1716],
  ["pit_champion","Pit Champion · enrage","","fury",0.5,1716],
  ["fungal_brute","Mycelial Brute · enrage","","fury",0.4,1716],
  ["troll_mauler","Troll Mauler · enrage","","fury",0.4,1716],
  ["siege_hulk","Siege Hulk · enrage","","fury",0.35,1716],
  ["pit_mauler","Pit Mauler · enrage","","fury",0.35,1716],
  ["briar_beast","Briar Beast · enrage","","fury",0.35,1716],
  ["wilds_behemoth","The Gorehorn Behemoth · enrage","","fury",0.15,1716],
  ["borough_warden","Borough Warden · enrage","","fury",0.5,1716],
  ["balor_warlord","Balor, the Rift-Tyrant · enrage","","fury",0.4,1716],
  ["bloodgorger","Bloodgorger · enrage","","fury",0.5,1716],
  ["pyre_titan","Pyre Titan · enrage","","fury",0.3,1716],
  ["breach_lord","Xal, the Riftmaw · enrage","","fury",0.4,1716],
  ["vessel_ashkarra","Vessel of Ashkarra · enrage","","fury",0.35,1716],
  ["vessel_thulvane","Vessel of Thulvane · enrage","","fury",0.3,1716],
  ["vessel_nulgrave","Vessel of Nulgrave · enrage","","fury",0.45,1716],
  ["crusade_marshal","The Crusade Marshal · enrage","","fury",0.4,1716],
  ["abyssal_horror","The Abyssal Horror · enrage","","fury",0.3,1716],
  ["abyssal_tyrant","The Abyssal Tyrant · enrage","","fury",0.22,1716],
  ["leyline_sovereign","The Leyline Sovereign · enrage","","fury",0.3,1716],
  ["hellion_tyrant","The Riftborn Hellion · enrage","","fury",0.35,1716],
  ["bolete_brute","Bolete Brute · enrage","","fury",0.4,1716],
  ["elder_treant","Elder Treant · enrage","","fury",0.35,1716],
  ["beastkin_gorer","Beastkin Gorer · enrage","","fury",0.5,1716],
  ["boulderback","Boulderback · enrage","","fury",0.45,1716],
  ["flesh_amalgam","Flesh Amalgam · enrage","","fury",0.4,1716],
  ["pyloric_warden","Pyloric Warden · enrage","","fury",0.5,1716],
  ["barrow_wight","Barrow Wight · enrage","","fury",0.4,1716],
  ["werewolf","Werewolf · enrage","","fury",0.6,1716],
  ["pallbearer","Pallbearer · enrage","","fury",0.5,1716],
  ["hollow_shepherd","Hollow Shepherd · enrage","","fury",0.4,1716],
  ["dusk_rider","Dusk Rider · enrage","","fury",0.5,1716],
  ["harvest_effigy","Harvest Effigy · enrage","","fury",0.5,1716],
  ["carven_king","The Carven King · orchard volley","The orchard answers him.","orchard",0,1716],
  ["village_warden","Village Warden · enrage","","fury",0.5,1716],
  ["the_ashmother","The Ashmother · enrage","","fury",0.5,1716],
  ["scaffold_colossus","Scaffold Colossus · enrage","","fury",0.35,1716],
  ["frost_giant","Frost Giant · enrage","","fury",0.4,1716],
  ["winter_king","The Winter King · enrage","","fury",0.35,1716],
  ["petrified_warden","Petrified Warden · enrage","","fury",0.4,1716],
  ["scree_shambler","Scree Shambler · enrage","","fury",0.35,1716],
  ["sarsen_ram","Sarsen Ram · enrage","","fury",0.4,1716],
  ["molting_behemoth","Molting Behemoth · enrage","","fury",0.35,1716],
  ["twinmaw_ettin","Twinmaw Ettin · enrage","","fury",0.4,1716],
  ["goblin_colossus","Ghorvane, the Hordefather · enrage","","fury",0.5,1716],
  ["primeval_wyrm_head","Vhorun, the Sunder-Wyrm · Broodcall","Broodcall","brood",0.28,1716],
  ["mirage_dancer","Mirage Dancer · shimmer","the dancer steps through the shimmer…","mirage",0.5,15360],
  ["sarcophagus_warden","Sarcophagus Warden · enrage","","fury",0.35,1716],
  ["canopic_ape","Hapura the Ape-Jarred · enrage","","fury",0.4,1716],
  ["sand_regent","Sand Regent · enrage","","fury",0.35,1716],
  ["constrictor_knight","Constrictor Knight · enrage","","fury",0.4,1716],
  ["marshal_vormaul","Warden-Marshal of Vormaul · enrage","","fury",0.35,1716],
  ["marshal_morgrath","Gorge-Marshal of Morgrath · enrage","","fury",0.5,1716],
  ["lord_surtash","Surtash, the Pyre Sovereign · enrage","","fury",0.45,1716],
  ["lord_vormaul","Vormaul, the Chainfather · enrage","","fury",0.3,1716],
  ["lord_morgrath","Morgrath, the Carrion Duke · enrage","","fury",0.55,1716],
  ["troll_bridgewarden","Troll Bridgewarden · enrage","","fury",0.45,1716],
  ["mireback_tusker","Mireback Tusker · enrage","","fury",0.45,1716],
  ["gnoll_ravener","Gnoll Ravener · enrage","","fury",0.5,1716],
  ["barrow_colossus","Barrow Colossus · enrage","","fury",0.4,1716],
  ["beastkin_warbringer","Beastkin Warbringer · enrage","","fury",0.45,1716],
  ["wolverine","Wolverine · enrage","","fury",0.5,1716],
  ["yeti","Yeti · enrage","","fury",0.35,1716],
  ["yeti_alpha","Rimefather · enrage","","fury",0.35,1716],
  ["hill_giant","Hill Giant · enrage","","fury",0.4,1716],
  ["vault_sphinx","Vault Sphinx · enrage","","fury",0.3,1716],
  ["maze_bull","Bull of the Maze · enrage","","fury",0.4,1716],
  ["emberwyrm","Emberwyrm · enrage","","fury",0.35,1716],
  ["roost_dragon","Old Scald · enrage","","fury",0.35,1716],
  ["trench_leviathan","Fathomking · enrage","","fury",0.35,1716],
  ["urnfather","The Urnfather · enrage","","fury",0.35,1716],
  ["great_aurochs","Great Aurochs · enrage","","fury",0.4,1716],
  ["rimeclad_elder","Rimeclad Elder · enrage","","fury",0.35,1716],
  ["hollow_huntsman","Hollow Huntsman · enrage","","fury",0.4,1716],
  ["drumclaw_patriarch","Drumclaw Patriarch · enrage","","fury",0.4,1716],
  ["chainwright","Chainwright · enrage","","fury",0.4,1716],
  ["prismbrock_matriarch","Prismbrock Matriarch · enrage","","fury",0.4,1716],
  ["replete_foldmother","Replete Foldmother · enrage","","fury",0.4,1716],
  ["vent_matron","Vent Matron · enrage","","fury",0.4,1716],
  ["hunt_chimera","The Chimera · enrage","","fury",0.2,1716],
  ["hunt_draugr","The Draugr Colossus · enrage","","fury",0.3,1716],
  ["ult_ossuary_leviathan","Ossuary Leviathan · enrage","","fury",0.35,1716],
  ["grave_colossus","Morvhaal, the Gravefather · enrage","","fury",0.5,1716],
  ["herd_colossus","Uzkharn, the Herdfather · enrage","","fury",0.5,1716],
  ["pyre_colossus","Mazghor, the Pyrefather · enrage","","fury",0.5,1716],
  ["carven_colossus","Wickerwane, the Harvestfather · enrage","","fury",0.5,1716],
  ["chitin_colossus","Szikkith, the Swarmfather · enrage","","fury",0.5,1716],
  ["gnoll_colossus","Rrakhan, the Packfather · enrage","","fury",0.5,1716],
  ["odyssey_demon","Azrath, the Furnace Regent · enrage","","fury",0.4,1716],
  ["odyssey_carven","The Root-Crowned Sovereign · root harvest","The orchard answers him.","roots",0,1716]].map(([monster,name,text,beat,threshold,line])=>({
  monster,name,beat,threshold,line,id:'surge-'+monster.replaceAll('_','-'),caption:text||'ENRAGED!'
}));
function prepare(row,api,check){
  const {monster,beat,caption,threshold,before}=row;
  const seed=30971,hit=beat==='brood'?36:12,w=api.makeSimWorld('warrior',seed),p=w.player;
  w.loadZone('crossroads');p.invulnerable=true;w.actors=[p];w.classClaimNextAt=w.omenNextAt=1e7;
  const a=w.createMonster(monster,14,'enemy');
  const field=beat==='orchard'||beat==='roots',brood=beat==='brood',kin=[];
  const span=brood?1240:field?838:beat==='muster'?448:Math.max(232,Math.min(442,9.6*a.radius));
  const center=api.clearing(w,p,brood?325:field?184:120,[],brood?500:280);
  check(center,'no stage');
  a.pos={...center};a.tier=p.tier;a.facing=Math.PI;
  const d=a.radius+p.radius+(field?53:brood?31:14);
  p.pos=w.findFreeSpot({x:a.pos.x-d,y:a.pos.y+5},p.radius,p.tier);
  a.aiTargetId=p.id;a.aggroed=true;w.actors.push(a);
  if(beat==='muster'){
    for(const s of [-1,1]){
      const k=w.createMonster('goblin_skirmisher',12,'enemy');
      k.faction=a.faction;k.pos=w.findFreeSpot({x:a.pos.x+68,y:a.pos.y+s*72},k.radius,p.tier);
      w.actors.push(k);kin.push(k);
    }
  }
  if(threshold){
    a.life=a.maxLife()*(threshold+.017);
    // Resume at the previous phase. Earlier forms shouldn't all enter on this hit.
    (a.brain.phases||[]).forEach((ph,i)=>{if(ph.atLifeFrac>threshold+.017)a.aiPhaseIdx=i;});
  }
  w.texts=[];w.notices=[];w.flashes=[];
  const issued=[];
  const tell=w.text.bind(w);
  w.text=(...args)=>{issued.push(args[1]);return tell(...args);};
  const fx='world:'+(beat==='fury'?'fury_'+monster:'call_'+beat);
  const focus=()=>field||brood?{...center}:{x:a.pos.x-(beat==='muster'?0:9),y:a.pos.y-4};
  const end=field?132:brood?153:117;
  function tick(i){
    if(i===hit&&threshold){
      const inst=api.makeSkillInstance(api.SKILLS.cleave,1);a.es=0;
      for(let n=0;n<20&&a.life>a.maxLife()*threshold;n++){
        w.resolveHit(p,inst,a,1,0,{physical:a.maxLife()*.038},true);
      }
      check(!a.dead&&a.life<=a.maxLife()*threshold,'strike did not cross threshold '+a.life/a.maxLife());
    }
    if(i>=hit)for(const b of [...w.actors])if(b!==p&&!b.dead)api.updateAI(b,w,1/60);
    w.update(1/60);
    return w.flashes.find(f=>f.fx===fx);
  }
  function verify(mark){
    check(issued.includes(caption)===before,'wrong original text '+issued.join('/'));
    check(!!mark!==before,'wrong visual '+fx+' '+w.flashes.map(f=>f.fx));
    if(!before)check(mark.arrivalActorId===a.id,'wrong owner');
    if(beat==='fury')check(a.buffs.has('enrage'),'no enrage buff');
    if(beat==='mirage'){
      check(a.aiPhaseIdx===0,'no phase');
      if(!before)check(Math.cos(mark.chartBearing-Math.atan2(p.pos.y-a.pos.y,p.pos.x-a.pos.x))>.95,'veil crossed the approach');
    }
    if(kin.length){
      check(kin.every(k=>k.aiTargetId===p.id&&k.aggroed),'order not accepted');
      if(!before)check(kin.every(k=>w.flashes.some(f=>f.fx==='world:call_answer'&&f.arrivalActorId===k.id&&f.bearingActorId===p.id)),'wrong recipient');
    }
    if(brood){
      const broodlings=w.actors.filter(b=>b.tag==='wyrm_brood');
      check(broodlings.length===5,'wrong brood count');
      if(!before)check(broodlings.every(b=>w.flashes.some(f=>f.fx==='world:call_hatch'&&f.arrivalActorId===b.id)),'missing hatch');
    }
    if(field){
      const zones=w.zones.filter(z=>z.caster===a&&z.inst.def.id==='gourd_toss');
      check(zones.length===6,'missing gourds');
      if(!before)check(zones.every(z=>z.forecastFx==='world:call_gourd'&&z.fx==='world:call_splat'&&z.delay0===.9),'missing forecast');
    }
  }
  return {w,a,p,hit,end,fx,seed,span,focus,tick,verify,issued,field,brood};
}

exports.entry=require('./ascent-review.cjs').entry+`
import { FURY_PROFILES } from './data/furyArt';
window.furyCourse={profiles:FURY_PROFILES,prepare:${prepare.toString()}};`;

const originals={
  "/src/engine/brain.ts": [
    [
      "      enemySignal: 'fury',",
      "      announce: 'ENRAGED!',"
    ]
  ],
  "/src/data/monsters.ts": [
    [
      "        actions: [{ do: 'x_rally_to_target', signal: true }],",
      "        actions: [{ do: 'x_rally_to_target' }],\n        announce: 'the warband answers as one!',"
    ],
    [
      "          enemySignal: 'orchard',\n          actions: [{ do: 'ring', skill: 'gourd_toss', radius: 170, count: 6, waves: 1, delay: 0.9, at: 'self',\n            cue: { warning:'call_gourd', impact:'call_splat', color:'#f59939' } }] },",
      "          announce: 'The orchard answers him.',\n          actions: [{ do: 'ring', skill: 'gourd_toss', radius: 170, count: 6, waves: 1, delay: 0.9, at: 'self' }] },"
    ],
    [
      "phases: [{ atLifeFrac: 0.5, enemySignal: 'mirage' }]",
      "phases: [{ atLifeFrac: 0.5, announce: 'the dancer steps through the shimmer…' }]"
    ]
  ],
  "/src/data/worldBossEncounters.ts": [
    [
      "    enemySignal: 'brood',\n    actions: [{ do: 'summon', monster: 'primeval_spawn', count: 5, ring: 320, tag: 'wyrm_brood',\n      fx:worldMoment('call_hatch'), fxAnchor:'summon', fxDuration:1.23 }] }],",
      "    announce: 'Broodcall',\n    actions: [{ do: 'summon', monster: 'primeval_spawn', count: 5, ring: 320, tag: 'wyrm_brood' }] }],"
    ]
  ]
};
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-fury',enforce:'pre',
  transform(src,id){
    const file=Object.keys(originals).find(f=>id.replaceAll('\\','/').endsWith(f));
    if(!file)return;
    src=src.replaceAll('\r\n','\n');
    for(const [current,prior] of originals[file]){
      if(src.split(current).length!==2)throw Error('Signal baseline drift in '+file);
      src=src.replace(current,()=>prior);
    }
    return src;
  }
}]:[];

function encounter(row){
  const {id,name,before,line,caption,beat}=row;
  const {camera,originalCaption}=window.pairedCombat;
  const {ground}=window.ascentCourse,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom,s.noticeChannels,s.floatKinds];
  const undo=window.familyReview.seedGlobalRandom(30971);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const f=window.furyCourse.prepare(row,{...window.familyReview,updateAI:window.popupBatch.updateAI,clearing:window.pairedCombat.clearing},check);
    const {w,a,p,hit,tick,end,verify,span,fx,focus,issued,field,brood}=f;
    const detail={
      roots:'Gilded roots fan out from the Sovereign. Watch the pulp reach the vine at each of six landing sites, then burst.',
      orchard:'One harvest crown rises. Six lantern gourds ripen around the King. Each amber pool reaches its vine at impact, 0.9 seconds after the cast.',
      brood:'At 28% life the Wyrm calls its brood. Five sets of green jaws open as five shells break around new hatchlings.',
      mirage:'At half life two heat echoes peel away from the dancer and fold back into the real body.',
      muster:'The chief bellows. Each fighter who takes the order flies matching red pennants toward the new target.',
    };
    const crests={
      crown:'jeweled crowns rise',tendril:'tendrils uncoil',bone:'long bones splay',sinew:'muscle knots swell',plate:'riveted plates spread',fin:'fins flare',rib:'ribs curl outward',shard:'ice crystals split apart',fist:'fists clench',blade:'blades fan out',cap:'mushroom caps sprout',tusk:'tusks thrust forward',briar:'briars unfurl',banner:'torn standards fly',wing:'wings flex',jaw:'serrated jaws snap',flame:'flames whip upward',bolt:'forks of lightning crackle',prism:'facets separate',branch:'antlers branch',stone:'stones heave',claw:'claws rake forward',chain:'chains lash out',crook:'crooks rise',hoof:'hoof irons flare',wicker:'wicker splits',horn:'ridged horns flare',shell:'chitin plates spread',linen:'wrappings unfurl',coil:'serpents coil',feather:'feathers fan out',kiln:'furnace vents open',pincer:'pincers flex',curl:'fleece curls'
    };
    const motes={
      sand:'sand',eyes:'blinking eyes',ghost:'wisps',foam:'sea spray',shale:'shale',snow:'snowflakes',spore:'spores',coin:'coins',cinder:'cinders',moss:'moss',leaf:'leaves',blood:'blood',rift:'rift sparks',rune:'runes',star:'starlight',lava:'molten rock',acid:'acid',moon:'crescents',seed:'seeds',ash:'ash',scale:'scales',bolt:'lightning',venom:'venom',flies:'flies',mud:'mud',steam:'steam'
    };
    const skin=window.furyCourse.profiles[row.monster];
    const note=beat==='fury'?('Below '+Math.round(row.threshold*100)+'% life, '+crests[skin.form]+' from red seams, shedding '+motes[skin.material]+'. Damage, attack speed and movement speed increase.'):detail[beat];
    const ink=new Set();
    ctx.fillText=function(txt,...a){ink.add(txt);return fill.call(this,txt,...a);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    // Both crops show the combat layer. A simultaneous Ultimate title pane
    // belongs to the full viewport and would clip across the threshold cue.
    r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(Math.min(2,1100/span));
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[];
    const draw=i=>{
      const restore=window.familyReview.seedGlobalRandom(9737+i);
      try{return cam.render(focus(),span);}finally{restore();}
    };
    let original,seen=0;
    const samples=[hit-6,hit+15,hit+33,field?hit+63:hit+54,end-3];
    const trajectory=[];
    let splat=false;
    for(let i=0;i<=end;i++){
      tick(i);
      if(!i)for(let j=0;j<7;j++)draw(-j);
      const sign=w.flashes.find(m=>m.fx===fx);
      if(i===hit){
        verify(sign);
        if(sign){
          const restore=window.familyReview.seedGlobalRandom(7153+i);
          let wire;
          try{wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(m=>m.fx===fx);}finally{restore();}
          check(wire&&wire.arrivalActorId===a.id,'signal missing from snapshot');
        }
      }
      if(field&&w.flashes.some(m=>m.fx==='world:call_splat'))splat=true;
      if(i%3)continue;
      trajectory.push([a.pos.x,a.pos.y,a.life,p.pos.x,p.pos.y]);
      ink.clear();const tile=draw(i);
      if(before&&i>=hit){
        const restore=window.familyReview.seedGlobalRandom(1311+i);
        try{originalCaption(r,s,w,tile,focus(),span,false,caption,ink);}finally{restore();}
        if(!original&&ink.has(caption))original=cam.still('Original popup',caption,tile);
      }
      if(!before&&i>=hit){
        check(!issued.includes(caption)&&!ink.has(caption),'old text survived');
        check(!w.eyecatch||!ink.has(w.eyecatch.title),'overlapping Ultimate title');
        if(sign&&i%6===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(m=>m!==sign);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);
          let pixels=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)pixels++;
          if(pixels>(field||brood?45:90))seen++;
        }
      }
      const k=samples.indexOf(i);
      if(k>=0)frames.push(cam.still(['Approach','Onset','Crest',field?'Impact':'Release','Aftermath'][k],note,tile));
      tiles.push({tile});
    }
    check(frames.length===5&&(before?original:seen>=5&&(!field||splat)&&!w.flashes.some(m=>m.fx===fx)),'visibility '+seen);
    const motion=cam.pack(tiles,[{label:name,seconds:hit/60}]);
    const pairing={seed:f.seed,zone:w.zone.id,trajectory,span,caption};
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:beat==='mirage'?'src/engine/world.ts':'src/engine/ai.ts',line}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,
      frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--fury-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

if(require.main===module){
  const assert=require('node:assert/strict');
  const {makeSimWorld,bootSimEngine}=require('../src/sim/arena');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const {MONSTERS}=require('../src/data/monsters');
  const {SKILLS}=require('../src/data/skills');
  const {makeSkillInstance}=require('../src/engine/skills');
  const {updateAI}=require('../src/engine/ai');
  bootSimEngine();
  const clearing=Function('window',require('./paired-combat-camera.cjs').entry+';return window.pairedCombat.clearing;')({});
  const api={makeSimWorld,SKILLS,makeSkillInstance,updateAI,clearing};
  const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  if(!filter){
    const {FURY_PROFILES,FURY_MOMENTS}=require('../src/data/furyArt');
    const {paintFury}=require('../src/render/vis/furyArt');
    const {paintWarCall}=require('../src/render/vis/warCalls');
    const roster=new Set(),fury=new Set();
    for(const m of Object.values(MONSTERS)){
      const b=m.brain;if(!b)continue;
      if(b.enrage!==undefined){
        fury.add(m.id);roster.add(m.id);
        assert.equal(cases.find(c=>c.monster===m.id)?.threshold,b.enrage,m.id);
      }
      for(const x of [...b.phases||[],...b.rules||[]]){
        assert.ok(!x.announce,'authored popup '+m.id);
        if(x.enemySignal||x.actions?.some(a=>a.do==='x_rally_to_target'&&a.signal))roster.add(m.id);
      }
    }
    assert.equal(roster.size,cases.length);
    assert.deepEqual(roster,new Set(cases.map(c=>c.monster)));
    assert.deepEqual(fury,new Set(Object.keys(FURY_PROFILES).filter(k=>k!=='fallback')));
    assert.equal(new Set([...fury].map(k=>FURY_PROFILES[k].form+'/'+FURY_PROFILES[k].material)).size,fury.size);
    let depth=0;
    const brush=new Proxy({
      save(){depth++},restore(){assert.ok(depth>0,'unmatched restore');depth--},
      createRadialGradient(){return {addColorStop(){}}},
      ellipse(x,y,rx,ry){assert.ok(rx>=0&&ry>=0);},
    },{get(o,k){return k in o?o[k]:(...v)=>{for(const n of v)if(typeof n==='number')assert.ok(Number.isFinite(n));}}});
    for(const [key,art] of Object.entries(FURY_MOMENTS)){
      for(const t of [0,.04,.18,.28,.43,.53,.72,.88,.99,1]){
        for(const radius of [10,72]){
          const f={pos:{x:25,y:55},radius,facing:.68,chartBearing:radius===10?undefined:-.75};
          if(art.kind==='fury')paintFury(brush,f,t,art.profile);
          else paintWarCall(brush,f,t,art.beat);
          assert.equal(depth,0,'canvas stack '+key);
        }
      }
    }
    console.log('PASS roster coverage, unique profiles and balanced canvas transforms');
  }
  let ok=0,failed=0;
  for(const row of cases){
    if(filter&&!filter.includes(row.id))continue;
    const undo=seedGlobalRandom(30971);
    try{
      const check=(cond,msg)=>assert.ok(cond,row.id+' '+msg);
      const f=prepare({...row,before:false},api,check);
      let seen=0,prev;
      for(let i=0;i<=f.end;i++){
        const m=f.tick(i);
        if(i===f.hit)f.verify(m);
        if(m&&!prev)seen++;
        prev=m;
      }
      check(seen===1&&!prev&&!f.issued.includes(row.caption),'repeat, duration or caption');
      ok++;
    }catch(e){console.error('FAIL',row.id,e.message);failed++;}
    finally{undo();}
  }
  console.log({ok,failed});assert.ok(ok&&!failed);
}
