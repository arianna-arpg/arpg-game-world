// node balance/debuff-coverage.cjs --zone-art
const fs = require('node:fs');
const path = require('node:path');

exports.entry = "import * as zoneArt from '../balance/zoneArtCourse.mjs'; window.zoneArt = zoneArt;";
exports.inspectBatches = async (win, reports, heartbeat) => {
  await win.webContents.executeJavaScript('__game.hydrated()');
  const evaluate = code => win.webContents.executeJavaScript(code);
  // A saved review can supply its original floor, even if local generation
  // has changed since it was taken. The empty proxy is the unobstructed tile.
  const before = process.argv.includes('--visual-sweep-before');
  const sweep = before || process.argv.includes('--visual-sweep');
  const baselinePath = path.join(reports,'visual-sweep-before.json');
  const referencePath = sweep && !before ? baselinePath : process.env.ZONE_ART_REFERENCE;
  let reference = null;
  if (referencePath) {
    const previous = JSON.parse(fs.readFileSync(referencePath, 'utf8'));
    if (previous.floor) reference = previous.floor;
    else {
      const i = previous.rows.findIndex(row => row.id === 'altar_plinth' && row.visible === 0);
      if (i < 0) throw Error('Missing unobstructed floor in the reference catalog');
      const slot = i % previous.perSheet;
      reference = {
        sheet: previous.sheets[Math.floor(i / previous.perSheet)],
        x: (slot % previous.columns) * previous.width, y: Math.floor(slot / previous.columns) * previous.height,
        width: previous.width, height: previous.height,
      };
    }
  }
  const inventory = await evaluate('zoneArt.start(' + JSON.stringify(reference) + ',' + sweep + ')');
  if (sweep) inventory.floor = await evaluate('zoneArt.floorReference()');
  const sheets = [], errors = [];
  for (let offset = 0; offset < inventory.rows.length; offset += inventory.perSheet) {
    heartbeat();
    const batch = await evaluate('zoneArt.capture(' + offset + ')');
    sheets.push(batch.image);
    for (const [i, result] of batch.results.entries()) {
      Object.assign(inventory.rows[offset + i], result);
      if (result.error) errors.push([inventory.rows[offset + i].id, result.error]);
    }
  }
  if (errors.length) throw Error(JSON.stringify(errors));
  verifyFrames(inventory.rows);
  if (await evaluate('__game.crash().fatal')) throw Error('Game crashed during zone art review');
  const name = sweep ? (before ? 'visual-sweep-before' : 'visual-sweep') : 'zone-art-catalog';
  fs.writeFileSync(path.join(reports, name+'.json'), JSON.stringify({ ...inventory, sheets }));
  console.log(inventory.rows.length + ' specimens, ' + inventory.objectives.length + ' objective kinds, ' +
    inventory.puzzles.length + ' puzzle presets, ' + sheets.length + ' sheets.');
};

function verifyFrames(rows) {
  const frames = new Map(rows.map(row => [
    row.group + '/' + row.family + '/' + row.id, row,
  ]));
  if (frames.size !== rows.length) throw Error('Duplicate specimen in zone art inventory');
  for (const [key, frame] of frames) {
    if (!frame.visible && frame.family !== 'altarBody') throw Error('Empty specimen: ' + key);
  }
  // Each pair uses the same position, camera and clock. Compare foreground
  // pixels, so a label on the sheet or a terrain change cannot pass the check.
  const pairs = [
    ['Zone objects/chasmPit/rift_tear', 'Zone objects/chasmPit/rift_tear_sealed'],
    ['Zone objects/campfire/night_pyre', 'Zone objects/campfire/night_pyre_lit'],
    ['World interactions/Waypoint/dormant', 'World interactions/Waypoint/attuned'],
    ['World interactions/Waypoint/attuned', 'World interactions/Waypoint/besieged'],
    ['World interactions/Fracture/dormant', 'World interactions/Fracture/chasm'],
    ['World interactions/Treasure chest/closed', 'World interactions/Treasure chest/sealed'],
    ['World interactions/Treasure chest/closed', 'World interactions/Treasure chest/open'],
    ['Zone objects/floorPlate/ruin_plate', 'Zone objects/floorPlate/ruin_plate_hidden'],
    ['World interactions/Breach/open', 'World interactions/Breach/collapsing'],
    ['World interactions/Breach/dormant', 'World interactions/Breach/open'],
    ['World interactions/Fracture/fissure', 'World interactions/Fracture/chasm'],
  ];
  const chocks = rows.filter(row => row.family === 'deadfallChock');
  if (chocks.length && new Set(chocks.map(row => row.hash)).size !== chocks.length)
    throw Error('Two distinct deadfalls have identical supports');
  const fieldStates = {
    sealedWaystone: ['0','1','2','3','unsealed'],
    bloodChalice: ['0','1','2','spent'],
    volatileCask: ['intact','primed','spent'],
    wildFontShard: ['ready','shattered','spent'],
  };
  for (const [key, { family }] of frames) {
    const states = fieldStates[family];
    if (!states || !key.endsWith('_' + states[0])) continue;
    const stem = key.slice(0, -states[0].length);
    for (let i = 1; i < states.length; i++) {
      for (const prior of states.slice(0,i)) pairs.push([stem + prior, stem + states[i]]);
    }
  }
  for (const [key] of frames) {
    if (key.startsWith('World interactions/Gift shrine/') && key.endsWith(' ready'))
      pairs.push([key, key.slice(0,-6) + ' spent']);
  }
  for (const [a,b] of pairs) {
    const first = frames.get(a), second = frames.get(b);
    if (!first?.visible || !second?.visible || first.hash === second.hash)
      throw Error('Indistinguishable or missing visual states: ' + a + ', ' + b);
  }
}
exports.verifyFrames = verifyFrames;
