import { WATER_SURFACE } from './waterSurface';
// ---------------------------------------------------------------------------
// DOODAD VISUALS — every doodad kind's look, as data. Each entry names a
// painter from the render library (render/vis/painters.ts) plus its params;
// paint ORDER replaces the old hand-sequenced branch chain (liquids under
// pits under bridges under standing objects), `shadow` grants a contact
// shadow, `light` feeds the dynamic light layer, and `canopy` names the crown
// painter for kinds that occlude (drawn above actors, proximity-faded).
//
// Adding a doodad kind = adding one entry here. Colors accept 'theme:<key>'
// (with '|#fallback') so a single entry reskins itself per biome. Kinds with
// no entry draw the warned generic disc — visible first, dressed later.
// ---------------------------------------------------------------------------

import type { DoodadVisualDef } from '../render/vis/painters';
import { ARENA_BOSS_DOORS } from './arenaBossTilesets';
import { TITAN_DOODAD_VISUALS } from './titans';
import { SWARM_RISES, swarmHabitatKind } from './worldMoments';
import { WELL_DOODAD_VISUALS } from './wells';
import { FIELD_CURIO_DOODAD_VISUALS, GLITTER_HOARD_FORMS } from './fieldCurios';
import { ACTIVITY_COVER_POOLS, activityCoverKind } from './activityDisguises';
import { BREAKABLE_DOODAD_VISUALS } from './breakables';

// THE WATER LOOK — one shared params object (the reskin doctrine: hovel/
// goblin_hut for plans, this for liquids). The mirage oasis draws with these
// EXACT rows — same nested objects, by reference — so the lie and the truth
// can never drift apart as water is retuned. (Lily pads stay on water's own
// row: the pad pass is coastline-derived and lush-biome-gated, so a desert
// pool grows none either way — the fake stays faithful where it matters.)
const WATER_LOOK = {
  rim: { color: WATER_SURFACE.rim, alpha: 0.5, grow: 4 },
  core: { color: WATER_SURFACE.deep, alpha: 0.95 },
  fords: { lighten: 0.3, alpha: 0.55 },
  sheen: { color: WATER_SURFACE.highlight },
  waterMotion: true,
};

// The seed-independent ridge on the shared shard body is at (-.18,-.28)R.
const mineralGlint = {kind:'glint', rhythm:'mineral', anchors:[[-.18,-.38]], size:.23, color:'#fff5e7'} as const;
const capSpores = {kind:'spores', rhythm:'stir', anchors:[[0,-.20],[.12,-.10]], size:.07, color:'#dbcfa7'} as const;

const swarmHabitats: Record<string, DoodadVisualDef> = Object.fromEntries(SWARM_RISES.map(motif =>
  [swarmHabitatKind(motif), { painter: 'swarmHabitat', order: 17, params: { motif } }]));

import { FOLD_PHASES } from './foldArt';
import { TOLL_STANDS } from './holdfastArt';
import { ARENA_BINDINGS } from './arenaBindingArt';

export const DOODAD_VISUALS: Record<string, DoodadVisualDef> = {
  ...Object.fromEntries(['idle', 'muster', 'assault', 'held', 'lost'].map(phase =>
    ['borough_signal_' + phase, { painter: 'boroughSignal', order: 54 }])),
  ...Object.fromEntries(['idle', 'muster', 'assault', 'held', 'lost'].map(phase =>
    ['borough_bench_' + phase, { painter: 'boroughSignal', order: 54 }])),
  ...Object.fromEntries(TOLL_STANDS.flatMap(stand => ['ready','paid','sealed','burst','hinge'].map(state =>
    ['toll_' + stand + '_' + state, { painter: 'holdfastStand', order: 54 }]))),
  ...Object.fromEntries(FOLD_PHASES.flatMap(phase => ['pen','bell'].map(role =>
    ['stray_'+role+'_'+phase,{painter:'pastureSignal',order:54}]))),
  borough_embers: { painter: 'boroughSignal', order: 53 },
  ...swarmHabitats,
  altar_plinth: { painter: 'altarBody', order: 58 }, // the native altar pass paints its physical slab
  service_sign_oracle: { painter: 'serviceSign', order: 59, params: { name: 'Oracle’s House', glyph: '◉', color: '#c7adeb' } },
  service_sign_inn: { painter: 'serviceSign', order: 59, params: { name: 'Mireille’s Inn', glyph: '☾', color: '#e4c580' } },
  service_sign_smith: { painter: 'serviceSign', order: 59, params: { name: 'Brandt’s Blacksmithery', glyph: '⚒', color: '#eba977' } },
  service_sign_quests: { painter: 'serviceSign', order: 59, params: { name: 'Quartermaster · Quests', glyph: '!', color: '#9dcbe6' } },
  ...TITAN_DOODAD_VISUALS,
  ...ARENA_BOSS_DOORS,
  ...WELL_DOODAD_VISUALS,
  ...FIELD_CURIO_DOODAD_VISUALS,
  ...BREAKABLE_DOODAD_VISUALS,
  ashen_kennel_gate: {
    painter:'caveMouth',order:55,
    params:{color:'#594239',edge:'#ad7954',material:'stone',glow:'#e18e4d',throat:'#1b1010'},
    light:{radius:-2,color:'#e18e4d',intensity:0.3,flicker:1.2},
  },
  rootwild_seedbed_gate: {
    painter:'caveMouth',order:55,
    params:{color:'#394727',edge:'#839354',material:'wood',glow:'#d7c78c',throat:'#10170c',vines:{color:'#6d8b45'}},
    light:{radius:-2,color:'#d7c78c',intensity:0.25,flicker:1.1},
  },

  // --- Sailing layer (under everything) -----------------------------------
  landmass: { painter: 'landmass', order: 4 },

  // --- Liquid + ground overlays (merged blob silhouettes) -----------------
  // WATER — one hue family, depth told by tone: fords DERIVE from the deep
  // color and meld in as soft gradients (no second water, no cut line). The
  // surface carries gentle shared ripples; larger rings come from moving
  // bodies (renderer motion-FX wakes). Lily pads follow the true coastline.
  water: {
    painter: 'liquid', order: 10,
    params: {
      ...WATER_LOOK,
      pads: { color: '#6ba036', biomes: ['grove', 'meadow', 'isle'] },
    },
  },
  // TERRAIN BLEND LEVER (DoodadVisualDef.blend): each ground family names how
  // hard it meshes into the land — a bog seeps furthest, grass feathers less,
  // a gravel road beds subtlest. One data field per kind; retune freely.
  bog: {
    painter: 'liquid', order: 12,
    blend: { strength: 0.5, feather: 30, color: '#39432a' },
    params: {
      rim: { color: '#39432a', alpha: 0.6, grow: 3 },
      // Core grow stays ≥ 0: the old -8 inset shrank the pour's lattice
      // cells apart and the one body fragmented into visible circles. The
      // two-tone murk now comes from `heart` wells (union-clipped, jittered).
      core: { color: '#46542c', alpha: 0.5 },
      heart: { color: '#66783c', alpha: 0.3 },
      squiggles: { color: '#7a8a4a' },
      bubbles: { color: '#a8bc72' },
    },
  },
  swamp: {
    painter: 'liquid', order: 14,
    blend: { strength: 0.48, feather: 28, color: '#2e3a2a' },
    params: {
      core: { color: '#2e3a2a', alpha: 0.55 },
      scum: { color: '#5c7448' },
    },
  },
  mud: {
    painter: 'liquid', order: 16,
    blend: { strength: 0.42, feather: 24, color: 'theme:mud|#2b2518' },
    params: {
      core: { color: 'theme:mud|#2b2518', alpha: 0.4 },
      blotch: { color: '#181209' },
    },
  },
  sand: {
    painter: 'liquid', order: 18,
    blend: { strength: 0.42, feather: 26, color: 'theme:sand|#c9a86a' },
    params: { core: { color: 'theme:sand|#c9a86a', alpha: 0.4 } },
  },
  // ASHFIELD — the wildfire front's dead wake (creep fabric convert lane):
  // cold char-grey, mud's exact grammar, deliberately NO ember light — the
  // glow is cinder's job; this ground says the danger already passed.
  ashfield: {
    painter: 'liquid', order: 17,
    blend: { strength: 0.44, feather: 26, color: '#2a2624' },
    params: {
      core: { color: '#221f1d', alpha: 0.45 },
      blotch: { color: '#141110' },
    },
  },
  // SCREE WAKE — the landslide front's settling rubble (creep convert lane):
  // pale broken stone in mud's grammar, no glow — the slide already passed;
  // the convert.fade lane dries each pool away (the slope heals itself).
  scree_wake: {
    painter: 'liquid', order: 17,
    blend: { strength: 0.4, feather: 24, color: '#5a5448' },
    params: {
      core: { color: '#6a6355', alpha: 0.42 },
      blotch: { color: '#3e3a30' },
    },
  },
  road: {
    painter: 'gravelPath', order: 20,
    blend: { mode: 'path', strength: 0.3, feather: 12, color: 'theme:road|#574f44' },
    params: { color: 'theme:road|#574f44' },
  },
  // THE TRACK FABRIC's kit (engine/tracks.ts + data/tracks.ts). The groove is
  // a way like the road — carved channel a hazard rides, baked with the
  // ground; the riders draw LIVE through vis/trackLayer.ts (synthetic groups,
  // never in world.doodads) but their looks are ordinary rows here.
  track_groove: {
    painter: 'trackGroove', order: 21,
    blend: { mode: 'path', strength: 0.34, feather: 10, color: '#141a22' },
  },
  shear_disc: { painter: 'shearDisc', order: 50 },
  // AGREEMENT CONTRACT: beamHw/beamHh mirror the rider surface's hw/hh
  // (validation-pinned) — the drawn beam IS the tested rect.
  rime_flail: { painter: 'rimeFlail', order: 50, params: { beamHw: 56, beamHh: 9 } },
  rime_bumper: {
    painter: 'bumperDome', order: 46,
    light: { radius: -2.0, color: '#9fd8ec', intensity: 0.45 },
  },
  // The quarry's standing argument (the mass fabric): the bumper dome in
  // old sarsen — same live rim, no glaze, no lamp; stone keeps its counsel.
  sarsen_bumper: {
    painter: 'bumperDome', order: 46,
    params: { body: '#8f8874', rim: '#d8cc9a', core: '#6f6a58' },
  },
  // THE TRAPWORKS kit (engine/trapworks.ts + data/trapworks.ts): the sunken
  // city's mechanisms in old bronze and moss-bitten stone. Saw, fan, boulder
  // and dart are track RIDERS (drawn live via vis/trackLayer.ts); the rest
  // are standing tells. Verdigris-warm palette on purpose — the same machine
  // grammar as the Winter King's court, in a dead civilization's metal.
  ruin_sawblade: {
    painter: 'shearDisc', order: 50,
    params: { body: '#8a7a52', edge: '#d0c084', hub: '#4a4232', teeth: 12 },
  },
  // AGREEMENT CONTRACT: beamHw/beamHh mirror the rider surface's hw/hh
  // (validation-pinned) — the drawn arm IS the tested rect.
  ruin_fanblade: {
    painter: 'rimeFlail', order: 50,
    params: { material: 'metal', beamHw: 62, beamHh: 10, body: '#8a7a52', edge: '#d8c890' },
  },
  // The ONE great arm — heavier metal, brighter edge (the longest warn arc
  // in the kit deserves the most readable blade).
  ruin_greatblade: {
    painter: 'rimeFlail', order: 50,
    params: { material: 'metal', beamHw: 96, beamHh: 14, body: '#7a6a46', edge: '#e0d0a0' },
  },
  // The blunt sweeper bar — deliberately EDGELESS bronze (its payload is the
  // carry, not the cut; the look must not promise a wound it doesn't deal).
  ruin_sweeparm: {
    painter: 'rimeFlail', order: 50,
    params: { material: 'metal', beamHw: 70, beamHh: 9, body: '#8a7a52', edge: '#b8a878' },
  },
  // The lattice's short arm.
  ruin_scythe: {
    painter: 'rimeFlail', order: 50,
    params: { material: 'metal', beamHw: 28, beamHh: 8, body: '#8a7a52', edge: '#d0c084' },
  },
  ruin_boulder: {
    painter: 'rollingStone', order: 51,
    params: { body: '#8a8168', edge: '#c0b088', scar: '#3e382c' },
  },
  ruin_dart: {
    painter: 'dartBolt', order: 52,
    params: { body: '#6e5a3a', head: '#d8cba0', fletch: '#3a4a3a' },
  },
  // The pressure plate: a worn slab a half-tone off the floor. The hidden
  // variant sits nearly flush (sink) — vis/trapLayer.ts resolves it close-up.
  ruin_plate: {
    painter: 'floorPlate', order: 24,
    params: { body: '#7a7260', rim: '#443e34', boss: '#988c6a' },
  },
  ruin_plate_hidden: {
    painter: 'floorPlate', order: 24,
    params: { body: '#6e6858', rim: '#57503f', boss: '#6e6858', sink: 0.22 },
  },
  // The sprung false floor — a true pit (DoodadRule.fall), wearing the same
  // chasmPit lip-stone law every drop in the game wears: drawn == tested.
  ruin_floor_gap: {
    painter: 'chasmPit', order: 40,
    params: {
      rim: { color: '#5a5444', alpha: 0.5, grow: 6 },
      core: { color: '#050508' },
      cracks: {},
      ledges: {},
      mist: { color: '#6a7a5a', alpha: 0.06 },
    },
  },
  // The perched boulder at a runway's head — the Indiana-Jones tell: you SEE
  // the stone waiting before you ever find the plate that frees it.
  // (No bakeWhole — see THE ROCK GRAMMAR note at `rock`: the boulder family
  // stays live; a one-per-runway set-piece has no volume to win besides.)
  boulder_cradle: {
    painter: 'boulder', order: 52, shadow: 0.5,
    params: { color: '#8a8168' },
  },
  // The tripwire's ANCHOR — the wire ward's only visible part: a bolted cleat
  // in the masonry with its run of taut links marching in along the wire's
  // bearing (the doodad's `rot` IS that bearing — the titan-chain painter's
  // own contract, here in the city's verdigris instead of hell's rust). Laid
  // in facing PAIRS, one per wall, so the two runs meet mid-hall and the
  // corridor reads STRUNG from either mouth. No DoodadRule row on purpose:
  // the unlisted default ('ground') is exactly what a chain lying on the
  // flagstones is — never blocking, never walk-gated off the wall it bolts to.
  ruin_tripwire: {
    painter: 'groundChain', order: 25,
    params: { iron: '#8a7a52', rust: '#5c6a3e', plate: '#4a4232' },
  },
  // The dart maw: the watcher-stone gaze slab re-cut as a carved face whose
  // eye TRACKS you — the wall that watches is the wall that spits.
  dart_maw: {
    painter: 'watcherStone', order: 53, shadow: 0.5, longShadow: 1.1,
    params: { color: '#7d7666', edge: '#3e382c', iris: '#7aa06a' },
  },
  // The ruin lever: the switch lane's VISIBLE tier — the maw's own watcher
  // family stood free as a small switch stone, its iris the spring-amber
  // accent so the mechanism reads as a NOTICE at a glance (the hidden
  // plate stays the secret; this one is meant to be seen and answered).
  ruin_lever: {
    painter: 'watcherStone', order: 53, shadow: 0.5,
    params: { color: '#8a8172', edge: '#3e382c', iris: '#e8b45a' },
  },
  // LAVA reads as FIRE UNDER PACK ICE now: hot hearts glow up through the
  // merged flow, dark crust plates ride the surface with melt seams burning
  // at their edges, crawl-glow wanders beneath. One body, like water.
  lava: {
    painter: 'liquid', order: 22,
    params: {
      rim: { color: '#ff5a1e', alpha: 0.6, grow: 4 },
      core: { color: 'theme:lava|#7a1a08', alpha: 1 },
      melt: { hot: '#ff8a3a', crust: '#2a0f06' },
      crawl: { color: '#ffb04a' },
    },
    light: { radius: -1.8, color: '#ff6a26', intensity: 0.55 },
  },
  // MAGMA CORE — the WALL the lava-liquid no longer is: dense slag plates
  // over a furnace heart, rim burning hard so the barrier reads "do not
  // cross" at a glance (the caldera's spiral is built from this).
  magma_core: {
    painter: 'liquid', order: 23,
    params: {
      rim: { color: '#ff7a2a', alpha: 0.85, grow: 5 },
      core: { color: '#3a1206', alpha: 1 },
      melt: { hot: '#ffb04a', crust: '#160a05' },
      crawl: { color: '#ff8a3a' },
    },
    light: { radius: -2.2, color: '#ff7a2a', intensity: 0.65 },
  },
  // CINDER = a cooling coal bed: the merged field carries dense ember
  // glints, each pulsing on its own clock — coals, readable as coals.
  cinder: {
    painter: 'liquid', order: 24,
    params: {
      rim: { color: '#2a1a12', alpha: 0.55, grow: 3 },
      core: { color: '#241610', alpha: 0.5 },
      embers: { color: '#ff7a2a', density: 0.34 },
    },
    light: { radius: -1.2, color: '#ff7a2a', intensity: 0.16, flicker: 1.8 },
  },
  // --- The hell-steppes kit (the Underworld's scorched marches) ------------
  // TITAN CHAINS lie flat on the crust (ground order, under standing objects).
  hell_chain: {
    painter: 'groundChain', order: 36,
    params: { iron: '#3c3a40', rust: '#7a3a1e', plate: '#2c2a30' },
  },
  // ABYSSAL RENTS: the steppes' bottomless tears — the chasmPit drop in hell's
  // palette: warm-black wells, ember mist, a fire-glow breathing from below.
  abyssal_rent: {
    painter: 'chasmPit', order: 38,
    params: {
      rim: { color: '#4a2012', alpha: 0.5, grow: 6 },
      core: { color: '#070204' },
      bands: 2,
      cracks: { chance: 0.6 },
      ledges: {},
      mist: { color: '#c96a3a', alpha: 0.07 },
      glow: { color: '#ff5a1a', alpha: 0.16 },
    },
    light: { radius: -1.4, color: '#ff5a1a', intensity: 0.2, flicker: 1.4 },
  },
  // EMBER FISSURES: small crust-rents all crack and glow — the fire underneath
  // showing through (no shelf terrace at this scale: bands 0).
  ember_fissure: {
    painter: 'chasmPit', order: 39,
    params: {
      rim: { color: '#3a1a10', alpha: 0.5, grow: 4 },
      core: { color: '#120507' },
      bands: 0,
      cracks: { chance: 0.9, color: '#c94a16' },
      glow: { color: '#ff6a1e', alpha: 0.3 },
    },
    light: { radius: -2.2, color: '#ff5a16', intensity: 0.3, flicker: 2.6 },
  },
  // GATE STAIRS: the descent off a gate terrace — fortress stone matching the
  // rampart masonry it leaves, ember light seeping from the riser seams.
  gate_stair: {
    painter: 'stairFlight', order: 42,
    params: {
      stone: '#4a4752', edge: '#16131d',
      glow: { color: '#ff8a3a', alpha: 0.22 },
    },
  },
  hell_fin: {
    painter: 'finBlade', order: 52, shadow: 0.6, longShadow: 1.5,
    params: {
      color: 'theme:obstacle|#2c1a16', material: 'stone',
      emberEdge: { color: 'theme:accent|#ff7a2a', alpha: 0.45 },
    },
  },
  impaler_stake: {
    painter: 'impaler', order: 53, shadow: 0.5, longShadow: 1.6,
    params: { wood: '#382018', husk: '#191013', wrap: '#3a3026' },
  },
  // THE GRIP KIN's ground argument (the grab fabric, engine/grab.ts):
  // sharpened fen-stakes wearing what the wranglers didn't keep. The
  // impaler painter verbatim in wetland timber — the terrain half of the
  // throw payoff (speed-gated contact rule in data/tracks.ts: walkers
  // pick through free; anything HURLED through is shredded).
  gore_stakes: {
    painter: 'impaler', order: 53, shadow: 0.45, longShadow: 1.5,
    params: { wood: '#4a3626', husk: '#241a14', wrap: '#3c3226' },
  },
  gore: {
    painter: 'liquid', order: 26,
    params: {
      rim: { color: '#3a0a12', alpha: 0.6, grow: 3 },
      core: { color: '#5a1420', alpha: 0.82 },
      glisten: { color: '#e8a8b0' },
    },
  },
  // --- THE WARFRONT DRESS (paintersWarfront.ts — Bhorog's siege-works) -----
  // The signature pock: strewn at generation for the OLD war, planted live
  // by impact dress (hellshot_volley) for the one happening to you.
  shell_crater: {
    painter: 'shellPock', order: 24,
    params: { char: '#241d1a', rim: 'theme:obstacle|#4a3a2c', ember: '#b8502a' },
  },
  // The levin pock (levinshot_volley's impact dress): the same blast shape
  // where lightning grounded — fused glass-blue in the char instead of
  // embers, the storm crown's signature underfoot.
  levin_scar: {
    painter: 'shellPock', order: 24,
    params: { char: '#1a1d24', rim: 'theme:obstacle|#3a4048', ember: '#8ad0e8' },
  },
  gabion: {
    painter: 'gabion', order: 51, shadow: 0.4,
    params: { wicker: '#5a4632', earth: '#403228' },
  },
  siege_shot: {
    painter: 'shotPile', order: 50, shadow: 0.4,
    params: { stone: '#2a2226', ember: '#ff7a3a' },
    light: { radius: -1.6, color: '#ff6a2a', intensity: 0.18, flicker: 1.8 },
  },
  siege_wreck: {
    painter: 'siegeWreck', order: 54, shadow: 0.5, longShadow: 1.3,
    params: { timber: '#4a3626', char: '#241d1a', iron: '#55505c' },
  },
  // The country's own furniture (demon_banner stays invasion weather-dress).
  war_standard: {
    painter: 'warStandard', order: 55, shadow: 0.45, longShadow: 1.7,
    params: { cloth: '#8a3a2a', pole: '#3a3026', sigil: '#e8c060' },
  },
  // The armored way DOWN into the Ordnance Yard (data/sidezones.ts) —
  // the caveMouth vocabulary in iron-bound charcoal, ember seeping at the
  // throat: the den-gate law, dressed for the magazine.
  powder_magazine: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#3a2e26', edge: '#5e4630', material: 'stone',
      glow: '#ff8a3a', throat: '#0c0806',
      teeth: {}, rubble: {},
    },
    light: { radius: -2.2, color: '#ff8a3a', intensity: 0.32, flicker: 2 },
  },
  // THE HYPHAL NETWORK: the fungal floor is a living circuit — filaments
  // crawl out of the mat and nutrient pulses travel the strands.
  mycelial_mat: {
    painter: 'hyphae', order: 28,
    params: { base: '#6fae4a', strand: '#9fd47a', pulse: '#d8ffb0' },
    light: { radius: -1.3, color: '#8fd06f', intensity: 0.14 },
  },
  // The JUNGLE WALL you fire through — a woven creeper tangle now, not the
  // old flat disc-in-a-disc: lobed mat, escaping tendril curls, leaf pairs
  // (the thicket wraps its bramble in this mat; mire/jungle roll it alone).
  vines: {
    painter: 'vineMat', order: 30, bakeWhole: 'static',
    params: {
      mat: '#1f3a1c', strand: '#3a6428', leaf: '#4a7a30',
      bloom: { color: '#c8b0e0', chance: 0.1 },
    },
  },
  ice: {
    painter: 'liquid', order: 32,
    params: {
      rim: { color: '#e8f4fc', alpha: 0.32, grow: 3 },
      core: { color: '#bcd8e8', alpha: 0.28 },
      glassSheen: { color: '#ffffff' },
    },
  },
  heat_shimmer: {
    painter: 'shimmer', order: 34,
    params: { color: '#ffe8c0' },
  },
  // (fog_bank visuals RETIRED: volumetric fog is the LIVING fog fabric —
  //  render/vis/fogLayer.ts draws roaming banks; no doodad entry.)

  // --- The doodad kingdom (round 4) ----------------------------------------
  flowers: {
    painter: 'liquid', order: 46,
    params: {
      core: { color: '#5c3a5c', alpha: 0.14 },
      tufts: { color: '#d88ab8' },
    },
  },
  // NO bakeWhole (2026-07-28 doodad-raster attribution): a liquid row's
  // rim/core ARE paintLiquidBody statics, already baked into the ground
  // chunks (liquidBodyIsLive false — this row rides the 'ground-bake'
  // family via its blend). The renderer's bakeWhole branch REPLACES the
  // live painter call, so a sprite here would bake nothing at best and
  // vanish the body outright wherever bakeLiquidBody is off — and blobPath
  // merges neighboring drifts into one bank a per-doodad blit would shatter.
  snowdrift: {
    painter: 'liquid', order: 21,
    blend: { strength: 0.3, feather: 26, color: '#e6eef6' },
    params: {
      rim: { color: '#f0f6fc', alpha: 0.22, grow: 3 },
      core: { color: '#dce8f2', alpha: 0.22 },
    },
  },
  // Reed beds ride the kelp painter's ribbon blades, standing straighter and
  // thinner, tipped with cattail seed heads.
  // Reeds ride the kelp painter as a WHOLE-SPRITE sway bake (the fern
  // recipe): the blades bake once per variant, the shear supplies the sway —
  // a reed shoreline was 3-5 live-stroked blades per doodad per frame.
  reeds: { painter: 'kelp', order: 48, bakeWhole: 'sway', params: { color: '#5a7a3a', reed: true } },
  web: { painter: 'web', order: 42, params: { color: '#d8d4c8' } },
  cactus: {
    painter: 'cactus', order: 53, shadow: 0.6, longShadow: 0.8,
    params: { color: '#4a7a3c' },
  },
  // The dune sea's marching combs — recipe-planted along dunefield rails.
  // The duneface REGION beneath is the collision truth; this is the light on
  // it. Ground-order (36): terrain art, never furniture. No contact shadow —
  // a dune does not stand on the sand, it IS the sand.
  dune_crest: {
    painter: 'duneCrest', order: 36, bakeWhole: 'static',
    params: { sand: 'theme:sand|#c9a86a' },
  },
  // --- THE GLASSPAN KIT (saltflat furniture) --------------------------------
  salt_pillar: {
    painter: 'saltPillar', order: 52, shadow: 0.5, longShadow: 0.9,
    params: { salt: 'theme:sand|#e0d4a8' },
  },
  // Lightning-fused pan glass: the fulgurite's shard painter in sea-glass
  // tones, a cold gleam in all that heat (brittle — it sings apart).
  glass_shard: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.4,
    params: { points: 4, color: '#bcd8d4', material: 'crystal', coreGlow: { color: '#e8fff8' } },
  },
  // --- The hive kit (the Seethe's warren-country) ---------------------------
  // Waxed chitin heaved into a tower: the shard painter in carapace tones,
  // resin light caught along the seams (baked whole — the pulse rides the
  // light layer, never the sprite).
  hive_spire: {
    longShadow: 0.9,
    painter: 'shard', order: 53, bakeWhole: 'static', shadow: 0.55,
    params: { points: 5, color: 'theme:obstacle|#6a4526', material: 'chitin', edgeGlow: { color: '#e8a84a', alpha: 0.3 } },
  },
  resin_node: {
    painter: 'pod', order: 52, shadow: 0.45,
    params: { form: 'resin', body: '#8a5e2a', glow: '#e8a84a', aspectY: 1.12, glowY: -0.18, glowR: 0.5, pulseRate: 0.8 },
    light: { radius: -1.7, color: '#e8a84a', intensity: 0.12, flicker: 0.8 },
  },
  // A resin-set clutch: the pot-cluster painter reading as waxed eggs.
  egg_clutch: {
    painter: 'potCluster', order: 51, shadow: 0.35,
    params: { clay: '#d8c9a2', material: 'chitin', shell: true },
  },
  brood_husk: { painter: 'bones', order: 51, params: { color: '#c9b088' } },
  // A roost mast (THE MURMURATION): a resin-lacquered pole flying a molted
  // wing-membrane — the banner painter's streaming cloth in pale chitin
  // gold, so the flock's furniture waves even when the flock is away.
  roost_mast: {
    painter: 'bannerPost', order: 53, shadow: 0.4, longShadow: 1.3,
    params: { cloth: '#e6d0a0' },
  },
  bone_arch: {
    painter: 'boneArch', order: 54, shadow: 0.55, longShadow: 1.1,
    params: { bone: '#d8ccb0' },
  },
  // Walk-under shade (rule.occlude feeds World.isShaded): poles + thrown
  // shadow below, the striped cloth fly above on the canopy pass — LIVE
  // (not CANOPY_STATIC) so cloth and poles share the instance's rotation.
  sun_awning: {
    painter: 'awningPoles', order: 49,
    params: { pole: '#6a5636' },
    canopy: { painter: 'awningCloth', params: { cloth: '#b8683a', stripe: '#e8d8b0' } },
  },
  // The buried village's descent: the cave-mouth painter in sandstone — no
  // vines (deserts stay bare; the painter's theme gate skips them), an amber
  // votive glow so the one door still kept reads KEPT.
  vault_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#6a5834', edge: '#927448', material: 'stone',
      glow: '#e8b060', throat: '#0f0a04',
      teeth: {}, rubble: {},
    },
    light: { radius: -2.2, color: '#e8b060', intensity: 0.32, flicker: 1.8 },
  },
  // The tomb-dynasty's descent: the same sandstone mouth wearing its RANK —
  // paler dressed stone, a gilt votive burning steadier than the vault's
  // (someone still tends these doors), the throat black as interment.
  sepulcher_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#8a7448', edge: '#b09660', material: 'stone',
      glow: '#f0cc70', throat: '#0a0703',
      teeth: {}, rubble: {},
    },
    light: { radius: -2.2, color: '#f0cc70', intensity: 0.38, flicker: 0.9 },
  },
  // THE UNSEALING's door (runtime kit): SEALED = a gilt-edged monolith slab
  // (the slab painter's monolith, dressed in dynasty gold over pale stone);
  // OPEN = the same threshold as a lit mouth — the interment dark behind it
  // finally showing, a steady grave-gold glow where the seal used to be.
  regent_door: {
    painter: 'slab', order: 55, shadow: 0.65, longShadow: 1.3,
    params: { shape: 'monolith', fill: '#cfc4ac', edge: '#e8c060' },
  },
  regent_door_open: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#cfc4ac', edge: '#e8c060', material: 'stone',
      glow: '#ffd890', throat: '#060402',
    },
    light: { radius: -2.4, color: '#ffd890', intensity: 0.5, flicker: 1.2 },
  },
  // The four talismans: cold iron bowls until their seal-bearers fall — the
  // LIT face is the flare, burning grave-gold and steady (low flicker: this
  // is a ledger, not a campfire).
  regent_brazier: {
    painter: 'campfire', order: 53, shadow: 0.5,
    params: { bowl: true, cold: true },
  },
  regent_brazier_lit: {
    painter: 'campfire', order: 53, shadow: 0.5, longShadow: 0.6,
    params: { bowl: true },
    light: { radius: -6, color: '#ffd890', intensity: 0.6, flicker: 1.4 },
  },
  // THE MIRAGE KIT: light, not matter — no shadow on purpose (a shadow is
  // exactly what a mirage cannot afford), drawn late so the lie sits over
  // the terrain it's telling you about.
  // THE MIRAGE OASIS — the desert's cruelest promise wears REAL water's
  // exact face (WATER_LOOK, the shared object): same body, same theme tint,
  // same drifting sheen, at water's own paint order. Now that wading
  // genuinely quenches the sunscorch (water's douse row), this lie has
  // TEETH: you see the pool, you commit the trek, and at arm's reach the
  // brittle 'near' pop scatters it exactly as ever. The tells are honest
  // and small, for veterans to learn: a rare half-beat FLICKER (the
  // generic liquid illusion lever — alpha dip + sideways shear on a seeded
  // clock), no wet shore, and no palms — the haven court's green only ever
  // gathers around true pools. (Flicker implies a live body, so the pool
  // never bakes into floor chunks and vanishes clean on the pop.)
  mirage_oasis: {
    painter: 'liquid', order: 10,
    params: { ...WATER_LOOK, flicker: { every: 3.2, len: 0.12, dip: 0.45 } },
  },
  // The bastion and caravan stay DISTANT promises — pale silhouette stacks
  // shimmering over the heat line (mirageGhost): their lie is the horizon's,
  // not the waterline's.
  mirage_bastion: { painter: 'mirageGhost', order: 56, params: { form: 'bastion' } },
  mirage_caravan: { painter: 'mirageGhost', order: 56, params: { form: 'caravan' } },
  // deadTree is pure position-seed (no time reads) — bakeWhole blits it;
  // variant hash keeps neighboring snags distinct. Un-baked, the 1.5k
  // 'tree' bodies of a briar forest live-stroked gnarled limbs per frame.
  dead_tree: {
    painter: 'deadTree', order: 54, shadow: 0.55, longShadow: 1.0, bakeWhole: 'static',
    params: { color: '#4a4038' },
  },
  // CHARRED SNAG — what the wildfire front leaves of timber: the dead
  // tree's silhouette in charcoal (painter REUSED; the swap is one kind
  // write + one visuals row, exactly the vocabulary doctrine).
  charred_snag: {
    painter: 'deadTree', order: 54, shadow: 0.5, longShadow: 1.0, bakeWhole: 'static',
    params: { color: '#26211e' },
  },
  stump: {
    painter: 'stump', bakeWhole: 'static', order: 52, shadow: 0.5,
    params: { color: '#8a6e48' },
  },
  log: {
    painter: 'log', bakeWhole: 'static', bakeScope: 1.95, order: 52, shadow: 0.55,
    params: { color: '#5e4a32', moss: 'theme:tree|#3c5c2e' },
  },
  geyser: {
    painter: 'vent', order: 50, longShadow: 0.5,
    params: { rim: '#3a4a4e', throat: '#152226', hot: '#7fd0e8', core: '#e8fbff' },
    light: { radius: -2.6, color: '#9fe0f0', intensity: 0.3, flicker: 2.8 },
  },
  // THE TIMED GEYSER's mouth (engine/geysers.ts beat_vent — the Scald
  // Basin's beat fixture; painter REUSED, the charred-snag doctrine): a
  // travertine-rimmed spring pool in the basin's mineral palette — visibly
  // NOT the marsh's dark solid vent nor the Ascent's sky_geyser (the
  // namespace-triple distinctness, charter card 7). The live broil/column
  // draw in render/vis/geyserLayer.ts off the same pure clock the engine
  // tests — this row is only the standing mouth.
  beat_vent: {
    painter: 'vent', order: 49, longShadow: 0.3,
    params: { rim: '#b8ad92', throat: '#1e4a50', hot: '#54c8d8', core: '#eafcff' },
    light: { radius: -2.2, color: '#a8ecf4', intensity: 0.22, flicker: 1.6 },
  },
  // The lob comets' drying splash (World.plantImpactDress via the geyser
  // burst fan): the shell pock re-tinted wet — dark scald ring, mineral
  // rim, steam-cyan heart. Transient by construction (evap).
  scald_pock: {
    painter: 'shellPock', order: 24,
    params: { char: '#31413e', rim: 'theme:obstacle|#8f8a76', ember: '#7fd8dc' },
  },
  bone_pile: { painter: 'bonePile', bakeWhole: 'static', order: 51,
    params: { bone: '#c3b59b', dark: '#685a49', depth: 0, skulls: 1 } },
  brazier: {
    painter: 'campfire', order: 53, shadow: 0.5, longShadow: 0.6,
    params: { bowl: true }, // an iron fire-bowl, not a ring of stones
    light: { radius: -5.5, color: '#ffb45e', intensity: 0.55, flicker: 5 },
  },
  standing_stone: {
    painter: 'slab', bakeWhole: 'static', order: 54, shadow: 0.65, longShadow: 1.2,
    params: { shape: 'stele', fill: 'theme:obstacle', edge: 'theme:obstacleEdge' },
  },
  // The wayfarer kit — roadside & village-story furniture.
  weathered_statue: {
    painter: 'statue', order: 54, shadow: 0.6, longShadow: 1.5, raisedSurface: .92,
    params: { stone: '#aca28e', moss: '#5a6e42', relief: .32, weathering: .55 },
  },
  wayshrine: {
    painter: 'wayshrine', order: 55, shadow: 0.45, longShadow: 0.9,
    params: { stone: '#7e7668', roof: '#4e4438', flame: '#ffd890' },
    light: { radius: -4.2, color: '#ffd890', intensity: 0.4, flicker: 3.2 },
  },
  gallows: {
    painter: 'gallows', order: 55, shadow: 0.5, longShadow: 1.8,
    params: { wood: '#5c4a34', rope: '#a89468' },
  },
  // The gloam roadside's iron cage-post (paintersGloam) — had its painter
  // all along, never a registry row; the last warned fallback disc, closed.
  gibbet: {
    painter: 'gibbet', order: 55, shadow: 0.5, longShadow: 1.6,
    params: { iron: '#3a3a42', wood: '#4a3e2e' },
  },
  fishing_rack: {
    painter: 'fishingRack', order: 53, shadow: 0.35, longShadow: 0.8,
    params: { wood: '#6a5a40', fish: '#b0a284' },
  },
  charcoal_mound: {
    painter: 'kilnMound', order: 50, shadow: 0.4, longShadow: 0.4,
    params: { earth: '#3c342a', ember: '#ff9a48' },
    light: { radius: -2.4, color: '#ff9a48', intensity: 0.3, flicker: 2.2 },
  },
  grass: {
    painter: 'liquid', order: 47,
    blend: { strength: 0.38, feather: 22, color: 'theme:grass|#3e5c30' },
    params: {
      core: { color: 'theme:grass|#3e5c30', alpha: 0.22 },
      tufts: { color: 'theme:grass|#3e5c30', flower: '#d8c86a' },
    },
  },
  // The Field's SOFT BOUNDARY: overlapping tuft mounds straddling the
  // tallgrass rim, blended hard into the land — the raster's right angles
  // disappear under a rolling hedge line.
  hedgerow: {
    painter: 'liquid', order: 46,
    blend: { strength: 0.5, feather: 28, color: '#182c0e' },
    params: {
      core: { color: '#1d3410', alpha: 0.9 },
      tufts: { color: '#5a9038', flower: '#c8d86a' },
    },
  },

  // --- Pits (the void wins over every ground overlay), then spans ---------
  // THE DROP READS AS A DROP: lip stone, a descending shelf, per-well depth
  // gradients, fracture cracks in the ground that failed, overhang slabs,
  // and mist breathing far below. Chains merge into one wound (blob paths).
  void_chasm: {
    painter: 'chasmPit', order: 38,
    params: {
      rim: { color: '#3a2a52', alpha: 0.45, grow: 6 },
      core: { color: '#020205' },
      cracks: { chance: 0.55 },
      ledges: {},
      mist: { color: '#6a5a92', alpha: 0.07 },
      glow: { color: '#7a5ab8', alpha: 0.1 },
    },
  },
  chasm: {
    painter: 'chasmPit', order: 40,
    params: {
      rim: { color: 'theme:obstacleEdge', alpha: 0.5, grow: 6 },
      core: { color: 'theme:chasm|#040409' },
      cracks: {},
      ledges: {},
      mist: {},
    },
  },
  bridge: { painter: 'plank', order: 44 },
  // THE CRAG: the chasm's inverse, drawn RAISED — thrown ground shadow, flank
  // band, inset plateau bevel, sun-keyed rims, chance-rolled accents. A
  // wandering cliff chain reads as ONE ridge (merged blobs).
  // NO bakeWhole (2026-07-28 doodad-raster attribution): cliffMass is a
  // genuinely MERGING painter — shadow/edge/flank/plateau are four
  // whole-group blobPath fills, so a per-doodad sprite would shatter the
  // ridge back into the stamped-circles read the merged edge fill exists to
  // kill (its own comment names it); snowCap reads live world state besides.
  cliff: {
    painter: 'cliffMass', order: 46,
    params: {
      color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone',
      strata: {}, cracks: 1, moss: { color: 'theme:tree' }, skirt: {}, snowCap: {},
    },
  },

  // --- Flora + cover -------------------------------------------------------
  sapling: { painter: 'sapling', order: 45, params: { crown: 'theme:tree|#2c4424' } },
  // FLORA CLARITY: bushes wear DISCRETE LEAVES + sprigs (high-frequency
  // detail), crowns carry broad dapple — clumped together they still read
  // apart. Berry bushes are the same painter saying one more word.
  // Understory clumps bake to whole-doodad sprites (bakeWhole): the brush
  // painter is time-free, the fern's only time input is frond sway (a
  // whole-sprite shear at blit) — a deep forest scatters hundreds of these.
  brush: {
    painter: 'brush', order: 49, bakeWhole: 'static',
    params: { color: 'theme:tree|#2c4424', leaves: 1, sprigs: true },
  },
  berry_bush: {
    painter: 'brush', order: 49, bakeWhole: 'static',
    params: {
      color: 'theme:tree|#2c4424', leaves: 1.2, sprigs: true,
      berries: { color: '#c8425a', chance: 1 },
    },
  },
  fern: { painter: 'fern', order: 48, bakeWhole: 'sway', params: { color: 'theme:tree|#2c4424' } },
  // WALK-UNDER TREES: the ground pass draws the real TRUNK (the physical
  // body — DoodadRule.bodyScale); the crown rides the canopy pass above,
  // fading when the hero steps beneath. Anyone ELSE under an unfaded crown
  // is simply unseen — the forest ambush, for both sides.
  tree: {
    longShadow: 0.85,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.3, roots: 4 },
    canopy: { painter: 'leafCrown', params: { fill: 'theme:tree|#2c4424',
      broadleaf: {boughs:7,leaflets:22,irregularity:.3} } },
  },
  thicket: {
    longShadow: 0.7,
    // A REAL tangle at ground level (the true-bush painter in bramble darks)
    // — the last of the old gradient discs; the bramble crown rides above.
    painter: 'brush', order: 50, bakeWhole: 'static',
    params: { color: '#14301a', leaves: 1.1 },
    canopy: {
      painter: 'bramble',
      params: { fill: '#16401c', edge: '#0a2410', spine: '#2c5a26', berries: { chance: 0.3 } },
    },
  },
  // The thicket grown into a TREE: gnarled thorn bole, walk-under bramble
  // crown heavy with barbs and dark berries — reads apart from every leafy
  // canopy at a glance.
  briarwood: {
    longShadow: 0.9,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.3, roots: 5, color: '#3a2c20' },
    canopy: {
      painter: 'bramble',
      params: { fill: '#1e3c1a', edge: '#0c2410', spine: '#4a7034', thorns: true, berries: { chance: 0.5 } },
    },
  },
  // --- THE UNDERGROWTH KIT (the jungle's cut-your-own-path fabric) ----------
  // THE CUT CONTRACT — the player's teaching language, held everywhere the
  // jungle grows: growth that YIELDS TO THE BLADE **breathes** (live swaying
  // crowns via canopy.live — sparse kinds only, the bake stays the rule) and
  // wears the PALE-TIPPED brighter greens; the standing verdure wall is
  // still and deep (its foliage is BAKED texture that never moves). If it
  // sways, cut it. If it's still, walk the lane.
  // The PLUG: a wall of living growth choking a trail — dense true-bush body
  // under a BREATHING bramble crown, one good cut from opening.
  jungle_brush: {
    longShadow: 0.5,
    painter: 'brush', order: 51, bakeWhole: 'static',
    params: { color: '#12300f', leaves: 1.35, sprigs: true },
    canopy: {
      painter: 'bramble', live: true,
      params: { fill: '#245818', edge: '#0a2408', spine: '#5a9a34', berries: { color: '#c8e08a', chance: 0.3 }, sway: 0.045 },
    },
    blend: { strength: 0.4, feather: 22, color: '#13260c' },
  },
  // The FACE-CUT: the same growth KNOTTED over the verdure wall — brighter
  // spine, breathing crown: the knot on the still wall that begs the blade.
  verdure_face: {
    painter: 'brush', order: 51, bakeWhole: 'static',
    params: { color: '#173a12', leaves: 1.3, sprigs: true },
    canopy: {
      painter: 'bramble', live: true,
      params: { fill: '#2a5c1e', edge: '#0a2408', spine: '#7ac244', sway: 0.05 },
    },
  },
  // The FRINGE: the wall's own overhang — broad fronds arching out of the
  // verdure face into the lane (rot = the outward normal the recipe stamps).
  // Pure dressing: still, deep, walk-through — the contract's OTHER half.
  verdure_fringe: {
    painter: 'wallFronds', order: 46, bakeWhole: 'static',
    params: { color: 'theme:tree|#2c4424' },
  },
  // The COIL: one segment of the vine mass — it yields, so it sways (whole-
  // sprite shear) and wears the pale tips. Cut a segment; the organism
  // keeps its shape either side of the gap.
  vine_coil: {
    painter: 'vineCoil', order: 51, bakeWhole: 'sway', shadow: 0.35,
    params: { vine: '#3f6a2c', deep: '#2c4a1e', leaf: '#5f9a34', tip: '#8ac860' },
  },
  // The CURTAIN: a vine mat underfoot, the draped strands riding the canopy
  // pass ABOVE actors — the occlude fade parts them for whoever walks through.
  liana_veil: {
    painter: 'vineMat', order: 47, bakeWhole: 'static',
    params: { mat: '#152a10', strand: '#2f5222', leaf: '#3f6a28', bloom: { color: '#b88ad0', chance: 0.08 } },
    canopy: { painter: 'lianaCurtain', params: { vine: '#2c4a1e', leaf: '#4a7a30', bloom: '#c8a0e0' } },
  },
  // The EMERGENT GIANT: half a glade under one crown; the trunk is a pillar
  // (bodyScale 0.18) you fight around while the roof hides both sides.
  canopy_colossus: {
    longShadow: 1.15,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.18, roots: 6, color: '#3f3222' },
    canopy: { painter: 'leafCrown', params: { fill: '#1d4418' } },
  },
  strangler_root: {
    longShadow: 0.4, shadow: 0.3,
    painter: 'buttressRoot', order: 50, bakeWhole: 'static',
    params: { bark: '#4a3a24', moss: '#2f5a24' },
  },
  // The gloom lights its own: a swollen luminous bud on the jungle floor.
  jungle_bloom: {
    painter: 'pod', order: 50,
    params: { form: 'bloom', body: '#1e3318', glow: '#8ff0b8', aspectY: 0.9, glowY: -0.2, glowR: 0.55, pulseRate: 0.5 },
    light: { radius: -3.6, color: '#8ff0b8', intensity: 0.32, flicker: 1.1 },
  },
  // --- THE SUNKEN-RUIN KIT (what the jungle swallowed) -----------------------
  // The gate: a root-split stone descent, its throat lit faintly green — the
  // caveMouth vocabulary in overgrown masonry (the sidezone dwell owns entry).
  ruin_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#6a705c', edge: '#8a8c74', material: 'stone',
      glow: '#9fd07a', throat: '#0a0f08', teeth: {}, rubble: {},
      vines: { color: 'theme:tree' },
    },
    light: { radius: -2.2, color: '#9fd07a', intensity: 0.32, flicker: 1.8 },
  },
  palm: {
    longShadow: 0.8,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.26, roots: 3 },
    canopy: { painter: 'palmCrown' },
  },
  conifer: {
    longShadow: 0.9,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.26, roots: 3, color: '#4a3826' },
    canopy: { painter: 'pineCrown', params: { fill: 'theme:tree|#1e3a28',
      needles: {layers:3,boughs:9,needlePairs:7,irregularity:.22} } },
  },
  ancient_tree: {
    longShadow: 0.9,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.22, roots: 6 },
    canopy: { painter: 'leafCrown', params: { fill: 'theme:tree|#2c4424',
      broadleaf: {boughs:7,leaflets:22,irregularity:.3} } },
  },
  // The FOREST's canopy body: a broad-crowned oak, one shade deeper than the
  // common tree so a sealed forest roof reads as ITS OWN mass, not a smear of
  // grove greens. Planted by the forest recipe closer than crowns span — the
  // veil index knits whole stands into single patches.
  forest_oak: {
    longShadow: 0.95,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.22, roots: 5, color: '#41321f' },
    canopy: { painter: 'leafCrown', params: { fill: '#274f1d',
      broadleaf: {boughs:9,leaflets:28,irregularity:.22} } },
  },
  // The GLOAMWOOD's canopy body: the same knitting oak gone grey-dark — a
  // desaturated blue-green crown over a near-black crooked bole, so the
  // haunted roof reads as its own DEAD mass beside any living wood.
  gloam_oak: {
    longShadow: 0.95,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.24, roots: 6, color: '#241f1a' },
    // The haunted roof WATCHES — pinprick pairs blinking in the sealed
    // crowns that are never there when you walk over to check
    // (vis/canopyEyes.ts; the crown itself keeps its bake + slices).
    canopy: { painter: 'leafCrown', params: { fill: 'theme:tree|#2b3b33' },
      eyes: { count: 2, color: '#c8d8a8' } },
  },
  // THE PETRIFIED WEALD: the walk-under tree family turned to STONE. Same
  // trunk painter (petrified wood keeps its growth rings — that's the tell),
  // bark in limestone greys, and a FACETED stone crown (stoneCrown: flat
  // fracture planes and fissures, never leaf scallops) so living wood and
  // dead stone read apart at any distance. The common tree is the brittle
  // one; the elder's crown runs paler and broader — the silhouette teaches
  // which cover shatters and which stands.
  petrified_tree: {
    longShadow: 0.85,
    painter: 'trunk', order: 50, bakeWhole: 'static',
    params: { scale: 0.3, roots: 4, color: '#6a665c' },
    canopy: { painter: 'stoneCrown', params: { fill: 'theme:tree|#8a857a' } },
  },
  petrified_elder: {
    longShadow: 0.95,
    painter: 'trunk', order: 50, bakeWhole: 'static',
    params: { scale: 0.22, roots: 6, color: '#5e5a52' },
    canopy: { painter: 'stoneCrown', params: { fill: 'theme:tree|#938e82', elder: true } },
  },
  // A downed stone bole: the log painter in limestone, lichen for moss —
  // low cover you shoot over (blocksShot false rides the rule, not the art).
  petrified_trunk: {
    painter: 'log', bakeWhole: 'static', bakeScope: 1.95, order: 52, shadow: 0.5, longShadow: 0.7,
    params: { color: '#7d7868', moss: '#6a7a5a', material: 'stone' },
  },
  // The basilisk-carved gaze stone: a standing slab whose single eye TRACKS
  // the hero and LIDS shut inside closeReach (the render half of the gaze
  // fabric's counterplay — a shut eye builds nothing, and the stone says so).
  watcher_stone: {
    painter: 'watcherStone', order: 53, shadow: 0.5, longShadow: 1.3,
    params: { color: 'theme:obstacle|#8a8578', edge: 'theme:obstacleEdge|#45413a', iris: '#b8a44a' },
  },
  // The croft kit (paintersGloam.ts): gourd tangles, the lit lone lantern
  // (light spec = the candle), the hanged road's swaying gibbets.
  pumpkin_patch: {
    painter: 'gourds', order: 46,
    blend: { strength: 0.3, feather: 22, color: '#2a2418' },
    params: { color: '#c8681e', stem: '#5a6a30', vine: '#3c4a26' },
  },
  jack_o_lantern: {
    painter: 'gourds', order: 47, shadow: 0.3,
    params: { color: '#d8722a', stem: '#5a6a30', glow: '#ffb44a', lit: true, n: 1 },
    light: { radius: -2.6, color: '#ff9a3a', intensity: 0.28, flicker: 1.3 },
  },
  // --- The widdershin court's dressing (the confusion family's landmarks;
  // kinds in levelgen.ts, the maddercap's touch-rule in data/tracks.ts) ---
  witch_bell: {
    painter: 'hungBell', order: 54, shadow: 0.35, longShadow: 1.4,
    params: { wood: '#43382a', metal: '#7ca89e' },
    light: { radius: -2.2, color: '#5ecec0', intensity: 0.2, flicker: 0.8 },
  },
  maddercap: {
    surfaceMotion: capSpores,
    painter: 'toadstools', order: 47,
    params: { cap: '#3f9a8e', speck: '#c8ece4' },
  },
  mazing_stone: {
    painter: 'spiralStone', order: 52, shadow: 0.45, longShadow: 1.7,
    params: { stone: '#68706c', carve: '#374440' },
  },
  hanging_cage: {
    painter: 'gibbet', order: 55, shadow: 0.45, longShadow: 1.6,
    params: { wood: '#4c3e2c', iron: '#3a3d44', bone: '#c9bda2' },
  },
  feeding_stake: {
    painter: 'feedingStake', order: 54, shadow: 0.35, longShadow: 1.3,
    params: { wood: '#4c3a2c', iron: '#3a3d44', stain: '#4a1620' },
  },
  coach_wreck: {
    painter: 'coachWreck', order: 53, shadow: 0.5, longShadow: 0.9,
    params: { char: '#241f22', wood: '#3c3230', iron: '#3a3d44' },
  },
  drained_husk: { painter: 'drainedHusk', order: 51, params: { skin: '#cfc4bd', shade: '#8a7a80' } },
  // The mantid school's shed skins (data/garden.ts) — the drainedHusk brush
  // in chitin: a standing empty molt, pale green-tan and split up the back.
  molt_husk: { painter: 'drainedHusk', order: 51, shadow: 0.35, params: { skin: '#c2cc96', shade: '#79865a' } },
  // --- The HALLOW COUNTRY kit (vis/paintersHallow.ts): the harvest rim, the
  // estate deeps, and the manor's rooms. Every brush is time-free by
  // construction, so the whole kit BAKES; candle glows live on the light
  // layer at the jack-o'-lantern's parity.
  lantern_totem: {
    painter: 'gourdTotem', order: 54, shadow: 0.4, longShadow: 1.2, bakeWhole: 'static',
    params: { color: '#d8722a', stake: '#4c3e2c', glow: '#ffb44a' },
    light: { radius: -3.4, color: '#ff9a3a', intensity: 0.34, flicker: 1.6 },
  },
  wicker_effigy: {
    painter: 'wickerEffigy', order: 55, shadow: 0.45, longShadow: 1.8, bakeWhole: 'static',
    params: { withy: '#6a5636', bind: '#3c3222', ember: '#e86830', lit: true },
    light: { radius: -1.9, color: '#e86830', intensity: 0.2, flicker: 2.6 },
  },
  rail_fence: {
    painter: 'railFence', order: 52, shadow: 0.3, longShadow: 0.5, bakeWhole: 'static',
    params: { wood: '#55432e' },
  },
  // The harvest gathered and never carried in: unlit gourds heaped on the
  // vine tangle — the gourds painter's own unlit face, one params row.
  gourd_pile: {
    painter: 'gourds', order: 46, shadow: 0.3,
    params: { color: '#b8621c', stem: '#5a6a30', vine: '#3c4a26', n: 6 },
  },
  iron_fence: {
    painter: 'ironFence', order: 52, shadow: 0.3, longShadow: 0.6, bakeWhole: 'static',
    params: { iron: '#2e3138', stone: '#5a5750' },
  },
  lych_gate: {
    painter: 'lychGate', order: 55, shadow: 0.5, longShadow: 1.4, bakeWhole: 'static',
    params: { wood: '#463828', roof: '#3a3f46', ridge: '#565c66' },
  },
  dead_topiary: {
    painter: 'deadTopiary', order: 53, shadow: 0.5, longShadow: 0.9, bakeWhole: 'static',
    params: { leaf: '#2c3a2a', sprig: '#55503a' },
  },
  // --- The manor's rooms (dust, portraiture, the stopped hour) --------------
  dust_sheet: {
    painter: 'dustSheet', order: 53, shadow: 0.45, bakeWhole: 'static',
    params: { sheet: '#b8b2a4', fold: '#7e7a6e' },
  },
  candelabra: {
    painter: 'candelabra', order: 54, shadow: 0.35, bakeWhole: 'static',
    surfaceMotion: {kind:'wick', anchors:[[0,-.55],[.476,.275],[-.476,.275]], size:.34, color:'#ffc860'},
    params: { metal: '#6a5a30', wax: '#d8d0b8', flame: '#ffc860' },
    light: { radius: -4.2, color: '#ffc860', intensity: 0.34, flicker: 3 },
  },
  standing_portrait: {
    painter: 'standingPortrait', order: 54, shadow: 0.35, bakeWhole: 'static',
    params: { frame: '#8a6a32', canvas: '#181410', face: '#c8bca8' },
  },
  banquet_table: {
    painter: 'banquetTable', order: 53, shadow: 0.5, bakeWhole: 'static',
    params: { wood: '#4a382a', runner: '#4a1a24', plate: '#b8b2a0' },
  },
  grandfather_clock: {
    painter: 'caseClock', order: 54, shadow: 0.45, longShadow: 1.1, bakeWhole: 'static',
    params: { case: '#3e2e20', face: '#d8d0b8', hand: '#2a2118' },
  },
  manor_mirror: {
    painter: 'standingMirror', order: 54, shadow: 0.4, bakeWhole: 'static',
    params: { frame: '#5a4a2c', glass: '#0e1418', glint: '#8fb0c0' },
  },
  // The ways between the house's floors (sidezone triggers).
  manor_stair: {
    painter: 'stairFlight', order: 54, shadow: 0.4,
    params: { wood: '#4c3a28', dark: '#0a0808', runner: '#4a1a24' },
  },
  attic_stair: {
    painter: 'stairFlight', order: 54, shadow: 0.4,
    params: { wood: '#3e2e20', dark: '#060505', runner: '#3a3226' },
  },
  // The family plot's sealed door: the cave-mouth idiom in pale estate stone,
  // a cold gleam past the jamb (it minted an ossuary, and it knows).
  mausoleum_door: {
    painter: 'caveMouth', order: 55, shadow: 0.5, longShadow: 1.1,
    params: { color: '#8a8578', throat: '#0a0c10', glow: '#9fb8c8' },
    light: { radius: -1.6, color: '#9fb8c8', intensity: 0.14 },
  },
  // Giant fungus wears the WALK-UNDER TREE mechanism now: a real pale-ringed
  // STALK at ground level (the trunk painter, fungal-toned, sized to the
  // bodyScale trunk), the parametric cap riding the canopy pass above.
  giant_mushroom: {
    longShadow: 0.8,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.3, roots: 3, color: '#5a4a7a' },
    canopy: {
      painter: 'mushroomCrown',
      params: { caps: 1, cap: '#5a8a3a', glow: '#8fd06f', stalk: '#3a2a5a', specks: true },
    },
    // flicker carries the crown's breath (the glow_cap doctrine): the cap
    // bakes at mid-breath and the LIGHT breathes, at parity with every
    // other emissive.
    light: { radius: -1.6, color: '#8fd06f', intensity: 0.18, flicker: 1.2 },
  },
  fruiting_tower: {
    longShadow: 0.9,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.26, roots: 4, color: '#4a3a66' },
    canopy: {
      painter: 'mushroomCrown',
      params: { caps: 3, cap: '#5a8a3a', glow: '#8fd06f', stalk: '#3a2a5a', specks: true },
    },
    light: { radius: -1.8, color: '#8fd06f', intensity: 0.2, flicker: 1.2 },
  },
  shelf_fungus: {
    painter: 'shelfFungus', order: 52, shadow: 0.5,
    params: { wood: '#4a3626', shelf: '#c8a05a', ring: '#8a6a3a', glow: '#e8c87f' },
    light: { radius: -1.7, color: '#e8c87f', intensity: 0.12 },
  },
  toadstool: {
    painter: 'toadstools', order: 47,
    params: { cap: '#b8434e', speck: '#f0e6d8' },
  },
  kelp: { painter: 'kelp', order: 48, bakeWhole: 'sway' },
  // The kelp TREE: a thin holdfast stipe at ground level (weave between the
  // stalks), the layered frond crown riding the canopy pass above — fading
  // when you step beneath, hiding everyone who doesn't.
  giant_kelp: {
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.16, roots: 3, color: '#2a5a40' },
    canopy: { painter: 'kelpCrown', params: { color: '#2f7a4a', rib: '#57b06f', bladder: '#8fd0a0' } },
  },
  // Coral form-rolls its colony (staghorn / brain boule / gorgonian fan) in
  // two hue families over a knobby reef base.
  coral: {
    painter: 'coral', order: 52, shadow: 0.5,
    params: { base: '#16323c', branch: '#e87aa0', branch2: '#e8b06a' },
  },
  // --- The littoral kit (strand / brine flats / mangrove / drowned margin) --
  // The tide tree: a many-stilted bole — the trunk painter's roots ARE the
  // mangrove read — under a brackish crown riding the canopy pass.
  mangrove: {
    longShadow: 0.8,
    painter: 'trunk', order: 50, bakeWhole: 'static', params: { scale: 0.3, roots: 6, color: '#4a3a28' },
    canopy: { painter: 'leafCrown', params: { fill: 'theme:tree|#2e5a40' } },
  },
  // The tide's leavings: the kelp painter gone to straw.
  kelp_wrack: { painter: 'kelp', order: 48, bakeWhole: 'sway', params: { color: '#8a7a4a' } },
  // A reef head the sea forgot: the coral painter in sun-dried bone.
  bleached_coral: {
    painter: 'coral', order: 52, shadow: 0.5,
    params: { base: '#3a3c36', branch: '#d8d2c0', branch2: '#c2b8a2' },
  },
  // A mirror the tide left behind: clear, sheened, harmless — the strand's
  // jewel (surfaceMirror rides the region row, not the paint).
  tide_pool: {
    painter: 'liquid', order: 24,
    blend: { strength: 0.3, feather: 16, color: '#2a6a72' },
    params: {
      rim: { color: '#bfe0d8', alpha: 0.55, grow: 3 },
      core: { color: 'theme:water|#1d5a6a', alpha: 0.8 },
      sheen: { color: '#eafff8' },
    },
  },
  // The pan's caustic heart: milk-teal brine ringed in salt crust.
  brine_sink: {
    painter: 'liquid', order: 22,
    blend: { strength: 0.4, feather: 22, color: '#7aa89a' },
    params: {
      rim: { color: '#e8e2c8', alpha: 0.7, grow: 5 },
      core: { color: '#5a9a8e', alpha: 0.75 },
      heart: { color: '#8fc8b8', alpha: 0.35 },
      sheen: { color: '#f4fff4' },
    },
  },
  // A hull the sea threw back: the wreck painter in ship-timber and rusted
  // iron — the margin's history, beached above its own tideline.
  hull_wreck: {
    painter: 'coachWreck', order: 53, shadow: 0.5, longShadow: 0.9,
    params: { char: '#2a2622', wood: '#4a3e30', iron: '#3f4a4e' },
  },
  // The Coilborn shrine: a verdigris monolith, tide-slick, its ward-light
  // burning the family's lure-green.
  coil_idol: {
    painter: 'slab', order: 54, shadow: 0.6, longShadow: 1.3,
    params: { shape: 'monolith', fill: '#2f5a50', edge: '#57a08a' },
    light: { radius: -2.4, color: '#8ae8c8', intensity: 0.26, flicker: 1.6 },
  },

  // --- Standing minerals + organics ---------------------------------------
  // THE ROCK GRAMMAR: every stone rolls its own form (mono/split/outcrop) and
  // chance-rolled accents — same entry, endless variety, tinted per biome.
  // NO bakeWhole ON THE BOULDER FAMILY (2026-07-28 doodad-raster attribution,
  // reports perf_20260728050059 + _050229): the rockForm-ruled kinds (rock,
  // sea_rock, rock_spire, stalagmite, dripstone_column, basalt_column) draw
  // the SAME seed-rolled bodies the hit surface collides (engine/rockForms.ts
  // keys on rockSeedOf(the REAL position) + DoodadRule.rockForm), while
  // wholeKindSprite bakes a fake '__bake' doodad at a variant-derived pos —
  // a baked face would show different lobes than the stone collides, breaking
  // drawn == tested. rock/rock_spire/stalagmite also read live state no bake
  // can carry (snowCap → world.snowCover, null at bake time; quartz's time
  // shimmer). The param-formed rest (boulder_cradle, colossus_fist, the
  // brittle plugs, wyrm_coil) are sparse set-pieces — the sweep's heavy faces
  // censused 0-2 boulder bodies per zone, so there is no volume to win: those
  // faces' mass (the trunk/deadTree tree kinds) already bakes.
  rock: {
    longShadow: 0.7,
    painter: 'boulder', order: 55, shadow: 0.7,
    params: {
      color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone',
      cluster: 0.45, cracks: 1, grain: true, strata: {},
      moss: { color: 'theme:tree' }, lichen: {}, quartz: {}, skirt: {}, snowCap: {},
    },
  },
  sea_rock: {
    painter: 'boulder', order: 52, shadow: 0.6,
    params: {
      color: '#274a52', edge: '#3f7a86', material: 'stone', contrast: 0.75,
      cluster: 0.3, grain: true, barnacle: '#5fb0b8', wet: true, skirt: {},
    },
  },
  cairn: {
    painter: 'cairn', bakeWhole: 'static', order: 54, shadow: 0.55, longShadow: 1.0,
    params: { color: 'theme:obstacle', edge: 'theme:obstacleEdge' },
  },
  // The Stonewrought's raised waymark (data/attunements.ts terraform) — the
  // cairn painter in transient dress; wilt fade rides the shared pipeline.
  // (Was the repo's LAST warned generic-disc fallback, with gibbet below.)
  stone_cairn: {
    painter: 'cairn', bakeWhole: 'static', order: 54, shadow: 0.5,
    params: { color: '#8a8272', edge: '#a89e8a' },
  },
  scree: {
    painter: 'scree', order: 37, params: { color: 'theme:obstacle' },
    blend: { strength: 0.32, feather: 14, color: 'theme:obstacle' },
  },
  // A shattered track-stone's bones (THE SHATTER READ): the scree painter in
  // the rider's rock grey, no blend bed — it dries away via evap, and a bed
  // would re-bake its chunk at every contraction step for a transient prop.
  boulder_rubble: {
    painter: 'scree', order: 37, params: { color: '#8f8878' },
  },
  rock_spire: {
    longShadow: 1.7,
    painter: 'boulder', order: 55, shadow: 0.65,
    params: {
      color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone',
      spire: true, contrast: 1.25, cracks: 1, grain: true, strata: {}, skirt: {}, snowCap: {},
    },
  },
  crystal: {
    surfaceMotion: mineralGlint,
    longShadow: 0.8,
    painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.55,
    params: { points: 5, color: '#3a6a9a', material: 'crystal', coreGlow: { color: '#9fd8ff' } },
    light: { radius: -2.6, color: '#7fc0f0', intensity: 0.3, flicker: 1.3 },
  },
  // RIFTSHARD — a splinter of the far shore the veil leaves standing where a
  // knot tore through (encounter fabric, VeilSpec.shard): void-glass in the
  // breach's violet, its restless little light the uncovered ground's glow.
  // Evaporates when the collapsing rim reclaims it. Walkable dressing — the
  // extraction ring-scatter discipline (small kinds never wall a path).
  riftshard: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.35,
    params: { points: 4, color: '#5a2a8a', material: 'void', coreGlow: { color: '#d9a3ff' } },
    light: { radius: -3.0, color: '#b04ae8', intensity: 0.4, flicker: 2.2 },
  },
  ice_spike: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.5, longShadow: 1.3,
    params: { points: 4, color: '#a8ccdf', material: 'ice', coreGlow: { color: '#e8f6ff' } },
    light: { radius: -2, color: '#bfe0f0', intensity: 0.14, flicker: 1.3 },
  },
  snowman: { painter: 'snowman', order: 54, shadow: 0.55, longShadow: 1.1 },
  signpost: { painter: 'signpost', order: 55, shadow: 0.4, longShadow: 1.4 },
  firewood_pile: { painter: 'splitWoodStack', bakeWhole: 'static', order: 53, shadow: 0.55,
    params: { wood: '#805c3b' } },

  // --- Settlement + wayside clutter ----------------------------------------
  fountain: {
    painter: 'fountain', order: 54, shadow: 0.5,
    light: { radius: -1.8, color: '#bfe8f4', intensity: 0.14 },
  },
  well: { painter: 'well', order: 54, shadow: 0.55, longShadow: 0.9 },
  // --- THE SETTLED BELT KIT (engine/settled.ts recipes + data/settled.ts) -----
  // The crops: base tuft on the ground pass, crown on the canopy pass (the
  // veil fabric's visual half — standing wheat HIDES what stands in it).
  wheat: {
    painter: 'wheatStalk', order: 47, bakeWhole: 'static',
    blend: { strength: 0.32, feather: 18, color: '#8a7a3a' },
    params: { stalk: '#a8924a' },
    canopy: { painter: 'wheatTops', params: { head: '#c8a84a', tassel: '#e0cc7a' } },
  },
  corn_stand: {
    painter: 'wheatStalk', order: 47, bakeWhole: 'static',
    blend: { strength: 0.3, feather: 18, color: '#5a6a30' },
    params: { stalk: '#5a6a30' },
    canopy: { painter: 'wheatTops', params: { form: 'tassel', head: '#7a8a3a', tassel: '#d8c87a', tall: 1.35 } },
  },
  // Barley: wheat's contract in a paler, whiter gold — the patchwork's
  // second band (params-only reskin; the parcel pass alternates them).
  barley: {
    painter: 'wheatStalk', order: 47, bakeWhole: 'static',
    blend: { strength: 0.3, feather: 18, color: '#948a54' },
    params: { stalk: '#b0a45e' },
    canopy: { painter: 'wheatTops', params: { head: '#d8c88a', tassel: '#ece0ac', tall: 0.94 } },
  },
  // Flax: the knee-high blue crop — OPEN ground by rule (no veil, no sight
  // block), so its crown paints low and airy where wheat walls the view.
  flax: {
    painter: 'wheatStalk', order: 46, bakeWhole: 'static',
    blend: { strength: 0.26, feather: 16, color: '#54684c' },
    params: { stalk: '#5a7a52' },
    canopy: { painter: 'wheatTops', params: { form: 'bloom', head: '#7f97c8', tassel: '#a8bce0', tall: 0.72 } },
  },
  // Tilled earth: the parcel pass's furrowed wash (engine/settled.ts) — a
  // soil strip whose plow grain runs along `rot`; overlapping strips merge
  // into one worked field under the crops.
  tilled_earth: {
    painter: 'tilledEarth', order: 19,
    params: { soil: '#4a3c28', furrow: '#2e2517' },
  },
  // The lit street: the lantern_post look on a civic pole (same painter — a
  // lamp is a lamp), night-lit for free through the darkness buffer.
  street_lamp: {
    painter: 'lanternPost', order: 55, shadow: 0.35, longShadow: 1.5,
    light: { radius: -11, color: '#ffd898', intensity: 0.5, flicker: 4 },
  },
  // The paved way: the road painter in dressed-sett grey (path-banded like
  // the road — one continuous street, never a caterpillar of discs).
  paved_way: {
    painter: 'gravelPath', order: 21,
    blend: { mode: 'path', strength: 0.34, feather: 12, color: '#5a584f' },
    params: { color: '#5a584f' },
  },
  windmill: {
    painter: 'windmillTower', order: 52, shadow: 0.6, longShadow: 2.4,
    canopy: { painter: 'windmillSails', live: true },
  },
  chimney_stack: { painter: 'chimneyStack', order: 56, shadow: 0.2, bakeWhole: 'static' },
  hide_rack: { painter: 'hideRack', order: 52, shadow: 0.35, bakeWhole: 'static' },
  target_butt: { painter: 'targetButt', order: 52, shadow: 0.35, bakeWhole: 'static' },
  // The burgher stairs: the manor's flight painter in city colors (the
  // ascension mouths — data/sidezones.ts owns the doors).
  city_stair: {
    painter: 'stairFlight', order: 54, shadow: 0.4,
    params: { wood: '#4c3a28', dark: '#0a0808', runner: '#2e3a4a' },
  },
  garret_stair: {
    painter: 'stairFlight', order: 54, shadow: 0.4,
    params: { wood: '#3e2e20', dark: '#060505', runner: '#2e3a4a' },
  },
  // The sewers' door + its one honest lamp (the descend lane's civic mouth).
  sewer_grate: { painter: 'sewerGrate', order: 22, bakeWhole: 'static' },
  // The culvert's stair prop: treads descend ALONG rot — the tunnel's first
  // bearing — so the street reads where the drain runs (the tier fabric).
  // bakeScope carries the mouth's stain-and-moss skirt past the disc.
  culvert_stair: { painter: 'culvertStair', order: 23, bakeWhole: 'static', bakeScope: 2.8 },
  // The smugglers' stash (drains-only loot — the potCluster bundle re-tinted).
  smuggler_cache: {
    painter: 'potCluster', order: 52, shadow: 0.35,
    params: { clay: '#3a4a3e', material: 'cloth', strap: '#8ac8a0' },
  },
  light_shaft: {
    painter: 'lightShaft', order: 58,
    light: { radius: -2.2, color: '#c8dce8', intensity: 0.4 },
  },
  lantern_post: {
    painter: 'lanternPost', order: 55, shadow: 0.35, longShadow: 1.5,
    light: { radius: -11, color: '#ffd898', intensity: 0.5, flicker: 4 },
  },
  bench: { painter: 'bench', order: 53, shadow: 0.4 },
  // A mercenary's camp roll: reads as a low log-shaped pad in muted wool
  // tones (spotted as a warned disc-fallback during the settlement QA pass).
  merc_bedroll: {
    painter: 'log', bakeWhole: 'static', bakeScope: 1.95, order: 52, shadow: 0.4,
    params: { color: '#6a5a44', moss: '#8a7658', form: 'roll' },
  },
  market_stall: { painter: 'marketStall', order: 55, shadow: 0.55, longShadow: 0.9 },
  broken_cart: { painter: 'brokenCart', order: 53, shadow: 0.5, longShadow: 0.9 },
  scarecrow: { painter: 'scarecrow', order: 55, shadow: 0.35, longShadow: 1.6 },
  hay_bale: { painter: 'hayBale', bakeWhole: 'static', order: 53, shadow: 0.55, longShadow: 0.8,
    params: { straw: '#b29755', cord: '#897454' } },
  pot_cluster: { painter: 'potCluster', order: 53, shadow: 0.5 },
  // --- Home furnishings (vis/paintersHome.ts): the hearth-and-bed kit -------
  // Where a run wakes: timber frame, straw mattress, someone's wool blanket.
  bed: {
    painter: 'bed', order: 53, shadow: 0.45, bakeWhole: 'static',
    params: { frame: '#5c4630', straw: '#a89058', wool: '#7a4a3a', pillow: '#cabb9a' },
  },
  // The home fire: fieldstone arch over standing embers — always lit, the
  // room's own lamp (the light row IS the brazier recipe, homelier tones).
  hearth: {
    painter: 'hearth', order: 53, shadow: 0.5,
    params: { stone: '#6a6258', mouth: '#241a12', ember: '#ff9a48', flame: '#ffc878' },
    light: { radius: -6.5, color: '#ffbe6e', intensity: 0.5, flicker: 4.5 },
  },
  stool: {
    painter: 'stool', order: 53, shadow: 0.4, bakeWhole: 'static',
    params: { wood: '#6a5438' },
  },
  shelf: {
    painter: 'shelf', order: 54, shadow: 0.4, bakeWhole: 'static',
    params: { wood: '#5c4630', jars: '#8a9a74', keepsake: '#caa85e' },
  },
  // A woven rug: pure walkable floor decal (order under everything standing).
  rug: {
    painter: 'rug', order: 45, bakeWhole: 'static',
    params: { weave: '#7a4a3a', border: '#caa85e', motif: '#3e4e5e' },
  },
  // --- THE INN KIT (vis/paintersInn.ts): a public house's furniture -------
  // The home kit's doctrine holds: ground footprints, time-free bakes, the
  // light layer does the glowing. Warm inn wood throughout, one row each.
  tavern_table: {
    painter: 'tavernTable', order: 53, shadow: 0.45, bakeWhole: 'static',
    params: { wood: '#6a5238', mug: '#9a948a', ale: '#b8842e', plate: '#c8bca0' },
  },
  // A chair is walk-over decor: drawn UNDER the bodies that cross it (order
  // below the standing band, above the rug), no contact shadow to lie about
  // a height it does not have for feet.
  chair: {
    painter: 'chair', order: 47, shadow: 0.25, bakeWhole: 'static',
    params: { wood: '#6a5438', cushion: '#7a4a3a' },
  },
  bar_counter: {
    painter: 'barCounter', order: 54, shadow: 0.45, bakeWhole: 'static',
    params: { wood: '#5c4630', top: '#7a6040', mug: '#9a948a', cloth: '#c8c0a8' },
  },
  keg: {
    painter: 'keg', order: 53, shadow: 0.45, bakeWhole: 'static',
    params: { wood: '#6a4e30', hoop: '#3a3632', tap: '#8a8070' },
  },
  dresser: {
    painter: 'dresser', order: 54, shadow: 0.4, bakeWhole: 'static',
    params: { wood: '#5c4630', knob: '#caa85e', cloth: '#a8b8c0' },
  },
  linen_chest: {
    painter: 'linenChest', order: 53, shadow: 0.45, bakeWhole: 'static',
    params: { wood: '#5a4028', band: '#3a3632', hasp: '#caa85e' },
  },
  // The furniture bakes. The wick burns locally above it.
  candle_stand: {
    painter: 'candleStand', order: 54, shadow: 0.3, bakeWhole: 'static',
    surfaceMotion: {kind:'wick', anchors:[[0,0]], size:.52, color:'#ffd090'},
    params: { iron: '#3a3632', wax: '#e8dcc0', flame: '#ffd090' },
    light: { radius: -4.5, color: '#ffd090', intensity: 0.28, flicker: 3.2 },
  },
  washstand: {
    painter: 'washstand', order: 53, shadow: 0.4, bakeWhole: 'static',
    params: { wood: '#6a5438', basin: '#d8d0c0', water: '#5a86a0', ewer: '#c8c0b0' },
  },
  coat_rack: {
    painter: 'coatRack', order: 54, shadow: 0.35, bakeWhole: 'static',
    params: { wood: '#4c3a28', cloak: '#3e4a5e', cloak2: '#5a3a30', hat: '#2e2418' },
  },
  planter: {
    painter: 'planter', order: 52, shadow: 0.4, bakeWhole: 'static',
    params: { wood: '#5c4630', soil: '#2c2218', leaf: '#4e6a34', bloom: '#d86a5a', bloom2: '#e8c04a' },
  },
  // A WALL LANTERN (vis/paintersInn.ts): a bracket off the wall's outer
  // face and the lantern hung from it — warm porch light, no post underfoot.
  wall_lantern: {
    painter: 'wallLantern', order: 56, shadow: 0.2, bakeWhole: 'static',
    surfaceMotion: {kind:'wick', anchors:[[0,.20]], size:.48, color:'#ffb050'},
    params: { iron: '#3a3632', glass: '#ffd898', flame: '#ffb050' },
    light: { radius: 78, color: '#ffd898', intensity: 0.5, flicker: 4 },
  },
  // THE STAIRWAY (engine/storeys.ts — THE STOREY FABRIC): the flight's drawn
  // face over a storey_stair crossing, climbing toward its `rot` — stringers,
  // treads with worn nosings, newels at the foot, the banister along both
  // sides. Walk-over (order under the bodies that climb it); no label — the
  // stair shows where it goes by being a stair.
  stairway: {
    painter: 'stairway', order: 47, shadow: 0.3, bakeWhole: 'static',
    params: { wood: '#6a5238', tread: '#7c6242', dark: '#2a1e14', rail: '#4c3a28' },
  },
  // --- The apothecary kit (brew-yards): existing painters, new clothes ------
  // A glass still on its burner: the pot painter under a low warm flame —
  // the light is the burner; the brittle rule is the glass.
  alembic: {
    painter: 'potCluster', order: 53, shadow: 0.45,
    light: { radius: -3.2, color: '#a8e8d8', intensity: 0.3, flicker: 3 },
  },
  // Drying bundles on a rail — the fishing rack hung with the harvest's
  // greens instead of the day's catch (the shield_rack re-dress idiom).
  herb_rack: {
    painter: 'fishingRack', order: 53, shadow: 0.35, longShadow: 0.8,
    params: { wood: '#5e4a32', fish: '#7a9848' },
  },
  // A standing brew-pot over coals: the iron fire-bowl, green-lit — the
  // brew glows, not the fire.
  cauldron: {
    painter: 'campfire', order: 53, shadow: 0.5, longShadow: 0.6,
    params: { bowl: true },
    light: { radius: -4.5, color: '#9ae8a0', intensity: 0.45, flicker: 4 },
  },
  // A clear upwelling pool — the liquid painter in springwater tones (the
  // mist_pool dress, water-bright), a soft cool glow marking the well (the
  // orb_spring effect is the point).
  spring_pool: {
    painter: 'liquid', order: 46,
    blend: { strength: 0.26, feather: 18, color: '#5aa8b8' },
    params: {
      core: { color: '#4a98ac', alpha: 0.3 },
      tufts: { color: '#7ac8d8', flower: '#d8f4f8' },
    },
    light: { radius: -2.2, color: '#a8e8f0', intensity: 0.22 },
  },
  // --- The war-camp kit (muster grounds): existing painters, new clothes ----
  battle_standard: {
    painter: 'warBanner', order: 53, shadow: 0.35, longShadow: 1.5,
    params: { cloth: '#a83a2e', pole: '#4a3826', glyph: '#e8d8a0' },
  },
  shield_rack: {
    painter: 'fishingRack', order: 53, shadow: 0.35, longShadow: 0.8,
    // The rail hangs bossed steel, not the day's catch.
    params: { wood: '#5e4a32', fish: '#8a8ea0' },
  },

  // --- The beastwardens' steading (the keeper kit — wardens_kennels /
  // beastwardens_steading): a working kennel yard, or what the wild left
  // of one. New painters kennelHut/feedTrough/tetherPost; the pelt rack is
  // the fishing-rack rail re-dressed with hides, the whelping den a strawed
  // mound (the re-dress idiom).
  kennel_hut: {
    painter: 'kennelHut', order: 55, shadow: 0.5, longShadow: 1.0,
    params: { wood: '#5e4a34', roof: '#4a3a28' },
  },
  feeding_trough: {
    painter: 'feedTrough', order: 53, shadow: 0.4, longShadow: 0.5,
    params: { wood: '#6a5238', feed: '#b09a5a' },
  },
  tether_post: {
    painter: 'tetherPost', order: 53, shadow: 0.3, longShadow: 1.3,
    params: { wood: '#5a4630', rope: '#a89468' },
  },
  pelt_rack: {
    painter: 'fishingRack', order: 53, shadow: 0.35, longShadow: 0.8,
    // The rail hangs stretched hides, tawny and uneven.
    params: { wood: '#5e4a32', fish: '#9a7a58' },
  },
  whelping_den: {
    painter: 'mound', order: 50, shadow: 0.5,
    params: { color: '#4a3c2c', edge: '#6a5a40', hatch: true },
  },
  sparring_dummy: {
    painter: 'scarecrow', order: 55, shadow: 0.35, longShadow: 1.4,
    params: { coat: '#a89058' },
  },
  // --- THE VACANT's yard kit (the possession seam, engine/possess.ts —
  // existing painters, new clothes): the cold effigy (the wicker painter
  // UNLIT — the one dark patron in a country of lit ones) and the slumped
  // shell (the scarecrow painter in dead violet: armor on a stake with
  // nobody arriving).
  still_effigy: {
    painter: 'wickerEffigy', order: 55, shadow: 0.45, longShadow: 1.8, bakeWhole: 'static',
    params: { withy: '#6a6478', bind: '#3c3846', lit: false },
  },
  slumped_shell: {
    painter: 'scarecrow', order: 55, shadow: 0.35, longShadow: 1.4,
    params: { coat: '#5a5470' },
  },
  war_drum: {
    painter: 'potCluster', order: 53, shadow: 0.5,
    params: { clay: '#7a5638', material: 'wood', lid: '#c8a878' },
  },
  // --- The parity-pass wayside kit (existing painters, new clothes) ---------
  chronolith: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 55, bakeWhole: 'static', shadow: 0.6, longShadow: 1.5,
    params: { points: 4, color: '#3a5a5e', material: 'stone', coreGlow: { color: '#8ae0e0' } },
    light: { radius: -2.4, color: '#8ae0e0', intensity: 0.24, flicker: 9 },
  },
  meditation_cairn: {
    painter: 'cairn', bakeWhole: 'static', order: 54, shadow: 0.5, longShadow: 0.9,
    params: { color: '#b8b4a8', edge: '#e8e0c8' },
    light: { radius: -1.6, color: '#e8e0c8', intensity: 0.12 },
  },
  rusted_snare: {
    painter: 'finBlade', order: 52, shadow: 0.3,
    params: { color: '#7a6a52', edge: '#a89078' },
  },
  palisade_spikes: {
    painter: 'palisade', order: 52, longShadow: 0.6,
    params: { fill: '#6a5238', edge: '#2c2418', material: 'wood' },
  },
  // --- The cistern-court kit (the conduit pass): old blood-plumbing ---------
  // Existing painters in grave-stone clothes; the faint teal lights are
  // data (the dynamic light layer), not renderer edits — "something still
  // pools here" sold entirely from this file.
  stone_cistern: {
    painter: 'well', order: 54, shadow: 0.55, longShadow: 0.7,
    light: { radius: -2.0, color: '#8ad0c8', intensity: 0.12 },
  },
  votive_basin: {
    painter: 'fountain', order: 53, shadow: 0.45,
    light: { radius: -1.6, color: '#8ad0c8', intensity: 0.12 },
  },
  offering_urns: {
    painter: 'potCluster', order: 53, shadow: 0.5,
    params: { clay: '#5a5248', lid: '#8ad0c8' },
  },
  dry_runnel: {
    painter: 'leyLine', order: 30,
    params: { color: '#4aa89a' },
    light: { radius: -2.2, color: '#4aa89a', intensity: 0.1 },
  },
  // --- The fallen-colossus kit: ruin at landmark scale, stone clothes -------
  colossus_head: {
    painter: 'statue', order: 54, shadow: 0.65, longShadow: 1.2,
    params: { stone: '#9a9488', moss: '#5a6e42' },
  },
  colossus_fist: {
    painter: 'boulder', order: 54, shadow: 0.6, longShadow: 0.8,
    params: { color: '#95907f', edge: '#4a463c', material: 'stone', cracks: 0.7, grain: true },
  },
  broken_column: {
    painter: 'log', bakeWhole: 'static', bakeScope: 1.95, order: 52, shadow: 0.5, longShadow: 0.6,
    params: { color: '#8f8a7a', moss: '#5a6e42', form: 'column' },
  },
  ruin_plinth: {
    painter: 'slab', order: 53, shadow: 0.55, longShadow: 0.9,
    params: { shape: 'monolith', fill: '#8a8578', edge: '#45413a' },
  },
  // --- The brittle kit (DoodadRule.brittle): lifeless breakables ------------
  clay_pots: { painter: 'potCluster', order: 52, shadow: 0.35 },
  // A fissured plug: the boulder painter with cracks turned all the way up —
  // it LOOKS ready to fall, and it is. cluster: 0 pins the roll to MONO: a
  // plug must SEAL its gap (the disc is the door), so the look matches the
  // one sealing mass instead of the mass shrinking to match a split look.
  crumbling_wall: {
    longShadow: 0.8, painter: 'boulder', order: 55, shadow: 0.6,
    params: { color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone', cracks: 1, grain: true, contrast: 1.15, cluster: 0 },
  },
  // The hidden face: SAME stone vocabulary as the biome's own rock — the
  // camouflage IS the design; only the suspiciously clean strata whisper.
  // cluster: 0 for the same sealing reason as the crumbling plug above.
  secret_wall: {
    longShadow: 0.8, painter: 'boulder', order: 55, shadow: 0.6,
    params: { color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone', strata: {}, contrast: 0.95, cluster: 0 },
  },
  // --- THE REVEAL FACES (Secrets Movement II — the growing zone's fake
  // walls, data/annexes.ts). Same mono-plug law as the secret faces above
  // (cluster: 0 — the disc IS the seal), same native stone vocabulary; only
  // the finish differs per trigger verb: the cracked face wears its fissures
  // openly (a STRIKE invitation), the fitted face is suspiciously clean
  // coursed masonry (the PRESS tell), the draft seam is the faintest —
  // found by walking close, not by looking hard.
  cracked_face: {
    longShadow: 0.8, painter: 'boulder', order: 55, shadow: 0.6,
    params: { color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone', cracks: 1, grain: true, contrast: 1.2, cluster: 0 },
  },
  fitted_face: {
    longShadow: 0.8, painter: 'boulder', order: 55, shadow: 0.6,
    params: { color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone', strata: {}, contrast: 1.0, cluster: 0 },
  },
  draft_seam: {
    longShadow: 0.8, painter: 'boulder', order: 55, shadow: 0.55,
    params: { color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone', strata: {}, contrast: 0.8, cluster: 0 },
  },
  // The face's wreck: settled broken facing stone in the local palette —
  // the pile that REMAINS after the crumble (BrittleSpec.remains).
  face_rubble: { painter: 'scree', order: 37, params: { color: 'theme:obstacle' } },
  // The verdure cut's wreck: chopped stems and fallen fronds (the jungle
  // face's remains — same law, green voice).
  verdure_litter: { painter: 'scree', order: 37, params: { color: '#4a662a' } },
  // --- THE DISSOLUTION GRAMMAR's DEBRIS (engine/dissolve.ts; the `litter`
  // painter registers from render/vis/dissolveLayer.ts — THE NEW-PIECES
  // PREFERENCE: one painter, a `shape` per material, so the pile reads as
  // what broke — clay sherds, glass glints, rock scree, wood splinters, wet
  // pulp, rime). Ground-order, no blend bed (a drying piece must not re-bake
  // its chunk at every contraction step — the boulder_rubble law).
  debris_clay:      { painter: 'litter', order: 37, params: { color: '#9a8672', shape: 'sherd' } },
  debris_glass:     { painter: 'litter', order: 37, params: { color: '#c8dcdc', shape: 'glint' } },
  debris_rubble:    { painter: 'litter', order: 37, params: { color: 'theme:obstacle|#8a8276', shape: 'scree' } },
  debris_splinters: { painter: 'litter', order: 37, params: { color: '#6a5236', shape: 'splinter' } },
  debris_pulp:      { painter: 'litter', order: 37, params: { color: '#7a8a48', shape: 'pulp' } },
  debris_rime:      { painter: 'litter', order: 37, params: { color: '#bcd4e2', shape: 'glint' } },
  debris_bone:      { painter: 'litter', order: 37, params: { color: '#cfc4a8', shape: 'bone' } },   // D1: marrow chips
  debris_scraps:    { painter: 'litter', order: 37, params: { color: '#6e6650', shape: 'scrap' } },  // D1: cloth / leather / hide tatters, bent iron
  // --- Brittle wave 2: hazard breakables ------------------------------------
  // A decayed crossing: the plank painter saying 'rot' — missing boards over
  // the dark, a split seam, moss on the rails. Order matches sound bridges.
  rotten_bridge: {
    painter: 'plank', order: 44,
    params: { fill: '#55412b', line: '#332419', rot: true },
  },
  gas_pod: {
    painter: 'pod', order: 52, shadow: 0.45,
    params: { body: '#5a6e34', glow: '#b8d06a', aspectY: 1.08, glowY: -0.15, glowR: 0.46, pulseRate: 1.1 },
    light: { radius: -1.6, color: '#b8d06a', intensity: 0.1, flicker: 1.0 },
  },
  burst_sac: {
    painter: 'pod', order: 52, shadow: 0.45,
    params: { body: '#4a3a66', glow: '#b08ad8', aspectY: 0.9, glowY: -0.2, glowR: 0.5, pulseRate: 2.1 },
    light: { radius: -1.8, color: '#b08ad8', intensity: 0.12, flicker: 1.6 },
  },
  puffcap_cluster: {
    surfaceMotion: capSpores,
    painter: 'toadstools', order: 47,
    params: { cap: '#b7a15c', speck: '#e8dcc0' },
  },
  burial_urn: {
    painter: 'potCluster', order: 52, shadow: 0.4,
    params: { clay: '#8a8074', lid: '#6a6258' },
  },
  // The kilnhoard's fired urn: red-black hoard clay under a scorched lid —
  // the great wyrm's treasury, vessel by vessel (the potCluster reskin rule).
  // Unlit on purpose: the sleeping landlord is the room's one lamp.
  kiln_urn: {
    painter: 'potCluster', order: 52, shadow: 0.4,
    params: { clay: '#7a4632', lid: '#3a2620' },
  },
  // --- Munitions dressing (the powder-cache kit; rules in formations.ts) ---
  // Kegs: dark staved wood under iron lids (the potCluster reskin rule).
  powder_keg: {
    painter: 'potCluster', order: 53, shadow: 0.45,
    params: { clay: '#6a4a2e', material: 'wood', lid: '#3e4048' },
  },
  // Bundled charges: stacked round ends, leather-dark (firewoodPile reskin).
  munition_cache: {
    painter: 'firewoodPile', order: 52, shadow: 0.4,
    params: { wood: '#584634' },
  },
  // Pyramided iron shot: the cairn courses read as racked cannonballs.
  shot_stack: {
    painter: 'cairn', bakeWhole: 'static', order: 54, shadow: 0.55, longShadow: 0.8,
    params: { color: '#41434c', edge: '#16181e', form: 'shot' },
  },
  // --- The energist cache (the spell-chamber kit; rules in formations.ts) --
  // Live cells: squat teal vessels with a lit heart — struck, they spill
  // their keeping (brittle orb tradition). The light breathes at parity
  // with every other small emissive.
  charge_cell: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 52, bakeWhole: 'static', shadow: 0.4,
    params: { points: 4, color: '#2e6a62', material: 'crystal', coreGlow: { color: '#8fe8d8' } },
    light: { radius: -2, color: '#7fd8c8', intensity: 0.22, flicker: 1.2 },
  },
  // Capacitor pylons: worked monoliths with a pulsing gem inset — the
  // battery row's standing bones (solid; the slab's obelisk lane).
  rune_capacitor: {
    painter: 'slab', order: 54, shadow: 0.6, longShadow: 1.3,
    params: { shape: 'monolith', fill: '#3a4450', edge: '#141a22', gem: { color: '#7fd8c8' } },
    light: { radius: -2.6, color: '#7fd8c8', intensity: 0.25 },
  },
  // Spent cells: the same vessel, dead — dark glass, no light, shed clutter.
  spent_cell: {
    painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.3,
    params: { points: 4, color: '#2c3236', material: 'crystal' },
  },
  crystal_cluster: {
    surfaceMotion: mineralGlint,
    longShadow: 0.6, painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.5,
    params: { points: 7, color: '#4a7aa8', material: 'crystal', coreGlow: { color: '#9fd8ff' } },
    light: { radius: -2.2, color: '#7fc0f0', intensity: 0.22, flicker: 1.3 },
  },
  // The crystal-country kit (the attunement pass): the SPIRE is the tall
  // singing needle — few points, long shadow, the strongest lamp in the
  // family (a chorus of them lights a court); the GEODE is a split bowl
  // reading as treasure — dense facets, edge-lit, motes drifting out of
  // the crack.
  crystal_spire: {
    surfaceMotion: mineralGlint,
    longShadow: 1.25,
    painter: 'shard', order: 53, bakeWhole: 'static', shadow: 0.55,
    params: { points: 3, color: '#456a9e', material: 'crystal',
      coreGlow: { color: '#b8e4ff' }, edgeGlow: { color: '#9fd8ff', alpha: 0.3 } },
    light: { radius: -3.2, color: '#8fd0ff', intensity: 0.38, flicker: 1.6 },
  },
  geode_shell: {
    surfaceMotion: mineralGlint,
    longShadow: 0.55,
    painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.5,
    params: { points: 8, color: '#3f5a86', material: 'crystal',
      coreGlow: { color: '#cfe8ff' }, motes: { color: '#cfe8ff' } },
    light: { radius: -2, color: '#9fd8ff', intensity: 0.24, flicker: 2.2 },
  },
  // The storm-scar kit: lightning's leavings, all inert.
  fulgurite: {
    surfaceMotion: mineralGlint,
    longShadow: 0.6, painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.45,
    params: { points: 3, color: '#c8b088', material: 'crystal', coreGlow: { color: '#f0e4c0' } },
  },
  charged_crystal: {
    surfaceMotion: mineralGlint,
    longShadow: 0.55, painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.5,
    params: { points: 6, color: '#5a7ab0', material: 'crystal', coreGlow: { color: '#9fd8ff' } },
    light: { radius: -3, color: '#8fd0ff', intensity: 0.35, flicker: 6 },
  },
  static_bloom: {
    painter: 'sparkle', order: 47,
    // Storm-cool flakes (the painter's defaults are the Light's warm gold).
    params: { fill: '#e8f2ff', edge: '#9fc8ff' },
    light: { radius: -2.6, color: '#cfe4ff', intensity: 0.25, flicker: 9 },
  },
  storm_glass: {
    painter: 'liquid', order: 27,
    blend: { strength: 0.35, feather: 16, color: '#3a4a52' },
    params: {
      rim: { color: '#7a94a0', alpha: 0.5, grow: 2 },
      core: { color: '#4a6a78', alpha: 0.45 },
      sheen: { color: '#c8e8f0' },
    },
  },
  icicle_cluster: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.45, longShadow: 0.9,
    params: { points: 5, color: '#b6d4e6', material: 'ice', coreGlow: { color: '#eef8ff' } },
    light: { radius: -1.6, color: '#cfe8f4', intensity: 0.1, flicker: 1.3 },
  },
  // --- The spelunker kit: the strata fabric's cavern dressing ---------------
  // Stone reads through 'theme:' tokens so the SAME kinds self-tint per face:
  // grey teeth in the galleries, rust in a magma gallery, blued ice in a rime
  // one — one entry each, every underground palette served.
  stalagmite: {
    longShadow: 1.3, painter: 'boulder', order: 55, shadow: 0.55,
    params: {
      color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone',
      spire: true, contrast: 1.2, wet: true, quartz: {}, strata: {},
    },
  },
  dripstone_column: {
    longShadow: 1.8, painter: 'boulder', order: 55, shadow: 0.65,
    params: {
      color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone',
      spire: true, contrast: 1.3, wet: true, strata: {}, skirt: {},
    },
  },
  basalt_column: {
    longShadow: 1.5, painter: 'boulder', order: 55, shadow: 0.6,
    params: {
      color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone',
      spire: true, contrast: 1.4, cracks: 2, grain: true, strata: {},
    },
  },
  flowstone: {
    painter: 'mound', order: 30,
    params: { color: 'theme:wall|#7a7f92', edge: 'theme:obstacleEdge|#9aa0b4' },
    blend: { strength: 0.3, feather: 16, color: 'theme:wall|#7a7f92' },
  },
  rimstone_pool: {
    painter: 'liquid', order: 28,
    params: {
      rim: { color: '#8fa8b8', alpha: 0.6, grow: 3 },
      core: { color: '#16303c', alpha: 0.65 },
      sheen: { color: '#cfe8f0' },
    },
  },
  glowworm_veil: {
    painter: 'shard', order: 54, shadow: 0.25,
    params: { points: 3, color: '#274040', material: 'crystal',
      coreGlow: { color: '#8fe8c8' }, motes: { color: '#a8f0d8' } },
    light: { radius: -3, color: '#8fe8c8', intensity: 0.3, flicker: 1.2 },
  },
  crystal_vein: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 40, bakeWhole: 'static', shadow: 0.2,
    params: { points: 3, color: '#31527a', material: 'crystal', coreGlow: { color: '#9fd8ff' } },
    light: { radius: -1.4, color: '#7fc0f0', intensity: 0.12, flicker: 1.3 },
  },
  guano_heap: {
    painter: 'mound', order: 49, shadow: 0.3,
    params: { color: '#b8b09a', edge: '#8f8872' },
  },
  spelunker_pack: { painter: 'potCluster', order: 52, shadow: 0.35,
    params: { clay: '#806449', material: 'cloth', strap: '#bfaa85' } },
  // The HOLLOWS fabric: the seam wears the WALL's own tones (a crack in the
  // face, not a boulder in the room) — the tell is texture, not color; the
  // crevice reuses the cave-mouth painter (the pit_entrance precedent).
  hollow_seam: {
    painter: 'boulder', order: 55, shadow: 0.3,
    params: {
      color: 'theme:wall|#26263a', edge: 'theme:obstacleEdge', material: 'stone',
      cracks: 2, grain: true, contrast: 1.05, cluster: 0,
    },
  },
  crevice_shaft: {
    painter: 'caveMouth', order: 30,
    params: { tumble: 1 },
  },
  // The forgotten crypt's mouth (the door-scale secret, Secrets Movement IV):
  // old coursed stone around a cold throat — kerbstone greys, a guttering
  // grave-light glow, rubble where the sealing wall came down.
  forgotten_crypt_gate: {
    painter: 'caveMouth', order: 30,
    params: { color: '#6e6a5e', edge: '#8e887a', material: 'stone', glow: '#b9a06a', throat: '#080706', tumble: 1, teeth: {}, rubble: {} },
  },
  // --- The bog set: mire dressing + the contracting-fume hazard -------------
  // A waterlogged trunk gone half to moss — the log painter saying 'drowned'.
  sunken_log: {
    painter: 'log', bakeWhole: 'static', bakeScope: 1.95, order: 51, shadow: 0.4,
    params: { color: '#413828', moss: '#2f5230' },
  },
  // The will-o-the-mire: barely a body at all — the light IS the doodad.
  marsh_wisp: {
    painter: 'pod', order: 49,
    params: { form: 'wisp', body: '#1f2e22', glow: '#b8f0a0', aspectY: 0.82, glowY: -0.3, glowR: 0.62, pulseRate: 0.7 },
    light: { radius: -3.4, color: '#a8e890', intensity: 0.34, flicker: 3.4 },
  },
  // Cut peat stacked into a hummock: soft dark cover, tar on the nose.
  peat_mound: {
    painter: 'mound', bakeWhole: 'static', order: 50, shadow: 0.22,
    params: { earth: 'peat', color: '#403127', surface: '#796044' },
  },
  // --- The scavenger-web dressing: graveland + mire texture -----------------
  // The quag gels' own ground: a quivering ooze shallows, poured contiguous
  // like every liquid, sheened and slow-bubbling. Their habitat points here.
  gel_pool: {
    painter: 'liquid', order: 28,
    blend: { strength: 0.4, feather: 20, color: '#4a5e2e' },
    params: {
      rim: { color: '#6e8a3c', alpha: 0.55, grow: 3 },
      core: { color: '#55702f', alpha: 0.6 },
      sheen: { color: '#b7d478' },
      // Denser than the bog's default: slow-bubbling is the gel's signature,
      // so even a lone habitat pool keeps a live well or two.
      bubbles: { color: '#cfe89a', density: 0.9 },
    },
  },
  // A drowned stele barely proud of the water — old work, older silence.
  sunken_stone: {
    painter: 'slab', order: 50, shadow: 0.4,
    params: { shape: 'monolith', fill: '#2e3a34', edge: '#54685a' },
  },
  // A basalt needle over old graves; the cold violet at its heart is the
  // light layer's, at parity with every other emissive.
  black_obelisk: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 54, bakeWhole: 'static', shadow: 0.6, longShadow: 1.6,
    params: { points: 4, color: '#20242e', material: 'stone', coreGlow: { color: '#6a5a9a' } },
    light: { radius: -2.2, color: '#8a74c8', intensity: 0.16, flicker: 1.2 },
  },
  // A stump drowned in decades of candle wax — someone still lights them.
  tallow_stump: {
    painter: 'stump', bakeWhole: 'static', order: 52, shadow: 0.5,
    params: { color: '#c9bfa4', wax: true },
    light: { radius: -3.4, color: '#ffd890', intensity: 0.32, flicker: 3.4 },
  },
  // A turfed burial dome — the dead beneath the grass, the grass unbothered.
  barrow_mound: {
    painter: 'mound', bakeWhole: 'static', order: 50, shadow: 0.25, longShadow: 0.22,
    params: { earth: 'turf', color: '#534337', surface: '#6f7950' },
  },
  // A rotted trunk big enough to bar the way — cover that used to be a tree.
  hollow_log: {
    painter: 'log', bakeWhole: 'static', bakeScope: 1.95, order: 52, shadow: 0.5,
    params: { color: '#4a3c2c', moss: '#41603a', hollow: true },
  },
  // Stacked bones as a marker: someone counted these dead, and stopped.
  bone_cairn: {
    painter: 'cairn', bakeWhole: 'static', order: 53, shadow: 0.5, longShadow: 0.9,
    params: { color: '#cfc4ac', edge: '#8a8070', form: 'bone' },
  },
  // The mire-flower swollen with venom — its pop mints venom_seep, so the
  // fume CONTRACTS away on the skill's own envelope.
  venom_bloom: {
    painter: 'pod', order: 52, shadow: 0.45,
    params: { form: 'bloom', body: '#4a5e2c', glow: '#c8e86a', aspectY: 1.05, glowY: -0.12, glowR: 0.5, pulseRate: 1.6 },
    light: { radius: -1.7, color: '#c8e86a', intensity: 0.12, flicker: 1.2 },
  },
  rubble: { painter: 'rubble', order: 36 },
  banner_post: { painter: 'bannerPost', order: 55, shadow: 0.35, longShadow: 1.5 },
  // The mercenary camp's standard (was a warned disc-fallback).
  merc_banner: {
    painter: 'bannerPost', order: 55, shadow: 0.35, longShadow: 1.4,
    params: { cloth: '#8a6a3e' },
  },
  // THE MUMMERS' KIT (the mimicry troupe's camp — data/compositions.ts
  // 'mummers_camp'): the show's colors and the practice glass. Both reuse
  // standing painters — one data entry each, the visual-fabric law.
  masque_banner: {
    painter: 'bannerPost', order: 55, shadow: 0.35, longShadow: 1.4,
    params: { cloth: '#8a5aa8' },
  },
  mirrorglass_shard: {
    painter: 'aetherCrystal', order: 50, shadow: 0.3,
    params: { body: '#ccd6de', deep: '#8a98a8', gleam: '#ffffff' },
    light: { radius: -2.4, color: '#dbe6ee', intensity: 0.22, flicker: 0.7 },
  },
  beehive: {
    painter: 'pod', order: 53, shadow: 0.5,
    params: { form: 'hive', body: '#c8a24a', glow: '#e8cf7a', aspectY: 1.15, glowY: -0.2, glowR: 0.34, pulseRate: 1.4, bands: 3 },
  },
  obsidian: {
    longShadow: 0.7,
    painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.55,
    params: { points: 6, color: '#211e2a', material: 'stone', glass: 'theme:accent|#ff7a2a' },
  },
  lava_vent: {
    painter: 'vent', order: 50,
    params: { rim: '#140805', throat: '#1a0a06', hot: '#ff5a1e', core: '#ffd24a' },
    light: { radius: -3, color: '#ff7a2a', intensity: 0.5, flicker: 3.3 },
  },
  ember_vent: {
    painter: 'vent', order: 50,
    params: { rim: '#140805', throat: '#1a0a06', hot: '#ff5a1e', core: '#ffd24a' },
    light: { radius: -3, color: '#ff7a2a', intensity: 0.45, flicker: 3.3 },
  },
  flesh_pod: {
    painter: 'pod', order: 52, shadow: 0.5,
    params: {
      body: 'theme:obstacle', glow: 'theme:accent|#e86a7a', aspectY: 0.82,
      glowY: -0.1, glowR: 0.42, pulseRate: 1.9, veins: 'theme:accent|#e86a7a',
    },
    light: { radius: -2.2, color: '#e86a7a', intensity: 0.14, flicker: 1.3 },
  },
  // THE FLESH KIT: the warren is one creature — membranes and veins throb to
  // a SHARED heartbeat, the eye stalks watch you cross the room.
  flesh_membrane: {
    painter: 'membrane', order: 27,
    params: { skin: '#7a2a38', rim: '#8a3848', stria: '#4a0f1c' },
  },
  vein_cluster: {
    painter: 'veins', order: 29,
    params: { vessel: '#5a1522', pulse: '#ff7a86', node: '#6a1a28' },
    light: { radius: -1.7, color: '#e86a7a', intensity: 0.12, flicker: 1.1 },
  },
  eye_stalk: {
    painter: 'eyeStalk', order: 53, shadow: 0.5,
    params: { flesh: '#8a3848', sclera: '#e8dcd0', iris: '#d8b04a' },
  },
  rib_arch: {
    painter: 'ribArch', order: 53, shadow: 0.5, longShadow: 0.8,
    params: { bone: '#d8cdb8' },
  },
  // --- THE FLESH COUNTRY KIT (Sanguine / Gutworks / Ocular faces) ----------
  // Pools ride the shared 'liquid' painter (the gore idiom, recolored);
  // everything aware (sphincter, ocular_knot, lash_bed) is LIVE by nature.
  blood_pool: {
    painter: 'liquid', order: 26,
    params: {
      rim: { color: '#4a0a12', alpha: 0.62, grow: 3 },
      core: { color: '#7a1622', alpha: 0.84 },
      glisten: { color: '#f08a96' },
    },
  },
  chyme_pool: {
    painter: 'liquid', order: 26,
    params: {
      rim: { color: '#3a3a12', alpha: 0.6, grow: 3 },
      core: { color: '#5a5c1e', alpha: 0.8 },
      glisten: { color: '#c8cc6a' },
    },
  },
  weep_spring: {
    painter: 'liquid', order: 26,
    params: {
      rim: { color: '#2a3438', alpha: 0.55, grow: 2 },
      core: { color: '#3e5258', alpha: 0.72 },
      glisten: { color: '#cfe6ea' },
    },
  },
  clot_mound: {
    painter: 'clotMound', order: 51, shadow: 0.4,
    params: { body: '#4a0e16', sheen: '#a03844' },
  },
  artery_stalk: {
    painter: 'arteryStalk', order: 53, shadow: 0.5,
    params: { vessel: '#6a1a26', blood: '#c62e3e' },
    light: { radius: -1.8, color: '#c62e3e', intensity: 0.1, flicker: 1.4 },
  },
  sphincter: {
    painter: 'sphincterDoor', order: 54, shadow: 0.4,
    params: { flesh: '#7a2a34', rim: '#a84850', throat: '#160608' },
  },
  // The gross little door: taut skin over a pocket throat — see through it
  // dimly, then burst it (brittle carries the pop; this is only the skin).
  membrane_seal: {
    painter: 'membraneSeal', order: 54, shadow: 0.35,
    params: { skin: '#b06a72', rim: '#7a2a34', sheen: '#e8b8bc' },
  },
  // The polyp wears the pod painter in bile (the gas_pod recolor — one row,
  // zero code; the brittle rule carries its belch).
  gas_polyp: {
    painter: 'pod', order: 52, shadow: 0.45,
    params: { body: '#6a6e2e', glow: '#c2cc74', aspectY: 1.05, glowY: -0.18, glowR: 0.48, pulseRate: 1.5 },
    light: { radius: -1.6, color: '#c2cc74', intensity: 0.1, flicker: 1.2 },
  },
  villus_bed: {
    painter: 'villusBed', order: 28, bakeWhole: 'sway',
    params: { skin: '#5a2430', frond: '#8a4444', tip: '#c47a6a' },
  },
  gut_knuckle: {
    painter: 'gutKnuckle', order: 52, shadow: 0.5,
    params: { body: '#6e2a30' },
  },
  ocular_knot: {
    painter: 'ocularKnot', order: 53, shadow: 0.5,
    params: { flesh: '#5e2030', sclera: '#e4d6c8', iris: '#b8863a' },
  },
  lash_bed: {
    painter: 'lashBed', order: 28,
    params: { skin: '#3c1a26', lash: '#1e0c14' },
  },
  colossal_heart: {
    painter: 'colossalHeart', order: 55, shadow: 0.6,
    params: { body: '#8a2434', vein: '#5a1220', glow: '#f08a96' },
    light: { radius: -2.2, color: '#e86a7a', intensity: 0.28, flicker: 0.8 },
  },
  // THE CAUL KIT (the Giger key): black chitin over pale meat, cold violet
  // light. Same shared heartbeat as the flesh kit — one organism, two moods.
  chitin_fin: {
    painter: 'chitinFin', order: 53, shadow: 0.5, longShadow: 0.9,
    params: { plate: 'theme:obstacle|#2c2136', rim: '#6a5478', material: 'chitin' },
  },
  black_umbilic: {
    painter: 'umbilic', order: 53, shadow: 0.6,
    params: { cord: '#241a2c', rim: '#5a4468', glow: '#8a6ab0' },
    light: { radius: -1.6, color: '#8a6ab0', intensity: 0.14, flicker: 0.7 },
  },
  caul_sac: {
    painter: 'pod', order: 53, shadow: 0.45,
    // Full PodParams contract (aspectY/glowY/glowR/pulseRate are required —
    // a missing one is a NaN gradient and a dead frame, ask the live QA).
    params: {
      body: '#3a2c48', glow: '#9a72c8', veins: '#5a4468',
      aspectY: 1.15, glowY: -0.08, glowR: 0.45, pulseRate: 1.1,
    },
    light: { radius: -1.8, color: '#9a72c8', intensity: 0.12, flicker: 1.1 },
  },
  caul_eyes: {
    painter: 'eyeStalk', order: 53, shadow: 0.5,
    params: { flesh: '#3a2c48', sclera: '#d8cfe0', iris: '#9a72c8' },
  },
  maw_pit: {
    painter: 'mawPit', order: 18,
    blend: { strength: 0.42, feather: 18, color: '#221828' },
  },
  // THE COLONY BURROW (engine/lite.ts LITE_CFG.regen.burrowKind): the
  // findability tell planted at an ambient regen pocket's heart — the
  // exterminator can SEE where the collective breeds, and the hole SEALS
  // (evaporates) when the pocket is wiped. Runtime-planted only, never in
  // layouts; walkable ground decal by the default rule.
  colony_burrow: {
    painter: 'mawPit', order: 17,
    blend: { strength: 0.3, feather: 12, color: '#241c12' },
  },
  // THE BURROW WARDROBE (same law, native dress): biome-family faces for
  // the colony burrow above, every one the ONE mawPit painter re-clothed in
  // local materials — zero new painters. A pour row names its face via
  // LiteSwarmRow.burrowKind (engine/lite.ts); an undressed row keeps the
  // flesh maw, and the flesh/grave countries keep it ON PURPOSE. Same law
  // throughout: runtime-planted only, never in layouts, sealed by evap
  // when the pocket dies, walkable ground decal by the default rule.
  // The green countries' face — a root-boil: a knothole lipped in wet
  // bark, splinter teeth, a loam throat (the groves' firefly beds, the
  // garden's aphid herds).
  colony_gall: {
    painter: 'mawPit', order: 17,
    params: { gum: '#54402a', enamel: '#c8ac6a', gullet: '#120c04' },
    blend: { strength: 0.3, feather: 12, color: '#241a0e' },
  },
  // The bog's face — a weed-choked blister: moss-slick peat lip, reed-stub
  // teeth, bog-water dark (the mire's blood-mite beds).
  colony_blister: {
    painter: 'mawPit', order: 17,
    params: { gum: '#465838', enamel: '#a8b080', gullet: '#0a1208' },
    blend: { strength: 0.3, feather: 12, color: '#1c2a16' },
  },
  // The sands' face — a shard throat: an antlion funnel rimmed in packed
  // sand, sun-bleached chitin teeth (the hivesands' crawling floor).
  colony_sandthroat: {
    painter: 'mawPit', order: 17,
    params: { gum: '#a8824e', enamel: '#e8d8ac', gullet: '#241708' },
    blend: { strength: 0.3, feather: 12, color: '#8a6a3c' },
  },
  // The ash country's face — a cinder vent: heat-cracked char lip, scorched
  // teeth, a live-coal heart breathing its own light (the emberlings' door).
  colony_ashvent: {
    painter: 'mawPit', order: 17,
    params: { gum: '#33201a', enamel: '#7a5a42', gullet: '#ff7a2e' },
    blend: { strength: 0.3, feather: 12, color: '#1b0703' },
    light: { radius: -1.5, color: '#ff8a3a', intensity: 0.1, flicker: 1.4 },
  },
  // The snows' face — a rime crack: wind-glazed lip, icicle teeth, the
  // under-ice dark. RESERVED (no snow country pours today): the first
  // taiga/tundra pour row seats it by naming it — never a dead entry,
  // a reserved word (the descent-register doctrine).
  colony_rimecrack: {
    painter: 'mawPit', order: 17,
    params: { gum: '#8ab0cc', enamel: '#e8f4fc', gullet: '#0a1420' },
    blend: { strength: 0.3, feather: 12, color: '#b8d4e4' },
  },
  nerve_root: {
    painter: 'veins', order: 29,
    params: { vessel: '#382848', pulse: '#9a72c8', node: '#48305c' },
    light: { radius: -1.5, color: '#8a6ab0', intensity: 0.1, flicker: 1 },
  },
  // THE OSSUARY KIT (the Necropolis' interior sanctum — data/tilesets.ts
  // 'ossuary'). Bone dunes crowd the bonefields; shelf-walls stack into
  // reliquary rows (their candle-glow is the row's own light, a clarity
  // anchor); the overflow pits open pale-rimmed and dark-hearted.
  bone_mound: {
    painter: 'bonePile', bakeWhole: 'static', order: 53, shadow: 0.55, longShadow: 0.9,
    params: { bone: '#cfc4a8', dark: '#6a604e', skulls: 3 },
  },
  // THE CARRION MIDDEN (the accumulator family's larder — formations.ts
  // arms it brittle: striking it spills raisable meat): the bone-pile
  // painter in fleshier, fresher grave tones — a heap someone keeps FED.
  carrion_midden: {
    painter: 'bonePile', bakeWhole: 'static', order: 53, shadow: 0.5, longShadow: 0.85,
    params: { bone: '#c8b090', dark: '#5a4636', skulls: 2 },
  },
  ossuary_niche: {
    painter: 'boneShelf', order: 54, shadow: 0.55, longShadow: 1.0,
    params: { bone: '#c9bda0', dark: '#57503f', skulls: 4 },
    light: { radius: -1.8, color: '#ffd9a0', intensity: 0.14, flicker: 1.6 },
  },
  charnel_pit: {
    painter: 'chasmPit', order: 39,
    params: {
      rim: { color: '#8a8070', alpha: 0.55, grow: 5 },
      core: { color: '#0a0806' },
      bands: 1,
      cracks: { chance: 0.7, color: '#cfc4a8' },
      glow: { color: '#d8cdb0', alpha: 0.1 },
    },
  },
  // THE CHARNEL KIT's street furniture (rules + waystop formation in
  // data/formations.ts): the stalled dead-cart and the mounds it never
  // finished filling. Struck, both spill raisable bodies — the corpse
  // economy's harvest nodes (BrittleSpec.corpses; docs/engine/corpses.md).
  plague_cart: {
    painter: 'plagueCart', order: 54, shadow: 0.55, longShadow: 1.0,
    params: { wood: '#54422c', cloth: '#6e6650', flesh: '#9a8a72' },
  },
  shallow_grave: {
    painter: 'shallowGrave', bakeWhole: 'static', order: 22,
    params: { soil: '#4c4030', plank: '#6a5638', bone: '#cfc4a8' },
  },
  // THE EXTRACTION WELL (the seam's ground fixture — the node BODY stands on
  // it). Living face breathes marrow-light + motes; the spent face is the
  // same pan, drained and cracked (the kind-swap fires when a seam settles).
  // Marrow-pale by default; the light does the "reads as interactable" work.
  marrow_well: {
    painter: 'marrowWell', order: 30,
    params: { color: '#a5e3b4', rim: 'theme:obstacle|#4a5648' },
    light: { radius: -3.0, color: '#a5e3b4', intensity: 0.34, flicker: 1.4 },
  },
  marrow_well_spent: {
    painter: 'marrowWell', order: 30,
    params: { color: '#3a443c', rim: 'theme:obstacle|#4a5648', spent: true },
  },

  // THE LEYLINE KIT (the fracture capstone's confluences — 'leyline_nexus').
  // Everything keys 'theme:accent', so each element FACE (a TilesetVariant
  // theme override) recolors the whole kit with zero extra rows: the pyre
  // face runs ember, the rime face ice — one kit, four currents.
  ley_conduit: {
    painter: 'leyLine', order: 30,
    params: { color: 'theme:accent|#60d0ff' },
    light: { radius: -2.2, color: 'theme:accent|#60d0ff', intensity: 0.14 },
  },
  ley_font: {
    surfaceMotion: mineralGlint,
    longShadow: 0.6, painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.5,
    params: { points: 6, color: 'theme:obstacle|#1a3a4a', material: 'crystal', coreGlow: { color: 'theme:accent|#9fd8ff' } },
    light: { radius: -2.4, color: 'theme:accent|#7fc0f0', intensity: 0.24, flicker: 1.4 },
  },
  // The resonance nodes: one shard body each, tinted to its element (fixed
  // colors — the node IS its element even on a sibling face), pulsing light.
  pyre_node: {
    surfaceMotion: mineralGlint,
    longShadow: 0.7, painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.55,
    params: { points: 5, color: '#3a1408', material: 'crystal', coreGlow: { color: '#ff8a3a' } },
    light: { radius: -3, color: '#ff8a3a', intensity: 0.34, flicker: 2.6 },
  },
  gale_node: {
    surfaceMotion: mineralGlint,
    longShadow: 0.7, painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.55,
    params: { points: 5, color: '#12303a', material: 'crystal', coreGlow: { color: '#8fd8ff' } },
    light: { radius: -3, color: '#8fd8ff', intensity: 0.34, flicker: 3.2 },
  },
  rime_node: {
    surfaceMotion: mineralGlint,
    longShadow: 0.7, painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.55,
    params: { points: 5, color: '#16283a', material: 'crystal', coreGlow: { color: '#b8e8ff' } },
    light: { radius: -3, color: '#b8e8ff', intensity: 0.3, flicker: 1.6 },
  },
  stone_node: {
    surfaceMotion: mineralGlint,
    longShadow: 0.7, painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.55,
    params: { points: 5, color: '#2e2418', material: 'stone', coreGlow: { color: '#d8b06a' } },
    light: { radius: -2.4, color: '#d8b06a', intensity: 0.22, flicker: 1.2 },
  },
  // THE ABYSS KIT ('abyssal_rift', PoE-style): glowing fissures underfoot,
  // riven spikes reefing into jagged cover — all in the faction's violet.
  abyss_crack: {
    painter: 'groundFissure', order: 38,
    params: { vein: 'theme:accent|#b060e8' },
    light: { radius: -2.4, color: 'theme:accent|#b060e8', intensity: 0.26, flicker: 1.8 },
  },
  abyss_spine: {
    longShadow: 1.1, painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.55,
    params: { points: 4, color: '#140a20', material: 'stone', edgeGlow: { color: 'theme:accent|#b060e8', alpha: 0.45 } },
  },
  // THE GRAND ARENA's crowd: bench-rows of bobbing spectators on the stands
  // (colosseum recipe). Order above the wall band they sit on; the favor they
  // wave catches the theme's accent. They EMPTY (wilt) when the crown falls.
  crowd_row: {
    painter: 'crowdRow', order: 56,
    params: { bench: '#4a3f30', accent: 'theme:accent|#e8c85a' },
  },
  // THE RIVER-OF-FLAME KIT (hell's artery — data/tilesets.ts 'river_of_flame').
  // The forge monument breathes deep ember light (the terminus beacon you
  // steer toward down the whole artery); gibbet cages hold pale soul-wisps
  // (cold light against the river's orange — the two-tone read); the pyres
  // burn the same pale fire; banners carry no light source of their own (the
  // glyph smoulder is painter-side, cheaper than a light).
  hellforge_anvil: {
    painter: 'hellforge', order: 54, shadow: 0.6, longShadow: 1.2,
    params: { iron: 'theme:obstacle|#1c1714', ember: 'theme:accent|#ff6a22' },
    light: { radius: -3.2, color: '#ff7a2a', intensity: 0.8, flicker: 2.4 },
  },
  soul_cage: {
    painter: 'hangingCage', order: 53, shadow: 0.4, longShadow: 1.4,
    params: { iron: '#2a2622', wisp: '#9fd4ff', wood: '#33201a' },
    light: { radius: -2.4, color: '#9fd4ff', intensity: 0.4, flicker: 1.8 },
  },
  demon_banner: {
    painter: 'warBanner', order: 53, shadow: 0.35, longShadow: 1.5,
    params: { cloth: '#6e1418', pole: '#241a14', glyph: 'theme:accent|#ff8a4a' },
  },
  pyre_heap: {
    painter: 'pyre', order: 49, shadow: 0.4,
    params: { flame: '#9fd4ff', bone: '#cfc4ac' },
    light: { radius: -2.6, color: '#a8d0ff', intensity: 0.5, flicker: 2.2 },
  },
  // THE BOUNDARY-GATE + DURANCE KIT: the arch reads in the enclave's own
  // stone (theme-tinted, so every walled biome's gate answers its palette)
  // with a cold under-glow; pylons are coursed monoliths; the citadel's
  // braziers burn hate-green (one campfire param — the flame family retint);
  // racks are low dark furniture; the idol watches with a faint lit gaze.
  gate_arch: {
    painter: 'gateArch', order: 56, shadow: 0.35, longShadow: 1.4,
    params: { stone: 'theme:wall|#211d2b', edge: 'theme:obstacleEdge|#3d3750', glow: 'theme:accent|#7de84a' },
    light: { radius: -1.6, color: '#7de84a', intensity: 0.3, flicker: 1.6 },
  },
  gate_pylon: {
    painter: 'slab', order: 54, shadow: 0.6, longShadow: 1.6,
    params: { shape: 'monolith', fill: 'theme:wall|#211d2b', edge: 'theme:obstacleEdge|#3d3750' },
  },
  // THE TOLL-GATE's timber kit (boundary gate 'toll_gate' — the Holdfast
  // waypost): a lashed-log arch over the barred mouth and squared corner
  // posts. Wood tones stay FIXED (bandit carpentry travels with the crew —
  // it doesn't sample the biome's rock), and the arch's light burns warm:
  // the "somebody keeps this lit" tell against the Durance's cold green.
  toll_arch: {
    painter: 'gateArch', order: 56, shadow: 0.35, longShadow: 1.4,
    params: { stone: '#4a3a22', edge: '#6e5836', glow: '#e8b458' },
    light: { radius: -1.6, color: '#ffbe6a', intensity: 0.26, flicker: 2.2 },
  },
  toll_post: {
    painter: 'slab', order: 54, shadow: 0.6, longShadow: 1.6,
    params: { shape: 'monolith', fill: '#4a3a22', edge: '#6e5836' },
  },
  hate_brazier: {
    painter: 'campfire', order: 53, shadow: 0.5, longShadow: 0.6,
    params: { bowl: true, flame: '#7de84a' },
    light: { radius: -5.5, color: '#7de84a', intensity: 0.5, flicker: 5 },
  },
  torture_rack: {
    painter: 'tortureRack', order: 52, shadow: 0.45, longShadow: 0.8,
    params: { wood: '#2e2118', iron: '#3a3630', stain: '#3a0a12' },
  },
  hate_idol: {
    painter: 'statue', order: 54, shadow: 0.6, longShadow: 1.5,
    params: { stone: 'theme:obstacle|#2a2433', moss: '#4a7a42' },
    light: { radius: -2.0, color: '#7de84a', intensity: 0.18, flicker: 1.2 },
  },
  // --- The war-wound kit (the surface rift) ---------------------------------
  // HATE RENTS: ember_fissure's twin burning the Durance's cold green — what
  // leaks up through the crust out here isn't fire.
  hate_rent: {
    painter: 'chasmPit', order: 39,
    params: {
      rim: { color: '#1c2e22', alpha: 0.5, grow: 4 },
      core: { color: '#04080a' },
      bands: 0,
      cracks: { chance: 0.9, color: '#2f8a4e' },
      glow: { color: '#5ee88a', alpha: 0.26 },
    },
    light: { radius: -2.2, color: '#5ee88a', intensity: 0.28, flicker: 2.2 },
  },
  // HATE GLASS: ground vitrified by the tearing — obsidian's twin, its edge
  // lit from the wrong side of the world.
  hate_glass: {
    longShadow: 0.7,
    painter: 'shard', order: 50, bakeWhole: 'static', shadow: 0.55,
    params: { points: 5, color: '#0f1411', material: 'stone', edgeGlow: { color: '#7de84a', alpha: 0.45 } },
    light: { radius: -1.6, color: '#7de84a', intensity: 0.12, flicker: 1.1 },
  },
  // THE STANDING BREACH: the cave-ladder breach's surface twin (same wound
  // painter, the same underworld-red FAMILY — the player who has delved
  // knows the door), standing open at the Sundering's heart and burning
  // GRANDER than its cave kin: hotter edge, denser cracks, a taller ember
  // column. The unnamed ways read apart by fire, not by text.
  hell_breach: {
    painter: 'breach', order: 58,
    params: { edge: '#ff6a2a', cracks: 8, motes: { count: 9, color: '#ffb04a' } },
    light: { radius: -2.6, color: '#ff6a2a', intensity: 0.4, flicker: 2.8 },
  },
  tooth_row: {
    painter: 'teethRow', order: 52, shadow: 0.45,
    params: { gum: '#6a1a28', enamel: '#e8e0d0' },
  },
  spore_pod: {
    painter: 'pod', order: 52, shadow: 0.5,
    params: { body: '#4a5a2a', glow: '#adbf6a', aspectY: 1.1, glowY: -0.3, glowR: 0.5, pulseRate: 2.4 },
  },
  // Real little mushrooms lit from within — the light layer carries the
  // ambient pulse (flicker) at parity with every other emissive.
  glow_cap: {
    painter: 'dome', order: 52,
    params: { halo: '#c8ffa0', cap: '#8fd06f' },
    light: { radius: -3.2, color: '#c8ffa0', intensity: 0.3, flicker: 1.4 },
  },
  bone: { painter: 'bones', order: 52, params: { color: '#d8cdb8' } },
  bonewright_grave: {painter:'surgicalGrave',order:55,shadow:.55},
  bonewright_grave_spent: {painter:'surgicalGrave',order:53,shadow:.3},
  tombstone: {
    longShadow: 0.9,
    painter: 'slab', bakeWhole: 'static', order: 55, shadow: 0.6,
    params: { shape: 'arch', fill: '#8a8a94', edge: '#4a4a54', engraving: '#5a5a64' },
  },
  ruin_obelisk: {
    longShadow: 1.1,
    painter: 'slab', order: 54, shadow: 0.65,
    params: { shape: 'monolith', fill: '#1c1830', edge: '#7a4fb0', gem: { color: '#a06ad8' } },
    light: { radius: -2.4, color: '#a06ad8', intensity: 0.22 },
  },
  // A REAL crystalline cluster now (what the kind always promised): warm
  // faceted shards, pulsing core, Light motes rising off the facets — the
  // glow itself is the light layer's (flicker at parity with every other
  // emissive), never a painted halo disc.
  light_spot: {
    longShadow: 0.5, painter: 'shard', order: 54, shadow: 0.4,
    params: { points: 6, color: '#c8a84e', material: 'crystal',
      coreGlow: { color: '#fff2c0' }, motes: { color: '#ffe9a8' } },
    light: { radius: -3.4, color: '#ffe08a', intensity: 0.5, flicker: 1.8 },
  },
  // THE GLOAMING's spawned lightwell (engine/lightwells.ts): a knot of pale
  // light flaring up through the murk. Same shard grammar as the Descent's
  // light_spot, worn moon-gold and WIDE — its drawn glow IS the residence
  // that feeds the LIGHT meter (drawn == tested), so the flicker stays low
  // and the reach generous. Dimming is the fabric's own (power scales this
  // spec through lightReach); at zero it dissipates.
  gloomwell: {
    longShadow: 0.5, painter: 'shard', order: 54, shadow: 0.4,
    params: { points: 7, color: '#d8c890', material: 'crystal',
      coreGlow: { color: '#fff6d8' }, motes: { color: '#ffeebc' } },
    light: { radius: -6.5, color: '#ffeebc', intensity: 0.55, flicker: 0.9 },
  },
  // The player's own planted light (the Kindle skill): a hand-set votive —
  // smaller pool, humbler reach, the same lightwell contract.
  kindled_wick: {
    painter: 'wayshrine', order: 55, shadow: 0.4, longShadow: 0.7,
    params: { stone: '#6e6254', roof: '#4a4034', flame: '#ffd890' },
    light: { radius: -5.5, color: '#ffd890', intensity: 0.5, flicker: 1.2 },
  },
  // The kill-shed mote (the Gutterglow gem's proc): a guttering ember-shard
  // standing where the slain fell — smaller than the wick in every way, and
  // its quick-decay pool row (data/lightwells.ts) means the glow never
  // outlives the fight that shed it.
  gutterglow_mote: {
    painter: 'shard', order: 54, shadow: 0.25,
    params: { points: 5, color: '#e8b868', material: 'crystal',
      coreGlow: { color: '#ffe8b8' }, motes: { color: '#ffd890' } },
    light: { radius: -4.5, color: '#ffd890', intensity: 0.45, flicker: 1.4 },
  },
  descent_platform: {
    painter: 'platformRing', order: 54,
    light: { radius: -2.2, color: '#7fe0d8', intensity: 0.3 },
  },

  // --- Built things ---------------------------------------------------------
  // Timber by default; a structure wanting masonry says material:'stone' and
  // the same painter lays running-bond seams instead of grain.
  wall: { painter: 'palisade', order: 52, longShadow: 0.6, params: { fill: 'theme:wall|#5e4c34', edge: '#2c2418', material: 'wood' } },
  window: { painter: 'windowSlit', order: 58 },
  door: { painter: 'door', order: 58 },
  dock: {
    painter: 'dock', order: 58,
    light: { radius: 90, color: '#ffd898', intensity: 0.3, flicker: 2.2 },
  },
  // THE HARBOR BOARD (data/ports.ts): the port's notice board a step inland
  // of the dock — dwell to read the hearsay / hire passage / buy a chart.
  // The signpost painter under a reading-lantern glow.
  harbor_board: {
    painter: 'signpost', order: 55, shadow: 0.4, longShadow: 1.4,
    light: { radius: 60, color: '#ffd898', intensity: 0.2, flicker: 1.6 },
  },
  // THE MUSTER HORN (data/harborholds.ts): the harborhold's horn post on the
  // gate apron — dwell to open the hold panel (arm the defense, pay the
  // restoration, read the town's standing). The mounted brass horn catches
  // an ember-warm watch light at dusk.
  muster_horn: {
    painter: 'harborHorn', order: 55, shadow: 0.4, longShadow: 1.4,
    light: { radius: 75, color: '#ffb464', intensity: 0.3, flicker: 2.4 },
  },
  // THE BOUNTY BOARD (Lastlight's inn front + data/harborholds.ts service
  // row): a REAL notice board now (vis/paintersInn.ts noticeBoard — two
  // posts, a plank face, pinned writs, a little rain cap) under the same
  // parchment-warm reading light; the harbor board wears the identical face.
  bounty_board: {
    painter: 'noticeBoard', order: 55, shadow: 0.4, longShadow: 1.4, bakeWhole: 'static',
    params: { wood: '#5c4630', cap: '#3a2c1c', paper: '#e4d8b4', paper2: '#d4c49c', pin: '#c8402c' },
    light: { radius: 55, color: '#e8a84a', intensity: 0.22, flicker: 1.4 },
  },
  campfire: {
    painter: 'campfire', order: 53,
    light: { radius: -5, color: '#ffae52', intensity: 0.6, flicker: 6 },
  },
  // A horizontal passage cut into a standing rock face. Pits below retain
  // their circular descending throat; native entry geometry and seeds stay fixed.
  cave_entrance: {
    painter: 'caveMouth', order: 55,
    params: {
      rockFace: true,
      color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone',
      glow: '#caa860', teeth: {}, rubble: {}, vines: { color: 'theme:tree' },
    },
    light: { radius: -2, color: '#caa860', intensity: 0.25, flicker: 2.5 },
  },
  // A plank trapdoor set flush in a house floor — the quiet way down to the
  // cellar (data/sidezones.ts 'cellar_hatch').
  cellar_hatch: {
    painter: 'hatch', order: 54,
    params: { wood: '#5c4630', seam: '#3a2c1c', frame: '#2e2418', ring: '#8a8578' },
  },
  // The Pit's maw (the pit package's furnish): bottomless dark ringed in
  // tumbled home-stone, torchlight licking up from somewhere far below.
  pit_entrance: {
    painter: 'caveMouth', order: 55,
    params: {
      color: 'theme:obstacle', edge: 'theme:obstacleEdge', material: 'stone',
      glow: '#c8a84b', throat: '#050507', tumble: 1, teeth: {}, rubble: {},
    },
    light: { radius: -2, color: '#c8a84b', intensity: 0.4, flicker: 4 },
  },
  // --- THE LAIR MOUTHS (the lair fabric, data/lairs.ts) --------------------
  // Every den door rides the parameterized caveMouth: same geology grammar,
  // its own blood. The frostmaw breathes cold blue past icicle teeth; the
  // hovel door is peat and root under witchlight; the vault gate is
  // sunkstone gone gold at the throat. Fixed palettes on purpose — a lair
  // mouth should read as ITSELF whatever country it stands in.
  // THE UNNAMED WAYS (2026-08-07 ruling): no mouth into minted ground
  // speaks its name — the visual IS the identity, and the country
  // introduces itself only once entered. Veteran knowledge lives in the
  // player's head, never in a label (the painters keep the capability;
  // the data simply says nothing).
  frostmaw_maw: {
    painter: 'caveMouth', order: 55,
    params: {
      rockFace: true,
      color: '#3a4a58', edge: '#7a98ac', material: 'stone',
      glow: '#8ac8e8', throat: '#0a1016', teeth: {},
    },
    light: { radius: -2, color: '#8ac8e8', intensity: 0.3, flicker: 2 },
  },
  hovel_door: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#2c3018', edge: '#4c542e', material: 'wood',
      glow: '#b8d070', throat: '#0a0c06', vines: { color: '#4a5a2c' },
    },
    light: { radius: -2, color: '#b8d070', intensity: 0.32, flicker: 3.5 },
  },
  sphinx_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#3e321a', edge: '#70603a', material: 'stone',
      glow: '#f0d078', throat: '#0c0a06', rubble: {}, tumble: 1,
    },
    light: { radius: -2, color: '#f0d078', intensity: 0.28, flicker: 1.6 },
  },
  // Wave two: the bull's gore-stained gate, the wyrm's glassed barrow (its
  // banked-fire glow is the warning), the matron's silk-shrouded bole.
  maze_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#3c2c1c', edge: '#6a5238', material: 'stone',
      glow: '#d88a4a', throat: '#0c0806', rubble: {},
    },
    light: { radius: -2, color: '#d88a4a', intensity: 0.26, flicker: 2 },
  },
  wyrm_barrow_mouth: {
    painter: 'caveMouth', order: 55,
    params: {
      rockFace: true,
      color: '#2e2018', edge: '#5a3c2a', material: 'stone',
      glow: '#ff8a2a', throat: '#140a04', teeth: {},
    },
    light: { radius: -2, color: '#ff8a2a', intensity: 0.42, flicker: 5 },
  },
  // The kilnhoard's maw (the wyrm caldera's ring-floor door — lairs wave
  // seven): a fired throat down through the mound, urn-warm light breathing
  // out of it. The banked glow runs SLOW — the wyrm below is asleep, and
  // even his doorway takes long breaths.
  kiln_maw: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#32200f', edge: '#64401f', material: 'stone',
      glow: '#ff9a3a', throat: '#160b04', teeth: {},
    },
    light: { radius: -2, color: '#ff9a3a', intensity: 0.34, flicker: 1.2 },
  },
  spinney_bole: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#322c1e', edge: '#585034', material: 'wood',
      glow: '#e8e4d0', throat: '#0a0906', vines: { color: '#d8d4c0' },
    },
    light: { radius: -2, color: '#e8e4d0', intensity: 0.22, flicker: 1.2 },
  },
  // The ladder's crown: a crag throat breathing furnace-light — the climb's
  // own warning, visible from the valley floor.
  roost_crag: {
    painter: 'caveMouth', order: 55,
    params: {
      rockFace: true,
      color: '#4a4238', edge: '#786a54', material: 'stone',
      glow: '#ff9a3a', throat: '#120c06', teeth: {}, rubble: {},
    },
    light: { radius: -2, color: '#ff9a3a', intensity: 0.45, flicker: 4 },
  },
  // Wave four: the trench's drowned throat and the barrow's night door.
  trench_maw: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#1e3240', edge: '#3a586c', material: 'stone',
      glow: '#7ab8d8', throat: '#040a10', teeth: {},
    },
    light: { radius: -2, color: '#7ab8d8', intensity: 0.3, flicker: 1.5 },
  },
  barrow_door: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#322e22', edge: '#5a5440', material: 'stone',
      glow: '#b8a8e8', throat: '#0a0810', rubble: {},
    },
    light: { radius: -2, color: '#b8a8e8', intensity: 0.3, flicker: 1.8 },
  },
  // Wave six — the ring-tenant lane's default den door (data/lairs.ts): a
  // court's broken wellhead gone to the brood, breathing venom-light.
  scorpion_well: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#4a3c24', edge: '#7a6844', material: 'stone',
      glow: '#c8d060', throat: '#0c0a04', rubble: {}, tumble: 1,
    },
    light: { radius: -2, color: '#c8d060', intensity: 0.26, flicker: 2.4 },
  },
  // Wave eight — the homed kin's five doors (data/lairs.ts wave eight).
  // The readers' bower: silk-hung green dark, patient as a folded arm.
  bower_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#22421a', edge: '#3f6a2c', material: 'wood',
      glow: '#8ed070', throat: '#060a05', vines: { color: '#c8d8a0' },
    },
    light: { radius: -2, color: '#8ed070', intensity: 0.22, flicker: 1.4 },
  },
  // The winter yard's gap: stamped earth going down, musk-warm out of the cold.
  stamping_gap: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#3a3226', edge: '#5c5038', material: 'wood',
      glow: '#b08a50', throat: '#0a0805', rubble: {},
    },
    light: { radius: -2, color: '#b08a50', intensity: 0.2, flicker: 1.2 },
  },
  // The glacier's throat: blue ice with teeth, breathing an older cold.
  glacier_mouth: {
    painter: 'caveMouth', order: 55,
    params: {
      rockFace: true,
      color: '#2a4150', edge: '#487086', material: 'ice',
      glow: '#8ed0ec', throat: '#04080c', teeth: {},
    },
    light: { radius: -2, color: '#8ed0ec', intensity: 0.28, flicker: 1.6 },
  },
  // The Hunt's gate: trophy-hung timber, witchlight kept for the riders.
  hunt_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#2e2a20', edge: '#524a38', material: 'wood',
      glow: '#9fd8b0', throat: '#08070a', rubble: {},
    },
    light: { radius: -2, color: '#9fd8b0', intensity: 0.26, flicker: 2.0 },
  },
  // The sea-cave at the wrack line: foam-edged dark with a pulse in it.
  tide_hollow: {
    painter: 'caveMouth', order: 55,
    params: {
      rockFace: true,
      color: '#1e4038', edge: '#3a6c5c', material: 'stone',
      glow: '#9fe8d8', throat: '#04100c', teeth: {},
    },
    light: { radius: -2, color: '#9fe8d8', intensity: 0.28, flicker: 1.8 },
  },
  // Wave nine — the homed kin's two doors (data/lairs.ts wave nine).
  // The drummed burrow at the dune lip: sand-pale, shell-ribbed, and if you
  // stand still you can feel the measure through your boots.
  drum_burrow: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#b8a274', edge: '#d8c890', material: 'stone',
      glow: '#e8906a', throat: '#141008', rubble: {},
    },
    light: { radius: -2, color: '#e8906a', intensity: 0.2, flicker: 2.6 },
  },
  // The works gate on hell's marches: iron-ribbed charcoal, chain-hung,
  // breathing forge heat that never went out.
  windlass_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#33231c', edge: '#5a3a28', material: 'metal',
      glow: '#ff8a3a', throat: '#0c0502', rubble: {}, tumble: 1,
    },
    light: { radius: -2, color: '#ff8a3a', intensity: 0.3, flicker: 2.2 },
  },
  // The chain harrow — the Chainworks' lane sled (data/lairs.ts wave nine):
  // the parametric beam painter as a spiked iron drag-bar, ember-edged. Its
  // beamHw/beamHh mirror the rider's rect surface EXACTLY (the agreement
  // contract, validation-pinned — the drawn body IS the tested rect).
  chain_harrow: {
    painter: 'rimeFlail', order: 46,
    params: { material: 'metal', beamHw: 30, beamHh: 12, body: '#4a3428', edge: '#ff8a3a' },
  },

  // --- Ritual + event set-pieces -------------------------------------------
  tentacle_field: { painter: 'tentacleField', order: 56 },
  ritual_pentagram: { painter: 'pentagram', order: 57 },
  // Arena ward seals (data/arenas.ts): the boss-gating ritual anchors. The
  // live seal burns; its broken face is the same painter, stilled + cracked.
  ...Object.fromEntries(Object.entries(ARENA_BINDINGS).flatMap(([material, art]) =>
    ['', '_broken', '_tally'].map(suffix => [art.kind + suffix, {
      painter: 'wardSeal', order: 57, params: { material, broken: suffix === '_broken', tally: suffix === '_tally' },
      ...(suffix ? {} : { light: { radius: -2.15, color: art.light, intensity: 0.24, flicker: 1.7 } }),
    }]))),
  ward_seal: {
    painter: 'wardSeal', order: 57,
    params: { ring: '#c8763a', sigil: '#ffb066', ember: '#ff9a50' },
    light: { radius: -2.6, color: '#ff9a50', intensity: 0.32, flicker: 2.2 },
  },
  ward_seal_broken: { painter: 'wardSeal', order: 57, params: { broken: true } },
  // WORLD BOSSES (packages/defs/worldboss.ts) — the serpent's coil wall: a
  // scaled hide-mound plugging a sealed pass (rules registered by the package;
  // the engine lays and crumbles them at runtime).
  wyrm_coil: {
    longShadow: 0.8,
    painter: 'boulder', order: 55, shadow: 0.65,
    params: {
      color: '#5c7a4c', edge: '#2c3e24', material: 'chitin', contrast: 1.1,
      cluster: 0.35, grain: true, strata: {},
    },
  },
  // Velketh's throne — the great husk dais the lair sovereign is fused to
  // (ground overlay: the boss STANDS on it; it never blocks).
  husk_throne: {
    painter: 'liquid', order: 26,
    blend: { strength: 0.45, feather: 26, color: '#3a2a48' },
    params: {
      rim: { color: '#7e56ae', alpha: 0.5, grow: 4 },
      core: { color: '#3a2a48', alpha: 0.72 },
      squiggles: { color: '#9a6ad2' },
    },
    light: { radius: -1.6, color: '#9a6ad2', intensity: 0.22, flicker: 1.2 },
  },
  breach: {
    painter: 'breach', order: 58,
    params: { edge: '#d84a2a' },
    light: { radius: -2.4, color: '#d84a2a', intensity: 0.35, flicker: 2.8 },
  },
  isle_beacon: {
    painter: 'beacon', order: 59,
    light: { radius: 120, color: '#7fd0ff', intensity: 0.4 },
  },
  // THE QUAY BEACON (world/seas.ts port spots): a planned harborage sighted
  // from the water — the sea fabric's landing-zone signage, warm against the
  // isles' cool (a haven's beacon re-tints via the doodad's adorn).
  quay_beacon: {
    painter: 'beacon', order: 59,
    light: { radius: 120, color: '#ffd898', intensity: 0.4 },
  },
  // --- SURVEY SPIRES (the 'beacon' zone objective — data/beacons.ts) --------
  // One painter, two kinds: the engine swaps dormant → lit at full charge (a
  // pure KIND swap, so the bake cache and the light layer both follow the
  // data). The dormant stone barely breathes; the lit one is a landmark lamp.
  survey_spire: {
    painter: 'surveySpire', order: 54, shadow: 0.5, longShadow: 1.6,
    params: { stone: 'theme:obstacle|#646c7a', gem: '#8fd4ff' },
    light: { radius: -2.6, color: '#8fd4ff', intensity: 0.16 },
  },
  survey_spire_lit: {
    painter: 'surveySpire', order: 54, shadow: 0.5, longShadow: 1.6,
    params: { stone: 'theme:obstacle|#646c7a', gem: '#bfe8ff', lit: true },
    light: { radius: -5.0, color: '#9fdcff', intensity: 0.6, flicker: 1.6 },
  },
  // The ATTUNEMENT CIRCUIT's waystones (ObjectiveSpec beacon count 2+): the
  // spire's smaller kin on the same painter — teal-veined, humbler light.
  waystone: {
    painter: 'surveySpire', order: 54, shadow: 0.5, longShadow: 1.3,
    params: { stone: 'theme:obstacle|#5e6a66', gem: '#7fe8c8' },
    light: { radius: -2.4, color: '#7fe8c8', intensity: 0.14 },
  },
  waystone_lit: {
    painter: 'surveySpire', order: 54, shadow: 0.5, longShadow: 1.3,
    params: { stone: 'theme:obstacle|#5e6a66', gem: '#b8ffe4', lit: true },
    light: { radius: -4.4, color: '#8ff0d4', intensity: 0.5, flicker: 1.4 },
  },
  // --- THE OBJECTIVE FIXTURES (contest-law kinds — data/rifts.ts /
  // pyres.ts / digsites.ts). Every face an existing painter re-dressed (the
  // skyglass_spur doctrine): the seeping tear is the chasm-pit painter
  // glowing the zone's own accent; sealed, the same seam scarred dark. The
  // cold pyre is the regent-brazier's iron bowl; lit, the campfire's flame
  // and a REGISTERED lightwell (the light row is the objective's payoff).
  // The burial mound is a cairn; dug, its stones spill as scree.
  rift_tear: {
    painter: 'chasmPit', order: 38,
    params: {
      rim: { color: '#241430', alpha: 0.5, grow: 4 },
      seam: { rocky: true, width: 0.48, color: 'theme:accent|#c86aff' },
      core: { color: '#0a0512' },
      bands: 0,
      cracks: { chance: 0.9, color: 'theme:accent|#c86aff' },
      glow: { color: 'theme:accent|#c86aff', alpha: 0.24 },
    },
    light: { radius: -2.6, color: 'theme:accent|#c86aff', intensity: 0.3, flicker: 2.2 },
  },
  rift_tear_sealed: {
    painter: 'chasmPit', order: 38,
    params: {
      rim: { color: '#1c1822', alpha: 0.4, grow: 3 },
      seam: { rocky: true, width: 0.055, color: '#5c5268', sealed: true },
      core: { color: '#14101a' },
      bands: 0,
      cracks: { chance: 0.35, color: '#3a3444' },
    },
  },
  night_pyre: {
    painter: 'campfire', order: 53, shadow: 0.5,
    params: { bowl: true, cold: true },
  },
  night_pyre_lit: {
    painter: 'campfire', order: 53, shadow: 0.5, longShadow: 0.6,
    params: { bowl: true },
    light: { radius: -6, color: '#ffc878', intensity: 0.6, flicker: 3.5 },
  },
  burial_mound: {
    painter: 'cairn', bakeWhole: 'static', order: 54, shadow: 0.55, longShadow: 0.9,
    params: { color: 'theme:obstacle|#7a6e58', edge: 'theme:obstacleEdge|#98886c' },
  },
  burial_mound_dug: {
    painter: 'mound', bakeWhole: 'static', order: 37,
    params: { earth: 'dug', color: '#574435', surface: '#827157', rubble: 'theme:obstacle|#7a6e58' },
  },

  // --- THE RESOURCE HARVEST (data/harvest.ts) — gatherable nodes, one look
  // per country family (the reskin doctrine: existing painters, local tones);
  // harvest_husk is the shared shattered face every node breaks into.
  harvest_amberbole: {
    painter: 'pod', order: 52, shadow: 0.45,
    params: { form: 'resin', body: '#8a6224', glow: '#ffd062', aspectY: 1.15, glowY: -0.15, glowR: 0.45, pulseRate: 0.5 },
    light: { radius: -1.7, color: '#ffc862', intensity: 0.11, flicker: 0.5 },
  },
  harvest_gloomcap: {
    surfaceMotion: capSpores,
    painter: 'toadstools', order: 47,
    params: { cap: '#4e7a86', speck: '#a8e8d8' },
  },
  harvest_geode: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.45,
    params: { points: 5, color: '#6a4aa8', material: 'crystal', coreGlow: { color: '#d8c8ff' } },
    light: { radius: -2.2, color: '#b89aff', intensity: 0.2, flicker: 1.1 },
  },
  harvest_sunstone: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.45,
    params: { points: 4, color: '#c89040', material: 'crystal', coreGlow: { color: '#ffe8a8' } },
  },
  harvest_frostvein: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.45,
    params: { points: 4, color: '#8ab4d0', material: 'ice', coreGlow: { color: '#e8f6ff' } },
  },
  harvest_marrowheap: {
    painter: 'bonePile', bakeWhole: 'static', order: 51,
    params: { bone: '#dbccb2', dark: '#79644e', depth: 1, skulls: 2 },
  },
  harvest_cinderbloom: {
    painter: 'vent', order: 51, shadow: 0.35,
    params: { rim: '#4a3226', throat: '#1c1210', hot: '#ff9a50', core: '#ffe8c8' },
    light: { radius: -2.4, color: '#ff9a50', intensity: 0.26, flicker: 2.4 },
  },
  harvest_tideglass: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.4,
    params: { points: 4, color: '#7ab8b0', material: 'crystal', coreGlow: { color: '#e8fff8' } },
  },
  harvest_cropstone: {
    painter: 'gourds', order: 51, shadow: 0.35,
    params: { color: '#c88e2e', stem: '#5a6a30', vine: '#3c4a26' },
  },
  harvest_aetherbloom: {
    painter: 'pod', order: 52, shadow: 0.35,
    params: { form: 'bloom', body: '#c8b878', glow: '#fff0b8', aspectY: 1.2, glowY: -0.18, glowR: 0.5, pulseRate: 0.7 },
    light: { radius: -2.0, color: '#fff0b8', intensity: 0.18, flicker: 0.7 },
  },
  // THE DEBRIS FACE (the dissolution grammar D1): the husk paints through the
  // litter painter so each family's look (HarvestNodeDef.husk → Doodad.
  // litterLook) tints the ONE husk kind — grey scree only for a bare piece.
  harvest_husk: {
    painter: 'litter', order: 37, params: { color: '#6e675c', shape: 'scree' },
  },

  // --- The AETHERIAL kit (vis/paintersAether.ts — the cloud shelves) --------
  cloud_billow: {
    painter: 'cloudBillow', order: 44, shadow: 0.25,
    params: { body: 'theme:obstacle|#e7ecf7', shadow: 'theme:obstacleEdge|#a9b6d4', crown: '#fdfdff' },
  },
  aether_crystal: {
    painter: 'aetherCrystal', order: 50, shadow: 0.3,
    params: { body: '#bcd6ff', deep: '#6c86c8', gleam: '#ffffff' },
    light: { radius: -3.2, color: '#9fc4ff', intensity: 0.4, flicker: 0.8 },
  },
  // A lone icier tine of the same crystal painter — brittle (one blow and it
  // sings apart): the shelves get something to CUT and the lurker gets kin
  // to hide among.
  skyglass_spur: {
    painter: 'aetherCrystal', order: 50, shadow: 0.25,
    params: { body: '#d4ecf8', deep: '#8fb4d8', gleam: '#ffffff' },
    light: { radius: -2.6, color: '#bfe4f8', intensity: 0.3, flicker: 0.5 },
  },
  // The vent painter in sky dress: a breathing rift whose plume QUICKENS
  // (DoodadRule.effect status_wash → windswept) — the speed-pad made ground.
  updraft_vent: {
    painter: 'vent', order: 46,
    params: { rim: '#b8c6de', throat: '#8fa3cc', hot: '#dcecf8', core: '#ffffff' },
    light: { radius: -2.4, color: '#dceafc', intensity: 0.22, flicker: 2.4 },
  },
  // The fountain painter breathing cold vapor instead of votive water.
  mist_font: {
    painter: 'fountain', order: 53, shadow: 0.4,
    light: { radius: -2.0, color: '#bfe0f8', intensity: 0.18 },
  },
  // --- THE WEATHERWORKS KIT (grounded weather, any land biome) -------------
  // The Aetherial dressing's earthbound cousins: same painters, humbler
  // dress — a vapor floor-pool (liquid painter in mist tones), a brittle
  // storm-crystal (aetherCrystal in charged grey-green), and the
  // haven-stone (the waystone's painter wearing the Cloudherd's tint).
  mist_pool: {
    painter: 'liquid', order: 46,
    blend: { strength: 0.28, feather: 20, color: '#cfd8e6' },
    params: {
      core: { color: '#d4deea', alpha: 0.22 },
      tufts: { color: '#c4d2e2', flower: '#eef4fa' },
    },
  },
  stormglass_shard: {
    painter: 'aetherCrystal', order: 50, shadow: 0.25,
    params: { body: '#cfd8b8', deep: '#8a9a6c', gleam: '#fdffe8' },
    light: { radius: -2.6, color: '#e8f0c8', intensity: 0.28, flicker: 1.8 },
  },
  haven_stone: {
    painter: 'surveySpire', order: 54, shadow: 0.5, longShadow: 1.2,
    params: { stone: 'theme:obstacle|#68707e', gem: '#cfeaff' },
    light: { radius: -2.8, color: '#cfeaff', intensity: 0.2, flicker: 0.6 },
  },
  // Pale fleece-grass (the liquid tuft painter in cloud colors) — the
  // grazers' pasture; soft floor the shelves read as LIVED ON.
  cloudwool_tuft: {
    painter: 'liquid', order: 47,
    blend: { strength: 0.3, feather: 18, color: '#e8eff9' },
    params: {
      core: { color: '#e8eff9', alpha: 0.2 },
      tufts: { color: '#dce6f4', flower: '#ffffff' },
    },
  },
  seraph_statue: {
    painter: 'seraphStatue', order: 54, shadow: 0.5, longShadow: 1.4,
    params: { marble: '#e3e2dc', shadow: '#9a9aa4', gold: '#d8b56a' },
  },
  harp_pillar: {
    painter: 'harpPillar', order: 53, shadow: 0.45, longShadow: 1.2,
    params: { marble: '#e6e5df', string: '#ffe9a8', gold: '#d8b56a' },
    light: { radius: -2.2, color: '#ffe9a8', intensity: 0.16 },
  },
  prayer_bell: {
    painter: 'prayerBell', order: 52, shadow: 0.35,
    params: { bronze: '#b9935a', marble: '#e0dfd8', cord: '#c8d4ea' },
  },
  ascendant_gate: {
    painter: 'ascendantGate', order: 58, shadow: 0.4,
    params: { marble: '#e8e7e1', light: 'theme:accent|#ffeeb8', gold: '#d8b56a' },
    light: { radius: -3.6, color: '#ffe9a8', intensity: 0.5, flicker: 0.6 },
  },
  sky_geyser: {
    painter: 'skyGeyser', order: 47, shadow: 0.2,
    params: { stone: '#8a8d96', water: '#7fc4d8', spray: '#eef6fb' },
    light: { radius: -2.6, color: '#9fd8e8', intensity: 0.2 },
  },
  // The High Heavens kit (aether_spires): the monument + the court's fire.
  spire_of_dawn: {
    painter: 'spireOfDawn', order: 56, shadow: 0.55, longShadow: 2.2,
    params: { marble: '#eceade', gold: '#d8b56a', light: 'theme:accent|#fff2c8' },
    light: { radius: -4.2, color: '#ffeeb8', intensity: 0.55, flicker: 0.5 },
  },
  aureate_brazier: {
    painter: 'campfire', order: 53, shadow: 0.4, longShadow: 0.6,
    params: { bowl: true, flame: '#fff2c8' },
    light: { radius: -5, color: '#ffe9a8', intensity: 0.5, flicker: 4 },
  },
  // The Driftways kit (aether_drift): wind furniture — poles, lanterns,
  // chimes, vanes, the sculpted vapor-stone, and the vane-crowned monument.
  zephyr_totem: {
    painter: 'zephyrTotem', order: 52, shadow: 0.4, longShadow: 0.9,
    params: { wood: '#b9c4dc', carve: '#7f8db4', streamer: '#bfe8f4' },
    light: { radius: -3.2, color: '#bfe8f4', intensity: 0.22, flicker: 2 },
  },
  sky_lantern: {
    painter: 'skyLantern', order: 55, shadow: 0.18,
    params: { paper: '#ffe6c0', frame: '#c88a4a', glow: '#ffd27f' },
    light: { radius: -4.2, color: '#ffd9a0', intensity: 0.42, flicker: 3 },
  },
  chime_stand: {
    painter: 'chimeStand', order: 52, shadow: 0.35,
    params: { frame: '#e6e5df', chime: '#d8e8f4', cord: '#8a90a8' },
  },
  gale_vane: {
    painter: 'galeVane', order: 51, shadow: 0.3,
    params: { pole: '#9aa4c0', vane: '#ffd27f', tail: '#dce6f2' },
  },
  cloud_coral: {
    painter: 'cloudCoral', order: 46, shadow: 0.28,
    params: { body: 'theme:obstacle|#e4ebf6', shade: 'theme:obstacleEdge|#a2b2d2', rim: '#fdfdff' },
  },
  spire_of_gales: {
    painter: 'spireOfGales', order: 58, shadow: 0.5, longShadow: 1.6,
    params: { marble: '#e6e5df', gold: '#d8b56a', streamer: '#bfe8f4' },
    light: { radius: -2.6, color: '#bfe8f4', intensity: 0.3 },
  },
  // The Vesperlands kit (aether_vesper): the cosmos country's furniture —
  // every piece an existing painter re-dressed (the skyglass_spur doctrine:
  // a new kind is a data row, never a renderer edit).
  // The dawn-spire painter in evening dress: violet marble, cold gold.
  spire_of_evening: {
    painter: 'spireOfDawn', order: 56, shadow: 0.55, longShadow: 2.2,
    params: { marble: '#dcd6ec', gold: '#a898e0', light: 'theme:accent|#cfe0ff' },
    light: { radius: -4.2, color: '#cfe0ff', intensity: 0.5, flicker: 0.5 },
  },
  // The waystone painter as a SMALL trail-cairn: the veiled way's only
  // confession — a knee-high stone with a star-chip, glowing just enough
  // to make you wonder why anyone stacked stones at the edge of nothing.
  star_cairn: {
    painter: 'surveySpire', order: 50, shadow: 0.3, longShadow: 0.5,
    params: { stone: '#8a90a8', gem: '#e6eeff' },
    light: { radius: -2.2, color: '#dce8ff', intensity: 0.24, flicker: 0.7 },
  },
  // The fountain painter as a silver night-basin (status_wash → moonlit).
  moonwell: {
    painter: 'fountain', order: 53, shadow: 0.4,
    light: { radius: -3.0, color: '#cfe0ff', intensity: 0.3, flicker: 0.4 },
  },
  // The vane painter as a SUNDIAL: a stone blade on a low disc — the day
  // country's timepiece (and the sunbridges' silent explanation).
  sundial_gnomon: {
    painter: 'galeVane', order: 51, shadow: 0.35,
    params: { pole: '#c8c2b0', vane: '#e8e0c8', tail: '#f4d98a' },
  },
  // The harp painter as an ORRERY: strung rings that sway on the same
  // animation — brass tones, a caged star for a soundboard.
  orrery_stand: {
    painter: 'harpPillar', order: 53, shadow: 0.45, longShadow: 1.0,
    params: { marble: '#b9a684', string: '#cfe0ff', gold: '#8a98c8' },
    light: { radius: -2.4, color: '#cfe0ff', intensity: 0.2 },
  },
  // A fallen star still cooling: the crystal painter warm-hearted, brittle
  // (one blow and it rings apart — the comet meadows' cuttable dressing).
  comet_shard: {
    painter: 'aetherCrystal', order: 50, shadow: 0.28,
    params: { body: '#ffe0b8', deep: '#c88a5a', gleam: '#ffffff' },
    light: { radius: -3.0, color: '#ffd9a0', intensity: 0.38, flicker: 1.4 },
  },
  // Night-blooming fleece (the liquid tuft painter): pale by day; its own
  // faint light is what the dusk turns on.
  nightbloom_tuft: {
    painter: 'liquid', order: 47,
    blend: { strength: 0.28, feather: 18, color: '#d8dcf2' },
    params: {
      core: { color: '#d4d8ee', alpha: 0.2 },
      tufts: { color: '#c8cee8', flower: '#eef2ff' },
    },
    light: { radius: -1.6, color: '#bfd0ff', intensity: 0.14 },
  },
  // The sky-lantern painter in star-paper — the vesper roads' tethered
  // lights, floating over the gaps (voidOk, like its drift cousin).
  star_lantern: {
    painter: 'skyLantern', order: 55, shadow: 0.18,
    params: { paper: '#dce8ff', frame: '#8a98c8', glow: '#bcd2ff' },
    light: { radius: -4.2, color: '#bcd2ff', intensity: 0.4, flicker: 2.2 },
  },

  // --- The High Bastion kit (aether_bastion; kinds in data/massifs.ts) ------
  // The citadel country's dressing: every painter an existing one re-dressed
  // (the reskin doctrine). The seraph goes GOLD (statuary riding the silver
  // rooflines), the survey spire becomes a triumph monument (silver shaft,
  // gold flame-gem), and the sky-lantern becomes the gleamway's bound blue
  // light — tuned to the span_gleam region so bridge and lamp read as one law.
  gilded_seraph: {
    painter: 'seraphStatue', order: 54, shadow: 0.5, longShadow: 1.4,
    params: { marble: '#f0e6c8', shadow: '#a89468', gold: '#ffd97a' },
    light: { radius: -2.5, color: '#ffe2a0', intensity: 0.18 },
  },
  triumph_spire: {
    painter: 'surveySpire', order: 54, shadow: 0.4, longShadow: 1.1,
    params: { stone: '#9aa2bc', gem: '#ffd97a' },
    light: { radius: -2.6, color: '#ffe2a0', intensity: 0.25, flicker: 0.8 },
  },
  gleam_lamp: {
    painter: 'skyLantern', order: 55, shadow: 0.18,
    params: { paper: '#dff2ff', frame: '#7f96c8', glow: '#9fd4ff' },
    light: { radius: -4.5, color: '#9fd4ff', intensity: 0.5, flicker: 1.4 },
  },
  // The Seraph City kit (aether_gloria / aether_seraphal; kinds in
  // data/massifs.ts): laurel greens against white marble, columns, gold
  // fire, and inlaid pavement medallions — the Roman/Olympian dressing.
  laurel_topiary: {
    painter: 'deadTopiary', order: 53, shadow: 0.5, longShadow: 0.9, bakeWhole: 'static',
    params: { leaf: '#3f6b34', sprig: '#c8a44a' },
  },
  pantheon_column: {
    painter: 'harpPillar', order: 53, shadow: 0.45, longShadow: 1.3,
    params: { marble: '#efe9da', string: '#efe9da', gold: '#d8b56a' },
  },
  // (aureate_brazier: the shipped aether-court kind — the city reuses it.)
  mosaic_medallion: {
    painter: 'gravelPath', order: 21,
    blend: { mode: 'path', strength: 0.3, feather: 10, color: '#b89b55' },
    params: { color: '#b89b55' },
  },

  // --- The Cathedral kit (aether_cathedral; the See's dressing) -------------
  // The reskin doctrine again: eleven kinds, three genuinely new painters
  // (votiveBank / emptyThrone / pipeOrgan in vis/paintersAether.ts) — the
  // rest are shipped painters vested in alabaster and gold. Candle kinds
  // breathe on the radiance lerp: full glory at dusk, embers of it at noon.
  processional_way: {
    painter: 'gravelPath', order: 21,
    blend: { mode: 'path', strength: 0.32, feather: 12, color: '#cfc4a2' },
    params: { color: '#e2d8ba' },
  },
  votive_bank: {
    painter: 'votiveBank', order: 54, shadow: 0.35,
    params: { wax: '#f4ecd8', frame: '#7a6844', flame: '#ffd890' },
    light: { radius: -4.6, color: '#ffd890', intensity: 0.42, flicker: 3.4, radiance: { at1: 0.3 } },
  },
  cathedral_pew: { painter: 'bench', order: 53, shadow: 0.4, params: { color: '#6d5a3c' } },
  choir_stall: { painter: 'bench', order: 53, shadow: 0.45, params: { color: '#5e4c34' } },
  high_altar: {
    painter: 'slab', order: 55, shadow: 0.5,
    // The slab painter reads `fill`, not `color`, and picks its silhouette from
    // `shape` — this row said neither, so the altar drew as the generic grey
    // placeholder. Found by THE PARAM CONTRACT gate (validate.ts + probe).
    params: { shape: 'monolith', fill: '#efe9da', edge: '#c9b878' },
    light: { radius: -3.4, color: '#ffe9b8', intensity: 0.35 },
  },
  empty_throne: {
    painter: 'emptyThrone', order: 56, shadow: 0.5, longShadow: 1.6,
    params: { stone: '#f4efe2', gold: '#ffd97a', shade: '#b8a878' },
    light: { radius: -5.2, color: '#fff2cc', intensity: 0.5 },
  },
  pipe_organ: {
    painter: 'pipeOrgan', order: 55, shadow: 0.5,
    params: { pipes: '#d8ccae', chest: '#584430', gold: '#c8a44a' },
  },
  font_of_light: {
    painter: 'fountain', order: 54, shadow: 0.5,
    params: { stone: '#e8e0cc', water: '#ffefc2' },
    light: { radius: -3.0, color: '#ffefc2', intensity: 0.4, flicker: 1.2 },
  },
  reliquary_shrine: {
    painter: 'wayshrine', order: 55, shadow: 0.45, longShadow: 0.9,
    params: { stone: '#e4dcc6', roof: '#b89b55', flame: '#ffe6a8' },
    light: { radius: -4.2, color: '#ffe6a8', intensity: 0.42, flicker: 2.6, radiance: { at1: 0.35 } },
  },
  saint_effigy: {
    painter: 'statue', order: 54, shadow: 0.6, longShadow: 1.5,
    params: { stone: '#efe9da', moss: '#c9b878' },
  },
  gonfalon: {
    painter: 'bannerPost', order: 55, shadow: 0.35, longShadow: 1.4,
    params: { cloth: '#f4ead0' },
  },
  glory_arch: {
    painter: 'gateArch', order: 56, shadow: 0.35, longShadow: 1.4,
    params: { stone: '#efe8d8', edge: '#c6bda4', glow: '#ffd97a' },
    light: { radius: -1.8, color: '#ffe2a0', intensity: 0.3, flicker: 0.8 },
  },
  bell_spire: {
    painter: 'prayerBell', order: 55, shadow: 0.45, longShadow: 1.8,
    params: { bronze: '#d8b56a', marble: '#efe9da', cord: '#e8d8a8' },
    light: { radius: -2.2, color: '#ffe2a0', intensity: 0.2 },
  },
  // The seraph city's ascension rung: the stairFlight painter in marble and
  // gold runner — the climb INTO the colossal buildings (gallery floors).
  basilica_stair: {
    painter: 'stairFlight', order: 54, shadow: 0.4,
    params: { wood: '#d8d0bc', dark: '#8a8270', runner: '#c8a44a' },
  },
  // The country dens' doors: the Wane's crescent arch (the gateArch painter
  // after dark — its star-glow wakes with the night) and the Storm-Throat's
  // thunderhead mouth (the vent painter storming).
  wane_arch: {
    painter: 'gateArch', order: 56, shadow: 0.4, longShadow: 1.2,
    params: { stone: '#2a2c50', edge: '#6a6c9a', glow: '#a8b8f0' },
    light: { radius: -2.0, color: '#a8b8f0', intensity: 0.3, flicker: 1.2, radiance: { at1: 0.35 } },
  },
  storm_funnel: {
    painter: 'vent', order: 46,
    params: { rim: '#3a3e5c', throat: '#23263c', hot: '#8fd8ec', core: '#e8fbff' },
    light: { radius: -2.6, color: '#9fe0f4', intensity: 0.3, flicker: 3.5 },
  },

  // --- The ship-deck kit (vis/paintersSea.ts): the Wraithsail's boards ------
  // Masts carry a cold masthead light (the ghost ship sails lit); rails and
  // cargo are honest weathered timber. The ghost hull is the ship SIGHTED at
  // open sea — translucent bones and tattered luminous canvas, glowing hard
  // enough to read from a spyglass away.
  ship_mast: {
    painter: 'shipMast', order: 52, shadow: 0.45, longShadow: 1.1,
    params: { wood: '#3a2c1e', canvas: '#8a9a94' },
    light: { radius: -2.6, color: '#7ad8d8', intensity: 0.22, flicker: 2 },
  },
  ship_rail: {
    painter: 'shipRail', order: 46,
    params: { wood: '#4a3826' },
  },
  cargo_stack: {
    painter: 'cargoStack', order: 50, shadow: 0.45,
    params: { wood: '#4c3a26', rope: '#8a7a56' },
  },
  // --- THE SOULRIVER KIT (the River of Souls — the underworld's ferry hub) --
  // SOUL-WATER: the one liquid in the roster that MIRRORS and glows from
  // beneath — heart wells are the souls under the skin. Core takes the zone
  // theme's water tint so the river tileset owns its exact pallor.
  soul_water: {
    painter: 'liquid', order: 10,
    params: {
      rim: { color: '#bfe8ff', alpha: 0.55, grow: 4 },
      core: { color: 'theme:water|#16384e', alpha: 0.85 },
      fords: { lighten: 0.3, alpha: 0.55 },
      heart: { color: '#3f88ac', alpha: 0.32 },
      sheen: { color: '#eafaff' },
    },
  },
  bone_pier: { painter: 'bonePier', order: 44, params: { bone: '#cfc8b4', lash: '#5a5040' } },
  // The banks' funerary furniture — proven painters in river dress: cairns
  // raised for the unnamed, statues the water took back, rushes gone pale.
  drowned_cairn: {
    painter: 'cairn', bakeWhole: 'static', order: 54, shadow: 0.5, longShadow: 0.9,
    params: { color: '#5e6a74', edge: '#8a99a4' },
  },
  sunken_statue: {
    painter: 'statue', order: 54, shadow: 0.55, longShadow: 1.4,
    params: { stone: '#6a7680', moss: '#4a6a66' },
  },
  pale_rushes: { painter: 'kelp', order: 48, bakeWhole: 'sway', params: { color: '#9fb4b8', reed: true } },
  soul_gate: {
    painter: 'spiritGate', order: 56, shadow: 0.3,
    light: { radius: 70, color: '#9fd8ec', intensity: 0.35, flicker: 2.5 },
    params: { post: '#3a4650', lintel: '#54646e', glow: '#9fd8ec' },
  },
  // Mortal lanterns at the piers — the warm flame against the pale water is
  // the point (the lanternPost painter verbatim; only the LIGHT goes pale).
  wake_lantern: {
    painter: 'lanternPost', order: 55, shadow: 0.3, longShadow: 1.2,
    light: { radius: -9, color: '#9fd8ec', intensity: 0.5, flicker: 3 },
  },
  candle_raft: {
    painter: 'candleRaft', order: 12,
    light: { radius: 46, color: '#ffe0b0', intensity: 0.35, flicker: 5 },
    params: { wood: '#4a4234', flame: '#ffd898', wax: '#e8e0cc' },
  },
  // THE PALE FERRY — a track RIDER look (never a placed doodad): the deck
  // params ARE the rider's rect surface, so drawn == tested == carried
  // (validate.ts pins the agreement like the flail's beam).
  pale_ferry: {
    painter: 'soulFerry', order: 46,
    light: { radius: 200, color: '#9fd8ec', intensity: 0.4, flicker: 2 },
    params: { deckHw: 210, deckHh: 96, hull: '#243640', boards: '#3c4c54', trim: '#cfc8b4', glow: '#9fd8ec', lantern: '#ffe0b0' },
  },
  ghost_hull: {
    painter: 'ghostHull', order: 46,
    params: { hull: '#2c4a4e', sail: '#9adcd8', glow: '#7ad8d8' },
    light: { radius: -2.4, color: '#7ad8d8', intensity: 0.45, flicker: 3 },
  },

  // --- The Garden kit (vis/paintersGarden.ts; kinds in data/garden.ts) ------
  // The bug-high country's dressing: flower stands wear the tree contract
  // exactly (trunk painter + a crown canopy — the crown is just PETALS), the
  // wildgrass wears the wheat contract in feral green, and the Tender's
  // relics say the scale out loud. Litter patches ride the liquid painter
  // (the flowers-row precedent): one painter, two beds of colors.
  // The stalk trees bake like every other forest trunk (bakeWhole — the
  // crowns already flatten via CANOPY_STATIC.bloomCrown): un-baked, a
  // 0.85-cover stalkwood live-painted ~2.7k trunks per frame and the face
  // gated at 45ms. The sway stays where it was designed: the canopy fade.
  bloom_stalk: {
    painter: 'trunk', order: 52, shadow: 0.5, longShadow: 1.1, bakeWhole: 'static',
    params: { color: '#4e7a38', scale: 0.3, roots: 3 },
    canopy: { painter: 'bloomCrown', params: { petal: '#e08ab8', heart: '#e8c84a' } },
  },
  sun_disc: {
    painter: 'trunk', order: 52, shadow: 0.55, longShadow: 1.3, bakeWhole: 'static',
    params: { color: '#5a7a34', scale: 0.26, roots: 4 },
    canopy: { painter: 'bloomCrown', params: { petal: '#e8c84a', petal2: '#d8a03a', heart: '#5c3e22', petals: 16, rows: 2 } },
    light: { radius: -1.5, color: '#ffe8a0', intensity: 0.1 },
  },
  bellflower: {
    painter: 'trunk', order: 52, shadow: 0.45, longShadow: 0.9, bakeWhole: 'static',
    params: { color: '#46743e', scale: 0.3, roots: 3 },
    canopy: { painter: 'bloomCrown', params: { petal: '#7a96e0', heart: '#e8e8c0', petals: 5, notch: 1 } },
  },
  wildgrass_blade: {
    painter: 'wheatStalk', order: 47, bakeWhole: 'static',
    blend: { strength: 0.3, feather: 18, color: '#4a6a2c' },
    params: { stalk: '#5a8a3c' },
    canopy: { painter: 'wheatTops', params: { form: 'blade', head: '#6aa04a', tassel: '#9ac86a', tall: 1.2 } },
  },
  petal_drift: {
    painter: 'liquid', order: 45,
    params: {
      core: { color: '#a85480', alpha: 0.16 },
      tufts: { color: '#e8a8c8' },
    },
  },
  leaf_mulch: {
    painter: 'liquid', order: 45,
    params: {
      core: { color: '#4a3a20', alpha: 0.22 },
      tufts: { color: '#8a6a3a' },
    },
  },
  // Pod params are the painter's FULL contract (glowY/glowR/pulseRate are
  // required — an omitted glowR is a NaN gradient radius, the one throwing
  // sink; live QA caught the crash on the mulch mint).
  seed_pod: {
    painter: 'pod', order: 53, shadow: 0.5,
    params: { body: '#a8925a', glow: '#d8c88a', aspectY: 1.2, glowY: -0.15, glowR: 0.3, pulseRate: 0.9, bands: 4 },
  },
  bud_knot: {
    painter: 'pod', order: 53, shadow: 0.45,
    params: { body: '#5a8a44', glow: '#9ad86a', aspectY: 1.35, glowY: -0.2, glowR: 0.32, pulseRate: 1.1, bands: 2 },
  },
  dew_bead: {
    painter: 'dewBead', order: 53, shadow: 0.28,
    light: { radius: -3, color: '#bfe8ff', intensity: 0.1 },
  },
  watering_can: {
    painter: 'gardenRelic', order: 54, shadow: 0.55, longShadow: 1.2, bakeWhole: 'static',
    params: { form: 'can', metal: '#7a8a8e' },
  },
  bell_jar: {
    painter: 'gardenRelic', order: 54, shadow: 0.3,
    params: { form: 'jar', glass: '#cfe6e2' },
  },
  tender_idol: {
    painter: 'gardenRelic', order: 53, shadow: 0.5, longShadow: 1.3, bakeWhole: 'static',
    params: { form: 'idol', stone: '#9a9284' },
  },
  rusted_trowel: {
    painter: 'gardenRelic', order: 52, shadow: 0.4, bakeWhole: 'static',
    params: { form: 'trowel', metal: '#8a6a52' },
  },
  trellis_frame: {
    painter: 'trellisFrame', order: 52, shadow: 0.4, longShadow: 0.8, bakeWhole: 'static',
    params: { wood: '#8a6f46', vine: '#4a7a34' },
  },
  formic_mound: {
    painter: 'moundSpire', order: 52, shadow: 0.5, longShadow: 0.9, bakeWhole: 'static',
    params: { earth: '#8a6a46' },
  },
  formic_vent: {
    painter: 'moundSpire', order: 50, shadow: 0.35, bakeWhole: 'static',
    surfaceMotion:{kind:'dust',rhythm:'settling',color:'#deb986',size:.12,anchors:[[0,0]]},
    params: { earth: '#7a5e40' },
  },
  // The gate spire's doorway-dark arch (params.mouth) is the door's whole
  // introduction. (Un-baked from its label days — THE UNNAMED WAYS retired
  // the text; the stroke is time-free, so a bake is a deferred perf nicety.)
  mound_gate: {
    painter: 'moundSpire', order: 53, shadow: 0.55, longShadow: 1.0,
    params: { earth: '#916f4a', mouth: true },
  },
  comb_wax: {
    painter: 'waxComb', order: 44, bakeWhole: 'static',
    params: { wax: '#c8a24a', cap: '#e8cf7a' },
  },
  // The formicary's way down — the cellar-hatch contract in colony earth
  // (caveMouth painter, tumble: the pit_entrance precedent).
  brood_stair: {
    painter: 'caveMouth', order: 53, shadow: 0.45,
    params: { tumble: 1 },
  },
  compost_heap: {
    painter: 'moundSpire', order: 52, shadow: 0.5, bakeWhole: 'static',
    params: { earth: '#5c4c2e' },
  },

  // --- The Grove kit (vis/paintersGrove.ts; kinds in data/grove.ts) ---------
  // THE LANTERN BLOOM: a paper-lantern flower on the pod painter (FULL pod
  // params — glowY/glowR/pulseRate are the contract, an omitted glowR is
  // the NaN-gradient crash) whose real glow is the LIGHT LAYER row:
  // radiance { at1: 0.05 } — noon all but puts it out, dusk opens it, and
  // under shelter the cave twilight keeps it half-lit (bioluminescence for
  // free). Drawn pulse and light flicker breathe at cousin rates.
  lantern_bloom: {
    painter: 'pod', order: 53, shadow: 0.4,
    params: { form: 'bloom', body: '#4a6a3a', glow: '#d8f078', aspectY: 1.15, glowY: -0.1, glowR: 0.42, pulseRate: 0.7, bands: 3 },
    light: { radius: 95, color: '#d8f078', intensity: 0.55, flicker: 1.1, radiance: { at0: 1, at1: 0.05 } },
  },
  // The hollow bole's mouth-gleam dims by day but never fully sleeps: the
  // den below keeps its own hours. (Un-baked from its label days — THE
  // UNNAMED WAYS retired the text; the stroke is time-free, so a bake is
  // a deferred perf nicety.)
  hollow_bole: {
    painter: 'hollowBole', order: 53, shadow: 0.55, longShadow: 1.0,
    params: { bark: '#4a3a26', gleam: '#b8e88f' },
    light: { radius: 70, color: '#b8e88f', intensity: 0.35, radiance: { at1: 0.3 } },
  },

  // --- THE ANATOMY WAYSIDE (rules + stamps in data/formations.ts): ground
  // truth for the gamut's kin — every row a proven painter re-dressed.
  // The whelks' grinding heaps: pale shell-shard litter on the tideline.
  whelk_midden: { painter: 'bones', order: 51, params: { color: '#d8d0b8' } },
  // The carven court's roadside gods: a gourd idol on its stake, UNLIT —
  // the lantern_totem's watching cousin (same painter, the light withheld).
  harvest_idol: {
    painter: 'gourdTotem', order: 54, shadow: 0.45, longShadow: 1.4, bakeWhole: 'static',
    params: { color: '#a86a2e', stake: '#443624', glow: '#6a5636' },
  },
  // Where a siege-mount fell: the beastkin's howdah, burned to its irons.
  howdah_wreck: {
    painter: 'coachWreck', order: 53, shadow: 0.5, longShadow: 0.9,
    params: { char: '#2c2620', wood: '#4c3c28', iron: '#41403a' },
  },
  // The Host's procession rests here: a censer hung on its gallows-stand,
  // guttered — the witch_bell frame in grave-wood and cold brass, the light
  // withheld (the harvest_idol law: the wayside remembers, it never burns).
  guttered_thurible: {
    painter: 'hungBell', order: 54, shadow: 0.35, longShadow: 1.3,
    params: { wood: '#4a4034', metal: '#8a7a4e' },
  },
  // Where a bone-lash tore itself new: shed vertebrae in a drag-line heap —
  // the bones brush in the whip's own marrow-pale.
  marrow_moult: { painter: 'bones', order: 51, params: { color: '#c8bda0' } },
  // The two-minded hulk's larder: cracked, sucked marrow-bones where the
  // heads argued over the kill — the bone-pile brush in gnawed-fresh tones.
  gnaw_midden: {
    painter: 'bonePile', bakeWhole: 'static', order: 53, shadow: 0.5, longShadow: 0.85,
    params: { bone: '#c2b294', dark: '#4e4232', skulls: 1 },
  },
  // A farrow already whelped: the sow's spent caul, deflated and drained
  // grey-pink — FULL pod params (the contract), the pulse nearly still.
  farrow_caul: {
    painter: 'pod', order: 52, shadow: 0.35,
    params: {
      body: '#8a5a62', glow: '#c88a90', veins: '#6a3a44',
      aspectY: 0.72, glowY: -0.05, glowR: 0.4, pulseRate: 0.5,
    },
  },

  // --- The QUICKENING kit (packages/defs/quickening.ts): the surge's own
  // dress, planted by the 'quickened_air' weather row while a zone runs
  // quick and evaporated as the window closes (the transience doctrine —
  // the event flavors the land it borrows, never repaints it). Every kind
  // reuses a proven painter with surge-gilt params: one data row each,
  // country-agnostic on purpose (the surge visits ANY ground).
  surge_stone: {
    // A standing stone woken by the surge: the slab's obelisk lane wearing
    // a charged gem (the rune_capacitor idiom, gilt).
    painter: 'slab', order: 54, shadow: 0.6, longShadow: 1.3,
    params: { shape: 'monolith', fill: '#4a4436', edge: '#1c1812', gem: { color: '#e8c86a' } },
    light: { radius: -2.6, color: '#e8c86a', intensity: 0.26, flicker: 1.8 },
  },
  quick_spring: {
    // Ground-light welling up where the surge pools (the marsh_wisp pod
    // idiom, gilt — pod params are the painter's FULL contract: glowY/
    // glowR/pulseRate omitted is the NaN-gradient throwing sink).
    painter: 'pod', order: 49,
    params: { form: 'wisp', body: '#2e2a1c', glow: '#f0d88a', aspectY: 0.8, glowY: -0.28, glowR: 0.6, pulseRate: 1.1 },
    light: { radius: -3.2, color: '#f0d88a', intensity: 0.3, flicker: 2.6 },
  },
  risen_bloom: {
    // Flowers stood up out of season wherever the surge feeds the roots —
    // the garden trio's trunk+bloomCrown fabric, gilt (and BAKED, per the
    // stalkwood law: every vegetation kind bakes).
    painter: 'trunk', order: 52, shadow: 0.4, longShadow: 0.8, bakeWhole: 'static',
    params: { color: '#6a6234', scale: 0.26, roots: 3 },
    canopy: { painter: 'bloomCrown', params: { petal: '#e8c86a', petal2: '#f0e0a0', heart: '#5c4a22', petals: 7 } },
    light: { radius: -1.6, color: '#ffe8a0', intensity: 0.12 },
  },

  // === THE UNDERGROWTH KIT (batch 20 — the garden's underdark) ==============
  // Kinds + rules in data/massifs.ts, the country in data/tilesets.ts
  // 'undergrowth'. Every painter an existing one re-dressed (the
  // doodadVisuals doctrine): the door rides the parameterized caveMouth in
  // root and loam, the dandelion is the garden trio's trunk+bloomCrown
  // fabric wearing the seed-clock (a two-row pale starburst IS the clock
  // from above), the shaft is the sewer grate-light in leaf-filtered tones,
  // and the pale blade is wildgrass gone etiolated.
  taproot_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#3a2c1a', edge: '#6a5234', material: 'wood',
      glow: '#c8b060', throat: '#0c0804', vines: { color: '#4a3a24' },
    },
    light: { radius: -2, color: '#c8b060', intensity: 0.26, flicker: 2.2 },
  },
  // THE ROOTWAY GATE (the rooted web, data/underspans.ts) — the SPANNING
  // door: the taproot bore re-dressed a shade paler with an amber-white
  // breath, so "this mouth crosses" reads before the first dwell. Same
  // caveMouth painter, one data entry (the doodadVisuals doctrine).
  rootway_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#42341e', edge: '#7a6240', material: 'wood',
      glow: '#e0d090', throat: '#0c0a04', vines: { color: '#5a4a2c' },
    },
    light: { radius: -2, color: '#e0d090', intensity: 0.3, flicker: 1.8 },
  },
  // THE TAPROOT THROAT (the root tier — the 'roots' under-tier lane,
  // data/massifs.ts): the tier CROSSING's prop, not a door — the culvert
  // stair's role in garden tongue. The gate's bore re-dressed darker, no
  // glow: you walk down in place, nothing mints. Same caveMouth
  // painter, one data entry (the doodadVisuals doctrine).
  taproot_throat: {
    painter: 'caveMouth', order: 23, bakeWhole: 'static', bakeScope: 3.2,
    params: {
      color: '#241a0e', edge: '#54432a', material: 'wood',
      throat: '#0c0804', vines: { color: '#4a3a24' },
      // THE SEATED APRON: mulch chips + rootlets creep from the lip, so the
      // bore beds into the lea's turned earth instead of floating on it.
      apron: { scale: 2.0, flecks: '#4a3a24' },
    },
  },
  // === THE CATACOMBS DOORS (the rooted web's second country, batch 24 —
  // kit in data/catacombs.ts): the garden trio's grammar in kerbstone. Same
  // caveMouth painter, three data entries (the doodadVisuals doctrine).
  // THE CRYPT GATE — the downs' named door DOWN into the minted catacombs
  // (the taproot_gate's seam): dressed stone, a cold bone-pale breath.
  crypt_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#3a352a', edge: '#6a6350', material: 'stone',
      glow: '#c8bfa8', throat: '#0a0806',
    },
    light: { radius: -2, color: '#c8bfa8', intensity: 0.24, flicker: 2.4 },
  },
  // THE LYCHWAY GATE — the SPANNING door (the rootway_gate law): the crypt
  // gate re-dressed a shade paler with a brighter breath, so "this mouth
  // crosses" reads before the first dwell.
  lychway_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#443f30', edge: '#7a705c', material: 'stone',
      glow: '#e8dcb0', throat: '#0a0806',
    },
    light: { radius: -2, color: '#e8dcb0', intensity: 0.3, flicker: 1.8 },
  },
  // THE CRYPT STAIR (the 'crypts' under-tier lane): the tier CROSSING's
  // prop, not a door — the culvert stair's role in kerbstone. Darker, no
  // glow: you walk down in place, nothing mints.
  crypt_stair: {
    painter: 'caveMouth', order: 23, bakeWhole: 'static', bakeScope: 3.2,
    params: {
      color: '#1d1812', edge: '#54492f', material: 'stone',
      throat: '#0a0806',
      // THE SEATED APRON: kerb chips scatter off the descent's lip (the
      // taproot_throat's seat, in kerbstone).
      apron: { scale: 2.0, flecks: '#54492f' },
    },
  },
  // === THE MOONLIT MERE (the meadow's grotto lane, batch 35 — kit in
  // data/merelake.ts): the under-tier prop grammar in moon-water. Standing
  // painters, three data entries (the doodadVisuals doctrine).
  // THE MERE STAIR — the one entryway's crossing prop (the taproot/crypt
  // stair's role at the lea): mossy kerb, a faint water-pale breath so the
  // ruling's "occasionally" reads as a FIND, not a hazard.
  mere_stair: {
    painter: 'caveMouth', order: 23, bakeWhole: 'static', bakeScope: 3.2,
    params: {
      color: '#16241e', edge: '#4a7a66', material: 'stone',
      throat: '#060c0a',
      // THE SEATED APRON: mossy chips off the kerb (the crypt_stair's seat,
      // gone green at the waterline).
      apron: { scale: 2.0, flecks: '#2e5a4a' },
    },
  },
  // THE COURT STONE — the sovereign's monolith at the waterline: an INERT
  // centerpiece, never a door (the lake is the destination). No dynamic
  // light spec on any mere piece: the light layer's story audit is a
  // deferred thread (the pass file) — the glow lives in the painter fills.
  mere_court_stone: {
    painter: 'slab', order: 54, shadow: 0.65, longShadow: 1.2,
    params: { shape: 'monolith', fill: '#2a3c38', edge: '#7fd8d0' },
  },
  // THE MERE BLOOM — the jungle_bloom's pod grammar in the mere's palette:
  // a moon-fed bud lighting the shore from its own skin.
  mere_bloom: {
    painter: 'pod', order: 50,
    params: { form: 'bloom', body: '#16302a', glow: '#9fe8dc', aspectY: 0.9, glowY: -0.2, glowR: 0.55, pulseRate: 0.4 },
  },
  giant_dandelion: {
    painter: 'trunk', order: 52, shadow: 0.5, longShadow: 1.2, bakeWhole: 'static',
    params: { color: '#8a9a6c', scale: 0.24, roots: 3 },
    canopy: { painter: 'bloomCrown', params: { petal: '#eceadc', petal2: '#d8d6c4', heart: '#c8bd92', petals: 18, rows: 2 } },
    light: { radius: -1.6, color: '#f0eedd', intensity: 0.14 },
  },
  canopy_shaft: {
    painter: 'lightShaft', order: 58,
    light: { radius: -2.2, color: '#d8e8b0', intensity: 0.38 },
  },
  pale_blade: {
    painter: 'wheatStalk', order: 47, bakeWhole: 'static',
    blend: { strength: 0.3, feather: 18, color: '#5c6650' },
    params: { stalk: '#8c9a74' },
    canopy: { painter: 'wheatTops', params: { form: 'blade', head: '#a8b48c', tassel: '#c8d0ac', tall: 1.2 } },
  },

  // === THE ROOT LATTICE KIT (batch 21.5 — the undergrowth deepening) ========
  // The lattice pass's tier ladder (engine/massif.ts layRootLattice; kinds +
  // rules in data/massifs.ts). Three purpose-built painters (render/vis/
  // painters.ts): the heavy run's drawn capsule IS its oblong hit surface
  // (hw 1.4 / hh 0.55 — keep rule and painter in agreement), the feeder
  // cord beds into the floor as walk-over relief, the hairs splay pale.
  taproot_run: {
    // No longShadow, deliberately: a knee-high knuckle throws no evening
    // spear, and a run is a HUNDRED bodies — the long-shadow pass would be
    // the single dearest stroke in the country (perf-measured 2026-08-02).
    painter: 'rootRun', order: 49, shadow: 0.3, bakeWhole: 'static',
    params: { bark: '#4a3a24', moss: '#3d5226', pale: '#8a7a54' },
  },
  feeder_root: {
    painter: 'rootCord', order: 38, bakeWhole: 'static',
    blend: { strength: 0.24, feather: 12, color: '#32281a' },
    params: { bark: '#3e321f', shadow: '#1a1209' },
  },
  root_hair: {
    painter: 'rootHairs', order: 39, bakeWhole: 'static',
    params: { color: '#584a30', pale: '#96865c' },
  },

  // === THE MOUNTAIN HEARTH KIT (batch 21.5 — the highland family) ===========
  // One kind (rule + stamp + siting in data/massifs.ts, the well row in
  // data/lightwells.ts): the ember crystal is the charged_crystal's shard
  // painter re-dressed in fire — mountain-set base, molten core glow, low
  // well-convention flicker. THE ONE NUMBER: the light radius is ABSOLUTE
  // and equals the rule's warms reach (probe_massif rig Q pins them equal),
  // so the drawn pool of glow is exactly the ground that warms you — and,
  // under a biting Gloaming, exactly the ground that feeds the lamp
  // (lightReach reads THIS row). Burns steady day and night on purpose (no
  // radiance lerp): an ember set in stone does not care what the sky does.
  hearth_crystal: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 53, bakeWhole: 'static', shadow: 0.5, longShadow: 0.7,
    params: { points: 5, color: '#8a4a2c', material: 'crystal', coreGlow: { color: '#ffc06a' } },
    light: { radius: 120, color: '#ffb45e', intensity: 0.6, flicker: 3 },
  },

  // === THE CRYSTAL RESPLENDENCE KIT (the crystal commission) ================
  // One kind (rule in data/formations.ts, blob stamp beside 'grass' in
  // levelgen): the crystalline SWARD — the Fields' grass answered in glass.
  // The meadow grammar verbatim (liquid painter: ground stain + baked
  // swaying tufts, chunk-baked, so a whole hem costs what a meadow costs)
  // in the shard country's fixed palette — FIXED on purpose: a meld band
  // lays this sward on FOREIGN ground, where a theme token would dress the
  // crystal's calling card in the neighbor's colors. Tint re-leverage is a
  // sibling visuals row on the same painter (the icicle_cluster idiom).
  // No light row: a coating is hundreds of bodies (the share-law lesson) —
  // the glow belongs to the beds' crystal_cluster pieces, which carry it.
  shardgrass: {
    painter: 'liquid', order: 47,
    blend: { strength: 0.3, feather: 18, color: '#22304a' },
    params: {
      core: { color: '#2c3e5e', alpha: 0.2 },
      tufts: { color: '#9fd8ff', flower: '#e8f6ff' },
    },
  },

  // === THE HOMED KIN, WAVE TEN (data/lairs.ts) ==============================
  // Two doors and one banked coal. The doors are the caveMouth painter in
  // their countries' own dress (the wave-nine idiom); the smolderstone is
  // the hearth_crystal's shard-in-ember on a lair-owned kind — THE ONE
  // NUMBER holds here too: the light radius is ABSOLUTE and equals the
  // rule's warms reach (data/lairs.ts — probe_lairs pins them equal), so
  // the drawn pool of glow is exactly the ground that warms you.
  // The sett's split shell: glassy midnight-blue stone, prism light
  // breathing out of the crack.
  geode_crack: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#2a3a6a', edge: '#5a7ad0', material: 'crystal',
      glow: '#9fd8ff', throat: '#060a18', rubble: {},
    },
    light: { radius: -2, color: '#9fd8ff', intensity: 0.3, flicker: 1.6 },
  },
  // The fold's comb-arch: worked wax over root earth, honey-lit from below.
  wax_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#8a6a34', edge: '#c89848', material: 'wood',
      glow: '#e8c060', throat: '#140e04', rubble: {},
    },
    light: { radius: -2, color: '#e8c060', intensity: 0.24, flicker: 1.8 },
  },
  smolderstone: {
    surfaceMotion: mineralGlint,
    painter: 'shard', order: 53, bakeWhole: 'static', shadow: 0.5, longShadow: 0.7,
    params: { points: 4, color: '#6a3020', material: 'crystal', coreGlow: { color: '#ff9a4a' } },
    light: { radius: 110, color: '#ff9a4a', intensity: 0.55, flicker: 3 },
  },
  // The roost's hollow: a wind-worn nest-mouth in the isle's cloudstuff,
  // day-blue at the throat — the flock's own sky showing through.
  roost_hollow: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#bcd4e4', edge: '#e2eef6', material: 'stone',
      glow: '#8fe0e8', throat: '#4a7a9a', rubble: {},
    },
    light: { radius: -2, color: '#8fe0e8', intensity: 0.22, flicker: 1.4 },
  },

  // === THE MARINE FACES, WAVE TWO (data/formations.ts kit) ==================
  // The deepsea 'vent field' + 'chasm shelf' variants. Three data entries,
  // zero new painters (the doodadVisuals doctrine): the smoker is the vent
  // painter gone basalt — the one warm light in a cold country, ember
  // breathing under black water; the polyp is the pod painter in
  // chemosynthetic pallor (the gas_polyp recolor law), lit faintly so the
  // bank reads before it pops; the needle bank is the shard painter as
  // black spines with pale lit tips — drawn sharp because it collects
  // whatever the shoves deliver (fixed palette, the shardgrass lesson: a
  // danger read never re-dresses).
  black_smoker: {
    painter: 'vent', order: 50, longShadow: 0.6,
    params: { rim: '#181c20', throat: '#07090c', hot: '#ff5a1e', core: '#ffc24a' },
    light: { radius: -3, color: '#ff8a3a', intensity: 0.5, flicker: 3.5 },
  },
  scald_polyp: {
    painter: 'pod', order: 52, shadow: 0.4,
    params: { body: '#6e7a66', glow: '#8fd8c8', aspectY: 0.92, glowY: -0.14, glowR: 0.46, pulseRate: 1.6 },
    light: { radius: -1.8, color: '#8fd8c8', intensity: 0.12, flicker: 1.4 },
  },
  needle_coral: {
    painter: 'shard', order: 51, bakeWhole: 'static', shadow: 0.4,
    params: { points: 7, color: '#141c20', material: 'stone', edgeGlow: { color: '#7ad8d8', alpha: 0.45 } },
  },

  // === THE BUTTELAND WARDROBE (data/compositions.ts kit) ====================
  // The savannah's dress on standing painters only — the vocabulary doctrine
  // end to end. Gold where the mountain wears grey-green: sun-cured sward,
  // the sight-eating tall grass (pale_blade's stalk grammar in dry straw),
  // the flat-crowned thorn tree, the cracked waterhole floor, and the
  // termite-worked columns (the salt pillar re-fired in clay).
  veld_grass: {
    painter: 'liquid', order: 47,
    blend: { strength: 0.34, feather: 20, color: '#6a5c30' },
    params: {
      core: { color: '#8a7a3c', alpha: 0.22 },
      tufts: { color: '#a89448', flower: '#e0c060' },
    },
  },
  spear_grass: {
    painter: 'wheatStalk', order: 47, bakeWhole: 'static',
    blend: { strength: 0.3, feather: 18, color: '#6a5c30' },
    params: { stalk: '#a08c50' },
    canopy: { painter: 'wheatTops', params: { form: 'blade', head: '#c8ac5c', tassel: '#e4d08c', tall: 1.15 } },
  },
  camelthorn: {
    longShadow: 1.0,
    painter: 'trunk', order: 50, bakeWhole: 'static',
    params: { scale: 0.26, roots: 4, color: '#4a3826' },
    canopy: { painter: 'leafCrown', params: { fill: '#66703a' } },
  },
  clay_pan: {
    painter: 'liquid', order: 17,
    blend: { strength: 0.4, feather: 26, color: '#8a6a42' },
    params: {
      core: { color: '#a8845a', alpha: 0.28 },
      blotch: { color: '#755434' },
    },
  },
  termite_spire: {
    painter: 'saltPillar', order: 52, shadow: 0.5, longShadow: 1.1,
    params: { salt: '#9a6b40' },
  },

  // THE LONE CRYPT'S MOUTH (kit: data/lonecrypt.ts): the mausoleum_door's
  // cave-mouth idiom in colder, older stone — the sealed grave's way down,
  // a grave-violet gleam past the jamb (barred by ward runes until the graves
  // are dug).
  lone_crypt_door: {
    painter: 'caveMouth', order: 55, shadow: 0.5, longShadow: 1.1,
    params: { color: '#6e6a78', throat: '#08070c', glow: '#a892d8' },
    light: { radius: -1.6, color: '#a892d8', intensity: 0.14 },
  },

  // === THE HOMED KIN, WAVE ELEVEN (data/lairs.ts) ===========================
  // Two doors, zero new painters. The nest is the caveMouth in vent-field
  // basalt — ember at the throat, because what lives past it is warmer than
  // the sea; the larder crag is the same painter in butte sandstone, the
  // dark past the jamb smelling of old kills (the bone-and-gore spoor does
  // the talking outside).
  vent_nest: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#1c2126', edge: '#4a3a34', material: 'stone',
      glow: '#ff9a5a', throat: '#0a0605', rubble: {},
    },
    light: { radius: -2, color: '#ff8a3a', intensity: 0.3, flicker: 2.6 },
  },
  larder_crag: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#57503c', edge: '#a89a72', material: 'stone',
      glow: '#d8a24a', throat: '#120d06', rubble: {},
    },
    light: { radius: -1.6, color: '#d8a24a', intensity: 0.14, flicker: 1.2 },
  },
  // The midden mouth: the cleft in the needle's crown — same painter in the
  // butte's own sun-baked stone, the dark going DOWN into the table under
  // your feet (the aloft seat: the door stands on the story it serves, the
  // bone-and-gore midden ring does the talking around it).
  midden_mouth: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#57503c', edge: '#a89a72', material: 'stone',
      glow: '#c8883a', throat: '#0e0a05', rubble: {},
    },
    light: { radius: -1.6, color: '#c8883a', intensity: 0.12, flicker: 1.4 },
  },
  // The horn gate: the door on the pinnacle's third terrace (the aloft seat —
  // the same crown-cleft painter in the peak's grey stone), the watch-fire's
  // gold breathing out of the throat: somebody up here is awake.
  horn_gate: {
    painter: 'caveMouth', order: 55,
    params: {
      color: '#4c4a3e', edge: '#8e876a', material: 'stone',
      glow: '#f0c060', throat: '#0a0906', rubble: {},
    },
    light: { radius: -1.6, color: '#f0c060', intensity: 0.14, flicker: 1.2 },
  },

  // === RADIANT LIVING-LANDSCAPE WORKS & FACTION WARRENS =====================
  bandit_palisade_wall: {
    painter: 'palisade', order: 53, shadow: 0.5, longShadow: 0.85,
    params: { fill: '#7e5a38', edge: '#342416', material: 'wood' },
  },
  bandit_toll_chain: {
    painter: 'palisade', order: 52, shadow: 0.4, longShadow: 0.55,
    params: { fill: '#88725a', edge: '#362e28', material: 'iron' },
  },
  goblin_scrap_barricade: {
    painter: 'palisade', order: 53, shadow: 0.48, longShadow: 0.75,
    params: { fill: '#6c5a3c', edge: '#2a2015', material: 'wood' },
  },
  gnoll_bone_stake: {
    painter: 'bonePile', order: 53, shadow: 0.45, longShadow: 0.8,
    params: { bone: '#d2c29d', dark: '#6a543c', depth: 1, skulls: 1 },
  },
  gnoll_bone_totem: {
    painter: 'bonePile', order: 55, shadow: 0.55, longShadow: 1.25,
    params: { bone: '#e6d6b4', dark: '#7c3e2a', depth: 2, skulls: 2 },
    light: { radius: -3.2, color: '#ff5a3a', intensity: 0.42, flicker: 3.4 },
  },
  chitin_resin_spire: {
    painter: 'saltPillar', order: 54, shadow: 0.52, longShadow: 1.15,
    params: { salt: '#7ba644' },
    light: { radius: -2.2, color: '#9ad458', intensity: 0.24, flicker: 1.6 },
  },
  undead_soul_brazier: {
    painter: 'campfire', order: 54, shadow: 0.5, longShadow: 0.75,
    params: { bowl: true },
    light: { radius: -4.8, color: '#78d8c2', intensity: 0.5, flicker: 4.2 },
  },
  bastion_ward_pylon: {
    painter: 'wayshrine', order: 55, shadow: 0.5, longShadow: 1.1,
    params: { stone: '#98a6b8', roof: '#526278', flame: '#7ed8f0' },
    light: { radius: -4.4, color: '#7ed8f0', intensity: 0.46, flicker: 2.0 },
  },
  camp_alarm_gong: {
    painter: 'prayerBell', order: 55, shadow: 0.45, longShadow: 1.35,
    params: { bronze: '#d6a44c', marble: '#6e583e', cord: '#c88040' },
  },
  camp_watch_brazier: {
    painter: 'campfire', order: 53, shadow: 0.48, longShadow: 0.65,
    params: { bowl: true },
    light: { radius: -5.0, color: '#ffad58', intensity: 0.52, flicker: 4.8 },
  },
  warren_shoring_prop: {
    painter: 'gallows', order: 54, shadow: 0.45, longShadow: 1.15,
    params: { wood: '#7b5c3b', rope: '#a89062' },
  },
  collapsed_warren_rubble: {
    painter: 'rubble', order: 38, shadow: 0.35,
  },
  goblin_warren_mouth: {
    painter: 'caveMouth', order: 55, shadow: 0.5, longShadow: 0.9,
    params: {
      color: '#584834', edge: '#967c56', material: 'wood',
      glow: '#e29848', throat: '#120d08', rubble: {},
    },
    light: { radius: -2.0, color: '#e29848', intensity: 0.24, flicker: 2.0 },
  },
  trog_underhall_maw: {
    painter: 'caveMouth', order: 55, shadow: 0.55, longShadow: 1.0,
    params: {
      color: '#383d46', edge: '#6d7888', material: 'stone',
      glow: '#7ab0d8', throat: '#080b10', rubble: {},
    },
    light: { radius: -2.0, color: '#7ab0d8', intensity: 0.22, flicker: 1.4 },
  },
  chitin_hive_sinkhole: {
    painter: 'caveMouth', order: 55, shadow: 0.5, longShadow: 0.85,
    params: {
      color: '#3e4d26', edge: '#84a448', material: 'stone',
      glow: '#9ed458', throat: '#0c1208', rubble: {},
    },
    light: { radius: -2.0, color: '#9ed458', intensity: 0.24, flicker: 1.8 },
  },
  ossuary_crypt_stair: {
    painter: 'caveMouth', order: 55, shadow: 0.55, longShadow: 1.1,
    params: {
      color: '#5c5868', edge: '#9c94b0', material: 'stone',
      glow: '#7ee0c8', throat: '#08070d',
    },
    light: { radius: -1.8, color: '#7ee0c8', intensity: 0.22, flicker: 1.5 },
  },
};

// Resolve disguises after the scenery catalog so body, shadow and palette
// follow the normal prop, including later edits to its artwork.
function dressActivity(kind:string, scenery:string, tell:NonNullable<DoodadVisualDef['surfaceMotion']>): void {
  DOODAD_VISUALS[kind] = {...DOODAD_VISUALS[scenery], surfaceMotion:tell};
}
for(const pool of ACTIVITY_COVER_POOLS) for(const ready of pool.ready){
  for(const {scenery,tell} of pool.covers) dressActivity(activityCoverKind(ready,scenery),scenery,tell);
}
for (const form of Object.values(GLITTER_HOARD_FORMS)) {
  for (const {kind, disguise} of form.covers) {
    if (disguise) dressActivity(kind,disguise.scenery,disguise.glint);
  }
}
