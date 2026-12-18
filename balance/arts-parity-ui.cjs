// Run against a production build. All saves and loadouts are disposable.
const { app, BrowserWindow } = require('electron');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');
const root = path.resolve(__dirname, '..');
const scratch = makeTempDir('hw-arts-parity-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const classes = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e',
    "import {CLASSES} from './src/data/classes.ts'; console.log(JSON.stringify(CLASSES.map(({id,look,color})=>({id,look,color}))))"],
    { cwd: root, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8' }));
  const server = await startGameServer({ root: path.resolve(root, process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
    savesDir: path.join(scratch, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1440, height: 940, useContentSize: true,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  const wc = win.webContents;
  const run = (fn, ...args) => wc.executeJavaScript('(' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')');
  const output = process.env.HOLLOW_WAKE_ARTS_CAPTURE;
  const capture = async name => {
    if (!output) return;
    const rect = await run(() => {
      const { x, y, width, height } = page.getBoundingClientRect();
      return { x: Math.floor(x), y: Math.floor(y), width: Math.ceil(width), height: Math.ceil(height) };
    });
    await new Promise(resolve => setTimeout(resolve, 180));
    fs.writeFileSync(path.join(output, name + '.png'), (await wc.capturePage(rect)).toPNG());
  };
  const timeout = setTimeout(() => { console.error('Arts parity timed out'); app.exit(1); }, 60000);
  try {
    await win.loadURL(server.url);
    await run(async () => {
      await __game.hydrated();
      __game.account().ledger.prologue_lived = 1;
      __game.devStartRun('warrior');
      __game.ui.hideAll();
      __game.world().update = () => {};
      __game.step(3);
    });
    const tested = await run(classes => {
      const w = __game.world(), a = w.player, r = __game.renderer;
      const original = r.drawCombatBodyEdge;
      let frame;
      r.drawCombatBodyEdge = (actor, world, look) => {
        if (actor === a) frame = { ...look.field, radius: look.radius };
      };
      const draw = () => { frame = null; r.drawActor(a, w); return frame; };
      const old = { look: a.look, color: a.color, cosmeticLoadout: a.cosmeticLoadout,
        downed: a.downed, bodyWalkPose: a.bodyWalkPose, bodyActionPose: a.bodyActionPose };
      const radius = a.radius;
      try {
        for (const c of classes) {
          a.look = c.look;
          a.color = c.color;
          const f = draw();
          if (f?.id !== 'apparition_' + c.id || f.tint || !f.radius || a.radius !== radius)
            throw Error('Class painting or collision radius mismatch for ' + c.id + ' ' + JSON.stringify(f));
        }
        a.cosmeticLoadout = { slots: { playerModel: 'model_warrior' }, skills: {} };
        if (draw().id !== 'apparition_warrior') throw Error('Wardrobe class override lost');
        a.bodyWalkPose = { travel: 1.5, direction: 0, weight: 1 };
        if (draw().pose !== 1) throw Error('No stride');
        a.bodyActionPose = { sx: 1, sy: 1, facing: 0, shift: 0, turn: 0, prepare: 1, strike: 0 };
        if (draw().pose !== -1) throw Error('Windup lost to stride');
        a.downed = true;
        if (draw().pose !== 0) throw Error('Downed class still moving');
        a.cosmeticLoadout = undefined;
        a.look = 'spirit';
        if (draw().id) throw Error('Custom form overwritten');
        return classes.length;
      } finally { r.drawCombatBodyEdge = original; Object.assign(a, old); }
    }, classes);
    console.log('Checked ' + tested + ' player models, stride, action, downed pose and model overrides');
    await run(async () => {
      const ui = __game.ui;
      ui.toggleInventory(); ui.folioSync(); await Promise.resolve();
      document.getElementById('inventory').getAnimations().forEach(a => a.finish());
      await new Promise(resolve => requestAnimationFrame(resolve));
      document.querySelector('#inventory [data-characterflap]').click(); ui.folioSync(); await Promise.resolve();
      const colors = root => [...root.querySelectorAll('linearGradient stop')].map(s => getComputedStyle(s).stopColor);
      const weapon = colors(document.querySelector('.ce-engraving'));
      document.querySelector('#inventory [data-buildflap]').click(); ui.folioSync(); await Promise.resolve();
      window.page = document.getElementById('skills-panel');
      window.film = page.getAnimations().find(a => a.animationName === 'arts-unroll');
      film.pause(); await film.ready;
      const writing = page.querySelector('.arts-writing');
      if (weapon.length !== 7 || new Set(weapon).size < 3 || colors(writing).join() !== weapon.join()
        || getComputedStyle(writing.querySelector('.arts-ink-trail use:last-child')).stroke !== weapon[0])
        throw Error('Quill and ink no longer share the Character weapon palette');
    });
    await run(() => {
      window.sampleInk = t => {
        film.currentTime = t * film.effect.getTiming().duration;
        const ink = page.querySelector('.arts-writing'), pen = ink.querySelector('.arts-quill');
        const path = ink.querySelector('path[pathLength]');
        const progress = parseFloat(getComputedStyle(pen).offsetDistance) / 100;
        const dest = path.getPointAtLength(path.getTotalLength() * progress).matrixTransform(path.getScreenCTM());
        const nib = new DOMPoint(0, 0).matrixTransform(pen.getScreenCTM());
        const edge = page.querySelector('.arts-spindle').getBoundingClientRect().top;
        const error = Math.hypot(nib.x - dest.x, nib.y - dest.y);
        if (!(progress > 0 && progress < 1 && error < 2 && nib.y < edge))
          throw Error('Quill alignment ' + JSON.stringify({ t, progress, error, nib, edge }));
        return error;
      };
    });
    // A wide screen can still have a narrow dock. Exercise the scroll's
    // actual proportions independently of the viewport breakpoints.
    for (const [width, height, paperWidth, paperHeight] of [[980,720,450,265], [1680,1050,345,600], [1440,940,0,0]]) {
      win.setContentSize(width, height);
      const result = await run(async (pw, ph) => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const paper = page.querySelector('.arts-scroll-ornament'), initial = page.style.cssText;
        if (pw) page.style.setProperty('width', pw + 'px', 'important');
        if (ph) page.style.setProperty('height', ph + 'px', 'important');
        const bounds = paper.getBoundingClientRect();
        let error = 0;
        for (let frame = 32; frame <= 86; frame += 2)
          error = Math.max(error, sampleInk(frame / 100));
        page.style.cssText = initial;
        return { width: bounds.width, height: bounds.height, error };
      }, paperWidth, paperHeight);
      console.log('Quill on ' + width + 'x' + height, result);
      if (output && !paperWidth) for (const t of [.36, .49, .62, .76]) {
        await run(t => sampleInk(t), t);
        await capture('quill-' + width + '-' + Math.round(t * 100));
      }
    }
    await run(async () => {
      film.finish(); await film.finished;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      window.cards = () => [...page.querySelectorAll('.arts-card')];
      window.light = el => Number(getComputedStyle(el, '::before').opacity);
      window.chosen = cards()[0].dataset.skillId;
    });
    await capture('rest');
    const pos = await run(() => {
      const r = cards()[0].querySelector('button').getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    wc.sendInputEvent({ type: 'mouseMove', ...pos });
    await new Promise(resolve => setTimeout(resolve, 250));
    await capture('hover');
    assert(await run(() => light(cards()[0]) > .95 && !page.querySelector('.arts-writing')), 'Whole card hover');
    wc.sendInputEvent({ type: 'mouseMove', x: 1, y: 1 });
    await run(() => {
      cards()[0].querySelector('[data-arts-toggle]').click();
      __game.ui.refreshInventory();
    });
    await new Promise(resolve => setTimeout(resolve, 250));
    await capture('selected');
    assert(await run(() => {
      const lit = [...page.querySelectorAll('.is-art-selected')];
      return lit.length === 2 && lit.every(el => el.dataset.skillId === chosen && light(el) > .5);
    }), 'Selection survives partial and full redraws on both surfaces');
    assert(await run(() => {
      const next = [...page.querySelectorAll('[data-rack-jump]')].find(el => el.dataset.skillId !== chosen);
      next.click();
      const lit = [...page.querySelectorAll('.is-art-selected')];
      return lit.length === 2 && lit.every(el => el.dataset.skillId === next.dataset.skillId);
    }), 'Rack navigation moves selection');
    await run(() => cards()[0].querySelector('[data-arts-toggle]').focus());
    await new Promise(resolve => setTimeout(resolve, 250));
    assert(await run(() => light(cards()[0]) > .95), 'Keyboard focus lights the whole card');
    assert.equal(await run(() => __game.crash().fatal), null);
    console.log('Arts writing, hit testing, selection and redraws passed.');
  } finally { clearTimeout(timeout); win.destroy(); server.server.close(); }
}).then(() => app.exit(0), e => { console.error(e); app.exit(1); });
