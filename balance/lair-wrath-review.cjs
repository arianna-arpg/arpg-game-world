// Replay a landed blow across the actual rule threshold. The stance expires
// through its own drive decay; no rule or tell state is forced.
const batch=require('./combat-popup-batch.cjs'),base=require('./warlord-phase-review.cjs');
exports.entry=base.entry;exports.buildPlugins=base.buildPlugins;
const cases=[
{"id":"troll-temper","monster":"troll_mauler","caption":"the troll seethes!","part":"knottedSinew","name":"Troll Mauler · seething sinews","cue":"The green shoulder muscles knot. A pulse travels down the swollen red tendons toward the fists."},
{"id":"giant-waking","monster":"hill_giant","caption":"the giant is properly awake now.","part":"giantGrip","name":"Hill Giant · a waking grip","cue":"Rock-worn knuckles curl into two heavy fists. Hide bindings pull taut across the wrists."},
{"id":"sphinx-memory","monster":"vault_sphinx","caption":"the vault remembers violence.","part":"sphinxCartouche","name":"Vault Sphinx · violent memory","cue":"Carved eyelids slide apart in the sandstone brow. A lapis eye turns toward the Sphinx’s quarry."},
  {
    "id": "rimefather-mantle",
    "monster": "yeti_alpha",
    "caption": "the Rimefather ROARS, and the icicles come down!",
    "part": "rimeBeard",
    "name": "Rimefather · frozen mane",
    "cue": "Faceted icicles lengthen through the white beard. The two outer locks curl forward around the jaw."
  },
  {
    "id": "maze-bull-scent",
    "monster": "maze_bull",
    "caption": "the maze SHAKES: the bull has the scent!",
    "part": "scentYoke",
    "name": "Maze Bull · scenting the chase",
    "cue": "A bronze ring swings below the muzzle. Two ribbons of breath draw inward through the nostrils."
  },
  {
    "id": "old-scald-draft",
    "monster": "roost_dragon",
    "caption": "OLD SCALD ROARS, and the roost shakes loose!",
    "part": "scaldBellows",
    "name": "Old Scald · furnace throat",
    "cue": "Copper throat scales hinge apart to expose a long, breathing bed of embers."
  },
  {
    "id": "fathomking-sound",
    "monster": "trench_leviathan",
    "caption": "the trench HEAVES: the Fathomking rises!",
    "part": "abyssalFan",
    "name": "Fathomking · raised sail",
    "cue": "A ribbed deep-sea sail unfurls along the spine. Cold lights rise along its leading edge."
  },
  {
    "id": "urnfather-firing",
    "monster": "urnfather",
    "caption": "the kiln HEAVES: the Urnfather remembers he is owed!",
    "part": "kilnSeam",
    "name": "Urnfather · firing the kiln",
    "cue": "Three slits open between the red dorsal scutes. Fire breathes through their recessed mouths, lighting the clay edges."
  },
  {
    "id": "aurochs-commit",
    "monster": "great_aurochs",
    "caption": "the ground SHAKES: the aurochs commits his whole weight!",
    "part": "buriedHorns",
    "name": "Great Aurochs · weight forward",
    "cue": "The ridge of dark hackles lifts over the shoulders as two worn ivory horn tips pitch forward."
  },
  {
    "id": "warden-horn",
    "monster": "sleepless_warden",
    "caption": "the Horn of the Watch sounds — the crown is AWAKE!",
    "part": "watchOliphant",
    "name": "Sleepless Warden · horn of the watch",
    "cue": "The Warden raises a banded ivory horn. Its bell trembles and the deep-blue pennant swings below it."
  },
  {
    "id": "geysermaw-vent",
    "monster": "geysermaw",
    "caption": "the throat ROARS — the Geysermaw spends the whole basin!",
    "part": "pressureFlues",
    "name": "Geysermaw · pressure vents",
    "cue": "Three mineral chimneys open in the hide. Narrow turquoise jets crest and break into white droplets."
  }
];
function play({id,monster,part,caption,name,cue,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {updateAI,floatKinds}=window.popupBatch;
  const restore=seedGlobalRandom(81149),r=__game.renderer;
  const ctx=document.getElementById('game').getContext('2d'),draw=ctx.fillText,painted=new Set();
  const check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  try{
    ctx.fillText=function(word,...rest){painted.add(word);return draw.call(this,word,...rest);};
    const w=makeSimWorld('warrior',81149),p=w.player;w.loadZone('crossroads');
    const a=w.createMonster(monster,14,'enemy'),spot=window.pairedCombat.clearing(w,p,150);
    check(spot,'clearing missing');a.pos={...spot};a.aiAnchor={...spot};a.tier=p.tier;
    p.invulnerable=true;w.actors.push(a);a.aiTargetId=p.id;
    const close=()=>{p.pos=w.findFreeSpot({x:a.pos.x-a.radius-p.radius-2,y:a.pos.y},p.radius,p.tier);};
    close();
    const index=a.brain.rules.findIndex(s=>s.when.drive?.id==='wrath'),rule=a.brain.rules[index];
    const threshold=rule.when.drive.above;
    const slot=a.tellSpecs?.findIndex(s=>s.source==='ruleActive:'+index&&s.channel.part?.kind===part);
    if(!before)check(slot>=0&&rule.wornPart?.kind===part,'rule has no registered pose');
    const tick=()=>{for(const other of [...w.actors])if(other!==p&&!other.dead)updateAI(other,w,1/60);w.update(1/60);};
    const say=w.text.bind(w),calls=[];w.text=(...args)=>{calls.push(args[1]);args[7]??=0;return say(...args);};
    __game.settings().floatKinds=Object.fromEntries(floatKinds().map(k=>[k.id,before]));
    r.worldOnly=!before;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before),swing=makeSkillInstance(SKILLS.cleave,1),marks=[],tiles=[],frames=[];
    const birth=24,wide=Math.max(350,caption.length*11),spanNear=Math.max(145,a.radius*6.4);
    const wideFocus={...spot};let original,opened,closed,peak,edgeAt,closeAt;
    for(let i=0;i<24;i++)tick();
    // Set the incoming wound history just shy of wrath, leaving the blow,
    // the tuning switch, its retrigger cooldown and cooling to the real game.
    a.drives.set('wrath',threshold-.006);
    for(let i=0;i<=222;i++){
      if(i===birth){
        check((a.drives.get('wrath')??0)<threshold&&!a.aiRuleState?.[index]?.fired,'wrath already active');
        close();const life=a.life;
        for(let j=0;j<12&&(a.drives.get('wrath')??0)<threshold+.055;j++)w.resolveHit(p,swing,a,1,0,{physical:Math.max(12,a.maxLife()*.014)},true);
        check(!a.dead&&(a.drives.get('wrath')??0)>threshold,'hit failed to rouse creature '+JSON.stringify([a.life,life,a.drives.get('wrath'),threshold]));
        marks.push({label:'Wrath crosses its threshold',seconds:i/60});
      }
      tick();
      if(i>=birth&&a.aiRuleState?.[index]?.fired){
        if(opened===undefined)opened=i;
        if(closed===undefined&&a.drives.get('wrath')<=threshold){closed=i;marks.push({label:'Wrath subsides',seconds:i/60});}
        if(!before){const edge=a.tellMotion?.find(e=>e.row===slot);
          if(edge?.to===1)edgeAt??=edge.at;
          if(edge?.to===0)closeAt??=edge.at;
          if(a.tells?.[slot]&&edgeAt!==undefined&&w.time>=edgeAt+rule.wornPart.unfold.openSec)peak=true;}
      }
      if(i%3)continue;
      const f=Math.max(0,Math.min(1,(i-birth-14)/24)),mix=f*f*(3-2*f),span=wide+(spanNear-wide)*mix;
      const focus={x:wideFocus.x+(a.pos.x-wideFocus.x)*mix,y:wideFocus.y+(a.pos.y-wideFocus.y)*mix};
      const reseed=seedGlobalRandom(55103+i);let tile;
      try{r.setBaseZoom(Math.min(3,620/span));tile=cam.render(focus,span);}finally{reseed();}
      tiles.push({tick:i,tile});
      if(before&&i===birth+9){check(w.texts.some(t=>t.text===caption)&&painted.has(caption),'archived call did not paint');original=cam.still('Original call',caption,tile);}
      if(!before){
        if(i===12)frames.push(cam.still('Before the wound','The creature before the blow that rouses it.',tile));
        if(i===birth+24)frames.push(cam.still('Opening',cue,tile));
        if(i===birth+51)frames.push(cam.still('Active stance',cue,tile));
        if(i===219)frames.push(cam.still('Wrath spent','The creature has cooled. Its usual silhouette returns.',tile));
      }
    }
    check(opened!==undefined&&closed>opened&&calls.includes(caption)===before,'rule transition or caption discrepancy');
    if(!before)check(peak&&closeAt>edgeAt&&!a.tells[slot]&&!painted.has(caption)&&!a.aiRuleState[index].active,'stance did not open, hold and settle '+JSON.stringify({peak,edgeAt,closeAt,opened,closed,value:a.tells?.[slot],active:a.aiRuleState[index].active}));
    const motion=cam.pack(tiles,marks),pairing={origin:[spot.x,spot.y],focus:'actor',opened,closed};
    return before?{id,original,motion,pairing,paired:true}:{id,name,previousCaption:caption,archiveOwner:monster,
      frames,defaultFrame:2,note:'Incoming hits raise wrath above its '+Math.round(threshold*100)+'% threshold. The stance speeds up attacks'+(rule.use.move?' and pursuit':'')+' until wrath subsides.',motion,pairing,paired:true};
  }finally{ctx.fillText=draw;restore();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const filter=process.env.POPUP_REVIEW_CASE;
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--lair-wrath-before'),filter?cases.filter(c=>filter.split(',').includes(c.id)):cases,play);
};
