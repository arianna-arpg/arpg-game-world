// node balance/debuff-coverage.cjs --arts-before | --arts-after
// Keep compact fingerprints by default. Set HW_ART_FRAMES=1 to export
// transparent strips for a side-by-side review, then discard those reports.
const { createHash } = require('node:crypto');
const fs = require('node:fs'), path = require('node:path');
exports.entry = "import * as artsStudy from '../balance/artsMotionCourse.mjs'; window.artsStudy = artsStudy;";
exports.inspectBatches = async (win,reports,heartbeat) => {
  const run = code => win.webContents.executeJavaScript(code);
  await run('__game.hydrated()');
  const n = await run('artsStudy.start()');
  const rows = [], keepFrames = process.env.HW_ART_FRAMES === '1';
  for (let i=0;i<n;i+=16) {
    heartbeat();
    for (const { image, ...sample } of await run('artsStudy.sample('+i+',16)')) {
      const hash = createHash('sha256').update(image).digest('hex');
      rows.push(keepFrames ? {...sample,hash,image} : {...sample,hash});
    }
  }
  if (await run('Boolean(__game.crash().fatal)')) throw Error('Fatal renderer error');
  const emblems = rows.filter(r=>r.group==='Inscription');
  if (new Set(emblems.map(r=>r.hash)).size !== emblems.length) throw Error('Duplicate Inscription emblem');
  const phase=process.argv.includes('--arts-before')?'before':'after';
  fs.writeFileSync(path.join(reports,'arts-sweep-'+phase+'.json'),JSON.stringify(rows));
  for (const group of new Set(rows.map(r=>r.group))) console.log(group,rows.filter(r=>r.group===group).length);
  const empty=rows.filter(r=>!r.pixels).map(r=>r.id);
  console.log('Empty:',empty);
  if (empty.length) throw Error('Missing artwork');
};
