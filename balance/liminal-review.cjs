// Native portal opening, broken dwell and committed crossing on the same ground.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./veilgate-review.cjs').entry+`
import {CrusadeField as LCampaign} from './packages/overlays/crusade';
import {CRUSADE_SURGE as lConfig} from './packages/defs/crusade';
import {transitDwell as lDwell,transitRadius as lRadius} from './data/transit';
window.liminalReview={LCampaign,lConfig,lDwell,lRadius};`;
const stages={approach:'Approach',withdraw:'Step away',cross:'Cross the threshold'};
const gates=[
 ['court','ashkarra','Rose Furnace','Overlapping petals open on a furnace of liquid fire.'],
 ['court','thulvane','The Stillness','Rime grows up both sides of a frozen arch.'],
 ['court','vexira','Arclight Span','Lightning jumps the gap between two conductors.'],
 ['court','nulgrave','The Gnawing Dark','Pale teeth uncurl around a violet throat.'],
 ['necropolis','ossuary','Necropolis','A skull presides over a stairway through the ribs of the dead.','crypt'],
 ...['imp_incursion','hell_host','flame_tide','balor_rite'].map((key,rank)=>['demon',key,
   ['Imp Incursion','Hell-Host','Flame Tide','Balor’s Rite'][rank],
   ['Pairs of eyes blink below the fangs.','Hot bars glow below the iron teeth.','Tongues of fire surge along the passage.','An eye opens inside the rite. Paired horns climb the threshold.'][rank],'meadow',rank]),
 ...Object.entries(require('./garrison-review.cjs').banners).map(([key,[crest,terrain,device]])=>
   ['crusade',key,key[0].toUpperCase()+key.slice(1)+' sanctum','The doors reveal a stairway. The crossing lights carry the shape of the standard, '+device+'.',terrain,0,crest]),
 ['fracture','abyssal','Abyssal rift','Curled tendons cling to the sides of the cleft.'],
 ['fracture','leyline','Leyline rift','Light gathers in crystal prisms.'],
 ['fracture','hellion','Hellion rift','Molten seams run through the slag.']
];
const cases=gates.flatMap(([kind,key,title,note,terrain='meadow',rank,crest])=>
 Object.entries(stages).map(([stage,label])=>({kind,key,terrain,rank,crest,note,stage,name:title+' · '+label,
 id:'liminal-'+key.replaceAll('_','-')+'-'+stage})));
// Capture the previous painters without adding a playback flag to the game.
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
 name:'liminal-reference',enforce:'pre',transform(src,id){
   const file=id.split('?')[0].replaceAll('\\','/');
   if(file.endsWith('/src/render/vis/riftWake.ts'))return src.replace("if(gate && m.grain==='tendon' && side>0)","if(false)");
   if(file.endsWith('/src/engine/world.ts'))return src.replace("if (!lord.arrivalArt) this.flashes.push({ fx: worldMoment('courtDoor')","this.flashes.push({ fx: worldMoment('courtDoor')");
   if(file.endsWith('/src/render/renderer.ts'))return src.replace('const arch = g.court ?? look.arch;','const arch = undefined;')
     .replace('if(g.crest || (g.riftForm && !look.cleft)) drawLiminalInterior(ctx,g,look.radius,col(look.rim),time,quiet);','')
     .replace('if(g.variant) drawLiminalSeam','if(false) drawLiminalSeam')
     .replace('if (this.liminal.offer(world,ring)) continue;','');
 }
}];
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
 const ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(c=>!ids||ids.includes(c.id));
 if(!rows.length)throw Error('No matching gates');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--liminal-before'),rows.map((x,i)=>({...x,first:i===0})),encounter);
};

async function encounter(row){
 const {id,before,kind,key,terrain,rank,crest,name,stage}=row;
 const {makeSimWorld,seedGlobalRandom}=window.familyReview;
 const {camera,arenaStage}=window.pairedCombat;
 const {LCampaign,lConfig,lDwell,lRadius}=window.liminalReview;
 const r=__game.renderer,opt=__game.settings(),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse];
 const reset=seedGlobalRandom(8611);
 const method='drawRealmGate';
 const native=r[method],prior=Object.getOwnPropertyDescriptor(r,method);
 const seen=new Set();
 try{
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
   opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));

   const w=makeSimWorld('warrior',2951),p=w.player;
   p.level=45;p.invulnerable=true;w.clientActionHook=()=>{};
   w.meta.xpNeeded=1e7;w.nextBearingAt=w.classClaimNextAt=Infinity;
   const zid=w.devMintTileset(terrain,0,11,{seed:66731});check(zid,'no arena');
   w.update(1/60);
   const z=w.zone;
   w.actors=[p];w.encounters=[];z.objective={kind:'none'};w.objectiveDone=false;
   w.exits=[];w.shrines=[];w.altars=[];
   const at=arenaStage(w),far=w.farPoint;
   w.farPoint=()=>({...at});p.pos={x:at.x-90,y:at.y+12};
   const view=w.devOverlayView();
   if(kind==='court'){
     check(w.devForceBreachField(true,'fracture'),'no breach');
     const e=w.encounters.find(e=>e.def.veil);e.lordId=key;e.veil.deepened=true;
     w.flashes=[];w.sealVeiled(e);w.drops=[];
   }else if(kind==='necropolis'){
     const f=w.sim.deadwakeField;f.update(.001,view);check(f.devForceNecropolis(view,zid),'no seat');w.updateNecropolis();
   }else if(kind==='crusade'){
     const f=new LCampaign({seed:118,gate:()=>({active:false,severityMul:1,concurrencyMul:1,ignitionMul:0})},lConfig);
     f.update(0,view);w.sim.crusadeField=f;check(f.devIgnite(view,zid,102,key),'no campaign');w.maybeOpenCrusadePortal();
   }else if(kind==='demon'){
     const f=window.makeInvasionReviewField('surface');f.dimension='surface';w.sim.demonField=f;
     w.sim.overlays=w.sim.overlays.filter(o=>o.id!=='demon_invasion');w.sim.overlays.push(f);
     f.restore({invasions:[{id:'review-primary',typeId:key,coord:{...z.map},anchorZoneId:zid,zoneId:zid,
       age:f.surge().stages[rank].atSeconds+.1,radius:150,minted:true,lordId:null}],seq:30});
     f.update(.001,view);w.maybeOpenDemonPortal();
   }else{
     const f=window.chamberReview.fractures(),v=f.surge().variants.find(x=>x.variant===key);
     w.sim.fractureField=f;
     f.restore({fracture:{id,zoneId:zid,faction:v.faction,variant:key,span:4,hopsRemaining:0,diverted:false}});
     w.placeFractureContent(z);const run=w.fractureView();check(run?.variant===key,'no fracture');
     w.openFractureRift(run,v.capstone);w.clearFractureRun(false);
   }
   w.farPoint=far;w.actors=[p];
   const gate=()=>w.realmGatesView().find(g=>g.kind===kind);
   const g=gate();check(g&&g.crest===crest,'wrong gate '+JSON.stringify(g));
   const pos=g.pos,route='realm_gate:'+kind,need=Math.round(60*lDwell(route)),edge=lRadius(route,32)+p.radius;
   const walk=stage==='approach',back=stage==='withdraw';
   const start=back?25:96-need,turn=start+Math.round(need*.64);
   function locate(t){
     const d=walk?102-39*(.5-.5*Math.cos(Math.PI*t/95)):t<start?edge+.8+(start-t)*44/start:
        back&&t>turn?edge+Math.min(44,(t-turn)*2.4):edge-1-Math.min(14,(t-start)*1.6,back?(turn-t)*1.6:14);
     const side=stage==='cross'?1:-1;
     p.pos={x:pos.x+side*d*.96,y:pos.y+d*.28};p.facing=side<0&&!(back&&t>turn)?0:Math.PI;
   }
   locate(0);if(!walk)for(let t=0;t<114;t++)w.update(1/60);
   r.padAim=null;r.hudMouse={x:-999,y:-999};
   r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(2);
   r[method]=function(...args){
     if(args[0].kind!==kind)return native.apply(this,args);
     const c=this.ctx,fill=c.fillText;
     c.fillText=function(txt,...rest){seen.add(txt);return fill.call(this,txt,...rest);};
     try{return native.apply(this,args);}finally{c.fillText=fill;}
   };
   const cam=camera(w,r,before,480,300,true),focus={x:pos.x+(stage==='cross'?16:-16),y:pos.y-9},span=263;
   const tiles=[],frames=[],trace=[],peak=walk?26:back?Math.floor(turn/2)-1:44;
   if(row.first)for(let i=0;i<42;i++){
     cam.render(focus,span);
     if(i%6===0)await new Promise(resolve=>setTimeout(resolve,180));
   }
   let original,max=0;
   for(let frame=0;frame<48;frame++){
     const restore=seedGlobalRandom(91121+frame);
     try{
       for(let sub=0;sub<2;sub++){locate(frame*2+sub);w.update(1/60);}
       const d=w.realmDwellView();check(w.zone.id===zid&&gate(),'gate lost '+frame);
       if(d){check(d.kind===route,'other dwell');max=Math.max(max,d.frac);}
       trace.push([w.time,p.pos.x,p.pos.y,d?.frac??null]);
       const tile=cam.render(focus,span);
       if(frame===peak)original=cam.still('Previous gate',name,tile);
       if([0,10,peak,back?peak+4:walk?37:38,47].includes(frame))frames.push(cam.still(name,(frame/30).toFixed(2)+' s',tile));
       tiles.push({tile});
     }finally{restore();}
   }
   check(walk?max===0:back?max>.5&&!w.realmDwellView():max>.93,'dwell '+max);
   const label=g.prompt??({necropolis:'the seat of the dead lies open',demon:'a rift to the demon realm',crusade:'the sanctum gate stands open'})[kind];
   check(before&&['court','necropolis'].includes(kind)?seen.has(label):!seen.size,'caption '+[...seen]);
   if(!before&&label){
     const press=type=>window.dispatchEvent(new KeyboardEvent(type,{key:opt.keybinds.inspectTooltips,bubbles:true,cancelable:true}));
     try{press('keydown');cam.render(focus,span);check(seen.has(label),'missing inspection');}finally{press('keyup');}
     seen.clear();cam.render(focus,span);check(!seen.size,'held label');
   }
   if(!walk&&!back){
     for(let t=0;t<4&&w.zone.id===zid;t++)w.update(1/60);
     check(w.zone.id!==zid&&w.inCave,'did not enter realm '+w.zone.id);
   }
   const motion=cam.pack(tiles,[{label:name,seconds:peak/30}]);motion.fps=30;
   const pairing={trace,span,focus,destination:w.zone.id};
   if(before)return {id,paired:true,pairing,motion,original};
   return {id,paired:true,pairing,motion,name,frames,defaultFrame:walk||back?2:3,
    previousCaption:['court','necropolis'].includes(kind)?label:'Standard crossing ring',
    note:row.note+' '+(back?'Stepping back extinguishes the crossing.':walk?'The way stands open.':'The two lights meet as the crossing completes.')};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
   if(prior)Object.defineProperty(r,method,prior);else delete r[method];
   [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse]=save;
   reset();
 }
}

// All paired frames fit in a single temporary canvas. No second set of media.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('liminal-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-liminal-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const n=Number(process.argv[process.argv.indexOf('--proof')+1]);
      const offset=Number(process.argv[process.argv.indexOf('--proof')+2]||0);
      const list=cases.slice(offset,offset+36).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return (n<0?row.original:row.frames[n]).image;
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=224,h=140;
        c.width=w*6;c.height=h*Math.ceil(list.length/6);
        for(const [i,img] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,i%6*w,Math.floor(i/6)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.94);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
