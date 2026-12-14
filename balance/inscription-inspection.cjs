// Run the 432 reviewed sockets or a JSON array of IDs via HW_INSCRIPTION_IDS.
const fs=require('node:fs');
exports.entry="import * as trials from '../balance/inscriptionCourse.mjs'; window.inscriptionTrials=trials;";
exports.inspectBatches=async(win,reports,heartbeat)=>{
  const run=async code=>{
    const r=await win.webContents.executeJavaScript('(()=>{try{return {value:'+code+'}}catch(e){return {error:e.stack}}})()');
    heartbeat(); if(r.error)throw Error(r.error);return r.value;
  };
  await win.webContents.executeJavaScript('__game.hydrated()');
  const ids=process.env.HW_INSCRIPTION_IDS?JSON.parse(fs.readFileSync(process.env.HW_INSCRIPTION_IDS,'utf8')):[];
  const count=await run('inscriptionTrials.begin('+JSON.stringify(ids)+')'),rows=[];
  const report=process.env.HW_INSCRIPTION_REPORT;
  for(let i=0;i<count;i+=20){
    rows.push(...await run('inscriptionTrials.inspect('+i+',20,'+!!report+')'));
    if(rows.length%100===0)console.log(rows.length,'sockets checked');
  }
  if(report)fs.writeFileSync(report,JSON.stringify(rows));
  if(await run('Boolean(__game.crash().fatal)'))throw Error('game crashed');
  const failures=rows.filter(r=>r.error);
  console.log(rows.length,'trials',rows.filter(r=>r.fired).length,'events',failures.length,'failures');
  for(const r of failures.slice(0,8))console.log(r.id,r.error.split('\n')[0]);
  if(failures.length || !count || rows.length!==count)throw Error('incomplete inscription evidence');
};
