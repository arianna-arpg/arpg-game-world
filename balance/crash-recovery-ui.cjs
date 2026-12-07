// Build first, then run with Electron. The report and the save live in a disposable profile.
const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');

const scratch = makeTempDir('hw-crash-recovery-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const server = await startGameServer({
    root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
    savesDir: path.join(scratch, 'saves'),
  });
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const evaluate = source => win.webContents.executeJavaScript(source);
  const until = async source => {
    for (let i = 0; i < 200; i++) {
      if (await evaluate(source)) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const state = await evaluate("({fatal:window.__game?.crash().fatal?.msg, zone:window.__game?.world().zone?.id, time:window.__game?.world().time, ready:document.readyState})");
    throw Error('Timed out waiting for ' + source + ' ' + JSON.stringify(state));
  };
  try {
    await win.loadURL(server.url);
    await until('!!window.__game');
    await evaluate("__game.hydrated().then(() => { __game.devStartRun('magician'); })");
    await evaluate('__game.step(2)');
    // Fail from the real simulation frame just after the same kind of object strike we want to diagnose.
    await evaluate(`(() => {
      const w = __game.world(), p = w.player;
      const a = w.createMonster('chalice_blood_avatar', 1, 'enemy');
      a.pos = {x:p.pos.x + 30, y:p.pos.y};
      w.promoteMonster(a, 'rare', 1, {affixes:['mortar_barrage']});
      if (!w.actors.includes(a)) w.actors.push(a);
      const inst = p.skills.find(Boolean);
      w.update = () => {
        w.strikeCurioDoodad({kind:'stone',pos:p.pos}, a, inst);
        Object.defineProperty(w, 'deathBursts', {get(){throw Error('Unreadable secondary state')}});
        throw new Error('Recovery drill <stack>', {cause:new Error('Impact cause')});
      };
    })()`);
    await until("!!document.querySelector('#crash-overlay')");
    assert.match(await evaluate('__game.crash().suppressed'), /Recovery drill/);
    await evaluate("Promise.reject({code:'FOLLOW_UP', requestBody:'private-payload'}); void 0");
    await until("window.__hwCrash.history()[0]?.text.includes('FOLLOW_UP')");
    const beforeRestart = await evaluate('window.__hwCrash.history()[0].text');
    const savedFile = path.join(scratch, 'report.txt');
    const download = new Promise((resolve,reject) => win.webContents.session.once('will-download', (_e,item) => {
      item.setSavePath(savedFile);
      item.once('done', (_ev,state) => state === 'completed' ? resolve() : reject(Error(state)));
    }));
    await evaluate("Array.from(document.querySelectorAll('#crash-overlay button')).find(b => b.textContent === 'Save report').click()");
    await download;
    assert.equal(await require('node:fs/promises').readFile(savedFile, 'utf8'), beforeRestart);
    const loaded = new Promise(resolve => win.webContents.once('did-finish-load', resolve));
    await evaluate("document.querySelector('#crash-restart').click()");
    await loaded;
    await until("!!window.__game && !!document.querySelector('#sm-keys')");
    await evaluate("__game.hydrated().then(() => document.querySelector('#sm-keys').click())");
    await evaluate("document.querySelector('[data-opttab=saves]').click()");
    assert.equal(await evaluate("document.querySelectorAll('[data-crash-history] details').length"), 1);
    const report = await evaluate("document.querySelector('[data-crash-history] summary').click();document.querySelector('[data-crash-history] pre').textContent");
    assert.equal(report, beforeRestart);
    for (const match of [/FATAL game loop: Recovery drill <stack>/, /Caused by: Error: Impact cause/,
      /phase: world simulation/, /build: .* @ [a-f0-9]{40}/, /layout seed \d+/, /run: seed \d+/,
      /character build: mode=\S+/, /equipped arts: .* L\d+/, /equipment:/, /active statuses:/,
      /nearby elites: .*chalice_blood_avatar.*mortar_barrage/, /object strike .*chalice_blood_avatar/,
      /nearby death bursts: \(unavailable\)/, /frame \d+: /, /FOLLOW_UP/]) assert.match(report, match);
    assert.doesNotMatch(report, /private-payload/);
    assert.match(report, /\bat\s+\S/);
    assert.match(report, /hero: magician/);
    assert.equal(await evaluate('__game.crash().fatal'), null);
    console.log('PASS game-loop failure, elite strike, unreadable scene section, cause, follow-up, text export and restart.');

    // A missing game bundle cannot call any module code. Its document alone must retain the report.
    const session = win.webContents.session;
    session.webRequest.onBeforeRequest({urls:['<all_urls>']}, (details, callback) =>
      callback({cancel:details.resourceType === 'script' && new URL(details.url).pathname.includes('/assets/')}));
    await win.loadURL(server.url);
    await until("document.body.innerText.includes('HOLLOW WAKE FAILED TO START')");
    assert.match(await evaluate('__hwCrash.history()[0].text'), /phase: startup/);
    session.webRequest.onBeforeRequest(null);
    await win.loadURL(server.url);
    await until('!!window.__game');
    assert.equal(await evaluate('__hwCrash.history().length'), 2);
    assert.match(await evaluate('__hwCrash.history()[0].text'), /assets\/.*\.js/);
    assert.match(await evaluate('__hwCrash.history()[1].text'), /Impact cause/);
    console.log('PASS missing game bundle retained across recovery alongside the original incident.');

    const edges = await evaluate(`(() => {
      const rec = __hwCrash, key = 'arpg_crash_reports_v1';
      const original = localStorage.getItem(key), put = Storage.prototype.setItem;
      const ok = {};
      try {
        localStorage.setItem(key, '{broken');
        ok.corrupt = rec.history().length === 0;
        const cycle = new Error('cycle'); cycle.cause = cycle;
        const fatal = rec.entry('test', new AggregateError([cycle], 'aggregate'), 'https://example.test/game.js?token=secret:7:19');
        const text = rec.format(fatal, [], 'x'.repeat(50000));
        ok.bounded = text.length < 27000 && text.includes('[truncated]') && text.includes('Related: Error: cycle');
        ok.redacted = !text.includes('token=secret') && text.includes('game.js:7:19');
        localStorage.setItem(key, JSON.stringify([{t:1,summary:'old version',text:'legacy'}]));
        rec.retain(fatal, text);
        ok.legacy = rec.history()[1]?.text === 'legacy';
        for (let i=0; i<8; i++) rec.retain({...fatal,t:i+2}, 'row '+i);
        ok.rotation = rec.history().length === 5 && rec.history()[0].text === 'row 7';
        Storage.prototype.setItem = function(k,v) {
          if (k === key && JSON.parse(v).length > 1) throw new Error('quota');
          return put.call(this,k,v);
        };
        ok.quota = rec.retain(fatal,'survives') && rec.history().length === 1;
        Storage.prototype.setItem = () => { throw Error('blocked'); };
        ok.blocked = !rec.retain(fatal,'blocked') && rec.history()[0].text === 'survives';
      } finally {
        Storage.prototype.setItem = put;
        localStorage.setItem(key,original);
      }
      return ok;
    })()`);
    assert.deepEqual(edges, {corrupt:true,bounded:true,redacted:true,legacy:true,rotation:true,quota:true,blocked:true});
    await evaluate(`(() => {
      for (const ev of [
        new ErrorEvent('error', { message: 'ResizeObserver loop completed with undelivered notifications.', filename: location.href, lineno: 0, colno: 0, error: null }),
        new ErrorEvent('error', { message: 'ResizeObserver loop completed with undelivered notifications.', filename: location.href, lineno: 0, colno: 0, error: new Error('ResizeObserver loop completed with undelivered notifications.') }),
        new ErrorEvent('error', { message: 'ResizeObserver loop limit exceeded', filename: location.href, lineno: 0, colno: 0 }),
      ]) dispatchEvent(ev);
    })()`);
    assert.equal(await evaluate('__game.crash().fatal'), null);
    assert.equal(await evaluate("!!document.querySelector('#crash-overlay')"), false);
    await evaluate("setTimeout(() => dispatchEvent(new ErrorEvent('error',{message:'No stack drill',filename:'https://example.test/skill.js',lineno:41,colno:9})),0); void 0");
    await until("!!document.querySelector('#crash-overlay')");
    assert.match(await evaluate('__hwCrash.history()[0].text'), /skill\.js:41:9/);
    console.log('PASS missing stack, nested and cyclic errors, URL cleanup, older reports, storage eviction and denied writes.');
  } finally {
    win.destroy();
    server.server.close();
  }
}).then(() => app.exit(0), error => { console.error(error); app.exit(1); });
