// Controlled native encounters. Restore only the old pointer pass in the reference build.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./chamber-review.cjs').entry+`
import {collectAttention as waymarkPoints} from './world/attention';
import {allEncounterSpecs as waymarkSpecs} from './packages/registry';
import {TILESETS as waymarkTiles} from './data/tilesets';
import {VOCATIONS as waymarkVocations} from './data/vocations';
window.waymarkCourse={waymarkPoints,waymarkTiles,waymarkSpecs,waymarkVocations};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'earlier-bearings',enforce:'pre',transform(src,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
  src=src.replaceAll('\r','');
  const restore=(open,close,old)=>{
    const a=src.indexOf(open),b=src.indexOf(close,a);
    if(a<0||b<a)throw Error('Missing comparison surface '+open);
    src=src.slice(0,a)+old.join('\n')+'\n'+src.slice(b);
  };
  restore('  private drawAttentionPointers(','  /** Status-ailment screen overlays',["  private drawAttentionPointers(world: World): void {","    const pts = collectAttention(world);","    if (!pts.length) return;","    const { ctx, canvas } = this;","    const w = canvas.width, h = canvas.height;","    const slack = ATTENTION_CFG.onScreenSlack;","    const t = world.time;","    for (const p of pts) {","      const s = this.toScreen(p.pos);","      if (s.x >= -slack && s.x <= w + slack && s.y >= -slack && s.y <= h + slack) continue; // visible — the world owns it","      const {x: cx, y: cy} = this.attentionAnchor(s, !!p.crest || !!p.hold);","      const ang = Math.atan2(s.y - cy, s.x - cx);","      const pulse = 0.72 + 0.28 * Math.sin(t * 5);","      ctx.save();","      ctx.translate(cx, cy);","      // ONE global size dial (ATTENTION_CFG.chevronScale): the whole assembly","      // — wedge, disc, glyph, label — scales about the clamped edge anchor,","      // so shrinking it never moves where a pointer sits or what wins the cap.","      const k = ATTENTION_CFG.chevronScale;","      if (k !== 1) ctx.scale(k, k);","      // The chevron: a small wedge just past the disc, aimed along the true bearing.","      ctx.rotate(ang);","      ctx.globalAlpha = 0.92 * pulse;","      ctx.fillStyle = p.color;","      ctx.beginPath();","      ctx.moveTo(24, 0); ctx.lineTo(13, -8); ctx.lineTo(13, 8); ctx.closePath();","      ctx.fill();","      ctx.rotate(-ang);","      if (p.hold) {","        drawHoldPointer(ctx, p.hold, t);","        ctx.restore();","        continue;","      }","      // The disc + glyph (matches the event's map-marker identity).","      ctx.globalAlpha = 0.88;","      ctx.fillStyle = 'rgba(10,10,14,0.8)';","      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();","      ctx.strokeStyle = p.color; ctx.lineWidth = 1.5;","      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();","      ctx.globalAlpha = 1;","      ctx.font = '12px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';","      ctx.fillStyle = p.color;","      if (p.crest) {","        ctx.save(); ctx.scale(.58, .58);","        ctx.lineCap = 'round'; ctx.lineJoin = 'round';","        reinforcementArrivals[p.crest.motif](ctx, p.crest.age);","        ctx.restore();","      } else ctx.fillText(p.glyph, 0, 1);","      // The label, on the screen-centre side of the disc (never off the edge).","      if (p.label && !p.crest) {","        ctx.font = '10px Verdana'; ctx.textBaseline = 'alphabetic';","        ctx.textAlign = cx < 110 ? 'left' : cx > w - 110 ? 'right' : 'center';","        ctx.globalAlpha = 0.85;","        ctx.fillText(p.label, 0, cy < h / 2 ? 30 : -22);","      }","      ctx.restore();","    }","  }",""]);
  return {code:src,map:null};
}}]:[];
const cases=[];
function group(kind,key,title,modes,extras={}){
  for(const [mode,[caption,note,expected]] of Object.entries(modes))
    cases.push({kind,key,mode,id:'waymark-'+key+'-'+mode,name:title+' · '+caption,note,expected,...extras});
}
for(const [cargo,title,tileset,voc] of [
  ['freight','Road freight','grassland'],['relief','Spearhead relief','grassland','spearhead'],['colors','Bannerlord’s colors','downs','bannerlord']
])group('cart',cargo,title,{
  waiting:['Awaiting escort','Chocks hold the wheels. The loose harness sways as the wagon waits for a rally.','waiting'],
  moving:['On the road','Turning spokes and a trailing wake follow the rolling load.','moving'],
  blocked:['Robbers at the wheels','The wake dies and two red timber bars fall across the wheels.','moving blocked'],
  freed:['Road cleared','The crossed bars lift away as the last nearby robber falls.','blocked moving'],
  hurt:['Cargo in peril','The undercarriage loses its last band of gold and pulses red with critically low life.','moving'],
  return:['Return to the road','The saved cart is still hurt. A curled rein and chocks call for a new rally.','return']
},{tileset,voc});
for(const [key,name] of Object.entries({wrath:'Wrath',haste:'Haste',bulwark:'The Bulwark',blood:'Blood',storm:'Gathering Storm',gilded:'Gold',mending:'Mending',still:'Still Hours'}))
  group('altar',key,'Altar of '+name,{
    gift:['An offering','One local kill sends a bead into the bowl. The gold inlay marks the paid share.','feeding'],
    hungry:['No prey left','The bowl runs cold and ash drifts up as the last foe falls short of the quota.','feeding hungry'],
    revived:['Fresh prey','A returning foe rekindles the altar without adding to its tally.','hungry feeding'],
    full:['Last offering','The final kill fills the vessel and releases its bearing.','feeding']
  });
const materials=[["spring","crystal","Marrow Wellspring","field","marrow_wellspring"],["bole","sap","Sapheart Bole","forest","marrow_bole"],["gloam","wisp","Grave-Cold Seep","grave","marrow_gloamheart"],["spore","gill","Sporecrown Well","mycelia","marrow_sporecrown"],["brine","brine","Peat-Drowned Seam","marsh","marrow_brinepool"],["gore","sinew","Gorebloom Seep","flesh","marrow_gorebloom"],["cinder","slag","Cinder-Marrow Seam","volcanic","marrow_cinderseam"]];
for(const [i,[key,material,title,biome,node]] of materials.entries())group('seam',key,title,{
  found:['Untapped seam','An unguarded specimen breathes on the edge of the field.','dormant'],
  guard:['Hold the line','A split guard closes around the material as the swarm gathers.','defending'],
  danger:['Failing guard','Cracks cut the shield and its rim burns red as the body loses life.','defending'],
  spent:['Extraction ends','The last grain of the extraction clock falls. The guard withdraws.','defending']
},{material,biome,node,seed:18453+31*i});
for(const variant of ['abyssal','leyline','hellion'])group('fault',variant,variant[0].toUpperCase()+variant.slice(1)+' fracture',{
  volatile:['Dormant fault','A single fault line smoulders between two banks of stone.','volatile'],
  grace:['Diverted arrival','A bright shield keeps the clock intact while the player crosses the zone.','grace'],
  armed:['Grace expires','The shield folds into a sandglass and the collapse gauge starts draining.','grace falling'],
  pursuit:['Following the head','The traveling head leaves a wake. Keeping pace protects the clock.','pursuit'],
  chasm:['Clear the chasm','The floor splits into a fanged hollow as the collapse clock runs down.','chasm'],
  collapse:['Out of time','When the clock is close to empty the fissure glows red, then gutters out.','falling'],
  portal:['Reward rift','A gilded threshold stands open with a bright, slowly rising core.','portal']
});
for(const [key,title,tileset] of [['prairie','Grassland','grassland'],['downs','Downs','downs'],['meadow','Meadow','meadow']])
  group('siphon',key,title+' waypoint',{
    drain:['Siphon at work','A hooked shadow draws blue sparks from the waypoint. The outer strip follows the thief’s life.','draining'],
    free:['Waypoint freed','The stolen light stops flowing and the pointer dissolves with the thief.','draining']
  },{tileset});
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('No matching waymark encounters');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--waymark-before'),selected,encounter);
};
function encounter(row){
  const {id,name,note,kind,key,mode,before,seed=771003}=row;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {camera,arenaStage,clearing}=window.pairedCombat;
  const {waymarkPoints,waymarkTiles,waymarkSpecs,waymarkVocations}=window.waymarkCourse;
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  const r=__game.renderer,opt=__game.settings();
  const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim];
  const reset=seedGlobalRandom(seed);
  try{
    const w=makeSimWorld('warrior',seed),p=w.player,home=w.zone.id;
    p.level=12;p.invulnerable=true;w.meta.xpNeeded=1e8;w.classClaimNextAt=Infinity;
    const cam=camera(w,r,before,480,300,true),frames=[],tiles=[],trace=[],phases=new Set(),ink=[];
    const dt=1/60,spot=(x,y,rad=p.radius)=>w.findFreeSpot(w.clampPos({x,y},rad),rad,p.tier);
    let target,span=346,step=()=>{},end=()=>{},original,previousCaption,active=0,painted=0,inspected=false;
    const terminal=['full','spent','collapse','free'].includes(mode);
    const skill=p.skills.find(k=>k?.def.baseDamage)??p.skills.find(Boolean);
    function hit(a){
      for(let n=0;n<12&&!a.dead;n++)w.resolveHit(p,skill,a,1,0,{physical:1e7},true);
      check(a.dead,'strike failed');
    }
    function foe(at,type='zombie'){
      const a=w.createMonster(type,3,'enemy');a.pos=spot(at.x+35,at.y-10,a.radius);w.actors.push(a);
      return a;
    }
    function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
    function standAway(at){
      const candidates=[1,-1].flatMap(s=>[0,.13,-.12,.23,-.25].map(k=>spot(at.x+s*326,at.y+326*k)));
      p.pos=candidates.find(pos=>Math.abs(pos.x-at.x)>250&&Math.abs(pos.y-at.y)<100)??candidates.sort((a,b)=>distance(b,at)-distance(a,at))[0];
    }
    if(kind==='seam'){
      const tile=Object.values(waymarkTiles).find(t=>t.biome===row.biome);
      if(tile){
        const k='waymark_'+row.biome;
        w.zoneMap[k]={...w.zoneMap.crossroads,id:k,name,tileset:tile.id,biome:row.biome,layoutType:tile.forceLayout??(row.biome==='flesh'?'flesh':'plains'),
          layoutParams:tile.layoutParams,layout:[...tile.layout,...(tile.common??[])],theme:tile.theme,
          size:{w:tile.sizeW[0],h:tile.sizeH[0]},objective:{kind:'none'},seed};
        w.loadZone(k);
      }else w.loadZone('crossroads');
      w.actors=[p];w.encounters=[];w.exits=[];
      const at=clearing(w,p,75),def=waymarkSpecs().find(d=>d.extract),scale=def.scales[0];
      const e={def,scale,pos:{...at},phase:'dormant',radius:scale.startRadius,timer:0,maxTimer:0,spawnTimer:0,kills:0,bonusUsed:0,spawned:new Set()};
      w.encounters.push(e);w.materializeExtractionNode(e);
      const body=w.actorById(e.ex.nodeId);check(body?.defId===row.node,'wrong node '+body?.defId);
      p.pos=spot(at.x-36,at.y+8);
      if(mode!=='found'){
        for(let j=0;j<240&&e.phase==='dormant';j++)w.update(dt);
        check(e.phase==='open','dwell failed');
        if(mode==='spent'){e.timer=2.13;e.ex.stood=scale.baseTime-e.timer;}
        step=i=>{if(mode==='danger'&&i===48)body.life=body.maxLife()*.15;};
      }
      standAway(at);target=at;
    }else if(kind==='fault'){
      w.devMintTileset('meadow',0,14,{seed:773311});
      w.actors=[p];w.encounters=[];w.zone={...w.zone,objective:{kind:'none'}};w.objectiveDone=false;
      const field=window.chamberReview.fractures(),v=field.surge().variants.find(x=>x.variant===key);
      w.sim.fractureField=field;
      field.restore({fracture:{id,zoneId:w.zone.id,faction:v.faction,variant:key,span:4,hopsRemaining:0,diverted:['grace','armed'].includes(mode)}});
      const at=arenaStage(w);w.farPoint=()=>({...at});w.placeFractureContent(w.zone);
      const run=w.fractureView();check(run?.variant===key,'no fracture');
      target=run.origin;standAway(target);
      if(mode==='portal'){
        w.openFractureRift(run,v.capstone);w.clearFractureRun(false);
        target=w.fractureRiftsView()[0].pos;standAway(target);
      }else if(mode!=='volatile'){
        if(run.phase==='dormant'){p.pos={...run.origin};w.triggerFracture();}
        run.trickle=99;run.endpoint={x:at.x+340,y:at.y};target=run.head;
        if(mode==='chasm'){
          p.pos=spot(run.head.x-32,run.head.y);run.endpoint={x:run.head.x+66,y:run.head.y};
          for(let j=0;j<150&&run.phase==='fissure';j++)w.update(dt);
          check(run.phase==='chasm','no chasm');target=run.chasm;
        }
        standAway(target);
        if(mode==='armed')run.grace=.82;
        if(mode==='collapse')run.timer=2.16;
        if(mode==='pursuit'){
          span=198;
          step=()=>{p.pos=spot(run.head.x-132,run.head.y+16);};
        }
      }
    }else{
      const zid=w.devMintTileset(row.tileset??'grassland',0,8,{seed:kind==='cart'?335819:73913});
      check(zid,'zone');w.loadZone(home);w.caveReturn=null;w.caveStack=[];
      const z=w.zoneMap[zid];
      if(kind==='cart'){
        const deed=row.voc?waymarkVocations[row.voc].quest.steps.map(s=>s.zone).find(z=>z?.objective?.kind==='procession'):null;
        z.objective={...(deed?.objective??{kind:'procession'})};
      }else if(kind==='altar')z.objective={kind:'offering',altarId:key+'_altar',need:[4,4],seal:true};
      else {z.objective={kind:'leyline',seal:true};z.waypoint=true;}
      w.zoneMemory.delete(zid);w.completedObjectives.delete(zid);w.loadZone(zid);
      const clear=()=>{w.encounters=[];w.actors=w.actors.filter(a=>a===p||a.tag==='procession_cart'||a.tag==='ley_siphon');};
      clear();
      const at=clearing(w,p,110)??arenaStage(w);
      if(kind==='cart'){
        let pr=w.procession,cart=w.actorById(pr.cartId);
        cart.pos={...at};pr.startPos={...at};pr.dest=spot(at.x+430,at.y+50,18);
        if(key==='colors'){
          // Take the long axis of the downs. The east-bound lane ends in the entry clearing.
          pr.dest=[-1,1].flatMap(s=>[0,-1,1].map(u=>spot(at.x+u*350,at.y+s*560,18)))
            .sort((a,b)=>distance(b,at)-distance(a,at))[0];
          check(distance(at,pr.dest)>300,'short escort');
        }
        if(mode!=='waiting'){
          p.pos={...at};cart.tier=p.tier;w.zoneEnteredAt=w.time-8;pr.dwellStart=w.time-2;
          w.updateObjective(dt);check(pr.rolling,'rally failed');pr.puffAt=1e12;
          if(mode==='return'){
            cart.life=cart.maxLife()*.42;
            w.loadZone(home);w.loadZone(zid);clear();pr=w.procession;cart=w.actorById(pr.cartId);
            check(pr.started&&!pr.rolling&&cart.life/cart.maxLife()<.5,'save not restored');
          }
        }
        target=cart.pos;p.pos=spot(at.x-316,at.y+24);
        if(key==='colors'){
          const views=Array.from({length:16},(_,j)=>spot(at.x+580*Math.cos(j*Math.PI/8),at.y+580*Math.sin(j*Math.PI/8)));
          const score=v=>Math.min(distance(v,pr.dest),distance(v,at));
          p.pos=views.sort((a,b)=>score(b)-score(a))[0];
          check(score(p.pos)>420,'no vantage');
        }
        let robber=mode==='freed'?foe(target,'bandit_bruiser'):null;
        step=i=>{
          if(i===48){
            if(mode==='blocked')robber=foe(cart.pos,'bandit_bruiser');
            if(mode==='freed'){hit(robber);robber=null;}
            if(mode==='hurt')cart.life=cart.maxLife()*.16;
          }
          if(robber){
            robber.pos=key==='colors'?{x:cart.pos.x-29,y:cart.pos.y}:spot(cart.pos.x+34,cart.pos.y,robber.radius);
            robber.tier=cart.tier;robber.life=robber.maxLife();
          }
        };
      }else if(kind==='altar'){
        const al=w.altars[w.offering.altarIdx];check(al.def.offeringArt===key,'altar');
        target=al.pos;standAway(target);
        w.offering.offered=mode==='full'?w.offering.need-1:1;
        const victim=mode==='revived'?null:foe(target);
        if(mode==='gift')foe({x:target.x-84,y:target.y});
        step=i=>{if(i===(terminal?126:48)){if(victim)hit(victim);else foe(target);}};
        end=()=>check(w.offering.offered===(mode==='full'?w.offering.need:mode==='revived'?1:2),'offering count '+w.offering.offered);
      }else{
        const thief=w.actors.find(a=>a.tag==='ley_siphon');check(thief,'no thief');target=thief.pos;standAway(target);
        step=i=>{if(i===48)thief.life=thief.maxLife()*.42;if(i===126&&terminal)hit(thief);};
      }
    }
    r.padAim={x:-1e6,y:-1e6};r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    // Keep unrelated discoveries queued while we inspect the field bearing.
    w.nextBearingAt=Infinity;
    w.classClaimNextAt=Infinity;w.flashes=[];w.texts=[];w.notices=[];p.invulnerable=true;
    const reader=Object.create(r);
    reader.captureViewport={w:480,h:300};reader.uiToCss=1;reader.hudClusterRects=[];reader.hudMouse={x:-1e5,y:-1e5};reader.padAim=null;
    const marks=[6,36,84,129,180];
    for(let j=0;j<4;j++)cam.render(p.pos,span);
    for(let i=0;i<204;i++){
      const restore=seedGlobalRandom(99213+i);
      try{
        step(i);w.update(dt);if(i%3)continue;
        const focus={...p.pos},tile=cam.render(focus,span),c=tile.getContext('2d');
        const pt=waymarkPoints(w).find(x=>x.waymark?.kind===kind),m=pt?.waymark;
        reader.canvas=tile;reader.ctx=c;
        reader.toScreen=pos=>({x:240+(pos.x-focus.x)*480/span,y:150+(pos.y-focus.y)*480/span});
        const old=c.fillText;c.fillText=function(s,...args){ink.push(s);return old.call(this,s,...args);};
        const image=c.getImageData(0,0,480,300).data;
        reader.drawAttentionPointers(w);
        if(pt){
          const pos=reader.toScreen(pt.pos);
          check(pos.x< -24||pos.x>504||pos.y< -24||pos.y>324,'in frame '+i+' '+JSON.stringify(pos));
          const anchor=reader.attentionAnchor(pos,true);
          let diff=0;const data=c.getImageData(0,0,480,300).data;
          for(let y=Math.round(anchor.y)-21;y<=anchor.y+21;y++)for(let x=Math.round(anchor.x)-21;x<=anchor.x+21;x++){
            const b=4*(y*480+x);
            if(Math.abs(data[b]-image[b])+Math.abs(data[b+1]-image[b+1])+Math.abs(data[b+2]-image[b+2])>120)diff++;
          }
          if(diff>48)painted++;
          active++;phases.add(m.phase);
          if(i===84)previousCaption=pt.label??pt.glyph;
          if(kind==='cart')check(m.cargo===key,'wrong load');
          if(kind==='seam')check(m.material===row.material,'wrong material');
          if(!before&&i===84){
            const copy=document.createElement('canvas');copy.width=480;copy.height=300;
            reader.ctx=copy.getContext('2d');reader.hudMouse=anchor;
            reader.ctx.fillText=s=>{if(s)inspected=true;};
            reader.drawAttentionPointers(w);reader.hudMouse={x:-1e5,y:-1e5};
          }
        }
        trace.push([i,focus,pt?{...pt.pos}:null,m??null]);
        c.fillText=old;
        if(i===84)original=cam.still('Earlier feedback',previousCaption,tile);
        if(marks.includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
        tiles.push({tile});
      }finally{restore();}
    }
    end();
    check([...phases].join(' ')===row.expected,'unexpected phases '+[...phases]);
    check(terminal?!trace.at(-1)[3]:trace.at(-1)[3],'incorrect endpoint');
    check(active>35&&painted>active*.8,'missing bearing '+painted+'/'+active);
    check(previousCaption&&(before?ink.includes(previousCaption):!ink.length),'unexpected ink '+ink.slice(0,4)+' '+previousCaption);
    check(before||inspected,'no inspection');
    const pairing={trace,span},motion=cam.pack(tiles,[{label:name,seconds:terminal?2.1:.8}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=[{file:'src/render/renderer.ts',line:mode==='found'?2541:2547}];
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
  app.setPath('userData',makeTempDir('hollow-waymark-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        // Use the ground truth position from the reference simulation.
        const {pairing}=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.original.json'),'utf8'));
        const [,cam,pos]=pairing.trace[[2,12,28,43,60][frame]];
        const p=pos??pairing.trace[28][2],k=480/pairing.span;
        const x=Math.min(446,Math.max(34,240+(p.x-cam.x)*k));
        const y=Math.min(266,Math.max(96,150+(p.y-cam.y)*k));
        return [row.frames[frame].image,x,y];
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=154,h=154;
        c.width=w*5;c.height=h*Math.ceil(list.length/5);
        for(const [i,[img,x,y]] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,x-32,y-32,64,64,i%5*w,Math.floor(i/5)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
