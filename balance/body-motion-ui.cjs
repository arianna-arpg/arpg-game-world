// Run against the game build, with disposable saves and a detached canvas.
const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');
const scratch = makeTempDir('hw-motion-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const server = await startGameServer({ root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
    savesDir: path.join(scratch, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1280, height: 900, useContentSize: true,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  const wc = win.webContents;
  const run = (fn, ...args) => wc.executeJavaScript('(' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')');
  const timer = setTimeout(() => { console.error('Motion checks timed out'); app.exit(1); }, 90000);
  try {
    await win.loadURL(server.url);
    await run(async () => {
      await __game.hydrated();
      __game.account().ledger.prologue_lived = 1;
      __game.account().ledger.mireille_flasks_filled = 1;
      __game.devStartRun('warrior');
      __game.hold(true);
      __game.ui.hideAll();
      window.w = __game.world();
      window.r = __game.renderer;
      r.quietHud = { matches: false };
      r.canvas = document.createElement('canvas');
      r.canvas.width = r.canvas.height = 320;
      window.c = r.ctx = r.canvas.getContext('2d');
      const p = w.player;
      r.cam = { x: p.pos.x - 40, y: p.pos.y - 40 };
      w.actors = [p];
      w.corpses = [];
      w.time = 30;
      window.spawn = id => {
        const a = w.createMonster(id, 3, 'enemy');
        a.pos = { ...p.pos };
        a.tier = p.tier;
        a.facing = 0;
        a.spawnedAt = -1;
        w.actors.push(a);
        return a;
      };
      window.paint = (a, draw) => {
        c.clearRect(0, 0, 320, 320);
        c.save();
        c.translate(160, 160);
        c.scale(3, 3);
        c.translate(-a.pos.x, -a.pos.y);
        if (draw) draw();
        else r.drawActor(a, w);
        c.restore();
        return c.canvas.toDataURL();
      };
    });
    await run(() => {
      const check = (ok, msg) => { if (!ok) throw Error(msg); };
      const blank = c.canvas.toDataURL();
      for (const suffix of ['', '_pyre', '_rime', '_storm', '_void', '_colossus']) {
        const a = spawn('target_dummy' + suffix);
        const idle = paint(a);
        check(idle !== blank, a.defId + ' did not render');
        w.time += .73;
        check(paint(a) === idle, a.defId + ' moved without a hit');
        a.hitFlash = .11;
        check(paint(a) !== idle, a.defId + ' missed its hit');
        a.hitFlash = 0;
        check(paint(a) === idle, a.defId + ' failed to settle');
      }
      for (const id of ['zombie', 'dire_wolf', 'broodling', 'mire_leech']) {
        const a = spawn(id);
        const pos = { ...a.pos }, radius = a.radius;
        a.bodyWalk = { travel: .3, at: w.time, direction: 0 };
        const aStep = paint(a);
        a.bodyWalk.travel += 1.6;
        check(paint(a) !== aStep, id + ' missing stride');
        a.bodyAction = { at: w.time, profile: 'thrust', facing: .1 };
        const strike = paint(a);
        a.bodyWalk.travel += 1;
        check(paint(a) === strike && strike !== aStep, id + ' steps overriding attack');
        check(pos.x === a.pos.x && pos.y === a.pos.y && radius === a.radius, id + ' moved hitbox');
      }
      const shade = spawn('court_hex_wraith'), hover = paint(shade);
      w.time += .71;
      check(paint(shade) !== hover, 'hover did not move');
      const wolf = spawn('dire_wolf');
      w.kill(wolf);
      const remains = () => paint(wolf, () => r.drawCorpses(w));
      const early = remains();
      w.time += .24;
      const falling = remains();
      w.time += .20;
      const settled = remains();
      check(early !== falling && falling !== settled && settled !== blank, 'collapse missing');
      r.quietHud = { matches: true };
      w.time -= .44;
      check(remains() === settled, 'reduced motion should show the remains immediately');
      r.quietHud = { matches: false };
      w.removeCorpse(w.corpses[0]);
      check(remains() === blank, 'consumed body still visible');
    });
    assert.equal(await run(() => __game.crash().fatal), null);
    console.log('PASS six practice posts, creature strides, hover, strikes, corpse handoff and reduced motion.');
  } finally { clearTimeout(timer); win.destroy(); server.server.close(); }
}).then(() => app.exit(0), err => { console.error(err); app.exit(1); });
