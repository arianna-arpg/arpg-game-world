// Last enemy of the last wave. Both builds roll the wave count, roster and floor.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./field-dispatch-review.cjs').entry+`
import {placeZoneAt as assaultZone} from './engine/worldgen';
import {TILESETS as assaultTiles} from './data/tilesets';
window.assaultCourse={assaultZone,assaultTiles};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-assault-completion',enforce:'pre',
  transform(src,id){
    if(id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))
      return src.replace("this.completeObjective('The assault is broken!', this.assaultFinish(casualty, o));",
        "this.completeObjective('The assault is broken!');");
  }
}]:[];
const cases=[
  {"id":"assault-deepwood","key":"deepwood","form":"briarMuster","name":"Deepwood / The brier pennon","note":"A thorn-wound pole buckles. The two briar tips uncoil and shed their barbs."},
  {"id":"assault-metropolis","key":"metropolis","form":"copperWatch","name":"Metropolis / The city watch","note":"The watch shutters slide across a copper lantern. Its last shaft of light narrows and goes dark."},
  {"id":"assault-forest","key":"forest","form":"oakHost","name":"Forest / The split oak","note":"Two halves of a leaf-bound oak shield part along the grain. Acorns bounce free."},
  {"id":"assault-gloamwood","key":"gloamwood","form":"gloamFlight","name":"Gloamwood / The dusk roost","note":"Pale eyes blink shut and a black-feathered mantle scatters into departing crows."},
  {"id":"assault-hallowfield","key":"hallowfield","form":"gourdMuster","name":"Hallowfield / The last jacklight","note":"A carved pumpkin loses its grin as the shell slumps into curling strips of rind."},
  {"id":"assault-taiga","key":"taiga","form":"firBurden","name":"Taiga / Snow load","note":"Snow bows the fir boughs. Their white caps slide off in a soft shower."},
  {"id":"assault-tundra","key":"tundra","form":"icePalisade","name":"Tundra / The ice palisade","note":"A jagged front of glacial teeth splits from the middle and topples outward."},
  {"id":"assault-cinderlands","key":"cinderlands","form":"ashPennon","name":"Cinderlands / The ash pennon","note":"An ember eats through a charcoal pennant, leaving a scorched spar and windblown ash."},
  {"id":"assault-desert","key":"desert","form":"sunDrum","name":"Desert / The sun drum","note":"The stretched hide tears down the middle and its taut laces spring free."},
  {"id":"assault-sandsea","key":"sandsea","form":"mirageRanks","name":"Sandsea / The mirage","note":"Three wavering dune silhouettes shear sideways and blow away as sand."},
  {"id":"assault-saltflat","key":"saltflat","form":"saltScarab","name":"Saltflat / The crystal scarab","note":"A scarab folds its legs as salt scales loosen and break into angular flakes."},
  {"id":"assault-hivesands","key":"hivesands","form":"hiveComb","name":"Hivesands / The brood comb","note":"A wax comb caves in cell by cell and leaks a last bead of resin."},
  {"id":"assault-tableland","key":"tableland","form":"mesaFault","name":"Tableland / The redstone watch","note":"A stack of red sandstone shelves slides off its footing in a staggered collapse."},
  {"id":"assault-courtland","key":"courtland","form":"courtFans","name":"Courtland / The court salute","note":"Twin feather fans fold down as a blue and gold sun disc tilts into the dust."},
  {"id":"assault-jungle","key":"jungle","form":"orchidJaws","name":"Jungle / The orchid trap","note":"A toothed jungle bloom releases its grip. Its mottled petals curl to the ground."},
  {"id":"assault-mire","key":"mire","form":"bogTotem","name":"Mire / The sinking totem","note":"A wood mask sinks into green silt, its eye sockets releasing bubbles."},
  {"id":"assault-wasteland","key":"wasteland","form":"hellYoke","name":"Wasteland / The horned yoke","note":"The cracked yoke parts at its smoking brand. Each black horn falls to its own side."},
  {"id":"assault-grindfields","key":"grindfields","form":"slagWheel","name":"Grindfields / The stopped mill","note":"A slag-crusted wheel sheds its teeth, rolls a short distance and grinds to a stop."},
  {"id":"assault-siegefront","key":"siegefront","form":"siegeMantlet","name":"Siegefront / The breached line","note":"A riveted barricade folds at the hinges and its crossbeam slips down."},
  {"id":"assault-hell-steppes","key":"hell_steppes","form":"coalWings","name":"Hell Steppes / The broken flight","note":"Two scorched membrane wings fold in and crumple along their spines."},
  {"id":"assault-caul","key":"caul","form":"caulVeins","name":"Caul / The spent pulse","note":"A final pulse drains from the branching capillaries and a translucent sac shrivels."},
  {"id":"assault-river-of-flame","key":"river_of_flame","form":"magmaWeir","name":"River Of Flame / The cooling weir","note":"The molten stream narrows between plates of darkening basalt. The last cracks cool shut."},
  {"id":"assault-durance","key":"durance","form":"prisonLinks","name":"Durance / The broken fetters","note":"A weighted chain snaps in the middle. The loose links swing down and settle."},
  {"id":"assault-crypt","key":"crypt","form":"funeralLine","name":"Crypt / The funeral line","note":"The bone procession loses its rhythm as layered ribs settle over the last ghost light."},
  {"id":"assault-beach","key":"beach","form":"conchCall","name":"Beach / The quiet conch","note":"The last call narrows to a curl of foam as the striped shell tips into the shore."},
  {"id":"assault-meadow","key":"meadow","form":"thistleHost","name":"Meadow / The thistledown","note":"A bowed seed head lets go of its white parachutes, one gust at a time."},
  {"id":"assault-glimmervale","key":"glimmervale","form":"glimmerCourt","name":"Glimmervale / Lanterns out","note":"A luminous seed lantern opens. Its fireflies escape in separate winding paths."},
  {"id":"assault-tendersrows","key":"tendersrows","form":"trellisLine","name":"Tendersrows / The fallen trellis","note":"Vine knots slip from a little woven trellis. Its canes scissor down into the soil."},
  {"id":"assault-mulchreach","key":"mulchreach","form":"sporeCanopy","name":"Mulchreach / The spore caps","note":"A stand of spotted mushrooms bows and flattens, shedding its final cloud of spores."},
  {"id":"assault-strand","key":"strand","form":"wrackSail","name":"Strand / The stranded sail","note":"A storm-torn sail loses its wind. The yard swings down and the canvas gathers in folds."},
  {"id":"assault-brine-flats","key":"brine_flats","form":"brineSpurs","name":"Brine Flats / The brine crest","note":"A salt-encrusted crab crest sheds its crust as the two claws close and sink."},
  {"id":"assault-mangrove-tangle","key":"mangrove_tangle","form":"tangleKnot","name":"Mangrove Tangle / The root knot","note":"Interlocked mangrove roots loosen and slip beneath still water, leaving two floating leaves."},
  {"id":"assault-drowned-margin","key":"drowned_margin","form":"reefSpines","name":"Drowned Margin / The reef line","note":"Branching coral breaks along its pale tips and falls into a wake of bubbles."},
  {"id":"assault-marsh","key":"marsh","form":"reedChoir","name":"Marsh / The silenced reeds","note":"The reed pipes bow one after the other. Their russet heads disperse on the breeze."}
];

function encounter({id,key,name,form,note,before,roster}) {
  const {assaultZone,assaultTiles}=window.assaultCourse;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {clearing,arenaStage,camera,originalCaption}=window.pairedCombat;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds];
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  const seed=68560+roster.indexOf(key)*113,undo=seedGlobalRandom(seed);
  try{
    const expected=Object.keys(assaultTiles).filter(k=>assaultTiles[k].objectives?.some(o=>o.kind==='waves'&&o.weight>0));
    check(expected.every(k=>roster.includes(k))&&expected.includes(key),'roster mismatch '+expected.filter(k=>!roster.includes(k)));
    const w=makeSimWorld('warrior',seed),p=w.player,anchor=w.zone;
    p.invulnerable=true;w.meta.xpNeeded=1e8;
    const dimension=assaultTiles[key].realm;
    const zone=assaultZone({x:anchor.map.x+4,y:anchor.map.y+1},anchor,w.zoneMap,w.nextGenId++,{
      tileset:key,seed,level:12,objectivePool:['waves'],...(dimension?{dimension,noBackEdge:true}:{}),
    });
    w.zoneMap[zone.id]=zone;w.devMintedZones.add(zone.id);w.loadZone(zone.id);
    const obj=w.zone.objective,fx='world:fieldFinish_'+form;
    check(obj.kind==='waves'&&obj.waves>1&&w.zone.tileset===key,'not the requested wave ground');
    const waves=[];
    // Resolve the intermissions through the real objective driver. Only the final
    // exchange is staged for the camera, on walkable terrain in this same zone.
    for(let n=1;n<=obj.waves;n++){
      if(!w.waveActive)w.updateObjective(Math.max(.02,w.waveTimer+.02));
      check(w.wave===n&&w.waveActive,'missing wave '+n);
      const attackers=w.countedEnemies();
      check(attackers.length,'empty wave '+n);waves.push(attackers.map(a=>a.defId));
      if(n===obj.waves)break;
      for(let j=0;j<12&&w.countedEnemies().length;j++)for(const a of w.countedEnemies())w.kill(a,false,p);
      w.updateObjective(.01);
      check(!w.waveActive&&!w.objectiveDone&&!w.flashes.some(f=>f.fx===fx),'early finish');
    }
    let subject=w.countedEnemies().find(a=>!a.untargetable&&!a.invulnerable&&!a.partLink&&!a.partActors?.length&&!a.anchored&&!a.tier);
    check(subject,'no accessible final attacker');
    for(let j=0;j<10;j++){
      const others=w.countedEnemies().filter(a=>a!==subject);
      if(!others.length)break;
      for(const a of others)w.kill(a,false,p);
    }
    // A real final-wave Bloat Mother has a second generation. The matriarch's
    // death must not pay or play the ending while any of those mites live.
    if(key==='mire'){
      check(subject.defId==='bloat_mother','expected a brood to survive');
      w.kill(subject,false,p);w.updateObjective(.01);
      const brood=w.countedEnemies();
      check(brood.length>1&&brood.every(a=>a.defId==='blood_mite')&&!w.objectiveDone&&
        !w.flashes.some(f=>f.fx===fx),'premature finish on the mother');
      subject=brood[0];for(const mite of brood.slice(1))w.kill(mite,false,p);
    }
    const at=clearing(w,p,62,w.exits.map(e=>e.pos))??arenaStage(w);
    subject.pos=w.findFreeSpot(at,subject.radius,subject.tier);
    const death={...subject.pos};
    let view;
    for(let i=0;i<16&&!view;i++){
      const a=.32+i*Math.PI/8,spot=w.findFreeSpot({x:death.x+67*Math.cos(a),y:death.y+67*Math.sin(a)},p.radius,p.tier);
      const d=Math.hypot(spot.x-death.x,spot.y-death.y);
      if(d>48&&d<78&&w.lineOfSight(spot,death,p.tier,subject.tier)&&!w.exits.some(e=>Math.hypot(spot.x-e.pos.x,spot.y-e.pos.y)<e.radius+6))view=spot;
    }
    check(view,'no line of sight');p.pos=view;
    p.facing=p.facingPrev=Math.atan2(death.y-view.y,death.x-view.x);
    subject.facing=subject.facingPrev=p.facing+Math.PI;
    const skill=p.skills.find(k=>k?.def.baseDamage)??p.skills.find(Boolean);
    const focus={x:death.x+(view.x-death.x)*.17,y:death.y-5},span=216;
    const label='The assault is broken!',xp='+'+(40+zone.level*30)+' xp',caption=label+' '+xp;
    const ink=new Set(),issued=[],say=w.text.bind(w);
    w.text=(at,txt,...args)=>{issued.push({txt,kind:args[2]});return say(at,txt,...args);};
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true),draw=i=>{const restore=seedGlobalRandom(11853+i);try{return cam.render(focus,span);}finally{restore();}};
    w.flashes=[];w.notices=[];w.texts=[];
    for(let i=0;i<8;i++)draw(i);
    const frames=[],tiles=[];let birth=-1,seen=0,original,deathAt;
    for(let i=0;i<=222;i++){
      const restore=seedGlobalRandom(9191+i);
      try{
        if(i===36){
          check(w.waveActive&&w.countedEnemies().length===1&&!subject.dead,'not the last living enemy');
          p.aimPos={...subject.pos};
          for(let j=0;j<24&&!subject.dead;j++)w.resolveHit(p,skill,subject,1,0,{physical:1e7},true);
          deathAt={...subject.pos};check(subject.dead,'survived the last hit '+subject.defId);
        }
        w.update(1/60);
      }finally{restore();}
      check(w.zone.id===zone.id,'left the arena');
      const art=w.flashes.filter(f=>f.fx===fx);
      if(w.objectiveDone&&birth<0){
        birth=i;
        check(i===36&&subject.dead&&!w.waveActive&&w.completedObjectives.has(zone.id),'incorrect completion tick');
        check(before?issued.some(e=>e.txt===caption):issued.some(e=>e.txt===xp&&e.kind==='xp'),'reward mismatch '+JSON.stringify(issued));
        if(!before){
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(f=>f.fx===fx);
          check(art.length===1&&wire&&Math.hypot(wire.p[0]-deathAt.x,wire.p[1]-deathAt.y)<1,'no replicated cue at the final casualty');
        }
      }
      if(before||i<36)check(!art.length,'unexpected cue');
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&birth>=0){
        originalCaption(r,s,w,tile,focus,span,false,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original assault caption',caption,tile);
      }
      if(!before){
        check(!issued.some(e=>e.txt.includes(label))&&!ink.has(caption),'old caption returned');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>100)seen++;
        }
      }
      const title=({0:'Last attacker',51:'The line breaks',81:'Collapse',117:'Settling',222:'Aftermath'})[i];
      if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
    }
    check(birth===36&&(before?original:seen>=4&&!w.flashes.some(f=>f.fx===fx)),'timing or visibility '+JSON.stringify({birth,seen}));
    const pairing={zone:zone.id,waves,focus,span,birth,deathAt,target:subject.defId};
    const motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line:74991}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(','),roster=cases.map(c=>c.key);
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--assault-finish-before'),
    cases.filter(c=>!ids||ids.includes(c.id)).map(c=>({...c,roster})),encounter);
};

// Fast regression checks without recording. Run with
// node --require tsx/cjs balance/assault-finish-review.cjs
if(require.main===module){
  const assert=require('node:assert/strict');
  const {makeSimWorld}=require('../src/sim/arena');
  const w=makeSimWorld('warrior',68560);
  const {TILESETS}=require('../src/data/tilesets');
  const {ASSAULT_BY_TILESET,assaultArt,isAssaultFinish}=require('../src/data/assaultFinish');
  const eligible=Object.keys(TILESETS).filter(k=>TILESETS[k].objectives?.some(o=>o.kind==='waves'&&o.weight>0));
  assert.deepEqual(Object.keys(ASSAULT_BY_TILESET).sort(),eligible.sort());
  assert.deepEqual(cases.map(row=>row.key).sort(),eligible);
  assert.equal(new Set(cases.map(row=>row.form)).size,eligible.length);
  for(const {key,form} of cases){
    assert.equal(assaultArt(key),form);
    assert(isAssaultFinish(form));
  }
  assert.equal(assaultArt('futureRealm'),'foldedStandard');
  assert.equal(assaultArt('constructor'),'foldedStandard');
  const announcements=[],say=w.text.bind(w);
  w.text=(pos,txt,...args)=>{announcements.push(txt);return say(pos,txt,...args);};
  w.zone={...w.zone,tileset:'forest'};
  for(const foe of w.countedEnemies())foe.dead=true;
  function finish(total,options={},silent=false){
    w.zone.objective={kind:'waves',waves:total,...options};
    w.wave=1;w.waveActive=true;w.objectiveDone=false;w.flashes=[];
    const foe=w.createMonster('zombie',3,'enemy');
    foe.pos={x:334,y:233};w.actors.push(foe);
    w.kill(foe,silent,w.player);
    w.updateObjective(.01);w.updateObjective(.01);
    assert.equal(w.waveActive,false);
    assert.equal(w.objectiveDone,total===1);
    return w.flashes.filter(f=>f.fx?.startsWith('world:fieldFinish_'));
  }
  assert.deepEqual(finish(0),[],'endless');
  assert.deepEqual(finish(2),[],'intermission');
  const [first,...others]=finish(1);
  assert.equal(others.length,0);
  assert.equal(first.fx,'world:fieldFinish_oakHost');
  assert.deepEqual(first.pos,{x:334,y:233});
  assert(w.completedObjectives.has(w.zone.id));
  assert.deepEqual(finish(1,{assaultFinish:'coalWings'}).map(f=>f.fx),['world:fieldFinish_coalWings']);
  assert.deepEqual(finish(1,{},true),[],'silent cleanup must not invent a death');
  assert(!announcements.some(line=>line.includes('The assault is broken!')));
  const deeds=Object.values(require('../src/quests/defs').QUESTS)
    .filter(q=>q.zone?.objective?.kind==='waves'&&q.fieldCue?.kind==='deed');
  assert(deeds.length>0);
  for(const q of deeds){
    w.activeQuests.push({zoneId:w.zone.id,questId:q.id,fieldDone:false});
    assert.equal(w.assaultFinish(null,q.zone.objective),undefined,q.id);
    w.activeQuests.pop();
  }
  console.log(eligible.length,'wave grounds,',deeds.length,'field deeds, intermission, endless, silent, replay and override checks passed');
}
