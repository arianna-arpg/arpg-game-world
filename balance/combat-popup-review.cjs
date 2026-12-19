// Run scripts/audit-gameplay-text.mjs first; this inspection uses the exact source ranges it found.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), reports=path.join(__dirname,'reports');
const inventory=()=>JSON.parse(fs.readFileSync(path.join(reports,'gameplay-text-audit','inventory.json'),'utf8'));
exports.buildPlugins=()=>{
  const byFile=new Map();
  inventory().rows.forEach((row,id)=>{
    if (!row.argument) return;
    if (!byFile.has(row.file)) byFile.set(row.file,[]);
    byFile.get(row.file).push([row,id]);
  });
  return [{name:'review-popup-sources',enforce:'pre',load(id){
    const rel=path.relative(root,id).replaceAll('\\','/'), sites=byFile.get(rel);
    if (!sites) return;
    const src=fs.readFileSync(id,'utf8'), edits=[];
    for(const [row,index] of sites) {
      const [start,end]=row.argument;
      assert.equal(src.slice(start,end).replace(/\s+/g,' ').trim(),row.expression,'Regenerate popup inventory for '+rel);
      edits.push([start,'((globalThis.__tracePopup ?? ((i,v)=>v))('+index+',('],[end,')))']);
    }
    let out=src;
    for(const [at,text] of edits.sort((a,b)=>b[0]-a[0])) out=out.slice(0,at)+text+out.slice(at);
    return out;
  }}];
};
exports.entry=require('./family-art-review.cjs').entry;
function begin() {
  window.requestAnimationFrame=()=>0;
  window.popupSamples={};
  window.__tracePopup=(id,v)=>{
    if (window.popupScene && (typeof v==='number' || typeof v==='string') && String(v).trim()) {
      const list=window.popupSamples[id]??=[];
      if(list.length<5 && !list.some(row=>row.value===String(v))) list.push({value:String(v),scene:window.popupScene});
    }
    return v;
  };
  __game.account().ledger.prologue_lived=1; __game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);
  return Object.keys(window.familyReview.SKILLS);
}
exports.begin = begin;
function playStages(ids) {
  const {SKILLS,makeSimWorld,buildStage,planStage,seedGlobalRandom}=window.familyReview,r=__game.renderer, outcomes=[];
  for(const id of ids) {
    const restore=seedGlobalRandom(4112);
    try {
      window.popupScene=null;
      const def=SKILLS[id],plan=planStage(def),w=makeSimWorld(plan.classId,4112);
      const stage=buildStage(w,plan,{skillId:id});
      window.popupScene=def.name;
      r.directorFocus=stage.focus;r.worldOnly=false;r.setBaseZoom(1.3);
      for(let i=0;i<180;i++){stage.tick(1/30);if(i===30 || i===125) r.render(w);window.reviewFrame?.(w,r);}
      const result=stage.report();
      outcomes.push({id,casts:result.casts,why:result.why});
    } finally {window.popupScene=null;restore();}
  }
  return outcomes;
}
exports.playStages=playStages;
function battlefield() {
  const w=__game.world(), r=__game.renderer;
  w.loadZone('crossroads'); __game.ui.hideAll();
  const p=w.player,origin={...p.pos};
  ['zombie','skeleton_warrior','skeleton_archer','zombie','skeleton_warrior'].forEach((id,i)=>{
    const a=w.createMonster(id,1,'enemy');a.pos={x:origin.x+44+Math.cos(i*1.8)*42,y:origin.y+Math.sin(i*1.8)*38};
    w.actors.push(a);
  });
  window.popupScene='Wayfarer’s Crossroads';
  const {SKILLS,makeSkillInstance}=window.familyReview;
  w.executeSkill(p,makeSkillInstance(SKILLS.cleave),{x:origin.x+42,y:origin.y});w.update(.04);
  w.texts.length=0;r.directorFocus=origin;r.worldOnly=true;r.setBaseZoom(1.5);r.render(w);
  const at=r.toScreen(origin),map=document.createElement('canvas');map.width=700;map.height=255;
  map.getContext('2d').drawImage(document.getElementById('game'),at.x-325,at.y-140,700,255,0,0,700,255);
  window.popupScene=null;
  return map.toDataURL('image/webp',.94);
}
exports.inspectBatches=async(win,dir,refresh)=>{
  const js=(f,arg)=>win.webContents.executeJavaScript('('+f.toString()+')('+JSON.stringify(arg ?? null)+')');
  await win.webContents.executeJavaScript('__game.hydrated()');
  const ids=await js(begin), outcomes=[];
  for(let i=0;i<ids.length;i+=8) {
    refresh();outcomes.push(...await js(playStages,ids.slice(i,i+8)));
    if(i%80===0) console.log('Combat popup encounters '+Math.min(i+8,ids.length)+' / '+ids.length);
  }
  const plate=await js(battlefield), observed=await js(()=>window.popupSamples);
  assert.equal(await js(()=>__game.crash().fatal),null);
  const output=path.join(dir,'combat-popup-review');fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'encounters.json'),JSON.stringify({key:require('./popup-review-data.cjs').inventoryKey(inventory().rows),outcomes,observed}));
  fs.writeFileSync(path.join(output,'field.webp'),Buffer.from(plate.split(',')[1],'base64'));
  console.log(outcomes.length+' Art stages; '+outcomes.filter(o=>o.casts>0).length+' cast; '+Object.keys(observed).length+' observed source sites.');
};
