// node balance/verify-fieldbook.cjs
// Exercise the shipping renderer with deterministic single-prop fixtures.
// These checks catch missing art, wrong dispatch, duplicate painters and blank layers.
// A passing test cannot establish visual approval or natural spawn frequency.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');

if (!process.versions.electron) {
  const profile = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hw-fieldbook-'));
  try {
    const test = require('node:child_process').spawnSync(require('electron'),
      [__filename, profile, ...process.argv.slice(2)],
      { cwd: root, stdio: 'inherit', timeout: 360000, windowsHide: true });
    if (test.error) throw test.error;
    assert.equal(test.status, 0, 'Scenery coverage');
  } finally {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 4 });
  }
  return;
}

const { app, BrowserWindow } = require('electron');
app.setPath('userData', process.argv[2]);
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL('about:blank');
  const result = await require('esbuild').build({
    stdin: { contents: [
      `import {bootSimEngine,makeSimWorld} from './src/sim/arena';
bootSimEngine({validate:false});
import {GridWalkField} from './src/world/gridWalk';
import {airBanks} from './src/render/vis/airDome';
import * as A from './src/render/vis/fieldbook/runtime.js';
import * as C from './src/render/vis/fieldbook/catalog.js';
import { DOODAD_VISUALS as D } from './src/data/doodadVisuals';
import { PAINTERS as P, CANOPY_PAINTERS as CP,paintLiquidStatics,liquidBodyIsLive } from './src/render/vis/painters';
import {paintLayoutSurface} from './src/render/vis/layoutSurface';import {Renderer} from './src/render/renderer';import {TILESETS} from './src/data/tilesets'; import {Portals} from './src/render/vis/fieldbook/portals.js';
import {SIM_ARENA_ID} from './src/sim/arena';
import {ZONES} from './src/data/zones';
const Proof={Portals,SIM_ARENA_ID,ZONES,GridWalkField,airBanks,A,C,D,P,paintLayoutSurface,Renderer,TILESETS,makeSimWorld,CP,paintLiquidStatics,liquidBodyIsLive};`,
      'export ' + doorStudy.toString(), 'export ' + layers.toString(), 'export ' + joins.toString(), 'export ' + checkAll.toString(), 'export ' + test.toString()
    ].join('\n'), resolveDir: root, loader: 'ts' },
    bundle: true, write: false, format: 'iife', platform: 'browser', globalName: 'proof',
    target: 'es2022', loader: { '.css':'empty' }, logLevel: 'error',
    define: { 'import.meta.url':'"https://test.invalid/"', 'import.meta.env.DEV':'false',
      'import.meta.env.PROD':'true', 'import.meta.env.BASE_URL':'"/"' }
  });
  const report = await win.webContents.executeJavaScript('try {' + result.outputFiles[0].text +
    ';({ doors:proof.doorStudy(), layers:proof.layers(), matrix: proof.checkAll(), props:proof.test(), joins:proof.joins() })}catch(e){({error:e.stack})}');
  if (report.error) throw Error(report.error);
  assert.equal(report.doors.length,4);
  console.log('Maze passages',report.doors);
  const {matrix,props}=report;
  console.log('Independent layout and edge samples',report.layers);
  for(const [name,n] of Object.entries(report.layers))assert(n>150,name+' missing from finished terrain');
  console.log('Habitat and gate probes',matrix.stats);
  assert.deepEqual(matrix.bad,[]);
  assert.equal(matrix.stats.gate,66);
  assert.equal(matrix.stats.object,32);
  assert.equal(matrix.stats.floor,110);
  assert.equal(props.length,986);
  assert.equal(report.joins.length,110);
  // Same world crop as a single floor and four independent quadrants.
  // Permit rounding and antialiasing at the clip. Fail changed motifs.
  assert.deepEqual(report.joins.filter(q=>q.bad>1||q.delta>2),[]);
  console.log('Largest crop differences',report.joins.slice(0,3));
  assert.deepEqual(props.filter(row=>row.error||row.drift||!row.pixels),[]);
  // This list is an inventory of exceptions for review, not an approval list.
  const retained = [
    "burial_urn",
    "door",
    "hell_chain",
    "hide_rack",
    "impaler_stake",
    "mirage_oasis",
    "molt_husk",
    "prism_pool",
    "rimstone_pool",
    "secret_wall",
    "soul_water",
    "sulphur_pool",
    "track_groove",
    "water",
    "weep_spring",
  ];
  assert.deepEqual(props.filter(r=>!r.route).map(r=>r.id).sort(),retained);
  assert.equal(props.filter(r=>r.route==='settlement').length,11);
  for(const k of ['well','fountain','bounty_board','shell_crater','wall','breach','rift_tear']){
    assert.equal(props.find(p=>p.id===k)?.route,'continuity',k);
  }
  const sheen=new Set('tide_pool brine_sink bog swamp sand lava cinder gore ice snowdrift storm_glass gel_pool blood_pool chyme_pool'.split(' '));
  for(const row of props){
    if(row.route)assert.deepEqual(row.calls,sheen.has(row.id)?['liquid']:[],row.id);
    if(row.water)assert.equal(row.painter,'liquid',row.id);
  }
  for (const id of ['grass','flowers','windmill','magma_core','breach','hell_breach','rift_tear','geyser']) {
    assert(props.find(row=>row.id===id)?.motion, id+' should move');
  }
  console.log('World Fieldbook',props.length,'painted,',retained.length,'native paths retained');
  app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });

function doorStudy(){
 const {ZONES,SIM_ARENA_ID,makeSimWorld,Portals,TILESETS,P,D}=Proof;
 const previous=ZONES[SIM_ARENA_ID], tested=[];
 try{
  for(const region of ['meadow','formicary']){
   ZONES[SIM_ARENA_ID]={...previous,layoutType:'plains',tileset:region,theme:TILESETS[region].theme,
    size:{w:1800,h:1600},fixtures:[{structure:'hedge_labyrinth',x:900,y:800}]};
   const w=makeSimWorld('warrior',1187);
   const c=document.createElement('canvas');c.width=c.height=148;
   const ctx=c.getContext('2d');
   for(const d of w.doodads.filter(d=>d.door?.id.startsWith('hedge_labyrinth#'))){
    const id=d.door.id,{x,y}=d.pos;
    if(Portals.theme(id,region)!=='hedge'||w.walk.isWalkable(x,y))throw Error('Expected closed hedge '+id);
    if(w.walk.kindAt(x-60,y)!=='verdure'||w.walk.kindAt(x+60,y)!=='verdure')throw Error('Missing hedge at '+id);
    const paint=()=>{
     ctx.resetTransform();ctx.clearRect(0,0,148,148);ctx.translate(74-x,74-y);
     P.door({ctx,world:w,time:w.time},[d],D.door);
     return c.toDataURL();
    };
    const closed=paint();
    w.setDoorState(id,'open');
    const fx=w.flashes.find(f=>f.doorId===id);
    if(!fx||!d.door.open||!w.walk.isWalkable(x,y))throw Error('Blocked passage '+id);
    fx.life=fx.maxLife/2;const part=paint();
    fx.life=0;
    if(new Set([closed,part,paint()]).size!==3)throw Error('Missing movement '+id);
    tested.push(region+'/'+id);
   }
  }
  return tested;
 }finally{ZONES[SIM_ARENA_ID]=previous}
}

function test(){
 const {A,C,D,P,Renderer,TILESETS,makeSimWorld,CP,paintLiquidStatics,liquidBodyIsLive}=Proof,rows=[];
 const stage=document.createElement('canvas');
 const r=new Renderer(stage),sim=makeSimWorld('warrior',1187);
 r.worldOnly=true;r.directorClean=true;r.directorNoSightVeil=true;
 // Trace calls to the pre-existing painter table. An old painter can emit
 // perfectly valid pixels even when the intended replacement never ran.
 const calls=[];
 for(const [painter,original] of Object.entries(P))P[painter]=(...args)=>{calls.push(painter);return original(...args)};
 for(const k of Object.keys(C.plates)){
  const c=document.createElement('canvas');c.width=c.height=168;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  const def=D[k],region=C.plates[k]?.[1]||'meadow';
  const row={id:k,source:C.plates[k]?.[0],region,painter:def?.painter,canopy:def?.canopy?.painter,water:def?.params?.waterMotion};
  rows.push(row);
  const w=Object.create(sim);
  Object.defineProperty(w,'zone',{value:{...sim.zone,tileset:region,theme:TILESETS[region]?.theme??sim.zone.theme}});
  w.player.pos={x:530,y:540};w.time=2.1;
  r.ctx=ctx;r.cam.x=0;r.cam.y=0;
  stage.width=stage.height=168;
  const env={ctx,world:w,theme:w.zone.theme,time:w.time};
  const d={kind:k,pos:{x:84,y:96},radius:27,rot:0};
  try{
   if(!def)throw Error('absent');
   row.route=A.fieldRoute(k,region)?.[0];
   r.culled.clear();r.culled.set(k,[d]);r.culledAll=[d];
   const draw=()=>{
    ctx.clearRect(0,0,168,168);
    calls.length=0;
    ctx.save();
    if(A.fieldBed(k)) A.paintFieldFlow(env,[d],0,0,168,168);
    else if(def.painter==='liquid'&&!liquidBodyIsLive(def))paintLiquidStatics(env,[d],def);
    r.drawDoodads(w);
    if(def.canopy){
      if(A.fieldCrown(k)){A.paintFieldCrown(env,d,1);row.crown=true}
      else (CP[def.canopy.painter]??CP.discCrown)(env,d,1,def.canopy.params??{});
    }
    row.calls=[...calls];ctx.restore();
    let a=ctx.getImageData(0,0,168,168).data,p=0,h=71;
    for(let i=3;i<a.length;i+=4)if(a[i]>20){h=Math.imul(h^a[i]^a[i-1]<<8^a[i-2]<<16^a[i-3]<<24,31);p++}
    row.pixels=p;return h;
   };
   // Entrances have a real first frame of intact ground. Advance the very
   // same doodad through the rupture, then measure the settled artwork.
   if(k==='breach'||k==='rift_tear'){
    const first=draw();
    env.time=w.time=2.48;
    if(draw()===first||!row.pixels)throw Error('No emergence');
    env.time=w.time=4;
   }
   const h=draw();
   if(!row.pixels)throw Error('blank');
   if(h!==draw())row.drift=true;
   env.time=w.time=w.time+.7;
   row.motion=h!==draw();
  }catch(e){row.error=String(e.stack).split('\n').slice(0,3).join(' ')}
 }
 return rows;
}

function checkAll(){
 const {A,C,D,P,Renderer,TILESETS}=Proof;
 const report={stats:{},bad:[]};
 const surf=document.createElement('canvas');surf.width=surf.height=224;
 const ctx=surf.getContext('2d',{willReadFrequently:true});
 const w={zone:{tileset:'meadow',theme:{floor:'#5f6042'}},player:{pos:{x:250,y:200}},time:1};
 const env={ctx,world:w,theme:w.zone.theme,time:1};
 const measure=(category,name,fn)=>{
   ctx.save();
   try{
     ctx.clearRect(0,0,224,224);fn();
     const a=new Uint32Array(ctx.getImageData(0,0,224,224).data.buffer);
     if(!a.some(v=>(v>>>24)>30))throw Error('blank');
     report.stats[category]=(report.stats[category]||0)+1;
   }catch(e){report.bad.push({category,name,reason:String(e.stack).split('\n').slice(0,3).join(' ')})}
   finally{ctx.restore();}
 };
 const renderer=Object.create(Renderer.prototype);renderer.ctx=ctx;renderer.worldOnly=true;
 for(const [id,g] of Object.entries(C.gates))for(let t of [.5,1.4,4]){
   measure('gate',id+' '+t,()=>renderer.drawRealmGate({...g,pos:{x:110,y:120},openedAt:0},t));
 }
 for(const [id,o] of Object.entries(C.objects)){
   measure('object',id,()=>A.fieldObject(ctx,id,112,119,2));
 }
 const seen=new Set();
 for(let zone of Object.keys(C.regions)){
   w.zone.tileset=zone;
   w.zone.theme=env.theme=TILESETS[zone]?.theme||w.zone.theme;
   if(C.regions[zone]!=='cross')measure('floor',zone,()=>A.paintFieldFloor(env,0,0,224,224));
   for(let k of Object.keys(D)){
     const route=A.fieldRoute(k,zone);
     if(!route||!['wild','sun','under','aether','garden','nether','heights','cross','barrow'].includes(route[0])||A.fieldBed(k))continue;
     const key=route[1]+'/'+k;
     if(seen.has(key))continue;seen.add(key);
     const d={kind:k,pos:{x:112,y:126},radius:25,rot:0};
     measure('body',key,()=>A.paintFieldGroup(env,[d]));
     if(D[k].canopy&&A.fieldCrown(k))measure('crown',key,()=>A.paintFieldCrown(env,d,1));
   }
 }
 return report;
}

function joins(){
 const {A,C,TILESETS}=Proof;
 const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 const w=448;ctx.canvas.width=ctx.canvas.height=w;
 const report=[];
 for(const zone of Object.keys(C.regions)){
  if(C.regions[zone]==='cross')continue;
  const world={zone:{tileset:zone,theme:TILESETS[zone]?.theme},walk:{isWalkable:()=>true,kindAt:()=>0,cols:36,rows:36,width:1152,height:1152,regionAt:(x,y)=>C.regions[zone]==='aether'&&y>x*.31+233?'cloud_void':'ground',cell:32},player:{pos:{x:99,y:121}}};
  const paint=(size)=>{
   ctx.clearRect(0,0,w,w);
   for(let j=0;j<w;j+=size)for(let i=0;i<w;i+=size){
    ctx.save();ctx.translate(i,j);ctx.beginPath();ctx.rect(0,0,size,size);ctx.clip();
    A.paintFieldFloor({ctx,world,theme:world.zone.theme,time:0},i+224,j+224,size,size);
    ctx.restore()
   }
   return ctx.getImageData(0,0,w,w).data
  };
  const x=paint(w),y=paint(w/2);
  let bad=0,total=0;for(let i=0;i<x.length;i+=4){
   const d=Math.max(Math.abs(x[i]-y[i]),Math.abs(x[i+1]-y[i+1]),Math.abs(x[i+2]-y[i+2]));
   if(d>12)bad++;
   total+=d;
  }
  report.push({zone,bad:+(bad*100/w/w).toFixed(2),delta:+(total/w/w).toFixed(2)})
 }
 return report.sort((a,b)=>b.bad-a.bad)
}

// A painted floor used to suppress a second, independent layout layer.
// Exercise the overlay alone so an opaque background cannot turn a failure green.
function layers(){
 const {A,paintLayoutSurface}=Proof, counts={};
 const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 for(const k of ['wheat','barley','corn_stand','flax','fruiting_tower','risen_bloom']){
  if(k==='wheat'&&A.fieldRoute(k,'farmland')?.[0]!=='margin')throw Error('Wrong wheat study');
  if(!A.fieldCrown(k))throw Error('Missing full plant '+k);
  const env={ctx:c,world:{zone:{tileset:'farmland'}},time:3};
  const d={kind:k,pos:{x:90,y:80},radius:20,rot:0};
  c.clearRect(0,0,300,150);
  const painted=()=>c.getImageData(0,0,300,150).data.some(a=>a);
  if(!A.paintFieldGroup(env,[d])||painted())throw Error('Duplicate lower layer '+k);
  A.paintFieldCrown(env,d,1);
  if(!painted())throw Error('Empty plant '+k);
 }
 let tested=0;
 for(let seed=1;seed<=24;seed++){
  const grid=new Proof.GridWalkField(960,660,30);
  grid.fillRegion(0,0,960,660,'deep_water');
  for(let n=0;n<6;n++)grid.fillDisc((seed*41+n*83)%960,(seed*67+n*21)%660,75+seed*3,'air_pocket');
  const first=Proof.airBanks(grid);
  if(first!==Proof.airBanks(grid))throw Error('Uncached breathable mask');
  for(let phase=0;phase<2;phase++){
   if(phase)grid.fillRegion(120,120,780,540,'deep_water');
   const shapes=Proof.airBanks(grid);
   if(phase&&first===shapes)throw Error('Stale air mask');
   for(let y=15;y<660;y+=30)for(let x=15;x<960;x+=30){
    const inside=shapes.filter(s=>c.isPointInPath(s.lip,x,y)).length%2;
    if(!!inside!==(grid.regionAt(x,y)==='air_pocket'))throw Error('Air mismatch '+[seed,x,y]);
    tested++;
   }
  }
 }
 counts.breathableCenters=tested;
 const size=448;
 c.canvas.width=c.canvas.height=size;
 const pixels=()=>new Uint32Array(c.getImageData(0,0,size,size).data.buffer);
 function render(id,at,bank){
   const z={tileset:id,layoutType:id,seed:1187,size:{w:size,h:size},theme:{floor:'#653959'}};
   const grid={cols:16,rows:16,cell:28,kindAt:at,regionAt:at};
   c.clearRect(0,0,size,size);
   if(bank)A.finishBanks(c,z,grid,0,0,size);
   else paintLayoutSurface(c,z,grid,0,0,size,true);
   const ink=pixels();
   counts[id]=ink.reduce((n,p)=>n+((p>>>24)>36?1:0),0);
   return ink;
 }
 for(const id of ['mycelia','flesh','unmade_vault'])render(id,()=>'ground',false);
 render('needles',(x,y)=>y<168?'butte_top':x>=168&&x<280&&y<280?'tier_ramp':'ground',true);
 render('dunefield',x=>x<112?'hardpan':x>260?'softsand':'ground',true);
 render('aether_vesper',x=>x<224?'cloud_void':'ground',true);
 // Phasing a raft may never leave a second, baked image of the platform.
 const rim=kind=>render('aether_drift',x=>x<224?kind:'ground',true);
 const before=rim('flux_void');
 for(const kind of ['cloud_flux','cloud_flux_b','cloud_flux_c','cloud_lane']){
   if(!rim(kind).every((v,i)=>v===before[i]))throw Error('Stale cloud lip '+kind);
 }
 return counts;
}
