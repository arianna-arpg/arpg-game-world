import { Continuity } from './continuity.js';
import { fittings, settlement } from './settlement.js';
export { finishBanks } from './seams.js';
// The same world-space painters are used by the game, scene captures and prop proofs.
// The study's stage is fixed at its finished pass. Position, state and time come from the sim.
import { Tides } from './tides.js';
import { Wild } from './wild.js';
import { village, sails } from './village.js';
import { Sun } from './sun.js';
import { Under } from './under.js';
import { Garden } from './garden.js';
import { Heights } from './heights.js';
import { Nether } from './nether.js';
import { Aether } from './aether.js';
import { Barrow } from './barrow.js';
import { Cross } from './cross.js';
import { Craft } from './craft.js';
import { Linework } from './linework.js';
import { Hearth } from './hearth.js';
import { March } from './march.js';
import { Trials } from './trials.js';
import { Encounters } from './encounters.js';
import { Glimmer } from './glimmer.js';
import { Breakables } from './breakables.js';
import { Hazards } from './hazards.js';
import { Switches } from './switches.js';
import { Ritual } from './ritual.js';
import { Relics } from './relics.js';
import { Finds } from './finds.js';
import { Margin } from './margin.js';
import { Works } from './works.js';
import { Traces } from './traces.js';
import { Depths } from './depths.js';
import { Ways } from './ways.js';
import { Passages36 } from './passages36.js';
import * as Forms from '../../../engine/rockForms';
import { DOODAD_VISUALS as visuals } from '../../../data/doodadVisuals';
import { Offerings } from './offerings.js';
import { plates, regions, gates, mouths, objects } from './catalog.js';

const palettes = { wild:Wild, sun:Sun, under:Under, garden:Garden, heights:Heights,
  nether:Nether, aether:Aether, barrow:Barrow, cross:Cross };
const groundDetails = new Set('mudpot sinter_shelf sulphur_crust steam_pocket regrowth_flush sand ashfield lava magma_core cinder abyssal_rent ember_fissure gore mycelial_mat dune_crest scald_pock void_chasm storm_glass gel_pool flesh_membrane vein_cluster blood_pool chyme_pool villus_bed lash_bed maw_pit nerve_root charnel_pit shallow_grave ley_conduit abyss_crack hate_rent updraft_vent mist_pool mosaic_medallion processional_way storm_funnel petal_drift leaf_mulch comb_wax canopy_shaft taproot_run feeder_root root_hair clay_pan'.split(' '));
// These final drawings already include every stalk and leaf. They belong
// entirely to the game's fading pass, including when a veil is joined.
const completePlants = new Set(['fruiting_tower','risen_bloom','wheat','corn_stand','barley','flax']);
const pools = new Set(['tide_pool','brine_sink','spring_pool']);
const cover = new Set(['grass','flowers','hedgerow','veld_grass','shardgrass','cloudwool_tuft','nightbloom_tuft']);
const banks = new Set('swamp bog mud ice road snowdrift chasm'.split(' '));
// Live sim-controlled doors, molten works, camp/yard fittings and wells have newer painters.
const native = new Set(('water wall door window secret_wall hell_chain hell_chain_pin well commons_well '+
  'impaler_stake shell_crater track_groove hide_rack cistern_spring burial_urn molt_husk '+
  'plated_molt scarab_molt bomber_molt mandible campfire banner_post').split(' '));
const late = new Set(['hay_bale','barrow_mound','peat_mound','geyser']);

export function fieldRoute(k, zone) {
  if(Continuity.handles(k,zone))return ['continuity',zone];
  if(pools.has(k))return k==='spring_pool'?['march',zone]:['sun',k==='brine_sink'?'brine_flats':'strand'];
  if(fittings.has(k))return ['settlement',zone];
  const record = plates[k];
  if ((k==='window'||k==='campfire')&&regions[zone]==='aether')return ['aether',zone];
  if (k==='banner_post'&&zone==='grand_arena')return ['cross',zone];
  if (!record || native.has(k) || visuals[k]?.params?.waterMotion) return null;
  if (banks.has(k)) return ['flow',regions[zone]==='wild'?zone:'meadow'];
  if (groundDetails.has(k)) return record;
  if (late.has(k)) return ['depths',zone];
  const family=regions[zone];
  // A coastal cave borrows its entire kelp crown from the sunlit shore.
  // Crossings also contain deck-only fittings. A shared family does not
  // imply that a sea floor can paint furniture from a town.
  if(k==='giant_kelp' && family==='under') return record;
  if(family==='cross' && (
    (zone==='overboard'||zone==='leviathan_trench') !==
    (k==='kelp'||k==='coral'||k==='sea_rock')))return record;
  if (k==='wheat') return ['margin','farmland'];
  if (['firewood_pile','street_lamp','windmill'].includes(k)) return ['village',zone];
  if (record[0]==='study' && k==='pot_cluster') return ['wild','meadow'];
  if (record[0]==='edge' || record[0]==='study') return null;
  if (family && palettes[record[0]] && (palettes[family].kinds.has(k) ||
    (family!=='cross' && Craft.own.has(k)))) return [family,zone];
  return record;
}

function atelier(env,kit,region) {
  const {ctx,world,time}=env;
  return palettes[kit].atelier(ctx,region,3,Forms,visuals,
    kit==='under'?time:kit==='wild'?undefined:world.walk,world.player?.pos,time);
}

export function fieldBed(k) { return pools.has(k)||banks.has(k)||groundDetails.has(k)||cover.has(k); }

export function paintFieldFloor(env,x,y,w,h) {
  // The settled studies used a sunlit meadow at Lastlight and ochre
  // downs beneath farmland. Keep the original zone for all prop choices.
  const zone=env.world.zone;
  const where=zone.tileset||zone.id;
  const id=where==='farmland'?'downs':where==='lastlight'?'meadow':where;
  const kit=regions[id];
  if(!kit || kit==='cross')return false;
  env.ctx.save();
  try{
    env.ctx.translate(-x,-y);
    atelier(env,kit,id).under({x,y,w,h},[]);
  } finally {env.ctx.restore();}
  return true;
}

export function paintFieldFlow(env,list,x,y,w,h) {
  if(list[0].kind==='magma_core')return true; // the joined, moving crust is painted once, below
  const k=list[0].kind;
  if(pools.has(k)){
    // A spring owns a moving springhead, so it is drawn live below.
    // Tidal and caustic pools retain their individual beds and share the game's live ripples.
    if(k!=='spring_pool'){
      const [,region]=fieldRoute(k,env.world.zone.tileset);
      env.ctx.save();
      try{atelier(env,'sun',region).under({x,y,w,h},list,true)}
      finally{env.ctx.restore()}
    }
    return true;
  }
  if(cover.has(k)) {
    const [kit,id]=fieldRoute(k,env.world.zone.tileset);
    const c=env.ctx;
    c.save();
    try{
      c.lineJoin=c.lineCap='round';
      const art=atelier(env,kit,id);
      if(kit==='wild')art.under({x,y,w,h},list,true);
      if(k!=='grass'&&k!=='flowers')art.bottom(list,env.world.player?.pos);
    }finally{c.restore();}
    return true;
  }
  if (groundDetails.has(k)) {
    const [kit,region]=plates[k];
    env.ctx.save();
    try {atelier(env,kit,region).under({x,y,w,h},list,true);}
    finally {env.ctx.restore();}
    return true;
  }
  if (!banks.has(k)) return false;
  const region=fieldRoute(k,env.world.zone.tileset)?.[1];
  if (!region) return false;
  env.ctx.save();
  try { atelier(env,'wild',region).paint.flows({x,y,w,h},list,k); }
  finally { env.ctx.restore(); }
  return true;
}

function detail(env,d,kit) {
  const {ctx:c,time:t,world:w}=env,k=d.kind,{x,y}=d.pos;
  switch(kit) {
    case 'village': return village(c,d);
    case 'trial': return Trials.world(c,d,t,w.player?.pos);
    case 'encounter': return Encounters.world(c,d,t);
    case 'glimmer': return Glimmer.world(c,d,t,w);
    case 'breakable': return Breakables.world(c,d,t);
    case 'hazard': return Hazards.world(c,d,t);
    case 'march': return March.world(c,d,t,3,w.zone.tileset||w.zone.biome||w.zone.id);
    case 'hearth': return Hearth.world(c,d,t);
    case 'curio': if(k.startsWith('ritual_')) return Ritual.world(c,d,t);
  }
  c.save();
  c.translate(x,y);
  const scale=d.radius/(kit==='ways'?29:kit==='traces'?Traces.size(k):42);
  const size=scale*(['find','margin','work','curio','relic'].includes(kit)?Linework.scale(k):1);
  c.scale(size,size);
  const seed=Wild.seed(x,y);
  try {
    switch(kit) {
      case 'find': return Finds(c,k,0,0,3,d);
      case 'margin': return Margin(c,k,0,0,3);
      case 'ways': return Ways.draw(c,mouths[k],3,t,seed);
      case 'traces': return Traces.draw(c,k,3,t,seed);
      case 'depths': {
        const floor=env.theme.floor||'#625442';
        return Depths.draw(c,k,3,t,seed,[floor,floor,floor]);
      }
      case 'work':
        if(!/^(ward_seal|waystone_|survey_spire)/.test(k)) return Works.draw(c,k,0,0,3,false,d,t);
        return Switches.world(c,d,t);
      case 'relic':
        if(!/^(instrument_|sinking_)/.test(k)) return Relics.draw(c,k,3,t);
        return Switches.world(c,d,t);
      case 'curio': return Switches.world(c,d,t);
      default: throw Error('Missing scenery painter for '+k);
    }
  } finally { c.restore(); }
}

export function paintFieldGroup(env,list) {
  if(!list.length) return false;
  if(Continuity.render(env,list))return true;
  const k=list[0].kind,route=fieldRoute(k,env.world.zone.tileset);
  if(!route || ((k==='banner_post'||k==='campfire')&&list.some(d=>d.furnishing==='camp'))) return false;
  if(completePlants.has(k))return true;
  if(k==='spring_pool'){
    for(const d of list)March.world(env.ctx,d,env.time,3,env.world.zone.tileset);
    return true;
  }
  if(Tides.kinds.has(k)){
    const {ctx,world}=env;
    // Renderer batches are homogeneous. A group of rocks cannot supply its
    // own waterline. Query the same shore and grid that the player occupies.
    for(const d of list){
      const wet=world.doodadsNear?.(d.pos.x,d.pos.y,d.radius*2+12)??world.doodads??[];
      Tides.draw(ctx,world.zone.tileset||route[1],d,wet,Forms,visuals,env.time,world.walk);
    }
    return true;
  }
  // Keep the liquid pass for live ripples, lava heat, blinking and hazard tells.
  if(fieldBed(k) && k!=='grass' && k!=='flowers') {
    const def=visuals[k];
    return cover.has(k)||def?.painter!=='liquid'||!!def.params?.tufts||!!def.params?.blotch;
  }
  const [kit,region]=route,c=env.ctx;
  c.save();
  try {
    c.lineCap=c.lineJoin='round';
    if(palettes[kit]) {
      const art=atelier(env,kit,region);
      art.bottom(list,env.world.player?.pos);
      if(k==='standing_stone')art.upperArt?.(list,env.world.player?.pos);
    }
    else if(kit==='settlement') settlement(env,list,visuals);
    else if(k==='dry_runnel') March.channel(c,list,3);
    else for(const d of list) detail(env,d,kit);
    return true;
  } finally { c.restore(); }
}

export function fieldCrown(k) {
  if(Continuity.crowns.has(k))return true;
  return completePlants.has(k)||k==='windmill'||Wild.upper.has(k)||Sun.top.has(k)||Under.top.has(k)||Garden.crowns.has(k)||Heights.canopy.has(k);
}

export function paintFieldCrown(env,d,fade) {
  const [kit,region]=fieldRoute(d.kind,env.world.zone.tileset);
  env.ctx.save();
  try {
    env.ctx.globalAlpha*=fade;
  if(Continuity.crowns.has(d.kind))return Continuity.render(env,[d],'crown');
    if(completePlants.has(d.kind))detail(env,d,kit);
    else if(d.kind==='windmill')sails(env.ctx,d,env.time);
    else atelier(env,kit,region).upperArt([d],null);
  } finally {env.ctx.restore();}
}

export function paintFieldGate(c,g,time,base) {
  const id=g.riftForm||g.crest||g.court||g.variant||(g.kind==='necropolis'?'ossuary':null);
  const gate=gates[id];
  if(!gate||gate.kind!==g.kind) return false;
  const elapsed=g.openedAt===undefined?time+4:Math.max(0,time-g.openedAt);
  Passages36.paint(c,[{...gate,...g,id,color:g.color??gate.color}],elapsed,base);
  return true;
}


export function fieldObject(c,id,x,y,t,state={}) {
  const spec=objects[id];
  if(!spec)return false;
  c.save();
  try {
    c.translate(x,y);
    c.lineJoin=c.lineCap='round';
    if(state.scale)c.scale(state.scale,state.scale);
    Offerings.draw(c,{...spec,...state,name:null,prompt:null},3,t);
  } finally { c.restore(); }
  return true;
}
