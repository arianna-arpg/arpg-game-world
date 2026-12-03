import { makeSimWorld } from '../src/sim/arena';
import { Rng } from '../src/core/rng';
import { ACTIVITY_COVER_POOLS, activityCoverKind, localCoverKinds } from '../src/data/activityDisguises';
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { CURIO_CFG, pickFieldCurioKind } from '../src/engine/fieldCurios';
import { bootFieldCurios, onCurioDoodadStruck, updateFieldCurios, persistedCurioMemoState } from '../src/engine/zoneActivitiesRuntime';
import { doodadRuleOf } from '../src/engine/levelgen';
import { applySnapshot,applyZone,serializeSnapshot,serializeZone } from '../src/net/snapshot';
import { PAINTERS,paintBakedWhole,paintGroupShadows } from '../src/render/vis/painters';
import { paintSurfaceMotion } from '../src/render/vis/surfaceMotion';
import { setBakeScale } from '../src/render/vis/bakeScale';

const subjects={
  scavenger_grave:['shallow_grave','Shallow grave'], wayfarer_fire_cold:['wayfarer_hearth','Wayfarer hearth'],
  smuggler_stash_ready:['smuggler_camp','Smuggler stash'], fallen_zealot_ready:['fallen_adventurer','Fallen zealot'],
  fallen_shieldbearer_ready:['fallen_adventurer','Fallen shieldbearer'], maw_plant_0:['ravenous_maw','Root-maw'],
  maw_idol_0:['ravenous_maw','Carrion idol'], ley_cap_dormant:['ley_capacitor','Ley capacitor'],
  font_shard_void_ready:['wild_font_shard','Void font shard'],font_shard_ley_ready:['wild_font_shard','Ley font shard'],
  font_shard_aether_ready:['wild_font_shard','Astral font shard'],
  sinking_coffer_mud_0:['sinking_coffer','Mud coffer'],sinking_coffer_rift_0:['sinking_coffer','Rift coffer'],
  harvest_amberbole:['harvest','Amberbole harvest'],harvest_marrowheap:['harvest','Marrow harvest'],
};
const tiles={barrow_mound:'crypt',peat_mound:'marsh',firewood_pile:'taiga',log:'forest',hay_bale:'farmland',
  hollow_log:'marsh',bone_pile:'ossuary',stump:'heartwood',bone_mound:'ossuary',standing_stone:'downs',obsidian:'volcanic'};
const tileOverride={fallen_shieldbearer_ready:'farmland',ley_cap_dormant:'karst_reach',font_shard_aether_ready:'karst_reach'};
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
export function catalog(){
  return ACTIVITY_COVER_POOLS.flatMap(pool=>pool.ready.flatMap(ready=>pool.covers.map(({scenery})=>({
    ready,scenery,kind:activityCoverKind(ready,scenery),activity:subjects[ready][0],label:subjects[ready][1],
    tileset:tileOverride[ready]??tiles[scenery],
  }))));
}

// Exercise the normal load/leave/re-enter sequence as well as the pinned
// interaction rigs. No activity weights, site seeds or memory are supplied.
export function naturalReturn(){
  const w=makeSimWorld('warrior',3769), aliases=new Set(catalog().map(r=>r.kind));
  for(let attempt=0;attempt<64;attempt++){
    const tileset=['ossuary','marsh','heartwood','taiga'][attempt%4];
    const id=w.devMintTileset(tileset,13,5,{seed:5431+attempt*479});
    w.loadZone(id);
    const sites=[...w.fieldCurios,...w.harvestNodes];
    const found=sites.find(s=>aliases.has(s.doodad.kind));
    if(!found)continue;
    const kind=found.doodad.kind, key=found.doodad.curioNetId;
    w.loadZone('crossroads');w.loadZone(id);
    if(!w.doodads.some(d=>d.curioNetId===key && d.kind===kind))throw Error('Ordinary zone return lost '+kind);
    return {tileset,kind};
  }
  throw Error('No disguises found on the normal zone-loading path');
}

function rig(row){
  const w=makeSimWorld('warrior',7184), host=w.zoneActivitiesHost();
  let local;
  for(let attempt=0;attempt<28;attempt++){
    const id=w.devMintTileset(row.tileset,13,5,{seed:8194+attempt*457});
    if(!id)throw Error('Unknown tileset '+row.tileset);
    w.loadZone(id);
    local=localCoverKinds(w.doodads.filter(d=>!d.curioNetId));
    if(local.has(row.scenery))break;
  }
  if(!local.has(row.scenery))throw Error('Missing ordinary '+row.scenery+' in '+row.tileset);
  const terrain=w.doodads.filter(d=>!d.curioNetId && !w.harvestNodes.some(n=>n.doodad===d));
  const harvest=row.activity==='harvest';
  const entrance={...w.player.pos}, entryTier=w.player.tier;
  const place=(seed,palette,memo)=>{
    // Fallback placement measures distance from the arriving player. Restore
    // the entrance as a real zone load would, including after a site visit.
    w.player.pos={...entrance};w.player.tier=entryTier;
    w.currentZoneSeed=seed;w.doodads=terrain.slice();w.markDoodadsChanged();
    const spots=[{...entrance}];
    if(harvest){
      w.bootHarvest(w.zone,spots,memo?{harvestSpent:memo}:null,palette);
      return w.harvestNodes;
    }
    bootFieldCurios(host,w.zone,spots,memo,palette);
    return w.fieldCurios;
  };
  for(let seed=700;seed<9000;seed++){
    if(!harvest){
      const rng=new Rng(seed^CURIO_CFG.salt);
      if(rng.next()>=CURIO_CFG.chance)continue;
      rng.int(...CURIO_CFG.count);
      if(pickFieldCurioKind(rng,w.zone.biome,host.isSkySheltered(w.zone))!==row.activity)continue;
    }
    // The original roll and the disguised roll use the same activity stream.
    const candidates=place(seed,local);
    const index=candidates.findIndex(s=>s.doodad.kind===row.kind);
    if(index<0)continue;
    const original=place(seed,new Set())[index];
    if(original?.doodad.kind!==row.ready)throw Error('Disguise changed native selection');
    const site=place(seed,local)[index];
    if(site?.doodad.kind!==row.kind || site.doodad.rot!==original.doodad.rot)throw Error('Unstable disguise');
    return {w,site,index,restore:memo=>place(seed,local,memo)[index],host,seed};
  }
  throw Error('No generated '+row.kind+' in '+row.tileset);
}

async function compare(row,w,site,reference,baseline=false){
  const width=144,height=108,frames=baseline?1:80,fps=12;
  const tile=canvas(width,height),ctx=tile.getContext('2d',{willReadFrequently:true});
  const columns=baseline?1:8;
  const sheets=[0,1,2].map(()=>canvas(width*columns,height*Math.ceil(frames/columns)));
  const pose=reference?.pose??{pos:{...site.doodad.pos},rot:site.doodad.rot,radius:site.doodad.radius};
  const floor=canvas(width,height), ground=floor.getContext('2d'), pos=pose.pos;
  const scale=1.55;
  const position=c=>{c.translate(width/2,height*.57);c.scale(scale,scale);c.translate(-pos.x,-pos.y)};
  if(reference){
    const image=new Image();image.src=reference.floor;await image.decode();ground.drawImage(image,0,0);
  }else{
    position(ground);
    __game.renderer.ground.draw(ground,w,pos.x-width/scale/2,pos.y-height/scale*.57,width/scale,height/scale);
  }
  const env={world:w,ctx,theme:w.zone.theme,time:0};
  const ids=[row.ready,row.scenery,row.kind];
  let quiet=0,active=0,transitions=0,wasLit=false;
  for(let i=0;i<frames;i++){
    env.time=i/fps;
    let ordinary;
    for(const [j,id] of ids.entries()){
      const def=DOODAD_VISUALS[id],prop={...site.doodad,...pose,kind:id};
      ctx.reset();position(ctx);
      if(def.shadow)paintGroupShadows(env,[prop],def.shadow);
      (def.bakeWhole?paintBakedWhole:PAINTERS[def.painter])(env,[prop],def);
      if(def.surfaceMotion)paintSurfaceMotion(ctx,env.time,prop,def.surfaceMotion);
      if(j===1)ordinary=new Uint32Array(ctx.getImageData(0,0,width,height).data.buffer);
      if(j===2){
        const data=new Uint32Array(ctx.getImageData(0,0,width,height).data.buffer);
        const lit=data.some((p,k)=>p!==ordinary[k]);
        if(lit){active++;if(!wasLit)transitions++}else quiet++;
        wasLit=lit;
      }
      const g=sheets[j].getContext('2d'),x=i%columns*width,y=Math.floor(i/columns)*height;
      g.drawImage(floor,x,y);g.drawImage(tile,x,y);
    }
  }
  if(baseline)return {pose,floor:floor.toDataURL(),original:sheets[0].toDataURL(),ordinary:sheets[1].toDataURL()};
  if(!active || !transitions || quiet<frames*.50)throw Error('Reflection or rest missing: '+JSON.stringify({row,quiet,active}));
  return {images:sheets.map(s=>s.toDataURL('image/webp',.94)),quiet,active};
}

function reveal(row,test){
  const {w,site,index,host}=test,d=site.doodad,at=site.pos;
  const guest=makeSimWorld('warrior',819);
  applyZone(guest,serializeZone(w));applySnapshot(guest,serializeSnapshot(w,1));
  const guestKind=()=>guest.doodads.some(p=>p.kind===d.kind && Math.hypot(p.pos.x-d.pos.x,p.pos.y-d.pos.y)<2);
  if(!guestKind())throw Error('Guest did not receive the rolled body');
  w.player.pos={...at};w.player.tier=d.tier??0;
  w.player.invulnerable=true;
  if(row.activity==='harvest'){
    w.harvestArm(w.seats[0],index);
    if(!site.spent || d.kind!==site.def.kind)throw Error('Harvest did not uncover on commitment');
    applySnapshot(guest,serializeSnapshot(w,2));
    if(!guestKind())throw Error('Guest missed the harvest commitment');
    w.harvestSettle(w.harvestSessions[0],'complete');
    if(d.kind!=='harvest_husk')throw Error('Missing husk');
  }else{
    w.fieldCurios=[site]; // isolate the interaction from unrelated generated activities
    switch(row.activity){
      case 'wayfarer_hearth':onCurioDoodadStruck(host,d,w.player,'fire');break;
      case 'ley_capacitor':onCurioDoodadStruck(host,d,w.player,'lightning');break;
      case 'ravenous_maw':{
        const foe=w.createMonster('zombie',2,'enemy');foe.pos={...at};foe.tier=d.tier??0;
        w.actors.push(foe);w.kill(foe,false,w.player);break;
      }
      case 'smuggler_camp':if(site.smuggler.pegDoodad)onCurioDoodadStruck(host,site.smuggler.pegDoodad,w.player,'physical');break;
    }
    for(let i=0;i<240 && d.kind===row.kind;i++){w.time+=1/60;updateFieldCurios(host,1/60)}
    if(d.kind===row.kind)throw Error('Interaction did not reveal '+row.kind);
  }
  applySnapshot(guest,serializeSnapshot(w,3));
  if(!guestKind())throw Error('Guest missed reveal on '+row.kind);
  const after=d.kind;
  if(row.activity==='shallow_grave'){
    for(let i=0;i<Math.ceil(CURIO_CFG.grave.dwellSec*60)+2;i++){
      w.time+=1/60;updateFieldCurios(host,1/60);
    }
    if(d.kind!=='scavenger_grave_dug')throw Error('Grave failed to excavate after uncovering');
    applySnapshot(guest,serializeSnapshot(w,4));
    if(!guestKind())throw Error('Guest missed excavation');
  }
  const memo=Array(index+1).fill(0);memo[index]=row.activity==='harvest'?1:persistedCurioMemoState(site);
  const restored=test.restore(memo);
  if(restored?.doodad.curioNetId!==d.curioNetId || restored?.seed!==site.seed)
    throw Error('Revisit selected a different site for '+row.kind);
  // A zero memory code intentionally resets some encounters on re-entry.
  if(!restored || (memo[index]===0 ? restored.doodad.kind!==row.kind : restored.doodad.kind===row.kind))
    throw Error('Activity memory mismatch on '+row.kind+' code '+memo[index]);
  if(row.activity==='shallow_grave' && restored.doodad.kind!=='scavenger_grave_dug')throw Error('Excavation lost on revisit');
  if(row.activity==='ravenous_maw' && restored.doodad.kind!==after)throw Error('Feeding stage lost on revisit');
  return after;
}

export async function study(row,reference,baseline=false){
  __game.hold(true);
  if(doodadRuleOf(row.kind)!==doodadRuleOf(row.ready))throw Error('Mechanical rules drifted');
  const test=rig(row), result=await compare(row,test.w,test.site,reference,baseline);
  if(baseline)return result;
  const after=reveal(row,test);
  return {...result,after,seed:test.seed};
}

/** The production bodies at normal play scale and in the detail camera.
 * Reuse the original zone floor, pose and theme on subsequent passes. */
export async function graveMaterials(row, reference){
  __game.hold(true);
  const {w,site}=rig(row);
  const width=164,height=104, floor=canvas(width,height), g=floor.getContext('2d');
  if(!reference){
    const {pos,radius,rot}=site.doodad;
    g.translate(width/2-pos.x,height*.58-pos.y);
    __game.renderer.ground.draw(g,w,pos.x-width/2,pos.y-height*.58,width,height);
    reference={pos,radius,rot,theme:w.zone.theme,floor:floor.toDataURL()};
  }else{
    const img=new Image();img.src=reference.floor;await img.decode();g.drawImage(img,0,0);
  }
  const {pos,radius,rot,theme}=reference;
  const neighbors=row.tileset==='crypt'?['bone_cairn','tombstone','burial_mound','burial_mound_dug']:['hollow_log','stump'];
  const ids=[row.scenery,'scavenger_grave','scavenger_grave_dug','shallow_grave',...neighbors];
  const samples={};
  try{
    for(const scale of [1,3]){
      setBakeScale(scale);
      for(const id of ids){
        const tile=canvas(width,height),ctx=tile.getContext('2d'),def=DOODAD_VISUALS[id];
        const prop={kind:id,pos,radius,rot},env={world:w,ctx,theme,time:0};
        ctx.translate(width/2,height*.58);ctx.scale(scale,scale);
        ctx.drawImage(floor,-width/2,-height*.58);ctx.translate(-pos.x,-pos.y);
        if(def.shadow)paintGroupShadows(env,[prop],def.shadow);
        (def.bakeWhole?paintBakedWhole:PAINTERS[def.painter])(env,[prop],def);
        if(def.surfaceMotion)paintSurfaceMotion(ctx,env.time,prop,def.surfaceMotion);
        (samples[id]??={})[scale]=tile.toDataURL();
      }
    }
  }finally{setBakeScale(1)}
  return {reference,samples};
}

/** The real renderer follows one site while its World advances at 60 Hz. */
export function encounter(row){
  const {w,site,host}=rig(row),r=__game.renderer;
  const original={worldOnly:r.worldOnly,directorFocus:r.directorFocus};
  const film=canvas(200*8,128*9),ctx=film.getContext('2d'), at={...site.pos};
  w.player.invulnerable=true;w.player.tier=site.tier;w.fieldCurios=[site];
  w.player.pos={x:at.x+380,y:at.y+90};
  try{
    r.worldOnly=true;r.directorFocus=at;
    for(let i=0;i<72;i++){
      if(i===32){
        w.player.pos={x:at.x+20,y:at.y};
        if(site.hearth)onCurioDoodadStruck(host,site.doodad,w.player,'fire');
      }
      for(let n=0;n<5;n++)w.update(1/60);
      if(i===30 && site.doodad.kind!==row.kind)throw Error('Site uncovered before approach');
      r.render(w);const p=r.toScreen(at),sw=140*r.zoom,sh=sw*128/200;
      ctx.drawImage(r.canvas,p.x-sw/2,p.y-sh/2,sw,sh,i%8*200,Math.floor(i/8)*128,200,128);
    }
  }finally{Object.assign(r,original)}
  if(site.doodad.kind===row.kind)throw Error('Site never uncovered');
  if(row.activity==='shallow_grave' && site.doodad.kind!=='scavenger_grave_dug')
    throw Error('Recorded grave never reached its excavated state');
  return {label:row.label+' · '+row.scenery.replaceAll('_',' '),width:200,height:128,frames:72,fps:12,image:film.toDataURL('image/webp',.93)};
}
