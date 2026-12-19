// Matched native panel clips. Each case supplies its real interaction and
// evidence. The shared recorder drives a 20 Hz clock in an isolated game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
exports.controllerCapture=(key,stage,match)=>async(win,dir,refresh)=>{
  const prior=process.argv.includes('--'+key+'-before'),out=path.join(dir,'combat-popup-review');
  const run=async(fn,...args)=>{
    const result=await win.webContents.executeJavaScript('(async()=>{try{return {value:await ('+fn.toString()+')(...'+JSON.stringify(args)+')}}catch(e){return {error:e.stack}}})()');
    if(result.error)throw Error(result.error);
    return result.value;
  };
  await win.webContents.executeJavaScript("__game.hydrated().then(()=>{window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);})");
  const rows=await run(key=>{ const api=window.actionReview=window[key+'Review'];return api.roster(api);},key);
  const selected=process.env.POPUP_REVIEW_CASE?.split(',');
  let count=0;fs.mkdirSync(out,{recursive:true});
  const wait=t=>new Promise(done=>setTimeout(done,t));
  await run(()=>__game.ui.toggleCharSheet());await wait(850);await run(()=>__game.ui.hideAll());
  for(const row of rows){
    if(selected&&!selected.includes(row.id))continue;
    try {
      refresh();await run(stage,row,prior);
      await wait(count?160:510);
      const rect=await run(()=>window.actionReview.live.rect());
      for(let i=0;i<50;i++){
        if(i===5)await run(()=>window.actionReview.live.click());
        let src;
        if(!row.canvasOnly&&(i===0||i===5||((!prior||row.liveBaseline||row.reason==='bind')&&i>5))){
          await run(i=>window.actionReview.live.advance(i),i);
          await wait(i===5?130:24);
          const shot=await win.webContents.capturePage(rect);assert(!shot.isEmpty());src=shot.toDataURL();
        }
        await run((i,src)=>window.actionReview.live.collect(i,src),i,src);
      }
      const take=await run(()=>JSON.parse(JSON.stringify(window.actionReview.live.finish())));
      const file=path.join(out,row.id+'.original.json');
      if(prior)fs.writeFileSync(file,JSON.stringify(take));
      else {
        const base=JSON.parse(fs.readFileSync(file,'utf8'));
        match(row,take,base);
        assert.deepEqual(take.motion.markers,base.originalMotion.markers);
        for(const k of ['width','height','count','fps'])assert.equal(take.motion[k],base.originalMotion[k]);
        await run(()=>window.actionReview.live.checkRetry());
        delete base.pairing;delete take.pairing;
        fs.writeFileSync(path.join(out,row.id+'.encounter.json'),JSON.stringify({...take,...base}));
      }
      console.log(++count,row.id,50,'frames');
    }catch(e){console.error(row.id,e.message.slice(0,330));throw e;}
    finally{await run(()=>window.actionReview.live?.stop());}
  }
  assert.equal(count,selected?.length??rows.length);
};
