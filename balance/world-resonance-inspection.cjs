// Capture the same terrain, pose, and clocks on both sides of the art pass.
const fs = require('node:fs');
const path = require('node:path');
exports.entry = require('./object-motion-inspection.cjs').entry;
const subjects = [
  ['Breach','dormant'], ['Breach','open'], ['Breach','collapsing'],
  ['Fracture','dormant'], ['Fracture','fissure'], ['Fracture','chasm'], ['Realm gate','fracture'],
  ['elemental_rift','ember_rift'], ['elemental_rift','breach_scar'], ['elemental_rift','rime_stone'],
  ['elemental_rift','resonant_stone'], ['leyCapacitor','ley_cap_charge_1_fire'],
  ['leyCapacitor','ley_cap_charge_2_lightning'], ['leyCapacitor','ley_cap_active_cold'],
  ['moundSpire','formic_vent'], ['chasmPit','titan_rift'],
  ['log','log','glitter_fallen_log'], ['boulder','rock','glitter_field_rock'],
];
exports.inspectBatches = async (win, reports, heartbeat) => {
  const evaluate = async code => {
    const result = await win.webContents.executeJavaScript(
      '(async()=>{try{return {value:await ('+code+')}}catch(e){return {error:String(e.stack||e)}}})()');
    if(result.error)throw Error(code.slice(0,90)+'\n'+result.error);
    return result.value;
  };
  const before = process.argv.includes('--world-resonance-before');
  const baseline = path.join(reports, 'world-resonance-before.json');
  const reference = !before && fs.existsSync(baseline) ? JSON.parse(fs.readFileSync(baseline)).floor : null;
  await evaluate('__game.hydrated()');
  const catalog = await evaluate('zoneArt.start('+JSON.stringify(reference)+')');
  const floor = await evaluate('zoneArt.floorReference()');
  const frames = 72, fps = 12, clocks = [0,.19,.41,.68,.95,1.29,1.68,2.13,2.66,3.27,3.94,4.67,5.46,6.31,7.24,8.23,9.28,10.41,11.60,12.83];
  const rows = [], strips = [];
  for(let offset=0;offset<catalog.rows.length;offset+=catalog.perSheet){
    heartbeat();
    rows.push(...await evaluate('zoneArt.measureMotion('+offset+','+JSON.stringify(clocks)+')'));
  }
  for(const [family,id,disguise] of subjects){
    heartbeat();
    const subject = (!before && disguise) || id;
    const image = await evaluate('zoneArt.motionStrip('+[subject,family,frames,fps].map(JSON.stringify).join(',')+')');
    strips.push({family,id:disguise||id,image});
  }
  const scenes = [];
  if(!before){
    // A spent device or an ordinary body must stay quiet between interactions.
    for(const [family,id] of [['leyCapacitor','ley_cap_dormant'],['leyCapacitor','ley_cap_fused'],
      ['volatileCask','cask_spore_bladder_spent'],['chasmPit','rift_tear_sealed'],['log','log'],['boulder','rock']]){
      if(rows.find(row=>row.family===family && row.id===id)?.poses!==1)throw Error('Unexpected idle motion on '+id);
    }
    for(const [family,id,disguise] of subjects){
      if(!(rows.find(row=>row.family===family && row.id===(disguise||id))?.poses>1))throw Error('Missing motion on '+id);
    }
    const checks = await evaluate('objectMotion.checkDisguises()');
    console.log('Verified seeded covers, matching scenery and reflections:',JSON.stringify(checks));
    for(const kind of ['glitter_fallen_log','glitter_field_rock']){
      heartbeat();
      scenes.push({label:kind==='glitter_fallen_log'?'Woodland log · discovery':'Field rock · discovery',
        ...await evaluate('objectMotion.hoardInPlay('+JSON.stringify(kind)+')')});
    }
    heartbeat();
    scenes.push({label:'Breach · opening and collapse',...await evaluate('objectMotion.breachInPlay()')});
  }
  if(await evaluate('__game.crash().fatal'))throw Error('Game failed during motion review');
  fs.writeFileSync(before?baseline:path.join(reports,'world-resonance.json'),
    JSON.stringify({heading:'Hollow Wake · Signs of activity',floor,rows,strips,scenes,fps,frames,width:catalog.width,height:catalog.height,clocks}));
  console.log(rows.length+' appearances reviewed, '+strips.length+' motion comparisons and '+scenes.length+' encounters captured.');
};
