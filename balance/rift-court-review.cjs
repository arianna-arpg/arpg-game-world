// Time-aligned native captures of the Court and Mirror Rift combat transitions.
const batch = require('./combat-popup-batch.cjs');
const prior = require('./reinforcement-review.cjs');
exports.buildPlugins = prior.buildPlugins;
exports.entry = prior.entry + `
import {allEncounterSpecs} from './packages/registry';
window.reviewRiftDef = id => allEncounterSpecs().find(def => def.id === id);`;
const cases = [
  {
    "id": "rift-ashkarra-deepen",
    "name": "Ashkarra · the tear deepens",
    "defId": "breach",
    "lord": "ashkarra",
    "phase": "deepen",
    "caption": "The tear deepens, and Ashkarra presses against the skin!",
    "line": 85,
    "src": 9229,
    "cue": "A rose of cinders opens at the crown. Its blackened petals part around a molten heart.",
    "fx": "roseThreshold"
  },
  {
    "id": "rift-ashkarra-collapse",
    "name": "Ashkarra · the veil collapses",
    "defId": "breach",
    "lord": "ashkarra",
    "phase": "collapse",
    "caption": "Breach Collapsing",
    "line": 204,
    "src": 9291,
    "cue": "Banks of scorched petals curl into embers along the receding edge.",
    "fx": "roseRecoil"
  },
  {
    "id": "rift-thulvane-deepen",
    "name": "Thulvane · the tear deepens",
    "defId": "breach",
    "lord": "thulvane",
    "phase": "deepen",
    "caption": "The tear deepens, and the cold on the far side leans in!",
    "line": 108,
    "src": 9229,
    "cue": "A branching frost fracture races outward and grows faceted ice along its forks.",
    "fx": "rimeThreshold"
  },
  {
    "id": "rift-thulvane-collapse",
    "name": "Thulvane · the veil collapses",
    "defId": "breach",
    "lord": "thulvane",
    "phase": "collapse",
    "caption": "Breach Collapsing",
    "line": 204,
    "src": 9291,
    "cue": "Thin shelves of blue ice shear along the rim and fall inward.",
    "fx": "rimeRecoil"
  },
  {
    "id": "rift-vexira-deepen",
    "name": "Vexira · the tear deepens",
    "defId": "breach",
    "lord": "vexira",
    "phase": "deepen",
    "caption": "The tear deepens, and Vexira arcs across the gap!",
    "line": 131,
    "src": 9229,
    "cue": "Copper contacts lift on either side of the crown and a branching arc bridges the gap.",
    "fx": "arcThreshold"
  },
  {
    "id": "rift-vexira-collapse",
    "name": "Vexira · the veil collapses",
    "defId": "breach",
    "lord": "vexira",
    "phase": "collapse",
    "caption": "Breach Collapsing",
    "line": 204,
    "src": 9291,
    "cue": "Pairs of contacts lose their connection as their span is drawn back into the tear.",
    "fx": "arcRecoil"
  },
  {
    "id": "rift-nulgrave-deepen",
    "name": "Nulgrave · the tear deepens",
    "defId": "breach",
    "lord": "nulgrave",
    "phase": "deepen",
    "caption": "The tear deepens, and something behind the skin begins to chew!",
    "line": 159,
    "src": 9229,
    "cue": "Fleshy lips pull the seam open. Curved teeth emerge inside the aperture.",
    "fx": "hungerThreshold"
  },
  {
    "id": "rift-nulgrave-collapse",
    "name": "Nulgrave · the veil collapses",
    "defId": "breach",
    "lord": "nulgrave",
    "phase": "collapse",
    "caption": "Breach Collapsing",
    "line": 204,
    "src": 9291,
    "cue": "Opposing ranks of enamel teeth fold down over the contracting seam.",
    "fx": "hungerRecoil"
  },
  {
    "id": "rift-breach-spent",
    "name": "Breach · the last kill-fed second",
    "phase": "wane",
    "lord": "ashkarra",
    "defId": "breach",
    "caption": "The tear is spent; nothing holds it open now.",
    "line": 181,
    "src": 9459,
    "cue": "Feeding tendrils unravel from the crown. Their last bright beads run out and the severed ends darken.",
    "fx": "veilSpent"
  },
  {
    "id": "rift-mirror-spent",
    "name": "Mirror Rift · the glass clouds",
    "phase": "wane",
    "defId": "mirror_rift",
    "caption": "The glass clouds; the rift forgets how to stay.",
    "line": 50,
    "src": 9459,
    "cue": "Silver tarnish creeps across a faceted pane. Its bright reflection dwindles to a sliver.",
    "fx": "mirrorSpent"
  },
  {
    "id": "rift-mirror-echo",
    "name": "Mirror Rift · a stolen reflection",
    "phase": "echo",
    "defId": "mirror_rift",
    "caption": "…it wears your face.",
    "line": 70,
    "src": 9171,
    "cue": "Silvered facets turn edge-on around the newly formed double, framing the silhouette copied from the hero.",
    "fx": "echoFacets"
  }
];
function encounter({id,name,defId,lord,phase,caption,line,src,cue,fx,before}) {
  const {makeSimWorld,seedGlobalRandom} = window.familyReview;
  const restore = seedGlobalRandom(4321), settings = __game.settings();
  const floats=settings.floatKinds, falter=settings.statusFalter;
  const ink=document.getElementById('game').getContext('2d'), nativeText=ink.fillText;
  const check=(ok,msg)=>{if(!ok) throw Error(id+' '+msg);};
  try {
    const w=makeSimWorld('warrior',4321), p=w.player, r=__game.renderer;
    w.loadZone('crossroads');p.invulnerable=true;w.actors=[p];w.encounters=[];
    const center=window.pairedCombat.clearing(w,p,145);
    p.pos={x:center.x-84,y:center.y+17};
    const def=window.reviewRiftDef(defId),scale=def.scales[0];
    const e={def,scale,pos:{...center},phase:'dormant',lordId:lord,radius:scale.startRadius,timer:0,maxTimer:0,spawnTimer:0,kills:0,bonusUsed:0,spawned:new Set()};
    w.encounters.push(e);
    if(phase!=='echo'){
      w.openEncounter(e);
      for(let i=0;i<46;i++)w.update(1/60);
    }
    const foe=w.createMonster('goblin_skirmisher',3,'enemy');
    foe.pos={x:p.pos.x+27,y:p.pos.y+5};foe.tier=p.tier;w.actors.push(foe);
    if(phase==='deepen')e.radius=scale.maxRadius*def.court.door.atUncoverFrac-scale.growthPerSec*.37;
    if(phase==='collapse'){e.radius=scale.startRadius*1.3;e.timer=.37;}
    if(phase==='wane')e.bonusUsed=scale.maxBonusTime-def.timePerKill*.5;
    w.texts.length=0; // Loading the staging zone can enqueue its entry notice before combat.
    const spoken=[],painted=new Set(),say=w.text.bind(w);
    w.text=(...args)=>{spoken.push(args[1]);return say(...args);};
    ink.fillText=function(s,...args){painted.add(s);return nativeText.call(this,s,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));settings.statusFalter=false;
    r.worldOnly=false;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,false);
    const tiles=[],frames=[],routes=[],triggers=[];
    let event=-1,original,marked=false,echo,echoFraming,ended=-1;
    for(let tick=0;tick<235;tick++){
      if(phase==='echo'&&tick===22)w.openEncounter(e);
      if(phase==='wane'&&tick===22){
        w.kill(foe,false,p);
        check(foe.dead,'credited killing strike failed');
      }
      for(const actor of [...w.actors])if(actor!==p&&!actor.dead)window.popupBatch.updateAI(actor,w,1/60);
      w.update(1/60);
      if(phase==='echo'&&!echo)echo=w.actors.find(a=>e.spawned.has(a.id)&&a.defId===def.echoParty.bodyDefId);
      const active=phase==='echo'?!!echo:phase==='wane'?e.waned:phase==='deepen'?e.veil.deepened:e.phase==='collapsing';
      if(event<0&&active){
        event=tick;triggers.push([tick,e.kills,Math.round(e.radius),e.phase]);
        if(echo){
          check(echo.look===p.look&&echo.shape===p.shape&&echo.faction!==p.faction,'reflection did not copy the hero');
          // Frame the corridor the copy enters. Both builds keep the same camera
          // while the two independently simulated bodies start pursuing the hero.
          echoFraming={x:.76*echo.pos.x+.24*p.pos.x,y:.76*echo.pos.y+.24*p.pos.y};
          triggers.push([echo.defId,Math.round(echo.pos.x),Math.round(echo.pos.y)]);
        }
      }
      if(event>=0&&w.flashes.some(f=>f.fx==='world:'+fx && (!echo||f.arrivalActorId===echo.id)))marked=true;
      if(phase==='collapse'&&event>=0&&!active&&ended<0)ended=tick;
      if(tick%3===0){
        const elapsed=tick-event,wide=Math.max(465,caption.length*11.8);
        const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
        const detail=event<0?0:smooth((elapsed-12)/26);
        const width=wide+((phase==='collapse'?355:255)-wide)*detail;
        const target=echoFraming??center, at={x:center.x+(target.x-center.x)*detail,y:center.y+(target.y-center.y-9)*detail};
        routes.push([tick,Math.round(at.x),Math.round(at.y),Math.round(width)]);
        r.setBaseZoom(Math.min(3,825/width));const undo=seedGlobalRandom(7942+tick);
        painted.clear();
        let tile;try{tile=cam.render(at,width);}finally{undo();}
        if(!before)check(!w.texts.some(t=>!t.kind && t.text && painted.has(t.text)),'uncategorized caption at tick '+tick+': '+w.texts.filter(t=>!t.kind && painted.has(t.text)).map(t=>t.text).join(', '));
        tiles.push({tile});
        if(before&&event>=0&&elapsed>=8&&!original&&painted.has(caption))original=cam.still('Original combat caption',caption,tile);
        if(!before&&event>=0&&elapsed>=34&&!frames.length)frames.push(cam.still('Transition',cue,tile));
      }
      if(event>=0 && tick>=event+(phase==='collapse'?170:96))break;
    }
    check(event>=0,'native event never fired');
    check(spoken.filter(s=>s===caption).length===(before?1:0),'caption emission');
    check(before?original:!painted.has(caption),'caption paint');
    if(!before)check(marked,'missing native visual '+fx);
    if(phase==='collapse')check(ended>event&&e.radius===0,'rim never reached its center');
    if(phase==='wane')check(e.waned&&e.bonusUsed===scale.maxBonusTime&&e.phase==='open','exhaustion closed the field early');
    const markers=[{label:{echo:'Reflection forms',deepen:'Door threshold reached',collapse:'Veil turns inward',wane:'Kill-fed time exhausted'}[phase],seconds:event/60}];
    if(ended>=0)markers.push({label:'Veil seals',seconds:ended/60});
    const motion=cam.pack(tiles,markers),pairing={routes,triggers,ended};
    if(before)return {id,paired:true,pairing,original,motion};
    frames.unshift(cam.still('Before the transition','The encounter immediately before its state changes.',tiles[0].tile));
    const note={echo:'The rift creates one hostile reflection for each living hero.',deepen:'At 85% of its maximum reach the tear earns a door into this court after collapse.',wane:'Further kills grow the field but cannot add time. The current fight continues.',collapse:'The field recedes over its 2.6-second collapse. Enemies already engaged near the hero can remain.'}[phase];
    frames.push(cam.still('After the transition',note,tiles.at(-1).tile));
    const site={file:'src/packages/defs/'+(defId==='breach'?'breach':'mirrorkin')+'.ts',line};
    const triggerSite={file:'src/engine/world.ts',line:src};
    // Court deeds are nested caption variants on the engine's archive row.
    const sites=phase==='deepen'?[triggerSite]:[triggerSite,site];
    return {id,name,previousCaption:caption,archiveOwner:lord??defId,archiveSites:sites,recordedAt:sites,paired:true,pairing,note,motion,frames,defaultFrame:1};
  }finally{ink.fillText=nativeText;settings.floatKinds=floats;settings.statusFalter=falter;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--rift-courts-before'),cases.filter(c=>!selected||selected.includes(c.id)),encounter);
};
