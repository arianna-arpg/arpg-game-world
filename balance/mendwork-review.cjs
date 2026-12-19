// Pair the previous numeric feedback with real, text-muted combat.
const base=require('./aftercast-review.cjs');
const batch=require('./combat-popup-batch.cjs');
const {stage,arts,extras}=require('./mend-stage.cjs');
exports.entry=base.entry+`
import {SKILLS as mendSkills} from './data/skills';
import {PROCS as mendProcs} from './data/procs';
import {makeSkillInstance as mendSkill} from './engine/skills';
import {runAIActions as mendActions} from './engine/aiActions';
window.mendwork={stage:${stage.toString()},SKILLS:mendSkills,PROCS:mendProcs,makeSkillInstance:mendSkill,runAIActions:mendActions};`;
const notes={
  frame_repair:'Reknit closes the ribs above the injured Bone Golem. The owner stays at full life.',
  frame_mending:'The golem’s funded pulse heals the allies around it. The ribs open out in rays on each recipient.',
  thicket:'Briars send a shoot to a wounded member of the Sylvan faction.',
  briar:'Petals rise where the thicket and the recipient overlap.',
  enemy:'The scripted heal action runs on a wounded Warden. This is a test of the action, independent of the monster’s usual AI.',
  arrival:'The staged Summoning Mend stat heals allies within reach of the new skeleton.',
  departure:'Parting Solace pays two surviving kin. The unrelated ally keeps its wounds.',
  echo:'Challenging Shout carries Consecrated Echo. Watch the two allies in the field.',
  returned:'The brief filled bar fades after the last few points return.',
  hurt:'A follow-up hit cuts through the restored portion. The live bar always wins.',
  share:'Strike damage returns to allies as blood drops.',
  bond:'Only the ally carrying Guardian Bond receives this portion of the hit.',
  crossover:'The bonded ally receives both shares from Seraph Lance.',
  chain:'A staged chain bonus lets Mend visit two additional allies.',
  court_relief_pulse:'A funded cohort pulse uses its live recipient cap.',
  tree_of_life:'The tree releases its stored healing on death.'
};
const quiet=new Set(['healing_rain','consecration','halo_of_light','broodmother_royal_nursery']);
const delayed=new Set(['echo','reprisal','cascade','ash']);
const cases=[...arts,...Object.keys(extras)].map(key=>({
  key,id:'mendwork-'+key.replaceAll('_','-'),title:extras[key],quiet:quiet.has(key),late:delayed.has(key),hint:notes[key]
}));
exports.cases=cases;
exports.inspectBatches=async(win,dir,refresh)=>{
  const keys=process.env.POPUP_REVIEW_CASE?.split(',');
  const subset=cases.filter(x=>!keys||keys.includes(x.key));
  if(!subset.length)throw Error('Unknown mend encounter');
  if(process.env.MENDWORK_PLATE){
    const fs=require('node:fs'),path=require('node:path');
    const rows=subset.map(({id})=>{
      const row=JSON.parse(fs.readFileSync(path.join(dir,'combat-popup-review',id+'.encounter.json'),'utf8'));
      return {name:row.name,self:row.note.startsWith('Watch the left'),image:row.frames[row.defaultFrame].image};
    });
    const sheet=await win.webContents.executeJavaScript('('+plate.toString()+')('+JSON.stringify(rows)+')');
    console.log('MENDPLATE'+sheet+'ENDPLATE');return;
  }
  // Optional sanity pass at default settings. Return a compact proof to
  // stdout without writing over either side of the text-off comparison.
  if(process.env.MENDWORK_PROOF){
    const run=src=>win.webContents.executeJavaScript(src);
    await run('__game.hydrated()');
    await run("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
    const shots=[];
    for(const row of subset){
      refresh();
      const shot=await run('('+encounter.toString()+')('+JSON.stringify({...row,proof:true})+')');
      if(shot.error)throw Error(shot.error);
      shots.push(shot);
    }
    console.log('MENDPROOF'+JSON.stringify(shots)+'ENDPROOF');
    return;
  }
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--mendwork-before'),subset,encounter);
};
async function encounter({id,key,before,quiet,late,hint,title,proof}){
  const kit=window.mendwork;
  kit.SUPPORTS=window.aftercast.haulSupports;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {arenaStage,camera}=window.pairedCombat;
  const r=__game.renderer,opt=__game.settings();
  const keep=(src,keys)=>Object.fromEntries(keys.map(k=>[k,src[k]]));
  const visual=keep(r,['directorFocus','directorClean','directorCinematic','worldOnly','padAim','hudMouse','baseZoom','couchAims']);
  const prior=keep(opt,['floatKinds','noticeChannels','uiScale','pickupFeed']);
  const save=r.captureViewport,reset=seedGlobalRandom(91531);
  const ctx=r.ctx,ov=r.overlay.getContext('2d'),f=ctx.fillText,f2=ov.fillText;
  const painted=new Set(),check=(pass,s)=>{if(!pass)throw Error(id+' '+s)};
  const spy=fn=>function(text,...args){if(/^\+\d+$/.test(text))painted.add(text);return fn.call(this,text,...args)};
  try{
    const w=makeSimWorld('warrior',2951);
    check(w.devMintTileset('meadow',0,16,{seed:773311}),'stage');
    w.update(1/60);
    const at=arenaStage(w),s=kit.stage(w,at,key,kit);
    const all=window.popupBatch.floatKinds();
    opt.floatKinds=Object.fromEntries(all.map(k=>[k.id,before&&k.id==='healing']));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));
    if(proof)delete opt.floatKinds.healing;
    opt.uiScale=1;opt.pickupFeed=false;
    r.couchAims=[];r.setCaptureViewport({w:960,h:500});r.setBaseZoom(1.72);
    r.worldOnly=false;r.directorCinematic=r.directorClean=false;r.padAim=null;
    r.hudMouse={x:-1,y:-1};r.directorFocus={x:at.x+10,y:at.y-6};
    const width=620,height=332,cam=camera(w,r,before,width,height);
    const name='Healing · '+(title||s.art.def.name);
    const note=hint||(quiet?'The original field already healed silently. Follow the small accents at each actual recovery.':
      s.self?'Watch the left vessel as the caster recovers.':
      'The accent belongs to each actor that gained life. The bright section follows the amount restored.');
    for(let j=0;j<7;j++){r.render(w);await new Promise(done=>setTimeout(done,36));}
    ctx.fillText=spy(f);ov.fillText=spy(f2);
    const frames=[],tiles=[],paid=new Set(),worn=new Set();
    const samples=[];
    if(proof){
      const record=fn=>function(text,x,y,...rest){
        if(/^\+\d+$/.test(text)){
          const box={x,y,w:this.measureText(text).width};
          if(!samples.some(r=>r.x===x&&r.y===y&&r.w===box.w))samples.push(box);
        }
        return fn.call(this,text,x,y,...rest);
      };
      ctx.fillText=record(ctx.fillText);ov.fillText=record(ov.fillText);
    }
    const mark=late?24:quiet?13:key==='hurt'?11:16;
    let original;
    for(let i=0;i<48;i++){
      const end=seedGlobalRandom(3051+i);
      try{
        const prior=s.tracked.map(t=>t.life);
        s.frame(i);
        // Rebuild the old presentation only. Do not alter the paid amount,
        // text jitter, actors or the remaining feedback.
        if(before){
          for(const a of w.actors)a.mendCue=undefined;
          for(const t of w.texts)if(t.kind==='healing')t.kind=undefined;
        }
        s.tracked.forEach((t,j)=>{
          if(t.life>prior[j]+.001)paid.add(j);
          if(t.mendCue)worn.add(j);
        });
        samples.length=0;
        r.render(w);
        if(proof&&key==='crossover'&&i===mark){
          check(samples.length>=4,'expected each share');
          for(let ix=0;ix<samples.length;ix++)for(const b of samples.slice(ix+1)){
            const a=samples[ix];
            check(Math.abs(a.y-b.y)>9||Math.abs(a.x-b.x)>(a.w+b.w)*.5,'overlapping healing amounts');
          }
        }
        const tile=document.createElement('canvas');tile.width=width;tile.height=height;
        const g=tile.getContext('2d'),x=s.self?-40:-170,y=s.self?-162:-99;
        g.drawImage(r.canvas,0,0,r.canvas.width,r.canvas.height,x,y,960,500);
        if(r.pixelScale!==1)g.drawImage(r.overlay,x,y);
        if(i===mark)original=cam.still(quiet?'Original field':'Original numbers',name,tile);
        if([3,mark-6,mark,mark+6,42].includes(i))frames.push(cam.still(name,(i/24).toFixed(2)+' s',tile));
        tiles.push({tile});
      }finally{end();}
    }
    check(paid.size,'no healing');
    check(quiet===!s.receipt.length,'receipt count '+s.receipt.length);
    check((painted.size>0)===((proof||before)&&!quiet),'number visibility '+JSON.stringify([...painted]));
    if(!before){
      check(all.some(k=>k.id==='healing'&&k.defaultOn),'healing preference absent');
      check(s.receipt.every(r=>r[1]==='healing'),'unclassified number');
      for(const j of paid)check(worn.has(j),'missing cue on '+j);
      for(const j of worn)check(paid.has(j),'unpaid cue on '+j);
    }
    if(proof)return {id,image:frames[2].image};
    const motion=cam.pack(tiles,[{label:name,seconds:mark/24}]);motion.fps=24;
    const pairing={trace:s.trace,values:s.receipt.map(r=>r[0]),fallen:s.fallen};
    if(before)return {id,paired:true,pairing,motion,original};
    return {id,name,note,motion,pairing,paired:true,frames,defaultFrame:2,previousCaption:quiet?'Original field':'Original numbers'};
  }catch(e){return {error:id+' '+e.stack};}
  finally{
    ctx.fillText=f;ov.fillText=f2;Object.assign(r,visual);Object.assign(opt,prior);
    r.setCaptureViewport(save);reset();
  }
}

// Contact sheet for checking all recipients at their original game scale.
// Only decode the selected stills. Never mount all 120 timelines at once.
async function plate(rows){
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=6*174;c.height=Math.ceil(rows.length/6)*137;
  g.fillStyle='#0b1619';g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#ecdebd';g.font='11px Verdana';
  for(const [i,row] of rows.entries()){
    const img=new Image();img.src=row.image;await img.decode();
    const x=i%6*174,y=Math.floor(i/6)*137;
    g.drawImage(img,row.self?76:225,row.self?215:23,172,115,x,y,172,115);
    g.fillText(row.name.slice(10),x+2,y+129,166);
  }
  return c.toDataURL('image/webp',.94);
}
