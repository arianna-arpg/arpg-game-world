// Native comparison. Stage recoverable kits and repeat the same approach
// or interruption on each side. The old painters live only in this test.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./mantle-review.cjs').entry+`
import {CLASSES as cairnClasses} from './data/classes';
import {skillToLoot as cairnLoot} from './meta/death';
import {DESCENT as cairnDive} from './packages/defs/descent';
import {mintCave as cairnMint} from './engine/worldgen';
import {memorialArt as cairnArt} from './render/vis/memorial';
import {loadAbilityArtwork as cairnLoad} from './render/abilityArtworkCache';
window.cairnReview={cairnArt,cairnLoad,cairnClasses,cairnLoot,cairnDive,cairnMint};`;
exports.buildPlugins=mode=>[{
 name:'cairn-reference',enforce:'pre',transform(code,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
  if(mode.endsWith('-before'))return {code:require('./cairn-reference.cjs')(code),map:null};
  for(const fn of ['drawMemorial','drawShaftLamp','drawControlRim']){
    const token=fn+'(';
    if(!code.includes(token))throw Error('Missing painter '+fn);
    code=code.replace(token,'(window.cairnReview?.watch??((f,...args)=>f(...args)))('+fn+',');
  }
  return {code,map:null};
 }
}];
const cases=[];
const add=(key,data)=>cases.push({id:'cairn-'+key.replaceAll('_','-'),...data});
const roster=Array.from(require('node:fs').readFileSync(require.resolve('../src/data/classes.ts'),'utf8').matchAll(/^    id: '([a-z_]+)', name:/gm),m=>m[1]);
for(const mode of ['return','interrupt'])for(const cls of roster)add(mode+'-'+cls,{mode,cls,total:roster.length});
const points=['east','south-east','south','south-west','west','north-west','north','north-east'];
for(const [ix,direction] of points.entries())add('hoist-'+direction,{mode:'cross',direction,ix});
for(const [mode,ix] of [['come-home',4],['circle',6],['lantern',7],['dim',2],['glance',1],['pass',3]])add('hoist-'+mode,{mode,ix});
const effects=['chill','frozen','stun','widdershins'];
for(const [n,effect] of effects.entries()){
  for(const mode of ['onset','dispel','refresh'])add(effect+'-'+mode,{mode,effect});
  for(const sibling of effects.slice(n+1))add(effect+'-'+sibling,{mode:'overlap',effect,sibling});
}
exports.cases=cases;
exports.inspectBatches=async(win,dir,refresh)=>{
 const ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(c=>!ids||ids.includes(c.id));
 if(!selected.length)throw Error('No matching cairn encounters');
 // Optional check with the full game HUD and normal camera. No duplicate files.
 if(process.env.CAIRN_HUD==='1'){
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
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--cairn-before'),selected,encounter);
};
async function encounter(row){
 const {id,cls,mode,ix,direction,effect,sibling,before}=row;
 const {makeSimWorld,makeSkillInstance,SKILLS,seedGlobalRandom}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const {cairnClasses,cairnLoot,cairnDive,cairnMint}=window.cairnReview;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d');
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse];
 const reset=seedGlobalRandom(39671),dt=1/60,oldFill=ctx.fillText;
 try{
  const w=makeSimWorld('warrior',31671),p=w.player;
  w.clientActionHook=()=>{};w.meta.xpNeeded=1e7;
  let focus,span,name,note,subject,stage=()=>{},verify=()=>{},sample=()=>[],seen=0;
  const trace=[],frames=[],tiles=[],ink=[],sites=[];
  const site=line=>sites.push({file:'src/render/renderer.ts',line});
  const watch=(c,f,...args)=>{
    const x=cls?Math.round(r.toScreen(f.pos).x)-54:0,y=cls?Math.round(r.toScreen(f.pos).y)-88:0;
    const image=()=>c.getImageData(x,y,cls?108:c.canvas.width,cls?120:c.canvas.height).data;
    const a=image();f.paint(...args);const b=image();
    for(let j=0,n=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>45&&++n>36){seen++;break;}
  };
  window.cairnReview.watch=(paint,c,...rest)=>watch(c,{pos:subject?.pos,paint},c,...rest);
  if(cls||effect){
    w.loadZone('crossroads');w.actors=[p];w.encounters=[];w.exits=[];w.zone.objective={kind:'none'};
    w.nextBearingAt=w.classClaimNextAt=Infinity;
    const at=clearing(w,p,145,[],300);check(at,'no clearing');p.pos={...at};
    if(cls){
      const {cairnArt,cairnLoad}=window.cairnReview;
      if(!before)check(await cairnLoad(cairnArt(cls)),'missing painting');
      const def=cairnClasses.find(c=>c.id===cls);check(def&&row.total===cairnClasses.length,'class list drift');
      const pos={x:at.x-90,y:at.y+18},rec={schema:1,mapX:w.zone.map.x,mapY:w.zone.map.y,pos,zoneId:w.zone.id,owner:'p0',
        timestamp:1,classId:cls,charLevel:23,zoneName:w.zone.name,loot:{items:[cairnLoot(makeSkillInstance(SKILLS.fireball,2))]}};
      const ring=w.corpseRecords();ring.push(rec);w.spawnPlayerCorpses(w.zone);
      const m=subject=w.playerCorpses.find(c=>c.recordIndex===ring.length-1);
      check(m,'missing prior kit');
      const stop=mode==='interrupt';
      name=def.name+' · '+(stop?'leaving the memorial':'recovering the kit');
      note=stop?'The light climbs with the dwell. Walking away closes the memorial and leaves the kit intact.':'The class portrait lifts between two candles as the clasp opens. Only the real drop empties the memorial.';
      site(8026);site(8029);
      span=224;focus={x:m.pos.x+37,y:m.pos.y-15};
      let peak=0;
      stage=i=>{
        const a=Math.max(0,Math.min(1,(i-18)/56)),b=stop?Math.max(0,Math.min(1,(i-72)/36)):0;
        p.pos.x=m.pos.x+142-78*a+78*b;p.pos.y=m.pos.y-18;
        peak=Math.max(m.dwell,peak);
      };
      sample=()=>[p.pos.x,p.pos.y,m.dwell,m.reclaimed,rec.loot.items.length];
      verify=()=>{
        check(peak>.46,'did not dwell '+peak);
        check(m.reclaimed===!stop&&rec.loot.items.length===(stop?1:0),'invalid result '+peak);
        check(w.drops.filter(d=>d.item.kind==='skill'&&d.item.inst.def.id==='fireball'&&d.item.inst.level===2).length===(stop?0:1),'drop mismatch');
        check(ink.includes('Fallen '+cls)===before,'former class label');
        if(!before&&stop){
          r.padAim={x:m.pos.x,y:m.pos.y,lockId:null};
          const old=r.labels.length;r.drawPlayerCorpses(w);
          check(r.labels.slice(old).some(l=>l.text.includes(def.name)&&l.text.includes('23')),'missing inspection');r.labels.length=old;
        }
      };
    }else{
      const names={chill:'Chill',frozen:'Frozen',stun:'Stun',widdershins:'Widdershins'};
      name=names[effect]+' · '+(sibling?names[sibling]:{onset:'natural expiry',refresh:'renewal',dispel:'cut short'}[mode]);
      note=({chill:'Fern ice spreads in from the corners.',frozen:'Heavy facets lock together at the rim.',stun:'A broken orbit of gold sparks reels across the upper edge.',widdershins:'Teal currents turn against the clock.'})[effect];
      note+=sibling?' Watch each layer clear on its own clock.':' The center stays open for the fight.';
      for(const line of new Set([effect,sibling].filter(Boolean).map(e=>e==='stun'?2687:e==='widdershins'?0:2645)))if(line)site(line);
      focus={x:p.pos.x,y:p.pos.y};span=330;
      const impose=(key,left)=>{
        p.applyStatus(key,0,1,'Vigil');
        const worn=p.statuses.find(v=>v.id===key);check(worn,'no '+key);worn.remaining=left;
      };
      stage=i=>{
        if(i===21)impose(effect,mode==='refresh'?1.16:1.89);
        if(i===54&&sibling)impose(sibling,1.86);
        if(i===78&&mode==='dispel')p.statuses=p.statuses.filter(q=>q.id!==effect);
        if(i===81&&mode==='refresh')impose(effect,1.44);
      };
      sample=()=>p.statuses.map(s=>[s.id,s.remaining]);
      verify=()=>{
        check(!p.statuses.some(s=>s.id===effect||s.id===sibling),'still active');
        if(effect!=='widdershins')check((ink.includes('❄')||ink.includes('★'))===before,'legacy glyph');
      };
    }
  }else{
    p.level=28;check(w.devMintTileset('meadow',0,19,{seed:53831}),'terrain');w.update(dt);
    const overlay={seed:33451,gate:()=>({active:true,pressure:1,ignitionMul:1,share:1,severityMul:1,concurrencyMul:1})};
    const df=w.sim.descentField??(w.sim.descentField=cairnDive.world.overlay(overlay));
    df.delverAllowed=()=>true;df.delverChanceNow=()=>1;
    const surface=w.zone,cave=cairnMint(surface,33459,'cave_review_shaft');cave.objective={kind:'clear'};cave.noDeeper=false;w.caveMap[cave.id]=cave;
    w.caveReturn={zoneId:surface.id,pos:{...p.pos}};w.loadZone(cave.id,surface.id);check(w.descentSite,'no delver');
    w.descend();check(w.descentRun,'no shaft');const origin=w.descentRun.origin;
    w.descentRun.haul.coarse=23;p.invulnerable=true;w.descentSpawnTimer=100;
    w.flashes=[];w.actors=[p];w.encounters=[];w.doodads=w.doodads.filter(d=>d.kind==='descent_platform');
    const label=direction??({'come-home':'lift in sight',circle:'around the shaft',lantern:'a fresh lamp',dim:'failing light',glance:'briefly in sight',pass:'past the shaft'})[mode];
    name='Descent · '+label;note='The hoist points to the climb out. The cage rises on its cable and the flame follows the actual light reserve.';
    site(1813);span=480;
    const rate=df.surge().lightMax;
    stage=i=>{
      const u=i/203,a=ix*Math.PI/4+(mode==='circle'?u*2*Math.PI:0);
      const d=mode==='cross'?48+u*445:mode==='come-home'?480-440*u:mode==='pass'?480-960*u:
         mode==='glance'?330-180*Math.sin(Math.PI*u):420;
      p.pos={x:origin.x-d*Math.cos(a),y:origin.y-d*Math.sin(a)};
      focus={...p.pos};
      if(mode==='dim'||mode==='lantern')p.survival.set('light',rate*(mode==='dim'?.92-u*.84:.14+u*.85));
    };
    stage(0);sample=()=>[p.pos.x,p.pos.y,w.descentRun.depth,w.descentView().lightFrac];
    verify=()=>{
      check(ink.includes('shaft')===before,'shaft label');
      check(ink.some(v=>v.startsWith('Depth ')&&v.includes('23')),'lost depth or haul');
    };
  }
  const cam=camera(w,r,before,480,300,true);
  r.padAim=null;r.hudMouse={x:-999,y:-999};r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
  ctx.fillText=function(v,...a){ink.push(String(v));return oldFill.call(this,v,...a);};
  if(row.hud){
    await Promise.all(p.skills.filter(Boolean).map(s=>window.retinueReview.warm(s.def.id)));
    r.worldOnly=false;r.directorCinematic=false;r.setBaseZoom(save[5]);r.directorFocus=null;
    const last=cls||effect?81:198;
    for(let i=0;i<=last;i++){
      stage(i);w.update(dt);
      if(i%6===0||i===last)r.render(w);
    }
    check(seen>0,'no native cue in full HUD');
    check(!ink.some(s=>/^Fallen |^shaft$|^❄$|^★$/.test(s)),'caption leaked');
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
      if(!cls){
        const c=tile.getContext('2d'),fill=c.fillText.bind(c);
        c.fillText=(s,...a)=>{ink.push(String(s));fill(s,...a);};
        Object.assign(reader,{ctx:c,canvas:tile,cam:{x:focus.x-span/2,y:focus.y-span*5/16},baseZoom:480/span,couchStretch:1,pixelScale:1,frameFx:r.frameFx});
        if(effect)reader.drawStatusFx(w);else reader.drawDarknessHud(w);
      }
      trace.push([i,...sample()]);
      if(i===(mode==='cross'?153:81))original=cam.still('Previous view',name,tile);
      if((cls?[12,54,81,117,174]:effect?[18,36,75,126,192]:[18,63,108,153,195]).includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
      tiles.push({tile});
    }finally{restore();}
  }
  verify();
  check(before||seen>=10,'unverified painter '+seen);
  const pairing={trace,span},motion=cam.pack(tiles,[{label:name,seconds:1.35}]);
  if(before)return {id,paired:true,pairing,motion,original};
  return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:mode==='cross'?3:2,
    previousCaption:cls?'Fallen class':effect?'Control overlay':'Shaft pointer',recordedAt:sites,archiveSites:sites,archiveOwner:sites.length?id:undefined};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
  ctx.fillText=oldFill;delete window.cairnReview.watch;
  [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse]=save;
  reset();
 }
}
// Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('cairn-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-cairn-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      if(frame<0){
        const catalog=await import('../site/assets/class-art.js');
        const tiles=roster.map(cls=>[cls,'data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'../site',catalog.CLASS_ART[cls].src.split('?')[0])).toString('base64')]);
        async function faces(tiles){
          const c=document.createElement('canvas'),g=c.getContext('2d');c.width=7*124;c.height=6*140;
          for(const [i,[name,img]] of tiles.entries()){
            const pic=new Image();pic.src=img;await pic.decode();
            const x=i%7*124,y=Math.floor(i/7)*140;
            const d=Math.min(pic.width,pic.height);g.drawImage(pic,(pic.width-d)/2,(pic.height-d)/2,d,d,x,y,122,122);g.fillStyle='white';g.fillText(name,x,y+134);
          }
          return c.toDataURL('image/jpeg',.9);
        }
        console.log(await win.webContents.executeJavaScript('('+faces.toString()+')('+JSON.stringify(tiles)+')'));return;
      }
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return [row.frames[frame].image,/cairn-(return|interrupt)/.test(id)?1:0];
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