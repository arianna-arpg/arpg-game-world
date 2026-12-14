// node balance/debuff-coverage.cjs --refraction. Render with the native
// paintings and clock. HW_ART_FRAMES=1 also exports the strips for review.
const fs = require('node:fs'), path = require('node:path');
exports.entry = "import * as facets from '../balance/refractionCourse.mjs'; window.facets = facets;";
exports.inspectBatches = async (win, reports, heartbeat) => {
  const run = code => win.webContents.executeJavaScript(code);
  await run('__game.hydrated()');
  const result=await run('facets.inspect()');
  heartbeat();
  if(await run('Boolean(__game.crash().fatal)')) throw Error('Game crashed');
  if (result.failures.length) throw Error(result.failures.slice(0,8).join(', '));
  if(process.env.HW_ART_FRAMES==='1') fs.writeFileSync(path.join(reports,'refraction-after.json'),JSON.stringify(result.rows));
  console.log(result.rows.length,'motion studies and',result.checks,'configurations and',result.levels,'level checks passed');
};
