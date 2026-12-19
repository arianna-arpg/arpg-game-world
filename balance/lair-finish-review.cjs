const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./field-dispatch-review.cjs').entry+`
import {adoptHuntRows as huntRows} from './data/objectives';
import {lairOf as huntLair} from './engine/lairs';
import {MONSTERS as lairBestiary} from './data/monsters';
import {rollCryptResident} from './data/lonecrypt';
import {islandAtCell} from './world/voyage';
import {QUESTS as lairQuests} from './quests/defs';
window.lairCourse={huntRows,huntLair,lairBestiary,rollCryptResident,islandAtCell,QUESTS:lairQuests};`;
// Rebuild the same game with the optional art assignments absent.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'original-lair-completions',enforce:'pre',
  transform(src,id){
    if(/\/src\/data\/(?:monsters|lairs|rootwildHabitats|rootwildMonsters|arenaBosses|commanders)\.ts$/.test(id.split('?')[0].replaceAll('\\','/')))
      return src.replace(/^\s*(?:huntFinish|bossFinish): (?:'[^']+'|finish),(?=\r?$)/gm,'');
  }
}]:[];
const cases=[
 {
  "key": "rootwild_feeding_patch",
  "form": "foldLeaves",
  "name": "Rootwild Feeding Patch",
  "note": "The vein of each feeding leaf goes slack, then the blades curl into the mulch.",
  "site": "forest",
  "mode": "hunt",
  "line": 74579,
  "id": "lair-rootwild-feeding-patch-finish"
 },
 {
  "key": "giants_cairn",
  "form": "cairnStones",
  "name": "Giant’s Cairn",
  "note": "The capstone tips first. The stacked stones slip into a low heap and the dust settles.",
  "site": "downs",
  "mode": "hunt",
  "line": 74579,
  "id": "lair-giants-cairn-finish"
 },
 {
  "key": "barrow_watch",
  "form": "watchLantern",
  "name": "Barrow Watch",
  "note": "A grave lantern swings down. Its wick gutters and a thin wisp escapes the hood.",
  "site": "downs",
  "mode": "hunt",
  "line": 74579,
  "id": "lair-barrow-watch-finish"
 },
 {
  "key": "gnoll_moot",
  "form": "mootCord",
  "name": "Gnoll Moot",
  "note": "A braided hunting cord parts in the middle. Its teeth and knots fall out of line.",
  "site": "grassland",
  "mode": "hunt",
  "line": 74579,
  "id": "lair-gnoll-moot-finish"
 },
 {
  "key": "wellspring",
  "form": "springPetals",
  "name": "Wellspring",
  "note": "The naiad’s current releases a spray of pale river flowers. The petals drift apart on the surface.",
  "site": "grassland",
  "mode": "hunt",
  "line": 74579,
  "id": "lair-wellspring-finish"
 },
 {
  "key": "marsh_leviathan",
  "form": "wallowReeds",
  "name": "Leviathan Wallow",
  "note": "Bent reed heads lift out of the churn as a short muddy wake flattens between them.",
  "site": "marsh",
  "mode": "hunt",
  "line": 74579,
  "id": "lair-marsh-leviathan-finish"
 },
 {
  "key": "rimewick_clutch",
  "form": "wickSnuff",
  "name": "Rimewick Clutch",
  "note": "The clutch’s last wick shrinks to a coal. Two curls of frost smoke rise from the blackened tip.",
  "site": "tundra",
  "mode": "hunt",
  "line": 74579,
  "id": "lair-rimewick-clutch-finish"
 },
 {
  "key": "storm_crown",
  "form": "groundedFork",
  "name": "Storm Crown",
  "note": "Three branches of crown lightning drain down their crooked paths. The last charge sinks into the stone.",
  "site": "pinnacle",
  "mode": "hunt",
  "line": 74579,
  "id": "lair-storm-crown-finish"
 },
 {
  "key": "yeti_alpha",
  "form": "beardThaw",
  "name": "Rimefather",
  "note": "The frozen beard sheds its long icicles in sequence. They break into chips at the foot of the fallen giant.",
  "site": "frostmaw_maw",
  "mode": "boss",
  "line": 74560,
  "id": "lair-yeti-alpha-finish"
 },
 {
  "key": "mire_hag",
  "form": "unhex",
  "name": "Mire Hag",
  "note": "The woven hex comes untied. Bent willow loops spring apart and their berries tumble free.",
  "site": "hovel_door",
  "mode": "boss",
  "line": 74560,
  "id": "lair-mire-hag-finish"
 },
 {
  "key": "maze_bull",
  "form": "mazeHorns",
  "name": "Bull of the Maze",
  "note": "Two scuffed horn furrows diverge and taper to a stop in the dust.",
  "site": "maze_gate",
  "mode": "boss",
  "line": 74560,
  "id": "lair-maze-bull-finish"
 },
 {
  "key": "emberwyrm",
  "form": "coolCoil",
  "name": "Emberwyrm",
  "note": "The heat travels out along the coiled scales, leaving a charcoal spiral with dull seams.",
  "site": "wyrm_barrow_mouth",
  "mode": "boss",
  "line": 74560,
  "id": "lair-emberwyrm-finish"
 },
 {
  "key": "spinney_matron",
  "form": "looseSilk",
  "name": "Spinney Matron",
  "note": "The taut radial web sags. The torn silk draws back to its anchors in distinct strands.",
  "site": "spinney_bole",
  "mode": "boss",
  "line": 74560,
  "id": "lair-spinney-matron-finish"
 },
 {
  "key": "roost_dragon",
  "form": "bankedWing",
  "name": "Old Scald",
  "note": "Heat bleeds out through the ribs of a folding wing. The last ember goes dark at its tip.",
  "site": "roost_crag",
  "mode": "boss",
  "line": 74560,
  "id": "lair-roost-dragon-finish"
 },
 {
  "key": "trench_leviathan",
  "form": "sounding",
  "name": "Fathomking",
  "note": "A fluke slips beneath a dark wake. A staggered trail of silver bubbles breaks the surface.",
  "site": "trench_maw",
  "mode": "boss",
  "line": 74560,
  "id": "lair-trench-leviathan-finish"
 },
 {
  "key": "prismbrock_matriarch",
  "form": "extinction",
  "name": "Prismbrock Matriarch",
  "note": "A narrow band of split light slides back into the geode and its facets go dark one by one.",
  "site": "geode_crack",
  "mode": "boss",
  "line": 74560,
  "id": "lair-prismbrock-matriarch-finish"
 },
 {"key":"rootwild_rhizarch","site":"rootwild_seedbed_gate","form":"dryRosette","name":"Rhizarch · Last breath","note":"The heartwood wilts and winged seeds spin free of the curling rosette.","mode":"boss","line":74560,"keeper":true,"id":"lair-rootwild-rhizarch-finish"},
 {"key":"arena_boss_organ","site":"arena_boss_ossuary_gate","form":"silentManual","name":"Ossuary Organ · Last breath","note":"The ivory keys sink in sequence as the surviving pipes cant away from the soundboard.","mode":"boss","line":74560,"keeper":true,"id":"lair-arena-boss-organ-finish"},
 {"key":"arena_boss_crucible","site":"arena_boss_kiln_gate","form":"coldFirebox","name":"Cinder Crucible · Last breath","note":"The firebox shutters close on a last coal and the refractory stones cool.","mode":"boss","line":74560,"keeper":true,"id":"lair-arena-boss-crucible-finish"},
 {"key":"arena_boss_mireheart","site":"arena_boss_sump_gate","form":"stillVentricle","name":"Mire Heart · Last breath","note":"The last contraction draws the green sap down the veins. The empty chambers cave in.","mode":"boss","line":74560,"keeper":true,"id":"lair-arena-boss-mireheart-finish"},
 {"key":"barrow_lich","site":"barrow_door","form":"unquietCrown","name":"Unquiet King · Last breath","note":"Violet spirits uncoil through the empty crown as it tips into the barrow dust.","mode":"boss","line":74560,"keeper":true,"id":"lair-barrow-lich-finish"},
 {"key":"urnfather","site":"kiln_maw","form":"ashScutes","name":"Urnfather · Last breath","note":"A line of ember seams cools under the kiln scales. Ash drifts through the gaps.","mode":"boss","line":74560,"keeper":true,"id":"lair-urnfather-finish"},
 {"key":"mantis_abbess","site":"bower_gate","form":"foldedPrayer","name":"Mantis Abbess · Last breath","note":"The serrated forelimbs fold into a final prayer and the antennae bow.","mode":"boss","line":74560,"keeper":true,"id":"lair-mantis-abbess-finish"},
 {"key":"great_aurochs","site":"stamping_gap","form":"hornfall","name":"Great Aurochs · Last breath","note":"The horns hit the earth in succession, kicking up two low fans of dirt.","mode":"boss","line":74560,"keeper":true,"id":"lair-great-aurochs-finish"},
 {"key":"rimeclad_elder","site":"glacier_mouth","form":"lastRime","name":"Rimeclad Elder · Last breath","note":"One last frost breath spills between the tusks and settles into a low fog.","mode":"boss","line":74560,"keeper":true,"id":"lair-rimeclad-elder-finish"},
 {"key":"hollow_huntsman","site":"hunt_gate","form":"vacantCowl","name":"Hollow Huntsman · Last breath","note":"The hood folds in on an empty face as its green lining unravels in the wind.","mode":"boss","line":74560,"keeper":true,"id":"lair-hollow-huntsman-finish"},
 {"key":"tideheart_matron","site":"tide_hollow","form":"tidalRecoil","name":"Tideheart Matron · Last breath","note":"Brine draws back between closing shell chambers and vanishes into the sand.","mode":"boss","line":74560,"keeper":true,"id":"lair-tideheart-matron-finish"},
 {"key":"drumclaw_patriarch","site":"drum_burrow","form":"finalRap","name":"Drumclaw Patriarch · Last breath","note":"A short tap from the little claw, a heavy answer from the large one, then silence.","mode":"boss","line":74560,"keeper":true,"id":"lair-drumclaw-patriarch-finish"},
 {"key":"chainwright","site":"windlass_gate","form":"slackDrive","name":"Chainwright · Last breath","note":"The drive chain slips its wheel. The last teeth turn and stop.","mode":"boss","line":74560,"keeper":true,"id":"lair-chainwright-finish"},
 {"key":"stream_shrike","site":"roost_hollow","form":"lostPinions","name":"Stream Shrike · Last breath","note":"The wings bank down and striped flight feathers turn in the dying updraft.","mode":"boss","line":74560,"keeper":true,"id":"lair-stream-shrike-finish"},
 {"key":"replete_foldmother","site":"wax_gate","form":"spentCrop","name":"Replete Foldmother · Last breath","note":"The amber crop shrinks. Its honey stretches into threads and beads on the ground.","mode":"boss","line":74560,"keeper":true,"id":"lair-replete-foldmother-finish"},
 {"key":"vent_matron","site":"vent_nest","form":"shellVapour","name":"Vent Matron · Last breath","note":"Steam bleeds from three vents in the cooling shell. The nest stays hot.","mode":"boss","line":74560,"keeper":true,"id":"lair-vent-matron-finish"},
 {"key":"larder_pard","site":"larder_crag","form":"tawnyBlink","name":"Old Tawny · Last breath","note":"The gold slit eyes narrow to darkness as the spotted cheek ruffs and whiskers droop.","mode":"boss","line":74560,"keeper":true,"id":"lair-larder-pard-finish"},
 {"key":"baboon_king","site":"midden_mouth","form":"middenCrown","name":"Baboon King · Last breath","note":"The mane loses its bristle and the gathered stones bounce loose.","mode":"boss","line":74560,"keeper":true,"id":"lair-baboon-king-finish"},
 {"key":"sleepless_warden","site":"horn_gate","form":"blindWatch","name":"Sleepless · Last breath","note":"The search beam narrows to a line, then the amber wick goes out.","mode":"boss","line":74560,"keeper":true,"id":"lair-sleepless-warden-finish"},
 {"key":"geysermaw","site":"geyser_maw","form":"drainedThroat","name":"Geysermaw · Last breath","note":"After the final vent burst the throat sinks beneath receding ripples.","mode":"boss","line":74560,"keeper":true,"id":"lair-geysermaw-finish"},
 {"key":"formic_matriarch","site":"brood_stair","form":"sealedGaster","name":"Formic Matriarch · Last breath","note":"The queen draws in her legs and the overlapping plates telescope shut.","mode":"boss","line":74560,"keeper":true,"id":"lair-formic-matriarch-finish"},
 {"key":"false_sovereign","site":"hollow_bole","form":"fadingBait","name":"False Sovereign · Last breath","note":"The lure bends and dims. Freed lights drift away along separate paths.","mode":"boss","line":74560,"keeper":true,"id":"lair-false-sovereign-finish"},
 {"key":"ordnance_master","site":"powder_magazine","form":"sootyMantle","name":"Master of Ordnance · Last breath","note":"The iron shoulder plates slump apart and a plume of soot curls from the collar.","mode":"boss","line":74560,"keeper":true,"id":"lair-ordnance-master-finish"},
 {"key":"noctarch_of_the_wane","site":"wane_arch","form":"fallingSyzygy","name":"Noctarch of the Wane · Last breath","note":"Stars wink out across the shrinking crescent as the last sliver eclipses.","mode":"boss","line":74560,"keeper":true,"id":"lair-noctarch-of-the-wane-finish"},
 {"key":"thunderhead_tyrant","site":"storm_funnel","form":"spentSquall","name":"Thunderhead Tyrant · Last breath","note":"The storm unravels into scudding banks and its last charge falls away in rain.","mode":"boss","line":74560,"keeper":true,"id":"lair-thunderhead-tyrant-finish"},
 {"key":"arena_boss_organ","site":"arena_boss_ossuary_gate","form":"silentManual","name":"Ossuary Organ · Broken bass pipe","note":"Only the treble pipe tips away. The destroyed bass pipe stays absent.","mode":"boss","line":74560,"keeper":true,"id":"lair-arena-boss-organ-finish-broken","broke":"arena_boss_bass_pipe"},
 {"key":"ordnance_master","site":"powder_magazine","form":"sootyMantle","name":"Master of Ordnance · Broken rack","note":"With the rack already gone, only the mantle folds and the collar vents soot.","mode":"boss","line":74560,"keeper":true,"id":"lair-ordnance-master-finish-broken","broke":"shot_rack"},
 ...require('./expedition-finish-cases.cjs'),
];
function encounter({id,mode,form,key,site,name,note,line,before,hunts,keeper,broke}){
  const {camera,originalCaption}=window.pairedCombat,{makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {huntRows,huntLair,lairBestiary}=window.lairCourse;
  const r=__game.renderer,s=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds],undo=seedGlobalRandom(key==='storm_crown'?0xa10f:60618);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    check(huntRows().every(row=>hunts.includes(row.lairId)),'unreviewed registered hunt');
    const w=makeSimWorld('warrior',key==='storm_crown'?0x1a28:60618),p=w.player,home=w.zone.id;
    p.invulnerable=true;w.meta.xpNeeded=1e8;
    let subject,kin;
    if(mode==='hunt'){
      const row=huntRows().find(row=>row.lairId===key),lair=huntLair(key);
      kin=row.kin;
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
        const zone=w.devMintTileset(site,16,9,{seed:626262});
        w.loadZone(home);w.caveReturn=null;w.caveStack=[];
        const def=w.zoneMap[zone];
        def.landmarks=[{landmark:lair.landmark,chance:1}];def.objective=objective;
        w.zoneMemory.delete(zone);w.completedObjectives.delete(zone);w.loadZone(zone);
        subject=w.actors.find(a=>!a.dead&&a.team==='enemy'&&kin.includes(a.defId));
      }
    }else if(mode==='quest'||mode==='island'||mode==='crypt'){
      const {rollCryptResident,QUESTS,islandAtCell}=window.lairCourse;
      let zone;
      if(mode==='crypt'){
        let seed=1;
        while(seed<65536&&rollCryptResident(seed).id!==key)seed++;
        zone=w.mintSidezone({pos:{...p.pos},kind:site,seed})?.id;
      }else if(mode==='island'){
        const seed=w.sim.biomeField.fieldSeed;
        let spot;
        for(let ring=0;ring<110&&!spot;ring++)for(let y=-ring;y<=ring&&!spot;y++)for(let x=-ring;x<=ring;x++){
          if(Math.max(Math.abs(x),Math.abs(y))!==ring)continue;
          const s=islandAtCell(x,y,seed);
          if(s?.def.id===site){spot=s;break;}
        }
        check(spot,'missing island');zone=w.mintIslandZone(spot).id;
      }else{
        const quest=QUESTS[site];check(quest,'missing quest '+site);
        w.acceptQuest(quest);
        zone=w.activeQuests.find(a=>a.questId===site)?.zoneId;
      }
      const obj=(mode==='crypt'?w.caveMap[zone]:w.zoneMap[zone])?.objective;
      check(obj?.kind==='boss'&&obj.id===key,'wrong authored boss '+JSON.stringify(obj));
      w.loadZone(zone);
      subject=w.actors.find(a=>!a.dead&&a.defId===key);
    }else{
      if(site==='brood_stair')w.enterSidezone({pos:{...p.pos},kind:'mound_gate',seed:312523});
      const pocket=w.mintSidezone({pos:{...p.pos},kind:site,seed:626262});
      check(pocket?.objective.kind==='boss'&&pocket.objective.id===key,'wrong authored den');
      w.loadZone(pocket.id);subject=w.actors.find(a=>!a.dead&&a.defId===key);
    }
    check(subject&&!w.objectiveDone,'missing live target or already done');
    const skill=p.skills.find(k=>k?.def.baseDamage)??p.skills.find(Boolean);
    const strike=a=>{
      p.facing=Math.atan2(a.pos.y-p.pos.y,a.pos.x-p.pos.x);p.aimPos={...a.pos};
      for(let j=0;j<24&&!a.dead;j++)w.resolveHit(p,skill,a,1,0,{physical:1e7},true);
      check(a.dead,'survived hit '+a.defId);
    };
    if(key==='barrow_lich'){
      const jar=w.actors.find(a=>!a.dead&&a.defId==='kings_phylactery');
      if(jar)strike(jar);
    }
    if(kin)for(const a of [...w.actors])if(a!==subject&&a.team==='enemy'&&!a.dead&&kin.includes(a.defId))strike(a);
    // Some seeded crypts put the resident on a wall edge or underneath other
    // monsters. Stage the last exchange in an open aisle of the very same room.
    if(mode==='crypt'&&["casket_maw","sexton_shade","barrow_colossus","lich_marshal","banshee","dusk_rider","taperwight"].includes(key)){
      p.tier=subject.tier;
      const floor=window.pairedCombat.clearing(w,p,56)??window.pairedCombat.arenaStage(w);
      subject.pos=w.findFreeSpot(floor,subject.radius,subject.tier);
    }
    if(key==='maze_bull'||key==='herd_colossus'){
      // In both locations the native spawn hugs a wall that hides half the
      // silhouette. Use the same generated floor, clear of the wall.
      const floor=window.pairedCombat.arenaStage(w);
      subject.pos=w.findFreeSpot(floor,subject.radius,subject.tier);
    }
    if(keeper||key==='maze_bull'||key==='storm_crown'){
      // Approach on the keeper's own floor and through clear sight, as a player must.
      // In the Maze, a short Euclidean distance can put the camera behind a wall.
      p.tier=subject.tier;
      let approach;
      // Leave space in front of the two large beasts. The ant at the portal
      // otherwise stands across both horn contacts and the last frost breath.
      const broadside=key==='great_aurochs'||key==='rimeclad_elder';
      const distance=broadside?86:keeper?Math.max(58,subject.radius*1.55):48;
      for(const radius of [distance,36,25])for(let j=0;j<16&&!approach;j++){
        const a=(broadside?Math.PI:.5)+j*Math.PI/8, at=w.findFreeSpot({x:subject.pos.x+radius*Math.cos(a),y:subject.pos.y+radius*Math.sin(a)},p.radius,p.tier);
        const dx=at.x-subject.pos.x,dy=at.y-subject.pos.y,dist=Math.hypot(dx,dy);
        // Don't dwell on a locked exit that opens on the killing blow.
        if(keeper&&w.exits.some(e=>Math.hypot(at.x-e.pos.x,at.y-e.pos.y)<=e.radius+6))continue;
        if(dist>18&&dist<distance+10&&w.lineOfSight(at,subject.pos,p.tier,p.tier))approach=at;
      }
      check(approach,'no playable sight line to the keeper');p.pos=approach;
      if(broadside)subject.facingPrev=subject.facing=Math.atan2(p.pos.y-subject.pos.y,p.pos.x-subject.pos.x);
    }else{
      p.pos=w.findFreeSpot(w.clampPos({x:subject.pos.x+52,y:subject.pos.y+28},p.radius),p.radius);p.tier=subject.tier;
    }
    for(let i=0;i<5;i++)w.update(1/60);
    if(key==='geysermaw'){
      for(let i=0;i<60*60&&(subject.invulnerable||subject.untargetable);i++)w.update(1/60);
      check(!subject.invulnerable&&!subject.untargetable,'no breach');
    }
    if(broke){
      const part=subject.partActors?.find(a=>a.defId===broke&&!a.dead);
      check(part,'missing part to break');strike(part);
      for(let i=0;i<45;i++)w.update(1/60);
    }
    if(key==='great_aurochs'||key==='rimeclad_elder')check(Math.cos(subject.facing)<-.7,'beast is turning into the portal');
    const living=subject.partActors?.filter(a=>!a.dead)??[];
    if(id.startsWith('expedition-')){
      const count=lairBestiary[key].parts?.length??0;
      check(living.length===count-(broke?1:0),'unexpected intact parts');
    }
    const fx='world:fieldFinish_'+form;
    check(!w.objectiveDone&&!w.flashes.some(f=>f.fx===fx)&&(!kin||w.lairAskView()?.remain===1),'premature victory');
    const zone=w.zone.id,focus={x:subject.pos.x+5,y:subject.pos.y-4},span=subject.radius>45?subject.radius*(key==='pyre_colossus'?7.25:6):Math.max(220,Math.min(292,190+subject.radius*2));
    const issued=[],ink=new Set(),speak=w.text.bind(w);
    w.text=(at,txt,...args)=>{issued.push({txt,kind:args[2]});return speak(at,txt,...args);};
    ctx.fillText=function(txt,...args){ink.add(txt);return fill.call(this,txt,...args);};
    s.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    s.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(w,r,before,480,300,true),draw=i=>{const state=seedGlobalRandom(9913+i);try{return cam.render(focus,span);}finally{state();}};
    w.flashes=[];w.notices=[];w.texts=[];for(let i=0;i<8;i++)draw(i);
    const label=kin?'The lair is broken!':lairBestiary[key].name+' slain!',xp='+'+(40+w.zone.level*30)+' xp',caption=label+' '+xp;
    const frames=[],tiles=[];let birth=-1,seen=0,original,deathAt;
    for(let i=0;i<=222;i++){
      const state=seedGlobalRandom(55491+i);
      try{if(i===36){strike(subject);deathAt={...subject.pos};}w.update(1/60);}finally{state();}
      check(w.zone.id===zone,'left the room during the comparison');
      const art=w.flashes.filter(f=>f.fx===fx);
      if(w.objectiveDone&&birth<0){
        birth=i;check(subject.dead&&w.completedObjectives.has(zone),'not credited');
        check(before?issued.some(e=>e.txt===caption):issued.some(e=>e.txt===xp&&e.kind==='xp'),'reward mismatch '+JSON.stringify(issued));
        if(!before){
          const wire=window.odysseyCourse.campaignPacket(w,1).flashes.find(f=>f.fx===fx);
          check(art.length===1&&wire&&Math.hypot(wire.p[0]-deathAt.x,wire.p[1]-deathAt.y)<1,'missing or misplaced cue');
          if(keeper){
            const body=wire.apparitionBody;
            check(body?.look===subject.look&&body.radius===subject.radius,'lost the resident skin');
            check((body.parts?.length??0)===living.length&&living.every((a,i)=>body.parts[i].look===a.look),'restored or lost a part');
          }
        }else check(!art.length,'new art in baseline');
      }
      if(i%3)continue;
      ink.clear();const tile=draw(i);
      if(before&&birth>=0){originalCaption(r,s,w,tile,focus,span,false,caption,ink);if(!original&&ink.has(caption))original=cam.still('Original objective message',caption,tile);}
      if(!before){
        check(!issued.some(e=>e.txt.includes(label))&&!ink.has(caption),'old caption returned');
        if(art.length&&i%12===0){
          const all=w.flashes;let control;try{w.flashes=all.filter(f=>f.fx!==fx);control=draw(i);}finally{w.flashes=all;}
          const bytes=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=bytes(tile),b=bytes(control);let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)n++;
          if(n>90)seen++;
        }
      }
      const title=({0:'Last keeper standing',51:'Killing blow',84:'Loss of power',117:'Settling',222:'Aftermath'})[i];
      if(title)frames.push(cam.still(title,note,tile));tiles.push({tile});
    }
    check(birth===36&&(before?original:seen>=3&&!w.flashes.some(f=>f.fx===fx)),'timing or visibility '+JSON.stringify({birth,seen}));
    const pairing={zone,placed:'resident',focus,span,birth,deathAt,target:subject.defId},motion=cam.pack(tiles,[{label:name,seconds:birth/60}]);
    if(before)return{id,paired:true,pairing,motion,original};
    const sites=[{file:'src/engine/world.ts',line}];
    return{id,paired:true,pairing,motion,name,note,previousCaption:caption,defaultFrame:2,frames,archiveSites:sites,recordedAt:sites,archiveOwner:id};
  }finally{ctx.fillText=fill;[r.directorFocus,r.directorCinematic,r.worldOnly,s.noticeChannels,s.floatKinds]=saved;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(','),hunts=cases.filter(c=>c.mode==='hunt').map(c=>c.key);
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--lair-finish-before'),cases.filter(c=>!ids||ids.includes(c.id)).map(c=>({...c,hunts})),encounter);
};
