// Real field encounters with a controlled camera. Both tracks share the
// gameplay build. The reference track restores the legacy edge writer.
const batch=require('./combat-popup-batch.cjs');
exports.buildPlugins=mode=>require('./waymark-review.cjs').buildPlugins(mode);
exports.entry=require('./chamber-review.cjs').entry+`
import {collectAttention as trailPoints} from './world/attention';
import {allEncounterSpecs as trailSpecs} from './packages/registry';
import {adoptDenMouthKinds as trailDoors,adoptHuntRows as trailPacks,ventureAskRow as trailVenture} from './data/objectives';
import {lairOf as trailLair} from './engine/lairs';
import {DESCENT as trailDescent} from './packages/defs/descent';
import {mintCave as trailCave} from './engine/worldgen';
import {holdfastHostable as trailHost} from './world/zonePolicy';
import {holdfastTollCost as trailCost} from './packages/holdfast';
import {World as TrailWorld} from './engine/world';
import {buildManifest as trailManifest} from './packages/manifest';
import {makeAccount as trailAccount} from './meta/account';
import {bootSimEngine as trailBoot,classById as trailClass} from './sim/arena';
import {resetActorIdCounter as trailReset} from './engine/actor';
window.trailCourse={trailPoints,trailSpecs,trailDoors,trailPacks,trailVenture,trailLair,trailDescent,trailCave,trailHost,trailCost,
  create(pack,seed){
    trailBoot();trailReset();
    const account=trailAccount(),manifest=trailManifest(account,seed);
    for(const p of manifest.packages)p.enabled=p.id===pack;
    const w=new TrailWorld(account,Object.freeze(manifest));
    w.createPlayer(trailClass('warrior'),{startingCompanions:false});return w;
  }};`;

const cases=[];
function add(kind,key,mode,name,note,expected,extra={}){
  const id='trailmark-'+key.replaceAll('_','-')+'-'+mode;
  cases.push({id,kind,key,mode,name,note,expected,...extra});
}
const doors=[
  ["rootwild_seedbed_gate","seedRelease","Seedbed Hollow","forest","Two new leaves unwind around a lit seed."],
  ["ashen_kennel_gate","kennelSlack","Ashen Kennels","hell_steppes","A metal collar swings from a loose link."],
  ["arena_boss_ossuary_gate","organRest","Ossuary Court","desert","Bone pipes rise around a skull."],
  ["arena_boss_kiln_gate","cruciblePour","Crucible Chamber","volcanic","Molten metal tips from a dark crucible."],
  ["arena_boss_sump_gate","sumpDrain","Heart Sump","marsh","Twin runs of green water fall through a grate."],
  ["frostmaw_maw","mawThaw","Frostmaw","tundra","Frost teeth hang inside the entry."],
  ["hovel_door","hagBroom","Hag’s Hollow","marsh","Birch straw fans out below a crooked broom handle."],
  ["sphinx_gate","sphinxAnswer","Vault of the Asking","desert","A gilded eye peers through a split pyramid."],
  ["maze_gate","mazePass","Bull’s Maze","karst_reach","A squared labyrinth turns in the lintel."],
  ["wyrm_barrow_mouth","wyrmVent","Emberwyrm Barrow","volcanic","Fire coils between the horns of a wyrm."],
  ["spinney_bole","silkCurtain","Spinney","forest","Pale webbing hangs from the arch."],
  ["roost_crag","roostCinders","Drake Roost","highland","A red wing fans a bed of cinders."],
  ["trench_maw","trenchAir","Leviathan Trench","strand","Bubbles slip up between two curling fins."],
  ["kiln_maw","kilnShards","Urnfather’s Kiln","desert","A fired urn catches a flare at its lip."],
  ["bower_gate","bowerOpen","Scythe Court","jungle","Sickle leaves part over a fresh bud."],
  ["stamping_gap","herdDust","Stamping Ground","grassland","Two heavy hoof marks stamp in succession."],
  ["glacier_mouth","glacierSplit","Rimevault","tundra","An ice vein cleaves the glacier."],
  ["hunt_gate","huntTrail","Hunt’s Rest","taiga","Two antlers grow around the trail."],
  ["tide_hollow","ebbWrack","Tidewomb","beach","A tide breaks across the hollow."],
  ["drum_burrow","drumQuiet","Drumshell","beach","The hide of a drum pulses between two beaters."],
  ["windlass_gate","windlassLift","Chainworks","hell_steppes","A brass wheel turns inside a hanging chain."],
  ["geode_crack","geodeVein","Geode Sett","crystal","Violet crystal facets catch a traveling light."],
  ["wax_gate","waxFlow","Honeyfold","meadow","A drop falls from a honeycomb."],
  ["larder_crag","larderGrass","Pard’s Larder","needles","Three claw cuts open in tall grass."],
  ["midden_mouth","middenScatter","Baboon King’s Midden","needles","A bone trophy swings from a string of beads."],
  ["horn_gate","watchHush","Sleepless Watch","pinnacle","A watch horn sends out a widening call."]
];
for(const [door,art,title,biome,note]of doors)
  add('den',door,'approach',title+' · approaching the lair',note+' Follow the bearing until the doorway takes over.','mouth',{art,biome});
const packs=[
  ["rootwild_feeding_patch","foldLeaves","Rootwild Feeding Patch","forest","paired feeding leaves"],
  ["giants_cairn","cairnStones","Giant’s Cairn","downs","a stack of cairn stones"],
  ["barrow_watch","watchLantern","Barrow Watch","downs","a swinging lantern"],
  ["gnoll_moot","mootCord","Gnoll Moot","grassland","a braided trophy cord"],
  ["wellspring","springPetals","Wellspring","grassland","a flower on spring water"],
  ["marsh_leviathan","wallowReeds","Leviathan Wallow","marsh","a reed-lined pool"],
  ["rimewick_clutch","wickSnuff","Rimewick Clutch","tundra","a blue wick"],
  ["storm_crown","groundedFork","Storm Crown","pinnacle","forked lightning"]
];
for(const [key,art,title,biome,emblem]of packs){
  add('keepers',key,'claim',title+' · keeper trail','Find '+emblem+' inside the tracking brackets. Each gold tally stands for five keepers. Ivory notches count singles.',null,{art,biome});
  add('keepers',key,'last',title+' · final keeper','The last notch shines beneath '+emblem+'. The bearing retires with the last keeper.','last',{art,biome,terminal:true});
}
for(const [rank,key]of ['hamlet','village','borough'].entries()){
  const title=key[0].toUpperCase()+key.slice(1);
  for(const [mode,caption,note,expected]of [
    ['quiet','Unseen settlement','A warm window and an idle chimney mark a settlement awaiting discovery.','dormant'],
    ['muster','Gather the folk','A swinging bell calls the folk together. The lower rim shows preparation time.','muster'],
    ['raid','The raid begins','The bell gives way to a palisade as the first raiders enter.','muster assault'],
    ['peril','A last survivor','One hearth remains lit and the outer rim glows red.','assault'],
    ['grace','The last raiders','The field is still contested. Stray embers lift off the fence while the last wave disperses.','assault grace'],
    ['held','Safe again','The final embers fade away when the remaining raiders disperse.','grace'],
    ['lost','Last hearth lost','The bearing withdraws when there are no survivors to defend.','assault'],
  ])add('borough',key,mode,title+' · '+caption,note,expected,{rank,terminal:['held','lost'].includes(mode)});
}
const beasts=[
  ['wilds_behemoth','Gorehorn','splitHoof','split hooves and ochre clods'],
  ['hunt_knucker','Knucker','scaleLoop','overlapping scale ridges and beads of river water'],
  ['hunt_barghest','Barghest','sootPad','soot-black pads and rising ash'],
  ['hunt_wendigo','Wendigo','longDigits','long knuckle marks and pale splinters'],
  ['hunt_roc','Roc','downwash','wing-fanned dust and falling quills'],
  ['hunt_chimera','Chimera','mixedSpoor','mismatched paw, hoof and serpent marks'],
  ['hunt_draugr','Draugr','ironHeel','iron boot treads and loose rivet-shaped grit'],
];
for(let n=0;n<3;n++)add('tracks','trail','sign-'+(n+1),'Great Hunt · track '+(n+1),
  'Impressions press into the earth in sequence. The rim counts tracks already read without giving away the beast.','trail',{found:n});
for(const [monster,title,sign]of beasts){
  add('quarry',monster,'sighted',title+' · sighted','The revealed beast wears its own profile. Inspect it for its name and remaining life.','standing',{monster,sign});
  for(let phase=0;phase<(sign==='sootPad'?3:sign==='ironHeel'?1:2);phase++)
    add('quarry',monster,'flight-'+(phase+1),title+' · retreat '+(phase+1),'The live retreat breaks into a running cadence, with trailing streaks and a wound gauge.','standing running',{monster,sign,phase});
}
for(const [key,gate]of Object.entries({road:'bandit_tollgate',tithe:'durance_tithegate',gilded:'gilded_tollgate',sovereign:'sovereign_tollgate'})){
  const title=key[0].toUpperCase()+key.slice(1)+' toll';
  for(const [mode,caption,note,expected]of [
    ['short','Short purse','The empty catch hangs below the apparatus. Inspect it to read the exact price.','short'],
    ['ready','Price met','The catch fills and a gold check settles beneath the gate when the local purse reaches the price.','short ready'],
    ['hostile','Parley broken','A red bar shuts across the gate when a warden turns hostile.','ready hostile'],
  ])add('toll',key,mode,title+' · '+caption,note,expected,{gate});
}
add('shaft','delver','approach','Delver · descent platform','The lift repeatedly pays out its cable and sinks between rock faces. The shaft takes over at the edge of the field.','lower');
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('No matching trailmark encounters');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--trailmark-before'),selected,encounter);
};
function encounter(row){
  const {id,name,note,kind,key,mode,before,seed=771003}=row;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {camera,arenaStage,clearing}=window.pairedCombat;
  const {trailPoints,trailSpecs,trailDoors,trailPacks,trailVenture,trailLair,trailDescent,trailCave,trailHost,trailCost,create}=window.trailCourse;
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  const r=__game.renderer,opt=__game.settings();
  const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim];
  const reset=seedGlobalRandom(seed);
  try{
    const hunt=kind==='tracks'||kind==='quarry';
    const w=hunt?create('hunt',1907):kind==='toll'?create('holdfast',7317):makeSimWorld('warrior',kind==='den'||key==='storm_crown'?0x1a28:kind==='keepers'?60618:31671);
    const p=w.player,home=w.zone.id,terminal=row.terminal,approach=mode==='approach';
    p.invulnerable=true;w.classClaimNextAt=Infinity;w.clientActionHook=()=>{};
    const cam=camera(w,r,before,480,300,true),frames=[],tiles=[],trace=[],phases=new Set(),ink=[];
    const dt=1/60,spot=(x,y,rad=p.radius)=>w.findFreeSpot(w.clampPos({x,y},rad),rad,p.tier);
    let target,span=346,step=()=>{},end=()=>{},original,previousCaption,active=0,painted=0,inspected=false;
    let focusAt=()=>({...p.pos});
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    function vantage(at,radius=375){
      const choices=Array.from({length:24},(_,i)=>spot(at.x+radius*Math.cos(i*Math.PI/12),at.y+radius*Math.sin(i*Math.PI/12)));
      const score=q=>Math.abs(distance(q,at)-radius)+Math.abs(q.y-at.y)*.6;
      return choices.sort((a,b)=>score(a)-score(b))[0];
    }
    if(kind==='den'){
      const doorKey=key,den=trailDoors().get(key),lair=trailLair(den);
      const biome=row.biome;
      p.invulnerable=true;w.meta.xpNeeded=1e8;
      let door;
      const elevated=doorKey==='horn_gate'||doorKey==='midden_mouth';
      for(let i=0;i<(elevated?18:16)&&!door;i++){
        const seed=elevated?(doorKey==='horn_gate'?954101:954001)+i:616161+i;
        const zone=w.devMintTileset(biome,i,doorKey==='horn_gate'?16:12,{seed});
        if(!zone)continue;
        if(elevated&&!w.caveEntrances.some(m=>m.kind===doorKey))continue;
        w.loadZone(home);w.caveReturn=null;w.caveStack=[];
        const def=w.zoneMap[zone];
        if(doorKey==='maze_gate')def.layoutType='plains';
        if(!elevated)def.landmarks=[{landmark:lair.landmark,chance:1}];
        def.objective={kind:'lair',mouthKind:doorKey,lairId:den,title:name};
        w.completedObjectives.delete(zone);w.zoneMemory.delete(zone);w.loadZone(zone);
        door=w.caveEntrances.find(m=>m.kind===doorKey);
      }
      check(door&&!w.lairAskView()?.done,'expected an uncleared physical door');
      target=door.pos;
    }else if(kind==='keepers'){
      let subject;
      const registry=trailPacks().find(row=>row.lairId===key),lair=trailLair(key);
      const kin=registry.kin;
      const objective={kind:'lair',lairId:key,kin,title:name};
      if(key==='storm_crown'){
        // Use the same live mint window as the summit's habitat probe.
        for(let i=0;i<26&&!subject;i++){
          w.devMintTileset('pinnacle',i,16,{seed:954701+i});
          subject=w.actors.find(a=>a.defId==='levin_thegn'&&!a.dead&&a.tier===4);
        }
        check(subject&&w.actors.some(a=>a.defId==='stormcrown_caller'&&!a.dead&&a.tier===4),'no standing summit court');
        w.zone.objective=objective;
      }else{
        const zone=w.devMintTileset(row.biome,16,9,{seed:626262});
        w.loadZone(home);w.caveReturn=null;w.caveStack=[];
        const def=w.zoneMap[zone];
        def.landmarks=[{landmark:lair.landmark,chance:1}];def.objective=objective;
        w.zoneMemory.delete(zone);w.completedObjectives.delete(zone);w.loadZone(zone);
        subject=w.actors.find(a=>!a.dead&&a.team==='enemy'&&kin.includes(a.defId));
      }
      const live=w.actors.filter(a=>!a.dead&&a.team==='enemy'&&kin.includes(a.defId));
      check(live.length&&subject,'no keeper');
      if(mode==='last')for(const foe of live.slice(1))w.kill(foe,true,p);
      target=live[0].pos;
      step=i=>{if(terminal&&i===126)w.kill(live[0],true,p);};
    }else if(kind==='borough'){
      w.loadZone('crossroads');
      const at=clearing(w,p,96,[],515),def=trailSpecs().find(d=>d.borough),spec=def.borough,scale=def.scales[row.rank];
      w.actors=[p];w.encounters=[];w.zone.objective={kind:'none'};
      const e={def,scale,pos:{...at},phase:'dormant',radius:scale.startRadius,timer:0,maxTimer:0,spawnTimer:0,kills:0,bonusUsed:0,spawned:new Set()};
      w.encounters.push(e);w.materializeBorough(e);w.markDoodadsChanged();
      target=at;
      const folk=w.boroughFolkAlive(e);
      if(mode!=='quiet'){
        p.pos={x:at.x-94,y:at.y+19};w.update(dt);check(e.phase==='open','no muster');
        if(mode==='raid')e.timer=.8;
        if(!['muster','raid'].includes(mode)){
          e.timer=.02;for(let j=0;j<100;j++)w.update(dt);
          check(e.bo.stage==='assault'&&e.spawned.size>0,'no assault');
          if(mode==='held'){e.timer=.01;w.update(dt);e.bo.graceUntil=w.time+2.1;}
          if(mode==='grace')e.timer=.85;
          step=i=>{
            if(mode==='peril'&&i===48)for(const f of folk.slice(1))w.kill(f,true,p);
            if(mode==='lost'&&i===126)for(const f of folk)w.kill(f,true,p);
          };
        }
      }
      end=()=>{if(mode==='peril')check(w.boroughFolkAlive(e).length===1,'last survivor');};
    }else if(hunt){
      const zone='crossroads',hf=w.sim.huntField,track=kind==='tracks';
      const monster=row.monster??'wilds_behemoth',species=hf.surge().beasts.find(b=>b.defId===monster);
      w.loadZone(zone);w.actors=[p];w.zone.objective={kind:'none'};
      const phase=row.phase??0;
      hf.restore({seq:1,hunt:{id:'trailmark_hunt',beastDefId:monster,faction:species.faction,lairZoneId:zone,
        lairCoord:{x:0,y:0},currentZoneId:zone,revealed:!track,tracksTotal:3,tracksFound:track?row.found:3,lifeFrac:1,phaseIdx:phase-1}});
      const at=clearing(w,p,120,[],550)??arenaStage(w);w.farPoint=()=>({...at});w.placeHuntContent(w.zone);
      if(track)target=w.huntFootprintView().pos;
      else{
        const a=w.huntBeast;check(a,'no beast');a.pos={...at};target=a.pos;
        if(row.phase!==undefined){
          const ph=a.brain.phases[phase];check(ph?.flee,'no retreat '+phase);
          a.life=a.maxLife()*(ph.atLifeFrac+.025);
          const goal=w.nearestExit(at).pos,angle=Math.atan2(at.y-goal.y,at.x-goal.x);
          p.pos=spot(at.x+390*Math.cos(angle),at.y+390*Math.sin(angle));
          // Trigger a real phase crossing on the distant beast. The AI owns
          // retreat, direction and speed. The view follows the pursuer.
          step=i=>{
            if(i===51)a.life=a.maxLife()*(ph.atLifeFrac-.02);
            if(i>=51)window.popupBatch.updateAI(a,w,dt);
          };
          end=()=>check(a.aiPhaseIdx===phase,'retreat did not trigger');
        }
      }
    }else if(kind==='toll'){
      const gate=row.gate;
      for(let i=1;i<22;i++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
      w.devTravelTo('crossroads');
      const plane=gate==='durance_tithegate'?'underworld':'surface';
      if(plane==='underworld')w.devTravelToDimension(plane);
      const visited=new Set();
      for(let i=0;i<10&&!trailHost(w.zone);i++){
        visited.add(w.zone.id);
        const next=w.zone.exits.find(e=>!e.lock&&!visited.has(e.to)&&w.zoneMap[e.to]&&(w.zoneMap[e.to].dimension??'surface')===plane);
        check(next,'no host past '+w.zone.id);w.devTravelTo(next.to);
      }
      const hf=w.sim.holdfastField,info=hf.devForce(w.zone);check(info,'no gate on '+w.zone.id);
      info.defId=gate;
      check(w.devForceHoldfast(),'gate placement');
      const venture=trailVenture('holdfast'),stamp=venture.standing(w,w.zone);
      check(stamp,'unbound gate');
      w.zone.objective={kind:'venture',venture:'holdfast',key:stamp,title:venture.title(w,w.zone)};
      w.objectiveDone=false;
      const def=hf.def(gate),tint=def.unlock.tint??'coarse',cost=trailCost(def,w.zone.level);
      const purse=w.localSeat.meta.essences;
      for(const k of Object.keys(purse))purse[k]=0;
      if(def.unlock.tint)purse.coarse=cost*6;
      if(mode==='hostile')purse[tint]=cost;
      const keeper=w.actorById(w.holdfastSite.keeperId);
      end=()=>{
        const v=w.ventureAskView();
        check(w.objectiveText()===(mode==='hostile'?v.title:v.label),'wrong parley information');
      };
      target=w.ventureAskView().pos;
      step=i=>{
        if(i===48&&mode==='ready')purse[tint]=cost;
        if(i===48&&mode==='hostile')keeper.aiAwakened=true;
      };
    }else{
      p.level=28;w.devMintTileset('meadow',0,19,{seed:53831});w.update(dt);
      const surface=w.zone,overlay={seed:33451,gate:()=>({active:true,pressure:1,ignitionMul:1,share:1,severityMul:1,concurrencyMul:1})};
      const field=w.sim.descentField??(w.sim.descentField=trailDescent.world.overlay(overlay));
      field.delverAllowed=()=>true;field.delverChanceNow=()=>1;
      const cave=trailCave(surface,33459,'cave_review_shaft');
      cave.objective={kind:'clear'};cave.noDeeper=false;w.caveMap[cave.id]=cave;
      w.caveReturn={zoneId:surface.id,pos:{...p.pos}};w.loadZone(cave.id,surface.id);
      target=w.descentShaftView().pos;
    }
    w.meta.xpNeeded=1e8;
    if(kind!=='borough')w.encounters=[];
    if(row.phase===undefined)p.pos=vantage(target,kind==='borough'?465:360);
    if(approach){
      // Pan from the player into the actual world landmark at the end.
      const from={...p.pos},to={...target};
      focusAt=i=>{
        const a=Math.max(0,Math.min(1,(i-87)/91)),u=a*a*(3-2*a);
        return {x:from.x*(1-u)+to.x*u,y:from.y*(1-u)+to.y*u};
      };
    }
    r.padAim={x:-1e6,y:-1e6};r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    // Keep unrelated discoveries queued while we inspect the field bearing.
    w.nextBearingAt=Infinity;
    w.classClaimNextAt=Infinity;w.flashes=[];w.texts=[];w.notices=[];p.invulnerable=true;
    const reader=Object.create(r);
    reader.captureViewport={w:480,h:300};reader.uiToCss=1;reader.hudClusterRects=[];reader.hudMouse={x:-1e5,y:-1e5};reader.padAim=null;
    const marks=[6,36,84,129,180];
    for(let j=0;j<4;j++)cam.render(p.pos,span);
    for(let i=0;i<204;i++){
      const restore=seedGlobalRandom(99213+i);
      try{
        step(i);w.update(dt);if(i%3)continue;
        const focus=focusAt(i),tile=cam.render(focus,span),c=tile.getContext('2d');
        const pt=trailPoints(w).find(x=>x.waymark?.kind===kind),m=pt?.waymark;
        reader.canvas=tile;reader.ctx=c;
        reader.toScreen=pos=>({x:240+(pos.x-focus.x)*480/span,y:150+(pos.y-focus.y)*480/span});
        const old=c.fillText;c.fillText=function(s,...args){ink.push(s);return old.call(this,s,...args);};
        const image=c.getImageData(0,0,480,300).data;
        reader.drawAttentionPointers(w);
        const pos=pt&&reader.toScreen(pt.pos);
        if(pt&&(pos.x< -24||pos.x>504||pos.y< -24||pos.y>324)){
          const anchor=reader.attentionAnchor(pos,!before);
          let diff=0;const data=c.getImageData(0,0,480,300).data;
          for(let y=Math.round(anchor.y)-21;y<=anchor.y+21;y++)for(let x=Math.round(anchor.x)-21;x<=anchor.x+21;x++){
            const b=4*(y*480+x);
            if(Math.abs(data[b]-image[b])+Math.abs(data[b+1]-image[b+1])+Math.abs(data[b+2]-image[b+2])>120)diff++;
          }
          if(diff>48)painted++;
          active++;phases.add(m.phase);
          if(i===84)previousCaption=pt.label??pt.glyph;
          if(row.art)check(m.art===row.art,'wrong motif '+m.art);
          if(row.sign)check(m.sign===row.sign,'wrong sign '+m.sign);
          if(kind==='tracks')check(!m.sign&&m.found===row.found,'trail identity leak');
          if(approach)check(i<180,'bearing persists on arrival');
          if(!before&&i===84){
            const copy=document.createElement('canvas');copy.width=480;copy.height=300;
            reader.ctx=copy.getContext('2d');reader.hudMouse=anchor;
            reader.ctx.fillText=s=>{if(s)inspected=true;};
            reader.drawAttentionPointers(w);reader.hudMouse={x:-1e5,y:-1e5};
          }
        }
        trace.push([i,focus,pt?{...pt.pos}:null,m?JSON.parse(JSON.stringify(m)):null]);
        c.fillText=old;
        if(i===84)original=cam.still('Earlier feedback',previousCaption,tile);
        if(marks.includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
        tiles.push({tile});
      }finally{restore();}
    }
    end();
    if(row.expected)check([...phases].join(' ')===row.expected,'unexpected phases '+[...phases]);
    const migrated=kind==='quarry'&&w.sim.huntField.peek()?.currentZoneId!==w.zone.id;
    check(terminal||migrated?!trace.at(-1)[3]:trace.at(-1)[3],'incorrect endpoint');
    check(active>28&&painted>active*.8,'missing bearing '+painted+'/'+active);
    check(previousCaption&&(before?ink.includes(previousCaption):!ink.length),'unexpected ink '+ink.slice(0,4)+' '+previousCaption);
    check(before||inspected,'no inspection');
    const pairing={trace,span},motion=cam.pack(tiles,[{label:name,seconds:terminal?2.1:.8}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=[{file:'src/render/renderer.ts',line:mode==='quiet'?2541:2547}];
    return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,previousCaption,
      recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{
    [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim]=save;
    reset();
  }
}
// Optional visual QA. Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-trailmark-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        // Use the ground truth position from the reference simulation.
        const {pairing}=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.original.json'),'utf8'));
        const [,cam,pos]=pairing.trace[[2,12,28,43,60][frame]];
        const p=pos??pairing.trace[28][2],k=480/pairing.span;
        const x=Math.min(446,Math.max(34,240+(p.x-cam.x)*k));
        const y=Math.min(266,Math.max(96,150+(p.y-cam.y)*k));
        return [row.frames[frame].image,x,y];
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=154,h=154;
        c.width=w*5;c.height=h*Math.ceil(list.length/5);
        for(const [i,[img,x,y]] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,x-32,y-32,64,64,i%5*w,Math.floor(i/5)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
