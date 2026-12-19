// Deterministic native prologue captures. Seek past the quiet intervals between waves,
// then cross the selected boundary using normal simulation ticks and enemy AI.
const batch = require('./combat-popup-batch.cjs');
const road = require('./road-approach-review.cjs');
exports.buildPlugins = road.buildPlugins;
exports.entry = road.entry + `
import { collectAttention as musterPointers, ATTENTION_CFG as musterPointerStyle } from './world/attention';
window.roadReview.pointers = musterPointers;
window.roadReview.pointerStyle = musterPointerStyle;`;
const rows = [
  {
    "id": "road-goblin-26",
    "faction": "goblin",
    "at": 26,
    "name": "Goblinkin · Reed rattles",
    "monster": "goblin_shaman",
    "motif": "reedCrook",
    "cue": "Seed pods shake on a bent shaman’s crook.",
    "roster": [
      [
        "goblin_skirmisher",
        5
      ],
      [
        "goblin_shaman",
        2
      ]
    ],
    "caption": "the grass is moving everywhere…",
    "archiveSites": [
      {
        "file": "src/data/scenes.ts",
        "line": 409
      }
    ]
  },
  {
    "id": "road-goblin-54",
    "faction": "goblin",
    "at": 54,
    "name": "Goblinkin · Raid buckler",
    "monster": "goblin_chief",
    "motif": "chiefBuckler",
    "cue": "Iron teeth slide into place around the chief’s hide buckler.",
    "roster": [
      [
        "goblin_chief",
        1
      ],
      [
        "goblin_skirmisher",
        6
      ],
      [
        "goblin_shaman",
        2
      ]
    ],
    "caption": "they just keep coming.",
    "archiveSites": [
      {
        "file": "src/data/scenes.ts",
        "line": 411
      }
    ]
  },
  {
    "id": "road-goblin-commander",
    "faction": "goblin",
    "at": "commander",
    "monster": "goblin_colossus",
    "motif": "hordeHorn",
    "name": "The Hordefather",
    "cue": "A brass warhorn lifts on its red leather sling.",
    "roster": [
      [
        "goblin_colossus",
        1
      ]
    ],
    "caption": "the Hordefather himself comes to end the road.",
    "archiveSites": [
      {
        "file": "src/data/scenes.ts",
        "line": 428
      }
    ]
  },
  {
    "id": "road-undead-26",
    "faction": "undead",
    "at": 26,
    "name": "Barrow dead · Rimed quiver",
    "monster": "skeleton_archer",
    "motif": "rimeQuiver",
    "cue": "Ice-blue fletchings fan out from a bone quiver.",
    "roster": [
      [
        "skeleton_archer",
        2
      ],
      [
        "gloomling",
        3
      ]
    ],
    "caption": "the barrow-cold is closing in…"
  },
  {
    "id": "road-undead-54",
    "faction": "undead",
    "at": 54,
    "name": "Barrow dead · Gravemaker’s spade",
    "monster": "barrow_gravemaker",
    "motif": "graveSpade",
    "cue": "A broad grave spade rises with clods falling from its blade.",
    "roster": [
      [
        "barrow_gravemaker",
        1
      ],
      [
        "zombie",
        5
      ],
      [
        "skeleton_archer",
        2
      ]
    ],
    "caption": "they just keep rising."
  },
  {
    "id": "road-undead-commander",
    "faction": "undead",
    "at": "commander",
    "monster": "grave_colossus",
    "motif": "graveKnell",
    "name": "The Gravefather",
    "cue": "The carried funeral bell rocks around a free-swinging clapper.",
    "roster": [
      [
        "grave_colossus",
        1
      ]
    ],
    "caption": "the Gravefather himself comes to bury the road."
  },
  {
    "id": "road-beastkin-26",
    "faction": "beastkin",
    "at": 26,
    "name": "Horned Tribes · The impalers",
    "monster": "beastkin_impaler",
    "motif": "spearTassel",
    "cue": "A weighty spear butt stamps down and its dyed horsehair whips back.",
    "roster": [
      [
        "beastkin_impaler",
        2
      ],
      [
        "beastkin_chaser",
        2
      ]
    ],
    "caption": "drums. Drums under the hills…"
  },
  {
    "id": "road-beastkin-54",
    "faction": "beastkin",
    "at": 54,
    "name": "Horned Tribes · The horncaller",
    "monster": "beastkin_horncaller",
    "motif": "spiralHorn",
    "cue": "A tightly curled ram’s horn rolls up from the horncaller’s flank.",
    "roster": [
      [
        "beastkin_horncaller",
        1
      ],
      [
        "beastkin_chaser",
        3
      ],
      [
        "beastkin_impaler",
        2
      ]
    ],
    "caption": "the herd does not tire."
  },
  {
    "id": "road-beastkin-commander",
    "faction": "beastkin",
    "at": "commander",
    "monster": "herd_colossus",
    "motif": "herdStandard",
    "name": "The Herdfather",
    "cue": "A split hide standard unfurls between the tines of an antler rack.",
    "roster": [
      [
        "herd_colossus",
        1
      ]
    ],
    "caption": "the Herdfather himself comes to trample the road."
  },
  {
    "id": "road-demon-26",
    "faction": "demon",
    "at": 26,
    "name": "Pit host · Hellhound breath",
    "monster": "hellhound",
    "motif": "sootBreath",
    "cue": "Twin nostrils vent ragged streams of soot and cooling sparks.",
    "roster": [
      [
        "hellhound",
        2
      ],
      [
        "ash_whelp",
        3
      ]
    ],
    "caption": "the air tastes of cinders…"
  },
  {
    "id": "road-demon-54",
    "faction": "demon",
    "at": 54,
    "name": "Pit host · Furnace ribs",
    "monster": "cinder_fiend",
    "motif": "furnaceRibs",
    "cue": "Black ribs spread over a bright coal seam, then close as the bellows cool.",
    "roster": [
      [
        "cinder_fiend",
        2
      ],
      [
        "ash_whelp",
        5
      ],
      [
        "hellhound",
        1
      ]
    ],
    "caption": "the burning does not end."
  },
  {
    "id": "road-demon-commander",
    "faction": "demon",
    "at": "commander",
    "monster": "pyre_colossus",
    "motif": "pyreThurible",
    "name": "The Pyrefather",
    "cue": "The chained censer swings across the chest with a red coal visible through its grate.",
    "roster": [
      [
        "pyre_colossus",
        1
      ]
    ],
    "caption": "the Pyrefather himself comes to burn the road."
  },
  {
    "id": "road-carven-26",
    "faction": "carven",
    "at": 26,
    "name": "Walking harvest · The lantern sowers",
    "monster": "lantern_sower",
    "motif": "sowerLamp",
    "cue": "A hooded seed lantern swings from its hook and shines through punched slits.",
    "roster": [
      [
        "lantern_sower",
        2
      ],
      [
        "gourdling",
        3
      ]
    ],
    "caption": "lantern-light where no lantern should be…"
  },
  {
    "id": "road-carven-54",
    "faction": "carven",
    "at": 54,
    "name": "Walking harvest · The tithe",
    "monster": "tithe_gourd",
    "motif": "titheScales",
    "cue": "Two laden weighing pans rock on a crooked yoke.",
    "roster": [
      [
        "tithe_gourd",
        2
      ],
      [
        "gourdling",
        5
      ],
      [
        "lantern_sower",
        1
      ]
    ],
    "caption": "the harvest does not end."
  },
  {
    "id": "road-carven-commander",
    "faction": "carven",
    "at": "commander",
    "monster": "carven_colossus",
    "motif": "wickerBeacon",
    "name": "The Harvestfather",
    "cue": "Wicker shutters ease apart to reveal the golden heart of the tithing lantern.",
    "roster": [
      [
        "carven_colossus",
        1
      ]
    ],
    "caption": "the Harvestfather himself comes to glean the road."
  },
  {
    "id": "road-chitin-26",
    "faction": "chitin",
    "at": 26,
    "name": "The Seethe · Lancer barbs",
    "monster": "chitin_lancer",
    "motif": "lancerBarbs",
    "cue": "Overlapping ivory barbs telescope from a segmented forelimb.",
    "roster": [
      [
        "chitin_lancer",
        2
      ],
      [
        "chitin_drone",
        3
      ]
    ],
    "caption": "the ground itself is crawling…"
  },
  {
    "id": "road-chitin-54",
    "faction": "chitin",
    "at": 54,
    "name": "The Seethe · Spitter sacs",
    "monster": "chitin_spitter",
    "motif": "venomBladders",
    "cue": "Two translucent olive sacs swell against the spitter’s throat.",
    "roster": [
      [
        "chitin_lancer",
        2
      ],
      [
        "chitin_spitter",
        2
      ],
      [
        "chitin_drone",
        4
      ]
    ],
    "caption": "the Seethe does not thin."
  },
  {
    "id": "road-chitin-commander",
    "faction": "chitin",
    "at": "commander",
    "monster": "chitin_colossus",
    "motif": "shrillCase",
    "name": "The Swarmfather",
    "cue": "Paired shell covers part to expose the vibrating amber ridges of the shrill case.",
    "roster": [
      [
        "chitin_colossus",
        1
      ]
    ],
    "caption": "the Swarmfather himself comes to strip the road."
  },
  {
    "id": "road-gnoll-26",
    "faction": "gnoll",
    "at": 26,
    "name": "Laughing packs · Longshot sights",
    "monster": "gnoll_longshot",
    "motif": "longshotSight",
    "cue": "A notched bow tilts into the light and a brass sight glints above its grip.",
    "roster": [
      [
        "gnoll_longshot",
        2
      ],
      [
        "gnoll_prowler",
        2
      ]
    ],
    "caption": "eyes at the firelight’s edge…"
  },
  {
    "id": "road-gnoll-54",
    "faction": "gnoll",
    "at": 54,
    "name": "Laughing packs · The butchers",
    "monster": "gnoll_butcher",
    "motif": "butcherSteel",
    "cue": "A square, chipped cleaver rocks against a bone sharpening steel.",
    "roster": [
      [
        "gnoll_butcher",
        1
      ],
      [
        "gnoll_prowler",
        4
      ],
      [
        "gnoll_longshot",
        2
      ]
    ],
    "caption": "the laughter never stops."
  },
  {
    "id": "road-gnoll-commander",
    "faction": "gnoll",
    "at": "commander",
    "monster": "gnoll_colossus",
    "motif": "howlingHide",
    "name": "The Packfather",
    "cue": "A spotted trophy pelt lifts, its pale jaw opening beneath the snout.",
    "roster": [
      [
        "gnoll_colossus",
        1
      ]
    ],
    "caption": "the Packfather himself comes to pick the road clean."
  }
];

function record({ id, faction, at, name, caption, monster, motif, cue, roster, archiveSites, before }) {
  const { makeSimWorld, seedGlobalRandom } = window.familyReview;
  const check = (ok, reason) => { if (!ok) throw Error(id+' '+reason); };
  const seed=49231, restore=seedGlobalRandom(seed);
  const ink=document.getElementById('game').getContext('2d'), text=ink.fillText;
  try {
    const w=makeSimWorld('warrior',seed), p=w.player, r=__game.renderer;
    w.account.ledger[window.roadReview.roadFactionKey(faction)]=1;
    check(window.roadReview.beginRoad(w,'prologue'),'missing road');
    const sc=w.scene, boss=at==='commander', kind=boss?'reckoning':'assault';
    const find=k=>sc.def.stages.findIndex(s=>s.kind===k);
    const spec=sc.def.stages[find(kind)], assault=sc.def.stages[find('assault')];
    sc.stageIx=find('assault');sc.begun=false;p.invulnerable=true;sc.fadeTarget=0;w.screenFade=0;
    const seen=[],painted=new Set(), say=w.text.bind(w);
    w.text=(...a)=>{seen.push(a[1]);a[7]??=0;return say(...a);};
    ink.fillText=function(word,...args){painted.add(word);return text.call(this,word,...args);};
    __game.settings().floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    r.worldOnly=false;r.directorCinematic=false;
    const dt=1/60,birth=24,cam=window.pairedCombat.camera(w,r,before,480,300,false);
    const ai=()=>{for(const b of [...w.actors])if(b!==p&&!b.dead)window.popupBatch.updateAI(b,w,dt);};
    const tick=()=>{ai();w.update(dt);};
    // Earlier cohorts remain in the same encounter when the specialist arrives.
    tick();
    for(const row of assault.rows.filter(row=>row.at>0&&row.at<(boss?55:at))){
      sc.stageT=row.at-dt/2;tick();
    }
    const previous=new Set(w.actors.map(b=>b.id));
    w.texts.length=0;seen.length=0;
    if(!boss)sc.stageT=at-(birth+.5)*dt;
    const tiles=[],frames=[],marks=[],pairing={camera:[],entries:[]},spent=new Set(),flashes=new Set();
    const dist=b=>Math.hypot(p.pos.x-b.pos.x,p.pos.y-b.pos.y);
    const visible=b=>p.tier===b.tier&&dist(b)<=230&&w.lineOfSight(p.pos,b.pos,p.tier,b.tier);
    const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
    const mark=(label,t)=>marks.push({label,seconds:t/60});
    const expected=roster.find(row=>row[0]===monster)[1];
    let lead,members=[],reveal,original,networked=false,castAt,crestSeen=false;
    function observe(){
      for(const f of w.flashes){
        if(f.fx!=='world:'+motif||flashes.has(f))continue;
        const b=boss?lead.partActors?.find(b=>b.defId===spec.arrival.part&&b.id===f.arrivalActorId):members.find(b=>b.id===f.arrivalActorId);
        check(b&&!spent.has(b.id)&&!b.dead&&b.tier===f.recoveryCueTier,'duplicate or orphan cue');
        check(Math.hypot(b.pos.x-f.pos.x,b.pos.y-f.pos.y)<18,'cue missed actor');
        spent.add(b.id);flashes.add(f);
        if(boss||b===lead)networked=window.roadReview.roadSnapshot(w,1).flashes.some(x=>x.fx===f.fx&&x.arrivalActorId===b.id);
      }
    }
    for(let i=0;i<520;i++){
      if(boss&&i===birth){sc.stageIx=find(kind);sc.begun=false;sc.stageT=0;}
      if(lead&&!boss&&i>birth+9&&dist(lead)>100)w.moveActor(p,lead.pos.x-p.pos.x,lead.pos.y-p.pos.y,dt);
      ai();
      if(lead&&!boss&&reveal===undefined&&visible(lead)){reveal=i;mark('Specialist within sight',i);}
      w.update(dt);
      if(i===birth){
        const fresh=w.actors.filter(b=>b.eventKey===sc.eventKey&&!previous.has(b.id));
        check(JSON.stringify(fresh.map(b=>b.defId).sort())===JSON.stringify(roster.flatMap(([d,n])=>Array(n).fill(d)).sort()),'wrong formation '+fresh.map(b=>b.defId));
        pairing.entries=fresh.map(b=>[b.defId,Math.round(b.pos.x),Math.round(b.pos.y)]);
        members=fresh.filter(b=>b.defId===monster);lead=[...members].sort((a,b)=>dist(a)-dist(b))[0];
        mark(boss?'Commander takes the field':at+'-second formation fields',i);
        if(boss){check(sc.mark?.id===lead.id&&lead.aiPost,'missing commander post');
          reveal=i;mark('Commander marked',i);}
      }
      if(lead&&!before)observe();
      if(boss&&lead){
        if(!before&&i<=birth+6){
          const point=window.roadReview.pointers(w).find(x=>x.id==='scene_mark');
          if(point?.crest?.motif===motif&&point.crest.age>0)crestSeen=true;
        }
        if(lead.casting&&castAt===undefined){
          check(lead.casting.inst.def.id===spec.verb&&sc.stageT>=spec.graceSec,'premature or incorrect muster');
          castAt=i;mark('Real cast begins',i);
        }
      }
      if(i%3===0){
        const since=reveal===undefined?-400:i-reveal;
        const pan=lead?smooth((i-birth-(boss?12:10))/(boss?41:36)):0;
        const wide=Math.max(435,caption.length*11.8);
        const zoom=smooth((since-(boss?10:-3))/(boss?46:32));
        const near=lead?(boss?lead.radius*5.7:Math.max(125,lead.radius*7.4)):wide;
        const span=wide+(near-wide)*zoom;
        const focus={x:p.pos.x+(lead?lead.pos.x-p.pos.x:0)*pan,y:p.pos.y-20+(lead?lead.pos.y-p.pos.y+20:0)*pan};
        pairing.camera.push([i,Math.round(focus.x),Math.round(focus.y),Math.round(span)]);
        function render(point,extent,zoomValue){
          const reset=seedGlobalRandom(61100+i),barAt=sc.barAt;
          try{sc.barAt='top';r.setBaseZoom(zoomValue);return cam.render(point,extent);}
          finally{sc.barAt=barAt;reset();}
        }
        const tile=render(focus,span,Math.min(3,650/span));tiles.push({tick:i,tile});
        if(before&&i===birth+9){
          check(seen.includes(caption)&&painted.has(caption),'original caption never painted '+seen.slice(-4));
          original=cam.still('Original combat call',caption,tile);
        }
        if(!before){
          if(boss&&i===birth+9){
            // Film the native edge indicator at its actual HUD location.
            const reset=seedGlobalRandom(72300+i);
            try{
              r.directorFocus=p.pos;r.setBaseZoom(2.5);r.render(w);
              const game=ink.canvas, point=r.toScreen(lead.pos),cfg=window.roadReview.pointerStyle;
              check(point.x < -cfg.onScreenSlack || point.x>game.width+cfg.onScreenSlack || point.y < -cfg.onScreenSlack || point.y>game.height+cfg.onScreenSlack,'commander should be off-screen');
              const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
              const {x:cx,y:cy}=r.attentionAnchor(point,true);
              const tile=document.createElement('canvas');tile.width=480;tile.height=300;
              tile.getContext('2d').drawImage(game,clamp(cx-120,0,game.width-240),clamp(cy-75,0,game.height-150),240,150,0,0,480,300);
              frames.push(cam.still('Screen-edge marker','The live compass points toward the commander using its equipment silhouette.',tile));
            }finally{reset();}
          }
          if(i===birth+9)frames.push(cam.still('The road','The formation enters the road.',tile));
          if(since>=(boss?48:15)&&since<(boss?51:18))frames.push(cam.still('First sight',cue,tile));
          if(since>=(boss?63:30)&&since<(boss?66:33)){
            const focus=boss?lead.pos:{x:(lead.pos.x+p.pos.x)/2,y:(lead.pos.y+p.pos.y)/2};
            frames.push(cam.still('Combat scale',cue,render(focus,440,1.2)));}
          if(since>=(boss?78:42)&&since<(boss?81:45))frames.push(cam.still('In motion',cue,tile));
          if(since>=(boss?102:63)&&since<(boss?105:66))frames.push(cam.still('Settling',cue,tile));
          if(since>=(boss?143:94)&&since<(boss?146:97))frames.push(cam.still(boss?'Cast wind-up':'In combat',boss?'The arrival has settled and the real cast begins.':'The specialist rejoins its cohort.',tile));
        }
      }
      if(reveal!==undefined&&i-reveal>=(boss?150:102))break;
    }
    check(reveal!==undefined&&lead&&sc.def.stages[sc.stageIx].kind===kind,'encounter did not reach sight');
    check(seen.includes(caption)===before&&painted.has(caption)===before,'caption state');
    if(boss)check(castAt!==undefined&&seen.includes(lead.name)===before,'commander entrance or cast');
    if(!before){
      check(networked&&frames.length===(boss?7:6)&&(!boss||crestSeen),'missing snapshot, frame or pointer '+JSON.stringify([networked,frames.length,crestSeen]));
      for(const b of members)if(!boss&&!spent.has(b.id)){
        p.pos=w.findFreeSpot({x:b.pos.x-b.radius-p.radius-5,y:b.pos.y},p.radius,p.tier);
        for(let j=0;j<9&&!spent.has(b.id);j++){tick();observe();}
      }
      check(spent.size===expected&&!w.flashes.some(f=>f.fx==='world:'+motif&&(boss||f.arrivalActorId===lead.id)),'release/formation mismatch');
      if(at===54){
        const old=new Set(w.actors.map(b=>b.id));sc.stageT=sc.state.lastPour+assault.repeatLastEvery;tick();
        const next=w.actors.filter(b=>b.eventKey===sc.eventKey&&!old.has(b.id));
        check(next.length===roster.reduce((n,row)=>n+row[1],0)&&next.every(b=>!sc.approaches?.has(b.id)),'repeat replayed the entrance or lost enemies');
      }
    }
    const motion=cam.pack(tiles,marks);
    return before?{id,original,motion,pairing,paired:true}:{id,name,
      previousCaption:caption,archiveOwner:boss&&faction!=='goblin'?undefined:faction,archiveSites,
      note:cue+' '+(boss?'The same heraldry marks the commander off-screen during the approach.':'The specialist carries the cue as it first comes into sight.'),
      frames,defaultFrame:frames.findIndex(f=>f.title==='In motion'),motion,pairing,paired:true};
  }finally{ink.fillText=text;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=filter?rows.filter(row=>filter.includes(row.id)):rows;
  if(!selected.length)throw Error('No matching road muster');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--road-musters-before'),selected,record);
};
