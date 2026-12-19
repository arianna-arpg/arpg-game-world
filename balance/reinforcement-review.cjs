// Capture paired clips from real AI summons. Both reels use the same seed and simulation tick.
const batch=require('./combat-popup-batch.cjs'), family=require('./family-art-review.cjs');
exports.entry=batch.entry+require('./paired-combat-camera.cjs').entry;
exports.buildPlugins=mode=>mode.endsWith('-before')?family.buildPlugins('--family-arts-before','9cb3544183ddc0dfb97fc888fc02eccc41faa19f'):[];
const cases=[
  {
    "id": "warboss-muster",
    "monster": "goblin_warboss",
    "minion": "goblin_skirmisher",
    "count": 3,
    "caption": "the Warboss bellows, and the ditches empty!",
    "fx": "ditchPennants",
    "name": "Warboss · skirmisher muster",
    "cue": "Ragged red pennants rise on staggered spearheads at each skirmisher’s entry.",
    "note": "Three skirmishers enter on the Warboss’s muster."
  },
  {
    "id": "prodder-pack",
    "monster": "gnasher_prodder",
    "minion": "cave_gnasher",
    "count": 2,
    "caption": "the prodder whistles, and the pen empties!",
    "fx": "gnasherTracks",
    "name": "Gnasher Prodder · pack release",
    "cue": "Paired pads and three claw cuts press into the ground in two strides beside each gnasher.",
    "note": "Two gnashers enter on the Prodder’s whistle."
  },
  {
    "id": "ossuarch-procession",
    "monster": "ossuarch_of_the_host",
    "minion": "barrow_shambler",
    "count": 3,
    "caption": "the procession lengthens…",
    "fx": "barrowLids",
    "name": "Ossuarch · hollow procession",
    "cue": "Grooved halves of a burial slab tilt apart as each shambler joins the procession.",
    "note": "Three shamblers join on the Ossuarch’s opening-phase cadence."
  },
  {
    "id": "toll-king-snares",
    "monster": "toll_king",
    "minion": "jaw_snare",
    "count": 3,
    "caption": "the road grows TEETH…",
    "fx": "snareHinges",
    "name": "Toll-King · jaw snares",
    "cue": "Two rows of iron teeth spread apart around the brass treadle at each planted snare.",
    "note": "Three traps are planted. Their pressure plates arm half a second later."
  }
];

function encounter({id,monster,minion,count,caption,fx,name,cue,note,before,ring:authoredRing,attached=false,detail,silentBaseline=false}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview, {updateAI,floatKinds}=window.popupBatch;
  const restore=seedGlobalRandom(1902);
  const check=(ok,message)=>{if(!ok)throw Error(id+' '+message);};
  try{
    const w=makeSimWorld('warrior',1902),p=w.player,r=__game.renderer;
    w.loadZone('crossroads');p.invulnerable=true;
    const a=w.createMonster(monster,14,'enemy');a.tier=p.tier;
    // Find a walkable clearing large enough to show both the caller and its deployed bodies.
    const ring=authoredRing??(monster==='toll_king'?160:monster==='ossuarch_of_the_host'?120:70);
    const best=window.pairedCombat.clearing(w,p,ring);
    check(best,'no clearing');a.pos={...best};p.pos={x:best.x-90,y:best.y+18};w.actors.push(a);
    a.aiTargetId=p.id;
    const rules=a.brain.rules??[], ruleIndex=rules.findIndex(rule=>rule.actions?.some(act=>act.do==='summon'&&act.monster===minion));
    if(authoredRing)check(ruleIndex>=0,'missing authored call');
    if(rules.length)a.aiRuleState=rules.map((_,i)=>({until:0,readyAt:w.time+(i === ruleIndex ? .65 : 90),fired:false}));
    const healthGate=rules[ruleIndex]?.when?.lifeBelow;
    if(healthGate)a.life=a.maxLife()*(healthGate+.017);
    __game.settings().floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    r.worldOnly=false;r.directorCinematic=false;r.setBaseZoom(1.45);
    const seen=new Set(),text=w.text.bind(w);
    w.text=(...args)=>{
      seen.add(args[1]);
      // Caption jitter ordinarily consumes a combat RNG draw just before spawn placement.
      if(authoredRing && args[7]===undefined)args[7]=0;
      return text(...args);
    };
    const span=Math.max(405,ring*3.85,caption.length*10.4);
    let tick=0,birth=-1,marks=[],deployed=[],nearest,focus,captionInFrame=false;
    const tiles=[],steps=[];
    const {render:draw,still,pack}=window.pairedCombat.camera(w,r,before);
    const pairing=authoredRing?{sites:[],camera:[]}:undefined;
    const coord=n=>Math.round(n*100)/100;
    function render(at,view){
      if(!pairing)return draw(at,view);
      const resume=seedGlobalRandom(91000+tick);
      try{return draw(at,view);}finally{resume();}
    }
    let original,subject;
    const ease=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u);};
    const center=()=>attached&&subject&&!subject.dead?subject.pos:nearest.pos;
    for(tick=0;tick<450;tick++){
      if(healthGate&&tick===20){
        const {SKILLS,makeSkillInstance}=window.familyReview;
        const hit=makeSkillInstance(SKILLS.cleave,1);a.es=0;
        p.pos=w.findFreeSpot({x:a.pos.x-a.radius-p.radius-2,y:a.pos.y},p.radius,p.tier);
        for(let i=0;i<8&&a.life>=a.maxLife()*healthGate;i++)w.resolveHit(p,hit,a,1,0,{physical:a.maxLife()*.043},true);
        check(!a.dead&&a.life<a.maxLife()*healthGate,'health-gated call was not earned');
      }
      const oldCount=w.actors.length;
      for(const actor of [...w.actors])if(actor!==p&&!actor.dead)updateAI(actor,w,1/60);
      // Inspect the placement before a freshly deployed creature can take its first step.
      const added=w.actors.slice(oldCount).filter(m=>m.defId===minion && m.noBounty);
      if(birth<0 && added.length){
        check(added.length===count,'wrong reinforcement count');
        const moments=w.flashes.filter(f=>f.fx===(before?'world:summoned':'world:'+fx));
        marks=added.map(m=>moments.find(f=>Math.hypot(f.pos.x-m.pos.x,f.pos.y-m.pos.y)<.01 && f.recoveryCueTier===m.tier));
        check(marks.every(Boolean) && new Set(marks).size===count,'missing individual placement');
        if(!before)check(!w.flashes.some(f=>f.fx==='world:summoned'&&added.some(m=>Math.hypot(f.pos.x-m.pos.x,f.pos.y-m.pos.y)<.01)),'generic overlay duplicated the authored cue');
        deployed=added;birth=tick;focus={...a.pos};
        const distance=f=>Math.hypot(f.pos.x-p.pos.x,f.pos.y-p.pos.y);
        if(authoredRing){
          const clearance=f=>Math.min(distance(f)-p.radius,Math.hypot(f.pos.x-a.pos.x,f.pos.y-a.pos.y)-a.radius);
          nearest=marks.reduce((best,f)=>clearance(f)>clearance(best)?f:best);
          subject=added[marks.indexOf(nearest)];
          pairing.sites=added.map(m=>[m.defId,m.tier,coord(m.pos.x),coord(m.pos.y)]);
          if(!before)for(const [i,f] of marks.entries()){
            check(f.arrivalActorId===(attached?added[i].id:undefined),'wrong ground or body attachment');
          }
        }else nearest=marks.reduce((best,f)=>distance(f)<distance(best)?f:best);
      }
      w.update(1/60);
      if(tick%3===0){
        const elapsed=tick-birth,wide=focus??a.pos;
        // Start with the complete wave. Follow one real arrival at its crest, then return to the fight.
        const zoom=birth>=0&&authoredRing?ease((elapsed-11)/18)*(1-ease((elapsed-36)/27)):0;
        const close=nearest?center():wide,view=span+((nearest?Math.max(123,nearest.radius*6):span)-span)*zoom;
        const at={x:wide.x+(close.x-wide.x)*zoom,y:wide.y+(close.y-wide.y)*zoom};
        r.setBaseZoom(Math.min(3,620/view));const tile=render(at,view);tiles.push({tick,tile});
        pairing?.camera.push([tick,coord(at.x),coord(at.y),coord(view)]);
        if(birth<0 && tiles.length>6){tiles.shift();pairing?.camera.shift();}
        if(before && birth>=0 && !original && tick-birth>=8){
          const word=w.texts.find(t=>t.text===caption);
          if(silentBaseline){
            check(!word,'unexpected original call');original=still('Original arrival','Shared summoning rune at the entry point.',tile);
          }else if(word && Math.abs(word.pos.x-at.x)<span*.3 && Math.abs(word.pos.y-at.y)<span*.24){
            captionInFrame=true;original=still('Original call',caption,tile);
          }
        }
      }
      if(!before && birth>=0 && tick===birth+12){
        steps.push(still('Arrival',cue,render(focus,span)));
        r.setBaseZoom(3);
        try{
          const anchor=center();
          const at=detail?{x:anchor.x,y:anchor.y-subject.radius*detail.rise}:anchor;
          const span=detail?subject.radius*detail.span:Math.max(105,nearest.radius*5.3);
          steps.push(still(attached?'On the arriving creature':'At the landing site',cue,render(at,span)));
        }
        finally{r.setBaseZoom(1.45);}
      }
      if(birth>=0 && tick>=birth+(authoredRing?78:65))break;
    }
    check(birth>=0 && tiles[0].tick<birth,'failed to record the native trigger');
    check(seen.has(caption)===(before&&!silentBaseline),'incorrect caption emission');
    check(!before||(silentBaseline?!!original:captionInFrame),'original caption never entered frame');
    check(marks.every(f=>!w.flashes.includes(f)),'arrival cue failed to settle');
    note??=count+' '+(count===1?'reinforcement enters':'reinforcements enter')+' on this call.'+(healthGate?' The caller must be below '+Math.round(healthGate*100)+'% life.':'');
    if(!before&&monster==='toll_king')check(deployed.every(m=>m.owner===a && m.construct?.kind==='trap'),'snares lost their trap owner');
    const motion=pack(tiles,[{label:monster==='toll_king'?'Snares planted':'Reinforcements arrive',seconds:(birth-tiles[0].tick)/60}]);
    if(before)return {id,original,motion,paired:true,pairing};
    steps.unshift(still('Before arrival','The fight before the reinforcement call.',tiles[0].tile));
    steps.push(still('After arrival',note,tiles.at(-1).tile));
    const originalDescription=silentBaseline?'The summons appeared with the shared rune. The authored caption did not fire.':undefined;
    return {id,name,originalDescription,previousCaption:caption,archiveOwner:authoredRing?monster:undefined,pairing,frames:steps,defaultFrame:1,note,motion,paired:true};
  }finally{restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const mode=process.argv.find(s=>/^--(?:reinforcement(?:-calls)?|seasonal-calls)-(before|after)$/.test(s));
  const rows=mode.startsWith('--seasonal')?require('./empowerment-cases.cjs').calls:mode.includes('-calls-')?require('./reinforcement-calls.cjs'):cases;
  const id=process.env.POPUP_REVIEW_CASE,selected=id?rows.filter(row=>row.id===id):rows;
  if(!selected.length)throw Error('Unknown reinforcement review '+id);
  return batch.captureEncounters(win,base,refresh,mode.endsWith('-before'),selected,encounter);
};
