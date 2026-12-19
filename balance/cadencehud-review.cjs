// First Steps and repeated cast readouts. Run the same input schedule on
// both sides. The former paint paths are isolated to the reference build.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./wakeward-review.cjs').entry+`
import { SUPPORTS as cadenceSupports } from './data/supports';
import { supportFits as cadenceFits } from './engine/skills';
window.cadenceHud={cadenceSupports,cadenceFits};`;

// Only the QA build restores former counter painters. Record changed pixels
// from the actual replacement painters, independently of other scene motion.
const oldMeters="  const meterRise=cs.mode==='overcharge'?Math.max(0,cs.stage??0)*4:4;\n  const meterWidth=bw+(['overcharge','channel','multitude'].includes(cs.mode)?52:6);\n";
const oldModes="      } else if (cs.mode === 'multitude') {\n        ctx.strokeStyle = color;\n        ctx.lineWidth = 1.5;\n        ctx.strokeRect(bx2 - 3, by2 - 3, bw + 6, bh + 6);\n        ctx.fillStyle = '#fff';\n        ctx.font = 'bold 10px Verdana';\n        ctx.textAlign = 'left';\n        ctx.fillText(`×${cs.presses ?? 1}`, bx2 + bw + 6, by2 + bh);\n        ctx.textAlign = 'center';\n      } else if (cs.mode === 'charge' && frac >= 1) {\n        ctx.strokeStyle = '#ffd700';\n        ctx.lineWidth = 2;\n        ctx.strokeRect(bx2 - 2, by2 - 2, bw + 4, bh + 4);\n      } else if (cs.mode === 'concentration') {\n        drawFocusFrame(ctx, bx2, by2, bw, bh, !!cs.focusBroken);\n      } else if (cs.mode === 'overcharge') {\n        // STACKED bars: every banked stage is a thin filled bar laid on\n        // top of the refilling one — the old JRPG hold, made literal.\n        const stages = cs.stage ?? 0;\n        for (let s = 0; s < stages; s++) {\n          const sy = by2 - 4 - s * 4;\n          ctx.fillStyle = 'rgba(0,0,0,0.7)';\n          ctx.fillRect(bx2 - 1, sy - 1, bw + 2, 4);\n          ctx.fillStyle = '#ffd700';\n          ctx.fillRect(bx2, sy, bw, 3);\n        }\n        drawStrikeTimingBar(ctx, cs, bx2, by2, bw, bh);\n        // The SPARK: a bright flare right as a stage banks — and while a\n        // spark WINDOW is invested (Spark Discipline), a golden border\n        // marks the open release window after each bank.\n        const since = cs.sinceStage ?? 999;\n        if (since < 0.15 && stages > 0) {\n          ctx.fillStyle = '#ffffff';\n          ctx.beginPath();\n          ctx.arc(bx2 + bw + 8, by2 + bh / 2, 4, 0, Math.PI * 2);\n          ctx.fill();\n        }\n        if (stages > 0 && (cs.sparkWindow ?? 0) > 0 && since <= (cs.sparkWindow ?? 0)) {\n          ctx.strokeStyle = '#ffd700';\n          ctx.lineWidth = 2;\n          ctx.strokeRect(bx2 - 2, by2 - 2, bw + 4, bh + 4);\n        }\n        ctx.fillStyle = '#fff';\n        ctx.font = 'bold 9px Verdana';\n        ctx.textAlign = 'left';\n        if (stages > 0) ctx.fillText(`+${stages}`, bx2 + bw + 5, by2 - 4);\n        ctx.textAlign = 'center';\n      } else if (cs.mode === 'channel') {\n        ctx.fillStyle = '#fff';\n        ctx.font = '9px Verdana';\n        ctx.textAlign = 'left';\n        ctx.fillText(`${(cs.channelTime ?? 0).toFixed(1)}s`, bx2 + bw + 5, by2 + bh);\n        ctx.textAlign = 'center';\n      }\n";
const oldSeal="  if (seal !== undefined && max > 0) {\n    c.font = '9px Verdana';\n    c.fillStyle = '#ffd700';\n    // The moving seal line can pass either number. Give its caption a separate baseline.\n    c.fillText('\\u26bf sealed', 0, 28);\n  }\n";
exports.buildPlugins=mode=>[{
 name:'cadencehud-painters',enforce:'pre',transform(source,id){
   const file=id.split('?')[0].replaceAll('\\','/'),cast=file.endsWith('/src/render/vis/castBars.ts');
   if(!cast&&!file.endsWith('/src/render/vis/vitalHud.ts'))return;
   const token=cast?'drawCastFigure(':'drawLifeClasp(';
   let code=source.replaceAll('\r\n','\n');
   if(!code.includes(token))throw Error('Painter changed '+file);
   if(mode.endsWith('-before')){
     if(cast)code=code.replace(/  const figure=castFigure[\s\S]*?(?=  const labelHalf=)/,()=>oldMeters)
       .replace(/      \} else if \(cs.mode === 'charge' && frac[\s\S]*?(?=    \},\n  \};)/,()=>oldModes);
     else code=code.replace(/  if \(max>0 && \(clasp[\s\S]*?\n  \}\n/,()=>oldSeal)
       .replace(/    const edge=seal!==undefined[\s\S]*?(?=  if \(seal !== undefined && max > 0\) \{\n    c.font)/,()=>"    c.fillText(String(Math.ceil(ward)), 0, -12);\n  } else emblem(c, id, 0, -20, .84, art.rim);\n");
     if(code.includes(token))throw Error('Reference failed '+file);
   }else{
     const fn=token.slice(0,-1);
     code=code.replace(token,'(window.cadenceHud?.watch??((f,...args)=>f(...args)))('+fn+',');
   }
   return {code,map:null};
 }
}];
const native={
  channel:["frame_reknit","skeletal_weather_fire","skeletal_weather_cold","skeletal_weather_lightning","skeletal_weather_chaos","whirlwind","undertow","sparklattice","choir_of_light","wild_strike","frost_storm","inferno","infernal_ray","focusing_ray","serpent_ray","imperious_barrage","unstable_barrage","meteoric_bombardment","event_horizon","pestilent_nova","gather_cinderkin","beckon_palewisps","raise_gnatveil","loose_marrowgrubs","healing_stream","lifedrain","arcane_missiles","spirit_pyre","hurricane","flame_blast","ice_shards","avalanche","reload_shells","tornado","sanguine_leech","the_amalgam","arcswarm","cerement","hailcrown","surgewind","marrow_communion","kindled_ruin","glacier_crown","head_of_steam","noctilucent_lance","ossuary_apotheosis","crimson_maelstrom","cataclysm_prism_ray","hundred_palm_nirvana"],
  multitude:["infinite_slashes","rolling_cannonade","infernal_cannonade","flickerstep"],
  overcharge:['zenith_cataclysm'],
  seal:['mortis_seal','seal_of_death','sanguine_covenant'],
};
const cases=[];
const add=(key,data)=>cases.push({id:'cadencehud-'+key.replaceAll('_','-'),...data});
for(const controls of ['keys','pad','arrows','southpaw'])for(const mode of ['walk','strike','reminder'])
 add(controls+'-'+mode,{family:'lesson',mode,controls});
for(const art of native.seal)for(const mode of ['high','low','release','ward'])add(art+'-'+mode,{family:'seal',art,mode});
for(const art of native.multitude)for(const mode of ['one','five','full'])add(art+'-'+mode,{family:'multitude',art,mode});
for(const art of native.overcharge)add(art,{family:'overcharge',art});
for(const art of ['fireball','cleave','frostbolt','spark','meteor','snipe','ground_slam']){
  for(const support of ['overcharge','gathered_casting'])add(support+'-'+art,{family:support==='overcharge'?'overcharge':'channel',art,support});
}
for(const art of native.channel)add(art,{family:'channel',art});
cases[0].nativeIds=Object.values(native).flat().sort().join(',');
exports.cases=cases;
exports.inspectBatches=async(win,dir,refresh)=>{
 const ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(c=>!ids||ids.includes(c.id));
 if(!selected.length)throw Error('No matching wakeward encounters');
 // Optional check with the full game HUD and normal camera. No duplicate files.
 if(process.env.CADENCEHUD_HUD==='1'){
   await win.webContents.executeJavaScript('__game.hydrated()');
   await win.webContents.executeJavaScript("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
   for(const row of selected){
     refresh();
     const shot=await win.webContents.executeJavaScript('('+encounter.toString()+')('+JSON.stringify({...row,hud:true,before:false})+')');
     if(shot.error)throw Error(shot.error);
     console.log(shot.image);
   }
   return;
 }
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--cadencehud-before'),selected,encounter);
};
async function encounter(row){
 const {id,art,mode,before,family,controls,support}=row;
 const {makeSimWorld,makeSkillInstance,SKILLS,seedGlobalRandom}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const {cadenceSupports,cadenceFits}=window.cadenceHud;
 const {wakeBegin,wakeCast}=window.wakewardReview;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d');
 const devices=[r.getPadActive,r.getMovementPadActive,opt.keybinds,opt.padBinds,opt.firstStepsText,opt.castValues,opt.castNameHint,opt.castMovementHint];
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse];
 const reset=seedGlobalRandom(39671),dt=1/60,oldFill=ctx.fillText;
 try{
  const w=makeSimWorld('warrior',31671),p=w.player;
  w.meta.xpNeeded=1e7; w.nextBearingAt=w.classClaimNextAt=Infinity;
  let focus,span,name,note,stage=()=>{},verify=()=>{},sample=()=>[];
  const trace=[],frames=[],tiles=[],ink=[],sites=[];
  const site=line=>sites.push({file:'src/render/renderer.ts',line});


  const lesson=family==='lesson',seal=family==='seal';
  const preview=lesson?(mode==='reminder'?174:96):family==='multitude'?45:90;
  const cueValues=/^(?:×\d+|\+\d+|\d+\.\d+s|⚿ sealed)$/;
  const roster=Object.values(SKILLS).filter(s=>['channel','multitude','overcharge'].includes(s.castMode)||s.channel||s.overcharge||s.delivery.seal);
  if(row.nativeIds)check(roster.map(s=>s.id).sort().join(',')===row.nativeIds,'Art roster changed');
  opt.firstStepsText=lesson&&!before;opt.castValues=opt.castNameHint=opt.castMovementHint=false;
  let checks=0;
  window.cadenceHud.watch=(fn,c,...args)=>{
    const a=c.getImageData(0,0,c.canvas.width,c.canvas.height).data;
    fn(c,...args);
    const b=c.getImageData(0,0,c.canvas.width,c.canvas.height).data;
    for(let k=0,n=0;k<b.length;k+=4)if(Math.abs(b[k]-a[k])+Math.abs(b[k+1]-a[k+1])+Math.abs(b[k+2]-a[k+2])>40&&++n>=8){checks++;break;}
  };
  if(lesson){
    w.account.ledger['tutorial_faction:goblin']=1;
    check(wakeBegin(w,'prologue'),'prologue');
    const sc=w.scene;
    sc.stageIx=sc.def.stages.findIndex(s=>s.kind==='drill');
    sc.begun=false;sc.fadeTarget=0;w.screenFade=0;p.invulnerable=true;
    w.update(dt);const st=sc.state;
    focus={...p.pos};span=440;
    const pad=controls==='pad'||controls==='southpaw';
    r.getPadActive=r.getMovementPadActive=()=>pad;
    if(controls==='arrows')opt.keybinds={...opt.keybinds,moveUp:'arrowup',moveDown:'arrowdown',moveLeft:'arrowleft',moveRight:'arrowright'};
    if(controls==='southpaw')opt.padBinds={...opt.padBinds,skillSlot0:opt.padBinds.skillSlot1};
    name='First Steps · '+controls+' · '+({strike:'practice an Art',walk:'footwork',reminder:'a second hint'})[mode];
    note='Optional guidance accompanies the existing lesson. The controls follow the current bindings. A pause calls up a more specific hint.';
    site(2206);site(2208);
    const strike=mode==='strike'||(mode==='reminder'&&pad);
    st.acc=strike?426:0;
    stage=i=>{
      if(st.goalIx===0&&(mode!=='reminder'||i<32))p.pos.x+=strike?2:2.77;
      if(mode==='strike'&&[54,84,114,144,174].includes(i))wakeCast(w);
      focus.x=p.pos.x;focus.y=p.pos.y+49;
    };
    sample=()=>[sc.stageIx,sc.bar?.frac??null,sc.prompt,sc.casts,focus.x,focus.y];
    verify=()=>{
      check(st.goalIx===(mode==='strike'?2:mode==='walk'||pad?1:0),'lesson state');
      check(ink.some(s=>s.length>12)===!before,'lesson not shown '+[...new Set(ink)].slice(-7));
      if(!before&&mode==='reminder')check(ink.some(s=>/any direction|each strike/i.test(s)),'extra help');
    };
  }else{
    w.loadZone('crossroads');w.actors=[p];w.encounters=[];w.zone.objective={kind:'none'};w.exits=[];
    const at=clearing(w,p,145,[],300);check(at,'no clearing');
    p.pos={...at};p.invulnerable=true;p.life=p.maxLife()*(mode==='low'?.26:mode==='high'?.88:.64);
    const def=SKILLS[art];
    const inst=makeSkillInstance({...def,requirements:undefined,manaCost:0},1,4);
    if(support){
      const sup=cadenceSupports[support];check(cadenceFits(sup,def),'incompatible');
      inst.sockets=[{def:sup,level:1}];
    }
    p.skills[0]=inst;
    const v=w.createMonster('zombie',1,'enemy');
    const aim={x:at.x+78,y:at.y};
    v.pos={...aim};v.invulnerable=true;v.tier=p.tier;w.actors.push(v);
    focus={x:at.x+22,y:at.y-(seal?0:15)};span=seal?274:202;
    const caption=family==='multitude'?({one:'one press',five:'five presses',full:'full flurry'})[mode]:
      seal?({low:'low life',high:'high life',release:'release',ward:'ward'})[mode]:support?cadenceSupports[support].name:family;
    name=def.name+' · '+caption;
    note=seal?'The clasp sits below the life total. The chain marks the healing ceiling.':
      family==='multitude'?'Each accepted press adds a blade to the volley. Extra taps cannot light more than the Art will deliver.':
      family==='overcharge'?'Each paid stage sets another facet above the cast. Timing windows remain on the working bar.':
      'The lower bar follows the next pulse. Limited holds and gathered casts also show their progress to completion.';
    sites.push({file:'src/render/vis/'+(seal?'vitalHud':'castBars')+'.ts',line:seal?202:family==='multitude'?167:family==='overcharge'?205:211});
    let peak=0,pulses=0;
    stage=i=>{
      p.mana=p.maxMana();
      if(mode==='ward')p.ward=13;
      if(i===12)check(w.useSkill(p,inst,{...aim},true),'press refused');
      const cs=p.casting;
      if(cs){
        cs.held=i<180;
        if(cs.mode==='multitude'&&i>12&&((mode==='five'&&[17,23,29,35].includes(i))||(mode==='full'&&i%2===0)))w.castPress(p);
      }
      if(i===118&&mode==='release'){
        if(def.delivery.mode==='duration')p.activeAuras.get(art).remaining=dt;
        else w.deactivateAura(p,art);
      }
      focus.x=p.pos.x+22;focus.y=p.pos.y-(seal?0:15);
    };
    sample=()=>{
      const cs=p.casting;
      if(seal?p.lifeSealAt!=null:cs?.mode===family)pulses++;
      peak=Math.max(peak,cs?.presses??(cs?.mode==='multitude'?1:cs?.stage??0));
      return [cs?.mode,cs?.elapsed,cs?.stage,cs?.presses,cs?.pulseTimer,cs?.channelTime,p.lifeSealAt,p.pos.x,p.pos.y].map(x=>x??null);
    };
    verify=()=>{
      check(pulses>=7,'short or missing '+family+' '+pulses);
      if(family==='multitude')check(peak===({one:1,five:5,full:15})[mode],'press count '+peak);
      if(family==='overcharge')check(peak>0,'no bank');
      if(mode==='release')check(p.lifeSealAt===undefined,'not released');
      check(ink.some(s=>cueValues.test(s))===before,'counter state '+[...new Set(ink)].slice(-8));
      check(before||checks>=6,'missing replacement '+checks);
    };
  }
  if(lesson||seal)await Promise.all(p.skills.filter(Boolean).map(s=>window.retinueReview.warm(s.def.id)));
  const cam=camera(w,r,before,480,300,true);
  r.padAim=null;r.hudMouse={x:-999,y:-999};r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
  ctx.fillText=function(v,...a){ink.push(String(v));return oldFill.call(this,v,...a);};
  if(row.hud){
    await Promise.all(p.skills.filter(Boolean).map(s=>window.retinueReview.warm(s.def.id)));
    r.worldOnly=false;r.directorCinematic=false;r.setBaseZoom(save[5]);r.directorFocus=null;
    const last=preview;
    for(let i=0;i<=last;i++){
      stage(i);w.update(dt);
      if(i%6===0||i===last)r.render(w);
    }

    check(!ink.some(s=>cueValues.test(s)),'caption');
    const view=document.createElement('canvas');view.width=864;view.height=Math.round(864*r.canvas.height/r.canvas.width);
    const g=view.getContext('2d');
    g.drawImage(r.canvas,0,0,view.width,view.height);
    if(r.pixelScale<1)g.drawImage(r.overlay,0,0,view.width,view.height);
    return {image:view.toDataURL('image/jpeg',.9)};
  }
  const reader=Object.create(r);let original;
  for(let j=0;j<4;j++)cam.render(focus,span);
  for(let i=0;i<204;i++){
    const restore=seedGlobalRandom(43191+i);
    try{
      stage(i);w.update(dt);if(i%3)continue;

      const tile=cam.render(focus,span);
      const c=tile.getContext('2d'),fill=c.fillText.bind(c);
      c.fillText=(s,...a)=>{ink.push(String(s));fill(s,...a);};
      const left=focus.x-span/2,top=focus.y-span*5/16;
      Object.assign(reader,{ctx:c,canvas:tile,cam:{x:left,y:top},baseZoom:480/span,couchStretch:1,pixelScale:1,frameFx:r.frameFx,
        uiW:800,uiH:500,uiToCss:1,hudSlotRects:[],labels:[]});
      if(lesson||seal){
        c.save();
        if(seal){c.translate(-20,-297);c.scale(1.18,1.18);}else c.scale(.6,.6);
        reader.drawHudCluster(w,w.localSeat,'center',false);
        if(lesson){reader.wordView={z:800/span,ox:left,oy:top};reader.drawSceneHud(w);}
        c.restore();
      }else{
        c.save();c.scale(480/span,480/span);c.translate(-left,-top);
        r.castBars.paint(c,w,{x:left,y:top,w:span,h:span*5/8},()=>true);
        c.restore();
      }
      trace.push([i,...sample()]);
      if(i===preview)original=cam.still('Previous view',name,tile);
      const stamps=family==='multitude'?[12,27,45,60,93]:preview===174?[24,87,129,174,195]:[15,54,preview,129,174];
      if(stamps.includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
      tiles.push({tile});
    }finally{restore();}
  }
  verify();
  const pairing={trace,span},motion=cam.pack(tiles,[{label:name,seconds:preview/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,
    previousCaption:lesson?'Control symbols':'Previous readout',recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
  ctx.fillText=oldFill;
  [r.getPadActive,r.getMovementPadActive,opt.keybinds,opt.padBinds,opt.firstStepsText,opt.castValues,opt.castNameHint,opt.castMovementHint]=devices;
  delete window.cadenceHud.watch;
  [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse]=save;
  reset();
 }
}
// Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('cadencehud-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-cadencehud-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return [row.frames[frame].image,/cadencehud-(return|interrupt)/.test(id)?1:0];
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=236,h=148;
        c.width=w*3;c.height=h*Math.ceil(list.length/3);
        for(const [i,[img,kit]] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,kit?48:0,kit?37:0,kit?204:480,kit?128:300,i%3*w,Math.floor(i/3)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}