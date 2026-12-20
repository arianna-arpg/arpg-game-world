// Build first, then run npx electron balance/codex-playback-ui.cjs.
// Exercise the shared player in Chromium with a disposable account and profile.
const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
const { startGameServer } = require('../launcher/server.cjs');
const temp = require('../scripts/temp-dir.cjs').makeTempDir('hw-codex-playback-');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
app.setPath('userData', path.join(temp, 'profile'));
if (process.env.HOLLOW_WAKE_QA_GPU !== '1') app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const root = path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist');
  const server = await startGameServer({ root, savesDir: path.join(temp, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1366, height: 720, useContentSize: true,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  const wc = win.webContents;
  const js = source => wc.executeJavaScript(source);
  const wait = async condition => {
    const end = Date.now() + 20000;
    while (Date.now() < end) {
      if (await js(condition)) return;
      await sleep(80);
    }
    throw Error('Timed out waiting for ' + condition);
  };
  const state = "document.querySelector('.cx-stage')?.dataset.cxPreviewState";
  const capture = async () => {
    await sleep(400);
    wc.invalidate();
    return wc.capturePage();
  };
  const timer = setTimeout(() => { console.error('Codex playback timed out'); app.exit(1); }, 100000);
  try {
    let attempts = 0;
    wc.session.webRequest.onBeforeRequest({ urls: ['http://127.0.0.1/*'] }, (request, done) => {
      done({ cancel: new URL(request.url).pathname === '/showcase.html' && ++attempts === 1 });
    });
    await win.loadURL(server.url);
    await js("__game.hydrated()");
    await js(`Object.defineProperty(navigator,'getGamepads',{value:()=>[]});
      document.querySelector('#sm-codex').click();
      document.querySelector('[data-front-motion]')?.click();`);
    await sleep(650);
    const initial = await capture();
    await js("document.querySelector('.cx-stage').scrollIntoView({block:'center'})");
    await wait(state + "==='unavailable'");
    assert.equal(await js("document.querySelectorAll('iframe[data-skill-showcase-engine]').length"), 0);
    await js("document.querySelector('[data-cx-play]').click()");
    await wait(state + "==='ready' && __skillShowcases.stats().blits > 5");
    assert.equal(attempts, 2);
    assert.ok(await js(`(() => {
      const f = document.querySelector('iframe[data-skill-showcase-engine]');
      return !f.getClientRects().length && f.contentWindow.__hwShowcaseWorker?.isWorkerBacked;
    })()`));
    console.log('PASS Retry replaces a failed engine and renders real worker frames without a layout box');

    // Keep the entrance still so even a subtle global tint is detectable.
    const before = await capture();
    const box = await js("document.querySelector('.cx-detail').getBoundingClientRect().toJSON()");
    await js("document.querySelector('.cx-detail').scrollTop = 0");
    await wait("!__skillShowcases.stats().running");
    const after = await capture();
    const { width, height } = before.getSize();
    const sx = width / await js('innerWidth'), sy = height / await js('innerHeight');
    const a = initial.toBitmap(), b = before.toBitmap(), c = after.toBitmap();
    assert.deepEqual(initial.getSize(), before.getSize());
    assert.deepEqual(before.getSize(), after.getSize());
    let changed = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (x >= box.left * sx - 2 && x <= box.right * sx + 2 && y >= box.top * sy - 2 && y <= box.bottom * sy + 2) continue;
      const i = (y * width + x) * 4;
      const pixel = a.readUInt32LE(i);
      if (pixel !== b.readUInt32LE(i) || pixel !== c.readUInt32LE(i)) changed++;
    }
    assert.equal(changed, 0, 'pixels changed outside the reading pane');
    console.log('PASS scrolling into and out of playback preserves all surrounding pixels');

    // Exactly touching the clip boundary is different from being offscreen.
    await js(`const clip = document.createElement('div');
      clip.style.cssText = 'position:fixed;top:0;left:0;width:160px;height:90px;overflow:auto';
      clip.innerHTML = '<div style="height:90px"></div><div class="skill-showcase" data-skill-showcase="cleave"></div>';
      document.body.append(clip);`);
    await sleep(350);
    assert.equal(await js('__skillShowcases.stats().visible'), 0);
    await js('clip.scrollTop = clip.scrollHeight');
    await wait("clip.lastElementChild.hasAttribute('data-showcase-ready')");
    await js('clip.remove()');
    console.log('PASS positive overlap wakes a player that initially touched the scroll edge');

    await js(`__game.hold(true);
      __game.account().ledger.prologue_lived = 1;
      __game.devStartRun('warrior');
      __game.ui.hideAll();
      __game.ui.showCodex();
      document.querySelector('.cx-stage').scrollIntoView({block:'center'});`);
    await wait(state + "==='ready'");
    await js('__game.perfFrames(true); __game.step(120, 100)');
    assert.equal(await js('__game.perfFrames().gap.length'), 120);
    assert.equal(await js('__game.renderer.pixelScale'), 1);
    await js("document.querySelector('[data-cx-back]').click()");
    await wait("!__skillShowcases.stats().running");
    await js('__game.step(2, 16)');
    assert.equal(await js('__game.renderer.pixelScale'), 1);
    await js('__game.step(120, 100)');
    assert.ok(await js('__game.renderer.pixelScale < 1'), 'ordinary slow gameplay still scales down');
    assert.ok(await js('!__game.crash().fatal'));
    console.log('PASS slow preview frames stay in diagnostics and only gameplay changes auto resolution');

    // Fail the worker asset in a fresh document, leaving the fallback intact.
    let blocked = false;
    await wc.session.clearCache();
    wc.session.webRequest.onBeforeRequest({ urls: ['http://127.0.0.1/*'] }, (request, done) => {
      const cancel = new URL(request.url).pathname.includes('/showcase.worker-');
      if (cancel) blocked = true;
      done({ cancel });
    });
    await win.loadURL(server.url);
    await js('__game.hydrated()');
    await js(`document.querySelector('#sm-codex').click();
      document.querySelector('.cx-stage').scrollIntoView({block:'center'})`);
    await wait(state + "==='ready' && __skillShowcases.stats().blits > 5");
    assert.ok(blocked, 'worker asset was blocked');
    assert.ok(await js(`(() => {
      const f = document.querySelector('iframe[data-skill-showcase-engine]');
      const { config, canvas } = f.contentWindow.__hwShowcase;
      return !f.getClientRects().length && !f.contentWindow.__hwShowcaseWorker
        && canvas.width === config.render.w && canvas.height === config.render.h;
    })()`));
    console.log('PASS a failed worker automatically falls back to a full-size, isolated renderer');
  } finally {
    clearTimeout(timer);
    win.destroy();
    server.server.close();
  }
}).then(() => app.exit(0), error => { console.error(error); app.exit(1); });
