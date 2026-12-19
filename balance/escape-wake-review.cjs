// One crossing of a minted onward exit per eligible origin. Recreate the original
// reward line only in the before build. No captions or substituted art in after.
const batch=require('./combat-popup-batch.cjs');
const cases=[
  {"key":"deepwood","form":"briarUnhook","note":"A thorn hook uncoils, letting the briar spring back into the old wood.","id":"escape-deepwood","name":"Deepwood / briar unhook"},
  {"key":"downs","form":"woolSlip","note":"A twist of fleece catches, unravels and floats away in small curls.","id":"escape-downs","name":"Downs / wool slip"},
  {"key":"farmland","form":"wheatSheaf","note":"The binding slips from a sheaf. Golden heads fan apart and loose kernels scatter.","id":"escape-farmland","name":"Farmland / wheat sheaf"},
  {"key":"needles","form":"needlePass","note":"Slender slate teeth draw apart and tumble into scree.","id":"escape-needles","name":"Needles / needle pass"},
  {"key":"forest","form":"acornLift","note":"Acorn caps pop loose and oak leaves carry them clear.","id":"escape-forest","name":"Forest / acorn lift"},
  {"key":"gloamwood","form":"mothVeil","note":"Lunar moths take flight from a torn veil of shadow.","id":"escape-gloamwood","name":"Gloamwood / moth veil"},
  {"key":"hallowfield","form":"lanternRun","note":"A jack-o’-lantern swings loose from a curled vine and trails sparks.","id":"escape-hallowfield","name":"Hallowfield / lantern run"},
  {"key":"mournstead","form":"mourningLace","note":"A funeral ribbon slips off its pin and streams back through the door.","id":"escape-mournstead","name":"Mournstead / mourning lace"},
  {"key":"gloam_manor","form":"keyTurn","note":"A brass key turns in a wrought lock. Its teeth slip free.","id":"escape-gloam-manor","name":"Gloam Manor / key turn"},
  {"key":"tundra","form":"snowFlurry","note":"A six-pointed frost lattice sheds an arm at a time in a flurry.","id":"escape-tundra","name":"Tundra / snow flurry"},
  {"key":"cinderlands","form":"ashTracks","note":"A glowing cinder burns down to flecks of grey ash.","id":"escape-cinderlands","name":"Cinderlands / ash tracks"},
  {"key":"desert","form":"sunPass","note":"A sliver of sunlight breaks through two shifting dune crests.","id":"escape-desert","name":"Desert / sun pass"},
  {"key":"sandsea","form":"sandSpiral","note":"A small dust devil comes unwound in the runner’s wake.","id":"escape-sandsea","name":"Sandsea / sand spiral"},
  {"key":"saltflat","form":"saltCrust","note":"Crystals flake away from the edge of a broken salt crust.","id":"escape-saltflat","name":"Saltflat / salt crust"},
  {"key":"hivesands","form":"hornetVeil","note":"Striped hornets leave their wax cells and peel away from the track.","id":"escape-hivesands","name":"Hivesands / hornet veil"},
  {"key":"tableland","form":"mesaSteps","note":"Ochre steps crumble from the threshold inward.","id":"escape-tableland","name":"Tableland / mesa steps"},
  {"key":"courtland","form":"courtScreen","note":"Inlaid folding screens concertina to either side.","id":"escape-courtland","name":"Courtland / court screen"},
  {"key":"jungle","form":"vineCanopy","note":"Hanging vines swing wide, losing drops of dew.","id":"escape-jungle","name":"Jungle / vine canopy"},
  {"key":"mire","form":"rushPass","note":"Cattails bend at the waterline as a wake ripples past.","id":"escape-mire","name":"Mire / rush pass"},
  {"key":"wasteland","form":"hornShed","note":"The bindings split off a scorched horn. Its tip dwindles to smoke.","id":"escape-wasteland","name":"Wasteland / horn shed"},
  {"key":"grindfields","form":"cogSlip","note":"Two interlocked cogs turn free and coast to a stop.","id":"escape-grindfields","name":"Grindfields / cog slip"},
  {"key":"siegefront","form":"siegeCords","note":"A taut cross-lashing snaps and its ends whip back against the posts.","id":"escape-siegefront","name":"Siegefront / siege cords"},
  {"key":"hell_steppes","form":"coalHooves","note":"Cloven prints burn briefly in the soot behind the runner.","id":"escape-hell-steppes","name":"Hell Steppes / coal hooves"},
  {"key":"caul","form":"membraneTear","note":"A pearly membrane stretches into fine threads and pulls apart.","id":"escape-caul","name":"Caul / membrane tear"},
  {"key":"river_of_flame","form":"lavaSoles","note":"A trail of liquid fire darkens into islands of basalt.","id":"escape-river-of-flame","name":"River of Flame / lava soles"},
  {"key":"beach","form":"scallopTide","note":"A scallop opens into a fan of foam and washes away.","id":"escape-beach","name":"Beach / scallop tide"},
  {"key":"meadow","form":"daisyWake","note":"A daisy comes apart petal by petal along the path.","id":"escape-meadow","name":"Meadow / daisy wake"},
  {"key":"glimmervale","form":"spriteScatter","note":"A clutch of little lights escapes a bellflower and scatters in arcs.","id":"escape-glimmervale","name":"Glimmervale / sprite scatter"},
  {"key":"heartwood","form":"amberSap","note":"Amber stretches from split heartwood and snaps into beads.","id":"escape-heartwood","name":"Heartwood / amber sap"},
  {"key":"petalfields","form":"roseSpiral","note":"A rose opens and its outer petals spiral away.","id":"escape-petalfields","name":"Petalfields / rose spiral"},
  {"key":"stalkwood","form":"stalkLadder","note":"Paired blades fold away from the joints of a bending stalk.","id":"escape-stalkwood","name":"Stalkwood / stalk ladder"},
  {"key":"mulchreach","form":"mulchPeel","note":"Layers of bark peel back from a bed of glowing spores.","id":"escape-mulchreach","name":"Mulchreach / mulch peel"},
  {"key":"rootways","form":"rootArch","note":"Forked roots lift in sequence to uncover the way.","id":"escape-rootways","name":"Rootways / root arch"},
  {"key":"formicary","form":"antColumn","note":"A line of ants breaks formation, splitting around the fleeing tracks.","id":"escape-formicary","name":"Formicary / ant column"},
  {"key":"undergrowth","form":"fernCoil","note":"A pair of fiddleheads rolls back into tight green spirals.","id":"escape-undergrowth","name":"Undergrowth / fern coil"},
  {"key":"peninsula","form":"gullLift","note":"A pair of white gulls lifts clear of a windblown shelf.","id":"escape-peninsula","name":"Peninsula / gull lift"},
  {"key":"strand","form":"breakerCurl","note":"A breaker curls behind the last step and breaks into spray.","id":"escape-strand","name":"Strand / breaker curl"},
  {"key":"brine_flats","form":"brineBubbles","note":"Small salt blisters swell and burst against the returning tide.","id":"escape-brine-flats","name":"Brine Flats / brine bubbles"},
  {"key":"mangrove_tangle","form":"propRoots","note":"Looping prop roots rise from the mud, trailing dark drips.","id":"escape-mangrove-tangle","name":"Mangrove Tangle / prop roots"},
  {"key":"drowned_margin","form":"anemone","note":"Anemone tendrils recoil in a wave. Pearls tumble off their tips.","id":"escape-drowned-margin","name":"Drowned Margin / anemone"},
  {"key":"deepsea","form":"jellyVeil","note":"A translucent bell pulses away with luminous filaments in tow.","id":"escape-deepsea","name":"Deepsea / jelly veil"},
  {"key":"overpass","form":"ropeBridge","note":"A rope span goes slack. Its loose planks tumble end over end.","id":"escape-overpass","name":"Overpass / rope bridge"},
  {"key":"geyser_fields","form":"geyserBreathe","note":"A narrow spout releases its pressure in two plumes of steam.","id":"escape-geyser-fields","name":"Geyser Fields / geyser breathe"},
  {"key":"char_reach","form":"charSplints","note":"A blackened log splits, shedding tiny tongues of fire.","id":"escape-char-reach","name":"Char Reach / char splints"},
  {"key":"sanguine","form":"bloodThread","note":"A crimson ligature unwinds. Its pulse recedes into the severed ends.","id":"escape-sanguine","name":"Sanguine / blood thread"},
  {"key":"gutworks","form":"gutValves","note":"Soft ribbed valves draw back, one fold after another.","id":"escape-gutworks","name":"Gutworks / gut valves"},
  {"key":"karst_reach","form":"caveDrip","note":"Limestone points withdraw, leaving a string of sparkling drops.","id":"escape-karst-reach","name":"Karst Reach / cave drip"},
  {"key":"petrified_weald","form":"fossilFrond","note":"Stone leaflets crack from a pale fossil stem in sequence.","id":"escape-petrified-weald","name":"Petrified Weald / fossil frond"},
  {"key":"volcanic","form":"obsidianShell","note":"Glassy black plates break away to show cooling orange seams.","id":"escape-volcanic","name":"Volcanic / obsidian shell"},
  {"key":"wyrmfields","form":"scaleCast","note":"Overlapping scales lift off a curling tail and flutter away.","id":"escape-wyrmfields","name":"Wyrmfields / scale cast"},
  {"key":"grassland","form":"grassSeeds","note":"A gust bends the high grass flat and lifts its seeds.","id":"escape-grassland","name":"Grassland / grass seeds"},
  {"key":"aether","form":"starFold","note":"A line of stars folds into a single spark that winks out.","id":"escape-aether","name":"Aether / star fold"},
  {"key":"aether_spires","form":"chimeFlight","note":"Crystal chimes swing at different rates and shed their light.","id":"escape-aether-spires","name":"Aether Spires / chime flight"},
  {"key":"aether_drift","form":"nimbusSlip","note":"A bank of small clouds parts into trailing wisps.","id":"escape-aether-drift","name":"Aether Drift / nimbus slip"},
  {"key":"aether_vesper","form":"eveningMoon","note":"A silver crescent slips through the last band of dusk.","id":"escape-aether-vesper","name":"Aether Vesper / evening moon"},
  {"key":"galestream","form":"windFeather","note":"A vane comes apart along its quill, swept into spiralling air.","id":"escape-galestream","name":"Galestream / wind feather"},
  {"key":"aether_bastion","form":"keepGrate","note":"A gilded portcullis rises tooth by tooth.","id":"escape-aether-bastion","name":"Aether Bastion / keep grate"},
  {"key":"aether_gloria","form":"dawnFans","note":"Two pleated sun fans unfurl, then fold away into dawn light.","id":"escape-aether-gloria","name":"Aether Gloria / dawn fans"},
  {"key":"aether_seraphal","form":"plumeGate","note":"White pinions sweep aside. Two long feathers glide free.","id":"escape-aether-seraphal","name":"Aether Seraphal / plume gate"},
  {"key":"aether_civitas","form":"skyArcade","note":"An arcade of ivory arches recedes into bright haze.","id":"escape-aether-civitas","name":"Aether Civitas / sky arcade"},
];
function prepare(key,index,api,check){
  const {placeZoneAt,TILESETS,makeSimWorld}=api,seed=69215+index*73;
  const w=makeSimWorld('warrior',seed),p=w.player,anchor=w.zone;
  const dimension=TILESETS[key].realm;
  p.invulnerable=true;w.meta.xpNeeded=1e8;
  const options={tileset:key,level:12,noWeave:true,...(dimension?{dimension}:{})};
  function mint(offset,from,extra){
    const z=placeZoneAt({x:anchor.map.x+offset,y:anchor.map.y+1},from,w.zoneMap,w.nextGenId++,{...options,seed:seed+offset,...extra});
    check(z!==from,'no road');
    w.zoneMap[z.id]=z;w.devMintedZones.add(z.id);return z;
  }
  const source=mint(3,anchor,{objectivePool:['escape'],noBackEdge:!!dimension});
  const destination=mint(4,source,{objectivePool:['clear'],linkBack:true,...(!dimension&&index%4===0?{tileset:key==='forest'?'downs':'forest'}:{})});
  check(source.objective.kind==='escape'&&source.tileset===key,'wrong origin '+source.tileset+' '+source.objective.kind);
  w.loadZone(source.id,anchor.id);
  const out=w.exits.find(e=>e.to===destination.id);
  check(out&&!w.objectiveDone,'no onward exit '+JSON.stringify(source.exits));
  w.updateObjective(w.escapeTimer+.01);
  p.pos={...out.pos};
  const start={...out.pos};
  return {w,p,source,destination,out,start};
}
exports.entry=require('./field-dispatch-review.cjs').entry+`
import {placeZoneAt as escapePlace} from './engine/worldgen';
import {TILESETS as escapeTiles} from './data/tilesets';
import { VIS_CFG as escapeVisuals } from './render/vis/visConfig';
window.escapeCourse={ground:escapeVisuals.ground,placeZoneAt:escapePlace,TILESETS:escapeTiles,prepare:${prepare.toString()}};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-escape-reward',enforce:'pre',
  transform(src,id){
    if(id.split('?')[0].replaceAll('\\','/').endsWith('/src/engine/world.ts'))
      return src.replace("      const illustrated = this.hasPendingFieldDeed(escaped.id);\n      if (!illustrated) this.escapeWake(escaped);\n      this.text(vec(this.player.pos.x, this.player.pos.y - 70), `+${bonus} xp`, '#ffd700', 16, 'xp');","      const illustrated = this.hasPendingFieldDeed(escaped.id);\n      this.text(vec(this.player.pos.x, this.player.pos.y - 70),\n        illustrated ? `+${bonus} xp` : `Escaped ${escaped.name}! +${bonus} xp`,\n        '#ffd700', 16, illustrated ? 'xp' : undefined);");
  }
}]:[];

function encounter({key,form,id,name,note,before,roster}){
  const {camera,originalCaption}=window.pairedCombat,{makeSimWorld,seedGlobalRandom}=window.familyReview;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds];
  // The synchronous camera does not yield to the browser between frames.
  // Finish the native ground bake before drawing either side of the comparison
  // so transient flat stand-ins cannot masquerade as part of the effect.
  const ground=window.escapeCourse.ground,{asyncUpload,bakeBudgetMs}=ground;
  const index=roster.indexOf(key),undo=seedGlobalRandom(85100+index);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const api=window.escapeCourse,expected=Object.keys(api.TILESETS).filter(k=>api.TILESETS[k].objectives.some(o=>o.kind==='escape'&&o.weight>0));
    check(expected.length===roster.length&&expected.every(k=>roster.includes(k)),'escape roster changed');
    const {w,p,out,start,source,destination}=api.prepare(key,index,{...api,makeSimWorld},check);
    const xp='+'+(40+source.level*30)+' xp',caption='Escaped '+source.name+'! '+xp,fx='world:fieldFinish_'+form;
    const ink=new Set(),issued=[],say=w.text.bind(w);
    w.text=(pos,txt,...args)=>{issued.push({txt,kind:args[2]});return say(pos,txt,...args);};
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true),tiles=[],frames=[],span=276;
    const theta=Math.atan2(w.arena.h/2-start.y,w.arena.w/2-start.x);
    const approach=n=>({x:start.x+n*Math.cos(theta),y:start.y+n*Math.sin(theta)});
    let focus=approach(45),back,land,seen=0,original;
    const draw=i=>{const restore=seedGlobalRandom(6015+i);try{return cam.render(focus,span);}finally{restore();}};
    p.pos=approach(56);p.facing=p.facingPrev=theta+Math.PI;
    for(let i=0;i<6;i++)draw(i);
    for(let i=0;i<=222;i++){
      const restore=seedGlobalRandom(9560+i);
      try{
        if(i<36)p.pos=approach(56-i*1.43);
        if(i===36){
          check(w.zone===source&&!w.completedObjectives.has(source.id),'already paid');
          w.travelThrough(out);p.invulnerable=true;land={...p.pos};
          back=w.exits.find(e=>e.to===source.id)?.pos;
          check(w.zone.id===destination.id&&w.completedObjectives.has(source.id)&&back,'no exit credit');
          focus={x:(land.x+back.x)*.5,y:(land.y+back.y)*.5};
          check(issued.some(e=>before?e.txt===caption:e.txt===xp&&e.kind==='xp'),'missing reward '+JSON.stringify(issued));
          if(!before){
            const wire=window.odysseyCourse.campaignPacket(w,1).flashes.filter(f=>f.fx===fx);
            check(wire.length===1&&Math.hypot(wire[0].p[0]-land.x,wire[0].p[1]-land.y)<1,'missing arrival on wire');
          }
        }
        w.update(1/60);
      }finally{restore();}
      const art=w.flashes.filter(f=>f.fx===fx);
      if(before||i<36)check(!art.length,'unexpected escape wake');
      else if(i===36){
        check(art.length===1&&art[0].recoveryCueTier===p.tier,'wrong arrival tier');
        const f=art[0],a=f.facing;
        check(Math.hypot(f.pos.x-f.radius*Math.cos(a)-back.x,f.pos.y-f.radius*Math.sin(a)-back.y)<1,'missed gateway');
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&land){
        originalCaption(r,s,w,tile,focus,span,false,caption,ink);
        if(!original&&ink.has(caption))original=cam.still('Original escape credit',caption,tile);
      }
      if(!before){
        check(!issued.some(e=>e.txt.includes('Escaped '+source.name))&&!ink.has(caption),'old caption returned');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;
          try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>150)seen++;
        }
      }
      const title=({0:'Onward exit',54:'Crossing',81:'Release',120:'Trailing edge',222:'Arrival'})[i];
      if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
    }
    check(w.zone.id===destination.id&&(before?original:seen>=5&&!w.flashes.some(f=>f.fx===fx)),'timing or visibility '+seen);
    const pairing={from:source.id,to:destination.id,start,back,land,focus,span};
    const motion=cam.pack(tiles,[{label:name,seconds:.6}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line:63268}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(','),roster=cases.map(c=>c.key);
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--escape-wake-before'),
    cases.filter(c=>!ids||ids.includes(c.id)).map(c=>({...c,roster})),encounter);
};

// node --require tsx/cjs balance/escape-wake-review.cjs
// Check the cases that must NOT emit a trail together with author overrides.
if(require.main===module){
  const assert=require('node:assert/strict');
  const {makeSimWorld}=require('../src/sim/arena');
  const {seedGlobalRandom}=require('../src/sim/rng');
  const {placeZoneAt}=require('../src/engine/worldgen'),{TILESETS}=require('../src/data/tilesets');
  const {escapeWakeFor,ESCAPE_WAKES,isEscapeWake}=require('../src/data/escapeWake');
  const eligible=Object.keys(TILESETS).filter(k=>TILESETS[k].objectives.some(o=>o.kind==='escape'&&o.weight>0)).sort();
  assert.deepEqual(eligible,Object.keys(ESCAPE_WAKES).sort());
  assert.deepEqual(eligible,cases.map(c=>c.key).sort());
  assert.equal(eligible.length,new Set(cases.map(c=>c.form)).size);
  for(const {key,form} of cases){
    assert.equal(escapeWakeFor(key),form);
    assert(isEscapeWake(form));
  }
  assert.equal(escapeWakeFor('constructor'),'looseStrap');
  const restore=seedGlobalRandom(85100);
  try{
    const {w,source,destination,out}=prepare('deepwood',0,{makeSimWorld,placeZoneAt,TILESETS},assert);
    const count=()=>w.flashes.filter(f=>f.fx?.startsWith('world:fieldFinish_')&&isEscapeWake(f.fx.slice('world:fieldFinish_'.length)));
    const cross=()=>{
      const exit=w.exits.find(e=>e.to===destination.id);assert(exit);
      w.travelThrough(exit);assert.equal(w.zone.id,destination.id);
    };
    const earned=()=>w.completedObjectives.has(source.id);
    const reset=from=>{
      w.completedObjectives.delete(source.id);w.loadZone(source.id,from);
    };
    assert.equal(source.tileset,'deepwood');assert.equal(destination.tileset,'forest');
    w.travelThrough(out);
    assert(earned());assert.deepEqual(count().map(f=>f.fx),['world:fieldFinish_briarUnhook']);
    w.loadZone(source.id);cross();assert.equal(count().length,0,'duplicate reward');
    reset(destination.id);cross();
    assert(!earned());assert.equal(count().length,0,'retreat');
    reset(destination.id);
    source.objective={...source.objective,exit:'any',escapeWake:'ropeBridge'};
    cross();assert(earned());assert.deepEqual(count().map(f=>f.fx),['world:fieldFinish_ropeBridge']);
    const deeds=Object.values(require('../src/quests/defs').QUESTS)
      .filter(q=>q.zone?.objective?.kind==='escape'&&q.fieldCue?.kind==='deed');
    assert(deeds.length>0);
    for(const q of deeds){
      reset();w.activeQuests=[{zoneId:source.id,questId:q.id,fieldDone:false}];
      cross();assert(earned());assert.equal(count().length,0,q.id);
    }
    w.activeQuests=[];w.flashes=[];w.exits=[];
    w.escapeWake({...source,objective:{kind:'escape',interval:[1,2]},tileset:undefined});
    const wake=count()[0];
    assert.equal(wake.fx,'world:fieldFinish_looseStrap');assert.equal(wake.radius,68);
    assert.equal(wake.facing,w.player.facing);
    console.log(eligible.length,'routes,',deeds.length,'vocation quests, retreat, replay, authored exit and one-way fallback passed');
  }finally{restore();}
}
