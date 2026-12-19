// Paired native HUD recordings, with identical gameplay traces and clocks.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./mantle-review.cjs').entry+`
import {buffWithSource as grantSource} from './engine/buffSource';
import {buffRows as liveBuffs} from './engine/buffPresentation';
import {SURVIVAL_RESOURCES as meters} from './world/regions';
window.glimmerReview={grantSource,liveBuffs,meters};`;
exports.buildPlugins=mode=>[{
 name:'glimmer-reference',enforce:'pre',transform(code,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
  if(mode.endsWith('-before'))return {code:require('./glimmer-reference.cjs')(code),map:null};
  for(const fn of ['drawSurvivalDial','drawFlowTile']){
    const token=fn+'(ctx,';
    if(!code.includes(token))throw Error('Missing painter '+fn);
    code=code.replace(token,'(window.glimmerReview?.watch??((f,...args)=>f(...args)))('+fn+',ctx,');
  }
  return {code,map:null};
 }
}];
const cases=[];
const add=(key,data)=>cases.push({id:'glimmer-'+key.replaceAll('_','-'),...data});
const course=['war_cry','frenzy','solar_litany','renew','vampiric_embrace','guardian_bond','corpse_feast','gorge_carrion',
 'quickstep','stone_skin','power_surge','galvanize','flame_wreath','moult','chaser_edge','carve','deep_carve','surgewind',
 'symbiote_skin','bone_offering','red_hour','long_cold','brood_eclipse','spearhead_phalanx','moon_severing_draw',
 'gloaming_nocturne','trinity_maelstrom','glacial_sarcophagus','astral_conjunction','world_tree_overbloom'];
const exercises={
 procession:'A blessing among Arts', double:'Two clocks meet', stagger:'A running cascade', wrap:'Across two rows',
 clock:'With seconds beside the icons', renewed:'Refreshed on the last beat', dispel:'Cut short', study:'Last glimmer of study',
 together:'Separate clocks in co-op', last:'An empty row', regain:'Lost and regained', stack:'Independent stacks'
};
for(const [mode,label] of Object.entries(exercises))add('row-'+mode,{mode,label});
const resources=['breath','light','soul','scorch'];
for(const [j,resource] of resources.entries()){
 for(const mode of ['arrive','half','critical','spent','relief','recover','guest'])add(resource+'-'+mode,{mode,resource});
 for(const second of resources.slice(j+1))add(resource+'-'+second,{resource,second,mode:'pair'});
 add(resource+'-among-four',{resource,mode:'four'});
}
for(const [index,skill] of course.entries())add('art-'+skill,{mode:'art',skill,index});
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('No matching glimmer encounters');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--glimmer-before'),selected,encounter);
};
async function encounter(row){
 const {id,skill,index,resource,second,mode,before}=row;
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const {grantSource,liveBuffs,meters}=window.glimmerReview;
 const {warm}=window.retinueReview,seed=2052,dt=1/60;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings();
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim];
 const reset=seedGlobalRandom(seed);
 try{
  const trace=[],couch=mode==='together'||mode==='guest',timers=mode==='clock'||mode==='art'&&index%4===2;
  const w=makeSimWorld('warrior',seed);w.loadZone('crossroads');
  const p=w.player,s=w.localSeat;
  w.actors=[p];w.encounters=[];w.exits=[];w.zone.objective={kind:'none'};
  w.nextBearingAt=w.classClaimNextAt=Infinity;w.meta.xpNeeded=1e8;
  const at=clearing(w,p,145,[],300);check(at,'no clearing');p.pos={...at};
  let guest;
  if(couch){
    guest=w.addSeat('glimmer-guest',s.meta.classDef,new window.mantleReview.MantleIdle());
    guest.couch={pad:1,side:'right'};
    p.pos.x-=64;guest.actor.pos={x:at.x+64,y:at.y};guest.actor.tier=p.tier;
  }
  const width=couch?800:resource?960:mode==='wrap'||timers?480:660;
  const span=couch?390:300,focus={x:at.x,y:at.y+46};
  const grant=(a,key,left,n=1)=>{
    const inst=makeSkillInstance(SKILLS[key],1),def=inst.def.effects.find(e=>e.type==='buff');
    check(def,'no effect '+key);
    for(let j=0;j<n;j++)a.addBuff(grantSource(def,inst));
    const worn=a.buffs.get(def.id);check(worn,'grant failed '+key);
    if(left!==undefined)worn.remaining=left;
    if(worn.expiries)worn.expiries=worn.expiries.map((_,j)=>worn.remaining-(n-1-j)*.44);
    return def.id;
  };
  const menu=['stone_skin','solar_litany','renew','power_surge','war_cry','frenzy','galvanize','flame_wreath','vampiric_embrace',
    'guardian_bond','quickstep','bone_offering','surgewind','long_cold'];
  const warmList=new Set(),actors=guest?[p,guest.actor]:[p];
  const label=resource?meters[resource].label:skill?SKILLS[skill].name:row.label;
  let name,note,step=()=>{},end=()=>{},subject;
  if(!resource){
    name=(skill?'Art expiry · ':'Buff bar · ')+label;
    note=skill?'The Art keeps its own face as the final glimmer runs across the rim. The surviving buffs close the gap.':'Watch the empty space close while the other timers keep running.';
    if(mode==='renewed')note='The timer refills during the final glimmer. The original place is kept.';
    if(mode==='stack')note='The stack seal counts down. Only the final stack releases the slot.';
    if(mode==='together')note='The two rows empty at different times, each within its own half.';
    if(mode==='study')note='The book fades while other timed buffs remain. The experience bonus ends on the same clock.';
    if(['study','procession','together','wrap','clock','double'].includes(mode)){
      w.account.features.add('mireille_xp_buff');w.mireilleService();
      check(w.mireilleXpBuff>0,'no study');w.mireilleXpBuff=mode==='study'?1.52:43;
    }
    for(const [k,a] of actors.entries()){
      a.cosmeticLoadout={skills:{},slots:{},hotbarTimers:timers};
      if(mode==='wrap'||timers)a.skills=a.skills.slice(0,mode==='wrap'?3:4);
      const focusKey=skill??(mode==='stack'?'deep_carve':'war_cry');
      const keys=menu.filter(x=>x!==focusKey).slice(0,mode==='wrap'||mode==='clock'?10:mode==='last'?0:timers?3:5);
      const at=mode==='art'?index%3:mode==='wrap'?6:mode==='last'?0:1;
      keys.splice(at,0,focusKey);
      for(const [j,key] of keys.entries()){
        const focus=j===at;
        const expire=mode==='study'?undefined:mode==='stagger'?.67+j*.37:mode==='double'&&j===at+1?1.52:
          focus?(mode==='dispel'?6:mode==='together'&&k?2.38:1.52):undefined;
        const keyId=grant(a,key,expire,key==='deep_carve'||key==='frenzy'||key==='carve'||key==='red_hour'?3:1);
        warmList.add(key);
        if(focus&&!k)subject=keyId;
      }
    }
    step=i=>{
      if(mode==='renewed'&&i===82||mode==='regain'&&i===96)grant(p,'war_cry');
      if(mode==='dispel'&&i===88)p.removeBuff(subject);
    };
    end=()=>{
      if(mode==='study')check(w.mireilleXpBuff===0,'stale study');
      else check(p.buffs.has(subject)===['renewed','regain'].includes(mode),'wrong final grant '+subject);
    };
  }else{
    const text={arrive:'first contact',half:'halfway',critical:'last reserve',spent:'depleted',relief:'relief arrives',recover:'return to safety',guest:'guest only',pair:'with '+meters[second]?.label,four:'clears first'};
    const hot=resource==='scorch';
    if(hot){text.critical='seventh band';text.spent='heatstroke';text.half='fourth band';}
    name=label+' · '+text[mode];
    note=({breath:'Air beads rise from the lungs as the blue reserve drains.',light:'The lantern wick gutters and the last lit pane contracts.',soul:'The tether unwinds from a spirit as the binding weakens.',scorch:'The sun gains rays and the eight heat scales fill. Full heat slows without drowning damage.'})[resource];
    if(mode==='four')note+=' This row clears while the other three remain.';
    const a=guest?.actor??p,def=meters[resource],ids=mode==='four'?Object.keys(meters):[resource,...second?[second]:[]];
    // Controlled inputs, including recovery. Keep unrelated clear-sky
    // replenishment from cancelling the staged lamp drain every tick.
    if(ids.includes('light'))w.sim.gloamingField=null;
    const initial=({arrive:0,half:.28,critical:.66,spent:.84,relief:.91,recover:.7,guest:.23,pair:.32,four:.68})[mode];
    const set=(rid,pressure)=>{
      const m=meters[rid],fill=m.polarity==='fill';
      (a.survival??=new Map()).set(rid,m.max*(fill?pressure:1-pressure));
      (a.survivalHeldAt??={})[rid]=w.time;
    };
    for(const key of ids)set(key,key===resource?initial:.44);
    const start=a.life;
    step=i=>{
      for(const rid of ids){
        const main=rid===resource,m=meters[rid],v=a.survival.get(rid);
        const old=m.polarity==='fill'?v/m.max:1-v/m.max;
        const peak=main?({arrive:.41,half:.59,critical:.95,spent:1.09,relief:1.03,recover:.78,guest:.95,pair:.94,four:.82})[mode]:.88;
        const rate=(peak-(main?initial:.44))/(mode==='spent'?74:mode==='relief'?46:134);
        const recovering=main&&(['recover','four'].includes(mode)&&i>=45||mode==='relief'&&i>=86);
        if(recovering)set(rid,Math.max(mode==='relief'?.37:0,old-.009));
        else if(i>14&&(i<153||mode==='spent')){
          if(m.polarity==='fill')w.scorchFeed(a,rate*m.max);
          else w.drainSurvival(a,rid,rate*m.max/dt,dt);
        }
        (a.survivalHeldAt??={})[rid]=w.time;
      }
    };
    end=()=>{
      if(mode==='spent'){
        if(hot)check(a.statuses.some(q=>q.id==='heatstroke')&&a.life===start,'heatstroke mismatch');
        else check(a.life<start,'missing depletion damage');
      }
      if(mode==='guest')check(!p.survival?.has(resource),'crossed seats');
    };
  }
  for(const a of actors)for(const g of a.skills)if(g)warmList.add(g.def.id);
  await Promise.all([...warmList].map(id=>warm(id)));
  const tilesOut=[],frames=[],cam=camera(w,r,before,480,300,true);
  r.padAim=null;r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
  const bar=document.createElement('canvas');bar.width=width;bar.height=couch?500:300;
  const c=bar.getContext('2d'),reader=Object.create(r),origin=resource&&!couch?width-480:0,scale=couch?.6:1;
  Object.assign(reader,{ctx:c,canvas:bar,uiW:width,uiH:bar.height,uiScale:1,uiMouse:{x:-999,y:-999},padAim:null});
  let original,marks=[],painted=0,words=[],hits=0,slides=0,dims=0;
  window.glimmerReview.watch=(paint,ctx,m,...args)=>{
    const x=Math.floor(m.rect.x),y=Math.floor(m.rect.y),ww=Math.ceil(m.rect.w),hh=Math.ceil(m.rect.h);
    const raw=()=>ctx.getImageData(x,y,ww,hh).data;
    const a=raw(),result=paint(ctx,m,...args),b=raw();
    let diff=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+3]-b[i+3])+Math.abs(a[i]-b[i])>40)diff++;
    if(diff>20)painted++;
    if(m.slide)slides++;
    if(m.alpha>0&&m.alpha<.98)dims++;
    marks.push(m);return result;
  };
  const fill=c.fillText.bind(c);
  c.fillText=(v,...args)=>{words.push(String(v));fill(v,...args);};
  const hud=()=>{
    c.clearRect(0,0,width,bar.height);words=[];marks=[];
    Object.assign(reader,{hudOrbRects:[],hudMetaRects:[],hudSlotRects:[],hudClusterRects:[],statusIconRects:[]});
    reader.drawHudCluster(w,s,couch?'left':'center',false);
    if(couch)reader.drawHudCluster(w,guest,'right',true);
  };
  for(let j=0;j<4;j++)cam.render(focus,span);
  for(let i=0;i<204;i++){
    const restore=seedGlobalRandom(seed+32961+i);
    try{
      step(i);w.update(dt);if(i%3)continue;
      const tile=cam.render(focus,span),g=tile.getContext('2d');hud();
      g.drawImage(bar,origin,0,480/scale,bar.height,0,0,480,300);
      const caption=resource&&words.find(v=>v.startsWith(label));
      if(!before){
        check(!caption,'former caption '+caption);
        if(i===72||i===93){
          const active=marks.filter(m=>!m.leaving&&m.alpha>.5);
          if(couch)for(const m of active){
            const {x,w}=m.rect,offset=x<400?0:400;
            check(x+w<=offset+400.01&&(!resource||offset===400),'outside seat');
          }
          if(i===72&&skill)check(active.some(m=>m.buff?.id===subject),'missing Art '+subject);
          for(const mark of active.slice(0,8)){
            const {rect}=mark;
            if(!mark.lines?.length&&!mark.buff||mark.inspect===false)continue;
            reader.uiMouse={x:rect.x+rect.w/2,y:rect.y+rect.h/2};hud();
            const key=mark.lines?.[0]??mark.buff.label;
            check(words.some(v=>v.includes(key)),'no hover '+key+' '+words.join('|'));hits++;
          }
          reader.uiMouse={x:-999,y:-999};
        }
      }else if(i===72&&resource)check(caption,'no previous label '+label);
      if(i===90)original=cam.still('Previous HUD',label,tile);
      trace.push([i,...actors.map(a=>[a.life,[...a.survival??[]],liveBuffs(a).map(g=>[g.id,g.count??null,g.remaining??null]),a.statuses.map(u=>[u.id,u.stacks])]),w.mireilleXpBuff]);
      if((resource?[6,45,87,129,186]:[36,81,90,99,165]).includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
      tilesOut.push({tile});
    }finally{restore();}
  }
  end();
  check(before||painted>=16&&hits,'unverified '+painted+' '+hits);
  if(!before&&!resource){
    check(dims>0,'no fade');
    if(!['last','study','renewed'].includes(mode))check(slides>0,'no compacting');
  }
  const pairing={trace,span,focus},motion=cam.pack(tilesOut,[{label:name,seconds:1.5}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const sites=resource?[{file:'src/render/renderer.ts',line:10258}]:[{file:'src/render/vis/buffIcons.ts',line:223},...mode==='study'?[{file:'src/render/renderer.ts',line:10030}]:[]];
  return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:resource?2:1,
    previousCaption:resource?'Survival caption':'Buff strip',recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
  delete window.glimmerReview.watch;
  [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim]=save;
  reset();
 }
}
// Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('glimmer-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-glimmer-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return [row.frames[frame].image,id.startsWith('glimmer-row')||id.startsWith('glimmer-art')?28:54,112];
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=390,h=132;
        c.width=w*3;c.height=h*Math.ceil(list.length/3);
        for(const [i,[img,x,y]] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,x,y,w,h,i%3*w,Math.floor(i/3)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}