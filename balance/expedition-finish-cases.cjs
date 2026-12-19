// Objective writers share a caption. Always compare the actual authored resident.
const residents=[
  ["crypt_lich","lichUndertow","Surfacing Lich","crypt","lone_crypt_door","Three spectral currents unwind from the robes and spiral into the ground."],
  ["tomb_regent","shroudReign","Tomb Regent","crypt","lone_crypt_door","The burial mask splits along its gold seam and its wrappings come loose.","tomb_phylactery"],
  ["casket_maw","coffinClasp","Casket Maw","crypt","lone_crypt_door","The tongue reels back through closing teeth before the lid snaps shut."],
  ["sexton_shade","sextonLantern","Sexton Shade","crypt","lone_crypt_door","The lantern drops through the shroud. Its mint light leaks out and fades."],
  ["barrow_colossus","knellFall","Barrow Colossus","crypt","lone_crypt_door","The grave bell swings down between the heaped ribs, then its clapper settles."],
  ["lich_marshal","boneRanks","Lich Marshal","crypt","lone_crypt_door","A file of bone standards buckles in succession as the rally dies."],
  ["barrow_swordsaint","frostPetals","Barrow Swordsaint","crypt","lone_crypt_door","A last silver arc scatters into pale petals that drift to the floor."],
  ["oblivion_knight","voidVisor","Oblivion Knight","crypt","lone_crypt_door","Violet light withdraws behind the visor as the dark plates fold in."],
  ["grave_hag","hagBraid","Grave Hag","crypt","lone_crypt_door","A braid of moss and bone beads unravels, letting its charms tumble free."],
  ["banshee","hushedKeen","Banshee","crypt","lone_crypt_door","The edges of a final wail fray and dissolve into the veil."],
  ["dusk_rider","duskReins","Dusk Rider","crypt","lone_crypt_door","The reins slip loose and the spectral mane blows away into dusk."],
  ["taperwight","spentTapers","Taperwight","crypt","lone_crypt_door","The candles gutter in sequence. Each wick leaves its own thread of smoke."],
  ["wilds_behemoth","goreSubsides","Gorehorn Behemoth","island","beastfang_isle","The weight of the beast sinks into the island floor, lifting a broken shelf of stone."],
  ["warband_chieftain","fallenColours","Warband Chieftain","island","corsair_haven","The corsair pennant loses the wind and folds over its splintering mast."],
  ["deep_leviathan","sinkingGyre","Drowned Leviathan","island","leviathans_grave","Tentacles curl beneath the surface. A final eddy closes over the body."],
  ["gravecaller","graveChoir","Gravecaller","quest","undead_south_l5","The raised hands slip back through the soil as their binding light drains away."],
  ["unmade_chronophage","lostHours","The Unmade","quest","unmade_l20","The dial runs backward and comes apart, spilling its last grains of time."],
  ["cindermaw_toolthief","smithsDue","Cindermaw","quest","brandt_hammer","The stolen smithing tools spill from the straps and strike sparks on landing."],
  ["goblin_colossus","hordeYoke","Ghorvane","quest","revenge_commander_goblin","Brass fasteners shear free and the green war harness springs apart.","hordefather_warhorn"],
  ["grave_colossus","graveProcession","Morvhaal","quest","revenge_commander_undead","The funeral arch sinks as the last violet shades escape between the ribs.","gravefather_knell"],
  ["herd_colossus","moultedRack","Uzkharn","quest","revenge_commander_beastkin","The great branching rack tips to the earth. Loose hide streamers follow.","herdfather_wardrum"],
  ["pyre_colossus","pyreSlag","Mazghor","quest","revenge_commander_demon","The fire folds down through the ribs, leaving cooling charcoal and sparks.","pyrefather_censer"],
  ["carven_colossus","wickerSplit","Wickerwane","quest","revenge_commander_carven","The wicker shell opens along its ribs and sheds seeds as the inner light goes out.","harvestfather_lantern"],
  ["chitin_colossus","splitElytra","Szikkith","quest","revenge_commander_chitin","The wing cases peel back and the last buzzing wings stutter to a stop.","swarmfather_shrillcase"],
  ["gnoll_colossus","quietPack","Rrakhan","quest","revenge_commander_gnoll","The jaw opens and the fang collar breaks apart into a scatter of teeth.","packfather_skin"]
];
const cases=residents.map(([key,form,title,mode,site,note])=>({
  key,form,mode,site,note,name:title+' / '+({crypt:'Lone Crypt',island:'Voyage',quest:'Quest'})[mode],
  line:74560,keeper:true,id:'expedition-'+key.replaceAll('_','-'),
}));
module.exports=[...cases,...cases.flatMap((row,i)=>{
  const broke=residents[i][6];
  return broke?[{...row,broke,id:row.id+'-broken',name:row.name+' / Broken part',
    note:'The '+broke.replaceAll('_',' ')+' was broken before the final hit. Only the remaining pieces fall.'}]:[];
})];

// node --require tsx/cjs balance/expedition-finish-cases.cjs
// Cross-check the content tables independently of the selected recording subset.
if(require.main===module){
  const assert=require('node:assert/strict');
  require('../src/sim/arena').bootSimEngine();
  const {MONSTERS}=require('../src/data/monsters');
  const {CRYPT_RESIDENTS}=require('../src/data/lonecrypt');
  const {TUTORIAL_FACTIONS}=require('../src/data/commanders');
  const {VOYAGE_ISLANDS}=require('../src/data/voyageIslands');
  const {QUESTS}=require('../src/quests/defs');
  const {EXPEDITION_FINISH_SECONDS}=require('../src/data/expeditionFinish');
  assert.equal(new Set(module.exports.map(c=>c.id)).size,module.exports.length,'duplicate clip key');
  assert.deepEqual(cases.map(c=>c.form).sort(),Object.keys(EXPEDITION_FINISH_SECONDS).sort());
  assert.deepEqual(cases.filter(c=>c.mode==='crypt').map(c=>c.key).sort(),CRYPT_RESIDENTS.map(r=>r.id).sort());
  const islands=Object.values(VOYAGE_ISLANDS).filter(r=>r.objective?.kind==='boss');
  assert.deepEqual(cases.filter(c=>c.mode==='island').map(c=>c.site).sort(),islands.map(r=>r.id).sort());
  for(const f of TUTORIAL_FACTIONS)assert.ok(cases.some(c=>c.mode==='quest'&&c.key===f.commander),f.id);
  for(const row of cases){
    const def=MONSTERS[row.key];
    assert.equal(def?.bossFinish,row.form,row.key);
    if(row.mode!=='crypt'){
      const zone=row.mode==='island'?VOYAGE_ISLANDS[row.site]:QUESTS[row.site]?.zone;
      assert.equal(zone?.objective?.id,row.key,row.site);
    }
    const broken=module.exports.find(c=>c.key===row.key&&c.broke);
    if(def.parts?.length||broken)assert.ok(def.parts?.some(p=>p.monster===broken?.broke),row.key+' missing a real break case');
  }
  console.log(cases.length+' boss animations, '+module.exports.length+' comparisons mapped to authored content.');
}
