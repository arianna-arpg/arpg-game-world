// node balance/debuff-coverage.cjs --recovery-pass
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {exercise}=require('./recovery-stage.cjs');
exports.entry=require('./mendwork-review.cjs').entry+`
import { paidRecovery } from './engine/mendCue';
import { recoveryVisuals } from './engine/recoveryVisuals';
window.recoveryTest={paidRecovery,recoveryVisuals,exercise:${exercise.toString()}};`;
exports.inspectBatches=async(win,base,refresh)=>{
  const run=src=>win.webContents.executeJavaScript(src);
  await run('__game.hydrated()'); refresh();
  await run("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
  const results=await run('('+draw.toString()+')()');
  if(results.error)throw Error(results.error);
  assert.deepEqual(results.problems,[]);
  const dest=path.join(base,'gameplay-text-audit');
  fs.mkdirSync(dest,{recursive:true});
  for(const name of ['recovery-scenes','recovery-marks']){
    fs.writeFileSync(path.join(dest,name+'.png'),Buffer.from(results[name].split(',')[1],'base64'));
  }
  console.log('PASS real casts and staged payouts without floating amounts',results.scenes,'designs',results.marks);
};

async function draw(){
  const r=__game.renderer,opt=__game.settings(),kit=window.mendwork;
  kit.SUPPORTS=window.aftercast.haulSupports;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {paidRecovery,recoveryVisuals,exercise}=window.recoveryTest;
  const reset=seedGlobalRandom(32082),problems=[];
  const surface=(x,y)=>{const c=document.createElement('canvas');c.width=x;c.height=y;return c.getContext('2d',{willReadFrequently:true})};
  const stage=async()=>{
    const w=makeSimWorld('warrior',2951);
    if(!w.devMintTileset('meadow',0,16,{seed:773311}))throw Error('arena');
    w.update(1/60);
    const at=window.pairedCombat.arenaStage(w);
    const s=kit.stage(w,at,'mend',kit);
    s.p.life=s.p.maxLife()*.38;s.p.invulnerable=false;
    s.b.pos={x:at.x+75,y:at.y+35};s.b.fillResources();
    s.c.pos={x:at.x+51,y:at.y-30};s.c.fillResources();
    s.foe.invulnerable=true;
    r.couchAims=[];r.setCaptureViewport({w:960,h:500});r.setBaseZoom(1.72);
    r.worldOnly=r.directorCinematic=r.directorClean=false;r.padAim=null;
    r.hudMouse={x:-1,y:-1};r.directorFocus={x:at.x+3,y:at.y-6};
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
    opt.noticeChannels={civic:false,world:false,events:false,war:false};opt.uiScale=1;opt.pickupFeed=false;
    w.update(.001);
    for(let j=0;j<6;j++){r.render(w);await new Promise(done=>setTimeout(done,32))}
    return {w,...s};
  };
  const screen=surface(960,500);
  function capture(w){
    const layers=[r.ctx,r.overlay.getContext('2d')],old=layers.map(c=>c.fillText);
    for(const [i,c] of layers.entries())c.fillText=function(v,...args){
      if(/^\+\d+$/.test(v))problems.push('amount leaked '+v);
      return old[i].call(this,v,...args)
    };
    try{r.render(w)}finally{for(const [i,c] of layers.entries())c.fillText=old[i]}
    screen.drawImage(r.canvas,0,0,960,500);
    if(r.pixelScale!==1)screen.drawImage(r.overlay,0,0);
    return screen.canvas;
  }
  const tile=(g,k,cols,W,H,label,src,x,y,sw,sh)=>{
    const X=k%cols*W,Y=Math.floor(k/cols)*H;
    g.fillStyle='#121d22';g.fillRect(X,Y,W,H);
    g.fillStyle='#f2d5a2';g.font='16px Georgia';g.fillText(label,X+12,Y+23,W-22);
    g.drawImage(src,x,y,sw,sh,X+2,Y+33,W-4,H-35);
  };
  try{
    const titles={war_cry:'War Cry · Consecrated Echo',battle_standard:'Battle Standard · Echo',sanctus_sentinel_host:'Anointed Sentinels · caster',
      heartwood:'Heartwood pollen',sanctuary:'Cultivar sanctuary',glass:'Glass cage shatter',
      lattice:'Gestalt lattice',converge:'Gestalt convergence',detonate:'Gestalt detonation',
      squall:'Squall cloud',dawn:'Dawn consecration',spring:'Spring bloom',harvest:'Harvest globe'};
    const g=surface(3*408,5*300);
    for(const [i,key] of Object.keys(titles).entries()){
      const {w,p,a,b,c,foe}=await stage();
      const before=[p.life,a.life];
      exercise(w,p,a,foe,key,kit);
      const field=i<2;
      for(let frame=0;frame<(field?34:10);frame++){
        w.update(1/48);
        if(frame%3===0)capture(w);
      }
      const whom=key==='sanctus_sentinel_host'?p:a;
      if(!whom.mendCue || whom.life<=before[whom===p?0:1] || b.mendCue || c.mendCue || foe.mendCue)
        problems.push([key,before,p.life,a.life,p.mendCue,a.mendCue]);
      const pic=capture(w);
      tile(g,i,3,408,300,titles[key],pic,278,108,404,265);
      if(key==='sanctus_sentinel_host')tile(g,13,3,408,300,'Anointed Sentinels · Life orb',pic,25,245,389,255);
      if(key==='war_cry'){
        for(let j=0;j<209;j++)w.update(1/48);
        if(a.mendCue||w.zones.some(z=>z.healTick))problems.push('field did not expire');
        tile(g,14,3,408,300,'War Cry · field expired',capture(w),278,108,404,265);
      }
    }
    // A second contact sheet isolates each registered design on the same
    // wounded combatant. This is a rendering check, separate from activation.
    const {w,a}=await stage(),styles=Object.entries(recoveryVisuals);
    const sheet=surface(6*200,Math.ceil(styles.length/6)*151);
    for(const [i,[key,v]] of styles.entries()){
      a.life=a.maxLife()*.3;a.mendCue=undefined;
      paidRecovery(a,a.healBy(a.maxLife()*.35),key);
      w.update(.20);
      const src=capture(w);
      tile(sheet,i,6,200,151,v.label,src,435,153,122,72);
    }
    return {problems,scenes:Object.keys(titles).length,marks:styles.length,
      'recovery-scenes':g.canvas.toDataURL('image/png'),'recovery-marks':sheet.canvas.toDataURL('image/png')};
  }catch(e){return {error:e.message+' '+e.stack}}
  finally{reset()}
}
