// Vessel approaches, Bonewright decisions and the holds that used to speak.
// Compare the same simulation in both builds. Only restore the three legacy
// surfaces in the reference renderer. The release never ships the comparison.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./bonewright-review.cjs').entry+`
import {islandAtCell as mooringIsland, VOYAGE_CFG as mooringCfg} from './world/voyage';
import {SHIPS as mooringShips} from './data/ships';
import {HARVEST_NODES as mooringNodes} from './data/harvest';
import {instanceChrono as mooringChrono,treeNodeOf as mooringTreeNode} from './engine/skills';
window.mooringCourse={mooringIsland,mooringCfg,mooringShips,mooringNodes,mooringChrono,mooringTreeNode};`;
exports.buildPlugins=mode=>mode.endsWith('-before')?[{name:'earlier-moorings',enforce:'pre',transform(src,id){
  if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
  src=src.replaceAll('\r','');
  const restore=(open,close,old)=>{
    const a=src.indexOf(open),b=src.indexOf(close,a);
    if(a<0||b<a)throw Error('Missing comparison surface '+open);
    src=src.slice(0,a)+old.join('\n')+'\n'+src.slice(b);
  };
  restore('    // MAKE LANDFALL','    // Keep the price',["    // MAKE LANDFALL — the landing dwell at sea: the shared ring around the boat","    // plus a shore prompt (the Voyage's exit rule). A Voyage Island names itself.","    const ndw = world.voyageLandingView();","    if (ndw) {","      this.drawProgressRing(ndw.pos.x, ndw.pos.y, ndw.frac, 'voyage_landing', world.zone.theme.accent);","      ctx.textAlign = 'center';","      ctx.font = 'bold 11px Verdana';","      const msg = !ndw.ready ? 'Coming About'","        : ndw.isle || 'Landfall';","      ctx.strokeStyle = 'rgba(0,0,0,0.85)';","      ctx.lineWidth = 3;","      ctx.strokeText(msg, ndw.pos.x, ndw.pos.y - 46);","      ctx.fillStyle = '#9ad0e8';","      ctx.fillText(msg, ndw.pos.x, ndw.pos.y - 46);","    }"]);
  restore('  private raisedBoneOfferings','  /** Underwater AIR POCKETS',["  private raisedBoneOfferings:import('../data/boneworkArt').BoneOffering[]=[];","  /** Set out the specimens and lift the one a player is examining. */","  private drawAmalgamPicks(world: World): void {","    this.raisedBoneOfferings.length=0;","    const picks = world.amalgamPickView();","    if (!picks.length) return;","    const { ctx } = this;","    const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);","    ctx.save();","    ctx.textAlign = 'center';","    for (const p of picks) {","      // Selection ring (fills as you dwell).","      ctx.globalAlpha = 0.4 + 0.3 * pulse;","      ctx.strokeStyle = '#9ad0b0';","      ctx.lineWidth = 2;","      ctx.beginPath();","      ctx.arc(p.pos.x, p.pos.y, 22, 0, Math.PI * 2);","      ctx.stroke();","      this.drawProgressRing(p.pos.x, p.pos.y, p.frac, 'choice_pick');","      ctx.globalAlpha = 1;","      paintBoneOffering(ctx,p,world.time);","      if(p.frac>0)this.raisedBoneOfferings.push(p);","      const aim=this.padAim??(this.hudMouse.x>=0?this.toWorld(this.hudMouse):null);","      if(!aim||Math.hypot(aim.x-p.pos.x,aim.y-p.pos.y)>22)continue;","      // Inspect the offering with either the pointer or controller aim.","      ctx.globalAlpha = 0.85;","      ctx.fillStyle = '#cfe8d8';","      ctx.font = '10px Verdana';","      ctx.fillText(p.label, p.pos.x, p.pos.y - 26);","    }","    ctx.restore();","  }"]);
  restore('  private drawTimeflow(','  // THE EYECATCH',["  private drawTimeflow(world: World): void {","    const hud = world.timeflow.overlay();","    if (!hud) return;","    const { ctx } = this;","    if (hud.tint) {","      ctx.fillStyle = hud.tint;","      // Virtual dims under the UI-scale pass: at scale ≥1 this covers the","      // canvas exactly; below 1 it overdraws past the edge — clipped, harmless.","      ctx.fillRect(0, 0, this.uiW, this.uiH);","    }","    if (hud.label) {","      const t = performance.now() / 1000;","      ctx.save();","      ctx.font = 'bold 13px Verdana';","      ctx.textAlign = 'center';","      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 2.2);","      ctx.fillStyle = '#a8ecf0';","      ctx.fillText(`· ${hud.label.toUpperCase()} ·`, this.uiW / 2, 54);","      ctx.restore();","    }","  }"]);
  return src.replace("import { paintSettledGrafts } from './vis/bonework';","import { paintBoneOffering, paintRaisedOffering, paintSettledGrafts } from './vis/bonework';")
    .replace('drawOfferingChoice(ctx,pick,world.time)','paintRaisedOffering(ctx,pick,world.time)');
}}]:[];
const landings=['harbor','beastfang_isle','corsair_haven','drowned_reliquary','ember_atoll','sirens_expanse','verdant_refuge','leviathans_grave'];
const parts=['heart','skull','ribs','claws','maw','legs','eyes','spine','gut','hide','lung','trigger_hand','powder_gut','chambered_eye'];
const harvest=['amberbole','gloomcap','geode','sunstone','frostvein','marrowheap','cinderbloom','tideglass','cropstone','aetherbloom'];
const arts=[
 ['stop','time_stop'],['partings','hundred_partings'],['verdict','hundred_partings','hp_suspended_verdict'],
 ['cathedral','cathedral_of_still_hours'],['rewind','cathedral_of_still_hours','csh_grand_rewind_paradox'],
 ['continuum','second_hand_of_the_unmade','shu_forward_continuum']
];
const cases=[
 ...['dinghy','sloop','brigantine','galleon'].flatMap((ship,tier)=>[...landings,'withdraw'].map((dest,j)=>({
   key:ship+'-'+dest,kind:'voyage',ship,dest,tier,j
 }))),
 ...parts.flatMap((part,j)=>['select','release'].map(action=>({key:part+'-'+action,kind:'pick',part,action,j}))),
 ...arts.map(([key,skill,node])=>({key,kind:'spell',skill,node})),
 ...harvest.map((node,j)=>({key:node,kind:'harvest',node,j})),{key:'vocation',kind:'vocation'}
].map(row=>({...row,id:'mooring-'+row.key.replaceAll('_','-')}));
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('No matching mooring encounters');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--mooring-before'),selected,encounter);
};
function encounter({id,kind,dest,tier,ship,part,j,action,skill,node,before}){
  const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
  const {camera,arenaStage}=window.pairedCombat;
  const {mooringIsland,mooringCfg,mooringShips,mooringNodes,mooringChrono,mooringTreeNode}=window.mooringCourse;
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim];
  const sea=kind==='voyage',pick=kind==='pick',clock=!sea&&!pick,seed=sea?41891:pick?207317:71491;
  const reset=seedGlobalRandom(seed);
  try{
    const w=makeSimWorld(kind==='spell'?'sorcerer':'warrior',pick?2951:seed),p=w.player;
    p.level=pick?38:24;p.invulnerable=true;w.meta.xpNeeded=1e8;
    // The test account crosses cosmetic thresholds at this level. Keep the
    // periodic account sweep out of both sides of the encounter.
    w.classClaimNextAt=Infinity;
    const cam=camera(w,r,before,480,300,true),ink=[],trace=[],tiles=[],frames=[],stamps=[];
    let focus,span=252,previousCaption,note,name,step,verify,original,active=0;
    let marks=[12,36,60,90,141],marker=.35;
    const dt=1/60;
    if(sea){
      const portId=w.devMintTileset('beach',0,16,{seed:45419}),port=w.zoneMap[portId];
      port.port=true;port.objective={kind:'clear'};w.zoneMemory.delete(portId);w.loadZone(portId);
      p.pos={...w.portDock().pos};w.sim.wraithsailField=null;w.enterSailing();
      const run=w.voyage;check(run,'no voyage');
      run.ship=mooringShips.find(v=>v.id===ship);
      const leave=dest==='withdraw',island=leave?'corsair_haven':dest;
      let center,goal,shore,bearing=dest==='harbor'&&tier===3?0:[0,Math.PI,.36,-2.83][tier],goalLabel;
      if(island!=='harbor'){
        const seed=w.sim.biomeField.fieldSeed,cache=window.mooringSpots??=new Map();let atlas=cache.get(seed);
        if(!atlas){
          cache.set(seed,atlas=new Map());
          for(let ring=0;ring<110&&atlas.size<7;ring++)for(let y=-ring;y<=ring;y++)for(let x=-ring;x<=ring;x++){
            if(Math.max(Math.abs(x),Math.abs(y))!==ring)continue;
            const s=mooringIsland(x,y,seed);if(s&&!atlas.has(s.def.id))atlas.set(s.def.id,s);
          }
        }
        const spot=atlas.get(island);check(spot,'no island');
        center=w.seaFromNode(spot.coord);goal=spot.id;p.pos={...center};w.streamCoast(true);
        goalLabel=w.zoneMap[goal].name;
      }else{
        center=w.seaFromNode(port.map);p.pos={...center};w.streamCoast(true);goalLabel=port.name;
      }
      // Follow a radial ray to the outside of the streamed coastline.
      // Stand a boat length off the nearest disc without moving a land tile.
      for(let k=0;k<72&&!shore;k++){
        const a=bearing+(k%2?-1:1)*Math.ceil(k/2)*Math.PI/36,dx=Math.cos(a),dy=Math.sin(a);
        for(let dist=0;dist<2800;dist+=10){
          p.pos={x:center.x-dist*dx,y:center.y-dist*dy};
          const b=w.nearestShore();if(!b||b.gap<78||b.gap>97)continue;
          if(goal?b.d.land?.islandId!==goal:b.d.land?.islandId)break;
          const site=w.landingSiteFor(b.d);if(!site)break;
          if(!goal&&site.portZone?.id!==portId)continue;
          const angle=Math.atan2(b.d.pos.y-p.pos.y,b.d.pos.x-p.pos.x);
          if(Math.abs(Math.cos(angle))<.78)break;
          bearing=angle;shore=b;break;
        }
      }
      check(shore,'no open shoreline');
      const at={...p.pos};p.facing=p.facingPrev=bearing;
      const dx=Math.cos(bearing),dy=Math.sin(bearing);
      run.grace=.8;run.landDwell=0;
      // Keep the opening wake separate from the moment being compared.
      run.lastStreamAt={...at};focus={x:p.pos.x+dx*42,y:p.pos.y+dy*42};span=289;
      name=run.ship.name+' / '+(leave?'Casting loose':goalLabel);
      previousCaption='Coming About → '+(goal?goalLabel:'Landfall');
      note=leave?'Moving clear interrupts the throw. The rope falls slack and the berth fades.':'The wheel turns through cast-off grace. A line pays out toward the marked shore at this hull’s landing speed.';
      let arrived=0,progress=0,ready=0,turn=0;
      const mid=48+Math.round(27*run.ship.landingMul);
      marks=[15,45,mid-mid%3,mid-mid%3+9,144];marker=.8;
      w.clientActionHook=()=>{};
      step=i=>{
        if(leave&&i>=mid){
          const u=Math.min(1,(i-mid)/21),d=85*u*u*(3-2*u);
          p.pos={x:at.x-d*dx,y:at.y-d*dy};
        }
        // World.update advances the voyage once per frame, including in the offline camera.
        w.update(dt);
        if(!w.voyage){
          if(!arrived){arrived=i;check(!leave&&w.zone.id===(goal??portId),'wrong landfall '+w.zone.id);}
          focus={...p.pos};
        }
        const v=w.voyageLandingView();
        if(v){
          if(v.ready){ready++;progress=Math.max(progress,v.frac);}else turn++;
          check(v.frac<=1&&(v.ready||v.frac===0),'premature landing');
        }
        trace.push([i,w.zone.id,v?.ready??false,v?.frac??0,focus.x,focus.y]);
        return !!v;
      };
      verify=()=>{
        check(turn&&ready&&progress>.32,'no approach '+[turn,ready,progress]);
        check(leave?!arrived&&run.landDwell===0&&!w.voyageLandingView():!!arrived,'no verdict');
        if(!leave)check(Math.abs(arrived+1-60*(.8+mooringCfg.landingDwell*run.ship.landingMul))<=2,'timing mismatch '+arrived);
        check(before?ink.includes('Coming About')&&ink.includes(goal?goalLabel:'Landfall'):!ink.some(s=>s==='Coming About'||s==='Landfall'),'incorrect sailing message');
      };
    }else if(pick){
      w.clientActionHook=()=>{};
      w.devMintTileset('meadow',0,16,{seed:773311});
      const field=window.surgeryField();w.sim.amalgamationField=field;
      const pool=field.surge().parts,organ=field.partById(part),slot=j%3;
      const offered=[pool[(j+4)%pool.length].id,pool[(j+9)%pool.length].id];offered.splice(slot,0,part);
      field.restore({seq:4,active:{id:'review-operating-field',zoneId:w.zone.id,stage:0,partsNeeded:3,chosenParts:[],offered,quest:'choose',bossLifeFrac:1}});
      const center=arenaStage(w),far=w.farPoint.bind(w);
      w.farPoint=(range,...args)=>range===field.surge().farFrom?{...center}:far(range,...args);
      w.placeAmalgamation(w.zone);
      const spot=w.amalgamPickSpots(center,offered)[slot].pos;
      focus={x:spot.x*.78+center.x*.22,y:spot.y*.78+center.y*.22-13};span=218;
      const cancel=action==='release',update=w.updateAmalgamation.bind(w);
      w.updateAmalgamation=()=>{};
      const out={x:spot.x+(spot.x-center.x)*.98,y:spot.y+(spot.y-center.y)*.98};
      const on={x:spot.x+(spot.x-center.x)*.28,y:spot.y+(spot.y-center.y)*.28};
      p.pos=out;
      previousCaption=organ.label;
      name=organ.label+' / '+(cancel?'Break the stitch':'Set the graft');
      note=cancel?'Leaving before the needles meet releases this specimen without spending it.':'The thread closes around the selected specimen and the graft leaves for its grave. Its name is available on inspection.';
      marks=[9,36,60,75,105];marker=.5;
      let progress=0,committed=0;
      step=i=>{
        const engaged=i>=21&&(!cancel||i<72);
        const u=Math.max(0,Math.min(1,(cancel&&i>=72?87-i:i-5)/15)),q=u*u*(3-2*u);
        p.pos={x:out.x+q*(on.x-out.x),y:out.y+q*(on.y-out.y)};
        if(!engaged)w.markSeatActed(p);
        update(dt);
        w.update(dt);
        const spots=w.amalgamPickView(),k=spots[slot]?.frac??0;
        if(spots.length)check(spots[slot].art===part&&spots.every((s,m)=>m===slot||s.frac===0),'incorrect offering');
        progress=Math.max(k,progress);
        if(!spots.length&&!committed)committed=i;
        trace.push([i,k,field.peek()?.quest,p.pos.x,p.pos.y]);
        return k>0;
      };
      verify=()=>{
        check(progress>.6,'no dwell '+progress);
        check(cancel?!committed&&w.amalgamPickView().every(s=>s.frac===0):committed>=88&&committed<=90&&field.peek().chosenParts[0]===part,'incorrect graft '+committed);
        check(!ink.includes(organ.label),'unrequested part label');
      };
    }else{
      const target=w.devMintTileset('meadow',0,16,{seed:773311});
      w.actors=w.actors.filter(a=>a.team!=='enemy');
      focus=arenaStage(w);p.pos={...focus};focus={x:p.pos.x,y:p.pos.y-17};
      let hold,drawn=0,unfroze=false,entered=false;
      const time=kind==='spell',harvest=kind==='harvest';
      const foe=w.createMonster('lesser_brute',5,'enemy');foe.pos={x:p.pos.x+78,y:p.pos.y};w.actors.push(foe);
      let inst,seq,caption;
      if(time){
        inst=makeSkillInstance(SKILLS[skill],1);
        if(node)inst.treeNodes=[node];
        const spec=mooringChrono(inst);check(spec,'no skill hold');
        caption=inst.def.name;name=caption+(node?' / '+mooringTreeNode(inst.def,node).name:'');
        note=spec.scale>0?'The escapement still moves at the slowed rate until the last mark fades.':'The hands arrest. The outer track spends the actual duration of the hold while exempt actors can move.';
      }else if(harvest){
        const def=mooringNodes.find(n=>n.id===node);
        const pos={x:p.pos.x+26,y:p.pos.y+6},doodad={pos,kind:def.kind,radius:13,rot:0};
        w.doodads.push(doodad);w.markDoodadsChanged();
        w.harvestNodes=[{pos,def,doodad,spent:false}];w.actors=w.actors.filter(a=>a!==foe);
        caption='the harvest holds';name='Harvest / '+node;
        note='Leaves fold around the stopped hourglass during the rite. The live input sequence stays readable.';
      }else{
        name='Vocation / Time to choose';caption='time holds';
        note='Two paths open around a suspended star while the choice holds time. This view isolates the underlying game HUD.';
      }
      previousCaption='· '+caption.toUpperCase()+' ·';marker=.25;marks=[18,36,57,99,150];
      // One native time pass per frame, on the cropped HUD. The cinematic
      // camera would run the same pass again with a different time origin.
      const reader=Object.create(r);reader.uiW=480;reader.uiH=300;
      let visible=0;
      step=i=>{
        if(i===15){
          if(time)w.executeSkill(p,inst,{...foe.pos});
          else if(harvest){w.harvestArm(w.localSeat,0);seq=w.harvestSessions[0].seq;}
          else w.timeflow.holdSurface('menu:vocation');
          hold=w.timeflow.overlay();check(hold?.label===caption,'missing hold '+JSON.stringify(hold));
        }
        if(harvest&&i>=54&&i%9===0&&w.harvestSessions.length){
          const s=w.harvestSessions[0],edge=[];edge[seq[s.done]]=true;
          w.harvestFeed(w.localSeat,{edge});
        }
        if(kind==='vocation'&&i===110)w.timeflow.release('menu:vocation');
        w.update(dt);
        const live=!!w.timeflow.overlay();
        if(live){
          entered=true;
          check(time?w.timeflow.actorScale(foe)===mooringChrono(inst).scale:w.timeflow.worldScale()===0,'wrong time scale');
        }else if(entered)unfroze=true;
        trace.push([i,live,w.timeflow.worldScale(),w.timeflow.age]);
        return live;
      };
      stamps.push((tile,i)=>{
        const c=tile.getContext('2d'),old=c.fillText;
        reader.ctx=c;reader.canvas=tile;
        c.fillText=function(s,...a){ink.push(s);return old.call(this,s,...a);};
        const test=!before&&w.timeflow.overlay()&&i>=30&&i%9===0;
        const previous=test&&c.getImageData(210,25,60,50).data;
        reader.drawTimeflow(w,i/60);
        if(test){
          const pixels=c.getImageData(210,25,60,50).data;
          let bright=0;
          for(let b=0;b<pixels.length;b+=4)if(pixels[b]+pixels[b+1]+pixels[b+2]-previous[b]-previous[b+1]-previous[b+2]>240)bright++;
          if(bright>85)visible++;
        }
        c.fillText=old;
        if(w.timeflow.overlay())drawn++;
      });
      verify=()=>{
        if(!before)check(visible>=3,'clock failed to draw '+visible);
        check(drawn&&entered&&unfroze,'missing hold or release '+[drawn,entered,unfroze]);
        check(before===ink.includes(previousCaption),'unexpected time caption '+ink.slice(0,8));
      };
    }
    r.padAim={x:-1e6,y:-1e6};r.directorCinematic=!clock;r.worldOnly=true;r.setBaseZoom(2);
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    w.classClaimNextAt=Infinity;w.flashes=[];w.texts=[];w.notices=[];
    for(let n=0;n<4;n++)cam.render(focus,span);
    ctx.fillText=function(s,...a){ink.push(s);return fill.call(this,s,...a);};
    if(pick){
      r.padAim=w.amalgamPickView()[j%3].pos;cam.render(focus,span);
      check(ink.includes(previousCaption),'missing inspection name');
      r.padAim={x:-1e6,y:-1e6};ink.length=0;
    }
    for(let i=0;i<204;i++){
      const restore=seedGlobalRandom(99213+i);
      try{
        const live=step(i);
        if(i%3)continue;
        if(live)check(!w.flashes.some(f=>f.fx?.startsWith('world:ascent_cloth_')),'unrelated Wardrobe unlock '+i);
        const tile=cam.render(focus,span);
        for(const apply of stamps)apply(tile,i);
        if(live)active++;
        if(i===marks[2])original=cam.still('Earlier feedback',previousCaption,tile);
        if(marks.includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
        tiles.push({tile});
      }finally{restore();}
    }
    verify();check(active>=5,'no active phase');
    const pairing={trace,focus,span},motion=cam.pack(tiles,[{label:name,seconds:marker}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=(sea?[5243,5245]:pick?[1887]:[2870]).map(line=>({file:'src/render/renderer.ts',line}));
    return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,previousCaption,
      recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{
    ctx.fillText=fill;
    [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim]=save;
    reset();
  }
}
// Optional visual QA. Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-mooring-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return row.frames[frame].image;
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=260,h=162;
        c.width=w*5;c.height=h*Math.ceil(list.length/5);
        for(const [i,img] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,0,0,480,300,i%5*w,Math.floor(i/5)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
