// Capture complete assemblies with the same placement, release and chase code used by play.
exports.entry = `import {makeSimWorld} from './sim/arena';
import {Rng} from './core/rng';
import {bootFieldCurios} from './engine/zoneActivitiesRuntime';
import {pickFieldCurioKind,CURIO_CFG} from './engine/fieldCurios';
window.refinementRig = {makeSimWorld,Rng,bootFieldCurios,pickFieldCurioKind,CURIO_CFG};`;
exports.inspect = function inspectWorldObjects() {
  __game.hold(true);
  const {makeSimWorld,Rng,bootFieldCurios,pickFieldCurioKind,CURIO_CFG}=window.refinementRig;
  const w=makeSimWorld('warrior',6471), r=__game.renderer;
  const sheet=document.createElement('canvas'), width=310,height=184,cols=3;
  sheet.width=width*cols;sheet.height=height*4;
  const c=sheet.getContext('2d');
  const film=document.createElement('canvas'), frameW=320,frameH=186,frameCount=18;
  film.width=frameW*6;film.height=frameH*3;
  const frames=film.getContext('2d');
  const old={worldOnly:r.worldOnly,directorFocus:r.directorFocus};
  let count=0;
  function stamp(label,site,span,movePlayer=true){
    if(movePlayer)w.player.pos=w.clampPos({x:site.x+span*.27,y:site.y+span*.12},w.player.radius);
    r.directorFocus={...site};r.render(w);
    const p=r.toScreen(site), sw=span*r.zoom,sh=sw*(height-25)/width;
    const x=count%cols*width,y=Math.floor(count/cols)*height;
    c.drawImage(r.canvas,p.x-sw/2,p.y-sh/2,sw,sh,x,y,width,height-25);
    c.fillStyle='#202421';c.fillRect(x,y+height-25,width,25);
    c.font='14px Segoe UI';c.fillStyle='#eee6d6';c.fillText(label,x+8,y+height-7);count++;
  }
  try{
    r.worldOnly=true;
    const sites=[
      ['Timber stack','forest','chocked_deadfall'],['Ridge boulder','highland','chocked_deadfall'],
      ['Slag ladle','volcanic','chocked_deadfall'],['Bonewax seal','ossuary','sealed_waystone'],
      ['Briar seal','forest','sealed_waystone'],['Rime seal','tundra','sealed_waystone'],
    ];
    for(const [label,biome,kind] of sites){
      const id=w.devMintTileset(biome,12+count*3,5,{seed:5911+count});
      if(!id)throw Error('Could not mint '+biome);
      w.loadZone(id);
      const host=w.zoneActivitiesHost(),sheltered=host.isSkySheltered(w.zone);
      // Roll only the first field site, then ask the normal placement code to build it.
      let placed;
      for(let seed=6100;seed<13000&&!placed;seed++){
        const rng=new Rng((seed^CURIO_CFG.salt)>>>0);
        if(rng.next()>=CURIO_CFG.chance)continue;
        rng.int(CURIO_CFG.count[0],CURIO_CFG.count[1]);
        if(pickFieldCurioKind(rng,w.zone.biome,sheltered)!==kind)continue;
        w.currentZoneSeed=seed;
        bootFieldCurios(host,w.zone,[]);
        placed=w.fieldCurios.find(s=>s.kind===kind);
      }
      if(!placed)throw Error('Missing '+label);
      if(placed.deadfall&&!placed.auxDoodads.find(d=>d.curioCoverId===placed.id))throw Error('Unseated chock: '+label);
      const expected=['timber_stack','ridge_boulder','slag_ladle','bonewax','briar','rime'][count];
      if(!placed.doodad.kind.includes(expected))throw Error('Wrong fixture for '+label+': '+placed.doodad.kind);
      w.player.tier=placed.doodad.tier??0;stamp(label,placed.pos,182);
    }
    const id=w.devMintTileset('grassland',32,4,{seed:727272});
    const ff=w.sim.fractureField;
    if(!id||!ff?.devIgnite(w.devOverlayView(),id))throw Error('Could not ignite the fracture');
    w.loadZone(id);
    const run=w.fractureView();
    if(run?.phase!=='dormant')throw Error('Missing dormant fracture');
    stamp('Fracture at rest',run.origin,155);
    w.player.invulnerable=true;w.player.tier=0;w.player.pos={...run.origin};w.update(1/60);
    if(run.phase!=='fissure')throw Error('Run-over did not split the ground');
    const dx=run.endpoint.x-run.origin.x,dy=run.endpoint.y-run.origin.y;
    const dist=Math.hypot(dx,dy)||1;
    const focus={x:run.origin.x+dx/dist*65,y:run.origin.y+dy/dist*65};
    for(let i=0;i<frameCount;i++){
      for(let k=0;k<5&&run.phase==='fissure';k++){
        w.player.pos={x:run.head.x+35,y:run.head.y+18};w.update(1/60);
      }
      r.directorFocus=focus;r.render(w);
      const p=r.toScreen(focus), sw=305*r.zoom,sh=sw*frameH/frameW;
      frames.drawImage(r.canvas,p.x-sw/2,p.y-sh/2,sw,sh,i%6*frameW,Math.floor(i/6)*frameH,frameW,frameH);
    }
    if(run.crack.length<2)throw Error('Fissure did not travel');
    stamp('Traveling fault',run.head,238);
    if(run.phase!=='chasm')w.openChasm();
    if(!run.chasmDoodad||!run.chasm)throw Error('Missing chasm body');
    stamp('Open chasm',run.chasm,225);
    if(w.texts.some(t=>/^(fracture|fissure)$|chase the fissure|surfaces here/i.test(t.text)))throw Error('Fracture announced by text');
    w.loadZone('crossroads');
    if(!w.devForceBreachField(false,'fracture'))throw Error('Could not open breach');
    const encounter=w.encounters.find(e=>e.def.veil&&e.phase==='open');
    stamp('Open breach',encounter.pos,Math.max(155,encounter.radius*2.6));
    // Fresh IDs avoid restoring a previous objective's residents when a minted
    // zone has already been visited by the development travel command.
    const next='refinement_leyline', last='refinement_chord';
    w.zoneMap[next]={...w.zoneMap.crossroads,id:next,seed:31311,objective:{kind:'leyline'},waypoint:true};
    w.loadZone(next);
    if(!w.leylineView()?.besieged)throw Error('Waypoint did not begin under siege');
    stamp('Besieged travel stone',w.waypointPos,175);
    w.zoneMap[last]={...w.zoneMap.crossroads,id:last,seed:31312,objective:{kind:'puzzle',puzzle:'great_chord'}};
    w.loadZone(last);
    const heart=w.puzzles.find(p=>p.isObjective)?.heart;
    if(heart?.defId!=='heart_crystal')throw Error('Heart crystal did not spawn');
    w.player.tier=heart.tier;
    stamp('Heart of the chord',heart.pos,175);
  }finally{Object.assign(r,old);}
  return {count,failures:[],samples:sheet.toDataURL(),motion:film.toDataURL(),fatal:__game.crash().fatal};
};
