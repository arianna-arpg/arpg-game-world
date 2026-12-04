import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { FIELD_CURIO_DOODAD_VISUALS, GLITTER_HOARD_FORMS } from '../src/data/fieldCurios';
import { ACTIVITY_COVER_POOLS, activityCoverKind } from '../src/data/activityDisguises';
import { BREAKABLE_DOODAD_VISUALS } from '../src/data/breakables';
import { WELL_DOODAD_VISUALS } from '../src/data/wells';
import { SHRINES, ALTARS } from '../src/data/shrines';
import { HARVEST_NODES } from '../src/data/harvest';
import { PUZZLES } from '../src/data/puzzles';
import { PUZZLE_KINDS } from '../src/engine/puzzles';
import { MONSTERS } from '../src/data/monsters';
import { PROCESSION_CFG } from '../src/data/processions';
import { trackRider, trackRiderIds } from '../src/engine/tracks';
import { doodadRuleOf } from '../src/engine/levelgen';
import { GATE_LOOKS } from '../src/data/gateVisuals';
import { OBJECTIVE_SEALS } from '../src/data/zones';
import { makeSimWorld } from '../src/sim/arena';
import { bodySprite, adornSprite, drawLiveParts, lookOf } from '../src/render/vis/body';
import { PAINTERS, CANOPY_PAINTERS, paintBakedWhole, paintGroupShadows, paintLiquidBody } from '../src/render/vis/painters';
import { drawMemoryCache, drawTreasureChest } from '../src/render/vis/containers';
import { VIS_CFG } from '../src/render/vis/visConfig';
import { paintSurfaceMotion } from '../src/render/vis/surfaceMotion';

const width = 144, height = 108, columns = 8, perSheet = 48;
const pos = { x: 540, y: 540 };
let time = 2.75;
let rows, world, floor, tile, ctx;

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export async function start(reference, allActors = false) {
  time = 2.75;
  __game.hold(true);
  world = makeSimWorld('warrior', 6471);
  world.loadZone('crossroads');
  tile = canvas(width, height);
  ctx = tile.getContext('2d', { willReadFrequently: true });
  floor = canvas(width, height);
  const ground = floor.getContext('2d');
  if (reference) {
    if (reference.width !== width || reference.height !== height) throw Error('Reference tile dimensions differ');
    const img = new Image();
    img.src = reference.sheet;
    await img.decode();
    ground.drawImage(img, reference.x, reference.y, width, height, 0, 0, width, height);
  } else {
    const budget = VIS_CFG.ground.bakeBudgetMs, upload = VIS_CFG.ground.asyncUpload;
    try {
      VIS_CFG.ground.bakeBudgetMs = Infinity;
      VIS_CFG.ground.asyncUpload = false;
      ground.translate(-pos.x + width / 2, -pos.y + height / 2);
      __game.renderer.ground.draw(ground, world, pos.x - width / 2, pos.y - height / 2, width, height);
    } finally {
      VIS_CFG.ground.bakeBudgetMs = budget; VIS_CFG.ground.asyncUpload = upload;
    }
  }

  rows = [];
  function add(id, group, family, paint, scale = 1.45) {
    rows.push({ id, group, family, paint, scale });
  }
  const harvest = new Set(HARVEST_NODES.map(n => n.kind).concat('harvest_husk'));
  const hoards = new Set(Object.values(GLITTER_HOARD_FORMS).flatMap(f=>f.covers.map(c=>c.kind)));
  const fieldCovers = new Set(hoards);
  for(const pool of ACTIVITY_COVER_POOLS) for(const ready of pool.ready){
    const group=harvest.has(ready)?harvest:fieldCovers;
    for(const {scenery} of pool.covers) group.add(activityCoverKind(ready,scenery));
  }
  const env = { ctx, world, get time() { return time; }, theme: world.zone.theme };
  for (const [id, def] of Object.entries(DOODAD_VISUALS)) {
    const group = id in FIELD_CURIO_DOODAD_VISUALS || fieldCovers.has(id) ? 'Field activities' : id in WELL_DOODAD_VISUALS ? 'Wells'
      : id in BREAKABLE_DOODAD_VISUALS ? 'Breakables' : harvest.has(id) ? 'Harvest' : 'Zone objects';
    add(id, group, def.painter, () => {
      if (!PAINTERS[def.painter]) throw Error('Missing painter ' + def.painter);
      const prop = { kind:id, pos, radius:17, rot:0 }, props = [prop];
      if (def.shadow) paintGroupShadows(env, props, def.shadow);
      if (def.painter === 'liquid' && VIS_CFG.ground.bakeLiquidBody && !def.params?.liveBody) paintLiquidBody(env, props, def);
      if (def.bakeWhole) paintBakedWhole(env, props, def);
      else PAINTERS[def.painter](env, props, def);
      if (def.surfaceMotion) paintSurfaceMotion(ctx, time, prop, def.surfaceMotion);
      if (def.canopy) CANOPY_PAINTERS[def.canopy.painter](env, prop, 1, def.canopy.params ?? {});
    });
  }
  const nodes = new Set(Object.values(PUZZLE_KINDS).flatMap(k => [k.nodeMonster,k.heartMonster])
    .concat(Object.values(PUZZLES).flatMap(p => [p.node,p.heart])).filter(Boolean));
  for (const id of nodes) if (!MONSTERS[id]) throw Error('Missing puzzle actor ' + id);
  for (const [id, m] of Object.entries(MONSTERS)) {
    const activity = m.passive || m.npcRole || m.spawner || id === PROCESSION_CFG.cartId;
    if (!allActors && !activity && !nodes.has(id)) continue;
    const group = nodes.has(id) ? 'Puzzle actors' : activity ? 'Activity actors' : 'Combat actors';
    add(id, group, m.look ?? m.shape, () => {
      const sprite = bodySprite(m);
      ctx.translate(pos.x, pos.y);
      ctx.drawImage(sprite, -sprite.width/2, -sprite.height/2);
      const def = lookOf(m.look);
      if (def) drawLiveParts(ctx, m, def, time);
      const adorn = adornSprite(m);
      if (adorn) ctx.drawImage(adorn, -adorn.width/2, -adorn.height/2);
    }, Math.min(1.55, 37 / Math.max(1,m.radius)));
  }

  // Isolated snapshots use the actual renderer's object methods, supplying the
  // same view records those methods consume. The interaction rigs run the world.
  const r = Object.create(__game.renderer);
  r.ctx = ctx; r.hudMouse = {x:-1,y:-1}; r.padAim = null;
  r.companionCuePointVisible = () => true;
  const view = fields => Object.assign(Object.create(world), fields);
  const native = (id, family, paint, scale) => add(id, 'World interactions', family, paint, scale);
  for (const def of ALTARS) native(def.id, 'Offering altar', () =>
    r.drawAltars(view({time, altars:[{pos,def,mendTimer:def.mend?.every/2}]})), 1.22);
  for (const def of SHRINES) for (const used of [false,true]) {
    native(def.id + (used ? ' spent' : ' ready'), 'Gift shrine', () =>
      r.drawShrines(view({time,shrines:[{pos,def,used,tier:0}]})));
  }
  for (const kind of Object.keys(GATE_LOOKS)) native(kind, 'Realm gate', () =>
    r.drawRealmGate({pos,kind},time), 0.90);
  for (const state of ['closed','sealed','open']) native(state, 'Treasure chest', () =>
    drawTreasureChest(ctx,pos.x,pos.y,state==='open',1,state==='sealed',time));
  native('Memory cache','Memory cache',()=>{
    ctx.translate(pos.x,pos.y); drawMemoryCache(ctx,17);
    const body = {...MONSTERS.gem_cache, radius:17};
    const look = lookOf(body.look);
    if (look) drawLiveParts(ctx,body,look,time);
  });
  native('Essence font','Font',()=>r.drawFonts(view({time,fonts:[{pos}]})));
  native('Beast tracks','Hunt',()=>r.drawHuntFootprint(view({time,huntFootprintView:()=>({pos})})),1.1);
  for (const state of ['dormant','attuned','besieged']) native(state, 'Waypoint', () =>
    r.drawWaypoint(view({time,waypointPos:pos,discoveredWaypoints:new Set(state==='attuned'?[world.zone.id]:[]),
      leylineView:()=>({besieged:state==='besieged',siphon:{x:pos.x+40,y:pos.y-20}})})),1.1);
  for (const phase of ['dormant','open','collapsing']) native(phase,'Breach',()=>r.drawEncounters(view({
    time,realmGatesView:()=>[],encountersView:()=>[{pos,phase,scale:{maxRadius:42},radius:34,
      def:{veil:{},trigger:{color:'#b685dd',activateRadius:27}}}]})),1.0);
  for (const phase of ['dormant','fissure','chasm']) native(phase,'Fracture',()=>r.drawFractures(view({
    time,fractureView:()=>({phase,color:'#b685dd',origin:pos,head:pos,chasm:pos,crack:[{x:pos.x-45,y:pos.y+10},pos]})})),1.0);
  rows.sort((a,b)=>a.group.localeCompare(b.group)||a.family.localeCompare(b.family)||a.id.localeCompare(b.id));
  return {width,height,columns,perSheet,rows:rows.map(({id,group,family})=>({id,group,family})),
    objectives:Object.keys(OBJECTIVE_SEALS),puzzles:Object.keys(PUZZLES)};
}

export function floorReference() {
  return {width,height,x:0,y:0,sheet:floor.toDataURL('image/png')};
}

export function capture(offset) {
  const slice = rows.slice(offset,offset+perSheet);
  const sheet = canvas(width*columns,height*Math.ceil(slice.length/columns));
  const g = sheet.getContext('2d'), results = [];
  for (const [i,row] of slice.entries()) {
    ctx.reset();
    ctx.translate(width/2,height*0.58); ctx.scale(row.scale,row.scale); ctx.translate(-pos.x,-pos.y);
    try {
      row.paint();
      const pixels=ctx.getImageData(0,0,width,height).data;
      let hash=2166136261, visible=0;
      for (let n=0;n<pixels.length;n++) {
        hash=Math.imul(hash^pixels[n],16777619);
        if ((n&3)===3 && pixels[n]) visible++;
      }
      results.push({hash:hash>>>0,visible});
    } catch(e) { results.push({error:String(e.stack??e)}); }
    const x=i%columns*width, y=Math.floor(i/columns)*height;
    g.drawImage(floor,x,y); g.drawImage(tile,x,y);
  }
  return {results,image:sheet.toDataURL('image/webp',0.94)};
}

function motionFrame(row, at) {
  time = world.time = at;
  ctx.reset();
  ctx.translate(width / 2, height * .58);
  ctx.scale(row.scale, row.scale);
  ctx.translate(-pos.x, -pos.y);
  row.paint();
}

// Fixed camera and floor. Hash only object pixels; a moving backdrop or a
// changing label on the review sheet cannot pass as object animation.
export function measureMotion(offset, clocks) {
  const riders = new Set(trackRiderIds().map(id => trackRider(id)?.kind));
  return rows.slice(offset, offset + perSheet).map(row => {
    const hashes = [];
    for (const at of clocks) {
      motionFrame(row, at);
      const pixels = new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
      let hash = 2166136261;
      for (const pixel of pixels) hash = Math.imul(hash ^ pixel, 16777619);
      hashes.push(hash >>> 0);
    }
    const def = DOODAD_VISUALS[row.id], rule = def && doodadRuleOf(row.id);
    return { id:row.id, group:row.group, family:row.family, poses:new Set(hashes).size,
      hashes, light:!!(def?.light?.flicker || def?.light?.radiance), baked:!!def?.bakeWhole,
      rider:riders.has(row.id), breakable:!!rule?.brittle, surface:def?.surfaceMotion?.kind };
  });
}

export function motionStrip(id, family, frames, fps) {
  const row = rows.find(r => r.id === id && r.family === family);
  if (!row) throw Error('Missing motion subject ' + family + '/' + id);
  const cols = 8, sheet = canvas(cols * width, Math.ceil(frames / cols) * height);
  const g = sheet.getContext('2d');
  for (let i = 0; i < frames; i++) {
    motionFrame(row, i / fps);
    const x = i % cols * width, y = Math.floor(i / cols) * height;
    g.drawImage(floor, x, y);
    g.drawImage(tile, x, y);
  }
  return sheet.toDataURL('image/webp', .92);
}
