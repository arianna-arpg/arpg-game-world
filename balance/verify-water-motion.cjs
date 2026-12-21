// Run with node balance/verify-water-motion.cjs. No Fieldbook scripts or images.
// A whole-frame difference cannot distinguish ripples from a moving torch.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');

if (!process.versions.electron) {
  const profile = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hw-water-'));
  try {
    const test = require('node:child_process').spawnSync(require('electron'),
      [__filename, profile, ...process.argv.slice(2)],
      { cwd: root, stdio: 'inherit', timeout: 120000, windowsHide: true });
    if (test.error) throw test.error;
    assert.equal(test.status, 0, 'Water surface regression');
  } finally {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 4 });
  }
  return;
}

const { app, BrowserWindow } = require('electron');
app.setPath('userData', process.argv[2]);
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL('about:blank');
  const result = await require('esbuild').build({
    stdin: { contents: [
      "import { Renderer } from './src/render/renderer';",
      "import { VIS_CFG } from './src/render/vis/visConfig';",
      "import { makeSimWorld, bootSimEngine, SIM_ARENA_ID } from './src/sim/arena';",
      "import { seedGlobalRandom } from './src/sim/rng';",
      "import { TILESETS } from './src/data/tilesets';",
      "import { ZONES } from './src/data/zones';",
      "import { authoredMapOf, mapPixelSize } from './src/engine/authoredMaps';",
      'export ' + measure.toString()
    ].join('\n'), resolveDir: root, loader: 'ts' },
    bundle: true, write: false, format: 'iife', platform: 'browser', globalName: 'surfaceTest',
    target: 'es2022', loader: { '.css':'empty' }, logLevel: 'error',
    define: { 'import.meta.url':'"https://test.invalid/"', 'import.meta.env.DEV':'false',
      'import.meta.env.PROD':'true', 'import.meta.env.BASE_URL':'"/"' }
  });
  const rows = await win.webContents.executeJavaScript('try {' + result.outputFiles[0].text + ';surfaceTest.measure()}catch(e){({error:e.stack})}');
  if (rows.error) throw Error(rows.error);
  for (const { id, samples, moving, drift } of rows) {
    console.log(id, moving, 'of', samples, 'water samples changed, camera drift', drift);
    assert.equal(drift, 0);
    assert(samples > 5000 && moving > samples * .025, id + ' water is missing or still');
  }
  app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });

function measure() {
  bootSimEngine({ validate: false });
  const base = ZONES[SIM_ARENA_ID], seed = 1187, zoom = 1.3;
  const places = [['proving_yard','grand_arena',585,525], ['sunken_reliquary','crypt',465,285],
    ['riverland','strand',465,315], ['districts','courtland',1185,945]];
  return places.map(([id, tileset, x, y]) => {
    const restore = seedGlobalRandom(seed);
    const c = document.createElement('canvas');
    document.body.append(c);
    try {
      const r = new Renderer(c);
      r.worldOnly = r.directorClean = r.directorNoSightVeil = true;
      r.setRenderScale(1);
      Object.assign(VIS_CFG.ground, { bakeBudgetMs: Infinity, asyncUpload: false, maxChunks: 200 });
      r.setCaptureViewport({ w: 936, h: 624 });
      r.resize();
      const map = id === 'districts' || id === 'riverland' ? null : authoredMapOf(id);
      const ts = TILESETS[tileset];
      ZONES[SIM_ARENA_ID] = { ...base, level: 5, seed, tileset, theme: ts.theme, biome: ts.biome,
        size: map ? mapPixelSize(map) : id === 'districts' ? { w: 2400, h: 2100 } : { w: 2300, h: 1550 },
        structures: [], layoutType: map ? 'authored' : id,
        exits: id === 'riverland' ? [{ to:'crossroads', side:'w' }, { to:'lastlight', side:'e' }] : [],
        layoutParams: map ? { authored: id } : id === 'districts' ? { locale:'river_fortress' } : ts.layoutParams || {},
        layout: map ? [] : [...ts.layout || [], ...ts.common || []] };
      const w = makeSimWorld('warrior', seed);
      w.player.pos = r.directorFocus = { x, y };
      w.actors = [w.player];
      w.fonts = [];
      r.setBaseZoom(zoom);
      const discs = w.doodads.filter(d => d.kind === 'water' && !d.gone);
      const wet = id === 'riverland'
        ? (u,v) => discs.some(d => (u-d.pos.x)**2 + (v-d.pos.y)**2 < (d.radius-8)**2)
        : (u,v) => w.walk.regionAt(u,v) === (map ? 'water' : 'locale_river');
      const frame = time => {
        w.time = time;
        r.render(w);
        return c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      };
      frame(3);
      const first = frame(3), cam = { ...r.cam }, second = frame(4.25);
      let samples = 0, moving = 0;
      for (let j = 2; j < c.height-2; j += 2) for (let i = 2; i < c.width-2; i += 2) {
        const u = cam.x+i/zoom, v = cam.y+j/zoom;
        if (Math.hypot(u-x,v-y) < 64 || !wet(u,v) || !wet(u+5,v) || !wet(u-5,v) || !wet(u,v+5) || !wet(u,v-5)) continue;
        const k = 4*(j*c.width+i);
        samples++;
        if ([0,1,2].some(o => Math.abs(first[k+o]-second[k+o]) >= 8)) moving++;
      }
      return { id, samples, moving, drift: Math.hypot(cam.x-r.cam.x,cam.y-r.cam.y) };
    } finally {
      c.remove();
      restore();
    }
  });
}
