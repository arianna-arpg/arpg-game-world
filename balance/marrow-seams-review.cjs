// Native seam replays. Both game builds receive the same roll, terrain, inputs and terminal clock.
const batch = require('./combat-popup-batch.cjs');
const previous = require('./reinforcement-review.cjs');
exports.buildPlugins = previous.buildPlugins;
exports.entry = previous.entry + `
import { allEncounterSpecs } from './packages/registry';
import { TILESETS } from './data/tilesets';
window.reviewMarrow = { def: () => allEncounterSpecs().find(d => d.extract), tiles: TILESETS };`;
const materials=[["spring","crystal","Marrow Wellspring","field","marrow_wellspring"],["bole","sap","Sapheart Bole","forest","marrow_bole"],["gloam","wisp","Grave-Cold Seep","grave","marrow_gloamheart"],["spore","gill","Sporecrown Well","mycelia","marrow_sporecrown"],["brine","brine","Peat-Drowned Seam","marsh","marrow_brinepool"],["gore","sinew","Gorebloom Seep","flesh","marrow_gorebloom"],["cinder","slag","Cinder-Marrow Seam","volcanic","marrow_cinderseam"]];
const cues={
  "crystal": "Faceted blades grow along pale mineral faults",
  "sap": "Amber beads travel along forked bark roots",
  "wisp": "Ghost lights trail folded ribbons of burial mist",
  "gill": "Gill-lined caps unfold on bent hyphae",
  "brine": "Brine gathers in glossy blisters along tidal channels",
  "sinew": "Paired muscle folds squeeze blood along branching vessels",
  "slag": "Black crust plates part over glowing magma"
};
const stages=['found','tapped','depleted','shattered'];
const cases=materials.flatMap(([owner,material,title,biome,node],i) => stages.map(stage => ({
  id:'marrow-'+owner+'-'+stage, owner, material, title, biome, node, stage, cue:cues[material],
  rank:i%4, temper:['wary','fixated','ravenous'][i%3], seed:18453+31*i
})));

function encounter({id,owner,material,title,biome,node,stage,cue,rank,temper,seed,before}) {
  const { makeSimWorld, seedGlobalRandom } = window.familyReview;
  const { tiles, def } = window.reviewMarrow;
  const reset=seedGlobalRandom(seed), settings=__game.settings(), r=__game.renderer;
  const old=[settings.floatKinds,settings.noticeChannels,settings.statusFalter];
  const ink=document.getElementById('game').getContext('2d'), nativeText=ink.fillText;
  const check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
  try {
    const w=makeSimWorld('warrior',seed), p=w.player;
    // Use a defender between level-ups so payout cannot compete with the terminal cue.
    for(let level=1;level<12;level++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
    const tile=Object.values(tiles).find(t=>t.biome===biome);
    if(tile){
      const key='review_seam_'+biome;
      w.zoneMap[key]={...w.zoneMap.crossroads,id:key,name:title,tileset:tile.id,biome,layoutType:tile.forceLayout??(biome==='flesh'?'flesh':'plains'),
        layoutParams:tile.layoutParams,layout:[...tile.layout,...(tile.common??[])],theme:tile.theme,
        size:{w:tile.sizeW[0],h:tile.sizeH[0]},objective:{kind:'none'},seed};
      w.loadZone(key);
    }else{check(material==='crystal','missing biome '+biome);w.loadZone('crossroads');}
    w.actors=[p];w.encounters=[];w.exits=[];p.invulnerable=true;
    const at=window.pairedCombat.clearing(w,p,75);
    check(at,'no seam clearing');const spec=def(),scale=spec.scales[rank];
    const e={def:spec,scale,pos:{...at},phase:'dormant',radius:scale.startRadius,timer:0,maxTimer:0,spawnTimer:0,kills:0,bonusUsed:0,spawned:new Set()};
    w.encounters.push(e);w.materializeExtractionNode(e);
    const body=w.actorById(e.ex.nodeId);check(body?.defId===node,'wrong body '+body?.defId);
    e.ex.temper=temper;const roll=w.extractTemperOf(e);
    const stand=[42,36,48,30,23].flatMap(radius=>Array.from({length:24},(_,i)=>{
      const angle=2.85+i*Math.PI/12;return {x:at.x+radius*Math.cos(angle),y:at.y+radius*Math.sin(angle)};
    })).find(pos=>!w.pointInSolid(pos.x,pos.y,p.radius,p.tier) && (!w.walk || w.walk.isWalkable(pos.x,pos.y)) && w.lineOfSight(pos,at,p.tier,body.tier));
    check(stand,'no dwell point');
    p.pos={...stand};w.markDoodadsChanged();
    const dt=1/60;
    if(stage!=='found'){
      for(let i=0;i<230&&e.phase==='dormant'&&(stage!=='tapped'||!e.ex.spoke);i++)w.update(dt);
      check(stage==='tapped'?e.ex.spoke:e.phase==='open','failed setup '+e.phase);
    }
    if(stage==='found')p.pos={x:at.x-96,y:at.y+8};
    if(stage==='depleted'||stage==='shattered'){
      // Enter the final seconds of the rolled clock with a live native swarm.
      for(let i=0;i<110;i++)w.update(dt);
      check(e.spawned.size>0,'swarm missing');
      e.timer=stage==='depleted'?.45:scale.baseTime*.53;e.ex.stood=scale.baseTime-e.timer;
    }
    w.texts=[];w.notices=[];const seen=[],painted=new Set(),say=w.text.bind(w);
    w.text=(...args)=>{seen.push(args[1]);return say(...args);};
    ink.fillText=function(t,...args){painted.add(t);return nativeText.call(this,t,...args);};
    settings.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    settings.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
    settings.statusFalter=false;r.worldOnly=false;r.directorCinematic=false;
    const cam=window.pairedCombat.camera(w,r,before,480,300,false);
    const key=stage==='tapped'?'armed':stage,short=spec.extract.text[key];
    const caption=stage==='tapped'?scale.label+', '+roll.label+' — '+short:short;
    const labels={found:'Discovery',tapped:'The seam opens',depleted:'The last draw',shattered:'The seam breaks'};
    const notes={found:'The player enters the idle dwell. The seam is still invulnerable.',tapped:'The node becomes targetable and the defense clock starts. '+scale.label+' · '+roll.label+'.',
      depleted:'The defense clock expires. Essence is paid and the well is spent.',shattered:'The exposed node dies with time left. The well breaks and the swarm disperses.'};
    const pre=[],tilesOut=[],markers=[];let tick=0,birth=-1,original,peak,proof=false;
    for(;tick<285;tick++){
      if(stage==='found'&&tick===18)p.pos={...stand};
      if(stage==='shattered'&&tick===27)w.kill(body,false,w.actorById([...e.spawned][0]));
      w.update(dt);
      const fired=stage==='found'?e.ex.spoke:stage==='tapped'?e.phase==='open':e.ex.settled===stage;
      if(fired&&birth<0)birth=tick;
      if(!before && birth>=0){
        const flash=w.flashes.find(f=>f.fx==='world:marrow_'+material+'_'+stage);
        if(flash){check(flash.marrowDraw.beds===rank+1 && flash.marrowDraw.focus===roll.focus && flash.marrowDraw.defender===(roll.heroThreat>0),'wrong roll encoded');proof=true;}
        check(!seen.includes(caption),'old caption emitted');
        if(stage==='depleted')check(!w.flashes.some(f=>!f.fx && f.pos.x===at.x && f.pos.y===at.y && f.color==='#c8a850'),'wildlife departure flash on drained seam');
      }
      if(tick%3)continue;
      const elapsed=tick-birth;
      let t=birth<0?0:Math.max(0,Math.min(1,(elapsed-9)/28));t=t*t*(3-2*t);
      const wide=stage==='tapped'?440:248,span=wide+(183-wide)*t;
      r.setBaseZoom(Math.min(3,730/span));
      const undo=seedGlobalRandom(8200+tick);
      painted.clear();let frame;
      try{frame=cam.render({x:at.x,y:at.y-6},span);}finally{undo();}
      if(!before){
        check(!painted.has(caption),'old caption painted');
        check(!w.texts.some(t=>!t.kind && t.text && painted.has(t.text)), 'unclassified combat popup still painted: '+w.texts.map(t=>t.text).join(','));
      }
      if(birth<0){pre.push({tile:frame,tick});if(pre.length>6)pre.shift();continue;}
      if(!tilesOut.length){tilesOut.push(...pre);markers.push({label:labels[stage],seconds:(birth-(pre[0]?.tick??birth))/60});}
      tilesOut.push({tile:frame,tick});
      if(before&&!original&&elapsed>=6&&painted.has(caption))original=cam.still('Original caption',caption,frame);
      if(!before&&!peak&&elapsed>=34)peak=cam.still(labels[stage],cue+'.',frame);
      if(elapsed>=(stage==='found'?85:stage==='tapped'?116:104))break;
    }
    check(birth>=0 && seen.includes(caption)===before && (before?original:proof),'missing event or caption: '+caption+' / '+seen.join(',')+' / '+birth);
    if(stage==='depleted'||stage==='shattered')check(e.ex.well.kind.endsWith('_spent') && e.ex.settled===stage,'outcome did not settle');
    const pairing={birth,at,stand,body:body.defId,rank,temper},motion=cam.pack(tilesOut,markers);
    if(before)return {id,paired:true,pairing,original,motion};
    const j=['found','tapped','depleted','shattered'].indexOf(stage);
    const sites=[{file:'src/engine/world.ts',line:[9529,9582,9713,9713][j]},{file:'src/packages/defs/extraction.ts',line:140+j}];
    return {id,name:title+' · '+labels[stage],previousCaption:short,relatedCaptions:caption===short?[]:[caption],
      archiveOwner:'extraction-'+owner,archiveSites:sites,recordedAt:sites,paired:true,pairing,motion,note:notes[stage],
      frames:[cam.still('Before the transition','The live seam just before the trigger.',tilesOut[0].tile),peak,cam.still('After the transition',notes[stage],tilesOut.at(-1).tile)],defaultFrame:1};
  }finally{ink.fillText=nativeText;[settings.floatKinds,settings.noticeChannels,settings.statusFalter]=old;reset();}
}
exports.inspectBatches=(win,base,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,base,refresh,process.argv.includes('--marrow-seams-before'),cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};
