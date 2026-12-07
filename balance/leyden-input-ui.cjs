// Run against a built client. Exercises physical remapped keyboard, controller and mouse input.
const assert = require('node:assert/strict');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { startGameServer } = require('../launcher/server.cjs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const scratch = makeTempDir('hollow-leyden-input-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

async function play() {
  await __game.hydrated();
  __game.hold(true);
  __game.account().ledger.prologue_lived = 1;
  const director = __game.director();
  director.stage({ id:'leyden-precision', duration:1, warmup:0, hero:{
    classId:'warrior', level:10, skills:[{id:'sovereign_discharge', supports:[{id:'wandering_mark'}]}],
    bar:[null,null,null,'sovereign_discharge'],
  }});
  director.end();
  __game.hold(true);
  __game.ui.hideAll();
  __game.step(120);
  const w = __game.world(), p = w.player, settings = __game.settings(), renderer = __game.renderer;
  w.devIgnoreSkillAttributes = true;
  w.actors = [p];
  w.walk = null;
  settings.improvisedStrike = false;
  settings.keybinds.skillSlot2 = 'j';
  settings.keybinds.skillSlot3 = 'k';
  const frame = () => __game.step(1, 16);
  const key = (type, key) => window.dispatchEvent(new KeyboardEvent(type, {
    key, code: 'Key' + key.toUpperCase(), bubbles: true,
  }));
  const tap = k => { key('keydown',k); frame(); key('keyup',k); frame(); };
  function equip(id) {
    p.casting = null;
    p.useLock = 0;
    p.cooldowns.clear();
    p.fillResources();
    __game.devGrantSkill(id, 1, 2);
    p.skills[3] = null;
  }
  function prompts() {
    const labels = [];
    const saved = renderer.ctx.fillText;
    renderer.ctx.fillText = function(text, ...args) { labels.push(text); return saved.call(this,text,...args); };
    try { renderer.render(w); } finally { renderer.ctx.fillText = saved; }
    return labels;
  }
  settings.keybinds.skillSlot4 = 'l';
  settings.keybinds.skillSlot5 = 'n';
  const heel = p.skills[3];
  if (!heel?.sockets.some(s => s?.def.id === 'wandering_mark')) throw Error('Wandering Mark fixture missing');
  const precision = [];
  for (const [slot, wrong] of [[3,false],[4,false],[3,true]]) {
    p.skills[3] = p.skills[4] = null;
    p.skills[slot] = heel;
    p.useLock = 0;
    p.cooldowns.clear();
    p.leydenCharges = 0;
    const bound = slot === 3 ? 'k' : 'l';
    tap(bound);
    const cast = p.casting;
    if (!cast?.leydenSequence || cast.indicatorAt === undefined) throw Error('Missing precision cast');
    if (slot === 4) tap('k');
    cast.elapsed = cast.total * cast.indicatorAt;
    tap(wrong ? 'l' : bound);
    if (!wrong) {
      // Real ordered taps may arrive between two rendering frames.
      if (slot === 3) { key('keydown','l'); key('keyup','l'); }
      key('keydown','n'); key('keyup','n'); frame();
    }
    precision.push(cast.leydenSequence.matched === (wrong ? 0 : 3)
      && ((cast.empowered ?? 1) > 1) === !wrong);
    __game.step(90);
    if (p.leydenCharges !== (wrong ? 0 : 1)) throw Error('Unexpected Heel payoff');
  }
  p.skills[3] = p.skills[4] = null;
  equip('recoil_piledriver');
  tap('j');
  const opening = prompts().some(t => typeof t === 'string' && t.toUpperCase() === 'J  K  K');
  tap('j'); tap('k'); tap('k');
  const complete = p.casting?.leydenSequence?.matched === 3;
  __game.step(90);
  const earned = p.leydenCharges === 1;
  equip('capacitor_rebound');
  p.leydenCharges = 2;
  p.leydenHoldLeft = 8;
  tap('j');
  const canvas = document.querySelector('#game');
  const mouse = { bubbles:true, button:0, clientX:innerWidth*.55, clientY:innerHeight*.45 };
  for(let i=0;i<2;i++) {
    canvas.dispatchEvent(new MouseEvent('mousedown',mouse)); frame();
    window.dispatchEvent(new MouseEvent('mouseup',mouse)); frame();
  }
  const clicks = p.casting?.leydenSequence?.matched === 2 && p.leydenCharges === 0;
  equip('sovereign_discharge');
  p.leydenCharges = 0;
  const pad = { axes:[0,0,1,0], buttons:Array(17).fill(0) };
  window.__fakePads = [pad];
  // Swap two face buttons so the test catches a hardcoded A/B/X/Y sequence.
  settings.padBinds.skillSlot3 = 'pad:y';
  settings.padBinds.skillSlot5 = 'pad:b';
  frame();
  const button = n => { pad.buttons[n] = 1; frame(); pad.buttons[n] = 0; frame(); };
  button(0);
  const drawn = prompts().filter(t => typeof t === 'string' && t.includes('  '));
  const padLabels = drawn.some(t => t === 'Ⓨ  Ⓧ  Ⓑ');
  if (!padLabels) throw Error('Controller prompt contained ' + JSON.stringify(drawn));
  button(3); button(2); button(1);
  const padCombo = p.casting?.leydenSequence?.matched === 3;
  __game.step(90);
  p.useLock = 0;
  p.cooldowns.clear();
  p.fillResources();
  p.skills[2] = null;
  p.skills[4] = heel;
  button(2); // X casts the Art bound to the second beat of the remapped route.
  button(3);
  const padCast = p.casting;
  if (!padCast?.leydenSequence || padCast.indicatorAt === undefined) throw Error('Missing controller precision cast');
  padCast.elapsed = padCast.total * padCast.indicatorAt;
  button(2); button(1);
  const padMark = padCast.leydenSequence.matched === 3 && (padCast.empowered ?? 1) > 1;
  return { padMark, precision, opening, complete, earned, clicks, padLabels, padCombo, fatal: __game.crash().fatal };
}
app.whenReady().then(async () => {
  let server, win;
  const timeout = setTimeout(() => app.exit(1), 120000);
  try {
    server = await startGameServer({root:path.resolve(process.argv[2] || 'dist'), savesDir:path.join(scratch,'saves')});
    win = new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}});
    await win.loadURL(server.url);
    const result = await win.webContents.executeJavaScript('(' + play.toString() + ')()');
    console.log(result);
    assert.deepEqual(result, { padMark:true,precision:[true,true,true],opening:true,complete:true,earned:true,clicks:true,padLabels:true,padCombo:true,fatal:null });
  } finally {
    clearTimeout(timeout); win?.destroy(); server?.server.close();
  }
}).then(() => app.exit(0), err => { console.error(err); app.exit(1); });
