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
  __game.devStartRun('warrior');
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
  return { opening, complete, earned, clicks, padLabels, padCombo, fatal: __game.crash().fatal };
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
    assert.deepEqual(result, { opening:true,complete:true,earned:true,clicks:true,padLabels:true,padCombo:true,fatal:null });
  } finally {
    clearTimeout(timeout); win?.destroy(); server?.server.close();
  }
}).then(() => app.exit(0), err => { console.error(err); app.exit(1); });
