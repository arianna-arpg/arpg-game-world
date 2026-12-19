// Capture both HUDs against the same seeded, live simulations. Only the
// reference build reinstates the caption and the old timer calculation.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./chamber-review.cjs').entry+`
import {allEncounterSpecs as clockEncounters} from './packages/registry';
import {TILESETS as clockTiles} from './data/tilesets';
window.clockReview={clockEncounters,clockTiles};`;
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'preceding-encounter-clock',enforce:'pre',transform(code,id){
    if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
    const at=code.indexOf('  private drawEncounterHud(');
    const end=code.indexOf('  /** THE SCENE FABRIC',at);
    if(at<0||end<0)throw Error('Encounter reader moved');
    return {code:code.slice(0,at)+"  /** The breach timer bar (the kill-fed countdown), screen-space near the top.\n   *  A COLLAPSING veil keeps the bar and drains it with the ring instead —\n   *  the last act stays legible to the second. */\n  private drawEncounterHud(world: World): void {\n    const open = world.encountersView().find(e => e.phase === 'open' || e.phase === 'collapsing');\n    if (!open) return;\n    const { ctx } = this;\n    const w = this.uiW; // virtual — this pass runs inside the UI-scale sub-pass\n    // Sits under the boss bar; both slide down when the co-op party strip shows.\n    const oy = world.party.strip.length > 1 ? 20 : 0;\n    const bw = 320, bh = 14, bx = w / 2 - bw / 2, by = 74 + oy;\n    const collapsing = open.phase === 'collapsing';\n    const from = open.veil?.collapseFrom ?? 0;\n    const frac = collapsing\n      ? (from > 0 ? clamp(open.radius / from, 0, 1) : 0)\n      : clamp(open.timer / open.maxTimer, 0, 1);\n    const lord = open.lordId ? courtLord(open.lordId) : undefined;\n    ctx.textAlign = 'center';\n    ctx.font = 'bold 13px Verdana';\n    ctx.fillStyle = lord?.color ?? open.def.trigger.color;\n    // A staged encounter re-titles its bar (the borough's muster → assault);\n    // plain encounters keep speaking their scale.\n    ctx.fillText(open.hudLabel ?? open.scale.label, w / 2, by - 6);\n    ctx.fillStyle = 'rgba(0,0,0,0.6)';\n    ctx.fillRect(bx, by, bw, bh);\n    // Drains warm → red as time runs out.\n    const r = Math.round(150 + (1 - frac) * 90), g = Math.round(70 + frac * 110);\n    ctx.fillStyle = `rgb(${r},${g},210)`;\n    ctx.fillRect(bx, by, bw * frac, bh);\n    // THE WANING LAW, drawn: the dim band past the fill is the REACHABLE\n    // ceiling — the time kills could still buy back (the unspent snowball\n    // well). It falls at wall-clock rate however the fight goes, shrinks as\n    // kills spend the well, and once the well is dry there is no band: the\n    // bar only falls. Non-kill-fed clocks (extract/borough/muster) carry no\n    // well, so they never grow one.\n    if (!collapsing && open.maxTimer > 0) {\n      const capFrac = clamp((open.timer + Math.max(0, open.scale.maxBonusTime - open.bonusUsed)) / open.maxTimer, 0, 1);\n      if (capFrac > frac + 0.004) {\n        ctx.globalAlpha = 0.3;\n        ctx.fillRect(bx + bw * frac, by, bw * (capFrac - frac), bh);\n        ctx.globalAlpha = 1;\n      }\n    }\n    ctx.strokeStyle = '#0a0a0e'; ctx.lineWidth = 1;\n    ctx.strokeRect(bx, by, bw, bh);\n  }"+'\n\n'+code.slice(end),map:null};
  }
}];
const cases=[];
function add(defId,key,rank,mode,title,caption,note,more={}){
  cases.push({id:'hourglass-'+key+'-'+mode,defId,key,rank,mode,name:title+' · '+caption,note,...more});
}
const settlements=['Hamlet','Village','Borough'];
for(const [rank,key] of settlements.entries()){
  const scene=(mode,caption,why)=>add('borough',key.toLowerCase(),rank,mode,key,caption,why);
  scene('muster','Rally bell','The bell swings over a filling settlement. Each lit window stands for one living villager.');
  scene('assault','Hold the line','The bell gives way to a braced shield when the first wave arrives. The assault gets its own full clock.');
  scene('peril','Last survivor','When one resident remains, the broken guard burns red. Only one window stays lit.');
  scene('grace','Drive them off','The assault ends. Outward strokes signal dispersal and a separate clock begins for the remaining attackers.');
  scene('held','Safe again','The last attackers disperse at the end of grace. The settlement clock withdraws.');
  scene('lost','Hearth lost','The last villager falls during the assault. The settlement clock retires with the loss.');
}
const lords=[['ashkarra','Ashkarra','A rose unfolds around a coal.'],['thulvane','Thulvane','A frozen prism grows branching frost.'],
  ['vexira','Vexira','A current runs between split conductors.'],['nulgrave','Nulgrave','A toothed mouth opens around a hollow center.']];
const feed='A credited kill sends a spark to the time line. The dim section shows how much time kills can still earn.';
const spent='The last bonus spends the well. Its clasp breaks and the clock can only drain.';
for(const [lord,title,signature] of lords)for(const [rank,size] of ['Fracture','Rift','Tear in Reality'].entries()){
  const scene=(mode,caption,why)=>add('breach',lord+'-'+rank,rank,mode,title+' · '+size,caption,signature+' '+why,{lord});
  scene('feed','Time earned',feed);scene('spent','Well dry',spent);
  scene('deepen','Threshold reached','The seal opens as the field reaches the court threshold. The arch stays lit through the rest of the fight.');
  scene('fold','Shallow collapse','The broken veil contracts from both sides. The arch stays sealed.');
  scene('door','Court secured','The threshold has been crossed. The open arch holds as the field folds inward.');
}
for(const [rank,size] of ['Mirror Sliver','Mirror Rift','Gallery of Faces'].entries()){
  const scene=(mode,caption,why)=>add('mirror_rift','glass-'+rank,rank,mode,size,caption,why);
  scene('reflection','First reflection','A silver face takes shape behind the glass when the reflection enters.');
  scene('feed','Time earned',feed);scene('spent','Well dry',spent);
  scene('end','Last light','The mirror goes dark as its last seconds drain. There is no collapse phase.');
}
const materials=[["spring","crystal","Marrow Wellspring","field","marrow_wellspring"],["bole","sap","Sapheart Bole","forest","marrow_bole"],["gloam","wisp","Grave-Cold Seep","grave","marrow_gloamheart"],["spore","gill","Sporecrown Well","mycelia","marrow_sporecrown"],["brine","brine","Peat-Drowned Seam","marsh","marrow_brinepool"],["gore","sinew","Gorebloom Seep","flesh","marrow_gorebloom"],["cinder","slag","Cinder-Marrow Seam","volcanic","marrow_cinderseam"]];
for(const [i,[key,material,title,biome,node]] of materials.entries()){
  for(const [rank,mode,caption,why] of [
    [0,'guard','Shallow','The guard closes around the material. The clock drains independently of its health.'],
    [1,'hurt','Deep','The shell fractures as the node weakens. Its shield shows health independently of the timer.'],
    [2,'empty','Rich','The final grains run out. A standing well pays out and its clock settles.'],
    [3,'break','Primeval','A broken well ends the defense early. Watch the damaged guard retire.'],
  ])add('extraction',key,rank,mode,title,caption,why,{material,biome,node,seed:18453+31*i});
}
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('No matching hourglass encounters');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--hourglass-before'),selected,encounter);
};
function encounter(row){
  const {id,key,name,mode,defId,rank,lord,material,biome,node,before,seed=4321,note}=row;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {camera,clearing}=window.pairedCombat;
  const {clockTiles:tiles,clockEncounters}=window.clockReview;
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  const r=__game.renderer,opt=__game.settings();
  const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim];
  const reset=seedGlobalRandom(seed);
  try{
    const w=makeSimWorld('warrior',seed),p=w.player,dt=1/60;
    const def=clockEncounters().find(d=>d.id===defId),scale=def.scales[rank];
    if(def.extract){
      const title=name;
      for(let level=1;level<12;level++)w.grantXp(w.meta.xpNeeded-w.meta.xp);
      const tile=Object.values(tiles).find(t=>t.biome===biome);
      if(tile){
        const key='review_seam_'+biome;
        w.zoneMap[key]={...w.zoneMap.crossroads,id:key,name:title,tileset:tile.id,biome,layoutType:tile.forceLayout??(biome==='flesh'?'flesh':'plains'),
          layoutParams:tile.layoutParams,layout:[...tile.layout,...(tile.common??[])],theme:tile.theme,
          size:{w:tile.sizeW[0],h:tile.sizeH[0]},objective:{kind:'none'},seed};
        w.loadZone(key);
      }else{check(material==='crystal','missing biome '+biome);w.loadZone('crossroads');}
    }else w.loadZone('crossroads');
    w.actors=[p];w.encounters=[];w.exits=[];p.invulnerable=true;
    w.nextBearingAt=w.classClaimNextAt=Infinity;w.meta.xpNeeded=1e8;
    const at=clearing(w,p,def.extract?75:145,[],def.borough?515:300);
    check(at,'missing stage');
    const e={def,scale,pos:{...at},phase:'dormant',lordId:lord,radius:scale.startRadius,timer:0,maxTimer:0,spawnTimer:0,kills:0,bonusUsed:0,spawned:new Set()};
    w.encounters.push(e);
    const advance=n=>{for(let i=0;i<n;i++)w.update(dt);};
    let step=()=>{},end=()=>{},body;
    if(def.extract){
      w.materializeExtractionNode(e);
      body=w.actorById(e.ex.nodeId);check(body?.defId===node,'wrong seam '+body?.defId);
      const stand=[42,36,48,30,23].flatMap(radius=>Array.from({length:24},(_,i)=>{
        const angle=2.85+i*Math.PI/12;return {x:at.x+radius*Math.cos(angle),y:at.y+radius*Math.sin(angle)};
      })).find(pos=>!w.pointInSolid(pos.x,pos.y,p.radius,p.tier) && (!w.walk || w.walk.isWalkable(pos.x,pos.y)) && w.lineOfSight(pos,at,p.tier,body.tier));
      check(stand,'no dwell point');
      p.pos={...stand};w.markDoodadsChanged();
      for(let i=0;i<230&&e.phase==='dormant';i++)w.update(dt);
      check(e.phase==='open','no defense');
      if(mode!=='guard'){
        advance(110);check(e.spawned.size,'no swarm');
        e.timer=mode==='empty'?2.32:scale.baseTime*.54;e.ex.stood=scale.baseTime-e.timer;
      }
      step=i=>{
        if(i===52&&(mode==='hurt'||mode==='break'))body.life=body.maxLife()*.18;
        if(i===130&&mode==='break')w.kill(body,false,w.actorById([...e.spawned][0]));
      };
      end=()=>check(mode==='break'?e.ex.settled==='shattered':mode==='empty'?e.ex.settled==='depleted':
        e.phase==='open'&&(mode!=='hurt'||body.life<body.maxLife()*.28),'seam outcome '+e.ex.settled);
    }else if(def.borough){
      w.materializeBorough(e);w.markDoodadsChanged();
      p.pos={x:at.x-94,y:at.y+19};advance(1);
      check(e.phase==='open'&&e.bo.stage==='muster','no muster');
      if(mode==='assault')e.timer=.82;
      if(!['muster','assault'].includes(mode)){
        e.timer=.01;advance(100);
        check(e.bo.stage==='assault'&&e.spawned.size,'no raid');
        if(mode==='grace')e.timer=.85;
        if(mode==='held'){e.timer=.01;advance(1);e.bo.graceUntil=w.time+2.26;}
      }
      const folk=w.boroughFolkAlive(e);
      step=i=>{
        if(i===55&&(mode==='peril'||mode==='lost'))for(const f of folk.slice(1))w.kill(f,true,p);
        if(i===129&&mode==='lost')w.kill(folk[0],true,p);
      };
      end=()=>{
        const last=mode==='peril'?w.boroughFolkAlive(e).length===1:
          mode==='held'||mode==='lost'?e.bo.settled===mode:e.bo.stage===mode;
        check(last,'unexpected settlement '+e.bo.stage+' '+e.bo.settled);
      };
    }else{
      p.pos={x:at.x-84,y:at.y+17};w.openEncounter(e);
      if(mode!=='reflection')advance(42);
      if(mode==='deepen'||mode==='door'){
        e.radius=scale.maxRadius*def.court.door.atUncoverFrac+scale.growthPerSec*(mode==='door'?.08:-.82);
      }
      if(mode==='fold'||mode==='door'){
        if(mode==='fold')e.radius=scale.startRadius*1.3;
        e.timer=.62;
      }
      if(mode==='end')e.timer=2.28;
      if(mode==='spent')e.bonusUsed=scale.maxBonusTime-def.timePerKill*.5;
      if(mode==='feed'||mode==='spent'){
        const targets=Array.from({length:mode==='spent'?1:4},(_,i)=>{
          const a=w.createMonster('goblin_skirmisher',3,'enemy');
          a.pos={x:at.x+22*Math.cos(1.65*i),y:at.y+31*Math.sin(1.65*i)};
          a.tier=p.tier;w.actors.push(a);return a;
        });
        step=i=>{if(i>=49&&(i-49)%24===0){const foe=targets[(i-49)/24];if(foe)w.kill(foe,false,p);}};
      }
      end=()=>{
        if(mode==='deepen'||mode==='door')check(e.veil.deepened,'missed court');
        if(mode==='door')check(e.phase==='door','no door '+e.phase);
        if(mode==='end'||mode==='fold')check(e.phase==='closing','no closure '+e.phase);
        if(mode==='feed')check(e.bonusUsed>0&&!e.waned,'no credit');
        if(mode==='spent')check(e.waned&&e.bonusUsed===scale.maxBonusTime,'no exhaustion');
        if(mode==='reflection')check(w.actors.some(a=>e.spawned.has(a.id)&&a.defId===def.echoParty.bodyDefId),'missing echo');
      };
    }
    const cam=camera(w,r,before,480,300,true),tilesOut=[],frames=[],trace=[],ink=[];
    const focus={x:at.x-14,y:at.y-23},span=def.borough?386:def.extract?256:325;
    r.padAim=null;r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    const reader=Object.create(r);
    reader.uiW=480;reader.uiH=300;reader.uiMouse={x:-999,y:-999};reader.padAim=null;
    let original,previousCaption,painted=0,active=0,inspected='';
    const marks=[6,36,84,129,180];
    for(let j=0;j<4;j++)cam.render(focus,span);
    for(let i=0;i<204;i++){
      const restore=seedGlobalRandom(seed+32961+i);
      try{
        step(i);w.update(dt);if(i%3)continue;
        const tile=cam.render(focus,span),c=tile.getContext('2d');
        reader.canvas=tile;reader.ctx=c;
        const old=c.fillText;c.fillText=function(s,...args){ink.push(s);return old.call(this,s,...args);};
        const buf=()=>c.getImageData(44,55,392,48).data,raw=buf();
        reader.drawEncounterHud(w);
        const live=e.phase==='open'||e.phase==='collapsing';
        if(live){
          active++;
          const data=buf();let diff=0;
          for(let j=0;j<data.length;j+=4)if(Math.abs(data[j]-raw[j])+Math.abs(data[j+1]-raw[j+1])+Math.abs(data[j+2]-raw[j+2])>46)diff++;
          if(diff>170)painted++;
        }
        if(i===84){
          previousCaption=e.hudLabel??scale.label;
          if(before)check(ink.includes(previousCaption),'missing previous label '+previousCaption);
          else{
            const copy=document.createElement('canvas');copy.width=480;copy.height=300;
            reader.ctx=copy.getContext('2d');reader.uiMouse={x:240,y:80};
            reader.ctx.fillText=s=>{inspected+=s;};reader.drawEncounterHud(w);reader.uiMouse={x:-999,y:-999};
            check(inspected.includes(scale.label),'no inspectable scale '+inspected);
          }
          original=cam.still('Earlier feedback',previousCaption,tile);
        }
        trace.push([i,e.phase,e.bo?.stage??null,e.timer,e.maxTimer,e.bo?.graceUntil??null,e.radius,e.bonusUsed,e.kills,
          !!e.veil?.deepened,e.bo?w.boroughFolkAlive(e).length:null,body?.life??null,e.ex?.settled??null,e.bo?.settled??null]);
        c.fillText=old;
        if(marks.includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
        tilesOut.push({tile});
      }finally{restore();}
    }
    end();
    check(active>=36&&painted>active*.8,'clock not visible '+painted+'/'+active);
    check(before||!ink.length,'unexpected caption '+ink.slice(0,3));
    const pairing={trace,span,focus},motion=cam.pack(tilesOut,[{label:name,seconds:1.4}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=[{file:'src/render/renderer.ts',line:2160}];
    return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,previousCaption,
      recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{
    [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim]=save;
    reset();
  }
}
// Optional visual QA. Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-hourglass-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return row.frames[frame].image;
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=380,h=57;
        c.width=w*3;c.height=h*Math.ceil(list.length/3);
        for(const [i,img] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,50,50,w,h,i%3*w,Math.floor(i/3)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
