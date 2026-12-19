// Match native airborne retreat and timed pursuit against their original captions.
const batch=require('./combat-popup-batch.cjs'),phases=require('./warlord-phase-review.cjs');
exports.entry=phases.entry;exports.buildPlugins=phases.buildPlugins;
const cases=[
  {id:'unmade-pursuit',monster:'unmade_chronophage',caption:'It charges through the unmade!',part:'timeRatchet',
    name:'Unmade Chronophage · pursuit',cue:'The two toothed jaws of an escapement slide forward beside the Chronophage’s mouth during its pursuit, then withdraw.',kind:'rush'},
  {
    "id": "vulture-soar",
    "monster": "dune_vulture",
    "caption": "It takes wing!",
    "part": "vulturePrimaries",
    "name": "Dune Vulture · evasive glide",
    "cue": "Broad, notched sand-colored flight feathers fan apart as the bloodied vulture banks away.",
    "kind": "wing"
  },
  {
    "id": "gorehawk-bank",
    "monster": "gore_hawk",
    "caption": "It takes wing!",
    "part": "hawkScythes",
    "name": "Gore Hawk · bloodied bank",
    "cue": "A pair of long red flight feathers sweeps back into hooked, black-tipped blades.",
    "kind": "wing"
  },
  {
    "id": "gorehorn-rush",
    "monster": "wilds_behemoth",
    "caption": "It CHARGES!",
    "part": "gorehornBoss",
    "name": "Gorehorn Behemoth · lowered brow",
    "cue": "A ridged horn boss pushes forward between the horn roots. Its pale reinforced edge leads the pursuit.",
    "kind": "rush"
  },
  {
    "id": "chimera-prowl",
    "monster": "hunt_chimera",
    "caption": "It CHARGES!",
    "part": "lionRuff",
    "name": "Chimera · lion rush",
    "cue": "The lion’s copper mane flares behind its head, and two hooked canines slide into view at the muzzle.",
    "kind": "rush"
  }
];
function play({id,monster,caption,part,name,cue,kind,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {updateAI,floatKinds}=window.popupBatch;
  const restore=seedGlobalRandom(70915),check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  const ctx=document.getElementById('game').getContext('2d'),write=ctx.fillText,painted=new Set();
  try{
    ctx.fillText=function(word,...rest){painted.add(word);return write.call(this,word,...rest);};
    const w=makeSimWorld('warrior',70915);w.loadZone('crossroads');
    const p=w.player,a=w.createMonster(monster,14,'enemy'),r=__game.renderer,wing=kind==='wing';
    const at=window.pairedCombat.clearing(w,p,210);check(at,'missing clearing');
    a.pos={...at};a.aiAnchor={...at};a.tier=p.tier;w.actors.push(a);p.invulnerable=true;
    p.pos=w.findFreeSpot({x:at.x-(id==='unmade-pursuit'?235:88),y:at.y+8},p.radius,p.tier);a.aiTargetId=p.id;
    const birth=24,swing=makeSkillInstance(SKILLS.cleave,1);
    const ruleIndex=wing?a.brain.rules.findIndex(v=>v.when.lifeBelow===.5):-1;
    if(wing)a.life=a.maxLife()*.52;
    else a.aiImpulseNext=w.time+birth/60;
    // Stage a spent spell rotation so the swarm impulse can actually travel.
    if(id==='unmade-pursuit')for(const skill of a.skills)if(skill)a.cooldowns.set(skill.def.id,4);
    const say=w.text.bind(w),calls=[];
    w.text=(...args)=>{calls.push(args[1]);args[7]??=0;return say(...args);};
    __game.settings().floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    r.worldOnly=!before;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,id==='unmade-pursuit'?false:!before),steps=[],tiles=[],frames=[];
    const slot=a.tellSpecs?.findIndex(s=>s.channel.part?.kind===part);
    const refTime=w.time;
    let began,landed,ended,original,edge,release,flight,pursuitStart,seenFull=false,sawTrail=false;
    let pursuitDistance=0;
    const pairing={camera:[],flight:[]};
    for(let i=0;i<=(wing?354:198);i++){
      if(i===birth&&wing){
        p.pos=w.findFreeSpot({x:a.pos.x-a.radius-p.radius-3,y:a.pos.y+2},p.radius,p.tier);
        for(let j=0;j<10&&a.life>a.maxLife()*.5;j++)w.resolveHit(p,swing,a,1,0,{physical:a.maxLife()*.075},true);
        check(!a.dead&&a.life<=a.maxLife()*.5,'hit did not cross half life');
      }
      // The opening plate catches the bird before its first decision with the
      // nearby hero. The landed hit supplies the bloodied rule's condition.
      for(const body of [...w.actors])if(body!==p&&!body.dead&&(!wing||body!==a||i>=birth))updateAI(body,w,1/60);
      w.update(1/60);
      const st=wing?a.aiRuleState?.[ruleIndex]:null;
      const active=wing?st?.until>w.time:a.aiImpulseType==='swarm';
      if(active&&began===undefined){
        began=i;steps.push({label:wing?'Bloodied retreat':'Pursuit begins',seconds:i/60});
        if(wing){
          check(a.leap?.inst.def.id==='take_wing'&&a.untargetable,'retreat did not start a real flight');
          flight=structuredClone({from:a.leap.from,dest:a.leap.dest});
          const dx=flight.dest.x-flight.from.x,dy=flight.dest.y-flight.from.y;
          check(dx*(a.pos.x-p.pos.x)+dy*(a.pos.y-p.pos.y)>0,'flight did not aim away from attacker');
          pairing.flight=[flight.from,flight.dest];
        }else pursuitStart={...a.pos};
      }
      if(!wing&&active&&pursuitStart)pursuitDistance=Math.max(pursuitDistance,Math.hypot(a.pos.x-pursuitStart.x,a.pos.y-pursuitStart.y));
      if(wing&&!before&&!sawTrail)sawTrail=w.flashes.some(f=>f.movement?.skillId==='take_wing'&&f.movement.points.length>=2);
      if(flight&&landed===undefined&&!a.leap){landed=i;steps.push({label:'Touches down',seconds:i/60});}
      if(began!==undefined&&!active&&ended===undefined){ended=i;steps.push({label:wing?'Evasive stance ends':'Pursuit ends',seconds:i/60});}
      if(!before&&began!==undefined){
        const move=a.tellMotion?.find(v=>v.row===slot);
        if(move?.to===1)edge??=move;
        if(move?.to===0)release??=move;
        if(edge&&a.tells?.[slot]===1&&w.time>=edge.at+edge.seconds)seenFull=true;
      }
      if(i%3)continue;
      const spanWide=Math.max(290,caption.length*12),spanNear=Math.max(136,a.radius*6.6);
      const since=began===undefined?-1:i-began,u=Math.max(0,Math.min(1,(since-13)/32)),mix=u*u*(3-2*u);
      const span=spanWide+(spanNear-spanWide)*mix;
      const focus={x:a.pos.x,y:a.pos.y-(wing&&a.leap?8:0)};
      // During takeoff keep the original call, which floats at the launch
      // site, in frame before following the flying subject.
      if(flight&&since<45){focus.x=at.x+(focus.x-at.x)*mix;focus.y=at.y+(focus.y-at.y)*mix;}
      pairing.camera.push([i,Math.round(focus.x),Math.round(focus.y),Math.round(span)]);
      const reset=seedGlobalRandom(70200+i);let tile;
      try{r.setBaseZoom(Math.min(3,620/span));tile=cam.render(focus,span);}finally{reset();}
      tiles.push({tick:i,tile});
      if(before&&since>=8&&since<11){
        check(w.texts.some(t=>t.text===caption)&&painted.has(caption),'original caption never painted');
        original=cam.still('Original call',caption,tile);
      }
      if(!before){
        if(i===12)frames.push(cam.still('Before the change','The ordinary silhouette before the combat state changes.',tile));
        if(since>=18&&since<21)frames.push(cam.still('Opening',cue,tile));
        if(since>=54&&since<57)frames.push(cam.still('Active posture',cue,tile));
        if(landed!==undefined&&i-landed>=8&&i-landed<11)frames.push(cam.still('Landed','The defensive flight ends. The bird continues to keep its distance.',tile));
        if(ended!==undefined&&i-ended>=34&&i-ended<37)frames.push(cam.still('Settled','The animal returns to its normal silhouette.',tile));
      }
    }
    check(began>=birth-1&&ended>began&&calls.includes(caption)===before,'combat state or caption discrepancy '+JSON.stringify({began,ended,refTime}));
    if(wing)check(landed>began&&landed<ended&&(before||sawTrail),'flight, wingtip wake or touchdown missing');
    else check(pursuitDistance>2,'no travel during the pursuit '+JSON.stringify([pursuitDistance,a.pos,p.pos,a.aiTargetId,a.casting?.inst.def.id]));
    if(!before)check(slot>=0&&edge&&seenFull&&release&&!a.tells?.[slot]&&!painted.has(caption)&&frames.some(f=>f.title==='Settled'),'posture failed to open and close');
    const motion=cam.pack(tiles,steps);
    return before?{id,original,motion,pairing,paired:true}:{id,name,previousCaption:caption,archiveOwner:monster,frames,defaultFrame:2,
      note:wing?'Below half life, a forced Take Wing carries the bird away. The flight ends before its longer hold-range stance expires.':'The cue follows the swarm pursuit impulse, including its variable duration. Individual attacks retain their own tells.',
      motion,pairing,paired:true};
  }finally{ctx.fillText=write;restore();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const filter=process.env.POPUP_REVIEW_CASE;
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--wild-postures-before'),filter?cases.filter(c=>filter.split(',').includes(c.id)):cases,play);
};
