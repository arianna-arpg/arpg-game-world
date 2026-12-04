import { makeSimWorld } from '../src/sim/arena';
import { Rng, withSeededRandom } from '../src/core/rng';
import { bootFieldCurios, onCurioDoodadStruck } from '../src/engine/zoneActivitiesRuntime';
import { CURIO_CFG, CURIO_MEMO_STATE, deriveCurioOutcomeRng, pickFieldCurioKind } from '../src/engine/fieldCurios';
import { GLITTER_HOARD_FORMS, rollGlitterCover } from '../src/data/fieldCurios';
import { doodadRuleOf } from '../src/engine/levelgen';
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { PAINTERS, paintBakedWhole } from '../src/render/vis/painters';
import { paintSurfaceMotion } from '../src/render/vis/surfaceMotion';

function canvas(width,height) {
  const c = document.createElement('canvas'); c.width = width; c.height = height; return c;
}

// Compare real foreground pixels against each object's unlit material.
export function checkReflections() {
  const tile = canvas(72,72), ctx = tile.getContext('2d',{willReadFrequently:true});
  const world = makeSimWorld('warrior', 6471), counts = [];
  for (const id of ['glitter_hoard_log','glitter_hoard_stone']) {
    const def = DOODAD_VISUALS[id], patterns = new Set();
    if (def.light) throw Error('Hoard has a permanent light source: '+id);
    for (const x of [83,213,477]) {
      const item = {kind:id,pos:{x,y:142},radius:18,rot:.58};
      const env = {ctx,world,theme:world.zone.theme,time:0};
      ctx.reset(); ctx.translate(36-x,36-142);
      PAINTERS[def.painter](env,[item],def);
      const base = ctx.getImageData(0,0,72,72);
      env.time = 1.91; ctx.clearRect(x-36,106,72,72);
      PAINTERS[def.painter](env,[item],def);
      if (!ctx.getImageData(0,0,72,72).data.every((v,i)=>v===base.data[i])) throw Error('A glint leaked into the body');
      let pattern='', runs=0, previous=false, litFrames=0;
      for (let i=0;i<420;i++) {
        ctx.putImageData(base,0,0);
        paintSurfaceMotion(ctx,i/30,item,def.surfaceMotion);
        const data=ctx.getImageData(0,0,72,72).data;
        const lit=data.some((v,j)=>Math.abs(v-base.data[j])>8);
        pattern+=lit?'1':'0'; if (lit) litFrames++;
        if (lit && !previous) runs++; previous=lit;
      }
      if (runs<3 || runs>6 || litFrames<25 || litFrames>91 || /1{18}/.test(pattern) || /0{153}/.test(pattern))
        throw Error(id+' sparkle rhythm: '+runs+' glints, '+litFrames+' lit frames');
      patterns.add(pattern); counts.push({id,x,runs,litFrames,frames:420});
    }
    if (patterns.size!==3) throw Error('Neighboring hoards wink in unison');
  }
  // The divided flame lives outside the cached candle artwork.
  const lamp={kind:'candle_stand',pos:{x:36,y:36},radius:18,rot:.3}, def=DOODAD_VISUALS[lamp.kind];
  ctx.reset(); paintBakedWhole({ctx,world,theme:world.zone.theme,time:0},[lamp],def);
  const lampBase=ctx.getImageData(0,0,72,72);
  for(const t of [0,.17,.53,1]) {
    ctx.putImageData(lampBase,0,0); paintSurfaceMotion(ctx,t,lamp,def.surfaceMotion);
    if(ctx.getImageData(0,0,72,72).data.every((v,i)=>v===lampBase.data[i]))throw Error('Unlit candle wick');
  }
  return counts;
}

// Run a generated encounter and cross its trigger through World.update.
function generatedSite(w, biome, kind, cover) {
  const id=w.devMintTileset(biome,13,5,{seed:8194});
  if (!id) throw Error('Zone generation failed: '+biome);
  w.loadZone(id);
  const host=w.zoneActivitiesHost();
  const matches = s => s.kind===kind && (!cover || s.doodad.kind===cover);
  let site=w.fieldCurios.find(matches);
  for(let seed=1000;!site && seed<8000;seed++){
    const rng=new Rng((seed^CURIO_CFG.salt)>>>0);
    if(rng.next()>=CURIO_CFG.chance)continue;
    rng.int(CURIO_CFG.count[0],CURIO_CFG.count[1]);
    if(pickFieldCurioKind(rng,w.zone.biome,host.isSkySheltered(w.zone))!==kind)continue;
    // Clear previous fixture dressing before regenerating a different site roll.
    const previous = new Set(w.fieldCurios.flatMap(s=>[s.doodad,...s.auxDoodads]));
    w.doodads = w.doodads.filter(d=>!previous.has(d));
    w.currentZoneSeed=seed; bootFieldCurios(host,w.zone,[]);
    site=w.fieldCurios.find(matches);
  }
  if(!site)throw Error('Missing field site '+biome+'/'+kind);
  return site;
}

function stampWorld(w,r,ctx,pos,span,i) {
  r.render(w);
  const center=r.toScreen(pos), sw=span*r.zoom, sh=sw*128/200;
  ctx.drawImage(r.canvas,center.x-sw/2,center.y-sh/2,sw,sh,i%8*200,Math.floor(i/8)*128,200,128);
}

export function hoardInPlay(cover='glitter_hoard_log') {
  // Zone encounters and combat also draw random numbers during the approach.
  return withSeededRandom(6173, () => captureHoardApproach(cover));
}

function captureHoardApproach(cover) {
  __game.hold(true);
  const w=makeSimWorld('warrior',6173), r=__game.renderer;
  const site=generatedSite(w,cover==='glitter_field_rock'?'highland':'forest','glitter_hoard',cover);
  const pos={...site.pos}, tile=canvas(200*8,128*12), c=tile.getContext('2d');
  const old={worldOnly:r.worldOnly,directorFocus:r.directorFocus};
  w.player.invulnerable=true; w.player.tier=site.tier;
  w.player.pos=w.clampPos({x:pos.x+110,y:pos.y+42},w.player.radius,site.tier);
  site.glitter.outcome='beetles';
  try {
    r.worldOnly=true; r.directorFocus=pos;
    for(let warm=0;warm<8;warm++)r.render(w);
    for (let i=0;i<96;i++){
      for(let step=0;step<5;step++){
        if(i>=60 && !site.doodad.gone && w.doodads.includes(site.doodad)){
          const dx=pos.x-w.player.pos.x,dy=pos.y-w.player.pos.y,len=Math.hypot(dx,dy)||1;
          w.moveActor(w.player,dx/len,dy/len,1/60);
        }
        w.update(1/60);
      }
      if(i===59 && (site.doodad.gone || !w.doodads.includes(site.doodad)))throw Error('Hoard opened before contact: '+cover);
      stampWorld(w,r,c,pos,120,i);
    }
    if(!site.doodad.gone && w.doodads.includes(site.doodad) && DOODAD_VISUALS[site.doodad.kind]?.surfaceMotion)
      throw Error('Used hoard still draws its sparkle');
    if(!w.actors.some(a=>a.defId==='jewel_beetle'))throw Error('Hoard did not release its contents');
  } finally { Object.assign(r,old); }
  return {width:200,height:128,frames:96,fps:12,image:tile.toDataURL('image/webp',.94)};
}

// Compare the full scenery body at arbitrary rotations with baking on and off.
// Then rebuild an untouched and a spent site through the game's memory reader.
export function checkDisguises() {
  const w=makeSimWorld('warrior',683), tile=canvas(80,80), ctx=tile.getContext('2d',{willReadFrequently:true});
  const env={ctx,world:w,theme:w.zone.theme,time:.67};
  const rows=[];
  for(const [biome,form] of [['forest',GLITTER_HOARD_FORMS.glitter_hoard_log],['highland',GLITTER_HOARD_FORMS.glitter_hoard_stone]]){
    const observed=new Set();
    for(let seed=1;seed<=128;seed++)observed.add(rollGlitterCover(biome,new Rng(seed)).kind);
    if(form.covers.some(c=>!observed.has(c.kind)))throw Error('Unreachable '+biome+' cover');
    for(const {kind,disguise} of form.covers){
      if(!disguise)continue;
      const site=generatedSite(w,biome,'glitter_hoard',kind);
      env.theme=w.zone.theme;
      const spec=DOODAD_VISUALS[kind], plain=DOODAD_VISUALS[disguise.scenery];
      const rule=doodadRuleOf(kind);
      if(spec.light || plain.surfaceMotion || !['hit','touch'].every(v=>rule.brittle?.on.includes(v)))throw Error('Cover rules or lighting drifted');
      let dark=0,lit=0;
      for(const rot of [0,.79,-1.4])for(const bake of spec.bakeWhole?[false,true]:[false]){
        const prop={pos:{x:318,y:104},radius:17,rot,kind};
        function body(def,id) {
          ctx.reset();ctx.translate(40-prop.pos.x,40-prop.pos.y);
          const item={...prop,kind:id};
          (bake?paintBakedWhole:PAINTERS[def.painter])(env,[item],def);
          return ctx.getImageData(0,0,80,80);
        }
        const base=body(plain,disguise.scenery), hidden=body(spec,kind);
        if(!base.data.some(v=>v) || hidden.data.some((v,i)=>v!==base.data[i]))throw Error('Permanent tell on '+kind);
        for(let i=0;i<168;i++){
          ctx.putImageData(base,0,0);paintSurfaceMotion(ctx,i/24,prop,spec.surfaceMotion);
          if(ctx.getImageData(0,0,80,80).data.some((v,j)=>Math.abs(v-base.data[j])>8))lit++;else dark++;
        }
      }
      if(lit===0 || dark<lit*4)throw Error('Hoard reflection does not settle');
      const host=w.zoneActivitiesHost(), seed=w.currentZoneSeed;
      const loot=deriveCurioOutcomeRng(site.seed,0x2f71a5);
      if(site.glitter.outcome!==(loot.next()<CURIO_CFG.glitter.scuttlerChance?'scuttler':'beetles') ||
        site.doodad.rot!==loot.range(0,Math.PI*2))throw Error('Appearance perturbed the outcome stream');
      const memo=w.fieldCurios.map(s=>s.memoState);
      for(const spent of [false,true]){
        const old=new Set(w.fieldCurios.flatMap(s=>[s.doodad,...s.auxDoodads]));
        w.doodads=w.doodads.filter(d=>!old.has(d));w.currentZoneSeed=seed;
        if(spent)memo[site.index]=CURIO_MEMO_STATE.SPENT;
        bootFieldCurios(host,w.zone,[],memo);
        const restored=w.fieldCurios.find(s=>s.seed===site.seed);
        if(restored?.doodad.kind!==(spent?form.remains:kind) || restored.glitter.outcome!==site.glitter.outcome ||
          (spent && (restored.doodad.curioCoverId || DOODAD_VISUALS[restored.doodad.kind].surfaceMotion)))throw Error('Cover revisit mismatch for '+kind);
        if(!spent){
          restored.glitter.outcome='scuttler';
          const count=()=>w.actors.filter(a=>a.defId==='gilded_scuttler').length;
          const starting=count();
          w.strikeSurfaces(w.player,restored.pos,2,undefined,undefined,restored.tier);
          w.strikeSurfaces(w.player,restored.pos,2,undefined,undefined,restored.tier);
          if(count()!==starting+1 || restored.memoState!==CURIO_MEMO_STATE.SPENT)
            throw Error('Repeated strike did not yield exactly one scuttler for '+kind);
        }
      }
      rows.push({kind,lit,dark});
    }
  }
  return rows;
}

export function breachInPlay() {
  const w=makeSimWorld('warrior',6071),r=__game.renderer;
  w.loadZone('crossroads'); w.player.invulnerable=true;
  if(!w.devForceBreachField(false,'fracture'))throw Error('Missing native Breach');
  const enc=w.encounters.find(e=>e.def.veil);
  const focus={...enc.pos};
  const old={worldOnly:r.worldOnly,directorFocus:r.directorFocus};
  const film=canvas(200*8,128*12),c=film.getContext('2d');
  // Place the rolled field in its initial state, then walk the real trigger.
  enc.phase='dormant';enc.veil=undefined;
  w.player.pos=w.clampPos({x:focus.x+150,y:focus.y},w.player.radius,0);
  const seen=new Set();
  try{
    r.worldOnly=true;r.directorFocus=focus;
    for(let i=0;i<96;i++){
      if(i===28)w.player.pos={...focus};
      // Shorten only the open wait so all three animation states fit in one loop.
      if(i===57)enc.timer=.01;
      for(let n=0;n<5;n++)w.update(1/60);
      seen.add(enc.phase);
      stampWorld(w,r,c,focus,270,i);
    }
  }finally{Object.assign(r,old)}
  for(const phase of ['dormant','open','collapsing','closing'])if(!seen.has(phase))throw Error('Missing native phase '+phase);
  return {width:200,height:128,frames:96,fps:12,image:film.toDataURL('image/webp',.94)};
}

export function releaseInPlay(biome,kind) {
  __game.hold(true);
  const w=makeSimWorld('warrior',6173), r=__game.renderer;
  const site=generatedSite(w,biome,kind), d=site.deadfall, seal=site.waystone?.sealDef;
  const old={worldOnly:r.worldOnly,directorFocus:r.directorFocus};
  const film=canvas(200*8,128*5), c=film.getContext('2d');
  w.player.invulnerable=true; w.player.tier=site.tier;
  w.player.pos=w.clampPos({x:site.pos.x+82,y:site.pos.y+40},w.player.radius,site.tier);
  const focus=d ? {x:d.from.x+(d.to.x-d.from.x)*.18,y:d.from.y+(d.to.y-d.from.y)*.18} : site.pos;
  const host=w.zoneActivitiesHost();
  function verifyFlash(expected) {
    if(!w.flashes.some(f=>f.fx==='world:'+expected))throw Error('Missing native material release '+expected);
  }
  try {
    r.worldOnly=true; r.directorFocus=focus;
    for(let warm=0;warm<6;warm++)r.render(w);
    for(let i=0;i<40;i++){
      if(i===9 && seal){
        onCurioDoodadStruck(host,site.doodad,w.player,null);
        if(site.waystone.wear!==1)throw Error('No chipped seal');
        verifyFlash(seal.breakCues?.chip??'waystoneChip');
      }
      if(i===19){
        if(d){
          onCurioDoodadStruck(host,d.chockDoodad,w.player,'physical',true);
          if(!d.sprung || d.chockDoodad)throw Error('Chock did not release');
          verifyFlash(d.dfDef.releaseCue);
        } else {
          onCurioDoodadStruck(host,site.doodad,w.player,seal.weakTo);
          if(site.doodad.kind!==seal.unsealedKind)throw Error('Seal did not break');
          verifyFlash(seal.breakCues?.release??'waystoneShatters');
        }
      }
      stampWorld(w,r,c,focus,d?260:126,i);
      for(let n=0;n<5;n++)w.update(1/60);
    }
  } finally { Object.assign(r,old); }
  return {id:d?.dfDef.id??seal.id, width:200,height:128,frames:40,fps:12,image:film.toDataURL('image/webp',.94)};
}
