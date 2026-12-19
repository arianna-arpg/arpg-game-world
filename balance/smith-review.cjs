const course=require('./temper-review.cjs');
const rows=[
  {
    "id": "temper-rest",
    "kind": "rest",
    "name": "Cooling writ · interrupted request",
    "note": "Staged stale button. A sealed writ frosts over and the cooling bar locks the button. A fresh view already disables resting writs.",
    "line": 26205
  },
  {
    "id": "temper-hot",
    "kind": "hot",
    "name": "Forge · still in combat",
    "note": "Heat curls off the unsteady tool. The rim shows the fraction of the calm interval outstanding.",
    "line": 26211
  },
  {
    "id": "temper-danger",
    "kind": "danger",
    "name": "Forge · danger nearby",
    "note": "A nearby threat prevents the trace. The outside fang points to that enemy. The original menu closed silently."
  }
];
exports.entry=course.entry+'\nwindow.smithReview={...window.temperReview,roster:()=>'+JSON.stringify(rows)+'};';
exports.buildPlugins=course.buildPlugins;
function stage(row,prior){
  const api=window.smithReview,ui=__game.ui,opt=__game.settings(),r=__game.renderer;
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly,r.baseZoom];
  const restore=window.familyReview.seedGlobalRandom(31551);
  const f=api.setup(api,{blocked:true,category:'helmet',complexity:1,pad:false},check);
  const {p,w,s,uid,baseId}=f;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.worldOnly=true;r.setBaseZoom(1.2);
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true);
  const focus={x:p.pos.x,y:p.pos.y-14};
  const draw=i=>{
    const revert=window.familyReview.seedGlobalRandom(7246+i);
    try{return cam.render(focus,430);}finally{revert();}
  };
  const hot=row.kind==='hot',rest=row.kind==='rest',danger=row.kind==='danger';
  const captions=hot?['The hand is not steady yet — let the blood cool.']:
    rest?['The ruined line still smarts — the writ rests 12s more.']:[];
  if(danger){
    const foe=w.createMonster('goblin_brute',1,'enemy');
    foe.pos={x:p.pos.x+74,y:p.pos.y-27};foe.tier=p.tier;foe.aiCooldown=99;
    w.actors.push(foe);check(w.isPressingFoe(foe,p.pos,p.tier),'no threat');
  }
  for(let i=0;i<5;i++)draw(0);
  ui.showVendor(s.id);
  const button=()=>ui.vendorMenu.querySelector('[data-forge-begin="'+uid+'"]');
  check(button()&&!button().disabled,'missing writ button');
  button().scrollIntoView({block:'center',behavior:'instant'});
  let origin;
  function anchor(){
    if(origin)return origin;
    const b=button().getBoundingClientRect();check(b.width&&b.height,'invisible button');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:69};
  }
  function act(){
    // Normal resting rows are already disabled. Model the stale request
    // between a panel read and the authoritative check.
    if(rest)w.traceRests.set(uid,w.time+12);
    if(hot){check(w.zone.objective.kind!=='safe','sanctuary');w.lastCombatAt=w.time;}
    origin=anchor();button().click();
    check(!w.traceActive()&&w.forgeWrits(s).some(o=>o.uid===uid),'refusal started or consumed');
    check(JSON.stringify(f.calls)===JSON.stringify(prior?captions:[]),'wrong caption '+f.calls);
    check(prior?!ui.vendorOpen:ui.vendorOpen&&w.forgeBlocks.get(s)?.kind===row.kind,'wrong refusal state');
    if(!prior&&rest)check(button().disabled,'rest did not lock');
    if(!prior&&danger)check(Math.cos(w.forgeBlocks.get(s).bearing-Math.atan2(-27,74))>.999,'wrong direction');
    if(!danger)check(w.newsLog.some(line=>line.text===captions[0]),'lost history');
  }
  function notice(g,ink){
    const tile=document.createElement('canvas');tile.width=480;tile.height=106;
    window.pairedCombat.originalCaption(r,opt,w,tile,focus,430,true,captions[0],ink);
    g.drawImage(tile,0,0);
  }
  api.live={relativeContact:true,w,p,cam,focus,draw,check,prior,row,anchor,captions,note:row.note,act,events:row.line?[row.line]:[],
    motion:ui.forgeMotion,match:{uid,baseId,kind:row.kind},selector:'canvas[data-forge-motion]',
    paintNotice:danger?null:notice,stop(){
      ui.forgeMotion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);restore();delete api.live;
    }};
}
function describe(take){
  if(take.id==='temper-danger'){
    delete take.archiveOwner;
    take.previousCaption='No popup · nearby enemy closed the counter';
  }
  if(take.id==='temper-rest')take.relatedCaptions.push('The ruined line still smarts — the writ rests ‹Math.ceil(rest)›s more.');
  take.frames.forEach((f,i)=>f.title=['Writ','Attempt','Blocked','Warning','Counter'][i]);
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('smith',stage,describe);
