// Exercise the Wardrobe in the normal, isolated game build with a throwaway account.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
exports.entry=require('./mendwork-review.cjs').entry;
exports.inspectBatches=async(win,base,refresh)=>{
  const run=src=>win.webContents.executeJavaScript(src);
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const dir=path.join(base,'gameplay-text-audit');
  fs.mkdirSync(dir,{recursive:true});
  const click=s=>run('document.querySelector('+JSON.stringify(s)+').click();void 0');
  const select=key=>run(`(()=>{const el=document.querySelector('[data-cs-source]');el.value=${JSON.stringify(key)};el.dispatchEvent(new Event('change'));return el.value})()`).then(got=>assert.equal(got,key));
  await run('__game.hydrated()');
  await run('__game.account().ledger.account_deaths=1;__game.ui.showAccountScreen();void 0');
  await click('#acct-wardrobe');await wait(250);
  await click('[data-wd-slot=combatSymbol]');await wait(250);
  const account='__game.account().cosmetics';
  const original=await run('JSON.stringify('+account+'.loadout)');
  await select('healing/art:mend');
  await click('[data-cs-look=symbol_crown]');
  assert(await run("document.querySelector('[data-cs-apply]').disabled"),'locked preview');
  assert(!await run(account+'.symbolPrefs'),'preview changed account');
  await click('[data-cs-look=symbol_leaf]');await click('[data-cs-mode=symbol]');await click('[data-cs-apply]');
  await select('healing');await click('[data-cs-look=symbol_blade]');await click('[data-cs-apply]');
  await select('healing/art:mend');
  assert.equal(await run("document.querySelector('[data-cs-look][aria-pressed=true]').dataset.csLook"),'symbol_leaf');
  await select('healing/support:consecrated_echo');await click('[data-cs-look=symbol_vigil]');await click('[data-cs-apply]');
  await wait(540);
  fs.writeFileSync(path.join(dir,'combat-symbols.png'),(await win.webContents.capturePage()).toPNG());
  await click('[data-cs-reset]');
  assert.equal(await run("document.querySelector('[data-cs-look][aria-pressed=true]').dataset.csLook"),'symbol_blade');
  await click('[data-cs-channel=damage]');await select('damage/art:cleave');
  await click('[data-cs-look=symbol_ember]');await click('[data-cs-apply]');
  assert.equal(await run('JSON.stringify('+account+'.loadout)'),original);
  await click('[data-cs-back]');await click('[data-wd-slot=combatSymbol]');await select('healing/art:mend');
  assert.equal(await run("document.querySelector('[data-cs-mode][aria-pressed=true]').dataset.csMode"),'symbol');
  await click('[data-cs-back]');await click('[data-wd-back]');
  refresh();
  await run("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
  const report=await run('('+combat.toString()+')()');
  if(report.error)throw Error(report.error);
  fs.writeFileSync(path.join(dir,'combat-symbols-game.png'),Buffer.from(report.sheet.split(',')[1],'base64'));
  assert.deepEqual(report.problems,[]);
  console.log('PASS locked preview, inheritance, reset, saved controls, independent skins and native combat modes',report.modes);
};
async function combat(){
  const r=__game.renderer,opt=__game.settings(),kit=window.mendwork;
  kit.SUPPORTS=window.aftercast.haulSupports;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {arenaStage}=window.pairedCombat;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=530;
  const g=canvas.getContext('2d'),modes=['paired','symbol','number','hidden'];
  const problems=[];
  const reset=seedGlobalRandom(70130);
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  try{
    for(const [row,key] of ['mend','share'].entries()){
      const w=makeSimWorld('warrior',2951);
      check(w.devMintTileset('meadow',0,16,{seed:773311}),'arena');
      w.update(1/60);
      const at=arenaStage(w),s=kit.stage(w,at,key,kit);
      r.couchAims=[];r.setCaptureViewport({w:960,h:500});r.setBaseZoom(1.72);
      r.worldOnly=r.directorCinematic=r.directorClean=false;r.padAim=null;
      r.hudMouse={x:-1,y:-1};r.directorFocus={x:at.x+10,y:at.y-6};
      opt.floatKinds={dmg:true,healing:true};opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));opt.uiScale=1;opt.pickupFeed=false;
      // Run the whole reveal before inspecting. Both occluder fade and
      // actor visibility advance with rendered game time.
      for(let j=0;j<7;j++){r.render(w);await new Promise(done=>setTimeout(done,36))}
      for(let i=0;i<=13;i++){
        const end=seedGlobalRandom(3051+i);
        try{s.frame(i);r.render(w)}finally{end()}
      }
      const event=w.texts.find(t=>row?t.damage:t.kind==='healing');
      const id=row?event?.damage?.symbolSource:event?.symbolSource;
      check(id==='art:'+(row?'seraph_lance':'mend'),'source '+id);
      const p=(row?'damage/':'healing/')+id;
      const draws=[];
      check(r.labelRevealAt(w,s.a.pos)>.05,'recipient concealed');
      for(const [col,mode] of modes.entries()){
        const seen=new Set();
        w.account.cosmetics.symbolPrefs={healing:{mode:'hidden'},[p]:{mode,look:row?'symbol_ember':'symbol_leaf'}};
        const layers=[r.ctx,r.overlay.getContext('2d')],old=layers.map(c=>c.fillText);
        for(const [i,c] of layers.entries())c.fillText=function(v,...args){seen.add(v);return old[i].call(this,v,...args)};
        try{r.render(w)}finally{for(const [i,c] of layers.entries())c.fillText=old[i]}
        check(seen.has(event.text)===(mode==='paired'||mode==='number'),key+' amount '+mode+' '+event.text);
        const x=col*256,y=row*265;
        g.save();g.beginPath();g.rect(x,y,256,265);g.clip();
        g.drawImage(r.canvas,0,0,r.canvas.width,r.canvas.height,x-340,y-96,960,500);
        if(r.pixelScale!==1)g.drawImage(r.overlay,x-340,y-96);
        g.fillStyle='#101d21';g.fillRect(x,y,256,29);
        g.fillStyle='#f4d8a0';g.font='15px Georgia';g.fillText((row?'Seraph Lance':'Mend')+' · '+['Both','Symbol only','Number only','Hidden'][col],x+13,y+20);
        g.restore();
        draws.push(g.getImageData(x,y+30,256,235).data);
      }
      for(const [i,j] of [[1,3],[0,2]])if(!draws[i].some((v,k)=>v!==draws[j][k]))
        problems.push({key,i,j,actor:s.a.mendCue,screen:r.toScreen(s.a.pos),canvas:[r.canvas.width,r.canvas.height],zoom:r.zoom});
      opt.floatKinds={dmg:false,healing:false};
      w.account.cosmetics.symbolPrefs={[p]:{mode:'paired',look:'symbol_leaf'}};
      const seen=new Set(),fn=r.ctx.fillText;
      r.ctx.fillText=function(v,...args){seen.add(v);return fn.call(this,v,...args)};
      try{r.render(w)}finally{r.ctx.fillText=fn}
      check(!seen.has(event.text),'Wardrobe bypassed number preferences');
    }
    return {problems,modes,sheet:canvas.toDataURL('image/png')};
  }catch(e){return {error:String(e)+' '+e.stack}}
  finally{reset()}
}
