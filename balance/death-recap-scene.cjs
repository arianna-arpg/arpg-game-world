'use strict';

// Run with Electron to inspect this encounter in the current game. The same
// encounter drives the UI acceptance test and the reloadable local browser page.
async function stageDeathRecap() {
  await __game.hydrated();
  __game.hold(true);
  __game.account().ledger.prologue_lived = 1;
  __game.devStartRun('warrior');
  __game.ui.hideAll();
  const w = __game.world(), p = w.player;
  p.ward = 24;
  p.sheet.setSource('recap-fixture', [{ stat: 'fireRes', kind: 'override', value: 0.5 }]);
  for (const [essence, count] of [['coarse', 9], ['glimmering', 3], ['brilliant', 1], ['pristine', 1]]) {
    w.grantEssence(w.localSeat, { essence, count });
  }
  for (const [id, power, delay] of [
    ['storm_acolyte', 1.9, 0], ['pyre_acolyte', 0.6, 1.25], ['storm_acolyte', 1.1, 0.95],
    ['pyre_acolyte', 1.3, 1.85], ['storm_acolyte', 1.65, 1.3], ['pyre_acolyte', 0.5, 0.95],
    ['storm_acolyte', 4, 0.65], ['pyre_acolyte', 40, 0.35],
  ]) {
    w.time += delay;
    const foe = w.createMonster(id, 2, 'enemy');
    foe.pos = { ...p.pos };
    w.actors.push(foe);
    w.resolveHit(foe, foe.skills.find(Boolean), p, power);
  }
  if (!w.gameOver) throw Error('Fixture did not reach the ordinary death flow');
  __game.step(160, 40);
}

async function openReport() {
  try {
    await stageDeathRecap();
    const screen = document.querySelector('#death-screen');
    await Promise.allSettled(screen.getAnimations().map(a => a.finished));
    screen.querySelector('.recap-entry').click();
    const reader = screen.querySelector('#death-recap-reader');
    if (reader.hidden || !reader.querySelector('.recap-trace')) throw Error('Death Recap did not open');
  } finally {
    __game.hold(false);
  }
}

module.exports = { stageDeathRecap };

// Electron can import its entry through the default app's module loader.
const path = require('node:path');
if (process.versions.electron && process.argv[1] && path.relative(__filename, path.resolve(process.argv[1])) === '') {
  const { app, BrowserWindow, screen } = require('electron');
  const fs = require('node:fs');
  const { execFile } = require('node:child_process');
  const { promisify } = require('node:util');
  const { makeTempDir } = require('../scripts/temp-dir.cjs');
  const { startGameServer } = require('../launcher/server.cjs');
  const repo = path.resolve(__dirname, '..');
  const scratch = makeTempDir('hw-recap-session-');
  console.log('Preparing local encounter in ' + scratch);
  app.setPath('userData', path.join(scratch, 'profile'));

  app.whenReady().then(async () => {
    const root = path.join(scratch, 'build');
    const vite = path.join(path.dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');
    await promisify(execFile)(process.execPath, [vite, 'build', '--outDir', root, '--logLevel', 'error'],
      { cwd: repo, windowsHide: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
    const game = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    fs.writeFileSync(path.join(root, 'death-recap.html'), game.replace('</body>',
      '<script type="module" src="./death-recap-session.mjs"></script></body>'));
    fs.writeFileSync(path.join(root, 'death-recap-session.mjs'), [
      stageDeathRecap.toString(), openReport.toString(), 'window.recapSessionReady = openReport();',
    ].join('\n'));
    const { server, url } = await startGameServer({ root, savesDir: path.join(scratch, 'saves') });
    const address = new URL('death-recap.html', url).href;
    const area = screen.getPrimaryDisplay().workAreaSize;
    const win = new BrowserWindow({ show: false, width: Math.min(1440, area.width), height: Math.min(900, area.height),
      autoHideMenuBar: true, backgroundColor: '#10191c' });
    win.once('closed', () => { server.close(); app.quit(); });
    await win.loadURL(address);
    await win.webContents.executeJavaScript('window.recapSessionReady.then(() => true)');
    win.show();
    win.focus();
    const result = await win.webContents.executeJavaScript(`(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const recap = document.querySelector('.death-recap');
      await Promise.allSettled(recap.getAnimations({subtree:true}).filter(a => a.effect?.getComputedTiming().endTime !== Infinity).map(a => a.finished));
      return { cause:recap.querySelector('h2').innerText, intervals:recap.querySelectorAll('[data-recap-bin]').length,
        logEntries:recap.querySelectorAll('.recap-log li').length, defenses:!!recap.querySelector('.recap-defenses'),
        crash:!!__game.crash().overlay };
    })()`);
    if (result.crash || !result.intervals || !result.defenses || !result.logEntries) throw Error('Incomplete encounter');
    const capture = process.env.HOLLOW_WAKE_RECAP_SCENE_IMAGE;
    if (capture) fs.writeFileSync(capture, (await win.webContents.capturePage()).toPNG());
    console.log('Ready ' + JSON.stringify({ address, scratch, ...result }));
  }).catch(error => {console.error(error); app.exit(1);});
}
