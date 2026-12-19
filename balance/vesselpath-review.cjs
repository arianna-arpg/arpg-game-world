// Paired encounters. The reference build restores the former First Steps
// seat and the two text calls from main (8672d736). Same simulation both ways.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./cadencehud-review.cjs').entry;
exports.buildPlugins=mode=>[{
 name:'vesselpath-reference',enforce:'pre',transform(code,id){
   const f=id.split('?')[0].replaceAll('\\','/').split('/src/')[1];
   if(!f)return;
   const before=mode.endsWith('-before');
   code=code.replaceAll('\r\n','\n');
   const swap=(from,to)=>{
     const next=code.replace(from,()=>to);
     if(next===code)throw Error('Changed reference '+f+' '+from);
     code=next;
   };
   if(f==='render/renderer.ts'){
     if(before){
       swap(/        const hero = world\.localSeat\.actor;\n        \/\/ Use the same shaken[\s\S]+?const y = .*? \+ 12;/,"        const slot = this.hudSlotRects.find(a => a.seatId === world.localSeat.id && a.slot === 0);\n        const x = slot ? (slot.x + slot.w/2)/this.uiToCss : this.uiW/2;\n        const y = slot ? slot.y/this.uiToCss : this.uiH-76;");
       swap('const answer = leydenAnswer(p,world.time);','const answer = undefined;');
     }else swap('drawLeydenAnswer(ctx,','window.vesselWatch(drawLeydenAnswer,ctx,');
   }else if(f==='render/vis/muGuide.ts'){
     swap('this.guests.draw(c,w,st,quiet);',before?'':'window.vesselWatch(this.guests.draw.bind(this.guests),c,w,st,quiet);');
   }else if(before&&f==='engine/scenes.ts'){
     swap(/          guest\.guestVessel = .*?\n          void rand.*?drift/,'          w.text(vec(guest.pos.x, guest.pos.y - guest.radius - 18), cls.name, cls.color, 13);');
   }else if(before&&f==='engine/world.ts'){
     swap(/        if \(caster\.kind === 'player' && \(seq\.opening \|\| paidCharges\)\) \{[\s\S]*?\n        \}/,
       "        if(seq.opening>0 && caster.kind==='player')this.text(vec(caster.pos.x,caster.pos.y-caster.radius-20),complete?'Charged':paidCharges?'Reserve charge':'Base strike',complete?leydenElementColor(seq.element):'#dfb7a0',13);");
   }else if(before&&f==='data/scenes.ts'){
     swap('Move your character.','Keep moving to fill the footprints.');
     swap('Keep walking in any direction.','Walk in any direction. Every step counts.');
     swap('Press the button once for each strike.','Aim anywhere. Press once per strike.');
   }else if(before&&f==='render/vis/sceneGuide.ts'){
     swap(/    \/\/ The controls sit at the hero[\s\S]*?(?=    const draw=)/,'    const top=y-44;\n');
     swap('Math.min(width-half-6,anchor)','Math.min(width-half-6,strike?x:width/2)');
     swap('top+(strike||!keys?46:62)','top-(strike?31:39)');
     swap(/      pose\(c,anchor,top[\s\S]*?(?=      panel\(c,\[-w,0)/,
       "      pose(c,Math.min(width-w,Math.max(w,strike?x:width/2)),top+(quiet?0:6*(1-alpha)),0,alpha);\n      c.lineCap=c.lineJoin='round';\n");
     swap('        const count=Math.min(8,s.goals[step].amount);','        panel(c,[-5,15,0,21,5,15],gold,night);\n        const count=Math.min(8,s.goals[step].amount);');
   }else return;
   return {code,map:null};
 }
}];
const cases=[];
const add=(key,data)=>cases.push({id:'vesselpath-'+key.replaceAll('_','-'),...data});
for(const controls of ['keys','pad','arrows','southpaw'])for(const mode of ['walk','pause','strike','reminder'])
  add(controls+'-'+mode,{family:'lesson',mode,controls});
for(const art of ['capacitor_rebound','leyden_needle'])for(const element of ['lightning','cold','fire','physical','chaos'])
 for(const mode of ['charged','base','reserve','ten'])add(art+'-'+element+'-'+mode,{family:'combo',art,element,mode});
const roster=require('./wakeward-review.cjs').cases.filter(r=>r.cls).map(r=>r.cls);
for(const cls of roster)add('guest-'+cls,{family:'guest',mode:'attune',cls,total:roster.length});
for(const mode of ['withdraw','return','shared','separate','host'])add('guest-'+mode,{family:'guest',mode,cls:'warrior',total:roster.length});
exports.cases=cases;
exports.inspectBatches=async(win,dir,refresh)=>{
 const ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(c=>!ids||ids.includes(c.id));
 if(!selected.length)throw Error('No matching vesselpath encounters');
 // Optional check with the full game HUD and normal camera. No duplicate files.
 if(process.env.VESSELPATH_HUD==='1'){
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
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--vesselpath-before'),selected,encounter);
};
async function encounter(row){
 const {id,art,mode,before,family,controls,cls,element}=row;
 const {makeSimWorld,makeSkillInstance,SKILLS,seedGlobalRandom}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const {cadenceSupports,cadenceFits}=window.cadenceHud;
 const {wakeBegin,wakeCast,wakeCfg}=window.wakewardReview;
 const {cairnClasses}=window.cairnReview;
 const {MantleIdle}=window.mantleReview;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d');
 const devices=[r.getPadActive,r.getMovementPadActive,opt.keybinds,opt.padBinds,opt.firstStepsText,opt.castValues,opt.castNameHint,opt.castMovementHint];
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse];
 const reset=seedGlobalRandom(39671),dt=1/60,oldFill=ctx.fillText;
 try{
  const w=makeSimWorld('warrior',31671),p=w.player;
  w.meta.xpNeeded=1e7; w.nextBearingAt=w.classClaimNextAt=Infinity;
  let focus,span,name,note,stage=()=>{},verify=()=>{},sample=()=>[],preview,caption;
  const trace=[],frames=[],tiles=[],ink=[],sites=[],seen=new Set();
  const lesson=family==='lesson',guest=family==='guest';
  const smooth=n=>{const u=Math.min(1,Math.max(0,n));return u*u*(3-2*u);};
  opt.firstStepsText=lesson;opt.castValues=opt.castNameHint=opt.castMovementHint=false;
  let checks=0;
  window.vesselWatch=(fn,c,...args)=>{
    const a=c.getImageData(0,0,c.canvas.width,c.canvas.height).data;
    fn(c,...args);
    const b=c.getImageData(0,0,c.canvas.width,c.canvas.height).data;
    for(let k=0,n=0;k<b.length;k+=4)if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>40&&++n>=8){checks++;break;}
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
    const strike=mode==='strike'||mode==='reminder',wait=mode==='pause'||mode==='reminder';
    name='First Steps · '+controls+' · '+({strike:'five strikes',walk:'walking',pause:'movement reminder',reminder:'strike reminder'})[mode];
    note='The controls follow the hero. A pause brings up a short instruction. Turn off First Steps Instructions to keep just the symbols.';
    caption='Hotbar lesson';
    preview=wait?174:96;
    st.acc=strike?426:0;
    stage=i=>{
      if(st.goalIx===0&&(!wait||i<32))p.pos.x+=strike?2:2.77;
      if(mode==='strike'&&[54,84,114,144,174].includes(i))wakeCast(w);
      focus.x=p.pos.x+36*sinTravel(i);focus.y=p.pos.y+49;
    };
    function sinTravel(i){return Math.sin(i/47);}
    sample=()=>[sc.stageIx,sc.bar?.frac??null,sc.prompt,sc.casts,focus.x,focus.y];
    verify=()=>{
      check(st.goalIx===(mode==='strike'?2:mode==='walk'||strike?1:0),'lesson state');
      check(ink.some(s=>s==='Move your character.')!==before,'instruction');
      if(wait)check(ink.includes(strike?'Press the button once for each strike.':'Keep walking in any direction.')!==before,'reminder');
    };
  }else if(guest){
    w.account.ledger.prologue_lived=1;
    w.account.unlockedSlots.clear();
    const list=cairnClasses.map(c=>c.id);
    check(row.total===list.length,'class list drift');
    w.account.unlockedClasses=new Set([cls,...list.filter(v=>v!==cls)].slice(0,3));
    w.account.pendingClassUnlocks=new Set();
    check(wakeBegin(w,'mu'),'Mu start');
    for(let i=0;i<20;i++)w.update(dt);
    const sc=w.scene,st=sc.state;
    const vessel=key=>w.actorById(st.apps.find(a=>a.rank==='awake'&&a.classId===key).id);
    const v=vessel(cls),v2=mode==='separate'?vessel([...w.account.unlockedClasses][1]):v;
    const join=guestId=>{
      const g=w.addSeat(guestId,cairnClasses.find(a=>!w.account.unlockedClasses.has(a.id)),new MantleIdle(),{startingCompanions:false});
      g.couch={pad:guestId==='guest'?1:2,side:'right'};return g;
    };
    const gs=join('guest'),second=mode==='shared'||mode==='separate'?join('other'):null;
    name='Mu · guest · '+(mode==='attune'?v.name:({withdraw:'walking away',return:'second approach',shared:'two guests, one vessel',separate:'two vessels',host:'host and guest'})[mode]);
    note='Stand still to draw a thread from an awake vessel. The strands close around the guest who takes its form. Moving breaks the thread.';
    caption=mode==='withdraw'?'Interrupted choice':cairnClasses.find(c=>c.id===cls).name;
    focus={x:(v.pos.x+v2.pos.x)/2,y:(v.pos.y+v2.pos.y)/2-4};
    span=Math.max(291,Math.abs(v.pos.x-v2.pos.x)+215,Math.abs(v.pos.y-v2.pos.y)*1.6+210);
    preview=mode==='return'?168:mode==='withdraw'?51:111;
    let peak=0;
    stage=i=>{
      const d=v.radius+wakeCfg.dwell.radius+17-39*smooth((i-6)/28)
        +(['return','withdraw'].includes(mode)?45*smooth((i-53)/22):0)-(mode==='return'?46*smooth((i-87)/20):0);
      gs.actor.pos={x:v.pos.x+d,y:v.pos.y+7};
      if(second)second.actor.pos={x:v2.pos.x-d,y:v2.pos.y-12};
      if(mode==='host')p.pos={x:v.pos.x-d,y:v.pos.y+11};
    };
    sample=()=>{
      peak=Math.max(peak,st.guestDwell?.get(gs.actor)?.t??0);
      return [gs.actor.pos,gs.meta.classDef.id,second?.meta.classDef.id??null,st.classReq??null];
    };
    verify=()=>{
      check(peak>.21,'no approach '+peak);
      check((gs.meta.classDef.id===cls)===(mode!=='withdraw'),'guest outcome '+gs.meta.classDef.id);
      if(second)check(second.meta.classDef.id===st.apps.find(r=>r.id===v2.id).classId,'other guest');
      check(Boolean(st.classReq)===(mode==='host'),'host changed');
      if(mode!=='withdraw')check(seen.has(caption)===before,'class caption '+[...seen]);
    };
  }else{
    w.loadZone('crossroads');w.actors=[p];w.encounters=[];w.zone.objective={kind:'none'};w.exits=[];
    const at=clearing(w,p,140,[],300);check(at,'clearing');
    p.pos={...at};p.invulnerable=true;
    const def=SKILLS[art],inst=makeSkillInstance({...def,requirements:undefined,manaCost:0},1,2);
    const reserve=mode==='reserve',complete=mode==='charged'||mode==='ten';
    if(reserve){
      const sup=cadenceSupports.auxiliary_jar_rack;check(cadenceFits(sup,def),'reserve');
      inst.sockets[0]={def:sup,level:1};
    }
    const slot=2,opening=mode==='ten'?10:3;
    p.skills[slot]=inst;
    const foe=w.createMonster('zombie',1,'enemy'),aim={x:at.x+54,y:at.y};
    foe.pos={...aim};foe.invulnerable=true;foe.tier=p.tier;w.actors.push(foe);
    focus={x:at.x+23,y:at.y+48};span=400;
    preview=opening===10?135:75;
    caption=complete?'Charged':reserve?'Reserve charge':'Base strike';
    name=def.name+' · '+element+' · '+(mode==='ten'?'ten charges':caption);
    note=complete?'The circuit closes as the committed charges power the strike.':reserve?'The sequence breaks. Reserve Vessel contributes one charge.':'The link breaks and the Art fires at base strength.';
    let seq,last,ends=0;
    stage=i=>{
      if(i===12){
        p.leydenCharges=opening;p.leydenHoldLeft=8;p.leydenElement=element;
        check(w.useSkill(p,inst,{...aim},true),'opening');
        seq=p.casting.leydenSequence;check(seq.opening===opening,'charges');
      }
      if(p.casting&&i>=18&&(i-18)%8===0&&!seq.closed&&seq.matched<opening){
        const edge=Array(8).fill(false);edge[!complete&&seq.matched===1?3:slot]=true;
        w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim,edge,held:edge}]]),dt);
        w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim,edge:[],held:[]}]]),dt);
      }
    };
    sample=()=>{
      if(p.leydenAnswer){last=p.leydenAnswer;ends++;}
      return [p.casting?.elapsed??null,seq?.matched??null,seq?.closed??null,p.leydenCharges,foe.life];
    };
    verify=()=>{
      check(seen.has(caption)===before,'caption '+[...seen]);
      check(seq.matched===(complete?opening:1)&&p.leydenCharges===0,'sequence '+seq.matched);
      if(!before)check(ends&&last.slot===slot&&last.committed===opening&&last.paid===(complete?opening:reserve?1:0),'outcome '+JSON.stringify(last));
    };
  }
  if(!guest)await Promise.all(p.skills.filter(Boolean).map(s=>window.retinueReview.warm(s.def.id)));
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
      stage(i);w.update(dt);for(const t of w.texts)seen.add(t.text);if(i%3)continue;

      const tile=cam.render(focus,span);
      const c=tile.getContext('2d'),fill=c.fillText.bind(c);
      c.fillText=(s,...a)=>{ink.push(String(s));fill(s,...a);};
      const left=focus.x-span/2,top=focus.y-span*5/16;
      Object.assign(reader,{ctx:c,canvas:tile,cam:{x:left,y:top},baseZoom:480/span,couchStretch:1,pixelScale:1,frameFx:r.frameFx,
        uiW:800,uiH:500,uiToCss:1,hudSlotRects:[],labels:[]});
      reader.wordView={z:800/span,ox:left,oy:top};
      if(guest){
        c.save();c.scale(480/span,480/span);c.translate(-left,-top);
        reader.labels=r.labels.slice();
        reader.drawLabels(w);
        reader.drawSceneHeroHud(w);
        if(before)reader.drawTexts(w);
        c.restore();
      }else{
        if(!lesson){
          c.save();c.scale(480/span,480/span);c.translate(-left,-top);
          if(before)reader.drawTexts(w);
          r.castBars.paint(c,w,{x:left,y:top,w:span,h:span*5/8},()=>true);
          c.restore();
        }
        c.save();c.scale(.6,.6);
        reader.drawHudCluster(w,w.localSeat,'center',false);
        if(lesson)reader.drawSceneHud(w);
        c.restore();
      }
      trace.push([i,...sample()]);
      if(i===preview)original=cam.still('Previous view',name,tile);
      if([12,Math.floor(preview/6)*3,preview,preview+15,198].includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
      tiles.push({tile});
    }finally{restore();}
  }
  verify();
  if(!lesson&&!before)check(checks>=6,'invisible cue '+checks);
  if(!lesson&&before&&mode!=='withdraw')check(ink.includes(caption),'archived caption not drawn '+caption+' '+[...new Set(ink)].slice(-10));
  const pairing={trace,span},motion=cam.pack(tiles,[{label:name,seconds:preview/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,previousCaption:caption};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
  ctx.fillText=oldFill;
  [r.getPadActive,r.getMovementPadActive,opt.keybinds,opt.padBinds,opt.firstStepsText,opt.castValues,opt.castNameHint,opt.castMovementHint]=devices;
  delete window.vesselWatch;
  [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse]=save;
  reset();
 }
}
// Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('vesselpath-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-vesselpath-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return [row.frames[frame].image,/vesselpath-(return|interrupt)/.test(id)?1:0];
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
