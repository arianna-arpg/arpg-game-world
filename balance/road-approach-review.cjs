// The old and current prologues field the same enemies on their own road. Record
// both the director's original call and the first actual visible approach.
const batch=require('./combat-popup-batch.cjs'),phase=require('./warlord-phase-review.cjs');
exports.buildPlugins=phase.buildPlugins;
exports.entry=phase.entry+`
import { sceneBegin as beginRoad } from './engine/scenes';
import { tutorialFactionKey as roadFactionKey } from './data/commanders';
import {serializeSnapshot as roadSnapshot} from './net/snapshot';
window.roadReview={beginRoad,roadFactionKey,roadSnapshot};`;
const rows=[
  {
    "id": "road-goblin-scout",
    "faction": "goblin",
    "stage": "scout",
    "name": "Goblinkin · first scout",
    "caption": "a goblin skulks out of the grass…",
    "monster": "goblin_skirmisher",
    "motif": "rushKnife",
    "count": 1,
    "cue": "A nicked knife sweeps through the rushes at the skirmisher’s shoulder. The cut tips flick outward.",
    "archiveSites": [
      {
        "file": "src/data/scenes.ts",
        "line": 397
      }
    ]
  },
  {
    "id": "road-goblin-wave",
    "faction": "goblin",
    "stage": "wave",
    "name": "Goblinkin · split pennons",
    "caption": "more of them, hold the road!",
    "monster": "goblin_skirmisher",
    "motif": "raidPennons",
    "count": 4,
    "cue": "Two notched strips of raid cloth unfurl behind the advancing skirmishers.",
    "archiveSites": [
      {
        "file": "src/data/scenes.ts",
        "line": 407
      }
    ]
  },
  {
    "id": "road-undead-scout",
    "faction": "undead",
    "stage": "scout",
    "name": "The unnumbered dead · first scout",
    "caption": "something risen drags itself from the ditch…",
    "monster": "zombie",
    "motif": "ditchShroud",
    "count": 1,
    "cue": "A damp strip of burial linen peels from the scout’s shoulders."
  },
  {
    "id": "road-undead-wave",
    "faction": "undead",
    "stage": "wave",
    "name": "The unnumbered dead · grave chains",
    "caption": "the ditch-dead are rising, hold the road!",
    "monster": "zombie",
    "motif": "graveChains",
    "count": 4,
    "cue": "Half-broken burial chains swing from the walkers’ wrists and trail their advance."
  },
  {
    "id": "road-beastkin-scout",
    "faction": "beastkin",
    "stage": "scout",
    "name": "The Horned Tribes · first scout",
    "caption": "a horned shape breaks from the treeline…",
    "monster": "beastkin_chaser",
    "motif": "briarTangle",
    "count": 1,
    "cue": "A thorn branch catches across the horn tips, flexes, then sheds its leaves."
  },
  {
    "id": "road-beastkin-wave",
    "faction": "beastkin",
    "stage": "wave",
    "name": "The Horned Tribes · hide drums",
    "caption": "the Horned Tribes are driving the road, hold!",
    "monster": "beastkin_chaser",
    "motif": "hideDrums",
    "count": 2,
    "cue": "Hide drumheads rebound against their lashings on the runners’ flanks."
  },
  {
    "id": "road-demon-scout",
    "faction": "demon",
    "stage": "scout",
    "name": "The pit host · first scout",
    "caption": "something small and burning claws out of the dark…",
    "monster": "imp",
    "motif": "impBellows",
    "count": 1,
    "cue": "Two ember-lit wing membranes stretch outward along black finger bones."
  },
  {
    "id": "road-demon-wave",
    "faction": "demon",
    "stage": "wave",
    "name": "The pit host · cinder paws",
    "caption": "the pit is spilling, hold the road!",
    "monster": "ash_whelp",
    "motif": "cinderPaws",
    "count": 4,
    "cue": "The whelps’ paired forepaws glow with ember cracks. Flecks of ash stream backward as the paws cool."
  },
  {
    "id": "road-carven-scout",
    "faction": "carven",
    "stage": "scout",
    "name": "The walking harvest · first scout",
    "caption": "something grins in the field-rows…",
    "monster": "gourdling",
    "motif": "lanternGrin",
    "count": 1,
    "cue": "Narrow eye cuts and a crooked smile kindle across the scout’s rind."
  },
  {
    "id": "road-carven-wave",
    "faction": "carven",
    "stage": "wave",
    "name": "The walking harvest · harvest sheaves",
    "caption": "the field-rows are walking, hold the road!",
    "monster": "gourdling",
    "motif": "harvestSheaves",
    "count": 4,
    "cue": "Bound sheaves bounce at the gourdlings’ sides and loose straw slips backward."
  },
  {
    "id": "road-chitin-scout",
    "faction": "chitin",
    "stage": "scout",
    "name": "The Seethe · first scout",
    "caption": "something clicks low in the grass…",
    "monster": "chitin_skimmer",
    "motif": "tappingPalps",
    "count": 1,
    "cue": "Two feelers hinge forward and tap in succession beside the skimmer’s head."
  },
  {
    "id": "road-chitin-wave",
    "faction": "chitin",
    "stage": "wave",
    "name": "The Seethe · carapace fans",
    "caption": "the Seethe is boiling up, hold the road!",
    "monster": "chitin_drone",
    "motif": "carapaceFans",
    "count": 4,
    "cue": "Paired shell plates flare open over ridged amber membranes, then fold shut."
  },
  {
    "id": "road-gnoll-scout",
    "faction": "gnoll",
    "stage": "scout",
    "name": "The laughing packs · first scout",
    "caption": "laughter, low and wrong, out in the dark…",
    "monster": "gnoll_prowler",
    "motif": "scentMuzzle",
    "count": 1,
    "cue": "A dark nose lifts and its long spotted whiskers sweep the air."
  },
  {
    "id": "road-gnoll-wave",
    "faction": "gnoll",
    "stage": "wave",
    "name": "The laughing packs · bone rattles",
    "caption": "the packs have your scent, hold the road!",
    "monster": "gnoll_prowler",
    "motif": "boneRattles",
    "count": 3,
    "cue": "Unequal bones on a hide thong swing together and knock apart as the pack arrives."
  }
];
function record({id,faction,stage,monster,count,motif,name,caption,cue,archiveSites,before}){
  const {makeSimWorld,seedGlobalRandom,SKILLS,makeSkillInstance}=window.familyReview;
  const check=(v,why)=>{if(!v)throw Error(id+' '+why);};
  const seed=49231,restore=seedGlobalRandom(seed),ink=document.getElementById('game').getContext('2d'),text=ink.fillText;
  try{
    const w=makeSimWorld('warrior',seed),p=w.player,r=__game.renderer;
    w.account.ledger[window.roadReview.roadFactionKey(faction)]=1;
    check(window.roadReview.beginRoad(w,'prologue'),'road did not start');
    const sc=w.scene,kind=stage==='scout'?'clash':'assault';
    const find=k=>sc.def.stages.findIndex(s=>s.kind===k);
    sc.stageIx=find('drill');sc.begun=false;p.invulnerable=true;
    sc.fadeTarget=0;w.screenFade=0;
    const seen=[],painted=new Set(),say=w.text.bind(w);
    w.text=(...args)=>{seen.push(args[1]);args[7]??=0;return say(...args);};
    ink.fillText=function(word,...args){painted.add(word);return text.call(this,word,...args);};
    __game.settings().floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    r.worldOnly=false;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),tiles=[],frames=[],marks=[],pairing={camera:[],entries:[]};
    const dt=1/60,birth=24,initial={...p.pos},smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
    const marker=(label,i)=>marks.push({label,seconds:i/60});
    const distance=b=>Math.hypot(p.pos.x-b.pos.x,p.pos.y-b.pos.y);
    const visible=b=>b.tier===p.tier&&distance(b)<=230&&w.lineOfSight(p.pos,b.pos,p.tier,b.tier);
    const fx='world:'+motif;
    const casts=new Set(),sites=new Set();let bodies=[],lead,seenAt,original,netSeen=false,leadCue;
    function observe(){
      for(const f of w.flashes){
        if(f.fx!==fx||casts.has(f))continue;
        const body=bodies.find(b=>b.id===f.arrivalActorId);
        check(body&&!sites.has(body.id)&&!body.dead&&f.recoveryCueTier===body.tier,'repeated or unowned appearance');
        check(Math.hypot(f.pos.x-body.pos.x,f.pos.y-body.pos.y)<12,'appearance missed its bearer');
        casts.add(f);sites.add(body.id);if(body===lead)leadCue=f;
      }
    }
    const ai=()=>{for(const b of [...w.actors])if(b!==p&&!b.dead)window.popupBatch.updateAI(b,w,dt);};
    for(let i=0;i<=410;i++){
      if(i===birth){sc.stageIx=find(kind);sc.begun=false;sc.stageT=0;sc.prompt=null;sc.bar=null;}
      if(lead&&i>birth+10){
        const dx=lead.pos.x-p.pos.x,dy=lead.pos.y-p.pos.y;
        if(distance(lead)>114)w.moveActor(p,dx,dy,dt);
        else if(faction==='beastkin'&&seenAt!==undefined&&i-seenAt<63)w.moveActor(p,-dy-dx*.5,dx-dy*.5,dt);
      }
      ai();
      if(lead&&seenAt===undefined&&visible(lead)){seenAt=i;marker('First clear approach',i);}
      w.update(dt);
      if(i===birth){
        bodies=w.actors.filter(b=>b.eventKey===sc.eventKey&&!b.dead);
        check(bodies.length===count&&bodies.every(b=>b.defId===monster),'wrong fielded enemies '+bodies.map(b=>b.defId));
        lead=[...bodies].sort((a,b)=>distance(a)-distance(b))[0];
        check(lead&&!bodies.some(visible),'fielded within reveal range; expected a distant arrival');
        for(const b of bodies)pairing.entries.push([b.defId,Math.round(b.pos.x),Math.round(b.pos.y)]);
        marker(stage==='scout'?'Scout enters the road':'First wave fields '+count,i);
      }
      if(!before&&bodies.length){observe();
        if(!netSeen&&leadCue){const snap=window.roadReview.roadSnapshot(w,1);
          netSeen=snap.flashes.some(f=>f.fx===fx&&f.arrivalActorId===lead.id&&f.recoveryCueTier===lead.tier);}
        if(seenAt===undefined)check(!leadCue,'the approach showed early');
      }
      if(i%3===0){
        const since=seenAt===undefined?-200:i-seenAt;
        const wide=Math.max(395,caption.length*11.6),follow=lead?smooth((i-birth-11)/34):0;
        const zoom=smooth((since+5)/30),near=lead?Math.max(118,lead.radius*7.2):160;
        const span=wide+(near-wide)*zoom;
        const focus={x:p.pos.x+(lead?lead.pos.x-p.pos.x:0)*follow,y:p.pos.y-19+(lead?lead.pos.y-p.pos.y+17:0)*follow};
        pairing.camera.push([i,Math.round(focus.x),Math.round(focus.y),Math.round(span)]);
        const back=seedGlobalRandom(61100+i);let tile;
        const barAt=sc.barAt;
        // Keep the real teaching objective at the top of both comparison views.
        try{sc.barAt='top';r.setBaseZoom(Math.min(3,650/span));tile=cam.render(focus,span);}finally{sc.barAt=barAt;back();}
        tiles.push({tick:i,tile});
        if(before&&i===birth+9){
          check(w.texts.some(t=>t.text===caption)&&painted.has(caption),'original call never painted '+seen.slice(-5));
          original=cam.still('Original combat call',caption,tile);
        }
        if(!before){
          if(i===birth+9)frames.push(cam.still('The road','The hero’s view when the director fields the encounter.',tile));
          if(since>=9&&since<12)frames.push(cam.still('First sight',cue,tile));
          if(since>=27&&since<30){const reset=seedGlobalRandom(76200+i),barAt=sc.barAt;try{sc.barAt='top';r.setBaseZoom(1.2);
            frames.push(cam.still('Combat scale',cue,cam.render({x:(p.pos.x+lead.pos.x)/2,y:(p.pos.y+lead.pos.y)/2},430)));}finally{sc.barAt=barAt;reset();}}
          if(since>=37&&since<40)frames.push(cam.still('Approaching',cue,tile));
          if(since>=60&&since<63)frames.push(cam.still('In motion',cue,tile));
          if(since>=93&&since<96)frames.push(cam.still('In combat','The cue has settled. The same creature continues down the road.',tile));
        }
      }
      if(seenAt!==undefined&&i>=seenAt+99)break;
    }
    check(seenAt>birth&&seen.includes(caption)===before,'trigger or call mismatch '+JSON.stringify([seenAt,lead?.pos,p.pos,sc.stageIx]));
    check(sc.def.stages[sc.stageIx].kind===kind,'scene advanced unexpectedly');
    if(!before){
      check(leadCue&&netSeen&&!w.flashes.includes(leadCue)&&!painted.has(caption),'sight cue, guest snapshot, release or caption mismatch '+JSON.stringify([!!leadCue,netSeen]));
      // Meet the remainder of a dispersed formation. Each body may spend its
      // own cue once, even if the hero moves out of range and returns.
      for(const b of bodies){
        if(sites.has(b.id))continue;
        p.pos=w.findFreeSpot({x:b.pos.x-b.radius-p.radius-6,y:b.pos.y},p.radius,p.tier);
        for(let i=0;i<6&&!sites.has(b.id);i++){ai();w.update(dt);observe();}
      }
      check(sites.size===count,'a member of the wave never announced its approach');
      p.pos={...initial};for(let i=0;i<8;i++){ai();w.update(dt);observe();}
      p.pos=w.findFreeSpot({x:lead.pos.x-lead.radius-p.radius-2,y:lead.pos.y},p.radius,p.tier);
      const hp=lead.life;for(let j=0;j<6&&lead.life===hp;j++)w.resolveHit(p,makeSkillInstance(SKILLS.cleave,1),lead,1,0,{physical:28},true);
      check(lead.dead||lead.life<hp,'combat contact absent');
      for(let i=0;i<12;i++){ai();w.update(dt);observe();}
      check(casts.size===count&&frames.length===6,'duplicate approach or missing film plates');
    }else check(original,'no original frame');
    const motion=cam.pack(tiles,marks);
    return before?{id,original,motion,pairing,paired:true}:{id,name,previousCaption:caption,archiveOwner:faction,archiveSites,
      note:cue+' The cue plays once as each living enemy comes into view of the party.',frames,defaultFrame:frames.findIndex(f=>f.title==='Approaching'),motion,pairing,paired:true};
  }finally{ink.fillText=text;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const filter=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=filter?rows.filter(x=>filter.includes(x.id)):rows;
  if(!selected.length)throw Error('No matching road encounter');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--road-approaches-before'),selected,record);
};
