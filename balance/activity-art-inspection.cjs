// node balance/debuff-coverage.cjs --activity-art
// Use a seeded game floor and the shipped painter definitions for both captures.
exports.entry = `
import { DOODAD_VISUALS as activityLooks } from './data/doodadVisuals';
import { FIELD_CURIO_DOODAD_VISUALS as curios } from './data/fieldCurios';
import { WELL_DOODAD_VISUALS as wells } from './data/wells';
import { BREAKABLE_DOODAD_VISUALS as breakables } from './data/breakables';
import { PAINTERS as activityBrushes } from './render/vis/painters';
import { makeSimWorld as activityWorld } from './sim/arena';
import { VIS_CFG as activityVis } from './render/vis/visConfig';
window.activityStudy = {looks:activityLooks, brushes:activityBrushes, curios, wells, breakables,
  world:activityWorld, ground:activityVis.ground};`;

exports.inspect = function inspectActivityArt() {
  __game.hold(true);
  const q = window.activityStudy, world = q.world('warrior', 6471);
  world.loadZone('crossroads');
  const env = { world, theme:world.zone.theme, time:2.75 };
  const all = Object.entries({...q.curios, ...q.wells, ...q.breakables});
  const sheet = document.createElement('canvas'), width = 224, height = 164;
  const rows = [
    ['Survey spire', 'survey_spire_lit'], ['Ritual altar', 'ritual_plinth_cursed'],
    ['Ossuary casket', 'casket_strapped_2'], ['Fieldstone well', 'well_fieldstone_half'],
    ['Scrying pool', 'scryingPool', {state:'day'}], ['Caravan', 'caravanWain', {state:'intact'}],
    ['Ley capacitor', 'leyCapacitor', {stage:2}], ['Geode heart', 'geodeHeart', {state:'open'}],
    ['Smuggler’s cache', 'smuggler_stash_ready'], ['Volatile cask', 'volatileCask', {state:'primed'}],
    ['Chime prong', 'geodeProng', {rank:3, lit:true}], ['Breakable vessel', 'breakableMicroVessel', {variant:'pitch_jar'}],
  ];
  sheet.width=width*4; sheet.height=height*3;
  const g=sheet.getContext('2d'), failures=[];
  const tile=document.createElement('canvas'); tile.width=width; tile.height=height-30;
  const c=tile.getContext('2d',{willReadFrequently:true});
  const envForTile = {...env, ctx:c};
  // Discover new local variants automatically. A few legitimate spent/ring rows
  // deliberately paint nothing, so the assertion here is dispatch + canvas hygiene.
  for (const [kind, def] of all) {
    c.clearRect(0,0,width,height);
    if (!q.brushes[def.painter]) { failures.push(kind+' missing '+def.painter); continue; }
    c.save(); q.brushes[def.painter](envForTile,[{kind,pos:{x:110,y:68},radius:19}],def);
    if (!c.getTransform().isIdentity || c.globalAlpha !== 1) failures.push(kind+' leaked canvas state');
    c.restore();
  }
  // Compare just the painted pixels at a fixed time and position. The ground,
  // framing and text must never make two identical state brushes pass.
  const stateGroups = [
    ['survey_spire', 'survey_spire_lit'],
    ['ritual_plinth_buried', 'ritual_plinth_ready', 'ritual_plinth_cursed', 'ritual_plinth_sanctified', 'ritual_plinth_spent'],
    ['casket_strapped_3', 'casket_strapped_2', 'casket_strapped_1'],
    ...Object.keys(q.wells).filter(kind => kind.endsWith('_full')).map(kind =>
      ['full', 'half', 'dry'].map(state => kind.slice(0, -4) + state)),
  ];
  for (const group of stateGroups) {
    const seen = new Map();
    for (const kind of group) {
      const def = q.looks[kind];
      c.clearRect(0, 0, width, tile.height);
      q.brushes[def.painter](envForTile, [{kind, pos:{x:110,y:68}, radius:19}], def);
      const frame = tile.toDataURL('image/png');
      if (seen.has(frame)) failures.push(kind + ' paints the same state as ' + seen.get(frame));
      seen.set(frame, kind);
    }
  }
  const oldUpload=q.ground.asyncUpload, oldBudget=q.ground.bakeBudgetMs;
  try {
    q.ground.asyncUpload=false;
    q.ground.bakeBudgetMs=Infinity;
    rows.forEach(([label, key, params], i)=>{
      const kind = params ? all.find(([,v])=>v.painter===key &&
        Object.entries(params).every(([k,value])=>v.params?.[k]===value))?.[0] : key;
      const def=q.looks[kind];
      if (!def) throw Error('Missing study fixture '+label);
      const x=480+i%4*72, y=480+Math.floor(i/4)*54, scale=1.65;
      const tall = key==='survey_spire_lit' || key==='leyCapacitor';
      const left=x-width/2/scale, top=y-(tall?90:70)/scale;
      c.resetTransform(); c.clearRect(0,0,width,tile.height);
      c.scale(scale,scale); c.translate(-left,-top);
      __game.renderer.ground.draw(c,world,left,top,width/scale,tile.height/scale);
      const radius=key==='survey_spire_lit'?14:21;
      q.brushes[def.painter](envForTile,[{kind,pos:{x,y},radius,rot:0}],def);
      c.resetTransform();
      const sx=i%4*width, sy=Math.floor(i/4)*height;
      g.drawImage(tile,sx,sy); g.fillStyle='#1b201f'; g.fillRect(sx,sy+tile.height,width,30);
      g.fillStyle='#ede6d6'; g.font='16px Georgia'; g.fillText(label,sx+12,sy+height-9);
    });
  } finally {
    q.ground.asyncUpload=oldUpload;
    q.ground.bakeBudgetMs=oldBudget;
  }
  return {count:all.length, failures, samples:sheet.toDataURL(), fatal:__game.crash().fatal};
};
