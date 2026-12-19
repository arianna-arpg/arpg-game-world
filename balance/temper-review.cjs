// Native Smith's Writ course. Drive the real drawing input and the real
// vendor controls. No gear is granted to a persistent character.
const assert=require('node:assert/strict');
const modules={
  'engine/trace':['TRACE_CFG','traceFeed','traceVerdict'],
  'data/traceShapes':['CATEGORY_SHAPES','traceShapeForCategory'],
  'data/bountyboard':['BOUNTY_BOARD_CFG'],
  'data/itembases':['ITEM_BASES'],
  'engine/items':['baseComplexityOf'],
  'sim/arena':['makeSimWorld'],
};

function roster(api){
  const rows=[],categories=api.BOUNTY_BOARD_CFG.lanes.craft.categories;
  const labels={master:'Masterwork',fine:'Fine',steady:'Steady',shaking:'Shaking',cancel:'Writ returned',return:'Back in the band',break:'Piece ruined'};
  for(const category of categories){
    const shapes=api.CATEGORY_SHAPES[category];
    const add=(complexity,kind,pad)=>{
      const shape=api.traceShapeForCategory(category,complexity).id;
      const staged=!Object.values(api.ITEM_BASES).some(x=>x.category===category&&api.baseComplexityOf(x)===complexity);
      const name=shape.replaceAll('_',' ').replace(/^./,x=>x.toUpperCase())+' · '+labels[kind]+(staged?' · staged class':'');
      rows.push({id:('temper-'+category+'-'+complexity+'-'+kind),category,complexity,shape,kind,pad,name,staged});
    };
    for(let i=0;i<shapes.length;i++){
      for(const [j,k] of ['master','fine','steady','shaking','cancel','return'].entries())add(i+1,k,j%2===1);
    }
    add(api.TRACE_CFG.hybridAtComplexity,'break',true);
  }
  // Hold the category and grade fixed. Changing only the writ changes
  // the seeded rarity roll, independently of the work on the die.
  for(const row of rows.filter(r=>r.category==='helmet'&&r.complexity===1&&['master','fine','steady','shaking'].includes(r.kind))){
    rows.push({...row,id:row.id+'-magic',name:row.name+' · magic item',uid:480157});
  }
  return rows;
}

function setup(api,row,check){
  const {category,complexity,shape,kind,pad}=row;
  const w=api.makeSimWorld('warrior',31551),p=w.player,s=w.localSeat;
  w.loadZone('crossroads');
  for(const a of w.countedEnemies())a.dead=true;
  w.omenNextAt=w.classClaimNextAt=1e7;
  p.invulnerable=true;
  const uid=row.uid??480156;
  s.meta.items.push({uid,baseId:'smith_writ',ilvl:22,tier:1,rarity:'common',name:"Smith's Writ",baseRoll:0,
    implicitRolls:[],affixes:[],writ:{category,complexity}});
  const baseId=w.forgeBases(uid,s)[0]?.id;
  check(!!baseId,'no forge base');
  for(let i=0;i<12;i++)w.update(1/60);
  w.lastCombatAt=-1e4;
  w.flashes=[];w.notices=[];w.texts=[];
  const calls=[],fn=w.notice.bind(w);
  w.notice=(msg,...args)=>{calls.push(msg);return fn(msg,...args);};
  const begin=()=>w.requestMeta({t:'forgeBegin',writUid:uid,baseId,pad});
  if(row.blocked)return {w,p,s,uid,baseId,calls,begin};
  begin();
  const run=w.traceRuns[0];
  check(run?.path.shapeId===shape&&w.timeflow.worldScale()===0,'wrong hold or outline');
  const {pts,band}=run.path,cap=run.slipCap;
  const n=pts.length;
  const feed=({x,y},hold=true)=>w.applyInputs(new Map([[s.id,{dx:1,dy:0,aim:{x,y},held:[hold,...Array(7).fill(false)],edge:Array(8).fill(false)}]]),1/60);
  // Adapt the wobble to the band instead of mutating the trace score.
  // Pick a normal that stays clear of the next segment at tight corners.
  const dev={master:0,fine:.17,steady:.425,shaking:.747}[kind]??0;
  function sample(i){
    const a=pts[i],b=pts[Math.min(n-1,i+1)],z=pts[Math.max(0,i-1)];
    const angle=Math.atan2(b.y-z.y,b.x-z.x)+Math.PI/2;
    if(!dev||i===n-1)return a;
    const d=band*dev;
    for(const k of [0,Math.PI,.36,-.36,Math.PI+.36,Math.PI-.36]){
      const point={x:a.x+d*Math.cos(angle+k),y:a.y+d*Math.sin(angle+k)};
      const probe={...run.state,ink:[]};
      api.traceFeed(run.path,probe,point.x,point.y,true,cap);
      if(!probe.outside&&probe.frontier===i)return point;
    }
    return a;
  }
  const slip=()=>{
    const a=pts[run.state.frontier];
    const angle=Math.atan2(a.y-p.pos.y+150,a.x-p.pos.x);
    for(const d of [2.5,4,10]){
      const point={x:a.x+band*d*Math.cos(angle),y:a.y+band*d*Math.sin(angle)};
      const probe={...run.state,ink:[]};
      api.traceFeed(run.path,probe,point.x,point.y,true,cap);
      if(probe.outside){feed(point);return;}
    }
  };
  let index=0;
  const hit=kind==='return'?14:12;
  function step(i){
    if(i>hit){for(let j=0;j<3;j++)w.update(1/60);return;}
    if(i===0)return;
    if(kind==='return'&&i>=6&&i<=10){slip();return;}
    if(kind==='break'&&i===hit){slip();return;}
    if(kind==='cancel'&&i===hit){w.requestMeta({t:'forgeCancel'});return;}
    const frac=kind==='cancel'||kind==='break'?i*.052:kind==='return'?(i>10?i-5:i)/9:i/hit;
    const to=Math.min(n,Math.ceil(frac*n));
    while(index<to&&w.traceActive()){
      const point=sample(index);
      feed(point);
      if(kind==='shaking'&&point!==pts[index]&&w.traceActive()){feed(point);feed(point);}
      index++;
    }
    if(kind==='break'&&i%2===0&&run.state.slips<cap)slip();
    if(i===hit&&w.traceActive())feed(pts[n-1]);
  }
  const pos={...p.pos};
  function verify(before){
    const v=api.traceVerdict(run.path,run.state);
    const grade=v.accuracy>=.92?'master':v.accuracy>=.75?'fine':v.accuracy>=.5?'steady':'shaking';
    const failed=kind==='break',cancel=kind==='cancel',mint=!failed&&!cancel;
    check(!w.traceActive()&&w.timeflow.worldScale()>0,'held');
    check(p.pos.x===pos.x&&p.pos.y===pos.y,'drawing moved seat');
    const gear=w.drops.find(x=>x.item.kind==='gear'&&x.item.item.baseId===baseId)?.item.item;
    const writ=w.forgeWrits().find(x=>x.uid===uid);
    check(!!gear===mint&&!!writ!==mint&&!!writ?.restSec===failed,'incorrect mint or rest');
    if(row.uid)check(gear?.rarity==='magic','expected the alternate magic roll');
    if(failed)check(v.slips===cap+1&&v.failed,'wrong failure');
    if(mint)check(v.done&&(kind==='return'?v.slips===1:grade===kind),'grade '+grade+' '+v.accuracy+' '+v.slips);
    const title={master:'a masterwork hand',fine:'a fine hand',steady:'a steady-enough hand',shaking:'a shaking hand'}[grade];
    const label=cancel?'The hand steps away — the writ endures.':failed?
      'The hand slipped once too often — the piece is ruined; the writ endures (rests '+api.TRACE_CFG.failCooldownSec+'s).':
      'FORGED — '+title+' ('+Math.round(v.accuracy*100)+'%).';
    check(w.newsLog.some(n=>n.text===label),'lost history '+label);
    check(before?calls.length===1&&calls[0]===label:!calls.length,'unexpected feed '+calls);
    if(!before)check(w.forgeResults.get(s)?.kind===(failed?'break':cancel?'cancel':'mint'),'wrong visual');
    return {grade,label,accuracy:v.accuracy,slips:v.slips,baseId,receipt:gear?.rarity??'none',shape,band,pos};
  }
  return {w,p,s,run,hit,step,verify};
}

const imports=Object.entries(modules).map(([file,keys])=>'import { '+keys.map(k=>k+' as temper_'+k).join(',')+' } from "./'+file+'";').join('\n');
const bindings=Object.values(modules).flat().map(k=>k+':temper_'+k).join(',');
exports.entry=require('./ascent-review.cjs').entry+'\n'+imports+'\nwindow.temperReview={'+bindings+',roster:'+roster.toString()+',setup:'+setup.toString()+'};';

function take(row){
  const {before,id,kind,name,staged,pad}=row;
  const api=window.temperReview,r=__game.renderer,opt=__game.settings();
  const ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const {ground}=window.ascentCourse,{asyncUpload,bakeBudgetMs}=ground;
  const undo=window.familyReview.seedGlobalRandom(31551);
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorClean,opt.floatKinds,opt.noticeChannels,r.getPadActive];
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,before]));
    r.directorCinematic=false;r.worldOnly=false;r.directorClean=true;r.setBaseZoom(1.16);r.getPadActive=()=>pad;
    const {w,p,s,run,step,verify,hit}=api.setup(api,row,check);
    const ink=new Set(),tiles=[],frames=[];
    ctx.fillText=function(text,...args){ink.add(String(text));return fill.call(this,text,...args);};
    const focus={x:p.pos.x,y:p.pos.y-130},span=604;
    const cam=window.pairedCombat.camera(w,r,before,480,300,true);
    const draw=i=>{
      const restore=window.familyReview.seedGlobalRandom(9045+i);
      try{return cam.render(focus,span);}finally{restore();}
    };
    for(let i=0;i<5;i++)draw(0);
    check(r.pixelScale===1,'requires native canvas '+r.pixelScale);
    let result,original,active=0;
    const failed=kind==='break',cancel=kind==='cancel',resume=kind==='return';
    const note=(row.uid?'Same outline and hand grade, alternate writ. The item rolls magic. ':'')+(staged?'Staged writ class with the game’s legacy base fallback. ':'')+
      (pad?'Pad band. ':'Mouse band. ')+(failed?'One slip past the cap fractures the work. The writ survives and must cool.':
      cancel?'The line draws back into a sealed writ. No cooldown or item.':
      resume?'The hand wanders out. The frontier stops, then the pen returns and finishes the piece.':
      'Trace accuracy determines the finish on the die. The actual rolled item lands at the feet.');
    for(let i=0;i<50;i++){
      step(i);
      if(i<hit)check(w.traceActive(),'ended early');
      if(i===hit)result=verify(before);
      ink.clear();
      const tile=draw(i);
      const banner=[...ink].some(x=>/find your way back|Esc steps away|· hand |THE HAND HOLDS/.test(x));
      if(before&&i<hit)check(banner,'missing original directions');
      if(!before)check(!banner,'prose on screen');
      if(before&&i>=hit){
        window.pairedCombat.originalCaption(r,opt,w,tile,focus,span,true,result.label,ink);
        if(i===hit+4){check(ink.has(result.label),'missing previous notice');original=cam.still('Original verdict',result.label,tile);}
      }
      if(!before&&[2,7,hit+4,hit+10,hit+17,hit+23,49].includes(i)){
        const paint=r.drawTrace;
        let control;
        try{r.drawTrace=()=>{};control=draw(i);}finally{r.drawTrace=paint;}
        const bytes=t=>t.getContext('2d').getImageData(0,0,480,300).data;
        const x=bytes(tile),y=bytes(control);let d=0;
        for(let j=0;j<x.length;j+=4)if(Math.abs(x[j]-y[j])+Math.abs(x[j+1]-y[j+1])+Math.abs(x[j+2]-y[j+2])>100)d++;
        if(i===49)check(d<150,'lingering result '+d);
        else{check(d>150,'invisible art at '+i+' '+d);active++;}
      }
      const k=[0,7,hit+9,hit+19,49].indexOf(i);
      if(k>=0)frames.push(cam.still(['Outline',resume?'Outside':'Stroke',failed?'Fracture':cancel?'Rewind':'Strike',failed?'Rest':cancel?'Resealed':'Finish','Released'][k],note,tile));
      tiles.push({tile});
    }
    const pairing={...result,focus,kind,pad};
    const motion=cam.pack(tiles,[{label:'Stroke',seconds:.35},{label:'Verdict',seconds:hit/20},{label:'Release',seconds:(hit+23)/20}]);
    if(before)return {id,paired:true,pairing,motion,original};
    check(active===6,'phase count');
    const sites=[{file:'src/engine/world.ts',line:failed?26268:cancel?26237:26288}];
    return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,previousCaption:result.label,archiveOwner:id,
      recordedAt:sites,archiveSites:sites,relatedCaptions:cancel?[]:failed?
      ['The hand slipped once too often — the piece is ruined; the writ endures (rests ‹TRACE_CFG.failCooldownSec›s).']:
      ['FORGED — ‹face› (‹Math.round(v.accuracy * 100)›%).']};
  }finally{
    [r.directorFocus,r.directorCinematic,r.worldOnly,,r.directorClean,opt.floatKinds,opt.noticeChannels,r.getPadActive]=saved;
    r.setBaseZoom(saved[3]);ctx.fillText=fill;Object.assign(ground,{asyncUpload,bakeBudgetMs});undo();
  }
}
exports.inspectBatches=async(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const rows=await win.webContents.executeJavaScript('__game.hydrated().then(()=>window.temperReview.roster(window.temperReview))');
  return require('./combat-popup-batch.cjs').captureEncounters(win,dir,refresh,process.argv.includes('--temper-before'),
    rows.filter(r=>!ids||ids.includes(r.id)),take);
};




// Reproduce the previous presentation on the same game state.
// Fail closed if this comparator no longer describes the checkout.
const original={
  "engine/timeflow.ts": [
    [
      "hud: { tint: 'rgba(24,18,10,0.30)', label: 'the hand holds' }",
      "hud: { tint: 'rgba(24,18,10,0.30)' }"
    ]
  ],
  "engine/world.ts": [
    [
      "this.notice(`The ruined line still smarts — the writ rests ${Math.ceil(rest)}s more.`, BOUNTY_BOARD_CFG.accent, 13, 'civic');",
      "this.rememberNews(`The ruined line still smarts — the writ rests ${Math.ceil(rest)}s more.`);"
    ],
    [
      "this.notice('The hand is not steady yet — let the blood cool.', BOUNTY_BOARD_CFG.accent, 13, 'civic');",
      "this.rememberNews('The hand is not steady yet — let the blood cool.');"
    ],
    [
      "this.notice('The hand steps away — the writ endures.', BOUNTY_BOARD_CFG.accent, 13, 'civic');",
      "this.rememberNews('The hand steps away — the writ endures.');"
    ],
    [
      "this.notice(`The hand slipped once too often — the piece is ruined; the writ endures (rests ${TRACE_CFG.failCooldownSec}s).`, BOUNTY_BOARD_CFG.accent, 15, 'civic');",
      "this.rememberNews(`The hand slipped once too often — the piece is ruined; the writ endures (rests ${TRACE_CFG.failCooldownSec}s).`);"
    ],
    [
      "this.notice(`FORGED — ${face} (${Math.round(v.accuracy * 100)}%).`, BOUNTY_BOARD_CFG.accent, 16, 'civic');",
      "this.rememberNews(`FORGED — ${face} (${Math.round(v.accuracy * 100)}%).`);"
    ]
  ],
  "ui/panels.ts": [
    [
      "    for (const btn of [...this.vendorMenu.querySelectorAll<HTMLButtonElement>('button[data-forge-begin]')]) {\n      btn.addEventListener('click', () => {\n        const uid = Number(btn.dataset.forgeBegin);\n        const sel = this.vendorMenu.querySelector<HTMLSelectElement>(`select[data-forge-base=\"${uid}\"]`);\n        if (!sel?.value) return;\n        this.getWorld().requestMeta({ t: 'forgeBegin', writUid: uid, baseId: sel.value, pad: this.getPadActive?.() ?? false });\n        // The bench takes the hand — the panel steps aside so the line is clear.\n        this.closeVendor();\n      });\n    }\n\n",
      "    for (const btn of [...this.vendorMenu.querySelectorAll<HTMLButtonElement>('button[data-forge-begin]')]) {\n      btn.addEventListener('click', () => {\n        const uid = Number(btn.dataset.forgeBegin);\n        const sel = this.vendorMenu.querySelector<HTMLSelectElement>(`select[data-forge-base=\"${uid}\"]`);\n        if (!sel?.value) return;\n        const previous = world.forgeBlocks.get(seat);\n        let contact = btn.getBoundingClientRect();\n        world.requestMeta({ t: 'forgeBegin', writUid: uid, baseId: sel.value, pad: this.getPadActive?.() ?? false });\n        const refusal = world.forgeBlocks.get(seat);\n        if (!refusal || refusal === previous) { this.closeVendor(); return; }\n        // The counter stays open so the player can see which writ was refused.\n        if (refusal.kind === 'rest') {\n          this.refreshVendor();\n          const locked = this.vendorMenu.querySelector<HTMLButtonElement>(`[data-forge-begin=\"${uid}\"]`);\n          if (locked) contact = locked.getBoundingClientRect();\n        }\n        this.forgeMotion.show(refusal, this.vendorMenu, contact, () => this.vendorOpen &&\n          this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&\n          this.folioDrawn(this.vendorMenu) && world.forgeBlocks.get(seat) === refusal);\n      });\n    }\n\n"
    ],
    [
      "<div class=\"desc\">Pick the base of the writ's class, then trace its line — the more intricate the piece, the more line there is to hold. The steadier the hand, the finer the roll. It always forges; the hand buys the quality.${resting ? ` The ruined line rests ${Math.ceil(w.restSec)}s.` : ''}</div>",
      "<div class=\"desc\">Hold ${esc(traceBind)} to follow the line. Esc returns the writ. ${cap ? `More than ${cap} slips ruins the piece and leaves the writ to cool.` : 'Slips reduce accuracy. A steadier hand improves the roll.'}</div>\n          ${resting ? `<progress data-forge-cooling=\"${w.uid}\" aria-label=\"Writ cooling\" max=\"${TRACE_CFG.failCooldownSec}\" value=\"${TRACE_CFG.failCooldownSec-w.restSec}\" style=\"width:100%;accent-color:#87ccde\"></progress>` : ''}"
    ]
  ],
  "render/renderer.ts": [
    [
      "  private drawTrace(world: World): void {\n    const v = world.traceView();\n    if (!v || v.pts.length < 2) return;\n    const { ctx } = this;\n    const amber = '#e0b060';\n    ctx.save();\n    ctx.lineCap = 'round';\n    ctx.lineJoin = 'round';\n    // the band corridor\n    ctx.globalAlpha = 0.22;\n    ctx.strokeStyle = '#c8b078';\n    ctx.lineWidth = v.band * 2;\n    ctx.beginPath();\n    ctx.moveTo(v.pts[0].x, v.pts[0].y);\n    for (let i = 1; i < v.pts.length; i++) ctx.lineTo(v.pts[i].x, v.pts[i].y);\n    ctx.stroke();\n    // the outline (dashed) + the reached portion (solid amber)\n    ctx.globalAlpha = 0.85;\n    ctx.setLineDash([7, 6]);\n    ctx.strokeStyle = '#8a7648';\n    ctx.lineWidth = 2;\n    ctx.beginPath();\n    ctx.moveTo(v.pts[0].x, v.pts[0].y);\n    for (let i = 1; i < v.pts.length; i++) ctx.lineTo(v.pts[i].x, v.pts[i].y);\n    ctx.stroke();\n    ctx.setLineDash([]);\n    if (v.frontier > 0) {\n      ctx.strokeStyle = amber;\n      ctx.lineWidth = 3;\n      ctx.beginPath();\n      ctx.moveTo(v.pts[0].x, v.pts[0].y);\n      for (let i = 1; i <= v.frontier && i < v.pts.length; i++) ctx.lineTo(v.pts[i].x, v.pts[i].y);\n      ctx.stroke();\n    }\n    // the start mark\n    ctx.fillStyle = amber;\n    ctx.beginPath();\n    ctx.arc(v.pts[0].x, v.pts[0].y, 6, 0, Math.PI * 2);\n    ctx.fill();\n    // the laid ink\n    for (let k = 1; k < v.ink.length; k++) {\n      const a = v.ink[k - 1];\n      const b = v.ink[k];\n      if (Math.hypot(b.x - a.x, b.y - a.y) > 40) continue;\n      ctx.globalAlpha = 0.75;\n      ctx.strokeStyle = b.in ? '#9adf7a' : '#e06a4a';\n      ctx.lineWidth = 2.5;\n      ctx.beginPath();\n      ctx.moveTo(a.x, a.y);\n      ctx.lineTo(b.x, b.y);\n      ctx.stroke();\n    }\n    // the readout chip + the live-bind prompt (the rites' own register)\n    const s2 = this.getSettings?.();\n    const bind = s2 ? resolveBindTokens('{bind:skillSlot0}', s2, this.getPadActive?.() ?? false) : 'LMB';\n    const line = v.outside ? 'the pen has left the band — find your way back'\n      : `hold ${bind} and trace · Esc steps away`;\n    const read = `${Math.round(v.progress * 100)}% · hand ${Math.round(v.accuracy * 100)}%` +\n      (v.slipCap > 0 ? ` · slips ${v.slips}/${v.slipCap}` : (v.slips ? ` · slips ${v.slips}` : ''));\n    const top = v.pts.reduce((m, p) => Math.min(m, p.y), Infinity) - 26;\n    const cx = v.pts.reduce((m, p) => m + p.x, 0) / v.pts.length;\n    ctx.globalAlpha = 0.9;\n    ctx.font = 'bold 12px Verdana';\n    ctx.textAlign = 'center';\n    ctx.fillStyle = 'rgba(12,10,8,0.8)';\n    const w1 = Math.max(ctx.measureText(line).width, ctx.measureText(read).width) + 16;\n    ctx.fillRect(cx - w1 / 2, top - 30, w1, 34);\n    ctx.fillStyle = amber;\n    ctx.fillText(read, cx, top - 17);\n    ctx.fillStyle = v.outside ? '#e06a4a' : '#e8dcc0';\n    ctx.fillText(line, cx, top - 3);\n    ctx.textAlign = 'left';\n    ctx.restore();\n  }\n\n",
      "  private drawTrace(world: World): void {\n    const v = world.traceView();\n    const quiet = !!this.quietHud?.matches;\n    if (v && v.pts.length > 1) {\n      const settings = this.getSettings?.();\n      const bind = settings ? resolveBindTokens('{bind:skillSlot0}', settings, this.getPadActive?.() ?? false) : 'LMB';\n      drawSmithLine(this.ctx, v, bind, performance.now()/1000, quiet);\n      return;\n    }\n    for (const seat of world.localHumanSeats()) {\n      const cue = world.forgeResults.get(seat);\n      if (!cue || seat.actor.dead || seat.actor.downed) continue;\n      const elapsed = world.time - cue.at;\n      if (elapsed >= 0 && elapsed < resultSeconds) drawSmithResult(this.ctx, cue, elapsed, quiet);\n    }\n  }\n\n"
    ]
  ]
};
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'temper-original',enforce:'pre',
  transform(src,id){
    const key=Object.keys(original).find(k=>id.replaceAll('\\','/').endsWith('/src/'+k));
    if(!key)return;
    src=src.replaceAll('\r\n','\n');
    for(const [old,now] of original[key]){
      if(src.split(now).length!==2)throw Error('Forge comparison drift in '+key+': '+now.slice(0,50));
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];

if(require.main===module){
  const {seedGlobalRandom}=require('../src/sim/rng');
  const api=Object.assign({},...Object.keys(modules).map(key=>require('../src/'+key)));
  api.bootSimEngine();
  const all=roster(api);
  if(process.argv.includes('--ids')){console.log(JSON.stringify(all));process.exit(0);}
  const failed=[];
  for(const row of all){
    const undo=seedGlobalRandom(31551);
    try{
      const f=setup(api,row,assert.ok);
      for(let i=0;i<=f.hit;i++){
        f.step(i);
        if(i<f.hit)assert.ok(f.w.traceActive(),'ended early '+i);
      }
      f.verify(false);
    }catch(e){if(!failed.length)console.log(e.stack.slice(0,420));failed.push(row.id+': '+e.message);}
    finally{undo();}
  }
  if(failed.length){console.log(failed.slice(0,25));throw Error(failed.length+' failed');}
  console.log(all.length+' traces verified.');
}
