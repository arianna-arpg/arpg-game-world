// Paired native AI scripts. A real strike earns each lower-life cycle; a clock
// edge alone ends its recovery. No phase index, damage modifier or tell is set here.
const batch=require('./combat-popup-batch.cjs'), prior=require('./reinforcement-review.cjs');
exports.entry=prior.entry;
exports.buildPlugins=prior.buildPlugins;
const cases=[
  {
    "id": "colossus-caldera-strike",
    "monster": "titan_cindergait",
    "act": "strike",
    "part": "magmaPressure",
    "open": false,
    "name": "Cindergait · Caldera Breach",
    "caption": "Cindergait, the Walking Caldera gathers its strength — watch the ground!",
    "cue": "Lava blisters swell beneath a braced collar of basalt.",
    "life": 1,
    "site": {
      "file": "src/data/titans.ts",
      "line": 101
    }
  },
  {
    "id": "colossus-caldera-opening",
    "monster": "titan_cindergait",
    "act": "exposed",
    "part": "bankedFurnace",
    "open": true,
    "name": "Cindergait · Caldera Breach recovery",
    "caption": "Its strength ebbs — strike!",
    "cue": "Basalt lips peel apart around a cooling ember bed.",
    "life": 1,
    "site": {
      "file": "src/data/titans.ts",
      "line": 104
    }
  },
  {
    "id": "colossus-procession-strike",
    "monster": "titan_istral",
    "act": "strike",
    "part": "windKeels",
    "open": false,
    "name": "Istral · White Procession",
    "caption": "Istral, the White Procession gathers its strength — watch the ground!",
    "cue": "Paired ice keels lift and comb spindrift down the flanks.",
    "life": 1,
    "site": {
      "file": "src/data/titans.ts",
      "line": 101
    }
  },
  {
    "id": "colossus-procession-opening",
    "monster": "titan_istral",
    "act": "exposed",
    "part": "spentKeels",
    "open": true,
    "name": "Istral · White Procession recovery",
    "caption": "Its strength ebbs — strike!",
    "cue": "The keels droop apart and reveal blue fracture faces.",
    "life": 1,
    "site": {
      "file": "src/data/titans.ts",
      "line": 104
    }
  },
  {
    "id": "colossus-rimeheart-strike",
    "monster": "sovereign_rimeheart",
    "act": "strike",
    "part": "raisedCoronet",
    "open": false,
    "name": "Thessara · Glasswinter",
    "caption": "Thessara, the Rimeheart gathers its strength — watch the ground!",
    "cue": "A glass coronet grows from pale-blue facets around the heart.",
    "life": 1,
    "site": {
      "file": "src/data/titans.ts",
      "line": 101
    }
  },
  {
    "id": "colossus-rimeheart-opening",
    "monster": "sovereign_rimeheart",
    "act": "exposed",
    "part": "partedHeart",
    "open": true,
    "name": "Thessara · Glasswinter recovery",
    "caption": "Its strength ebbs — strike!",
    "cue": "The facets draw apart around a softly beating heart.",
    "life": 1,
    "site": {
      "file": "src/data/titans.ts",
      "line": 104
    }
  },
  {
    "id": "colossus-stormcrown-strike",
    "monster": "sovereign_stormcrown",
    "act": "strike",
    "part": "stormAntlers",
    "open": false,
    "name": "Orun · Heavenfall",
    "caption": "Orun, the Stormcrowned gathers its strength — watch the ground!",
    "cue": "Violet arcs jump between the forked antlers above the mantle.",
    "life": 1,
    "site": {
      "file": "src/data/titans.ts",
      "line": 101
    }
  },
  {
    "id": "colossus-stormcrown-opening",
    "monster": "sovereign_stormcrown",
    "act": "exposed",
    "part": "spentAntlers",
    "open": true,
    "name": "Orun · Heavenfall recovery",
    "caption": "Its strength ebbs — strike!",
    "cue": "The antlers swing apart and the trapped charge drains down their roots.",
    "life": 1,
    "site": {
      "file": "src/data/titans.ts",
      "line": 104
    }
  },
  {
    "id": "colossus-sunder-strike",
    "monster": "primeval_wyrm_head",
    "act": "coiled",
    "part": "faultScutes",
    "open": false,
    "name": "Vhorun · Sundered Earth",
    "caption": "Sundered Earth",
    "cue": "Two opposed rows of chitin lock together along the head.",
    "life": 1,
    "site": {
      "file": "src/engine/ai.ts",
      "line": 1757
    }
  },
  {
    "id": "colossus-sunder-opening",
    "monster": "primeval_wyrm_head",
    "act": "coiled_open",
    "part": "softScutes",
    "open": true,
    "name": "Vhorun · Sundered Earth recovery",
    "caption": "Exposed",
    "cue": "The interlocking scutes roll outward to reveal the softer band underneath.",
    "life": 1,
    "site": {
      "file": "src/data/worldBossEncounters.ts",
      "line": 68
    }
  },
  {
    "id": "colossus-heave-strike",
    "monster": "primeval_wyrm_head",
    "act": "thrash",
    "part": "liftingRibs",
    "open": false,
    "name": "Vhorun · Continental Heave",
    "caption": "Continental Heave",
    "cue": "A ribbed bellows swells through the sides of the wyrm’s neck.",
    "life": 0.53,
    "site": {
      "file": "src/engine/ai.ts",
      "line": 1757
    }
  },
  {
    "id": "colossus-heave-opening",
    "monster": "primeval_wyrm_head",
    "act": "thrash_open",
    "part": "sunkenFlank",
    "open": true,
    "name": "Vhorun · Continental Heave recovery",
    "caption": "Exposed",
    "cue": "The bellows sags and its slack folds breathe through the opening.",
    "life": 0.53,
    "site": {
      "file": "src/data/worldBossEncounters.ts",
      "line": 68
    }
  },
  {
    "id": "colossus-rend-strike",
    "monster": "primeval_wyrm_head",
    "act": "fury",
    "part": "shearFangs",
    "open": false,
    "name": "Vhorun · Worldrend",
    "caption": "Worldrend",
    "cue": "Crossed sets of hooked fangs scissor forward from the jaws.",
    "life": 0.21,
    "site": {
      "file": "src/engine/ai.ts",
      "line": 1757
    }
  },
  {
    "id": "colossus-rend-opening",
    "monster": "primeval_wyrm_head",
    "act": "fury_open",
    "part": "unhingedFangs",
    "open": true,
    "name": "Vhorun · Worldrend recovery",
    "caption": "Exposed",
    "cue": "The jaw hinges fall back and the four fangs hang wide.",
    "life": 0.21,
    "site": {
      "file": "src/data/worldBossEncounters.ts",
      "line": 68
    }
  },
  {
    "id": "colossus-hands-strike",
    "monster": "primeval_cragmaw",
    "act": "mountain",
    "part": "bracedShoulders",
    "open": false,
    "name": "Cragmaw · Mountain Hands",
    "caption": "Mountain Hands",
    "cue": "Stone buttresses brace both shoulders as the fists strike.",
    "life": 1,
    "site": {
      "file": "src/engine/ai.ts",
      "line": 1757
    }
  },
  {
    "id": "colossus-hands-opening",
    "monster": "primeval_cragmaw",
    "act": "mountain_open",
    "part": "looseSockets",
    "open": true,
    "name": "Cragmaw · Mountain Hands recovery",
    "caption": "Exposed",
    "cue": "The shoulder joints slacken and reveal their ochre sockets.",
    "life": 1,
    "site": {
      "file": "src/data/worldBossEncounters.ts",
      "line": 68
    }
  },
  {
    "id": "colossus-crown-strike",
    "monster": "primeval_cragmaw",
    "act": "barrage",
    "part": "liftingKeystone",
    "open": false,
    "name": "Cragmaw · Crownfall",
    "caption": "Crownfall",
    "cue": "A stepped keystone rises out of the crown above the shoulders.",
    "life": 0.46,
    "site": {
      "file": "src/engine/ai.ts",
      "line": 1757
    }
  },
  {
    "id": "colossus-crown-opening",
    "monster": "primeval_cragmaw",
    "act": "barrage_open",
    "part": "vacantKeystone",
    "open": true,
    "name": "Cragmaw · Crownfall recovery",
    "caption": "Exposed",
    "cue": "The stone tips aside, exposing the recessed crown bed.",
    "life": 0.46,
    "site": {
      "file": "src/data/worldBossEncounters.ts",
      "line": 68
    }
  },
  {
    "id": "colossus-orogeny-strike",
    "monster": "primeval_cragmaw",
    "act": "landslide",
    "part": "risingStrata",
    "open": false,
    "name": "Cragmaw · Orogeny",
    "caption": "Orogeny",
    "cue": "Overlapping strata buckle into a ridge across its rocky back.",
    "life": 0.16,
    "site": {
      "file": "src/engine/ai.ts",
      "line": 1757
    }
  },
  {
    "id": "colossus-orogeny-opening",
    "monster": "primeval_cragmaw",
    "act": "landslide_open",
    "part": "fallenStrata",
    "open": true,
    "name": "Cragmaw · Orogeny recovery",
    "caption": "Exposed",
    "cue": "The raised strata slump apart and a warm sediment seam opens between them.",
    "life": 0.16,
    "site": {
      "file": "src/data/worldBossEncounters.ts",
      "line": 68
    }
  }
];
function encounter({id,monster,act,part,open,name,caption,cue,life,site,before}) {
  const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview;
  const {floatKinds,updateAI}=window.popupBatch, rng=seedGlobalRandom(30971);
  const check=(v,why)=>{if(!v)throw Error(id+' '+why);};
  const settings=__game.settings(), priorFloats=settings.floatKinds, falter=settings.statusFalter;
  const ink=document.getElementById('game').getContext('2d'), nativeText=ink.fillText;
  const spoken=new Set(),painted=new Set();
  try {
    settings.floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));settings.statusFalter=false;
    ink.fillText=function(word,...args){painted.add(word);return nativeText.call(this,word,...args);};
    const w=makeSimWorld('warrior',30971),p=w.player,r=__game.renderer;
    w.loadZone('crossroads');p.invulnerable=true;w.actors=[p];
    const a=w.createMonster(monster,14,'enemy'),at=window.pairedCombat.clearing(w,p,200);
    check(at,'missing walkable stage');a.pos={...at};a.tier=p.tier;a.facing=0;
    p.pos=w.findFreeSpot({x:at.x+a.radius+110,y:at.y+36},p.radius,p.tier);
    a.aiTargetId=p.id;w.actors.push(a);
    const say=w.text.bind(w);w.text=(...args)=>{spoken.add(args[1]);args[7]??=0;return say(...args);};
    const script=a.brain.script, ix=script.findIndex(s=>s.id===act);
    check(ix>=0,'missing phase');
    const phase=script[ix], duration=phase.goto[0].after;
    const exposure=phase.mods?.find(m=>m.stat==='damageTaken');
    if(open)check(exposure && exposure.value>0,'missing vulnerability');
    if(!before)check(phase.wornPart?.kind===part && !phase.announce,'incorrect authored part');
    const cam=window.pairedCombat.camera(w,r,before,480,300,false), hit=makeSkillInstance(SKILLS.cleave,1);
    r.worldOnly=false;r.directorCinematic=false;
    const frames=[],tiles=[],route=[],markers=[],pending=[];let entered=-1,left=-1,edge,closing,original,peak=false,fielded=[],sites=[],overview;
    const slot=a.tellSpecs?.findIndex(v=>v.channel.part?.kind===part)??-1;
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
    const attackFields=()=>w.zones.filter(z=>z.caster===a && z.attackPattern);
    // Sample the whole entrance and its attack. For recovery, also record the
    // guard returning and verify the vulnerability source lapses in that frame.
    for(let tick=0;tick<3000;tick++){
      if(tick===38 && life<1){
        for(let h=0;h<90 && a.life/a.maxLife()>life;h++)
          w.resolveHit(p,hit,a,1,0,{physical:a.maxLife()*.029},true);
        check(!a.dead && a.life/a.maxLife()<=life,'health transition was not earned');
      }
      if(tick>=18){for(const m of [...w.actors])if(m!==p&&!m.dead)updateAI(m,w,1/60);}
      w.update(1/60);
      if(a.aiScriptIdx===ix && entered<0) {
        entered=tick;
        const marks=attackFields().filter(z=>!z.exploded&&z.delay>0);
        fielded=marks.map(z=>z.inst.def.id);
        sites=marks.map(z=>[Math.round(z.pos.x),Math.round(z.pos.y),z.radius,Math.round(z.delay*60)]);
        if(open)check(a.sheet.sources.get('aiPhase')?.some(m=>m.stat==='damageTaken'&&m.value===exposure.value),'exposure did not apply');
        if(!open&&!before){
          const left=Math.min(a.pos.x-a.radius,...marks.map(z=>z.pos.x-z.radius));
          const right=Math.max(a.pos.x+a.radius,...marks.map(z=>z.pos.x+z.radius));
          const top=Math.min(a.pos.y-a.radius,...marks.map(z=>z.pos.y-z.radius));
          const bottom=Math.max(a.pos.y+a.radius,...marks.map(z=>z.pos.y+z.radius));
          const span=Math.max(500,right-left,(bottom-top)*480/300)*1.15;
          const resume=seedGlobalRandom(88210+tick), camera=w.zone.camera;
          try{
            w.zone.camera='hero';r.worldOnly=true;r.setBaseZoom(Math.min(2,740/span));
            const tile=cam.render({x:(left+right)/2,y:(top+bottom)/2},span);
            overview=cam.still('Whole attack pattern','The '+marks.length+' live ground marks at the start of this attack.',tile);
          }finally{r.worldOnly=false;w.zone.camera=camera;resume();}
        }
        if(!open)check(fielded.length,'attack made no real ground marks');
      }
      if(entered>=0 && left<0 && a.aiScriptIdx!==ix) left=tick;
      if(!before && entered>=0) {
        if(left<0){edge??=a.tellMotion?.find(e=>e.row===slot&&e.to===1);peak ||= a.tells?.[slot]===1;}
        else closing??=a.tellMotion?.find(e=>e.row===slot&&e.to===0);
      }
      const elapsed=tick-entered;
      // Pre-roll on the actual preceding phase. Avoid rendering whole earlier
      // cycles that will not be part of the take.
      const last=script[a.aiScriptIdx], next=last?.goto?.find(g=>g.to===act);
      const approaching=ix===0 && tick<18 || (next && w.time-a.aiPhaseAt>=next.after-.36);
      const record=entered>=0 || approaching;
      if(tick%3===0 && record) {
        const close=entered<0?0:ease((elapsed-8)/30)*(1-ease((elapsed-(open?duration*60-16:78))/31));
        const wide=Math.max(670,caption.length*12.3,a.radius*6.2), width=wide+(Math.max(250,a.radius*3.8)-wide)*close;
        const at={x:a.pos.x+(p.pos.x-a.pos.x)*(.19-.14*close),y:a.pos.y-7};
        r.setBaseZoom(Math.min(2.7,790/width));
        const restore=seedGlobalRandom(7290+tick);let tile;
        try{tile=cam.render(at,width);}finally{restore();}
        if(entered<0){pending.push({tick,tile});if(pending.length>6)pending.shift();}
        else {
          if(!tiles.length){tiles.push(...pending);check(tiles.length,'no pre-roll');markers.push({label:open?'Guard opens':'Attack begins',seconds:(entered-tiles[0].tick)/60});}
          tiles.push({tick,tile});route.push([tick,Math.round(at.x),Math.round(at.y),Math.round(width)]);
          if(before && !original && painted.has(caption) && elapsed<17) original=cam.still('Original combat caption',caption,tile);
          if(!before && elapsed>=38 && !frames.length) frames.push(cam.still(open?'Guard open':'Attack posture',cue,tile));
          if(!before && elapsed>=105 && frames.length===1)frames.push(cam.still(open?'Opening in combat':'Pattern in combat',cue,tile));
        }
      }
      if(left>=0 && tick-left>=25){
        if(open)check(!a.sheet.sources.get('aiPhase')?.some(m=>m.stat==='damageTaken'),'exposure lingered');
        break;
      }
    }
    check(entered>=0 && left>=0 && Math.abs(left-entered-duration*60)<3,'wrong active window '+[entered,left,duration]);
    check(before?spoken.has(caption)&&original:!spoken.has(caption)&&!painted.has(caption),'caption verification');
    if(!before)check(edge&&peak&&closing&&a.tells[slot]===0,'missing entry, hold or release');
    const note=open?'The boss takes '+Math.round(exposure.value*100)+'% increased damage for '+duration+' seconds.':'The posture follows the '+duration+'-second attack phase. The ground marks show where the attack will land.';
    markers.push({label:open?'Opening ends':'Recovery begins',seconds:(left-tiles[0].tick)/60});
    const motion=cam.pack(tiles,markers),pairing={entered,left,fielded,sites,route};
    if(before)return {id,original,motion,pairing,paired:true};
    frames.unshift(cam.still('Before the transition','Watch the boss and the nearby ground.',tiles[0].tile));
    frames.push(cam.still(open?'Guard returns':'Attack releases',note,tiles.at(-1).tile));
    if(overview)frames.push(overview);
    return {id,name,note,previousCaption:caption,archiveOwner:monster,archiveSites:[site],recordedAt:[{file:'src/engine/ai.ts',line:1757},...(site.file==='src/engine/ai.ts'?[]:[site])],frames,defaultFrame:1,motion,pairing,paired:true};
  }finally{ink.fillText=nativeText;settings.floatKinds=priorFloats;settings.statusFalter=falter;rng();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--colossus-cycles-before'),
    cases.filter(c=>!selected||selected.includes(c.id)),encounter);
};
