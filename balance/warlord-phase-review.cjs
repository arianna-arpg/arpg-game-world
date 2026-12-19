// Staged native combat. The original and revised clips share a hit tick and a camera path.
const batch=require('./combat-popup-batch.cjs'), family=require('./family-art-review.cjs');
exports.entry=batch.entry+require('./paired-combat-camera.cjs').entry;
exports.buildPlugins=mode=>mode.endsWith('-before')?family.buildPlugins('--family-arts-before','9cb3544183ddc0dfb97fc888fc02eccc41faa19f'):[];
const cases=[
  {
    "id": "marshal-cold-seat",
    "monster": "lich_marshal",
    "phase": 0,
    "caption": "the Marshal ascends his cold seat, and the Host closes ranks!",
    "part": "marshalColdSeat",
    "child": "skeleton_warrior",
    "fx": "graveFingers",
    "name": "Lich Marshal · the cold seat",
    "cue": "Bone uprights unfold behind the Marshal’s shoulders. Three skeletal guards claw out of the ground.",
    "note": "At 60% life the Marshal takes an artillery stance and summons three skeleton warriors."
  },
  {
    "id": "marshal-grave-wind",
    "monster": "lich_marshal",
    "phase": 1,
    "caption": "the grave-wind RISES!",
    "part": "marshalGraveWind",
    "child": null,
    "fx": null,
    "name": "Lich Marshal · grave-wind",
    "cue": "The bone seat folds away. Pale, torn streamers twist back from a turquoise clasp.",
    "note": "At 25% life the Marshal gains 35% more damage and 20% increased cast speed."
  },
  {
    "id": "amalgam-shedding",
    "monster": "flesh_amalgam",
    "phase": 0,
    "caption": "the Amalgam SHEDS its excess!",
    "part": null,
    "child": "lesser_ooze",
    "fx": "oozeShedding",
    "name": "Flesh Amalgam · shedding",
    "cue": "Soft red lobes stretch apart at each of the three ooze births. The strands thin and part.",
    "note": "At 55% life the Amalgam sheds three lesser oozes. The shedding ends once the oozes are free."
  },
  {
    "id": "amalgam-clot",
    "monster": "flesh_amalgam",
    "phase": 1,
    "caption": "what remains packs DENSER: the clot hardens!",
    "part": "amalgamClot",
    "child": null,
    "fx": null,
    "name": "Flesh Amalgam · hardened clot",
    "cue": "Three dark scutes draw inward and lock together along the Amalgam’s back. Pale seams outline the plates.",
    "note": "At 25% life the Amalgam gains 30% more damage and takes 15% less damage."
  },
  {
    "id": "countess-hunt",
    "monster": "vampire_countess",
    "phase": 0,
    "caption": "the Countess tires of court manners: she HUNTS!",
    "part": "countessHuntTrain",
    "child": null,
    "fx": null,
    "name": "Vampire Countess · the hunt",
    "cue": "The Countess’s red-lined mantle sweeps back into two long, pointed tails.",
    "note": "At 55% life the Countess takes an assassin stance and gains 25% more movement speed."
  },
  {
    "id": "countess-belfry",
    "monster": "vampire_countess",
    "phase": 1,
    "caption": "the belfry EMPTIES for her!",
    "part": "countessBloodGorget",
    "child": "crimson_bat",
    "fx": "batWingbeats",
    "name": "Vampire Countess · the belfry",
    "cue": "Paired ivory fangs close about a garnet at the Countess’s throat. Three crimson bats beat their wings into the fight.",
    "note": "At 25% life the Countess gains 8% life leech and summons three crimson bats."
  }
];

const warhosts=[
  {
    "id": "balor-imp-court",
    "monster": "balor_warlord",
    "phase": 0,
    "caption": "Balor spends his court like coin. RISE, whelps!",
    "part": null,
    "arrivals": [
      {
        "child": "imp",
        "count": 4,
        "fx": "slagFissure",
        "label": "Imp fissure"
      }
    ],
    "name": "Balor · the imp court",
    "cue": "Black slag lips part around a white-hot seam at each imp’s feet, then cool and close.",
    "note": "At 55% life Balor calls four imps."
  },
  {
    "id": "balor-bloodfire",
    "monster": "balor_warlord",
    "phase": 1,
    "caption": "the Rift-Tyrant burns his own blood for fury!",
    "part": "balorBloodfire",
    "arrivals": [],
    "name": "Balor · bloodfire",
    "cue": "A bright furnace seam opens down the chest. Paired red-hot channels branch into the wing roots.",
    "note": "At 22% life Balor gains 30% more damage and 20% more movement speed."
  },
  {
    "id": "amanita-bloom",
    "monster": "amanita_sovereign",
    "phase": 0,
    "caption": "the Bloom RISES for its sovereign!",
    "part": null,
    "arrivals": [
      {
        "child": "mushroomling",
        "count": 3,
        "fx": "myceliumBud",
        "label": "Mushroomling emergence"
      }
    ],
    "name": "Amanita Sovereign · the Bloom rises",
    "cue": "Forked ivory threads unfurl from a torn husk beneath each mushroomling.",
    "note": "At 50% life the Sovereign summons three mushroomlings."
  },
  {
    "id": "amanita-open-gills",
    "monster": "amanita_sovereign",
    "phase": 1,
    "caption": "the crown SHEDS: spores on every wind!",
    "part": "amanitaOpenGills",
    "arrivals": [],
    "name": "Amanita Sovereign · open gills",
    "cue": "Red cap edges peel back to expose two fans of pale gills. A few golden spores hover close to the cap.",
    "note": "At 20% life the Sovereign gains 30% more damage and 20% increased cast speed."
  },
  {
    "id": "khan-muster",
    "monster": "beastlord_khan",
    "phase": 0,
    "caption": "the Khan sounds the muster, and the tribes ANSWER!",
    "part": null,
    "arrivals": [
      {
        "child": "beastkin_gorer",
        "count": 2,
        "fx": "gorerHoof",
        "label": "Gorer hoofprint"
      }
    ],
    "name": "Beastlord Khan · the muster",
    "cue": "A broad, split hoofprint presses into the dirt at each gorer’s arrival and throws two clods outward.",
    "note": "At 50% life the Khan calls two beastkin gorers."
  },
  {
    "id": "khan-red-horn",
    "monster": "beastlord_khan",
    "phase": 1,
    "caption": "the Khan reddens: the horn drinks first!",
    "part": "khanRedHorn",
    "arrivals": [],
    "name": "Beastlord Khan · red horn",
    "cue": "Copper-bound horns extend forward, revealing an oxblood ridge beneath their ivory tips.",
    "note": "At 22% life the Khan gains 30% more damage and 20% more movement speed."
  },
  {
    "id": "unworn-armory",
    "monster": "the_unworn",
    "phase": 0,
    "caption": "the armory EMPTIES for the Unworn!",
    "part": null,
    "arrivals": [
      {
        "child": "blade_swarm",
        "count": 2,
        "fx": "scabbardDraw",
        "label": "Blade swarm"
      },
      {
        "child": "gauntlet_swarm",
        "count": 1,
        "fx": "gauntletClasp",
        "label": "Gauntlet swarm"
      }
    ],
    "name": "The Unworn · the empty armory",
    "cue": "Crossed silver draw marks accompany the blades. Four brass knuckle plates unfold across the gauntlets’ landing.",
    "note": "At 50% life the Unworn deploys two blade swarms and one gauntlet swarm."
  },
  {
    "id": "unworn-drill",
    "monster": "the_unworn",
    "phase": 1,
    "caption": "every empty suit remembers its drill!",
    "part": "unwornDrillBraces",
    "arrivals": [],
    "name": "The Unworn · remembered drill",
    "cue": "Two steel forearm braces slide forward and brass ratchets seat behind the fists.",
    "note": "At 20% life the Unworn gains 30% increased attack speed."
  }
];

const colonyPhases=[
  {
    id:'chief-brute-muster', monster:'goblin_chief', phase:0, caption:"the Chief calls in every debt, and the warband ANSWERS!",
    part:null, arrivals:[{child:'goblin_brute',count:2,fx:'hobnailMuster',label:'Hobnailed boots'}],
    name:'Goblin Chief · the debt comes due',
    cue:"Two heavy hobnailed boot impressions settle at each brute’s arrival.",
    note:"At 50% life the Chief calls two goblin brutes.",
  },
  {
    id:'chief-cornered', monster:'goblin_chief', phase:1, caption:"the Chief fights like a cornered king!",
    part:'chiefRivetSpurs', arrivals:[],
    name:'Goblin Chief · cornered king',
    cue:"Riveted red striking plates roll out over the Chief’s wooden shoulders, their hooked studs facing forward.",
    note:"At 20% life the Chief gains 30% more damage and 20% increased attack speed.",
  },
  {
    id:'howler-pack', monster:'gnoll_howler', phase:0, caption:"the howl breaks, and the PACK answers it!",
    part:null, arrivals:[{child:'gnoll_prowler',count:3,fx:'prowlerScrapes',label:'Prowler claw scrapes'}],
    name:'Gnoll Howler · the pack answers',
    cue:"Three hooked furrows rake through the ochre dirt at each prowler’s landing.",
    note:"At 50% life three prowlers join the pack.",
  },
  {
    id:'howler-bared-fangs', monster:'gnoll_howler', phase:1, caption:"the Howler stops commanding and starts BITING!",
    part:'howlerHackles', arrivals:[],
    name:'Gnoll Howler · bared fangs',
    cue:"The dark-tipped mane bristles back from the neck as paired teeth emerge from the muzzle.",
    note:"At 20% life the Howler gains 25% increased attack speed and 20% more movement speed.",
  },
  {
    id:'formic-work-galleries', monster:'formic_matriarch', phase:0, caption:"The Matriarch drums the gallery walls!",
    part:null, arrivals:[{child:'formic_worker',count:3,fx:'workerGallery',label:'Worker tunnel'}],
    name:'Formic Matriarch · work galleries',
    cue:"A terraced mouth opens in packed soil at each worker’s feet. Little pellets of spoil roll to the sides.",
    note:"At 66% life three workers emerge.",
  },
  {
    id:'formic-soldier-brood', monster:'formic_matriarch', phase:1, caption:"The brood answers her!",
    part:'formicWarJaws', arrivals:[{child:'formic_soldier',count:2,fx:'soldierSuture',label:'Soldier emergence'}],
    name:'Formic Matriarch · soldier brood',
    cue:"Armored seams part over the soldiers’ exits. Amber cutting jaws unfold from the Matriarch’s head and stay spread.",
    note:"At 33% life two soldiers emerge and the Matriarch gains 20% increased attack speed. Nearby workers can now reinforce the soldiers.",
  },
  {
    id:'sovereign-gathering', monster:'false_sovereign', phase:0, caption:"She flashes the gathering-sign, and they come.",
    part:null, arrivals:[{child:'glimmerling',count:8,fx:'lanternWings',label:'Firefly wings'}],
    name:'False Sovereign · gathering sign',
    cue:"Paired translucent wing glints open beside small lemon-colored lights at the eight arrivals.",
    note:"At 66% life eight harmless glimmerlings appear.",
  },
  {
    id:'sovereign-stolen-lamp', monster:'false_sovereign', phase:1, caption:"The stolen light burns desperate-bright!",
    part:'sovereignSplitLamp', arrivals:[{child:'glimmerling',count:10,fx:'lanternWings',label:'Firefly wings'}],
    name:'False Sovereign · stolen lamp',
    cue:"The same fireflies answer in greater numbers. Dark shutters peel back around a pale, striped lamp on the predator herself.",
    note:"At 33% life ten harmless glimmerlings appear. The Sovereign gains 25% increased cast speed and 15% increased movement speed.",
  },
];

function encounter({id,monster,phase,caption,part,child,fx,arrivals,name,cue,note,archiveOwner,settleTicks=63,rewardLabelAvoidance=false,before}){
  const waves=arrivals??(child?[{child,count:3,fx,label:'At the arrival'}]:[]);
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {updateAI,floatKinds}=window.popupBatch, {camera,clearing}=window.pairedCombat;
  const restore=seedGlobalRandom(1907);
  const check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  try{
    const w=makeSimWorld('warrior',1907),p=w.player,r=__game.renderer;
    w.loadZone('crossroads');p.invulnerable=true;
    const landmarks=[...w.shrines,...w.altars].map(s=>s.pos);
    if(w.waypointPos)landmarks.push(w.waypointPos);
    const a=w.createMonster(monster,14,'enemy'),at=clearing(w,p,80,landmarks);
    check(at,'no walkable clearing');a.tier=p.tier;w.actors.push(a);
    const resetLane=()=>{a.pos={...at};p.pos={x:at.x-74,y:at.y+14};a.aiTargetId=p.id;};
    resetLane();
    const settings=__game.settings();settings.rewardLabelAvoidance=rewardLabelAvoidance;settings.floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    r.worldOnly=false;r.directorCinematic=false;r.setBaseZoom(1.9);
    const {render,still,pack}=camera(w,r,before);
    const messages=new Set(),write=w.text.bind(w);
    w.text=(...args)=>{messages.add(args[1]);return write(...args);};
    const tick=()=>{for(const body of [...w.actors])if(body!==p&&!body.dead)updateAI(body,w,1/60);w.update(1/60);};
    const run=n=>{for(let i=0;i<n;i++)tick();};
    const phases=a.brain.phases,threshold=i=>a.maxLife()*phases[i].atLifeFrac;
    const prepare=i=>{a.life=threshold(i)+a.maxLife()*.012;};
    const hit=i=>{
      const limit=threshold(i),swing=makeSkillInstance(SKILLS.cleave,1);
      p.pos=w.findFreeSpot({x:a.pos.x-a.radius-p.radius-2,y:a.pos.y},p.radius,p.tier);
      a.es=0;
      for(let n=0;n<8 && a.life>limit;n++)w.resolveHit(p,swing,a,1,0,{physical:a.maxLife()*.044},true);
      check(a.life<=limit&&!a.dead,'Cleave did not cross the intended threshold');
    };
    // Some bosses begin disguised. Let proximity reveal them and the actual emergence hold finish.
    const finishEmergence=body=>{
      const waiting=()=>body.ambushArmed || (body.emergeUntil??0)>w.time;
      if(!waiting())return;
      p.pos=w.findFreeSpot({x:body.pos.x-body.radius-p.radius-5,y:body.pos.y},p.radius,p.tier);
      for(let i=0;i<180&&waiting();i++)tick();
      check(!waiting(),'ambush did not finish emerging');
    };
    run(6);finishEmergence(a);
    if(phase){prepare(0);hit(0);run(65);check(a.aiPhaseIdx===0,'prior form missing');resetLane();}
    prepare(phase);
    const index=kind=>a.tellSpecs?.findIndex(s=>s.channel.part?.kind===kind)??-1;
    // Fit the full call vertically even when the original caption is a short phrase.
    const ring=arrivals?.length?Math.max(0,...phases[phase].onEnter.filter(act=>act.do==='summon').map(act=>act.ring??140)):0;
    const tiles=[],frames=[],markers=[],birthTick=18,wide=Math.max(260,caption.length*10.3,(ring*2+76)*480/300);
    const birthSites=[];
    let marks=[],original,phaseEdge,arrivalView,formDetail;
    let detailClearance=-Infinity;
    let previous,enteredAt,entryPos;
    // Keep the actual delay when a hit catches a boss mid-leap or mid-emergence.
    for(let i=0;i<=(enteredAt??birthTick+180)+settleTicks+12;i++){
      if(i===birthTick){
        check(a.aiPhaseIdx===phase-1,'early phase');
        if(!before&&part)check(index(part)>=0&&!a.tells?.[index(part)],'phase art was visible early');
        previous=new Set(w.actors);hit(phase);
        markers.push({label:Math.round(phases[phase].atLifeFrac*100)+'% life crossed',seconds:i/60});
      }
      // The phase writes its original caption at the AI position before movement integration.
      if(previous && enteredAt===undefined)entryPos={...a.pos};
      tick();
      if(previous && enteredAt===undefined && a.aiPhaseIdx===phase){
        enteredAt=i;
        if(i>birthTick)markers.push({label:'Phase begins',seconds:i/60});
        for(const wave of waves){
          const adds=w.actors.filter(m=>!previous.has(m)&&m.defId===wave.child&&m.noBounty);
          check(adds.length===wave.count,'wrong native count for '+wave.child);
          if(arrivals)birthSites.push(...adds.map(add=>({...add.pos})));
          if(!before){
            const flashes=w.flashes.filter(f=>f.fx==='world:'+wave.fx);
            check(flashes.length===wave.count,'wrong cue count for '+wave.child);
            const remaining=new Set(flashes);
            for(const add of adds){
              const match=[...remaining].find(f=>f.recoveryCueTier===add.tier && Math.hypot(f.pos.x-add.pos.x,f.pos.y-add.pos.y)<8);
              check(match,'missing individual arrival for '+wave.child);remaining.delete(match);
              const action=phases[phase].onEnter.find(act=>act.do==='summon' && act.monster===wave.child);
              check(match.arrivalActorId===(action.fxAnchor==='summon'?add.id:undefined),'incorrect arrival attachment');
            }
            marks.push(...flashes);
          }
        }
        if(birthSites.length){
          // Keep the full wave in view as the opening fades and its creatures move into the fight.
          const x=[a.pos.x,...birthSites.map(pos=>pos.x)],y=[a.pos.y,...birthSites.map(pos=>pos.y)];
          const left=Math.min(...x),right=Math.max(...x),top=Math.min(...y),bottom=Math.max(...y);
          arrivalView={x:(left+right)/2,y:(top+bottom)/2-5,
            span:Math.max(170,right-left+68,(bottom-top+54)*480/300)};
        }
        if(!before&&part){
          phaseEdge=a.tellMotion?.find(e=>e.row===index(part));
          check(phaseEdge?.from===0 && phaseEdge.to===1 && a.tells[index(part)]===1,'no opening transition');
          const old=phases[phase-1]?.wornPart;
          if(old)check(a.tellMotion.some(e=>e.row===index(old.kind)&&e.to===0&&e.from===1),'previous form snapped away');
        }
        p.pos=w.findFreeSpot({x:a.pos.x-80,y:a.pos.y+14},p.radius,p.tier);
      }
      check(enteredAt!==undefined || i<birthTick+180,'phase never followed the hit');
      if(i%3===0){
        const since=enteredAt===undefined?-Infinity:i-enteredAt;
        const u=Math.min(1,Math.max(0,(since-18)/39)),mix=u*u*(3-2*u);
        const bodySpan=Math.max(a.radius*7.8,152);
        const waveSpan=wide+((arrivalView?.span??bodySpan)-wide)*mix;
        const towardBody=arrivalView&&part?Math.min(1,Math.max(0,(since-34)/35)):0;
        const turn=towardBody*towardBody*(3-2*towardBody);
        const span=waveSpan+(bodySpan-waveSpan)*turn;
        r.setBaseZoom(Math.min(3,620/span));
        const focus={x:a.pos.x+((arrivalView?.x??a.pos.x)-a.pos.x)*mix*(1-turn),
          y:a.pos.y+(-9+((arrivalView?.y??a.pos.y)-a.pos.y+9)*mix)*(1-turn)};
        if(enteredAt!==undefined && entryPos){
          focus.x+=(entryPos.x-a.pos.x)*(1-mix);
          focus.y+=(entryPos.y-a.pos.y)*(1-mix);
        }
        const tile=render(focus,span);
        tiles.push({tick:i,tile});
        if(i===12&&!before)frames.push(still('Before the hit','The enemy just before the threshold is crossed.',tile));
        if(since>=12 && since<15 && before){
          const line=w.texts.find(t=>t.text===caption);
          check(line && Math.abs(line.pos.x-focus.x)<span*.46 && Math.abs(line.pos.y-focus.y)<span*.29,
            'caption outside original frame: '+JSON.stringify({text:line?.text,pos:line?.pos,focus,span,enteredAt,i,emitted:messages.has(caption)}));
          original=still('Original caption',caption,tile);
        }
        if(since>=12 && since<15 && !before){
          frames.push(still('In combat',cue,tile));
          for(const wave of waves){
            // Choose the actual birth least obscured by the summoner and the player at this frame.
            const center=f=>f.arrivalActorId===undefined?f.pos:w.actorById(f.arrivalActorId)?.pos;
            const clearance=f=>{
              const pos=center(f);
              return Math.min(Math.hypot(pos.x-a.pos.x,pos.y-a.pos.y)-a.radius,Math.hypot(pos.x-p.pos.x,pos.y-p.pos.y)-p.radius);
            };
            const visible=marks.filter(f=>f.fx==='world:'+wave.fx && center(f) && !w.actorById(f.arrivalActorId)?.dead);
            check(visible.length,'no surviving arrival to inspect');
            const mark=visible.reduce((best,f)=>clearance(f)>clearance(best)?f:best);
            r.setBaseZoom(3);
            frames.push(still(wave.label,cue,render(center(mark),Math.max(112,mark.radius*5))));
          }
        }
        if(!before&&arrivalView&&phaseEdge&&w.time>=phaseEdge.at+phaseEdge.seconds){
          const head={x:a.pos.x+Math.cos(a.facing)*a.radius*.7,y:a.pos.y+Math.sin(a.facing)*a.radius*.7};
          const clearance=Math.min(...w.actors.filter(body=>body!==a&&!body.dead).map(body=>
            Math.hypot(body.pos.x-head.x,body.pos.y-head.y)-body.radius));
          if(clearance>detailClearance){
            detailClearance=clearance;r.setBaseZoom(3);
            formDetail=render(a.pos,Math.max(128,a.radius*6.3));
          }
        }
        if(since>=settleTicks && since<settleTicks+3 && !before)frames.push(still('Settled',note,tile));
      }
    }
    check(messages.has(caption)===before,'incorrect caption emission');
    if(!before){
      check(marks.every(f=>!w.flashes.includes(f)),'arrival failed to retire');
      if(part)check(w.time>=phaseEdge.at+phaseEdge.seconds && a.tells[index(part)]===1,'form failed to settle');
      if(part==='calderaMantle'){
        const facing=a.facing;
        try{
          for(const [angle,title] of [[-.63,'Quarter turn'],[1.84,'Reverse quarter turn']]){
            a.facing=angle;r.setBaseZoom(3);
            frames.push(still(title,'Facing inspection of the earned caldera at the same combat instant. Follow the shoulder seams from the crater into the robe.',render(a.pos,Math.max(116,a.radius*5.6))));
          }
        }finally{a.facing=facing;}
      }
      a.life=a.maxLife();run(6);check(a.aiPhaseIdx===phase,'phase reversed on healing');
      if(phase===1){
        // Burst past both thresholds in a fresh fight. Only the deepest mechanic should execute.
        const fresh=w.createMonster(monster,14,'enemy');fresh.pos={...a.pos};fresh.tier=p.tier;
        w.actors.push(fresh);finishEmergence(fresh);
        fresh.life=fresh.maxLife()*(phases[1].atLifeFrac-.02);
        const prior=w.actors.length;updateAI(fresh,w,1/60);w.update(1/60);
        const finalRow=fresh.tellSpecs.findIndex(s=>s.channel.part?.kind===part);
        check(fresh.aiPhaseIdx===1 && fresh.tells[finalRow]===1,'skipped threshold has the wrong final form');
        const summons=w.actors.slice(prior).filter(m=>m.noBounty);
        check(summons.length===waves.reduce((n,v)=>n+v.count,0) && waves.every(v=>summons.filter(m=>m.defId===v.child).length===v.count),'intermediate summons replayed');
      }
    }
    if(formDetail)frames.push(still('Settled form',note,formDetail));
    const motion=pack(tiles,markers);
    return before?{id,original,motion,paired:true}:{id,name,previousCaption:caption,archiveOwner,frames,defaultFrame:part==='calderaMantle'?frames.findIndex(f=>f.title==='Settled'):1,note,motion,paired:true};
  }finally{restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const batches={empowerment:require('./empowerment-cases.cjs').phases,warlord:cases,warhost:warhosts,colony:colonyPhases,regional:require('./regional-phase-cases.cjs')};
  const [,group,version]=process.argv.map(arg=>/^--(warlord|warhost|colony|regional|empowerment)-phases-(before|after)$/.exec(arg)).find(Boolean);
  const id=process.env.POPUP_REVIEW_CASE;
  const selected=id?batches[group].filter(row=>row.id===id):batches[group];
  if(!selected.length)throw Error('Unknown '+group+' comparison '+id);
  return batch.captureEncounters(win,base,refresh,version==='before',selected,encounter);
};
