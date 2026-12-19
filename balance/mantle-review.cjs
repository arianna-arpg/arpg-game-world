// Previous reader and revised reader run in the native game. No persistent
// profiles. No reference-mode branch or QA globals ship to players.
const prior=require('./retinue-review.cjs');
const batch=require('./combat-popup-batch.cjs');
exports.entry=prior.entry+`
import {factionShortName as mantleFaction} from './world/traits';
import {NullInput as MantleIdle} from './net/intent';
window.mantleReview={mantleFaction,MantleIdle};`;
exports.buildPlugins=mode=>[{
 name:'hotbar-mantles',enforce:'pre',transform(code,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
  code=require('./glimmer-reference.cjs')(code);
  if(!code.includes('const mantle ='))return;
  if(mode.endsWith('-before'))return {code:prior.previousHud(code),map:null};
  for(const fn of ['drawMantle','drawStanding','drawClutch','drawBlessing']){
    const token=fn+'(ctx,';
    if(!code.includes(token))throw Error('Missing painter '+fn);
    code=code.replace(token,"(window.mantleReview?.watch??((f,...args)=>f(...args)))("+fn+",ctx,");
  }
  return {code,map:null};
 }
}];
const cases=[];
const add=(kind,mode,data={})=>cases.push({id:('mantle-'+kind+'-'+mode).replaceAll('_','-'),kind,mode,...data});
for(const c of prior.cases)if(c.kind==='clutch')add(c.kind,c.mode);
const forms=['form_of_the_dire_wolf','form_of_the_boar','form_of_the_hawk','form_of_the_serpent','woken_hollow',
 'ascension_of_the_ashen_seraph','carapace_of_the_chitin_queen','awakening_of_the_astral_behemoth'];
for(let i=0;i<5;i++)add('couch','pair-'+(i+1),{left:[forms[0],'skeletal_assassin',forms[4],'gourdling',forms[2]][i],
 right:[forms[1],forms[6],'vacant_shell','rime_hound',forms[3]][i]});
for(const mode of ['grant','refresh','expire','guest','gain'])add('rest',mode);
const flags=['goblin','undead','wild','sylvan','gnoll','nightkin','beastkin','elemental','crusade'];
for(const [i,faction] of flags.entries())for(const event of ['honor','rally','succession'])
  add('favor',faction+'-'+event,{faction,event,other:flags[(i+1)%flags.length]});
for(const c of prior.cases)if(c.kind==='shift'||c.kind==='vessel'||c.kind==='hive'&&['transform','ferocity','extension','rescue','wane','return'].includes(c.mode))
  add(c.kind,c.mode,{event:c.event});
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('No matching mantle encounters');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--mantle-before'),selected,encounter);
};
async function encounter(row){
 const {id,kind,mode,event,faction,other,before}=row;
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const {mantleFaction,MantleIdle}=window.mantleReview;
 const api=window.retinueReview,seed=4321,dt=1/60;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings();
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim];
 const reset=seedGlobalRandom(seed);
 try{
  const trace=[],rest=kind==='rest',favor=kind==='favor',couch=kind==='couch'||mode==='guest',standing=kind==='vessel',clutch=kind==='clutch';
  let w,p,s,at,host,egg,second,name,note,lines,step,end;
  if(!rest&&!favor&&!couch){
    ({w,p,s,at,host,egg,name,note,lines,step,end}=api.stage(row,seed,check,trace));
    if(kind==='shift')note='The frame grows from the new body. A strip of light recedes along the frame only for a timed form.';
    if(kind==='hive'){lines.push(9900);note='The Sovereign grows layered wing cases around her borrowed bar. The guest slot still shows her remaining time and the next hatch.';}
    if(standing)note='The stolen body shapes the bar. '+note;
    if(clutch)note='The small shell marks the pickup. Look at Gnatveil for its contents and lit spaces. '+note;
  }else{
    w=makeSimWorld('warrior',seed);w.loadZone('crossroads');p=w.player;s=w.localSeat;
    w.actors=[p];w.encounters=[];w.exits=[];w.zone.objective={kind:'none'};
    w.nextBearingAt=w.classClaimNextAt=Infinity;w.meta.xpNeeded=1e8;
    at=clearing(w,p,145,[],300);check(at,'no clearing');p.pos={...at};
    if(couch){
      second=w.addSeat('mantle-guest',s.meta.classDef,new MantleIdle());
      second.couch={pad:1,side:'right'};
      p.pos.x-=64;second.actor.pos={x:at.x+64,y:at.y};second.actor.tier=p.tier;
    }
    if(rest){
      name='Mireille · '+({grant:'Traveller’s Rest',refresh:'renewal',expire:'last glimmer',guest:'shared study',gain:'experience earned'})[mode];
      note='The study light sits among each recipient’s timed buffs. Its timer follows the blessing, including refreshes. Inspect the book for the rate and time left.';
      lines=[10030];
      w.account.features.add('mireille_xp_buff');
      const visit=()=>{w.mireilleService();check(w.mireilleXpBuff>0,'no blessing');};
      if(mode!=='grant')visit();
      if(mode==='expire')w.mireilleXpBuff=2.42;
      if(mode==='refresh')w.mireilleXpBuff=44;
      const xp=s.meta.xp;
      step=i=>{
        if(i===20&&mode==='grant'||i===70&&mode==='refresh')visit();
        if(i===62&&mode==='gain')w.grantXp(100);
      };
      end=()=>{
        check((mode==='expire')===(w.mireilleXpBuff===0),'wrong expiry');
        if(mode==='refresh')check(w.mireilleXpBuff>290,'no renewal');
        if(mode==='gain')check(s.meta.xp-xp===105,'XP mismatch '+(s.meta.xp-xp));
      };
    }else if(favor){
      const rep=w.sim.reputation;
      name='Favor · '+mantleFaction(faction)+' · '+({honor:'first pledge',rally:'standing rises',succession:'new leader'})[event];
      note=({honor:'The leading faction unfurls its field standard.',rally:'A new gold stitch runs up the standing banner as favor rises.',
        succession:'A higher standing retires the old banner before the new standard takes its place.'})[event]+' Hover the banner to inspect exact standing.';
      lines=[10037];
      if(event==='succession')rep.add(other,25);
      if(event==='rally')rep.add(faction,25);
      step=i=>{if(i===(event==='honor'?20:49))rep.add(faction,event==='succession'?50:25);};
      end=()=>check(rep.entries()[0]?.[0]===faction,'wrong leader');
    }else{
      const activate=(seat,key)=>{
        const a=seat.actor,shift=!!SKILLS[key],inst=makeSkillInstance(SKILLS[shift?key:'possession'],1,3);
        seat.meta.knownSkills.set(inst.def.id,inst);a.skills[3]=inst;
        let target=a;
        if(!shift){
          target=w.createMonster(key,8,'enemy');target.tier=a.tier;target.useLock=8;
          target.pos={x:a.pos.x+35,y:a.pos.y};target.life=target.maxLife()*.2;w.actors.push(target);
        }
        w.executeSkill(a,inst,target.pos);
        check(!!seat.home,'unoccupied '+key);
      };
      lines=[9900,9907];
      step=i=>{
        if(i===15)activate(s,row.left);
        if(i===42)activate(second,row.right);
        if(i===55)name='Two seats · '+s.actor.name+' and '+second.actor.name;
        if(i===146)w.seatEject(s,'press');
      };
      note='Left changes first, then right. Only the left player returns. The other bar keeps its new materials and timing.';
      end=()=>check(!s.home&&!!second.home,'seat crossover');
    }
  }
  const tilesOut=[],frames=[],cam=camera(w,r,before,480,300,true);
  const span=clutch?222:couch?372:270,focus={x:at.x+(clutch?38:standing?15:0),y:at.y+(clutch?29:couch?26:42)};
  r.padAim=null;r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
  const bar=document.createElement('canvas');bar.width=couch?800:1080;bar.height=couch&&rest?500:300;
  const c=bar.getContext('2d'),reader=Object.create(r);
  const origin=couch?0:300,scale=couch?480/bar.width:1;
  Object.assign(reader,{ctx:c,canvas:bar,uiW:bar.width,uiH:bar.height,uiScale:1,uiMouse:{x:-999,y:-999},padAim:null});
  const warmed=new Set();
  let original,marks=[],painted=0,words=[],hits=0;
  window.mantleReview.watch=(paint,ctx,m,...args)=>{
    if(!m)return paint(ctx,m,...args);
    const raw=()=>ctx.getImageData(Math.floor(m.x-m.w/2),Math.floor(m.y-m.h/2),Math.ceil(m.w),Math.ceil(m.h)).data;
    const a=raw(),result=paint(ctx,m,...args),b=raw();
    let diff=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+3]-b[i+3])+Math.abs(a[i]-b[i])>40)diff++;
    if(diff>20)painted++;
    marks.push(m);
    return result;
  };
  const fill=c.fillText.bind(c);
  c.fillText=(v,...args)=>{words.push(String(v));fill(v,...args);};
  const hud=()=>{
    c.clearRect(0,0,bar.width,bar.height);words=[];marks=[];
    Object.assign(reader,{hudOrbRects:[],hudMetaRects:[],hudSlotRects:[],hudClusterRects:[],statusIconRects:[]});
    if(rest||favor)reader.drawHudStatus(w,s,origin+10,'left',true);
    reader.drawHudCluster(w,s,couch?'left':'center',false);
    if(couch)reader.drawHudCluster(w,second,'right',true);
  };
  for(let j=0;j<4;j++)cam.render(focus,span);
  for(let i=0;i<204;i++){
    const restore=seedGlobalRandom(seed+32961+i);
    try{
      // Capture recasts within the game's cinematic throttle. The first
      // cast's deliberate full-screen title is a separate presentation.
      if(i===18||i===15||i===42)for(const seat of w.seats)w.ultFlashAt.set(seat.actor.id,w.timeflow.age);
      step(i);w.update(dt);if(i%3)continue;
      check(!w.eyecatch,'unexpected cinematic');
      for(const a of [s.actor,second?.actor])if(a&&!warmed.has(a)){
        warmed.add(a);
        await Promise.all(a.skills.filter(Boolean).flatMap(g=>[api.warm(g.def.id),...g.sockets.filter(Boolean).map(k=>api.warm(k.def.id,'support'))]));
      }
      const tile=cam.render(focus,span),g=tile.getContext('2d');
      hud();
      g.drawImage(bar,origin,0,480/scale,bar.height,0,300-bar.height*scale,480,bar.height*scale);
      const prior=words.find(v=>v.includes('XP blessing')||v.includes(' favor '));
      if(!before){
        check(!prior,'unwanted caption '+prior);
        if(i===84||i===171&&couch){
          const active=marks.filter(m=>!m.leaving);
          check(active.length===(couch&&(rest||i===84)?2:1),'wrong number of active marks '+active.length);
          for(const m of active){
            if(couch){
              const offset=m.x<400?0:400;
              check(m.x-m.w/2>=offset-.01&&m.x+m.w/2<=offset+400.01,'crossed seats');
              if(i===171&&!rest)check(offset===400,'wrong seat left');
            }
            check(m.y-m.h/2>=0&&m.y+m.h/2<=bar.height,'outside HUD');
            reader.uiMouse={x:m.x,y:m.y};hud();
            check(words.some(v=>v.includes(m.lines[0])),'missing inspection '+m.lines[0]+' '+words.join(' '));
            hits++;
          }
          reader.uiMouse={x:-999,y:-999};
        }
      }else if(i===84&&(rest||favor))check(prior,'no old caption');
      if(i===84)original=cam.still('Previous reader',prior??(clutch?'Floating clutch count':'Detached portrait'),tile);
      const a=s.actor,h=a.hivecallHud;
      trace.push([i,a.defId??null,a.skills.map(g=>g?.def.id??null),p.life,a.life,a.pos.x,a.pos.y,
        a.possession?.until??null,h?.remaining??null,h?.rebirth??null,egg?.dead??null,clutch?w.throngRosterCount(p,host):null,
        second?.actor.defId??null,second?.actor.life??null,w.mireilleXpBuff,s.meta.xp,w.sim.reputation.entries()]);
      if([6,36,84,129,180].includes(i))frames.push(cam.still(name??'Two seats',(i/60).toFixed(2)+' s',tile));
      tilesOut.push({tile});
    }finally{restore();}
  }
  end();
  check(before||painted>=21&&hits,'invisible feedback '+painted);
  const pairing={trace,span,focus},motion=cam.pack(tilesOut,[{label:name,seconds:1.4}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const sites=lines.map(line=>({file:'src/render/renderer.ts',line}));
  return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,
    previousCaption:clutch?'Clutch in the world':rest?'XP blessing':favor?'Faction favor':'Detached portrait',
    recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
  delete window.mantleReview.watch;
  [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim]=save;
  reset();
 }
}
// Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('mantle-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-mantle-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return [row.frames[frame].image,/^mantle-(favor|rest|clutch)/.test(id)?0:32,
          id.startsWith('mantle-favor')?50:/^mantle-(rest|clutch)/.test(id)&&id!=='mantle-rest-guest'?106:149];
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=416,h=150;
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