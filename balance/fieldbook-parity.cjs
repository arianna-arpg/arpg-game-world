// Run after build:portraits and export-web-data. Optional last argument is the
// approved, self-contained Fieldbook review.html for a three-pose comparison.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
if (!process.versions.electron) {
  const profile = fs.mkdtempSync(path.join(__dirname, '.fieldbook-'));
  try {
    const proc = require('node:child_process').spawnSync(require('electron'),
      [__filename, profile, ...process.argv.slice(2)], { stdio: 'inherit', timeout: 300000, windowsHide: true });
    if (proc.error) throw proc.error;
    assert.equal(proc.status, 0, 'Fieldbook rendering');
  } finally {
    assert.equal(path.dirname(profile), __dirname);
    assert(path.basename(profile).startsWith('.fieldbook-'));
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
  }
  return;
}

const { app, BrowserWindow } = require('electron');
app.setPath('userData', process.argv[2]);
app.setPath('sessionData', process.argv[2]);
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const wc = win.webContents;
  wc.on('render-process-gone', () => app.exit(1));
  const run = (f, ...args) => wc.executeJavaScript('(' + f.toString() + ')(...' + JSON.stringify(args) + ')');
  const reference = process.argv[3];
  if (reference) {
    await win.loadFile(path.resolve(reference));
    await run(async () => {
      for (let i = 0; i < 300 && !window.art; i++) await new Promise(r => setTimeout(r, 20));
      if (!window.art) throw Error('Missing Fieldbook reference');
    });
  } else await win.loadURL('about:blank');
  const game = require('esbuild').buildSync({
    stdin: { resolveDir: root, contents: [
      "import './src/data/glyphParts';",
      "export * from './src/render/vis/portrait';",
      "export * from './src/render/fieldbook/art';",
      "export * from './src/render/fieldbook/livingMotion';",
      "export {bodySprite,bodyFlashSprite} from './src/render/vis/body';",
      "export {trimVisCaches} from './src/render/vis/caches';",
    ].join('\n') },
    platform: 'browser', format: 'iife', bundle: true, globalName: 'game', write: false,
  });
  await wc.executeJavaScript(game.outputFiles[0].text + '\n;void 0');
  await wc.executeJavaScript(fs.readFileSync(path.join(root, 'site/assets/portraits.js'), 'utf8') + '\n;void 0');
  const rows = JSON.parse(fs.readFileSync(path.join(root, 'site/data/monsters.json'), 'utf8'));
  const result = await run((rows, compare) => {
    const lookup = new Map(rows.map(r => [r.id, r]));
    const get = id => lookup.get(id);
    const make = n => {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      c.getContext('2d', { willReadFrequently: true });
      return c;
    };
    const pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const site = make(96), client = make(96), ref = make(192), current = make(192);
    function check(c, label, edge) {
      const p = pixels(c), w = c.width;
      let visible = false;
      for (let i = 3; i < p.length; i += 4) {
        if (p[i] < 64) continue;
        visible = true;
        const x = (i >> 2) % w, y = Math.floor((i >> 2) / w);
        if (edge && (x === 0 || x === w-1 || y === 0 || y === c.height-1)) {
          clipped.add(label);
          break;
        }
      }
      if (!visible) throw Error('Empty ' + label);
      return p;
    }
    const failures = [], differences = [], clipped = new Set(), fallback = [];
    let reviewed = 0, segments = 0, frames = 0, beats = 0, steps = 0;
    for (const row of rows) {
      const { id, raw } = row;
      try {
        const subject = game.portraitSubjectOf({ ...raw, demonHorns: row.demonHorns }, { resolvePart: k => get(k)?.raw });
        const design = game.fieldDesign(id);
        HWPortraits.paintMonsterRow(site, row, get, { size: 48 });
        const sitePixels = check(site, 'tile ' + id, true);
        if (!design) { fallback.push(id); continue; }
        game.paintPortrait(client, subject, { size: 48 });
        const clientPixels = check(client, 'client ' + id, false);
        if (sitePixels.some((x,i) => Math.abs(x - clientPixels[i]) > 3)) throw Error('Site/client mismatch');
        reviewed++;
        if (compare && art.radius(id, 'after') !== design.radius) throw Error('Wrong approved scale ' + design.radius);
        const look = { ...raw, radius: design.radius, field: { id, pose: 0 } };
        for (const pose of [-1,0,1]) {
          look.field.pose = pose;
          check(game.bodySprite(look), 'body ' + id, true);
          if (pose === 0) check(game.bodyFlashSprite(look), 'flash ' + id, true);
          frames++;
          if (!compare) continue;
          for (const c of [ref,current]) {
            const g = c.getContext('2d');
            g.clearRect(0,0,192,192);
            g.save();
            g.translate(96,96);
            if (c === ref) art.render(g,id,'after',32,pose,-.28,false);
            else game.paintFieldPortrait(g,subject,32,-.28,pose);
            g.restore();
          }
          const a = pixels(ref), b = pixels(current);
          let total = 0, delta = 0;
          for (let i=3; i<a.length; i+=4) {
            total += Math.max(a[i], b[i]);
            delta += Math.abs(a[i] - b[i]);
            for (let j=1; j<=3; j++) delta += Math.abs(a[i]*a[i-j]-b[i]*b[i-j])/765;
          }
          if (delta > total*.01) differences.push([id,pose,+(delta/total).toFixed(4)]);
        }
        const period = game.livingPeriods.get(id);
        if (period) {
          const poses = new Set();
          const links = Array.from({ length: raw.worm?.length ?? 0 }, () => new Set());
          for (let beat = 0; beat < game.BEATS; beat++) {
            look.field = { id, pose: 0, beat };
            const sprite = game.bodySprite(look);
            check(sprite, 'loop ' + id, true);
            poses.add(sprite.toDataURL());
            for (let i = 0; i < links.length; i++) {
              look.field = { id, pose: 0, beat, segment: i, count: links.length };
              const link = game.bodySprite(look);
              check(link, 'moving segment ' + id + ' ' + i, true);
              links[i].add(link.toDataURL());
            }
            game.drawPortraitInto(current, subject, period * beat / game.BEATS);
            check(current, 'portrait ' + id, true);
            beats++;
          }
          if (poses.size < game.BEATS / 2) throw Error('Loop has only ' + poses.size + ' distinct poses');
          if (links.some(link => link.size < 2)) throw Error('Frozen living segment');
          if (game.articulated.has(id)) {
            const strides = new Set();
            for (let step = 0; step < game.STRIDE_FRAMES; step++) {
              look.field = { id, pose: 0, step };
              const sprite = game.bodySprite(look);
              check(sprite, 'stride ' + id, true);
              strides.add(sprite.toDataURL());
              steps++;
            }
            if (strides.size !== game.STRIDE_FRAMES) throw Error('Only ' + strides.size + ' distinct strides');
          }
        }
        for (let i=0; i<(raw.worm?.length ?? 0); i++) {
          look.field = { id, pose: 0, segment: i, count: raw.worm.length };
          check(game.bodySprite(look), 'segment ' + id, true);
          segments++;
        }
        if (reviewed % 80 === 0) game.trimVisCaches('run');
      } catch (err) { failures.push([id, err.message, err.stack?.split('\n')[1]]); }
    }
    if (game.fieldDesign('unknown-fieldbook-id')) failures.push('Missing fallback');
    if (game.fieldDesign('wickling')?.frame !== 'walking taper') failures.push('Wrong Wickling');
    if (compare) for (const id of art.byId.keys()) if (!get(id) || !game.fieldDesign(id)) failures.push('Uncovered '+id);
    if (steps !== game.STRIDE_FRAMES * game.articulated.size) failures.push('Missing travel study');
    if (beats !== game.BEATS * game.livingPeriods.size) failures.push('Missing living study');
    return {reviewed,frames,beats,steps,segments,fallback,clipped:[...clipped],failures,differences};
  }, rows, !!reference);
  console.log(JSON.stringify(result).slice(0,3500));
  assert.equal(result.failures.length + result.differences.length + result.clipped.length, 0);
  assert(result.reviewed >= 1230);
  app.exit(0);
}).catch(err => { console.error(err); app.exit(1); });
