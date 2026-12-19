// Record real boss phase entries, spatial actions and the Dynast's absorb pool.
const batch=require('./combat-popup-batch.cjs'),phases=require('./warlord-phase-review.cjs');
exports.entry=phases.entry;exports.buildPlugins=phases.buildPlugins;
const rows=[
  {
    "id": "vhal-gaze",
    "act": "onset",
    "caption": "Vhal-Serrat turns its gaze upon you.",
    "part": "quarryIris",
    "name": "Vhal-Serrat · the opening gaze",
    "cue": "A fleshy lid draws back around a narrow tracking pupil.",
    "monster": "vhal_serrat"
  },
  {
    "id": "vhal-barrage",
    "act": "barrage",
    "caption": "The Convergence unfolds: a hundred mouths open!",
    "part": "feedingPalps",
    "name": "Vhal-Serrat · the feeding mouths",
    "cue": "Six toothed palps uncurl around the body as Vhal-Serrat takes its artillery position.",
    "monster": "vhal_serrat"
  },
  {
    "id": "vhal-veil",
    "act": "veil",
    "caption": "Veiled",
    "part": "broodCaul",
    "name": "Vhal-Serrat · the brood veil",
    "cue": "A ribbed caul closes over Vhal-Serrat. Four blood chrysalises mark the brood that sustains its ward.",
    "monster": "vhal_serrat"
  },
  {
    "id": "vhal-convergence",
    "act": "apex",
    "caption": "VHAL-SERRAT CONVERGES.",
    "part": "convergentLens",
    "name": "Vhal-Serrat · the convergent lens",
    "cue": "The protective caul peels back. Four vanes converge around a single faceted lens as the final guard falls.",
    "monster": "vhal_serrat"
  },
  {
    "id": "vhal-behind",
    "archiveSites": [{"file":"src/data/monsters.ts","line":4042}],
    "act": "blink",
    "caption": "It is BEHIND you.",
    "part": "",
    "name": "Vhal-Serrat · the rearward blink",
    "cue": "One seam pinches shut where Vhal-Serrat vanished. A second peels open at its landing behind the target.",
    "monster": "vhal_serrat"
  },
  {
    "id": "vhal-repulse",
    "act": "repulse",
    "caption": "BEGONE.",
    "part": "",
    "name": "Vhal-Serrat · the scattering hands",
    "cue": "Open palms sweep outward from the boss as it scatters nearby attackers.",
    "monster": "vhal_serrat"
  },
  {
    "id": "dynast-seal",
    "act": "seal",
    "caption": "the SEAL holds. Crack the funeral shell!",
    "part": "",
    "name": "The First Dynast · the funeral seal",
    "cue": "Linen straps draw the enamel wing clasps against the coffin. As the shell breaks, they spring apart and the broken pieces scatter.",
    "monster": "first_dynast"
  }
];
function encounter({id,act,caption,part,name,cue,monster,archiveSites,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const restore=seedGlobalRandom(41827),ctx=document.getElementById('game').getContext('2d'),write=ctx.fillText;
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const w=makeSimWorld('warrior',41827);w.loadZone('crossroads');
    const p=w.player,a=w.createMonster(monster,14,'enemy'),r=__game.renderer;
    const at=window.pairedCombat.clearing(w,p,210,[...w.shrines,...w.altars].map(s=>s.pos));
    a.pos={...at};a.aiAnchor={...at};a.tier=p.tier;w.actors.push(a);p.invulnerable=true;
    const stand=(body,dx,dy)=>{p.pos=w.findFreeSpot({x:body.pos.x+dx,y:body.pos.y+dy},p.radius,p.tier);a.aiTargetId=p.id;};
    stand(a,-118,-13);
    const spoken=[],painted=new Set(),teleports=[],pushes=[];
    const say=w.text.bind(w);w.text=(...args)=>{spoken.push(args[1]);args[7]??=0;return say(...args);};
    ctx.fillText=function(word,...args){painted.add(word);return write.call(this,word,...args);};
    const teleport=w.teleportActor.bind(w);
    w.teleportActor=(body,...args)=>{const from={...body.pos},to={...args[0]},result=teleport(body,...args);
      if(body===a)teleports.push({from,to,land:{...body.pos},ownerTier:body.tier});return result;};
    const push=w.pushActor.bind(w);
    w.pushActor=(body,dir,strength,caster,...args)=>{if(caster===a&&strength===220)pushes.push({body,dir,from:{...a.pos}});return push(body,dir,strength,caster,...args);};
    __game.settings().floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    r.worldOnly=!before;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),swing=makeSkillInstance(SKILLS.cleave,1);
    const tick=(ai=true)=>{for(const b of [...w.actors])if(b!==p&&!b.dead&&(b!==a||ai))window.popupBatch.updateAI(b,w,1/60);w.update(1/60);};
    const until=(fn,limit,why)=>{for(let i=0;i<limit&&!fn();i++)tick();check(fn(),why);};
    const phase=()=>a.brain.script[a.aiScriptIdx]?.id;
    const hit=(body,amount)=>{stand(body,-body.radius-p.radius-2,0);w.resolveHit(p,swing,body,1,0,{physical:amount},true);};
    const veil=()=>{a.life=a.maxLife()*.64;a.es=0;
      for(let k=0;k<12&&a.life>a.maxLife()*.62;k++)hit(a,a.maxLife()*.047);check(!a.dead&&a.life<=a.maxLife()*.62,'62% crossing failed');};
    const slay=b=>{for(let i=0;i<24&&!b.dead;i++)hit(b,b.maxLife()*4);check(b.dead,'living keeper');};
    const brood=()=>w.actors.filter(b=>b.tag==='vhal_veil'&&!b.dead);
    const fresh=act==='seal'||act==='onset',crowd=[],marks=[],frames=[],tiles=[],pairing={camera:[],events:[]};
    if(!fresh)until(()=>phase()==='onset',160,'opening missing');
    if(act==='barrage')until(()=>w.time-a.aiPhaseAt>=10.6,800,'barrage clock');
    if(['apex','blink'].includes(act)){
      veil();until(()=>phase()==='veil',40,'veil missing');check(brood().length===4&&a.untargetable,'brood did not guard');
      brood().slice(0,3).forEach(slay);check(brood().length===1,'penultimate guard');
      if(act==='blink'){slay(brood()[0]);until(()=>phase()==='apex',80,'apex missing');until(()=>w.time-a.aiPhaseAt>=3.6,280,'blink clock');}
    }
    if(act==='repulse')stand(a,-84,2);
    const startBlinks=teleports.length,base=w.time;
    let began,original,activePose=false,sg=a.shellGuard,opened=false,scattered=false,source,landing;
    const slot=a.tellSpecs?.findIndex(s=>s.channel.part?.kind===part)??-1;
    const record=(label,i)=>marks.push({label,seconds:i/60});
    const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
    const isEvent=()=>act==='repulse'?pushes.length>0:act==='blink'?teleports.length>startBlinks:phase()===act;
    for(let i=0;i<=(act==='seal'?153:act==='repulse'?90:126);i++){
      if(i===24){
        if(act==='veil')veil();
        if(act==='apex'){check(a.untargetable&&brood().length===1,'no final keeper');slay(brood()[0]);}
        if(act==='repulse'){
          stand(a,-72,8);
          for(const [dx,dy] of [[52,24],[25,-64],[270,30]]){
            const ally=w.createMonster('lesser_brute',9,'player');ally.tier=p.tier;ally.pos=w.findFreeSpot({x:a.pos.x+dx,y:a.pos.y+dy},ally.radius,p.tier);
            ally.aiAnchor={...ally.pos};ally.invulnerable=true;w.actors.push(ally);crowd.push(ally);
          }
        }
      }
      if(act==='seal'&&(i===69||i===99)){
        check(sg&&!sg.broken,'shell unexpectedly open');
        for(let h=0;h<40&&(i===69?sg.pool>sg.max*.58:!sg.broken);h++)hit(a,i===69?24:42);
        check(i===69?sg.pool>0&&sg.pool<=sg.max*.58:sg.broken,'shell hit result');
        record(i===69?'Seal absorbs the hit':'Seal breaks',i);
      }
      tick(!fresh||i>=24);
      if(began===undefined&&isEvent()){
        began=i;source={...a.pos};
        record(({onset:'Gaze opens',barrage:'Barrage begins',veil:'Four keepers arrive',apex:'Last keeper falls',blink:'Teleports behind the target',repulse:'Crowd scattered',seal:'The seal holds'})[act],i);
        if(act==='veil'){check(brood().length===4&&a.untargetable,'missing ward keepers');if(!before){
          const marks=w.flashes.filter(f=>f.fx==='world:bloodChrysalis');check(brood().every(b=>marks.some(f=>Math.hypot(b.pos.x-f.pos.x,b.pos.y-f.pos.y)<12)),'brood arrival mismatch');}}
        if(act==='apex')check(!a.untargetable&&!a.aiWardTag&&brood().length===0,'ward held after last keeper');
        if(act==='blink'||act==='barrage'){
          const t=teleports.at(-1);check(t&&Math.hypot(t.from.x-t.land.x,t.from.y-t.land.y)>18,'no displacement');
          source=t.from;landing=t.land;pairing.events.push([Math.round(source.x),Math.round(source.y),Math.round(landing.x),Math.round(landing.y)]);
          if(act==='blink'&&!before)for(const [key,site] of [['shutRift',source],['peelingRift',landing]])
            check(w.flashes.some(f=>f.fx==='world:'+key&&f.recoveryCueTier===a.tier&&Math.hypot(f.pos.x-site.x,f.pos.y-site.y)<1),'missing '+key);
        }
        if(act==='repulse'){
          source=pushes[0].from;check([p,...crowd.slice(0,2)].every(b=>pushes.some(e=>e.body===b))&&!pushes.some(e=>e.body===crowd[2]),'push reach mismatch');
          if(!before)check(w.flashes.some(f=>f.fx==='world:repellingPalms'&&f.radius===200&&f.recoveryCueTier===a.tier),'missing palms');scattered=true;
        }
        if(act==='seal')check(sg?.pool===sg.max&&!sg.broken&&(before||sg.shellVisual==='funeralSeal'),'shell was not intact');
      }
      const since=began===undefined?-100:i-began;
      if(part&&!before&&began!==undefined){
        opened||=a.tellMotion?.some(e=>e.row===slot&&e.to===1);
        activePose||=a.tells?.[slot]===1;
      }
      if(i%3)continue;
      const wide=act==='repulse'?480:Math.max(285,caption.length*11.4);
      const mix=smooth((since-14)/27);
      let focus={...a.pos},span=wide+(Math.max(145,a.radius*6.7)-wide)*mix;
      if(act==='repulse'){focus={...(source??a.pos)};span=480;}
      if((act==='barrage'||act==='blink')&&landing){
        const dist=Math.hypot(source.x-landing.x,source.y-landing.y),overview=act==='blink'?Math.max(wide,dist*2.2+145):Math.max(wide,dist*1.85+160);
        const u=smooth(since/12)*(1-smooth((since-24)/22)),v=smooth((since-22)/26);
        // The historical barrage caption originates on the pre-blink body; behind is called after arrival.
        const first=act==='barrage'?source:landing;
        focus={x:first.x+((source.x+landing.x)*.5-first.x)*u+(a.pos.x-first.x)*v,y:first.y+((source.y+landing.y)*.5-first.y)*u+(a.pos.y-first.y)*v};
        span=wide+(overview-wide)*u+(Math.max(155,a.radius*6.8)-wide)*v;
      }
      if(act==='veil'&&since>=0){const u=smooth(since/14)*(1-smooth((since-30)/24));span+=(615-span)*u;}
      const jitter=seedGlobalRandom(85000+i);let tile;
      try{r.setBaseZoom(Math.min(3,620/span));tile=cam.render(focus,span);}finally{jitter();}
      tiles.push({tick:i,tile});pairing.camera.push([i,Math.round(focus.x),Math.round(focus.y),Math.round(span)]);
      if(before&&since>=6&&since<9){
        const label=w.texts.find(t=>t.text===caption);check(label&&painted.has(caption),'original caption never painted');
        const reset=seedGlobalRandom(88000+i);try{r.setBaseZoom(Math.min(2,520/wide));original=cam.still('Original call',caption,cam.render(label.pos,wide));}finally{reset();}
      }
      if(!before){
        if(i===9)frames.push(cam.still('Before the trigger','The original combat state before the recorded event.',tile));
        if(since>=12&&since<15)frames.push(cam.still('Opening',cue,tile));
        if(since>=24&&since<27)frames.push(cam.still('In motion',cue,tile));
        if(since>=58&&since<61)frames.push(cam.still('After the transition',cue,tile));
        if(act==='seal'&&i===111)frames.push(cam.still('Broken seal','The two wings have sprung apart. The Dynast can now take damage through its broken protection.',tile));
      }
    }
    check(began!==undefined&&spoken.includes(caption)===before,'event or caption mismatch '+JSON.stringify([phase(),began,w.time-base,pushes.length,spoken.slice(-8)]));
    if(act==='seal'){
      check(sg.broken&&sg.pool===0,'shield did not stay broken');
      until(()=>!sg.broken,1200,'seal never reformed');check(sg.pool>=sg.max*(sg.reformFraction??.4),'early reform');
      if(!before){
        const elapsed=(w.time-sg.lastHitAt).toFixed(1),span=Math.max(150,a.radius*6.5);
        r.setBaseZoom(Math.min(3,620/span));frames.push(cam.still('Seal reformed','The clasps close again '+elapsed+' seconds after the last hit, when the recovering shell reaches its reform threshold.',cam.render(a.pos,span)));
      }
    }
    if(act==='repulse')check(scattered&&!w.flashes.some(f=>f.fx==='world:repellingPalms'),'push visual lingered');
    if(act==='blink')check(!w.flashes.some(f=>['world:shutRift','world:peelingRift'].includes(f.fx)),'rift lingered');
    if(!before){check(!painted.has(caption)&&(!part||(opened&&activePose)),'caption or missing pose '+JSON.stringify([opened,activePose,slot]));}
    else check(original,'no original call');
    const motion=cam.pack(tiles,marks);
    return before?{id,original,motion,pairing,paired:true}:{id,name,previousCaption:caption,archiveOwner:monster,archiveSites,note:cue,frames,defaultFrame:act==='repulse'||act==='blink'?1:3,motion,pairing,paired:true};
  }finally{ctx.fillText=write;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=filter?rows.filter(r=>filter.includes(r.id)):rows;
  if(!selected.length)throw Error('No matching boss call');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--eldritch-calls-before'),selected,encounter);
};
