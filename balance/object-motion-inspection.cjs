// node balance/debuff-coverage.cjs --object-motion
const fs = require('node:fs');
const path = require('node:path');

exports.entry = require('./zone-art-inspection.cjs').entry +
  "import * as objectMotion from '../balance/objectMotionCourse.mjs'; window.objectMotion = objectMotion;";
const subjects = [
  ['glitterHoard','glitter_hoard_log'], ['glitterHoard','glitter_hoard_stone'],
  ['fallenAdventurer','fallen_arcanist_ready'], ['biomeWell','well_fieldstone_full'],
  ['fountain','fountain'], ['sparkle','static_bloom'], ['sealedWaystone','waystone_rime_0'],
  ['sealedWaystone','waystone_slag_0'], ['heart_crystal','heart_crystal'],
  ['lattice_crystal','ember_crystal'], ['caseClock','grandfather_clock'],
  ['breakableLivingClutch','brood_chitin_clutch'], ['breakableMicroVessel','cracked_slag_crucible'],
  ['breakableResonantShard','charged_fulgurite_reed'], ['bannerPost','banner_post'],
  ['windmillTower','windmill'], ['chasmPit','rift_tear'], ['Breach','open'],
  ['Waypoint','attuned'], ['candleStand','candle_stand'], ['aetherCrystal','aether_crystal'],
];

exports.inspectBatches = async (win, reports, heartbeat) => {
  const evaluate = code => win.webContents.executeJavaScript(code);
  await evaluate('__game.hydrated()');
  const catalog = await evaluate('zoneArt.start()');
  const rows = [], strips = [];
  const clocks = [0,.19,.41,.68,.95,1.29,1.68,2.13,2.66,3.27,3.94,4.67,5.46,6.31,7.24,8.23,9.28,10.41,11.60,12.83];
  for (let offset = 0; offset < catalog.rows.length; offset += catalog.perSheet) {
    heartbeat();
    rows.push(...await evaluate('zoneArt.measureMotion(' + offset + ',' + JSON.stringify(clocks) + ')'));
  }
  const frames = 80, fps = 12;
  for (const [family,id] of subjects) {
    if (!rows.some(r => r.id === id && r.family === family)) throw Error('Missing review object ' + family + '/' + id);
    heartbeat();
    const image = await evaluate('zoneArt.motionStrip(' + [id,family,frames,fps].map(JSON.stringify).join(',') + ')');
    strips.push({family,id,image});
  }
  const reflections = await evaluate('objectMotion.checkReflections()');
  const inPlay = await evaluate('objectMotion.hoardInPlay()');
  const releases=[];
  for (const [biome,kind] of [
    ...['forest','highland','volcanic','ossuary'].map(b=>[b,'chocked_deadfall']),
    ...['ossuary','forest','tundra','volcanic','cavern'].map(b=>[b,'sealed_waystone']),
  ]) {
    heartbeat();
    releases.push(await evaluate('objectMotion.releaseInPlay('+[biome,kind].map(JSON.stringify).join(',')+')'));
  }
  for(const [family,id,shouldMove] of [
    ['glitterHoard','glitter_hoard_log',true],['glitterHoard','glitter_hoard_stone',true],
    ['biomeWell','well_fieldstone_full',true],['biomeWell','well_fieldstone_dry',false],
    ['fallenAdventurer','fallen_arcanist_ready',true],['fallenAdventurer','fallen_arcanist_spent',false],
    ['candleStand','candle_stand',true],['wallLantern','wall_lantern',true],['candelabra','candelabra',true],
    ['lattice_crystal','ember_crystal',true],['heart_crystal','heart_crystal',true],
    ['breakableLivingClutch','brood_chitin_clutch',true],['caseClock','grandfather_clock',false],
    ['chasmPit','rift_tear',true],['chasmPit','rift_tear_sealed',false],['Treasure chest','open',false],
  ]){
    const row=rows.find(r=>r.id===id && r.family===family);
    if(!row || (row.poses>1)!==shouldMove)throw Error('Unexpected motion: '+family+'/'+id);
  }
  if (await evaluate('__game.crash().fatal')) throw Error('Game crashed during object motion review');
  fs.writeFileSync(path.join(reports, 'object-motion.json'), JSON.stringify({rows, strips, fps, frames, reflections, inPlay, releases,
    width:catalog.width, height:catalog.height, clocks}));
  console.log(rows.length + ' object appearances sampled at ' + clocks.length + ' times; ' + strips.length + ' motion studies.');
  console.log('Six hoard reflection runs, a woodland hoard opening and '+releases.length+' material releases verified in-game.');
};
