// Hold objectives, from first contact to loss, recovery and the final tick.
// Both builds run the actual objective driver and the regular camera renderer.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./assault-finish-review.cjs').entry+`
import {applySnapshot as vigilApply,serializeZone as vigilZone,applyZone as vigilLoad} from './net/snapshot';
import {collectAttention as vigilPoints} from './world/attention';
window.vigilCourse={vigilApply,vigilZone,vigilLoad,vigilPoints};`;

// Restore just the earlier HUD, pointer and charge arc in comparison builds.
// Remote arcs were not consumed by the earlier renderer.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'prior-fixture-readouts',enforce:'pre',transform(src,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
  src=src.replaceAll('\r','').replace('world.dwellRingsView())','world.dwellRingsView(!world.appliedZoneId))');
  for(const [now,then] of [["    for (const site of world.holdSignals()) drawHoldSignal(ctx,site,world.time);\n    for (const ring of world.dwellRingsView(false)) {","    for (const ring of world.dwellRingsView(!world.appliedZoneId)) {"],
    ["      this.drawHoldStatus(world, x, align);","      ctx.fillText(world.objectiveText(), x, 82);"],
    ["      if (p.hold) {\n        drawHoldPointer(ctx, p.hold, t);\n        ctx.restore();\n        continue;\n      }\n      // The disc + glyph (matches the event's map-marker identity).","      // The disc + glyph (matches the event's map-marker identity)."],
    ["!!p.crest || !!p.hold","!!p.crest"]]){
    if(!src.includes(now)&&!src.includes(then))throw Error('Hold surface moved: '+then);
    src=src.replace(now,()=>then);
  }
  return src;
}}]:[];

const styles=[["spire","Survey spire","beacon","spires","chargeSec","survey_spire"],
  ["stone","Waystone circuit","beacon","spires","chargeSec","survey_spire"],
  ["rift","Rift seal","rifts","rifts","sealSec","rift_tear"],
  ["pyre","Night pyre","pyres","pyres","kindleSec","night_pyre"],
  ["cache","Buried cache","unearth","digs","digSec","burial_mound"]];
const scenes=[["barred","Blocked at the start","One enemy holds the ground before any progress is made."],
  ["stall","Work interrupted","The first enemy stops progress. The banked portion holds steady."],
  ["overrun","Overrun","A fourth enemy turns a standstill into a loss of progress."],
  ["empty","Nothing left to drain","The crowd stays after the last of the charge drains away."],
  ["relief","Pressure eases","One enemy stays behind. Progress stops falling but cannot advance."],
  ["restart","A clear opening","Time spent holding contested ground comes back as faster progress."],
  ["retake","Reclaiming lost ground","The crowd falls. The sprint repays both the delay and lost progress."],
  ["normal","Back to normal pace","The last of the earned acceleration runs out. Ordinary progress continues."],
  ["cut","Interrupted recovery","An enemy breaks the sprint before it can repay all the lost time."],
  ["finish","The last stretch","The recovery carries the work into its completed form."],
  ["find","Finding the site","A bearing identifies the untouched site beyond the edge of the screen."],
  ["bank","Banked progress","The player has left the site. The pointer shows how much work remains banked."],
  ["away","Losing ground at a distance","The crowd takes progress from an unattended site. No recovery time is earned."],
  ["guest","A guest sees the same fight","The guest receives the actual pressure, drain and recovery from the host."]];
const cases=styles.flatMap(([art,subject,kind,list,clock,pointer],index)=>scenes.map(([test,title,note])=>({
  id:'vigil-'+art+'-'+test,art,subject,kind,list,clock,pointer,index,test,title,note,
})));

function encounter({id,art,subject,kind,list,clock,pointer,index,test,title,note,before}){
  const {makeSimWorld,seedGlobalRandom}=window.familyReview,{camera}=window.pairedCombat;
  const {vigilApply,vigilZone,vigilLoad,vigilPoints}=window.vigilCourse;
  const {campaignPacket}=window.odysseyCourse;
  const seed=771003,undo=seedGlobalRandom(seed),r=__game.renderer,opt=__game.settings();
  const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom];
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  try{
    const w=makeSimWorld('warrior',seed),p=w.player,home=w.zone.id;
    p.invulnerable=true;w.meta.xpNeeded=1e8;
    const z=w.devMintTileset(['meadow','forest','wasteland','taiga','crypt'][index],0,6,{seed:773311});
    w.loadZone(home);
    const count=art==='spire'?1:2,need=[22,22,9,5,3.5][index];
    w.zoneMap[z].objective={kind,count:kind==='beacon'?count:[count,count],[clock]:need,...(kind==='beacon'?{reinforce:false}:{})};
    w.zoneMemory.delete(z);w.completedObjectives.delete(z);w.loadZone(z);
    w.actors=w.actors.filter(a=>a.team!=='enemy');
    // Let unrelated entry effects finish before the measured stand.
    for(let i=0;i<210;i++)w.update(1/60);
    w.actors=w.actors.filter(a=>a.team!=='enemy');
    const all=w[list];check(all.length===count,'fixture count '+all.length);
    const off=['find','bank','away'].includes(test),guest=test==='guest';
    for(const item of all)item.pourAt=w.time+999;
    // Pick a legal sight line, avoiding cover between the staged defenders and the objective.
    let site,seats,afar;
    const local=(a,angle,radius,body)=>w.findFreeSpot({x:a.x+radius*Math.cos(angle),y:a.y+radius*Math.sin(angle)},body);
    for(const f of all){
      const a=f.pos,spots=[];
      for(let j=0;j<40&&spots.length<5;j++){
        const b=local(a,2.91+j*2.4,59+(j%2)*12,p.radius);
        if(dist(a,b)>79||dist(a,b)<47||spots.some(s=>dist(s,b)<34)||!w.dwellReachable(b,a,'sight',{from:0,to:0}))continue;
        spots.push(b);
      }
      if(spots.length!==5)continue;
      if(off){
        // A real off-screen bearing in the same arena. Keep this site nearest.
        for(const sign of [1,-1]){
          const b=local(a,sign*Math.PI/2,240,p.radius);
          if(Math.abs(a.x-b.x)>42||Math.abs(a.y-b.y)<190||all.some(g=>dist(g.pos,b)<dist(a,b)-1))continue;
          afar=b;break;
        }
        if(!afar)continue;
      }
      site=f;seats=spots;break;
    }
    check(site,'no clear stage');
    const point=site.pos;
    // A multi-site finish needs every preceding site completed by the driver.
    if(test==='finish')for(const f of all)if(f!==site){
      p.pos=w.findFreeSpot({x:f.pos.x+44,y:f.pos.y},p.radius);
      f.charge=need-.005;w.updateObjective(.01);check(f.charge>=need,'preceding site');
    }
    p.pos={...(off?afar:seats[0])};
    p.facing=p.facingPrev=Math.atan2(point.y-p.pos.y,point.x-p.pos.x);
    const standby=w.findFreeSpot({x:p.pos.x+390,y:p.pos.y+310},12);
    const bodies=seats.slice(1).map((b,j)=>{
      const a=w.createMonster('zombie',3,'enemy');
      a.pos={...standby};a.facing=a.facingPrev=Math.atan2(point.y-b.y,point.x-b.x);
      w.actors.push(a);return a;
    });
    const first=({barred:1,overrun:1,empty:4,relief:4,restart:1,retake:4,normal:1,cut:1,finish:1,guest:1})[test]??0;
    const crowd=i=>i<39?first:({barred:1,stall:1,overrun:4,empty:4,relief:1,restart:0,retake:0,normal:0,
      cut:i<60?0:1,finish:0,find:0,bank:0,away:4,guest:i<96?4:0})[test];
    site.charge=test==='barred'||test==='find'?0:test==='empty'?.41:test==='finish'?need-1.04:need*.41;
    // Seed the earned sprint through a real attended stall before filming.
    const arrange=n=>{for(const [j,b] of bodies.entries())b.pos={...(j<n?seats[j+1]:standby)};};
    arrange(first);
    if(['retake','restart','cut'].includes(test)){
      arrange(1);w.updateObjective(1.5);arrange(first);
    }
    w.flashes=[];w.notices=[];w.texts=[];
    const view=guest?makeSimWorld('warrior',seed):w;
    if(guest){
      view.clientActionHook=()=>{};vigilLoad(view,vigilZone(w));
      vigilApply(view,JSON.parse(JSON.stringify(campaignPacket(w,0))));
    }
    const focus=off?{...p.pos}:{x:point.x,y:point.y-12},span=314;
    const name=subject+' / '+title;
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    const cam=camera(view,r,before,480,300,true);
    const draw=i=>{const restore=seedGlobalRandom(12932+i);try{return cam.render(focus,span);}finally{restore();}};
    for(let i=0;i<5;i++)draw(i);
    const reader=Object.create(r);reader.uiW=1280;reader.uiH=720;
    reader.toScreen=pos=>({x:240+(pos.x-focus.x)*480/span,y:150+(pos.y-focus.y)*480/span});
    const labels=[],frames=[],tiles=[],trace=[],states=new Set();
    let original,caption,visible=0,edgeFrames=0;
    for(let i=0;i<168;i++){
      const n=crowd(i);arrange(n);
      const pre=site.charge,restore=seedGlobalRandom(12781+i);
      try{w.update(1/60);}finally{restore();}
      check(w.zone.id===z,'changed zone');
      const h=site.holdRead,phase=w.objectiveDone?'done':h.draining?'draining':h.contested?'contested':h.recouping?'recouping':off?'away':'building';
      if(!w.objectiveDone){
        check(n>=4?h.draining:n>0?h.contested:!h.contested&&!h.draining,'wrong pressure '+i+' '+n+' '+phase);
        if(n>=4)check(site.charge<=pre,'gained while smothered');
        if(n===1)check(site.charge===pre,'contest moved');
        if(off)check(site.recoup===0,'unattended refund');
        if(h.recouping)check(site.charge>pre,'sprint without gain');
      }
      states.add(phase);
      if(i%3)continue;
      if(guest)vigilApply(view,JSON.parse(JSON.stringify(campaignPacket(w,i+1))));
      trace.push([i,phase,site.charge,site.recoup,p.pos.x,p.pos.y]);
      const tile=draw(i),c=tile.getContext('2d'),ink=[],fill=c.fillText;
      reader.ctx=c;reader.canvas=tile;
      c.fillText=function(s,...args){ink.push(s);return fill.call(this,s,...args);};
      const line=view.objectiveText(),edge=off?vigilPoints(view).find(v=>v.id===pointer):null;
      // Extract only the native objective row. The rest of the HUD stays out of the action crop.
      if(!off){
        c.save();c.beginPath();c.rect(0,0,480,31);c.clip();
        c.fillStyle='rgba(13,14,22,.84)';c.fillRect(0,0,480,31);
        c.translate(1,-85);c.scale(1.3,1.3);c.textBaseline='alphabetic';
        reader.drawHudStatus(view,view.localSeat,10,'left',true);
        c.restore();
      }else{
        check(edge&&dist(edge.pos,point)<2,'incorrect bearing');
        reader.drawAttentionPointers(view);edgeFrames++;
      }
      c.fillText=fill;
      if(before){
        check(ink.includes(off?edge.label:line),'missed original '+JSON.stringify({line,edge,ink}));
        if(i===57){caption=off?edge.label:line;original=cam.still('Earlier feedback',caption,tile);}
      }else{
        if(guest)check(ink.includes(w.objectiveText(false)),'guest has the wrong tally '+ink);
        check(!ink.some(v=>/ · (Contested|Overrun|Recovering)$/.test(v))&&(!edge||!ink.includes(edge.label)),'drawn prose '+ink);
        const signals=view.holdSignals(),sig=signals.find(s=>dist(s.pos,point)<2);
        check(site.charge>=need?!sig:!!sig,'wrong signal count '+i);
        if(site.charge>=need&&!w.objectiveDone)check(signals.length===count-1&&signals.every(s=>s.filled===1),'skipped next site');
        if(sig){
          check(sig.phase===(off&&n===0?(site.charge?'banked':'idle'):phase),'wrong signal '+i+' '+sig.phase+' '+phase);
          check(Math.abs(sig.frac-site.charge/need)<.001,'charge mismatch');
        }
        if(!off&&!guest&&!w.objectiveDone)check(ink.includes(line.replace(/ · (Contested|Overrun|Recovering)$/,'')),'missing count');
        if(i%12===0&&sig){
          const prior=view.holdSignals;
          let other;
          try{
            view.holdSignals=()=>[];
            other=draw(i);
            if(off){reader.ctx=other.getContext('2d');reader.canvas=other;reader.drawAttentionPointers(view);}
          }finally{view.holdSignals=prior;}
          const bytes=t=>t.getContext('2d').getImageData(0,off?0:34,480,off?300:266).data;
          const a=bytes(tile),b=bytes(other);let count=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>20)count++;
          if(count>70)visible++;
        }
      }
      if(i===57)labels.push(off?edge.label:w.objectiveText());
      const label=({15:'Approach',48:'Transition',72:'Response',111:'Follow-through',165:'Result'})[i];
      if(label)frames.push(cam.still(label,note,tile));
      tiles.push({tile});
    }
    const expect=({barred:'contested',stall:'contested',overrun:'draining',empty:'draining',relief:'contested',restart:'recouping',
      retake:'recouping',normal:'building',cut:'recouping',finish:'done',find:'away',bank:'away',away:'draining',guest:'recouping'})[test];
    check(states.has(expect)&&(!(test==='empty')||site.charge===0),'missing '+expect+' '+[...states]);
    check(before?original:visible>=4,'visibility '+visible);
    check(!off||edgeFrames===56,'lost bearing');
    const pairing={z,art,focus,seats,point,trace},motion=cam.pack(tiles,[{label:name,seconds:.65}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=guest?[]:[{file:'src/render/renderer.ts',line:off?2547:10008}];
    return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,previousCaption:guest?'Guest view before pressure feedback':labels[0],
      recordedAt:sites,archiveSites:sites,...(guest?{}:{archiveOwner:id})};
  }finally{[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom]=save;undo();}
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--vigil-before'),
    cases.filter(c=>!ids||ids.includes(c.id)),encounter);
};

// Optional visual QA. Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-vigil-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return row.frames[frame].image;
      });
      async function proof(list,detail){
        const c=document.createElement('canvas'),w=260,h=162;
        c.width=w*5;c.height=h*Math.ceil(list.length/5);
        for(const [i,img] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,0,0,480,300,i%5*w,Math.floor(i/5)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+','+(frame<3)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}