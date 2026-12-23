// Seeded native scenes. Only the reference build restores the retired
// captions. Both sides run the same director, camera and progress inputs.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./cairn-review.cjs').entry+`
import {sceneBegin as wakeBegin,sceneNoteCast as wakeCast} from './engine/scenes';
import {MU_CFG as wakeCfg} from './data/mu';
window.wakewardReview={wakeBegin,wakeCast,wakeCfg};`;
const oldMemorial="  private drawPlayerCorpses(world: World): void {\n    if(!world.playerCorpses.length)return;\n    const aim=this.padAim??(this.hudMouse.x>=0?this.toWorld(this.hudMouse):null);\n    for(const c of world.playerCorpses){\n      if(!this.companionCuePointVisible(c.pos,c.tier??world.spoilStoryAt(c.pos),world))continue;\n      const progress=this.memorialRings.find(r=>r.pos.x===c.pos.x&&r.pos.y===c.pos.y)?.frac??0;\n      drawMemorial(this.ctx,c,world.time,!!this.quietHud?.matches,progress);\n      if(c.reclaimed)continue;\n      const near=(p:Vec2)=>Math.hypot(p.x-c.pos.x,p.y-c.pos.y+14)<VIS_CFG.memorial.inspect;\n      if(aim&&near(aim)||this.couchAims.some(near)||inspectionGestureHeld())\n        this.queueLabelAt(c,c.pos,c.pos.x,c.pos.y-56,memorialName({...c,who:{...c.who,charName:undefined}}),'#f1d293');\n    }\n  }";
exports.buildPlugins=mode=>[{
 name:'wakeward-reference',enforce:'pre',transform(code,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts')||!mode.endsWith('-before'))return;
  const removed=code.match(/    \/\/ Wakeward (?:world|HUD)[\s\S]*?    \/\/ Wakeward end/g);
  if(removed?.length!==2||!code.includes('private drawPlayerCorpses'))throw Error('Reference anchors changed');
  for(const block of removed)code=code.replace(block,'');
  return {code:code.replace(/  private drawPlayerCorpses\([\s\S]*?\n  \}/,oldMemorial),map:null};
 }
}];
const cases=[];
const add=(key,data)=>cases.push({id:'wakeward-'+key.replaceAll('_','-'),...data});
const roster=Array.from(require('node:fs').readFileSync(require.resolve('../src/data/classes.ts'),'utf8').matchAll(/^    id: '([a-z_]+)', name:/gm),m=>m[1]);

for(const mode of ['names','overlap','inspect','guest','recover','old','near','mixed'])add('memorial-'+mode,{family:'kit',mode});
for(const faction of ['goblin','undead','beastkin','demon','carven','chitin','gnoll']){
  for(const mode of ['scout','start','mid','break'])add(faction+'-'+mode,{family:'journey',faction,mode});
}
for(const controls of ['keys','pad','arrows','southpaw'])for(const mode of ['walk','strike'])
 add(controls+'-'+mode,{family:'lesson',mode,controls});
for(const mode of ['faint','withdraw','veteran','approach','rearm'])add('mu-'+mode,{family:'mu',mode});
for(const mode of ['veiled','pending'])for(let ix=0;ix<6;ix++)add('mu-'+mode+'-'+(ix+1),{family:'mu',mode,ix});
for(const cls of roster)add('mu-'+cls,{family:'mu',mode:'awake',cls,total:roster.length});
exports.cases=cases;
exports.inspectBatches=async(win,dir,refresh)=>{
 const ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(c=>!ids||ids.includes(c.id));
 if(!selected.length)throw Error('No matching wakeward encounters');
 // Optional check with the full game HUD and normal camera. No duplicate files.
 if(process.env.WAKEWARD_HUD==='1'){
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
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--wakeward-before'),selected,encounter);
};
async function encounter(row){
 const {id,cls,mode,ix,before,family,faction,controls}=row;
 const {makeSimWorld,makeSkillInstance,SKILLS,seedGlobalRandom}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const {cairnClasses,cairnLoot}=window.cairnReview;
 const {wakeBegin,wakeCast,wakeCfg}=window.wakewardReview;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d');
 const devices=[r.getPadActive,r.getMovementPadActive,opt.keybinds,opt.padBinds,opt.firstStepsText];
 opt.firstStepsText=false;
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse];
 const reset=seedGlobalRandom(39671),dt=1/60,oldFill=ctx.fillText;
 try{
  const w=makeSimWorld('warrior',31671),p=w.player;
  w.clientActionHook=()=>{};w.meta.xpNeeded=1e7;
  let focus,span,name,note,stage=()=>{},verify=()=>{},sample=()=>[],seen=0;
  const trace=[],frames=[],tiles=[],ink=[],sites=[];
  const site=line=>sites.push({file:'src/render/renderer.ts',line});

  const kit=family==='kit',mu=family==='mu',lesson=family==='lesson',scout=mode==='scout';
  const oldLines=new Set();
  let aim=null,preview=81;
  const smooth=x=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a);};
  if(kit){
    w.loadZone('crossroads');w.actors=[p];w.encounters=[];w.exits=[];w.zone.objective={kind:'none'};
    w.nextBearingAt=w.classClaimNextAt=Infinity;
    const at=clearing(w,p,145,[],300);check(at,'no clearing');
    const ring=w.corpseRecords(),n=['recover','old','inspect'].includes(mode)?1:mode==='overlap'?3:2;
    const names=['Isolde','Rowan','Maud'];
    const gap=mode==='overlap'?0:mode==='near'?41:124;
    const records=[];
    for(let i=0;i<n;i++){
      const classId=mode==='mixed'&&i?'warrior':'necromancer';
      check(await window.cairnReview.cairnLoad(window.cairnReview.cairnArt(classId)),'missing portrait');
      const rec={schema:1,mapX:w.zone.map.x,mapY:w.zone.map.y,pos:{x:at.x+(i-(n-1)/2)*gap,y:at.y+(mode==='near'?i*20:0)},
        zoneId:w.zone.id,owner:'p0',timestamp:i+1,classId,charName:mode==='old'?undefined:names[i],
        charLevel:23+i,zoneName:w.zone.name,loot:{items:[cairnLoot(makeSkillInstance(SKILLS.fireball,2))]}};
      records.push(rec);ring.push(rec);
    }
    w.spawnPlayerCorpses(w.zone);check(w.playerCorpses.length===n,'missing memorials '+w.playerCorpses.length);
    const m=w.playerCorpses[0];
    span=n===1?286:410;focus={x:at.x+(n===1?38:0),y:at.y+(n===1?-6:25)};
    name='Memorial · '+({names:'two Necromancers',overlap:'three names at one cairn',inspect:'inspect Isolde',guest:'aim at Rowan',recover:'Isolde’s kit returns',old:'an earlier life without a name',near:'neighboring inscriptions',mixed:'two callings'})[mode];
    note=mode==='old'?'Older records keep their class and level on inspection. No name is invented.':
      'The name belongs to the fallen character. '+(mode==='recover'?'It leaves with the portrait when the kit is recovered.':'Aim at the portrait for class and level.');
    site(8029);
    stage=i=>{
      p.pos={x:at.x+(n===1?139-((mode==='recover')?76:5)*smooth((i-12)/60):0),y:at.y+(n===1?-12:136)};
      aim=['inspect','old','guest','near'].includes(mode)&&i>=51&&i<162?w.playerCorpses[n-1].pos:null;
    };
    sample=()=>[p.pos.x,p.pos.y,m.dwell,m.reclaimed,records[0].loot.items.length];
    verify=()=>{
      check(m.reclaimed===(mode==='recover'),'reclaim state');
      for(const d of records)if(d.charName)check(ink.some(s=>s.includes(d.charName))===!before,'name '+d.charName+' '+[...new Set(ink)].slice(-4));
      if(mode==='recover'&&!before)check(!r.labels.some(l=>l.text==='Isolde'),'retired name stayed on screen');
      if(mode==='old')check(ink.some(s=>s.includes('Lv 23'))&&!ink.some(s=>s.includes('Isolde')),'legacy inspect');
    };
  }else if(mu){
    w.account.ledger.prologue_lived=1;
    w.account.unlockedSlots.clear();
    const list=cairnClasses.map(c=>c.id);
    w.account.unlockedClasses=new Set(mode==='veiled'?list.slice(0,12):mode==='pending'?list.slice(0,9):
      [cls??list[0],...list.filter(v=>v!==cls)].slice(0,3));
    w.account.pendingClassUnlocks=new Set(mode==='pending'?list.slice(3,9):[]);
    if(mode==='veteran')w.account.runRecords=Array.from({length:wakeCfg.promptRuns},()=>({}));
    check(wakeBegin(w,'mu'),'Mu start');
    for(let i=0;i<20;i++)w.update(dt);
    const sc=w.scene,st=sc.state;
    const rank=mode==='faint'?'faint':mode==='veiled'||mode==='pending'?'veiled':'awake';
    const rowApp=st.apps.filter(a=>a.rank===rank&&(!cls||a.classId===cls))[ix??0];
    check(rowApp,'no '+rank+' '+st.apps.map(a=>a.classId+' '+a.rank));
    const v=w.actorById(rowApp.id);
    const reason=rank==='veiled'?mode==='pending'?wakeCfg.pendingLine:wakeCfg.veiledLine:rank==='faint'?wakeCfg.faintLine:null;
    check(!cls||row.total===list.length,'class list drift');
    name='Mu · '+(mode==='awake'?v.name+' answers':reason&&rank==='veiled'?v.name+(mode==='pending'?' awaits the Vault':' outside this waking'):
      ({withdraw:'leaving the light',rearm:'returning to the same vessel',veteran:'a familiar waking',approach:'the invitation',faint:'an empty cowl'})[mode]);
    note=reason?(mode==='pending'?'A gold key remains when the veil parts.':mode==='veiled'?'The folds seal shut and leave a closed shroud.':'The hem of the empty hood dissolves into mist.'):'Open hands draw the wisp in. Light rises along the vessel only while the spirit is still. Stepping away clears the link.';
    site(2206);site(2208);
    const a=Math.atan2(p.pos.y-v.pos.y,p.pos.x-v.pos.x);
    focus={x:v.pos.x+Math.cos(a)*38,y:v.pos.y+Math.sin(a)*38-9};span=368;
    let answers=0,near=0,peak=0;
    stage=i=>{
      const enter=smooth((i-16)/49),leave=smooth((i-69)/31),back=mode==='rearm'?smooth((i-111)/31):0;
      const amount=mode==='approach'?enter*.32:enter-(['withdraw','rearm'].includes(mode)?leave-back:0);
      const d=v.radius+wakeCfg.dwell.radius+26-65*amount;
      p.pos={x:v.pos.x+Math.cos(a)*d,y:v.pos.y+Math.sin(a)*d};
    };
    sample=()=>{
      if(st.engagedId===v.id)near++;
      if(reason&&sc.prompt===reason)answers++;
      peak=Math.max(peak,rowApp.t);
      return [st.engagedId===v.id,rowApp.t,sc.prompt,st.classReq??null,rowApp.noted];
    };
    verify=()=>{
      if(reason)check(answers>10&&v.vesselAnswer?.pending===(rank==='veiled'?mode==='pending':undefined),'wrong refusal '+answers);
      else if(mode==='approach')check(!near&&sc.prompt===wakeCfg.prompt,'approach');
      else if(mode==='withdraw')check(!rowApp.t&&!st.classReq&&peak>0,'step out');
      else check(st.classReq===rowApp.classId&&near>10,'request '+st.classReq);
      if(mode==='veteran')check(!trace.some(a=>a[3]),'unwanted hint');
    };
  }else{
    w.account.ledger['tutorial_faction:'+(faction??'goblin')]=1;
    check(wakeBegin(w,'prologue'),'prologue');
    const sc=w.scene;
    sc.stageIx=sc.def.stages.findIndex(s=>s.kind===(lesson?'drill':scout?'clash':'assault'));
    sc.begun=false;sc.fadeTarget=0;w.screenFade=0;p.invulnerable=true;
    w.update(dt);const spec=sc.def.stages[sc.stageIx],st=sc.state;
    const start={...p.pos};
    focus={...p.pos};span=450;
    if(lesson){
      const pad=controls==='pad'||controls==='southpaw';
      r.getPadActive=r.getMovementPadActive=()=>pad;
      if(controls==='arrows')opt.keybinds={...opt.keybinds,moveUp:'arrowup',moveDown:'arrowdown',moveLeft:'arrowleft',moveRight:'arrowright'};
      if(controls==='southpaw')opt.padBinds={...opt.padBinds,skillSlot0:opt.padBinds.skillSlot1};
      await Promise.all(p.skills.filter(Boolean).map(s=>window.retinueReview.warm(s.def.id)));
      name='First steps · '+controls+' · '+(mode==='strike'?'strike':'move');
      note='The equipped controls follow the current input. Steps light with distance. Cuts count deliberate Art presses.';
      site(2206);site(2208);span=515;
      const strike=mode==='strike';
      st.acc=strike?426:0;
      stage=i=>{
        if(st.goalIx===0)p.pos.x+=strike?2:2.77;
        if(strike&&[54,84,114,144,174].includes(i))wakeCast(w);
        focus.x=p.pos.x;focus.y=p.pos.y+27;
      };
      verify=()=>check(st.goalIx===(strike?2:1),'lesson progress '+st.goalIx);
    }else{
      const title=faction[0].toUpperCase()+faction.slice(1);
      if(scout){
        const v=w.actorById(st.ids[0]);check(v,'first enemy');
        name=title+' · '+v.name+' on the road';
        note='Blades mark the first target and close as it falls.';
        site(2208);
        span=552;
        stage=i=>{
          // Walk toward the scout rather than leaving both subjects on the crop boundary.
          if(i<130){
            const angle=Math.atan2(v.pos.y-p.pos.y,v.pos.x-p.pos.x);
            if(Math.hypot(v.pos.y-p.pos.y,v.pos.x-p.pos.x)>74){
              p.pos.x+=Math.cos(angle)*2.4;p.pos.y+=Math.sin(angle)*2.4;
            }
          }
          if(i===142){v.life=0;v.dead=true;}
          focus.x=(p.pos.x+v.pos.x)/2;focus.y=(p.pos.y+v.pos.y)/2;
          span=Math.max(288,552-264*smooth(i/122));
        };
        verify=()=>check(st.clearedAt!=null,'scout');
      }else{
        const goal=spec.objective,road=goal.progress.kind==='road';
        const end=mode==='break';
        name=title+' · '+(end?'the commander intervenes':mode==='start'?goal.label:road?'off the road':'the long watch');
        note=end?'A pair of slashes cuts the progress short when the commander arrives.':road?'Follow the footprints toward the landmark. The bearing turns back toward the road when you stray.':'The watch fills with time survived. The final segment remains open.';
        site(2425);site(2436);
        if(mode!=='start'){
          const frac=end?goal.interruptAt-(road?235:1.5)/goal.progress.amount:.48;
          if(road)st.distance=frac*goal.progress.amount;
          else sc.stageT=frac*goal.progress.amount;
        }
        stage=i=>{
          if(road&&sc.road){
            const ax=sc.road.axis,perp={x:-ax.y,y:ax.x};
            const along=Math.min(i,end?108:200)*2.67;
            const across=mode==='mid'?107*(smooth(i/54)-smooth((i-112)/47)):0;
            p.pos.x=start.x+ax.x*along+perp.x*across;
            p.pos.y=start.y+ax.y*along+perp.y*across;
          }
          focus.x=p.pos.x;focus.y=p.pos.y;
        };
        if(end)preview=144;
        verify=()=>{
          check(!!sc.interruptedObjective===end,'interruption '+JSON.stringify(sc.bar));
          if(end)check(sc.bar.frac<=goal.interruptAt&&sc.bar.frac>0,'wrong interruption');
          if(road&&mode==='mid')check(trace[32][2]>trace[23][2],'off-road directional credit');
        };
      }
    }
    sample=()=>[sc.stageIx,sc.bar?.frac??null,sc.prompt,sc.casts,focus.x,focus.y,span];
  }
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
      stage(i);r.padAim=aim;w.update(dt);
      if(i%6===0||i===last)r.render(w);
    }

    check(!ink.some(s=>/^Keep moving|^Something in the grass|^Put it down/.test(s)),'caption');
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
      stage(i);r.padAim=aim;w.update(dt);if(i%3)continue;
      if(w.scene?.prompt)oldLines.add(r.resolveText(w.scene.prompt));
      if(w.scene?.barAt==='top'&&w.scene.bar)oldLines.add(w.scene.bar.label);
      const tile=cam.render(focus,span);
      if(kit)check(r.labels.filter(l=>w.playerCorpses.includes(l.key)).length<=w.playerCorpses.length,'stale name');

      const c=tile.getContext('2d'),fill=c.fillText.bind(c);
      c.fillText=(s,...a)=>{ink.push(String(s));fill(s,...a);};
      const left=focus.x-span/2,top=focus.y-span*5/16;
      Object.assign(reader,{ctx:c,canvas:tile,cam:{x:left,y:top},baseZoom:480/span,couchStretch:1,pixelScale:1,frameFx:r.frameFx,
        wordView:{z:800/span,ox:left,oy:top},uiW:lesson?800:480,uiH:lesson?500:300,uiToCss:1,hudSlotRects:[],labels:r.labels.filter(l=>kit?w.playerCorpses.includes(l.key):mu)});
      const pixels=()=>c.getImageData(0,0,480,300).data;
      const changed=(a,b)=>{
        for(let j=0,n=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>45&&++n>20)return true;
        return false;
      };
      c.save();c.scale(480/span,480/span);c.translate(-left,-top);
      const a=kit?pixels():null;
      if(kit||mu)reader.drawLabels(w);
      const b=a??pixels();
      reader.drawSceneHeroHud(w);
      c.restore();
      if(lesson){
        c.save();c.scale(.6,.6);
        reader.drawHudCluster(w,w.localSeat,'center',false);
        c.restore();
      }
      const d=lesson?pixels():b;
      c.save();if(lesson)c.scale(.6,.6);reader.drawSceneHud(w);c.restore();
      if(changed(d,pixels()))seen++;
      trace.push([i,...sample()]);
      if(i===preview)original=cam.still('Previous view',name,tile);
      if([18,54,preview,preview===144?159:123,186].includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
      tiles.push({tile});
    }finally{restore();}
  }
  verify();
  check(before||seen>=8,'unverified painter '+seen);
  check(!oldLines.size||ink.some(s=>oldLines.has(s))===before,'caption state '+[...oldLines]+' / '+[...new Set(ink)].slice(-6));
  const pairing={trace,span},motion=cam.pack(tiles,[{label:name,seconds:preview/60}]);
  if(before)return {id,paired:true,pairing,motion,original};
  return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,
    previousCaption:kit?'Earlier memorial':'Earlier guidance',recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
  ctx.fillText=oldFill;
  [r.getPadActive,r.getMovementPadActive,opt.keybinds,opt.padBinds,opt.firstStepsText]=devices;
  [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse]=save;
  reset();
 }
}
// Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('wakeward-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-wakeward-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return [row.frames[frame].image,/wakeward-(return|interrupt)/.test(id)?1:0];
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