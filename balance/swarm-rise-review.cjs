// Native tileset pours, pooled bodies and combat. Both tracks use the same
// authored row, placement seed, local terrain, camera path and attack.
const batch=require('./combat-popup-batch.cjs'),prior=require('./reinforcement-review.cjs');
exports.buildPlugins=prior.buildPlugins;
exports.entry=prior.entry+`
import {TILESETS as swarmTiles} from './data/tilesets';
import {LITE_CFG as swarmCfg} from './engine/lite';
import {Rng as SwarmRng} from './core/rng';
import {serializeSnapshot as swarmSnapshot} from './net/snapshot';
window.swarmReview={tiles:swarmTiles,cfg:swarmCfg,Rng:SwarmRng,serializeSnapshot:swarmSnapshot};`;
const cases=[
  {
    "id": "swarm-deepwood",
    "tile": "deepwood",
    "monster": "glimmerling",
    "caption": "the wood kindles: small lights rise from the bracken…",
    "art": "brackenLanterns",
    "cue": "Fern fronds uncurl, revealing paired lights beneath the leaflets."
  },
  {
    "id": "swarm-catacombs",
    "tile": "catacombs",
    "monster": "grave_mite",
    "caption": "the shelf-dust stirs, and it CRAWLS…",
    "art": "slateShelf",
    "cue": "Dust slips off a tilted burial shelf and loose slate flakes skate away."
  },
  {
    "id": "swarm-sewerworks",
    "tile": "sewerworks",
    "monster": "vermin_tide",
    "caption": "the drains begin to seethe…",
    "art": "drainSlats",
    "cue": "A grate tips on one edge as dirty water wells between its slats."
  },
  {
    "id": "swarm-cinderlands",
    "tile": "cinderlands",
    "monster": "emberling",
    "caption": "the ash stirs: embers on the move…",
    "art": "coalCrust",
    "cue": "Black clinker opens along glowing seams and sheds curling sparks."
  },
  {
    "id": "swarm-hivesands",
    "tile": "hivesands",
    "monster": "husk_swarmer",
    "caption": "the sand itself is crawling…",
    "art": "scarabFurrows",
    "cue": "Two staggered ridges roll through the swarm, throwing grains ahead and settling behind."
  },
  {
    "id": "swarm-buried-vault",
    "tile": "buried_vault",
    "monster": "vault_tick",
    "caption": "the reliquary seals tick and shift…",
    "art": "reliquaryPins",
    "cue": "Bronze seal pins lift in sequence from a split reliquary clasp."
  },
  {
    "id": "swarm-mire",
    "tile": "mire",
    "monster": "blood_mite",
    "caption": "a red shimmer spreads over the mud…",
    "art": "bloodRunlets",
    "cue": "Three red rivulets bead up and branch across the mud."
  },
  {
    "id": "swarm-river-of-souls",
    "tile": "river_of_souls",
    "monster": "soul_mote",
    "caption": "the pale water stirs…",
    "art": "soulWake",
    "cue": "Pale water folds into wakes that rise into wisps and dissolve."
  },
  {
    "id": "swarm-crypt",
    "tile": "crypt",
    "monster": "grave_mite",
    "caption": "the bone dust begins to crawl…",
    "art": "boneSuture",
    "cue": "A dry vertebra parts at its suture, shedding a fan of bone dust."
  },
  {
    "id": "swarm-lone-crypt",
    "tile": "lone_crypt",
    "monster": "grave_mite",
    "caption": "the coffin dust stirs, and it CRAWLS…",
    "art": "coffinHem",
    "cue": "A frayed burial cloth peels back from a splintered coffin board."
  },
  {
    "id": "swarm-ossuary",
    "tile": "ossuary",
    "monster": "grave_mite",
    "caption": "the niches shed their dust, and it CRAWLS…",
    "art": "nicheTeeth",
    "cue": "Small niche stones rock loose one by one and scatter grit from their ledge."
  },
  {
    "id": "swarm-meadow",
    "tile": "meadow",
    "monster": "glimmerling",
    "caption": "fireflies rise over the lea…",
    "art": "meadowWicks",
    "cue": "Bent seedheads spring upright and release fireflies in a low arc."
  },
  {
    "id": "swarm-glimmervale",
    "tile": "glimmervale",
    "monster": "glimmerling",
    "caption": "the vale kindles: the glimmerkin rise…",
    "art": "valeCalyx",
    "cue": "Bell-shaped flowers open in succession and lift lights on different paths."
  },
  {
    "id": "swarm-heartwood",
    "tile": "heartwood",
    "monster": "glimmerling",
    "caption": "small lights climb through the old boughs…",
    "art": "heartwoodBark",
    "cue": "Old bark lifts along its grain and small lights climb the exposed seam."
  },
  {
    "id": "swarm-gleamhollow",
    "tile": "gleamhollow",
    "monster": "glimmerling",
    "caption": "the hollow is full of small lights…",
    "art": "hollowGills",
    "cue": "Light travels through the gills of a shelf fungus before motes drift free."
  },
  {
    "id": "swarm-stalkwood",
    "tile": "stalkwood",
    "monster": "wool_aphid",
    "caption": "the stems are lousy with aphids…",
    "art": "aphidCotton",
    "cue": "Stems bow under pale woolly clusters, then rebound as the insects loosen."
  },
  {
    "id": "swarm-formicary",
    "tile": "formicary",
    "monster": "wool_aphid",
    "caption": "the herd shifts in the dark…",
    "art": "honeydewCells",
    "cue": "Amber honeydew gathers between earthen cell walls and drips as the herd stirs."
  },
  {
    "id": "swarm-undergrowth",
    "tile": "undergrowth",
    "monster": "wool_aphid",
    "caption": "the herd stirs among the roots…",
    "art": "rootFleece",
    "cue": "Crossed roots ease apart, stretching and parting threads of white aphid wax."
  }
];
function record({id,tile,monster,caption,art,cue,before}){
  const {makeSimWorld,makeSkillInstance,SKILLS,seedGlobalRandom}=window.familyReview;
  const {tiles,cfg,Rng,serializeSnapshot}=window.swarmReview;
  const check=(v,s)=>{if(!v)throw Error(id+' '+s);},restore=seedGlobalRandom(19837);
  const ink=document.getElementById('game').getContext('2d'),text=ink.fillText;
  try{
    const w=makeSimWorld('warrior',19837),p=w.player,r=__game.renderer,dt=1/60;
    const theme=tiles[tile].theme,row=theme.lite.swarms.find(s=>s.monsterId===monster);
    check(row,'missing tileset row');const zone='swarm_study_'+tile;
    w.zoneMap[zone]={...w.zoneMap.crossroads,id:zone,name:tiles[tile].name??tile,objective:{kind:'none'},tileset:tile,biome:tiles[tile].biome,layoutType:tiles[tile].forceLayout??'plains',layout:[...tiles[tile].layout,...(tiles[tile].common??[])],size:{w:tiles[tile].sizeW[0],h:tiles[tile].sizeH[0]},theme:{...theme,lite:undefined},seed:5195};
    w.loadZone(zone);p.invulnerable=true;w.actors=[p];
    // Keep the comparison below its next level even when Cleave fells a dense pocket.
    w.localSeat.meta.xpNeeded = Math.max(w.localSeat.meta.xpNeeded, w.localSeat.meta.xp + 1000);
    const at=window.pairedCombat.clearing(w,p,120);check(at,'missing walkable clearing');
    p.pos=w.findFreeSpot({x:at.x-85,y:at.y+12},p.radius,0)??{...at};p.tier=0;
    // Stage the actual tileset on either side of its native pour. The pool
    // and its terrain marks from the boot are cleared before the recording.
    w.bootLite({...w.zone,theme:{...theme,lite:undefined}},[]);
    if(row.when){for(let t=0;t<20000;t+=2){w.time=t;if(w.liteCondHeld(row.when))break;}check(w.liteCondHeld(row.when),'no qualifying hour');}
    let seed=1;while(new Rng((seed^cfg.salt)>>>0).next()>=(row.chance??1))seed++;
    const stage=()=>{const original=w.interactSpot,old=w.currentZoneSeed;let hearts=0;
      try{w.interactSpot=()=>{const j=hearts++;return w.findFreeSpot({x:at.x+j*97,y:at.y-j*32},8,0)??{...at};};
        w.currentZoneSeed=seed;w.bootLite({...w.zone,theme:{...theme,lite:{swarms:[row]}}},[]);
      }finally{w.interactSpot=original;w.currentZoneSeed=old;}
    };
    const spoken=[],painted=new Set(),tell=w.text.bind(w);
    w.text=(...args)=>{spoken.push(args[1]);args[7]??=0;return tell(...args);};
    ink.fillText=function(s,...args){painted.add(s);return text.call(this,s,...args);};
    __game.settings().floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(f=>[f.id,before]));
    r.worldOnly=false;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,false),tilesOut=[],frames=[];
    const birth=18,strike=105,marks=[{label:'Swarm appears',seconds:birth/60},{label:'Strike the swarm',seconds:strike/60}];
    const pairing={bodies:[],camera:[]};let anchor,original,seen=false,net=false,cut=0;
    const pool=w.lite,live=()=>Array.from({length:pool.used},(_,i)=>i).filter(i=>pool.alive[i]&&!pool.owner[i]&&w.liteKinds[pool.kind[i]].defId===monster);
    for(let i=0;i<=141;i++){
      if(i===birth){stage();const ids=live();check(ids.length>0,'no actual swarm');pairing.bodies=ids.map(j=>[Math.round(pool.x[j]),Math.round(pool.y[j]),pool.plies[j]]);
        anchor={x:pool.x[ids[0]],y:pool.y[ids[0]]};}
      if(i===strike){const ids=live();check(ids.length,'lost swarm before strike');
        const j=ids.reduce((j,k)=>Math.hypot(pool.x[k]-p.pos.x,pool.y[k]-p.pos.y)<Math.hypot(pool.x[j]-p.pos.x,pool.y[j]-p.pos.y)?k:j);
        const to={x:pool.x[j],y:pool.y[j]};p.pos=w.findFreeSpot({x:to.x-21,y:to.y},p.radius,0)??{...to};
        p.useLock=0;p.facing=Math.atan2(to.y-p.pos.y,to.x-p.pos.x);const count=pool.liveCount,plies=ids.reduce((n,k)=>n+pool.plies[k],0);
        w.executeSkill(p,makeSkillInstance(SKILLS.cleave,1),to);
        cut=count-pool.liveCount || plies-live().reduce((n,k)=>n+pool.plies[k],0);
      }
      w.update(dt);
      if(!before&&!seen){const f=w.flashes.find(f=>f.fx==='world:'+art);if(f){seen=true;check(f.swarmSite && w.doodads.some(b=>b.kind==='habitat_'+art && b.pos.x===f.pos.x && b.pos.y===f.pos.y),'arrival detached from habitat');check(i>=birth&&Math.hypot(f.pos.x-anchor.x,f.pos.y-anchor.y)<85,'cue away from live group');net=serializeSnapshot(w,1).flashes.some(g=>g.fx===f.fx && g.swarmSite);}}
      if(i%3)continue;
      const since=i-birth,start=anchor??at;
      const u=Math.min(1,Math.max(0,(since-6)/21)),zoom=u*u*(3-2*u),out=Math.min(1,Math.max(0,(since-65)/19));
      const wide=Math.max(430,caption.length*11),span=wide+(145-wide)*zoom+125*out;
      const focus={x:(p.pos.x+start.x)*.5+(start.x-p.pos.x)*.5*zoom*(1-out),y:start.y-7};
      pairing.camera.push([i,Math.round(focus.x),Math.round(focus.y),Math.round(span)]);
      function shoot(pos,width){const back=seedGlobalRandom(5812+i);try{r.setBaseZoom(Math.min(3.5,680/width));return cam.render(pos,width);}finally{back();}}
      const cell=shoot(focus,span);tilesOut.push({tile:cell});
      if(before&&since===6){check(spoken.includes(caption)&&painted.has(caption),'original caption not painted');original=cam.still('Original swarm call',caption,cell);}
      if(!before&&[6,18,30,48,72,96].includes(since)){
        frames.push(cam.still(({6:'First movement',18:'Opening',30:'Swarm revealed',48:'Dispersing',72:'Combat scale',96:'After the strike'})[since],cue,cell));
        if(since===30)frames.push(cam.still('The surrounding fight',cue,shoot(focus,360)));
      }
    }
    check(!spoken.some(s=>s.includes('cleared!'))&&!painted.has('LEVEL UP!'),'unrelated reward in frame');
    check(cut>0,'cleave missed all pooled bodies');
    check(before?!!original:seen&&net&&!spoken.includes(caption)&&!painted.has(caption),'visual, wire or text suppression');
    pairing.cut=cut;const motion=cam.pack(tilesOut,marks),name=tile.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())+' · '+monster.replaceAll('_',' ');
    return before?{id,original,motion,pairing,paired:true}:{id,name,note:cue,previousCaption:caption,frames,defaultFrame:2,motion,pairing,paired:true};
  }finally{ink.fillText=text;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--swarm-rise-before'),cases.filter(c=>!selected||selected.includes(c.id)),record);
};
