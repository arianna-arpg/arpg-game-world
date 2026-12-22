// Compare the working tree with a local baseline. Run before committing.
// See docs/ai/creature-studies.md. Both renders use the same Chromium process.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
if (!process.versions.electron) {
  const profile = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'wake-studies-'));
  try {
    const child = spawnSync(require('electron'), [__filename, profile, ...process.argv.slice(2)],
      { stdio: 'inherit', windowsHide: true, timeout: 300000 });
    if (child.error) throw child.error;
    process.exitCode = child.status ?? 1;
  } finally {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
  }
  return;
}

const { app, BrowserWindow } = require('electron');
app.setPath('userData', process.argv[2]);
app.disableHardwareAcceleration();
if (process.platform === 'win32') app.commandLine.appendSwitch('in-process-gpu');

function compare(exceptions) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 144;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const changed = [], missing = [], intended = [], added = [];
  let samples = 0;
  function render(lib, frame) {
    c.setTransform(1, 0, 0, 1, 72, 72);
    c.clearRect(-72, -72, 144, 144);
    lib.paintFieldFrame(c, frame, 26);
    return new Uint32Array(c.getImageData(0, 0, 144, 144).data.buffer);
  }
  function timing(lib, id) {
    const art = lib.fieldDesign(id);
    if (!art) return '';
    const kind = lib.motionKind(id, art.family, false);
    return JSON.stringify([art.radius, kind, lib.MOTION[kind], lib.livingPeriods.get(id),
      lib.idleSamples(id), lib.articulated.has(id) ? lib.strideSamples(id) : null]);
  }
  for (const id of Current.livingPeriods.keys()) if (!Before.livingPeriods.has(id)) added.push(id);
  for (const id of Before.livingPeriods.keys()) {
    if (!Current.livingPeriods.has(id) || !Current.fieldDesign(id)) {
      missing.push(id);
      continue;
    }
    const diff = new Set();
    if (timing(Before, id) !== timing(Current, id)) diff.add('timing or gait');
    const frames = [-1, 0, 1].map(pose => ({ id, pose }));
    const segments = Before.fieldDesign(id).section;
    for (let i = 0; i < 16; i++) {
      const frame = { id, pose: 0, beat: i * 1.5 };
      frames.push(frame);
      if (Before.articulated.has(id)) frames.push({ id, pose: 0, step: i * .75 });
      if (segments) frames.push({ ...frame, count: 4, segment: i % 4 });
    }
    for (const frame of frames) {
      const prior = render(Before, frame), now = render(Current, frame);
      samples++;
      for (let i = 0; i < prior.length; i++) if (prior[i] !== now[i]) {
        diff.add('segment' in frame ? 'trail' : 'step' in frame ? 'stride' : 'beat' in frame ? 'idle' : 'pose');
        break;
      }
    }
    if (diff.size) (exceptions.includes(id) ? intended : changed).push([id, ...diff]);
  }
  return { prior: Before.livingPeriods.size, samples, added, intended, changed, missing };
}

app.whenReady().then(async () => {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
  const [revision = 'HEAD', ...exceptions] = process.argv.slice(3);
  const ref = git('rev-parse', '--verify', '--end-of-options', revision + '^{commit}').trim();
  const files = new Set(git('diff', '--no-renames', '--name-only', ref, '--', 'src').trim().split('\n'));
  const previous = { name: 'previous-painters', setup(build) {
    build.onLoad({ filter: /\.ts$/ }, args => {
      const file = path.relative(root, args.path).split(path.sep).join('/');
      if (files.has(file)) return { contents: git('show', ref + ':' + file), loader: 'ts' };
    });
  } };
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  const wc = win.webContents;
  await wc.loadURL('about:blank');
  for (const globalName of ['Before', 'Current']) {
    const bundle = await require('esbuild').build({
      stdin: { resolveDir: root, contents: `
        import './src/data/glyphParts';
        export { fieldDesign, paintFieldFrame } from './src/render/fieldbook/art';
        export { motionKind, MOTION } from './src/render/vis/bodyMotion';
        export * from './src/render/fieldbook/livingMotion';` },
      bundle: true, write: false, platform: 'browser', globalName,
      plugins: globalName === 'Before' ? [previous] : [],
    });
    await wc.executeJavaScript(bundle.outputFiles[0].text + ';void 0');
  }
  const result = await wc.executeJavaScript('(' + compare + ')(' + JSON.stringify(exceptions) + ')');
  console.log(JSON.stringify({ baseline: ref, ...result }, null, 2));
  win.destroy();
  app.exit(result.changed.length || result.missing.length ? 1 : 0);
}).catch(err => { console.error(err); app.exit(1); });
