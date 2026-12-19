const batch=require('./combat-popup-batch.cjs');
const cases=[
  {"kind":"rootwild_seedbed_gate","form":"seedRelease","name":"Seedbed Hollow · return","biome":"forest","note":"A ripe capsule opens along its seam. Parachute seeds drift away from the exposed lining.","id":"den-return-rootwild-seedbed-gate"},
  {"kind":"ashen_kennel_gate","form":"kennelSlack","name":"Ashen Kennels · return","biome":"hell_steppes","note":"Two taut tethers drop from their iron rings and coil on either side of the yard.","id":"den-return-ashen-kennel-gate"},
  {"kind":"arena_boss_ossuary_gate","form":"organRest","name":"Ossuary Court · return","biome":"desert","note":"Bone organ pipes settle from the ends inward, letting out a last wavering breath.","id":"den-return-arena-boss-ossuary-gate"},
  {"kind":"arena_boss_kiln_gate","form":"cruciblePour","name":"Crucible Chamber · return","biome":"volcanic","note":"A white-hot lip drains into branching channels. The metal dims to hammered copper.","id":"den-return-arena-boss-kiln-gate"},
  {"kind":"arena_boss_sump_gate","form":"sumpDrain","name":"Heart Sump · return","biome":"marsh","note":"A last pulse drains the green sump, drawing its floating scum into a narrowing eddy.","id":"den-return-arena-boss-sump-gate"},
  {"kind":"frostmaw_maw","form":"mawThaw","name":"Frostmaw · return","biome":"tundra","note":"The ice fangs melt back under the lintel. Falling drops scatter on the threshold.","id":"den-return-frostmaw-maw"},
  {"kind":"hovel_door","form":"hagBroom","name":"Hag’s Hollow · return","biome":"marsh","note":"The thorn lattice unhooks, its crooked switches sweeping back into the jambs.","id":"den-return-hovel-door"},
  {"kind":"sphinx_gate","form":"sphinxAnswer","name":"Vault of the Asking · return","biome":"desert","note":"The engraved stone leaves align into a sun, then slide apart as sand spills from their grooves.","id":"den-return-sphinx-gate"},
  {"kind":"maze_gate","form":"mazePass","name":"Bull’s Maze · return","biome":"karst_reach","note":"A thread finds its way through the turns of the maze. The final wall slips aside.","id":"den-return-maze-gate"},
  {"kind":"wyrm_barrow_mouth","form":"wyrmVent","name":"Emberwyrm Barrow · return","biome":"volcanic","note":"Heat escapes through the split rock brow. Red seams dim behind a few drifting embers.","id":"den-return-wyrm-barrow-mouth"},
  {"kind":"spinney_bole","form":"silkCurtain","name":"Spinney · return","biome":"forest","note":"A silk curtain across the hollow bole tears up the middle and gathers at its sides.","id":"den-return-spinney-bole"},
  {"kind":"roost_crag","form":"roostCinders","name":"Drake Roost · return","biome":"highland","note":"A gust sweeps loose dragon scales off the ledge. Each turns once in the light.","id":"den-return-roost-crag"},
  {"kind":"trench_maw","form":"trenchAir","name":"Leviathan Trench · return","biome":"strand","note":"The deep jaw relaxes outward, releasing a column of silver air.","id":"den-return-trench-maw"},
  {"kind":"kiln_maw","form":"kilnShards","name":"Urnfather’s Kiln · return","biome":"desert","note":"The last fired clay cracks along the rim and its glazed pieces slip down the slope.","id":"den-return-kiln-maw"},
  {"kind":"bower_gate","form":"bowerOpen","name":"Scythe Court · return","biome":"jungle","note":"A pair of mantis-like serrated fronds unfolds, revealing the path between them.","id":"den-return-bower-gate"},
  {"kind":"stamping_gap","form":"herdDust","name":"Stamping Ground · return","biome":"grassland","note":"The last cloven tracks lead out of the gap, softening under a low roll of dust.","id":"den-return-stamping-gap"},
  {"kind":"glacier_mouth","form":"glacierSplit","name":"Rimevault · return","biome":"tundra","note":"A blue split runs across the ice face and separates into two sliding shelves of frost.","id":"den-return-glacier-mouth"},
  {"kind":"hunt_gate","form":"huntTrail","name":"Hunt’s Rest · return","biome":"taiga","note":"A pale antler rack sheds its ghost light. Two wisps follow the tines back into the wood.","id":"den-return-hunt-gate"},
  {"kind":"tide_hollow","form":"ebbWrack","name":"Tidewomb · return","biome":"beach","note":"A small foaming surge recedes under the arch and leaves strands of kelp on the rocks.","id":"den-return-tide-hollow"},
  {"kind":"drum_burrow","form":"drumQuiet","name":"Drumshell · return","biome":"beach","note":"A stretched shell drum shivers under two diminishing beats. Its bindings fall slack.","id":"den-return-drum-burrow"},
  {"kind":"windlass_gate","form":"windlassLift","name":"Chainworks · return","biome":"hell_steppes","note":"The spindle winds in the chain, lifting the last iron grate from the path.","id":"den-return-windlass-gate"},
  {"kind":"geode_crack","form":"geodeVein","name":"Geode Sett · return","biome":"crystal","note":"A glint travels down the veins of a split geode. Loose facets tilt back into the stone.","id":"den-return-geode-crack"},
  {"kind":"wax_gate","form":"waxFlow","name":"Honeyfold · return","biome":"meadow","note":"Amber cells open from the center out. The last threads of honey stretch and fall.","id":"den-return-wax-gate"},
  {"kind":"larder_crag","form":"larderGrass","name":"Pard’s Larder · return","biome":"needles","note":"Claw marks fade in the stone as the flattened spear grass springs upright.","id":"den-return-larder-crag"},
  {"kind":"midden_mouth","form":"middenScatter","name":"Baboon King’s Midden · return","biome":"needles","note":"A knotted trophy string gives way. Small bones and beads bounce down the summit apron.","id":"den-return-midden-mouth"},
  {"kind":"horn_gate","form":"watchHush","name":"Sleepless Watch · return","biome":"pinnacle","note":"A final fading call escapes the watch horn as it dips beneath its ridge of stone.","id":"den-return-horn-gate"}
];
function prepare({kind,name,biome},api,check){
  const {makeSimWorld,lairOf,adoptDenMouthKinds}=api;
  const den=adoptDenMouthKinds().get(kind),lair=lairOf(den);
  const w=makeSimWorld('warrior',0x1a28),p=w.player,home=w.zone.id;
  p.invulnerable=true;w.meta.xpNeeded=1e8;
  let door;
  const elevated=kind==='horn_gate'||kind==='midden_mouth';
  for(let i=0;i<(elevated?18:16)&&!door;i++){
    const seed=elevated?(kind==='horn_gate'?954101:954001)+i:616161+i;
    const zone=w.devMintTileset(biome,i,kind==='horn_gate'?16:12,{seed});
    if(!zone)continue;
    if(elevated&&!w.caveEntrances.some(m=>m.kind===kind))continue;
    w.loadZone(home);w.caveReturn=null;w.caveStack=[];
    const def=w.zoneMap[zone];
    if(kind==='maze_gate')def.layoutType='plains';
    if(!elevated)def.landmarks=[{landmark:lair.landmark,chance:1}];
    def.objective={kind:'lair',mouthKind:kind,lairId:den,title:name};
    w.completedObjectives.delete(zone);w.zoneMemory.delete(zone);w.loadZone(zone);
    door=w.caveEntrances.find(m=>m.kind===kind);
  }
  check(door&&!w.lairAskView()?.done,'expected an uncleared physical door');
  const parent=w.zone.id,enter=()=>{
    const current=w.caveEntrances.find(m=>m.kind===kind&&m.seed===door.seed);
    check(current,'lost the entrance');
    p.pos={...current.pos};p.tier=current.mouthTier??0;
    w.enterSidezone(current);
    check(w.zone.id!==parent&&w.caveReturn?.zoneId===parent,'entry failed');
  };
  const leave=()=>{
    const road=w.exits.find(e=>e.to===parent);
    check(road,'missing return route');
    w.travelThrough(road);check(w.zone.id===parent,'incorrect return');
  };
  enter();
  const pocket=w.zone.id,objective=w.zone.objective;
  const skill=p.skills.find(a=>a?.def.baseDamage)??p.skills.find(Boolean);
  function strike(a){
    p.aimPos={...a.pos};p.facing=Math.atan2(a.pos.y-p.pos.y,a.pos.x-p.pos.x);
    for(let j=0;j<30&&!a.dead;j++)w.resolveHit(p,skill,a,1,0,{physical:1e7},true);
    check(a.dead,'survived '+a.defId);
  }
  if(objective.kind==='boss'){
    const boss=w.actors.find(a=>a.defId===objective.id&&!a.dead);
    check(boss,'missing '+objective.id);strike(boss);
  }else if(objective.kind==='clear'){
    const pack=w.actors.filter(a=>!a.dead&&w.objectiveCountable(a));
    check(pack.length>0,'empty yard');pack.forEach(strike);
  }else if(objective.kind==='puzzle'){
    const court=w.puzzles.find(q=>q.isObjective),st=court.state;
    p.pos={...court.at};w.update(1/60);
    if(court.kind.id==='refrain'){
      for(let i=0;i<1200&&st.phase!=='answer';i++)w.update(1/60);
      for(const index of [...st.seq])w.knockFixtures(p,court.nodes[index],'physical',true);
    }else if(court.kind.id==='chord'){
      for(const node of court.nodes)if(node.tone!==st.goal)w.knockFixtures(p,node,st.goal,true);
    }else if(court.kind.id==='lattice'){
      const count=court.nodes.length;
      const dark=st.lit.reduce((mask,lit,i)=>mask|(Number(!lit)<<i),0);
      const moves=court.nodes.map((_,i)=>{
        const cols=st.w, adj=st.adj?.[i]??[i%cols?i-1:-1,i%cols<cols-1?i+1:-1,i-cols,i+cols];
        return adj.filter(k=>k>=0&&k<count).reduce((mask,k)=>mask|(1<<k),1<<i);
      });
      for(let bits=1;bits<(1<<count);bits++){
        let left=dark;
        for(let i=0;i<count;i++)if(bits&(1<<i))left^=moves[i];
        if(left)continue;
        for(let i=0;i<count;i++)if(bits&(1<<i)){
          w.knockFixtures(p,court.nodes[i],'physical',true);w.update(1/60);w.update(1/60);
        }
        break;
      }
    }else throw Error('Unexpected riddle '+court.kind.id);
  }else throw Error('Unexpected den ask '+objective.kind);
  for(let i=0;i<90&&!w.objectiveDone;i++)w.update(1/60);
  check(w.completedObjectives.has(pocket)&&!w.completedObjectives.has(parent),'wrong pocket credit '+JSON.stringify([objective,w.puzzles[0]?.state]));
  leave();
  check(!w.objectiveDone&&w.lairAskView()?.done,'unexpected parent latch');
  const entrance=w.doodads.filter(d=>d.kind===kind).sort((a,b)=>Math.hypot(a.pos.x-door.pos.x,a.pos.y-door.pos.y)-Math.hypot(b.pos.x-door.pos.x,b.pos.y-door.pos.y))[0];
  check(entrance&&(entrance.tier??0)===p.tier,'no visible doorway at return position '+JSON.stringify([entrance?.pos,door.pos,p.tier,entrance?.tier]));
  return {w,p,entrance,parent,pocket,door};
}

exports.entry=require('./field-dispatch-review.cjs').entry+`
import {adoptDenMouthKinds as denKinds} from './data/objectives';
import {lairOf as denLair} from './engine/lairs';
window.denCourse={lairOf:denLair,adoptDenMouthKinds:denKinds,prepare:${prepare.toString()}};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-den-return',enforce:'pre',
  transform(src,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))return;
    return src.replace('this.denFinish(o.mouthKind, v?.settledMouth)','undefined');
  }
}]:[];

function encounter({id,kind,name,form,note,biome,before,kinds}){
  const {camera,originalCaption}=window.pairedCombat;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds],undo=seedGlobalRandom(0xa10f);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    const api=window.denCourse;
    check([...api.adoptDenMouthKinds().keys()].every(k=>kinds.includes(k)),'unreviewed door');
    const {w,p,entrance,parent,pocket,door}=api.prepare({kind,name,biome},{...api,makeSimWorld},check);
    const focus={x:entrance.pos.x,y:entrance.pos.y+4},span=215,fx='world:fieldFinish_'+form;
    const issued=[],ink=new Set(),speak=w.text.bind(w);
    w.text=(at,txt,...args)=>{issued.push({txt,kind:args[2]});return speak(at,txt,...args);};
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true);
    function draw(i){
      const restore=seedGlobalRandom(9913+i);
      try{return cam.render(focus,span);}finally{restore();}
    }
    for(let i=0;i<8;i++)draw(i);
    const label='The lair is cleared!',xp='+'+(40+w.zone.level*30)+' xp',caption=label+' '+xp;
    const frames=[],tiles=[],landing={...p.pos};
    let original,seen=0,first;
    for(let i=0;i<=222;i++){
      const restore=seedGlobalRandom(54488+i);
      try{if(i)w.update(1/60);}finally{restore();}
      const art=w.flashes.filter(f=>f.fx===fx);
      if(i===1){
        check(w.completedObjectives.has(parent)&&w.objectiveDone,'missing parent credit');
        check(before?issued.some(e=>e.txt===caption):issued.some(e=>e.txt===xp&&e.kind==='xp'),'unexpected payout '+JSON.stringify(issued));
        if(before)check(!art.length,'art in baseline');
        else{
          first=art[0];
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(f=>f.fx===fx);
          check(first&&wire&&Math.hypot(wire.p[0]-entrance.pos.x,wire.p[1]-entrance.pos.y)<1,'off the physical doorway');
          check(first.radius===entrance.radius&&first.recoveryCueTier===(entrance.tier??0),'lost scale or story');
        }
      }
      check(art.length<=1&&(!art.length||art[0]===first),'replayed or repeated return');
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before){
        originalCaption(r,s,w,tile,focus,span,false,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original return message',caption,tile);
      }else{
        check(!issued.some(e=>e.txt.includes(label))&&!ink.has(caption),'caption returned');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(f=>f!==first);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>120)seen++;
        }
      }
      const title=({0:'Back at the entrance',24:'First movement',54:'Release',96:'Settling',222:'Quiet entrance'})[i];
      if(title)frames.push(cam.still(title,note,tile));
      tiles.push({tile});
    }
    check(before?original:seen>=4&&!w.flashes.includes(first),'visibility or fade '+seen);
    const pairing={parent,pocket,focus,span,landing,seed:door.seed,tier:p.tier};
    const motion=cam.pack(tiles,[{label:name,seconds:1/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line:74579}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(','),kinds=cases.map(c=>c.kind);
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--den-return-before'),cases.filter(c=>!ids||ids.includes(c.id)).map(c=>({...c,kinds})),encounter);
};
