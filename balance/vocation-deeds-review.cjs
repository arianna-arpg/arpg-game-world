const path=require('node:path'),fs=require('node:fs'),batch=require('./combat-popup-batch.cjs');
function journeySetup(w,q,objective,check){
 const p=w.player, cfg=window.vocationCourse, obj=q.zone.objective;
 if(objective==='waves'){
  // Let each real intermission spawn its full roster before clearing that wave.
  for(let k=0;k<obj.waves*3&&w.wave<obj.waves;k++){
   if(w.waveActive){for(const a of w.countedEnemies())w.kill(a,false,p);w.updateObjective(.01);}
   if(!w.waveActive)w.updateObjective(Math.max(.02,w.waveTimer+.02));
  }
  check(w.wave===obj.waves&&w.waveActive,'final assault never spawned');
  const alive=w.countedEnemies(),last=alive.find(a=>a.defId===obj.bossId)??alive.find(a=>!a.untargetable&&!a.invulnerable&&a.tier===p.tier);
  check(last,'empty assault');for(let i=0;i<6;i++)for(const a of w.countedEnemies())if(a!==last)w.kill(a,false,p);
  check(w.countedEnemies().length===1,'unexpected survivors');
  return {subject:last};
 }
 if(objective==='escape'){
  const gate=w.exits.find(e=>e.to!==w.entryFrom&&!e.sealed);
  check(gate&&w.entryFrom,'missing onward gate');
  const from={...gate.pos},origin=w.zone.id,back=w.entryFrom;
  const near=w.findFreeSpot({x:from.x+(w.arena.w/2>from.x?42:-42),y:from.y},p.radius);
  p.pos={...near};
  return {subject:{pos:from,radius:20,defId:'onward-gate'},placed:true,
   approach(i,birth){const u=i/birth;p.pos={x:near.x+(from.x-near.x)*u,y:near.y+(from.y-near.y)*u};},
   finish(){p.pos={...from};w.travelThrough(gate);check(w.zone.id!==origin&&w.zone.id!==back,'escape used retreat');}};
 }
 if(objective==='procession'){
  const pr=w.procession, cart=w.actorById(pr.cartId);
  check(cart&&!pr.rolling,'missing waiting cargo');p.pos={...cart.pos};
  w.time+=cfg.procession.entryGraceSec+1;w.updateObjective(.01);
  w.time+=cfg.dwell('procession',.9)+.1;w.updateObjective(.01);check(pr.rolling,'wagon failed to rally');
  // Put the already-rallied cart on its own final approach. It must roll
  // across the real destination threshold under the objective controller.
  for(const a of w.countedEnemies())w.kill(a,false,p);
  const distance=cfg.procession.arriveDist+68;
  const points=Array.from({length:32},(_,i)=>{const ang=i*Math.PI/16;return w.findFreeSpot({x:pr.dest.x+distance*Math.cos(ang),y:pr.dest.y+distance*Math.sin(ang)},cart.radius);});
  const start=points.find(v=>Math.hypot(v.x-pr.dest.x,v.y-pr.dest.y)>distance-8 && w.lineOfSight(v,pr.dest,cart.tier,cart.tier));
  check(start,'no final approach');cart.pos={...start};
  p.pos=w.findFreeSpot({x:(start.x+pr.dest.x)*.5+20,y:(start.y+pr.dest.y)*.5-26},p.radius);
  return {subject:cart,placed:true,rolling:true,
   arrived(){check(cart.dead&&pr.cartId===null&&!w.objectiveLost,'wagon failed to arrive');}};
 }
 if(objective==='beacon'){
  const stones=w.spires,need=obj.chargeSec??cfg.dwell('beacon',cfg.beacon.chargeSec);
  check(stones.length===obj.count,'wrong circuit');
  for(const a of w.countedEnemies())w.kill(a,false,p);
  for(const s of stones.slice(0,-1)){p.pos={...s.pos};w.updateObjective(need);check(s.charge>=need,'early stone unlit');}
  const stone=stones.at(-1);p.pos={...stone.pos};w.updateObjective(need-1.4);
  check(stone.charge>0&&stone.charge<need,'last stone was not charging');
  return {subject:{pos:stone.pos,radius:22,defId:stone.doodad.kind},placed:true,finish(){w.updateObjective(1.5);check(stone.charge>=need,'final bank did not fill');}};
 }
 return null;
}
exports.entry=require('./odyssey-atlas-review.cjs').entry+`
import {VOCATIONS as reviewVocations,vocationStepKey as reviewStepKey} from './data/vocations';
import {FEATURE as reviewTownFeatures} from './meta/account';
import {FIELD_WORK as reviewFieldWork} from './data/vocationWorkArt';
import {BEACON_CFG as reviewBeacon} from './data/beacons';
import {PROCESSION_CFG as reviewConvoy} from './data/processions';
import {transitDwell as reviewDwell} from './data/transit';
window.vocationCourse={journeySetup:${journeySetup.toString()},beacon:reviewBeacon,procession:reviewConvoy,dwell:reviewDwell,vocations:reviewVocations,fieldWork:reviewFieldWork,stepKey:reviewStepKey,giver:reviewTownFeatures.QUEST_GIVER};`;
const root=path.resolve(__dirname,'..');
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'original-vocation-field-prompts',enforce:'pre',load(id){
  if(path.relative(root,id).split(path.sep).join('/')!=='src/quests/vocations.ts')return;
  return require('node:child_process').execFileSync('git',['-c','safe.directory='+root.split(path.sep).join('/'),'show','9cb3544183ddc0dfb97fc888fc02eccc41faa19f:src/quests/vocations.ts'],{cwd:root,encoding:'utf8',windowsHide:true});
}}]:[];
const cases=[
 {"id":"vocation-deed-warbringer","device":"warbringer","bossId":"warband_chieftain","name":"Warbringer · The broken muster","note":"The chieftain’s split standard dips and its scorched pennant folds."},
 {"id":"vocation-deed-gravebinder","device":"gravebinder","bossId":"gravecaller","name":"Gravebinder · The final summons","note":"A grave bell tips mouth-down as its summoning chain tightens around it."},
 {"id":"vocation-deed-wildstalker","device":"wildstalker","bossId":"wilds_behemoth","name":"Wildstalker · The fallen Gorehorn","note":"A splintered antler drops across the hunter’s slack tracking cord."},
 {"id":"vocation-deed-archmage","device":"archmage","bossId":"leyline_sovereign","name":"Archmage · The quiet nexus","note":"Three orbiting ley prisms settle into a single aligned staff head."},
 {"id":"vocation-deed-hierophant","device":"hierophant","bossId":"patient_zero","name":"Hierophant · The last infection","note":"The black seed lifts from a sickly leaf and the veins turn green."},
 {"id":"vocation-deed-greenwarden","device":"greenwarden","bossId":"broodmother","name":"Greenwarden · The mended root","note":"Bruised roots knit back together under the Broodmother’s shed fang."},
 {"id":"vocation-deed-plaguelord","device":"plaguelord","bossId":"lich_marshal","name":"Plaguelord · The rotted marshal","note":"The marshal’s iron helm pits and collapses into a bed of spores."},
 {"id":"vocation-deed-shadowdancer","device":"shadowdancer","bossId":"bandit_keeper","name":"Shadowdancer · The empty tollgate","note":"A lifted key escapes between the bars of a closing tollgate."},
 {"id":"vocation-deed-bloodreaver","device":"bloodreaver","bossId":"pit_lord","name":"Bloodreaver · The empty throne","note":"The Pit Lord’s throne splits and its red cushion slips between the halves."},
 {"id":"vocation-deed-stormweaver","device":"stormweaver","bossId":"abyssal_tyrant","name":"Stormweaver · The broken squall","note":"Twin squalls unwind from a bent lightning rod."},
 {"id":"vocation-deed-spellblade","device":"spellblade","bossId":"cadence_maestro","name":"Spellblade · The final measure","note":"A tuning fork rings against the Maestro’s blade, then both fall quiet."},
 {"id":"vocation-deed-bastion","device":"bastion","bossId":"siege_hulk","name":"Bastion · The stopped ram","note":"A siege ram meets a planted shield and its wooden shaft splinters."},
 {"id":"vocation-deed-corsair","device":"corsair","bossId":"lash_maiden","name":"Corsair · The yielded duel","note":"A hooked lash slips from the guard of a corsair’s cutlass."},
 {"id":"vocation-deed-ashborn","device":"ashborn","bossId":"balor_warlord","name":"Ashborn · The spent furnace","note":"A split furnace jaw opens and its last tongue of fire contracts to a coal."},
 {"id":"vocation-deed-exsanguinator","device":"exsanguinator","bossId":"crusade_templar","name":"Exsanguinator · The closed contract","note":"A single red drop closes the Templar’s contract beneath a narrow lancet."},
 {"id":"vocation-deed-stonewrought","device":"stonewrought","bossId":"bone_colossus","name":"Stonewrought · The standing menhir","note":"Vertebrae tumble off a stone pillar that stays upright."},
 {"id":"vocation-deed-harborwarden","device":"harborwarden","bossId":"tidebound_regent","name":"Harborwarden · The Regent unmoored","note":"A taut rope slips from its mooring and loose lengths sink around the bollard."},
 {"id":"vocation-deed-packwarden","device":"packwarden","bossId":"den_matron","name":"Packwarden · The den at peace","note":"Two opposing wolf profiles lower their muzzles over the den."},
 {"id":"vocation-deed-groundbreaker","device":"groundbreaker","bossId":"stone_golem","name":"Groundbreaker · The parted colossus","note":"A driven wedge spreads the two faces of a stone core."},
 {"id":"vocation-deed-spearhead","device":"spearhead","bossId":"bandit_keeper","name":"Spearhead · The open palisade","note":"A spearhead drives between wooden stakes and opens a passage."},
 {"id":"vocation-deed-swordsaint","device":"swordsaint","bossId":"barrow_swordsaint","name":"Swordsaint · The answering draw","note":"The barrow master’s blade turns, then slides into its scabbard."},
 {"id":"vocation-deed-pitfighter","device":"pitfighter","bossId":"yoke_mauler","name":"Pitfighter · The overturned yoke","note":"The Mauler’s heavy yoke rolls over and settles on the pit sand."},
 {"id":"vocation-deed-thornwall","device":"thornwall","bossId":"briar_beast","name":"Thornwall · The broken briar","note":"A hooked thorn bends against a braced wall and breaks at its tip."},
 {"id":"vocation-deed-impaler","device":"impaler","bossId":"constrictor_knight","name":"Impaler · The pinned coil","note":"A spear pins a curling segment of the Constrictor Knight’s armor."},
 {"id":"vocation-deed-enginewright","device":"enginewright","bossId":"ruin_sentinel","name":"Enginewright · The spent sentinel","note":"The Sentinel’s toothed flywheel slows as a copper coil vents its charge."},
 {"id":"vocation-deed-bannerlord","device":"bannerlord","bossId":"goblin_chief","name":"Bannerlord · The warband oath","note":"Two smaller standards bow toward a single upright banner."},
 {"id":"vocation-deed-warchanter","device":"warchanter","bossId":"wraith_piper","name":"Warchanter · The last refrain","note":"The Piper’s three pipes release one last descending phrase."},
 {"id":"vocation-deed-veilweaver","device":"veilweaver","bossId":"mirage_khagan","name":"Veilweaver · The empty robe","note":"A silk robe loses its shape and slips from an empty mask."},
 {"id":"vocation-deed-chronarch","device":"chronarch","bossId":"oblivion_knight","name":"Chronarch · The released moment","note":"A stopped escapement releases its pendulum and the clock teeth turn again."},
 {"id":"vocation-deed-stillmind","device":"stillmind","bossId":"emerald_mantis","name":"Stillmind · The returned bow","note":"Paired mantis forearms fold around a still bead of water."},
 {"id":"vocation-deed-swarmlord","device":"swarmlord","bossId":"brood_sovereign","name":"Swarmlord · The yielded hive","note":"Three folded wing cases part and lower a wax crown into its comb."}
];
cases.push(...[
 {"id":"vocation-field-warbringer-1","device":"musterDrum","vocation":"warbringer","step":1,"objective":"clear","name":"Warbringer · The broken muster","note":"The mountain war drum splits across its hide. Its sticks roll apart."},
 {"id":"vocation-field-gravebinder-1","device":"burialSlab","vocation":"gravebinder","step":1,"objective":"clear","name":"Gravebinder · The quiet crypt","note":"A grave slab lowers over a bone-white hand until its fingertips disappear."},
 {"id":"vocation-field-gravebinder-2","device":"altarOssuary","vocation":"gravebinder","step":2,"objective":"spawners","name":"Gravebinder · The altar in dust","note":"The upright altar bones buckle into a pile, shedding a last drift of chalk."},
 {"id":"vocation-field-wildstalker-1","device":"woodlandSpoor","vocation":"wildstalker","step":1,"objective":"clear","name":"Wildstalker · The thinned wood","note":"Clawprints taper into the trees as two fern fronds uncurl over the trail."},
 {"id":"vocation-field-archmage-1","device":"leyKnot","vocation":"archmage","step":1,"objective":"clear","name":"Archmage · The dispersed circle","note":"The cult’s three focus pins tip away and their braided ley strands untwist."},
 {"id":"vocation-field-hierophant-1","device":"fenFilter","vocation":"hierophant","step":1,"objective":"clear","name":"Hierophant · The clear fen","note":"Silt separates from a clear drop between two marsh reeds."},
 {"id":"vocation-field-hierophant-2","device":"altarCenser","vocation":"hierophant","step":2,"objective":"spawners","name":"Hierophant · The fallen censer","note":"A bronze censer swings through the profane altar. Its purple flame gives way to pale incense."},
 {"id":"vocation-field-greenwarden-1","device":"groveSnare","vocation":"greenwarden","step":1,"objective":"clear","name":"Greenwarden · The open grove","note":"A gnoll’s pegged snare loosens and a bent heartwood sapling springs upright."},
 {"id":"vocation-field-greenwarden-2","device":"rotGraft","vocation":"greenwarden","step":2,"objective":"clear","name":"Greenwarden · The sound heartwood","note":"A dark fungal shelf peels from a cut branch, revealing green wood underneath."},
 {"id":"vocation-field-plaguelord-1","device":"plagueTally","vocation":"plaguelord","step":1,"objective":"clear","name":"Plaguelord · The counted dead","note":"Bone counters slide along a mortuary tally rod and settle against its end stop."},
 {"id":"vocation-field-plaguelord-2","device":"blightSiphon","vocation":"plaguelord","step":2,"objective":"spawners","name":"Plaguelord · The seized blight","note":"The altar’s green blight drains down a hooked siphon into a stoppered phial."},
 {"id":"vocation-field-shadowdancer-1","device":"tollChain","vocation":"shadowdancer","step":1,"objective":"clear","name":"Shadowdancer · The quiet road","note":"A severed toll chain sags between two posts and leaves the mountain road open."},
 {"id":"vocation-field-bloodreaver-2","device":"cinderTongs","vocation":"bloodreaver","step":2,"objective":"clear","name":"Bloodreaver · The red-hot pits","note":"A pair of tongs turns over a black clinker and exposes a bed of red coals."},
 {"id":"vocation-field-stormweaver-1","device":"windVane","vocation":"stormweaver","step":1,"objective":"clear","name":"Stormweaver · The scattered cult","note":"A split storm pennant blows free while the brass wind vane turns into the gale."},
 {"id":"vocation-field-spellblade-1","device":"cadenceBow","vocation":"spellblade","step":1,"objective":"clear","name":"Spellblade · The borrowed measure","note":"A bow draws across three strings in sequence and their vibration settles."},
 {"id":"vocation-field-bastion-2","device":"riftMortar","vocation":"bastion","step":2,"objective":"spawners","name":"Bastion · The silent battery","note":"A cracked rift throat clamps shut. Its final ember drops into the cold mortar bed."},
 {"id":"vocation-field-corsair-1","device":"quietCove","vocation":"corsair","step":1,"objective":"clear","name":"Corsair · The quiet coves","note":"A coastal sail reefs around its yard and the wave beneath its hull settles."},
 {"id":"vocation-field-ashborn-1","device":"burntWarren","vocation":"ashborn","step":1,"objective":"clear","name":"Ashborn · The spent warrens","note":"The arch of a burrow caves in, leaving glowing cinders in its mouth."},
 {"id":"vocation-field-exsanguinator-1","device":"blindWatch","vocation":"exsanguinator","step":1,"objective":"clear","name":"Exsanguinator · The silent watch","note":"A narrow blade cuts the watch bell’s lanyard. Its clapper falls clear."},
 {"id":"vocation-field-exsanguinator-2","device":"altarLancet","vocation":"exsanguinator","step":2,"objective":"spawners","name":"Exsanguinator · The drained altar","note":"A cut in the altar lip opens and its last dark bead runs into a bone catch bowl."},
 {"id":"vocation-field-stonewrought-1","device":"hillStrata","vocation":"stonewrought","step":1,"objective":"clear","name":"Stonewrought · The settled hills","note":"Three shifted strata settle back into a continuous hillside seam."},
 {"id":"vocation-field-harborwarden-1","device":"tideWrack","vocation":"harborwarden","step":1,"objective":"clear","name":"Harborwarden · The swept shore","note":"The retreating tide pulls a knot of driftwood off the mooring stones."},
 {"id":"vocation-field-packwarden-1","device":"denTracks","vocation":"packwarden","step":1,"objective":"clear","name":"Packwarden · The quiet runs","note":"A tangle of claw marks resolves into one calm set of tracks leading to the den."},
 {"id":"vocation-field-groundbreaker-1","device":"karstFork","vocation":"groundbreaker","step":1,"objective":"spawners","name":"Groundbreaker · The stilled karst","note":"A resonant limestone tine cracks away from its twin and their vibration dies."},
 {"id":"vocation-field-groundbreaker-2","device":"rubbleCourt","vocation":"groundbreaker","step":2,"objective":"clear","name":"Groundbreaker · The ruined court","note":"A carved stone arch loses its keystone and the voussoirs fall inward."},
 {"id":"vocation-field-swordsaint-1","device":"barrowLatch","vocation":"swordsaint","step":1,"objective":"clear","name":"Swordsaint · The waiting barrow","note":"Two spectral practice blades fade as the bronze bar slides back from the barrow door."},
 {"id":"vocation-field-pitfighter-2","device":"brokenGrip","vocation":"pitfighter","step":2,"objective":"clear","name":"Pitfighter · The released grip","note":"A leather-bound grappling hand unfolds, letting a snapped iron grip fall away."},
 {"id":"vocation-field-thornwall-1","device":"briarPass","vocation":"thornwall","step":1,"objective":"clear","name":"Thornwall · The open weald","note":"Two hooked briar stems peel back and expose a pale stone path."},
 {"id":"vocation-field-impaler-1","device":"lanceRank","vocation":"impaler","step":1,"objective":"clear","name":"Impaler · The broken rank","note":"An ordered row of chitin lances loses its spearheads, leaving bare shafts."},
 {"id":"vocation-field-impaler-2","device":"emptyPod","vocation":"impaler","step":2,"objective":"spawners","name":"Impaler · The unhatched pod","note":"A pierced pod folds inward. Its pale membrane hangs slack on the spike."},
 {"id":"vocation-field-enginewright-2","device":"salvageTray","vocation":"enginewright","step":2,"objective":"clear","name":"Enginewright · The recovered parts","note":"A cog, spring and rivet settle into separate pockets in a salvage tray."},
 {"id":"vocation-field-warchanter-2","device":"lastVoice","vocation":"warchanter","step":2,"objective":"clear","name":"Warchanter · The last voice","note":"Frayed outer lyre strings fall slack as the single unbroken string rings out."},
 {"id":"vocation-field-veilweaver-1","device":"courtMasks","vocation":"veilweaver","step":1,"objective":"clear","name":"Veilweaver · The unmasked court","note":"Glazed masks turn edge-on and slip from the mirrored pegs behind them."},
 {"id":"vocation-field-chronarch-1","device":"oneInstant","vocation":"chronarch","step":1,"objective":"clear","name":"Chronarch · The single instant","note":"Three offset clock hands swing into registration on one spindle."},
 {"id":"vocation-field-chronarch-2","device":"trueHour","vocation":"chronarch","step":2,"objective":"spawners","name":"Chronarch · The true hour","note":"A cracked counterweight drops away and the surviving hour wheel resumes an even rhythm."},
 {"id":"vocation-field-swarmlord-1","device":"hiveHusks","vocation":"swarmlord","step":1,"objective":"spawners","name":"Swarmlord · The empty husks","note":"Three rival comb cells open and curl back around an empty hive core."}
]);
cases.push(...[
 {"id":"vocation-field-warbringer-2","vocation":"warbringer","step":2,"objective":"waves","device":"shieldLine","name":"Warbringer · The unbroken line","note":"Three overlapping shields catch the last blow in sequence and lock their rims together."},
 {"id":"vocation-field-wildstalker-2","vocation":"wildstalker","step":2,"objective":"escape","device":"quarryTrail","name":"Wildstalker · The quarry’s trail","note":"A hoofprint sinks into soft earth. A bent fern lifts to show the next print on the trail."},
 {"id":"vocation-field-archmage-2","vocation":"archmage","step":2,"objective":"waves","device":"stillPrism","name":"Archmage · The quiet confluence","note":"Three colored rays draw into a faceted prism and leave a single steady point of light."},
 {"id":"vocation-field-shadowdancer-2","vocation":"shadowdancer","step":2,"objective":"escape","device":"sandedStep","name":"Shadowdancer · The vanishing track","note":"Wind carries a curling veil of sand across the last heel print until the dune is smooth."},
 {"id":"vocation-field-bloodreaver-1","vocation":"bloodreaver","step":1,"objective":"waves","device":"silentHorn","name":"Bloodreaver · The silenced horns","note":"A mountain horn gives its last breath. Its cut mouthpiece swings free on a leather cord."},
 {"id":"vocation-field-stormweaver-2","vocation":"stormweaver","step":2,"objective":"waves","device":"singingSpires","name":"Stormweaver · The singing spires","note":"An arc travels between three unequal crystal spires, then settles into a taut silver thread."},
 {"id":"vocation-field-spellblade-2","vocation":"spellblade","step":2,"objective":"waves","device":"fourMeasures","name":"Spellblade · The unbroken measure","note":"A sword conducts four beats across a score. Four brass notes settle into the staff."},
 {"id":"vocation-field-bastion-1","vocation":"bastion","step":1,"objective":"waves","device":"gateBrace","name":"Bastion · The barred pass","note":"A timber drops into the iron brackets of a battered gate and settles against both doors."},
 {"id":"vocation-field-corsair-2","vocation":"corsair","step":2,"objective":"escape","device":"slippedMooring","name":"Corsair · The clean exit","note":"A mooring loop slips off its bollard as a skiff glides out under its striped sail."},
 {"id":"vocation-field-ashborn-2","vocation":"ashborn","step":2,"objective":"waves","device":"satedCrater","name":"Ashborn · The sated mountain","note":"The last coal falls into the crater. Its bubbling throat cools to a thin ember seam."},
 {"id":"vocation-field-stonewrought-2","vocation":"stonewrought","step":2,"objective":"waves","device":"avalancheCairn","name":"Stonewrought · The standing stone","note":"Loose snow and shale shear away from a standing stone, exposing the steady mark on its face."},
 {"id":"vocation-field-harborwarden-2","vocation":"harborwarden","step":2,"objective":"waves","device":"signalHalyard","name":"Harborwarden · The coastal muster","note":"A torn raider pennant slips down one halyard as the harbor signal rises on the other."},
 {"id":"vocation-field-packwarden-2","vocation":"packwarden","step":2,"objective":"waves","device":"denBreath","name":"Packwarden · The sleeping den","note":"A watchful wolf lowers its head against the den sill. Its breath slows to a soft plume."},
 {"id":"vocation-field-spearhead-1","vocation":"spearhead","step":1,"objective":"escape","device":"brokenRing","name":"Spearhead · Through the cordon","note":"A spearhead parts a ring of stakes and passes through the gap with its streamer intact."},
 {"id":"vocation-field-spearhead-2","vocation":"spearhead","step":2,"objective":"procession","device":"reliefLoaf","name":"Spearhead · The relief column","note":"A supply chest opens on its hinges, revealing bound loaves beneath the folded packing cloth."},
 {"id":"vocation-field-pitfighter-1","vocation":"pitfighter","step":1,"objective":"waves","device":"roundsBell","name":"Pitfighter · The fourth round","note":"A dented arena gong takes its last strike. Four punched marks remain in its bronze rim."},
 {"id":"vocation-field-thornwall-2","vocation":"thornwall","step":2,"objective":"waves","device":"crossroadHedge","name":"Thornwall · The held crossroads","note":"Four thorn hedges knit around the crossroads, leaving the pale center and its roads open."},
 {"id":"vocation-field-enginewright-1","vocation":"enginewright","step":1,"objective":"escape","device":"ratchetSole","name":"Enginewright · The toothed halls","note":"A boot clears meshing iron teeth and lands on the far plate with the recovered gear."},
 {"id":"vocation-field-bannerlord-1","vocation":"bannerlord","step":1,"objective":"procession","device":"colorsUnfurled","name":"Bannerlord · Colors at the crossing","note":"A furled standard opens from its pole and catches the wind above its two travelling straps."},
 {"id":"vocation-field-bannerlord-2","vocation":"bannerlord","step":2,"objective":"waves","device":"musterField","name":"Bannerlord · The fifth assault","note":"Five spent arrows lean away from a planted standard while its field colors keep flying."},
 {"id":"vocation-field-warchanter-1","vocation":"warchanter","step":1,"objective":"waves","device":"recitalPipes","name":"Warchanter · The final cadence","note":"Four unequal pipes answer in turn. Their breath gathers into a final quiet chord."},
 {"id":"vocation-field-veilweaver-2","vocation":"veilweaver","step":2,"objective":"escape","device":"mirageEye","name":"Veilweaver · The desert blink","note":"An oasis reflection wavers inside an eye of sand. The eyelid closes and the reflection breaks."},
 {"id":"vocation-field-stillmind-1","vocation":"stillmind","step":1,"objective":"beacon","device":"threeWicks","name":"Stillmind · The three lit stones","note":"Three waystone cores illuminate in sequence and trace the ridge they surveyed."},
 {"id":"vocation-field-stillmind-2","vocation":"stillmind","step":2,"objective":"waves","device":"snowForm","name":"Stillmind · The held form","note":"A balanced stone figure holds its open-palm stance as a sheet of snow slips from its shoulders."},
 {"id":"vocation-field-swarmlord-2","vocation":"swarmlord","step":2,"objective":"waves","device":"broodChoir","name":"Swarmlord · The heart’s chorus","note":"Three folded cicada wings open around the brood heart and pulse once in unison."}
]);
function encounter({id,device,vocation=device,step,objective='boss',bossId,name,note,before,reference,sourceLine,triggerLine,fieldLine}){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview,{camera,originalCaption}=window.pairedCombat;
 const {QUESTS,START_ZONE,campaignPacket}=window.odysseyCourse;
 const check=(ok,why)=>{if(!ok)throw Error(id+' '+why);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
 const saved=[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels],restore=seedGlobalRandom(68741);
 try{
  const w=makeSimWorld(window.vocationCourse.vocations[vocation].classId,68741),p=w.player;
  const q=step?QUESTS['voc_'+vocation+'_'+step]:Object.values(QUESTS).find(row=>row.reward.grantVocation===device);
  check(q?.vocation===vocation&&q.zone.objective.kind===objective,'wrong field objective');
  w.account.features.add(window.vocationCourse.giver);
  w.loadZone(START_ZONE);w.enrollOdysseyQuest(q,true);
  const aq=w.activeQuests.find(row=>row.questId===q.id);check(aq&&!aq.fieldDone,'no quest');
  const sourceGate=objective==='escape'?w.zoneMap[aq.zoneId].exits.find(e=>e.to!=='?')?.to:undefined;
  w.loadZone(aq.zoneId,sourceGate);p.invulnerable=true;w.meta.xpNeeded=1e8;
  // Play through the actual tally or destructible population until one qualifying
  // hit remains. Leave the objective, the field latch and the last target intact.
  const journey=window.vocationCourse.journeySetup(w,q,objective,check),bonus=40+w.zone.level*30;
  let subject;
  if(journey)subject=journey.subject;
  else if(objective==='boss')subject=w.actors.find(a=>a.defId===bossId&&a.team==='enemy'&&!a.dead);
  else{
   const targets=objective==='spawners'?w.livingSpawners():w.actors.filter(a=>!a.dead&&w.objectiveCountable(a));
   const need=objective==='clear'&&w.cull?Math.min(w.cull.need-w.cull.kills,targets.length):targets.length;
   check(need>0,'empty starting field');subject=targets.find(a=>!a.invulnerable&&!a.untargetable&&a.tier===p.tier);
   check(subject,'no finishable target');
   for(const a of targets.filter(a=>a!==subject).slice(0,need-1))w.kill(a,false,p);
   check(!aq.fieldDone&&!w.completedObjectives.has(aq.zoneId),'setup cleared field early');
   if(objective==='spawners')check(w.livingSpawners().length===1&&subject.defId===q.zone.objective.spawnerId,'final spawner mismatch');
   else if(w.cull)check(w.cull.kills===w.cull.need-1||!targets.some(a=>a!==subject&&!a.dead),'wrong cull threshold');
  }
  check(subject&&!subject.dead,'missing final target');const boss=subject;
  // Stand clear of portals and town services. Keep the boss on the fighting side of the frame.
  const obstacles=[...w.exits.map(e=>e.pos),...w.doodads.filter(d=>!d.gone).map(d=>d.pos)];
  let best;
  if(!journey?.placed)for(const reach of [68,85,104])for(let i=0;i<24;i++){
   const angle=i*Math.PI/12,v=w.findFreeSpot({x:boss.pos.x+reach*Math.cos(angle),y:boss.pos.y+reach*Math.sin(angle)},p.radius);
   if(!w.lineOfSight(v,boss.pos,p.tier,boss.tier))continue;
   const score=Math.min(120,...obstacles.map(o=>Math.hypot(o.x-v.x,o.y-v.y)),...w.actors.filter(a=>a!==p&&!a.dead).map(a=>Math.hypot(a.pos.x-v.x,a.pos.y-v.y)-a.radius))+.27*(boss.pos.x-v.x);
   if(!best||score>best.score)best={v,score};
  }
  if(!journey?.placed){check(best,'no clear vantage');p.pos={...best.v};}
  check(!aq.fieldDone&&!w.completedObjectives.has(aq.zoneId),'setup resolved quest');
  const focus={x:p.pos.x-9,y:p.pos.y-7},frozenInput=()=>{};
  const start={x:(p.pos.x+boss.pos.x)*.5,y:(p.pos.y+boss.pos.y)*.5};
  const startSpan=Math.max(205,2*(Math.abs(start.x-boss.pos.x)+boss.radius+18),3.2*(Math.abs(start.y-boss.pos.y)+boss.radius+12));
  const finishingSkill=makeSkillInstance(SKILLS.cleave,1);
  w.clientActionHook=frozenInput;w.notices=[];w.newsLog=[];w.flashes=[];w.texts=[];
  r.worldOnly=true;r.directorCinematic=true;r.directorFocus=focus;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['events','world','war','civic'].map(k=>[k,before]));
  const cam=camera(w,r,before,480,300,before),span=196,frames=[],tiles=[],ink=new Set(),sent=[];
  ctx.fillText=function(t,...args){ink.add(t);return fill.call(this,t,...args);};
  const send=w.notice.bind(w);w.notice=(t,...args)=>{sent.push(t);return send(t,...args);};
  const caption=q.turnIn.prompt,fx='world:questField_deed_'+device;
  let birth=journey?.rolling?Infinity:42,end=journey?.rolling?900:231;
  for(let i=0;i<12;i++){w.time+=.05;r.render(w);}
  let original,oldResult=reference?.oldResult,chartReport=reference?.chartReport,visible=0;const samples=[];
  for(let i=0;i<=end;i++){
   const undo=seedGlobalRandom(9417+i);
   try{
    if(i<birth){journey?.approach?.(i,birth);check(!aq.fieldDone,'field completed early at '+i);}
    if(journey?.rolling&&i<birth){
     w.clientActionHook=undefined;w.update(1/60);w.clientActionHook=frozenInput;
     if(aq.fieldDone){birth=i;end=birth+189;journey.arrived();}
    }else if(i===birth){
     w.clientActionHook=undefined;
     if(journey?.finish)journey.finish();
     else{
      for(let n=0;n<24&&!boss.dead;n++)w.resolveHit(p,finishingSkill,boss,1,0,{physical:boss.maxLife()*250},true);
      check(boss.dead,'finishing hit failed '+boss.defId);
     }
     if(objective==='escape'){focus.x=p.pos.x-9;focus.y=p.pos.y-7;}
     w.update(1/60);w.clientActionHook=frozenInput;
    }
    if(!journey?.rolling||i>birth)w.update(1/60);
   }finally{undo();}
   const cue=w.flashes.find(f=>f.fx===fx),row=w.notices.find(n=>n.text===caption);
   if(i===birth){
    check(aq.fieldDone&&w.completedObjectives.has(aq.zoneId),'field action did not resolve the quest');
    check(!w.completedQuests.has(q.id)&&!w.meta.vocations.includes(vocation),'reward paid in field');
    if(before){
     check(row&&sent.includes(caption),'no native caption');
     if(objective==='beacon')chartReport=w.texts.find(f=>/places? charted$/.test(f.text))?.text;
     if(step&&objective!=='procession'){oldResult=w.texts.find(f=>f.text.endsWith(' +'+bonus+' xp'))?.text;check(oldResult,'no original objective floater');}
    }
    else{
     check(cue&&cue.arrivalActorId===p.id&&reference.caption===caption,'cue missing or misplaced');
     check(w.flashes.filter(f=>f.fx===fx).length===1,'double receipt');
     if(step){
      if(objective!=='procession')check(oldResult&&!w.texts.some(f=>f.text===oldResult),'objective floater survived');
      check(w.texts.some(f=>f.kind==='xp'&&f.text==='+'+bonus+' xp'),'missing optional numeric XP');
      if(objective==='beacon'){
       check(!w.texts.some(f=>/places? charted$/.test(f.text)),'survey caption survived');
       if(chartReport)check(w.newsLog.some(n=>n.text===chartReport),'survey count lost');
      }
     }
     check(w.newsLog.some(n=>n.text===caption),'journal lost return instruction');
     const packet=campaignPacket(w,1),wire=packet.flashes.find(f=>f.fx===fx);
     check(wire?.arrivalActorId===p.id&&wire.color===cue.color,'wire discarded deed');
     if(device==='warbringer'||device==='burialSlab'){const guest=makeSimWorld('warrior',481);window.atlasCourse.applyAtlasSnapshot(guest,packet);check(guest.flashes.some(f=>f.fx===fx&&f.arrivalActorId===guest.player.id),'guest lost its own receipt');}
     r.worldOnly=false;ink.clear();r.render(w);check(!ink.has(caption),'HUD still printed caption');r.worldOnly=true;
    }
   }
   if(!before)check(!sent.includes(caption),'retired caption emitted');
   const phase=i>=birth?i-birth+42:i;
   if(phase%3)continue;
   const u=Math.min(1,Math.max(0,(i-birth-1)/28)),ease=u*u*(3-2*u);
   const at=objective==='escape'&&i>=birth?focus:{x:start.x+(focus.x-start.x)*ease,y:start.y+(focus.y-start.y)*ease},frameSpan=startSpan+(span-startSpan)*ease;
   const draw=()=>{const back=seedGlobalRandom(892+i);try{return cam.render(at,frameSpan);}finally{back();}};
   ink.clear();const shot=draw();
   if(before&&row){
    if(chartReport)originalCaption(r,opt,w,shot,at,frameSpan,false,chartReport,ink);
    if(oldResult)originalCaption(r,opt,w,shot,at,frameSpan,false,oldResult,ink);
    originalCaption(r,opt,w,shot,focus,span,true,caption,ink);
    if(!original&&ink.has(caption))original=cam.still('Original field prompt',caption,shot);
   }
   if(!before&&cue&&[63,87,114,144,171].includes(phase)){
    const all=w.flashes;let plain;try{w.flashes=all.filter(f=>f!==cue);plain=draw();}finally{w.flashes=all;}
    const pixels=c=>c.getContext('2d').getImageData(0,0,480,300).data,a=pixels(shot),b=pixels(plain);let count=0;
    for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)count++;
    if(count>100)visible++;samples.push(count);
   }
   if(journey?.rolling){
    if(i<birth&&tiles.length===14)tiles.shift();
    if(i===birth){check(tiles.length===14,'too few approach frames');frames[0]=cam.still('The wagon approaches',note,tiles[0].tile);}
   }
   tiles.push({tile:shot});const title=({0:({spawners:'The last spawner',clear:'The last required foe',escape:'The onward crossing',procession:'The wagon approaches',beacon:'The final waystone',waves:'The last assault'})[objective]??'Before the defeat',63:'The deed appears',114:'The answering motion',171:'Ready to return',231:'Aftermath'})[journey?.rolling&&i<birth?-1:phase];
   if(title)frames.push(cam.still(title,note,shot));
  }
  check(before?original:visible>=4&&!w.flashes.some(f=>f.fx===fx),'cue obscured or unexpired '+JSON.stringify([samples,w.zone.id,w.timeflow.holds.map(h=>h.id)]));
  check(tiles.length===78,'unaligned timeline '+tiles.length);
  const motion=cam.pack(tiles,[{label:name,seconds:.7}]),pairing={caption,...(oldResult?{oldResult}:{}),...(chartReport?{chartReport}:{}),boss:boss.defId,focus,start,startSpan,birth,span};
  if(before)return{id,paired:true,original,pairing,motion};
  w.clientActionHook=undefined;
  let giverId='townsfolk_questgiver';
  if(step&&window.vocationCourse.fieldWork[device]!=='cottage'){
   giverId=window.vocationCourse.vocations[vocation].secret.site.npc;
   if(!w.actors.some(a=>a.defId===giverId&&!a.dead))check(w.devForceVocationSite(vocation),'missing quest site');
  }else w.loadZone(START_ZONE);
  const giver=w.actors.find(a=>a.defId===giverId&&!a.dead);check(giver,'missing home giver');
  p.pos={...giver.pos};w.updateQuestGiver(4);
  check(w.completedQuests.has(q.id),'turn-in failed');
  if(step)check(!w.meta.vocations.includes(vocation)&&w.ledger[window.vocationCourse.stepKey(vocation,step)]===1,'incorrect step payout');
  else check(w.meta.vocations.includes(device),'vocation not granted');
  const sites=[{file:'src/engine/world.ts',line:31065}];
  return{id,paired:true,name,note,previousCaption:caption,relatedCaptions:[oldResult,chartReport].filter(Boolean),archiveOwner:id,archiveSites:sites,recordedAt:[...sites,{file:'src/engine/world.ts',line:fieldLine},...(triggerLine?[{file:'src/engine/world.ts',line:triggerLine}]:[]),{file:'src/data/vocations.ts',line:sourceLine}],pairing,motion,frames,defaultFrame:2};
 }finally{ctx.fillText=fill;[r.worldOnly,r.directorCinematic,r.directorFocus,opt.floatKinds,opt.noticeChannels]=saved;restore();}
}
exports.inspectBatches=(win,base,refresh)=>{
 const before=process.argv.includes('--vocation-deeds-before'),filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(row=>!filter||filter.includes(row.id));
 if(!rows.length)throw Error('No matching vocation finale');
 const source=fs.readFileSync(path.join(root,'src/data/vocations.ts'),'utf8').split(/\r?\n/);
 const world=fs.readFileSync(path.join(root,'src/engine/world.ts'),'utf8').split(/\r?\n/);
 const trigger={waves:"this.completeObjective('The assault is broken!')",escape:'if (this.activeQuests.some(e => e.zoneId === escaped.id))',procession:"this.completeObjective('The caravan arrives",beacon:'this.completeObjective(circuit'};
 for(const row of rows){
  row.fieldLine=world.findIndex(line=>line.includes("if(q.fieldCue.kind!=='release')showQuestFieldCue"))+1;
  if(trigger[row.objective])row.triggerLine=world.findIndex(line=>line.includes(trigger[row.objective]))+1;
  if(!row.fieldLine||(trigger[row.objective]&&!row.triggerLine))throw Error('Missing encounter source '+row.id);
  row.sourceLine=source.findIndex(line=>line.includes("deedArt: '"+row.device+"'"))+1;
  if(!before){if(!row.sourceLine)throw Error('Missing authored art '+row.device);
   row.reference=JSON.parse(fs.readFileSync(path.join(base,'combat-popup-review',row.id+'.original.json'),'utf8')).pairing;}
 }
 return batch.captureEncounters(win,base,refresh,before,rows,encounter);
};
