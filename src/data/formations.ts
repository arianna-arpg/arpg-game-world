// ---------------------------------------------------------------------------
// FORMATIONS — patterned arrangements as data (engine/levelgen
// registerFormation). The grammar layer above clusters: a cluster huddles
// around a point, a formation marches along an ANCHOR CHAIN a registered
// arranger lays (line / meander / arc / ring — open registry), so terrain
// reads as COMPOSED — a windbreak of pines, a boulder train down a slope,
// gravestone rows, a reed shoreline — instead of uniform confetti.
//
// Adding one is a def here + a `{kind:'formation', formation: id}` layout
// entry on any tileset (optionally with a WHERE band: shore reeds, rim
// dunes). No engine changes, ever. Pieces honor every placement gate the
// scatter honors (portal clears, reservations, walk-gating, forbidOn) and
// pack freely among themselves — a windrow's crowns are supposed to knit.
// ---------------------------------------------------------------------------

import { picketPlan } from './picketPlan';
import { steadingPlan } from './steadingPlan';
import { registerDoodadRule, registerFormationArranger, registerFormation, registerStamp, stampSingle, PALISADE_FACE } from '../engine/levelgen';

// A WINDBREAK: conifers marching in a line, brush huddled at their feet.
registerFormation({
  id: 'windrow_pines', arrange: 'line', span: [320, 620], step: 44,
  pieces: [
    { kind: 'conifer', radius: [13, 22], jitter: 10, rot: true },
    { kind: 'brush', radius: [14, 24], every: 2, jitter: 26, rot: true },
  ],
});

// A HEDGEROW: broadleafs and berry bushes along an old field line.
registerFormation({
  id: 'oak_hedgerow', arrange: 'line', span: [300, 560], step: 48,
  pieces: [
    { kind: 'tree', radius: [13, 20], jitter: 12, rot: true },
    { kind: 'berry_bush', radius: [16, 26], every: 2, jitter: 22, rot: true },
    { kind: 'brush', radius: [14, 22], every: 3, jitter: 24, rot: true },
  ],
});

// A BOULDER TRAIN: stones strung down an old slide, scree spilling between.
registerFormation({
  id: 'boulder_train', arrange: 'meander', span: [340, 640], step: 52,
  params: { wobble: 34 },
  pieces: [
    { kind: 'rock', radius: [16, 34], jitter: 16, rot: true },
    { kind: 'scree', radius: [20, 32], every: 2, jitter: 30 },
  ],
});

// A PETRIFIED GROVE: the stone forest marching in a stand — brittle trees
// with downed boles and scree between them (the Weald's composed read; every
// piece TOLLS when struck, so a grove is also an alarm line).
registerFormation({
  id: 'petrified_grove', arrange: 'meander', span: [380, 680], step: 52,
  params: { wobble: 30 },
  pieces: [
    { kind: 'petrified_tree', radius: [30, 46], jitter: 14, rot: true },
    { kind: 'petrified_trunk', radius: [16, 22], every: 3, jitter: 30, rot: true },
    { kind: 'scree', radius: [16, 26], every: 2, jitter: 26 },
  ],
});

// A WATCHER RING: gaze stones orbiting a court — the basilisk shrine (paired
// with the weald_court clearing; numeric contract at the composition).
registerFormation({
  id: 'watcher_ring', arrange: 'orbit', span: [130, 180], step: 60,
  params: { rings: [1, 1], innerFrac: 0.92 },
  pieces: [
    { kind: 'watcher_stone', radius: [13, 19], jitter: 5, rot: true },
    { kind: 'scree', radius: [14, 22], every: 2, jitter: 20 },
  ],
});

// A PINNACLE TRAIN: karst towers strung along an old joint line — the
// Reach's answer to the boulder train (spires cast long, break sightlines
// between chasm pockets).
registerFormation({
  id: 'pinnacle_train', arrange: 'meander', span: [420, 760], step: 64,
  params: { wobble: 40 },
  pieces: [
    { kind: 'rock_spire', radius: [15, 26], jitter: 16, rot: true },
    { kind: 'rock', radius: [18, 30], every: 2, jitter: 24, rot: true },
    { kind: 'scree', radius: [16, 28], every: 2, jitter: 28 },
  ],
});

// A FIN RIDGE: chitin blade-plates marching in a dorsal line — the Caul's
// spine showing through hell's skin — nerve roots webbing between them.
registerFormation({
  id: 'fin_ridge', arrange: 'meander', span: [300, 560], step: 46,
  params: { wobble: 26 },
  pieces: [
    { kind: 'chitin_fin', radius: [16, 30], jitter: 10, rot: true },
    { kind: 'nerve_root', radius: [18, 26], every: 2, jitter: 24 },
  ],
});

// A SAC CLUTCH: egg-sacs huddled around a maw — the nursery arrangement
// nobody wants to interrupt (and the biome makes you: sacs pop to a press).
registerFormation({
  id: 'sac_clutch', arrange: 'ring', span: [110, 190], step: 40,
  pieces: [
    { kind: 'caul_sac', radius: [12, 20], jitter: 12 },
    { kind: 'caul_eyes', radius: [12, 16], every: 3, jitter: 18 },
  ],
});

// CEMETERY ROWS: aligned headstones — one row per formation; a tileset rolls
// several for the churchyard grid.
registerFormation({
  id: 'gravestone_rows', arrange: 'line', span: [220, 420], step: 52,
  pieces: [
    { kind: 'tombstone', radius: [11, 17], jitter: 13 },
    { kind: 'bone_pile', radius: [12, 18], every: 4, jitter: 20 },
  ],
});

// A HERBALIST'S CROFT: the brew-yard — racks and stills ringing the work,
// a cauldron or two among them, the day's pots where they were set down.
// The apothecary kit as one reusable arrangement (gloamwood witches, wayside
// healers, any camp a tileset hands it to).
registerFormation({
  id: 'herbalists_croft', arrange: 'ring', span: [120, 190], step: 46,
  pieces: [
    { kind: 'herb_rack', radius: [12, 16], jitter: 10, rot: true },
    { kind: 'alembic', radius: [10, 13], every: 3, jitter: 14 },
    { kind: 'cauldron', radius: [12, 16], every: 5, jitter: 12 },
    { kind: 'clay_pots', radius: [10, 14], every: 4, jitter: 20 },
  ],
});

// --- THE BEASTWARDENS' STEADING (the keeper kit) ------------------------------
// Doodad semantics registered beside their arrangement (the open
// registerDoodadRule seam): huts are honest low cover, troughs and racks
// are waist-high work furniture (oblong hit surfaces — collide as drawn),
// tether posts are walkable clutter you kick through. The yard reads as a
// working kennel — or what the wild left of one (den_matron packs roam the
// same biomes; see beastwardens_steading in compositions.ts).
registerDoodadRule('kennel_hut', {
  overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 64,
  surface: { hw: 0.95, hh: 0.85 },
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('feeding_trough', {
  overlap: 'solid', blocksMove: true, spacing: 42,
  surface: { hw: 1.0, hh: 0.42 },
});
registerDoodadRule('tether_post', { overlap: 'inert', spacing: 26 });
registerDoodadRule('pelt_rack', {
  overlap: 'solid', blocksMove: true, spacing: 42,
  surface: { hw: 1.0, hh: 0.3 },
});
registerDoodadRule('whelping_den', {
  overlap: 'solid', blocksMove: true, spacing: 52,
  forbidOn: ['water', 'lava', 'chasm'],
});

// Keep the middle open. Two huts face a work yard and three dens shelter
// a separate family. Reservation, terrain and collision tests still apply.
registerFormationArranger('steading', (_ctx, def, start, rng) =>
  steadingPlan(def.id === 'whelping_hollow', start.x, start.y, rng.range(-0.38, 0.38),
    rng.range(def.span[0], def.span[1])), { around: true });
registerFormation({
  id: 'wardens_kennels', arrange: 'steading', span: [96, 116], furnishClearing: true, poi: true,
  pieces: [
    { kind: 'kennel_hut', radius: [25, 30], anchorSlots: [0, 1] },
    { kind: 'tether_post', radius: [10, 12], anchorSlots: [2, 3] },
    { kind: 'feeding_trough', radius: [12, 16], anchorSlots: [4] },
    { kind: 'hay_bale', radius: [12, 16], anchorSlots: [5, 7] },
    { kind: 'pelt_rack', radius: [12, 15], anchorSlots: [6] },
  ],
});
registerFormation({
  id: 'whelping_hollow', arrange: 'steading', span: [94, 119], furnishClearing: true, poi: true,
  pieces: [
    { kind: 'whelping_den', radius: [17, 23], anchorSlots: [0, 1, 2], jitter: 7 },
    { kind: 'bone_pile', radius: [9, 12], anchorSlots: [3, 4], jitter: 12 },
  ],
});

// A PROCESSIONAL AVENUE: standing stones pacing a dead-straight old road.
registerFormation({
  id: 'standing_avenue', arrange: 'line', span: [360, 640], step: 88,
  pieces: [
    { kind: 'standing_stone', radius: [12, 20], jitter: 8, rot: true },
    { kind: 'grass', radius: [18, 30], every: 2, jitter: 30 },
  ],
});

// A REED SHORELINE: rushes tracing the waterline, drowned logs among them.
// Ride it with a `where: {field:'shore', …}` band so the meander hugs the
// liquid an earlier entry poured.
registerFormation({
  id: 'reed_shoreline', arrange: 'meander', span: [280, 520], step: 40,
  params: { wobble: 40 },
  pieces: [
    { kind: 'reeds', radius: [14, 26], jitter: 18, rot: true },
    { kind: 'sunken_log', radius: [16, 24], every: 4, jitter: 22, rot: true },
  ],
});

// A KELP CURTAIN: a drifting wall of fronds, stipe trees anchoring it.
registerFormation({
  id: 'kelp_curtain', arrange: 'meander', span: [320, 600], step: 42,
  params: { wobble: 30 },
  pieces: [
    { kind: 'kelp', radius: [16, 30], jitter: 16, rot: true },
    { kind: 'giant_kelp', radius: [26, 40], every: 3, jitter: 12 },
  ],
});

// A MANGROVE GALLERY: the tangle's channel wall — stilt trees shoulder to
// shoulder, rush beds at their roots. Ride it with a `where:{field:'shore'}`
// band so the gallery hugs the channels an earlier entry poured.
registerFormation({
  id: 'mangrove_gallery', arrange: 'meander', span: [320, 600], step: 48,
  params: { wobble: 34 },
  pieces: [
    { kind: 'mangrove', radius: [20, 30], jitter: 14 },
    { kind: 'reeds', radius: [14, 24], every: 2, jitter: 20, rot: true },
  ],
});

// A WRACK LINE: the strand's high-tide signature — dried kelp heaped in a
// long drift, driftwood among it (shore-banded like the reed shoreline).
registerFormation({
  id: 'wrack_line', arrange: 'meander', span: [300, 560], step: 44,
  params: { wobble: 26 },
  pieces: [
    { kind: 'kelp_wrack', radius: [16, 28], jitter: 14, rot: true },
    { kind: 'log', radius: [12, 18], every: 3, jitter: 20, rot: true },
  ],
});

// A SALT TERRACE: the pan's eroded court — wind-cut pillars stepping an arc
// over bleached reef heads (the drained seabed remembering itself).
registerFormation({
  id: 'salt_terrace', arrange: 'arc', span: [130, 240], step: 52,
  params: { sweep: 0.5 },
  pieces: [
    { kind: 'salt_pillar', radius: [10, 16], jitter: 10, rot: true },
    { kind: 'bleached_coral', radius: [13, 22], every: 2, jitter: 18, rot: true },
  ],
});

// A CINDER VEIN: an ash-choked flow line, cooled glass jutting along it.
// (Obsidian, not ember_vent: formation pieces are plain discs — a vent kind
// placed here would LOOK live but never erupt, since the eruption effect is
// attached by the vent's own dedicated stamp. No fake-inert hazards.)
registerFormation({
  id: 'cinder_vein', arrange: 'meander', span: [320, 560], step: 40,
  params: { wobble: 36 },
  pieces: [
    { kind: 'cinder', radius: [22, 36], jitter: 14 },
    { kind: 'obsidian', radius: [16, 26], every: 5, jitter: 18, rot: true },
  ],
});

// ICE TEETH: a frost-heave arc of spikes over wind-packed drift.
registerFormation({
  id: 'ice_teeth', arrange: 'arc', span: [110, 200], step: 46,
  params: { sweep: 0.45 },
  pieces: [
    { kind: 'ice_spike', radius: [11, 20], jitter: 12, rot: true },
    { kind: 'snowdrift', radius: [22, 34], every: 2, jitter: 26 },
  ],
});

// A PINE STAND: a huddled copse of evergreens on open ground — the mountain
// approach's signature scatter (spread-out CLUSTERS, never a roof: conifer
// bodies bake static and the crowns stay cheap, the parkland lesson).
registerFormation({
  id: 'pine_stand', arrange: 'orbit', span: [150, 240], step: 56,
  params: { rings: [1, 2], innerFrac: 0.55 },
  pieces: [
    { kind: 'conifer', radius: [26, 40], jitter: 22, rot: true },
    { kind: 'rock', radius: [14, 20], every: 4, jitter: 26, rot: true },
  ],
});

// A FIN PROCESSION: the steppes' horn-blades marching down an old scar, bone
// heaped at their roots (all inert — the formations doctrine: look-alike
// hazards never ride a formation).
registerFormation({
  id: 'fin_procession', arrange: 'meander', span: [340, 620], step: 64,
  params: { wobble: 30 },
  pieces: [
    { kind: 'hell_fin', radius: [16, 30], jitter: 14, rot: true },
    { kind: 'bone_pile', radius: [12, 20], every: 3, jitter: 24 },
  ],
});

// The stakes screen the barricades from the outside. The fire and bones
// identify the occupied yard even if its outer timbers are partly lost.
registerFormationArranger('picket', (_ctx, def, start, rng) =>
  picketPlan(def.id === 'impaler_ring', start.x, start.y, rng.range(...def.span),
    rng.range(-.54,.54), rng.range(-1,1) < 0 ? -1 : 1), { around:true });
registerFormation({
  id: 'stake_line', arrange: 'picket', span: [370,465],
  pieces: [
    { kind:'palisade_spikes', radius:[17,22], anchorSlots:[0,1,2,3,4,5], jitter:4 },
    { kind:'impaler_stake', radius:[10,14], anchorSlots:[6,7,8,9,10,11], jitter:6, rot:true },
    { kind:'cinder', radius:[20,30], anchorSlots:[0,3,5], jitter:28 },
  ],
});
registerFormation({
  id: 'impaler_ring', arrange: 'picket', span: [169,196], furnishClearing:true, poi:true,
  pieces: [
    { kind:'palisade_spikes', radius:[16,20], anchorSlots:[0,1,2,3,4,5,6,7,8], jitter:5 },
    { kind:'impaler_stake', radius:[10,13], anchorSlots:[9,10,11,12,13,14,15,16,17], jitter:6, rot:true },
    { kind:'campfire', radius:[14,18], anchorSlots:[18] },
    { kind:'bone_pile', radius:[10,16], anchorSlots:[19,20,21], jitter:8 },
  ],
});

// --- THE WAR-WOUND GRAMMAR (the surface rift) ----------------------------------

// A GIBBET ROAD: the toll the Legion posted on its way through — cages and
// stakes pacing a wandering war-road, bones where the toll was paid.
registerFormation({
  id: 'gibbet_road', arrange: 'meander', span: [360, 640], step: 78,
  params: { wobble: 26 },
  pieces: [
    { kind: 'soul_cage', radius: [17, 21], jitter: 11 },
    { kind: 'impaler_stake', radius: [10, 14], every: 2, jitter: 14, rot: true },
    { kind: 'bone_pile', radius: [12, 18], every: 3, jitter: 22 },
  ],
});

// HATE-LIGHTS: braziers burning cold green down a dead-straight march —
// somebody keeps these lit, and it is nobody you want to meet.
registerFormation({
  id: 'hate_lights', arrange: 'line', span: [320, 560], step: 96,
  pieces: [
    { kind: 'hate_brazier', radius: [8, 11], jitter: 6 },
    { kind: 'demon_banner', radius: [11, 15], every: 3, jitter: 16, rot: true },
  ],
});

// A RENT RUN: the wound showing through — hate-lit ground tears chained into
// a wandering scar, the vitrified glass jutting where the crust let go.
registerFormation({
  id: 'rent_run', arrange: 'meander', span: [360, 620], step: 54,
  params: { wobble: 34 },
  pieces: [
    { kind: 'hate_rent', radius: [16, 26], jitter: 6, rot: 'chain' },
    { kind: 'hate_glass', radius: [14, 24], every: 3, jitter: 20, rot: true },
  ],
});

// DUNE RIDGES: a crescent of wind-combed sand (the discs fuse into a ridge).
registerFormation({
  id: 'dune_ridges', arrange: 'arc', span: [130, 240], step: 38,
  params: { sweep: 0.4 },
  pieces: [
    { kind: 'sand', radius: [24, 38], jitter: 10 },
  ],
});

// A CRYSTAL RUN: a lode line breaking the surface — brittle lattices strung
// between standing spires. (crystal_cluster/rock_spire, not the 'crystal'
// hazard kind: its laser is attached by its dedicated stamp, and a formation
// disc would be a beam-less fake. No fake-inert hazards.)
registerFormation({
  id: 'crystal_run', arrange: 'meander', span: [280, 520], step: 50,
  params: { wobble: 24 },
  pieces: [
    { kind: 'crystal_cluster', radius: [14, 20], jitter: 14 },
    { kind: 'rock_spire', radius: [14, 24], every: 3, jitter: 16, rot: true },
  ],
});

// --- The spelunker kit's set-pieces (strata fabric) -------------------------
// A STALAGMITE RUN: a drip-line of stone teeth marching where the ceiling
// weeps — the cave's own fence, gaps a body can thread.
registerFormation({
  id: 'stalagmite_run', arrange: 'meander', span: [260, 480], step: 46,
  params: { wobble: 26 },
  pieces: [
    { kind: 'stalagmite', radius: [13, 22], jitter: 12 },
    { kind: 'flowstone', radius: [16, 26], every: 3, jitter: 18 },
  ],
});
// A DRIPSTONE COLONNADE: columns where floor met ceiling and fused — a
// gallery's nave, sightlines broken into aisles.
registerFormation({
  id: 'dripstone_colonnade', arrange: 'line', span: [300, 520], step: 88,
  pieces: [
    { kind: 'dripstone_column', radius: [12, 28], jitter: 14 },
    { kind: 'stalagmite', radius: [12, 18], every: 2, jitter: 20 },
  ],
});
// A CRYSTAL GARDEN: lattice rings grown around a seep — the geode the cave
// keeps for itself (orbit numbers follow the menhir contract vs its clearing;
// see data/compositions.ts dripstone_cathedral's note).
registerFormation({
  id: 'crystal_garden', arrange: 'orbit', span: [120, 170], step: 52,
  params: { rings: [1, 2], innerFrac: 0.94 },
  pieces: [
    { kind: 'crystal_cluster', radius: [12, 18], jitter: 8 },
    { kind: 'crystal', radius: [14, 20], every: 3, jitter: 10 },
  ],
});

// --- The crystal country's set-pieces (the attunement pass) -----------------
// A TUNING CIRCLE: lattice clusters ringing swept ground, veins radiating —
// the country's ritual court, read at a glance as "someone TUNED here."
// Paired with resonance_court (compositions.ts): 130·0.92−8 = 112 ≥ 85+20.
registerFormation({
  id: 'tuning_circle', arrange: 'orbit', span: [130, 180], step: 54,
  params: { rings: [1, 1], innerFrac: 0.92 },
  pieces: [
    { kind: 'crystal_cluster', radius: [13, 20], jitter: 8 },
    { kind: 'crystal_vein', radius: [12, 18], every: 2, jitter: 18 },
  ],
});
// A SPIRE CHORUS: singing needles strung along a joint line — every one
// TOLLS when struck (resonance), so a chorus is a fence of alarms the
// careful thread and the loud regret.
registerFormation({
  id: 'spire_chorus', arrange: 'meander', span: [380, 660], step: 72,
  params: { wobble: 30 },
  pieces: [
    { kind: 'crystal_spire', radius: [15, 24], jitter: 12, rot: true },
    { kind: 'crystal_cluster', radius: [12, 18], every: 2, jitter: 24 },
    { kind: 'scree', radius: [16, 26], every: 3, jitter: 26 },
  ],
});
// A SHARD REEF: the lode surfacing as a WALL — needles and lattice knitted
// into a run, geodes tucked in its lee. The geode face's enclosure grammar
// (thread the gaps; the treasure is inside the teeth). Deliberately NO bare
// 'crystal' pieces — that's the laser hazard, and a formation disc would be
// a beam-less fake (crystal_run's doctrine).
registerFormation({
  id: 'shard_reef', arrange: 'meander', span: [340, 620], step: 48,
  params: { wobble: 22 },
  pieces: [
    { kind: 'crystal_spire', radius: [14, 20], jitter: 10, rot: true },
    { kind: 'crystal_cluster', radius: [13, 19], every: 2, jitter: 14 },
    { kind: 'geode_shell', radius: [15, 21], every: 4, jitter: 22 },
  ],
});
// A GLOWWORM COURT: lure-light colonies rimming a mineral pool terrace — the
// dark's own commons, lit by the things that fish it.
registerFormation({
  id: 'glowworm_court', arrange: 'broken_veil', span: [110, 160], step: 37,
  pieces: [
    { kind: 'glowworm_veil', radius: [16, 24], jitter: 10 },
    { kind: 'rimstone_pool', radius: [14, 22], every: 2, jitter: 14 },
  ],
});
// Two breaks wide enough to cross even at the minimum radius.
registerFormationArranger('broken_veil', (_ctx, def, start, rng) => {
  const r = rng.range(...def.span), turn = rng.range(0, Math.PI * 2);
  const n = Math.ceil(2 * Math.PI * r / (def.step ?? 37));
  const points = [];
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n;
    if (Math.abs(Math.sin(a)) * r < 51) continue;
    points.push({ x: start.x + r * Math.cos(a + turn), y: start.y + r * Math.sin(a + turn) });
  }
  return points;
}, { around: true });
// A COLUMN RING: dripstone columns ringing a cleared nave — the cathedral's
// bones (orbit vs clearing: 125·0.92−6 = 109 ≥ 72+22 = 94, the menhir contract).
registerFormation({
  id: 'column_ring', arrange: 'orbit', span: [125, 180], step: 58,
  params: { rings: [1, 1], innerFrac: 0.92 },
  pieces: [
    { kind: 'dripstone_column', radius: [15, 22], jitter: 6, rot: true },
    { kind: 'stalagmite', radius: [11, 16], every: 2, jitter: 14 },
  ],
});
// A BASALT PROCESSION: cooled hex columns strung along an old flow line —
// the magma gallery's colonnade (cinder_vein's stone sibling).
registerFormation({
  id: 'basalt_procession', arrange: 'meander', span: [280, 460], step: 64,
  params: { wobble: 20 },
  pieces: [
    { kind: 'basalt_column', radius: [14, 22], jitter: 10 },
    { kind: 'cinder', radius: [18, 28], every: 2, jitter: 16 },
  ],
});
// A HERMIT'S REST: some delver's camp, long quiet — fire ring, stores, and
// the kit nobody came back for (ring pieces double as the loot).
registerFormation({
  id: 'hermits_rest', arrange: 'ring', span: [60, 80], step: 34,
  pieces: [
    { kind: 'campfire', radius: [12, 14], count: [1, 1] },
    { kind: 'spelunker_pack', radius: [10, 13], jitter: 8 },
    { kind: 'clay_pots', radius: [10, 13], every: 2, jitter: 8 },
    { kind: 'firewood_pile', radius: [10, 14], every: 3, jitter: 8 },
  ],
});

// THE MUMMERS' RING: a traveling show pitched for the night — the props cart
// at the heart, benches ranked toward it, the troupe's colors up, practice
// glass catching whatever light is left (the mimicry fabric's camp —
// data/compositions 'mummers_camp' seats it; the players seat from the
// tileset's own Mummers rows).
registerFormation({
  id: 'mummers_ring', arrange: 'ring', span: [72, 96], step: 38,
  pieces: [
    { kind: 'broken_cart', radius: [15, 19], count: [1, 1] },
    { kind: 'crowd_row', radius: [13, 17], jitter: 8, rot: true },
    { kind: 'masque_banner', radius: [8, 10], every: 2, jitter: 10 },
    { kind: 'mirrorglass_shard', radius: [8, 12], every: 3, jitter: 14, rot: true },
    { kind: 'campfire', radius: [11, 13], every: 4, jitter: 10 },
  ],
});

// THE VACANT RING (the possession seam's yard): shells slumped on stakes
// around one COLD effigy — the unlit patron in a country of lit ones. The
// walkers themselves seat from the tileset's own Vacant rows; the
// discipline's first lesson is usually minted standing right here.
// Clearing 28–36 vs span 76–100: 76 − 14 = 62 ≥ 36 + 16 — the menhir
// numeric contract holds.
registerFormation({
  id: 'vacant_ring', arrange: 'ring', span: [76, 100], step: 36,
  pieces: [
    { kind: 'still_effigy', radius: [20, 26], count: [1, 1] },
    { kind: 'slumped_shell', radius: [12, 15], jitter: 10, rot: true },
    { kind: 'scarecrow', radius: [12, 16], every: 2, jitter: 12, rot: true },
    { kind: 'hollow_log', radius: [11, 15], every: 3, jitter: 14, rot: true },
  ],
});

// A FUNGAL PROCESSION: glow-caps filing through the dark, toadstools between.
registerFormation({
  id: 'fungal_procession', arrange: 'meander', span: [260, 480], step: 42,
  params: { wobble: 30 },
  pieces: [
    { kind: 'glow_cap', radius: [9, 14], jitter: 12 },
    { kind: 'toadstool', radius: [11, 18], every: 2, jitter: 18, rot: true },
  ],
});

// A PALM STRAND: shade trees arcing along the swash line. Pair with a
// `where: {field:'shore', …}` band on the tileset entry.
registerFormation({
  id: 'palm_strand', arrange: 'arc', span: [140, 260], step: 56,
  params: { sweep: 0.35 },
  pieces: [
    { kind: 'palm', radius: [16, 26], jitter: 14, rot: true },
    { kind: 'brush', radius: [14, 22], every: 2, jitter: 24, rot: true },
  ],
});

// A CARAVAN WRECK: the trade that stopped mid-stride — carts keeled over in
// file (rot:'chain' keeps each square to the line of march), cargo urns
// spilled between, and the bones of whatever was pulling. The urns keep the
// brittle contract: looting the dead pays, and sometimes objects.
registerFormation({
  id: 'caravan_wreck', arrange: 'meander', span: [340, 620], step: 74,
  params: { wobble: 22 },
  pieces: [
    { kind: 'broken_cart', radius: [16, 22], jitter: 10, rot: 'chain' },
    { kind: 'burial_urn', radius: [10, 14], every: 2, jitter: 24, rot: true },
    { kind: 'bone_pile', radius: [10, 16], every: 3, jitter: 26 },
  ],
});

// A SALT PROCESSION: eroded pillars filing across the pan — the dead lake's
// congregation, still standing where the water left them.
registerFormation({
  id: 'salt_procession', arrange: 'line', span: [280, 520], step: 54,
  pieces: [
    { kind: 'salt_pillar', radius: [10, 21], jitter: 13, rot: true },
    { kind: 'bone_pile', radius: [10, 16], every: 3, jitter: 20 },
  ],
});

// A RIBCAGE RUN: something the size of weather died here — its ribs arch out
// of the pan in file, knuckle bones scattered between (rot:'chain' keeps
// each arch square to the spine it once hung from).
registerFormation({
  id: 'ribcage_run', arrange: 'meander', span: [300, 540], step: 64,
  params: { wobble: 18 },
  pieces: [
    { kind: 'bone_arch', radius: [18, 28], jitter: 8, rot: 'chain' },
    { kind: 'bone_pile', radius: [10, 16], every: 2, jitter: 22 },
  ],
});

// A BONE TRAIL: something dragged its kills the same way for years.
registerFormation({
  id: 'bone_trail', arrange: 'meander', span: [260, 460], step: 46,
  params: { wobble: 38 },
  pieces: [
    { kind: 'bone_pile', radius: [12, 20], jitter: 16, rot: true },
    { kind: 'web', radius: [18, 30], every: 3, jitter: 22 },
  ],
});

// A HIVE RING: the warren shows its crown — waxed spires in a rough circle,
// clutches and seeps set between (pair with hive_pocket's clearing: ring
// inner 125·0.92−6 = 109 ≥ 72 + 22 — the menhir numeric contract).
registerFormation({
  id: 'hive_ring', arrange: 'ring', span: [125, 155], step: 46,
  pieces: [
    { kind: 'hive_spire', radius: [14, 22], jitter: 6, rot: true },
    { kind: 'egg_clutch', radius: [10, 14], every: 2, jitter: 12 },
    { kind: 'resin_node', radius: [10, 13], every: 3, jitter: 10 },
  ],
});

// A RESIN SEEP: the warren weeps a trail — amber nodes filing toward the
// brood ground, molt-husks scattered where the carriers turned.
registerFormation({
  id: 'resin_seep', arrange: 'meander', span: [240, 420], step: 48,
  params: { wobble: 26 },
  pieces: [
    { kind: 'resin_node', radius: [9, 13], jitter: 10 },
    { kind: 'brood_husk', radius: [10, 15], every: 2, jitter: 18 },
  ],
});

// THE MURMURATION'S ROOST KIT (rules ride the gen import graph, beside the
// kit that uses them). A roost mast: a resin-lacquered pole flying a molted
// wing-membrane — where the flock settles between flights. Solid but
// shot-permeable (a pole, not a wall); the pennant painter keeps it alive.
registerDoodadRule('roost_mast', {
  overlap: 'solid', blocksMove: true, blocksShot: false,
  spacing: 90, bodyScale: 0.5,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerStamp('roost_mast', stampSingle('roost_mast', [12, 18]));

// A MURMURATION ROOST: a mast-stand in a rough wheel — husk-drifts and a
// clutch or two between the poles. Where the sky sits down.
registerFormation({
  id: 'murmuration_roost', arrange: 'ring', span: [110, 145], step: 44,
  pieces: [
    { kind: 'roost_mast', radius: [12, 17], jitter: 8, rot: true },
    { kind: 'brood_husk', radius: [10, 14], every: 2, jitter: 14 },
    { kind: 'egg_clutch', radius: [10, 13], every: 3, jitter: 12 },
  ],
});

// --- GRID / ORBIT / BRAID (the second arranger wave) --------------------------

// AN ORCHARD: planted rows — someone tends these trees, or someone did.
// Serpentine grid anchors; the berry bushes fill every third plot.
registerFormation({
  id: 'orchard_grid', arrange: 'grid', span: [260, 420], step: 64,
  params: { rowGap: 68, aspect: 0.7 },
  pieces: [
    { kind: 'tree', radius: [13, 19], jitter: 8, rot: true },
    { kind: 'berry_bush', radius: [16, 24], every: 3, jitter: 20, rot: true },
  ],
});

// A TOMB LATTICE: the ordered quarter of a graveyard — plots in ranks, the
// bone piles where the ranks were disturbed.
registerFormation({
  id: 'tomb_lattice', arrange: 'grid', span: [200, 340], step: 54,
  params: { rowGap: 56, rows: [2, 4] },
  pieces: [
    { kind: 'tombstone', radius: [10, 17], jitter: 17 },
    { kind: 'bone_pile', radius: [12, 18], every: 5, jitter: 16, rot: true },
  ],
});

// A MENHIR ORBIT: concentric standing-stone rings — a worked sanctum, not a
// scatter. Sized to ring a composition clearing (inner ring stays OUTSIDE a
// reserved glade of ≤85 + piece slop; see data/compositions.ts stone_sanctum).
registerFormation({
  id: 'menhir_orbit', arrange: 'orbit', span: [125, 185], step: 62,
  params: { rings: [1, 2], innerFrac: 0.92 },
  pieces: [
    { kind: 'standing_stone', radius: [12, 20], jitter: 6, rot: true },
    { kind: 'grass', radius: [18, 28], every: 2, jitter: 22, rot: true },
  ],
});

// A TOADSTOOL COURT: fairy rings within rings, glow-caps holding the lanterns.
registerFormation({
  id: 'toadstool_court', arrange: 'orbit', span: [110, 155], step: 44,
  params: { rings: [1, 2], innerFrac: 0.95 },
  pieces: [
    { kind: 'toadstool', radius: [10, 16], jitter: 8, rot: true },
    { kind: 'glow_cap', radius: [8, 12], every: 2, jitter: 12 },
  ],
});

// A REED BRAID: two reed strands plaited down a waterline, drowned logs at
// the crossings. Pair with a `where: {field:'shore', …}` band.
registerFormation({
  id: 'reed_braid', arrange: 'braid', span: [300, 540], step: 40,
  params: { weave: 34, wavelength: 240 },
  pieces: [
    { kind: 'reeds', radius: [13, 22], jitter: 10, rot: true },
    { kind: 'sunken_log', radius: [15, 22], every: 5, jitter: 14, rot: true },
  ],
});

// A KELP BRAID: current-combed ropes of kelp, giant stalks where the strands
// cross.
registerFormation({
  id: 'kelp_braid', arrange: 'braid', span: [320, 560], step: 44,
  params: { weave: 40, wavelength: 260, strands: 3 },
  pieces: [
    { kind: 'kelp', radius: [15, 26], jitter: 10, rot: true },
    { kind: 'giant_kelp', radius: [24, 36], every: 4, jitter: 10 },
  ],
});

// A FULGURITE SCAR: the memory of a strike — glassed ground wandering under
// branched fulgurite, charged shards still lit, blooms sparking at the rim.
// All inert look-alikes (the no-fake-inert-hazards rule): the storm is over.
registerFormation({
  id: 'fulgurite_scar', arrange: 'meander', span: [300, 560], step: 46,
  params: { wobble: 30 },
  pieces: [
    { kind: 'storm_glass', radius: [16, 26], every: 2, jitter: 10, rot: true },
    { kind: 'fulgurite', radius: [11, 17], jitter: 9, rot: true },
    { kind: 'charged_crystal', radius: [9, 14], every: 2, jitter: 16, rot: true },
    { kind: 'static_bloom', radius: [10, 15], every: 2, jitter: 24 },
  ],
});

// --- THE OSSUARY GRAMMAR (the Necropolis' interior — data/tilesets 'ossuary') --

// CHARNEL DUNES: the bonefields' rolling skyline — heaped mounds wandering in
// a drift-line, litter spilling between them (mounds pack among themselves;
// the drift is supposed to knit).
registerFormation({
  id: 'charnel_dunes', arrange: 'meander', span: [340, 620], step: 56,
  params: { wobble: 40 },
  pieces: [
    { kind: 'bone_mound', radius: [26, 44], jitter: 12, rot: true },
    { kind: 'bone_pile', radius: [16, 26], jitter: 30 },
  ],
});

// RELIQUARY ROWS: shelf-walls of stacked dead facing ALONG their line
// (rot:'chain'), sealed urns set at their feet — one row per formation; the
// reliquary variant rolls several for its corridor grid.
registerFormation({
  id: 'reliquary_rows', arrange: 'line', span: [300, 540], step: 46,
  pieces: [
    { kind: 'ossuary_niche', radius: [20, 28], jitter: 4, rot: 'chain' },
    { kind: 'burial_urn', radius: [10, 14], every: 3, jitter: 18 },
  ],
});

// AN OSSUARY COLONNADE: great ribcage arches pacing a processional way,
// litter drifted along it — the sanctum's avenue.
registerFormation({
  id: 'ossuary_colonnade', arrange: 'line', span: [360, 620], step: 84,
  pieces: [
    { kind: 'rib_arch', radius: [18, 30], jitter: 6, rot: 'chain' },
    { kind: 'bone_pile', radius: [12, 18], every: 2, jitter: 24 },
  ],
});

// A RIB ROTUNDA: arches ringing a swept court, each facing the ring's tangent
// — the composition centerpiece. Geometry contract vs its clearing (see
// charnel_rotunda): inner ring 115×0.92−3 ≈ 103 stays outside a reserved
// court of ≤70 + piece 24 = 94 — tune BOTH sides together.
registerFormation({
  id: 'rib_rotunda', arrange: 'orbit', span: [115, 155], step: 44,
  params: { rings: [1, 1], innerFrac: 0.92 },
  pieces: [
    { kind: 'rib_arch', radius: [16, 24], jitter: 3, rot: 'chain' },
    { kind: 'bone_cairn', radius: [11, 15], every: 3, jitter: 10 },
  ],
});

// --- THE MUNITIONS DUMP (the powder-cache kit) -------------------------------
// Doodad semantics registered HERE beside their arrangement (the open
// registerDoodadRule seam — no levelgen edit): the keg is a brittle 'hit'
// BOMB (its fume mints infernal_rift's eruption after a fizzing fuse), the
// bundled charges are lootable and pop smaller, and the shot pyramid is
// honest solid cover. Every fight near the cache is a wager.
registerDoodadRule('powder_keg', {
  overlap: 'inert', spacing: 24,
  brittle: {
    on: ['hit'], color: '#ff8a4a',
    fume: { skillId: 'infernal_rift', radius: 80, linger: 0.8, dmgMult: 2.2, delay: 0.65, color: '#ff8a4a', fx: 'blast' },
  },
  // THE DISSOLUTION GRAMMAR (D1): the keg splits open as staves (wood lobes)
  // a beat before its fuse speaks the blast — charred splinters remain; the
  // line retired.
  dissolve: { material: 'wood', motion: 'burst', pieces: [4, 6], debrisLook: { color: '#2a2018' } },
});
registerDoodadRule('munition_cache', {
  overlap: 'inert', spacing: 26,
  brittle: {
    on: ['hit'], orbChance: 0.3, gemChance: 0.12, color: '#e8b060',
    fume: { skillId: 'infernal_rift', radius: 52, linger: 0.6, dmgMult: 1.1, delay: 0.5, color: '#ff9a5a', fx: 'blast' },
  },
  dissolve: { material: 'wood', motion: 'burst', pieces: [4, 6], debrisLook: { color: '#2a2018' } }, // THE DISSOLUTION GRAMMAR (D1): the bundle splits as staves; the fuse as ever; the line retired
});
registerDoodadRule('shot_stack', {
  overlap: 'solid', blocksMove: true, spacing: 26,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});

// A KEG RING: someone's munitions dump — kegs racked in a tight ring, shot
// pyramided beside them, bundled charges still strapped. One stray shot and
// the whole larder answers. (The 'powder_cache' COMPOSITION seats this ring
// in a scratched-out clearing; the two carry different names on purpose —
// generation ids are unique ACROSS the registries, so a stamp row's
// `formation:` and a roll's `composition:` can never read as the same thing.)
registerFormation({
  id: 'keg_ring', arrange: 'orbit', span: [70, 105], step: 38,
  params: { rings: [1, 1], innerFrac: 0.9 },
  pieces: [
    { kind: 'powder_keg', radius: [11, 15], jitter: 8, rot: true },
    { kind: 'shot_stack', radius: [12, 16], every: 3, jitter: 10, rot: true },
    { kind: 'munition_cache', radius: [12, 16], every: 4, jitter: 12, rot: true },
  ],
});

// --- THE CHARNEL KIT (the corpse economy's scenery — docs/engine/corpses.md) --
// The plague cart is the Corpse Wagon made scenery: a heaped dray abandoned
// mid-haul — low honest cover until struck, then its LOAD spills as raisable
// bodies (BrittleSpec.corpses). The shallow grave is the quiet sibling: a
// mound that breaks open under a stray blow. Necromancers harvest, ghouls
// dine, everyone else just smells it.
registerDoodadRule('plague_cart', {
  overlap: 'solid', blocksMove: true, spacing: 46,
  forbidOn: ['water', 'lava', 'chasm'],
  brittle: {
    on: ['hit'], orbChance: 0.1, gemChance: 0.06, color: '#8a7a58',
    corpses: { monster: 'zombie', count: [2, 3] },
  },
  dissolve: { material: 'wood', motion: 'shatter', pieces: [6, 9] }, // THE DISSOLUTION GRAMMAR (D1): the dray breaks apart AS wood; the load's own line stands
});
registerDoodadRule('shallow_grave', {
  overlap: 'ground', spacing: 32,
  brittle: {
    on: ['hit'], orbChance: 0.08, color: '#8a7a5e',
    corpses: { monster: 'zombie', count: [1, 2], chance: 0.9 },
  },
  dissolve: { material: 'earth', debrisLook: { color: '#4c4030' } }, // THE DISSOLUTION GRAMMAR (D1): the mound crumbles open as dark soil; the spill's own line stands
});
// THE CARRION MIDDEN (the accumulator family's larder): a heaped kill-mound
// in scavenger country — struck, it SPILLS raisable meat (the shallow
// grave's law with graze-kill bodies, not risen dead), so a careless cleave
// CATERS the glutton banking beside it and a deliberate crack BAITS it
// away. The corpse economy's three customers (raiser, ghoul, gorger) all
// dine at the same heap.
registerDoodadRule('carrion_midden', {
  overlap: 'ground', spacing: 34,
  brittle: {
    on: ['hit'], orbChance: 0.06, color: '#9a8a6a',
    corpses: { monster: 'taiga_elk', count: [1, 2], chance: 0.9 },
  },
  dissolve: { material: 'bone' }, // THE DISSOLUTION GRAMMAR (D1): the heap crumbles as bone strata, chips remain; the spill's own line stands
});
// Tileset layouts speak in STAMPS — the kit's kinds join the vocabulary.
registerStamp('shallow_grave', stampSingle('shallow_grave', [11, 15]));
registerStamp('plague_cart', stampSingle('plague_cart', [15, 19]));
// The gibbet has always hung over walkable ground (structure dressing, no
// rule) — registering it 'ground' keeps that true while formations may
// now count it as a legal piece.
registerDoodadRule('gibbet', { overlap: 'ground', spacing: 44 });

// A CHARNEL WAYSTOP: the dead-cart never finished its round — the dray
// stalled among the graves it was filling, bone heaped where the digging
// stopped, a gibbet keeping the tally. Fuel depot and ambush larder both.
registerFormation({
  id: 'charnel_waystop', arrange: 'orbit', span: [90, 140], step: 44,
  params: { rings: [1, 1], innerFrac: 0.35 },
  pieces: [
    { kind: 'plague_cart', radius: [16, 20], jitter: 6, rot: true },
    { kind: 'shallow_grave', radius: [12, 16], jitter: 14, rot: true },
    { kind: 'bone_pile', radius: [10, 14], every: 3, jitter: 16, rot: true },
    { kind: 'gibbet', radius: [11, 14], every: 4, jitter: 10, rot: true },
  ],
});

// --- THE RIVER-OF-FLAME GRAMMAR (hell's artery — data/tilesets 'river_of_flame') --

// THE BANNER ROAD: legion war-banners pacing an approach the demons still
// keep, cinders drifting the lane (all inert — the doctrine holds on home
// turf too: no fake-live hazards ride a formation).
registerFormation({
  id: 'banner_row', arrange: 'line', span: [300, 540], step: 84,
  pieces: [
    { kind: 'demon_banner', radius: [11, 15], jitter: 8, rot: true },
    { kind: 'cinder', radius: [20, 30], every: 2, jitter: 26 },
  ],
});

// A SOUL GALLERY: gibbet cages strung down the bank, bone heaped beneath —
// the toll the river collects. Ride it with a `where: {field:'shore',
// kinds:['lava'], …}` band so the meander hangs over the flame it feeds.
registerFormation({
  id: 'soul_gallery', arrange: 'meander', span: [280, 520], step: 56,
  params: { wobble: 32 },
  pieces: [
    { kind: 'soul_cage', radius: [17, 21], jitter: 11 },
    { kind: 'bone_pile', radius: [12, 18], every: 2, jitter: 20, rot: true },
  ],
});

// A PYRE WATCH: bone-pyres burning pale down the old bank road, banners
// between them — the demons light the river's way for their own.
registerFormation({
  id: 'pyre_watch', arrange: 'meander', span: [300, 560], step: 72,
  params: { wobble: 26 },
  pieces: [
    { kind: 'pyre_heap', radius: [16, 22], jitter: 12, rot: true },
    { kind: 'demon_banner', radius: [11, 14], every: 3, jitter: 16, rot: true },
  ],
});

// --- THE RIVER-OF-SOULS GRAMMAR ------------------------------------------------
// (Retired.) The ferry hub kept two formations here — a drowned procession of
// cairns and a ring of wake-lanterns — from before the 'soulriver' recipe
// existed. That recipe now PLANTS the same furniture itself (layoutRecipes:
// wake-lanterns at every pier post, a cairn or statue on each dock islet, pale
// rushes at the strand rims), and the megazone's tileset carries `layout: []`
// on purpose — so no stamp row could ever have reached them. Removed by THE
// ORPHAN CENSUS rather than left as scenery nothing can place; the name
// 'drowned_procession' now belongs to the marsh COMPOSITION alone.

// --- THE LEYLINE + ABYSS GRAMMAR (fracture capstone arenas) -------------------

// A LEY CURRENT: the leyline itself — conduit segments facing along a
// meandering chain (rot:'chain'), fonts breaking surface where it pools.
// Two or three currents crossing an arena ARE the confluence.
registerFormation({
  id: 'ley_current', arrange: 'meander', span: [420, 720], step: 46,
  params: { wobble: 26 },
  pieces: [
    { kind: 'ley_conduit', radius: [18, 26], jitter: 3, rot: 'chain' },
    { kind: 'ley_font', radius: [13, 20], every: 5, jitter: 16 },
  ],
});

// A CRACK RUN: the abyss showing through — fissures chained into a wandering
// tear, spines jutting where the crust broke.
registerFormation({
  id: 'crack_run', arrange: 'meander', span: [360, 640], step: 50,
  params: { wobble: 38 },
  pieces: [
    { kind: 'abyss_crack', radius: [18, 30], jitter: 4, rot: 'chain' },
    { kind: 'abyss_spine', radius: [11, 18], every: 3, jitter: 20, rot: true },
  ],
});

// A SPINE REEF: the deep's teeth in a raking line — jagged cover that turns
// open ground into lanes.
registerFormation({
  id: 'spine_reef', arrange: 'line', span: [280, 520], step: 40,
  pieces: [
    { kind: 'abyss_spine', radius: [12, 22], jitter: 10, rot: true },
    { kind: 'rock', radius: [12, 20], every: 3, jitter: 18, rot: true },
  ],
});

// --- THE ENERGIST CACHE (the spell-chamber kit) -------------------------------
// The arcane sibling of the powder dump — doodad semantics registered beside
// their arrangement (the open registerDoodadRule seam). Charge cells are
// brittle vessels that SPILL their keeping when struck (the orb tradition);
// capacitors are solid worked monuments; spent cells are dead clutter the
// works shed — the story of a battery row told in three kinds.
registerDoodadRule('charge_cell', {
  overlap: 'inert', spacing: 24,
  brittle: { on: ['hit', 'touch'], orbChance: 0.65, color: '#7fd8c8' },
  dissolve: { material: 'crystal' }, // THE DISSOLUTION GRAMMAR (D1): the cell shatters into facets; the discharge is the orb; the line retired
});
registerDoodadRule('rune_capacitor', {
  overlap: 'solid', blocksMove: true, spacing: 30,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  surface: { hw: 0.7, hh: 0.42 }, // the slab painter's monolith base
});
registerDoodadRule('spent_cell', { overlap: 'ground', spacing: 22 });

// A CAPACITOR BANK: worked pylons pacing a line, live cells racked between,
// dead ones shed along it — someone farms the leyline here, or someone did.
registerFormation({
  id: 'capacitor_bank', arrange: 'line', span: [260, 460], step: 58,
  pieces: [
    { kind: 'rune_capacitor', radius: [13, 18], jitter: 6, rot: true },
    { kind: 'charge_cell', radius: [10, 14], every: 2, jitter: 14 },
    { kind: 'spent_cell', radius: [9, 12], every: 3, jitter: 20, rot: true },
  ],
});

// --- THE WAR CAMP (the muster-ground kit) -------------------------------------
// The martial sibling of the powder dump — the taunt-and-guard pass's set
// dressing. Someone drills here: a spiked fence punctuated by standards,
// and inside it the furniture of readiness. All five kinds ride existing
// painters via params (warBanner / fishingRack / scarecrow / potCluster /
// palisade) — zero renderer edits, the visual-fabric contract.
registerDoodadRule('battle_standard', {
  overlap: 'solid', blocksMove: true, spacing: 30, bodyScale: 0.35, // the banner POLE (demon_banner's parity)
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('shield_rack', {
  overlap: 'solid', blocksMove: true, spacing: 26, bodyScale: 0.5,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  surface: { hw: 2.1, hh: 0.35 }, // the fishing rack's rail line (fracs ride the 0.5 body radius)
  brittle: { on: ['hit'], orbChance: 0.12, color: '#c8b088' },
  dissolve: { material: 'wood' }, // THE DISSOLUTION GRAMMAR (D1): the rail gives way as strata; splinters remain; the line retired
});
registerDoodadRule('sparring_dummy', {
  overlap: 'solid', blocksMove: true, spacing: 24,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  surface: { hw: 0.85, hh: 0.35 }, // the scarecrow coat band; the cross-arms stay thin air
  brittle: { on: ['hit'], orbChance: 0.05, color: '#d8c890' },
  dissolve: { material: 'cloth', debrisLook: { color: '#c8b060', shape: 'scrap' } }, // THE DISSOLUTION GRAMMAR (D1): the dummy bursts — straw tatters fly and remain; the line retired
});
registerDoodadRule('war_drum', {
  overlap: 'solid', blocksMove: true, spacing: 24,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  brittle: { on: ['hit'], color: '#e8a860' },
  dissolve: { material: 'wood', motion: 'shatter', pieces: [5, 8] }, // THE DISSOLUTION GRAMMAR (D1): the drum shatters AS wood; the line retired
});
registerDoodadRule('palisade_spikes', {
  overlap: 'solid', blocksMove: true, spacing: 20,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  // The palisade painter draws an UNSPUN ±0.85r square — pin the surface to
  // match ('fixed'); pieces sit apart (the gaps ARE the gates), no run joints.
  surface: PALISADE_FACE,
});

// The fence: spiked stakes pacing a wide ring, a standard every few posts.
// Step stays generous — the gaps ARE the gates (reachability by design).
registerFormation({
  id: 'muster_fence', arrange: 'orbit', span: [120, 165], step: 52,
  params: { rings: [1, 1] },
  pieces: [
    { kind: 'palisade_spikes', radius: [10, 14], jitter: 6, rot: true },
    { kind: 'battle_standard', radius: [9, 11], every: 5, jitter: 4, rot: true },
  ],
});

// The camp's business, huddled inside: dummies that burst into straw, racks
// that clatter, a drum, a fire, fodder — struck-surface toys for the mallet
// fabric, cover for the fight that finds the place.
registerFormation({
  id: 'camp_goods', arrange: 'orbit', span: [34, 78], step: 46,
  params: { rings: [1, 2], innerFrac: 0.55 },
  pieces: [
    { kind: 'sparring_dummy', radius: [9, 12], jitter: 10, rot: true },
    { kind: 'shield_rack', radius: [11, 14], every: 3, jitter: 8, rot: true },
    { kind: 'war_drum', radius: [9, 12], every: 4, jitter: 8, rot: true },
    { kind: 'campfire', radius: [10, 12], every: 5, jitter: 6 },
    { kind: 'hay_bale', radius: [10, 13], every: 3, jitter: 10, rot: true },
  ],
});

// --- THE CISTERN COURT (the conduit pass's set dressing) ----------------------
// The old blood-plumbing of barrow country: a stone cistern holding court
// over votive basins and offering urns, and the dry runnels that once fed
// it ringing the yard. Someone built the dead a PUMP. All four kinds ride
// existing painters via params (well / fountain / potCluster / leyLine) —
// zero renderer edits, the visual-fabric contract. The basins and urns are
// brittle strike-toys (terrain that PAYS when grazed, the energist rule).
registerDoodadRule('stone_cistern', {
  overlap: 'solid', blocksMove: true, spacing: 34,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('votive_basin', {
  overlap: 'solid', blocksMove: true, spacing: 26,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  brittle: { on: ['hit'], orbChance: 0.1, color: '#8ad0c8' },
  // THE DISSOLUTION GRAMMAR (D1): the bowl cracks apart as stone and what it
  // held runs out — the wet voice on the pop; the line retired.
  dissolve: { material: 'stone', motion: 'shatter', pieces: [5, 8], voice: 'wetpop' },
});
registerDoodadRule('offering_urns', {
  overlap: 'solid', blocksMove: true, spacing: 24,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  brittle: { on: ['hit'], orbChance: 0.15, color: '#c8b088' },
  dissolve: { material: 'ceramic' }, // THE DISSOLUTION GRAMMAR (D1): the urns shatter AS clay; the keeping is the orb; the line retired
});
// The old gutter is still walkable. The terrain painter joins neighbouring seats.
registerDoodadRule('dry_runnel', { overlap: 'inert', spacing: 12 });

// The court's goods, huddled around the wellhead: the cistern anchoring
// the ring, basins and urns crowding it — brittle cover for the fight
// that finds the place.
registerFormation({
  id: 'cistern_ring', furnishClearing: true, arrange: 'orbit', span: [36, 78], step: 44,
  params: { rings: [1, 2], innerFrac: 0.5 },
  pieces: [
    // Seat the large vessels first. Urns fill the gaps between them.
    { kind: 'stone_cistern', radius: [13, 16], every: 4, jitter: 6 },
    { kind: 'votive_basin', radius: [10, 13], every: 3, jitter: 8, rot: true },
    { kind: 'offering_urns', radius: [9, 12], jitter: 10, rot: true },
  ],
});

// A single loop around the wellhead. Broken sites leave eroded ends.
registerFormation({
  id: 'runnel_ring', furnishClearing: true, arrange: 'orbit', span: [96, 132], step: 40,
  params: { rings: [1, 1] },
  pieces: [
    { kind: 'dry_runnel', radius: [16, 22], jitter: 4, rot: true },
  ],
});

// --- THE FALLEN COLOSSUS (the ruin-at-landmark-scale kit) ---------------------
// Something vast broke here long before the map had a name. The breaker
// pass's set dressing: everything with a bar breaks, given time. Four kinds,
// all existing painters in stone clothes (statue / boulder / log / slab).
registerDoodadRule('colossus_head', {
  overlap: 'solid', blocksMove: true, spacing: 34,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  surface: { hw: 1.0, hh: 1.0 }, // the solid stone under the trailing foliage
});
registerDoodadRule('colossus_fist', {
  overlap: 'solid', blocksMove: true, spacing: 28,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  rockForm: { cluster: 0.45 }, // boulder painter's default roll — knuckles block as rolled
});
registerDoodadRule('broken_column', {
  overlap: 'solid', blocksMove: true, spacing: 24,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  surface: { hw: 1.7, hh: 0.62 }, // the log painter's trunk — a fallen drum lies long
});
registerDoodadRule('ruin_plinth', {
  overlap: 'solid', blocksMove: true, spacing: 26,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  surface: { hw: 0.7, hh: 0.42 }, // the slab painter's monolith base
  brittle: { on: ['hit'], orbChance: 0.1, color: '#a8a08e' },
  dissolve: { material: 'stone' }, // THE DISSOLUTION GRAMMAR (D1): the plinth crumbles AS stone; the line retired
});

// The collapsed colonnade: column drums down a long line, a fist and the
// odd surviving plinth punctuating the fall.
registerFormation({
  id: 'colossus_wreck', arrange: 'line', span: [190, 320], step: 48,
  pieces: [
    { kind: 'broken_column', radius: [11, 16], jitter: 12, rot: true },
    { kind: 'ruin_plinth', radius: [12, 16], every: 3, jitter: 10, rot: true },
    { kind: 'colossus_fist', radius: [14, 19], every: 4, jitter: 14, rot: true },
    { kind: 'rubble', radius: [9, 13], every: 2, jitter: 18, rot: true },
  ],
});

// --- THE GLOAMWOOD SET (the haunted wood's composed dressings) --------------

// PUMPKIN ROWS: the croft's planted ranks — gourd tangles in rank and file,
// a carved lantern grinning down every fifth plot. Harvest that outlived
// its farmers.
registerFormation({
  id: 'pumpkin_rows', arrange: 'grid', span: [240, 380], step: 56,
  params: { rowGap: 60, aspect: 0.7 },
  pieces: [
    { kind: 'pumpkin_patch', radius: [12, 26], jitter: 26 },
    { kind: 'jack_o_lantern', radius: [9, 12], every: 5, jitter: 14 },
    { kind: 'hay_bale', radius: [12, 16], every: 6, jitter: 18, rot: true },
  ],
});

// THE GALLOWS COURT: gibbets ringing the drop — the wood keeps its
// sentences where everyone must pass them. Pairs with a clearing ≤ 72
// (span×innerFrac 118 ≥ clearR 72 + piece 26 + jitter 10 — the numeric
// clearing/ring contract).
registerFormation({
  id: 'gallows_court', arrange: 'orbit', span: [125, 175], step: 78,
  params: { rings: [1, 1], innerFrac: 0.95 },
  pieces: [
    { kind: 'hanging_cage', radius: [20, 26], jitter: 10, rot: true },
    { kind: 'gallows', radius: [24, 30], every: 4, jitter: 8, rot: true },
  ],
});

// THE HANGED ROAD: cages strung down a bend among dead snags — sparse by
// design; the sway does the talking.
registerFormation({
  id: 'gibbet_lane', arrange: 'meander', span: [320, 560], step: 120,
  params: { wobble: 38 },
  pieces: [
    { kind: 'hanging_cage', radius: [20, 26], jitter: 12, rot: true },
    { kind: 'dead_tree', radius: [14, 22], every: 2, jitter: 28, rot: true },
  ],
});

// --- THE NIGHT FEAST (the Court's table, found cold) -------------------------
// The kit's kinds are UNION members (engine/levelgen: rules + stamps live
// beside broken_cart's), so the arrangement here is pure composition.
// THE FEAST LANE: a halted procession — the coach where it burned, stakes
// strung down the verge, the fed-on folded where they knelt. The Court's
// story told in furniture: it stopped here, it ate, someone made it pay.
registerFormation({
  id: 'night_feast', arrange: 'meander', span: [260, 480], step: 46,
  params: { wobble: 24 },
  pieces: [
    { kind: 'feeding_stake', radius: [9, 12], jitter: 10, rot: true },
    { kind: 'drained_husk', radius: [12, 17], jitter: 22 },
    { kind: 'coach_wreck', radius: [30, 36], every: 5, jitter: 8, rot: 'chain' },
    { kind: 'bone_pile', radius: [12, 16], every: 4, jitter: 24 },
  ],
});

// THE HARP ARCADE (the Aetherial): a paced line of strung pillars — the
// colonnade the wind plays crossing the shelf. Straight and deliberate:
// built things stand in ranks even where the ground beneath them doesn't last.
registerFormation({
  id: 'harp_arcade', arrange: 'line', span: [280, 480], step: 92,
  pieces: [
    { kind: 'harp_pillar', radius: [18, 23], jitter: 6 },
    { kind: 'prayer_bell', radius: [9, 11], every: 4, jitter: 10, rot: true },
  ],
});

// THE CHOIR STATUES (the Aetherial): bowed seraphim ringing a common center
// — whatever they mourn or guard stood (or fell) in the middle. Crystals
// gleam in the gaps between them.
registerFormation({
  id: 'choir_statues', arrange: 'ring', span: [150, 230], step: 88,
  pieces: [
    { kind: 'seraph_statue', radius: [16, 22], jitter: 6, rot: 'chain' },
    { kind: 'aether_crystal', radius: [12, 16], every: 3, jitter: 14 },
  ],
});

// THE TOTEM RING (the Driftways): wind-spirit poles circling a common
// center, a vane posted between them — the drift-folk's compass rose.
registerFormation({
  id: 'totem_ring', arrange: 'ring', span: [130, 200], step: 82,
  pieces: [
    { kind: 'zephyr_totem', radius: [11, 15], jitter: 7 },
    { kind: 'gale_vane', radius: [9, 12], every: 3, jitter: 12, rot: true },
  ],
});

// THE CHIME WALK (the Driftways): a wandering line of aeolian chimes with
// lanterns pacing it — the wind's own colonnade, played not built.
registerFormation({
  id: 'chime_walk', arrange: 'meander', span: [280, 480], step: 76,
  pieces: [
    { kind: 'chime_stand', radius: [17, 21], jitter: 9 },
    { kind: 'sky_lantern', radius: [11, 14], every: 3, jitter: 12 },
  ],
});

// THE VINE MASS (the jungle): ONE organism lying across the ground — a
// serpentine chain of woven coils, every segment individually cuttable
// (vine_coil's brittle rule; bodies stop, arrows snip in passing, EYES
// cross freely). Cut anywhere and the mass yields a path while keeping its
// form everywhere else. rot:'chain' turns the pieces along the meander so
// the elongated coil painter reads as one continuous body; the tight step
// overlaps the segments. Pale blooms ride the length — the gloom's own
// marker lights.
registerFormation({
  id: 'vine_mass', arrange: 'meander', span: [200, 380], step: 30,
  // Site on a LANE-sized clearance, not the span-derived disc: a carved
  // thicket holds no open ground that big, and the pieces walk-gate anyway
  // — the chain drapes through lanes and glades, rejecting into the wall,
  // which is exactly how a draped organism should read.
  siteRadius: 46,
  params: { wobble: 26 },
  pieces: [
    { kind: 'vine_coil', radius: [15, 20], jitter: 3, rot: 'chain' },
    { kind: 'jungle_bloom', radius: [9, 12], every: 6, jitter: 16 },
  ],
});

// --- THE HALLOW COUNTRY KIT (the Gloamwood's harvest rim + estate deeps) ------
// Doodad semantics registered beside their arrangements (the kennel-yard
// contract): totems and effigies are honest solids, fence runs are thin
// collide-as-drawn bars you SHOOT OVER (sight and shot sail; feet do not),
// the manor's furniture blocks like furniture. Painters live in
// render/vis/paintersHallow.ts; every kind is an open-registry citizen.
registerDoodadRule('lantern_totem', {
  overlap: 'solid', blocksMove: true, spacing: 70, bodyScale: 0.35,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  // Struck totems burst the way lone lanterns do — the gourd's lobes fly, the
  // light dies with the body, the loot is the spill (THE DISSOLUTION GRAMMAR D1).
  brittle: { on: ['hit'], orbChance: 0.3, color: '#ffb44a' },
  dissolve: { material: 'pod', debrisLook: { color: '#d8722a' } },
});
registerDoodadRule('wicker_effigy', {
  overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 130, bodyScale: 0.4,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('rail_fence', {
  overlap: 'solid', blocksMove: true, spacing: 8,
  surface: { hw: 1.0, hh: 0.22 },
  forbidOn: ['water', 'lava', 'chasm'],
});
registerDoodadRule('iron_fence', {
  overlap: 'solid', blocksMove: true, spacing: 6,
  surface: { hw: 1.0, hh: 0.18 },
  forbidOn: ['water', 'lava', 'chasm'],
});
// The lych gate is a WALK-UNDER arch: the way through the fence line — feet
// pass beneath the saddle roof, so the gate is inert on purpose.
registerDoodadRule('lych_gate', { overlap: 'inert', spacing: 220 });
registerStamp('lych_gate', stampSingle('lych_gate', [22, 28]));
// The country's SIDEZONE MOUTHS (their SidezoneDefs live in data/sidezones.ts;
// the rules live HERE so the generation graph — clusters, plans, the QA
// sweep — knows the kinds without importing the sidezone registry):
// the family plot's pale door down into the ossuary, and the manor's
// stairs between its minted floors.
registerDoodadRule('mausoleum_door', { overlap: 'trigger', spacing: 500 });
registerDoodadRule('manor_stair', { overlap: 'trigger', spacing: 20 });
registerDoodadRule('attic_stair', { overlap: 'trigger', spacing: 20 });
registerDoodadRule('dead_topiary', {
  overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 60,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('gourd_pile', { overlap: 'inert', spacing: 44 });
// The manor's rooms: sheeted masses and laid tables collide as drawn
// (structure-grid aligned), portraits and the stopped clock stand thin.
registerDoodadRule('dust_sheet', {
  overlap: 'solid', blocksMove: true, spacing: 34,
  surface: { hw: 0.9, hh: 0.68, orient: 'fixed' },
});
registerDoodadRule('candelabra', { overlap: 'solid', blocksMove: true, spacing: 26 });
registerDoodadRule('standing_portrait', {
  overlap: 'solid', blocksMove: true, spacing: 26,
  surface: { hw: 0.75, hh: 0.3, orient: 'fixed' },
});
registerDoodadRule('banquet_table', {
  overlap: 'solid', blocksMove: true, spacing: 60,
  surface: { hw: 1.0, hh: 0.36, orient: 'fixed' },
});
registerDoodadRule('grandfather_clock', {
  overlap: 'solid', blocksMove: true, spacing: 30,
  surface: { hw: 0.5, hh: 0.9, orient: 'fixed' },
});
registerDoodadRule('manor_mirror', {
  overlap: 'solid', blocksMove: true, spacing: 30,
  surface: { hw: 0.55, hh: 0.42, orient: 'fixed' },
});
registerStamp('lantern_totem', stampSingle('lantern_totem', [12, 16]));
registerStamp('wicker_effigy', stampSingle('wicker_effigy', [22, 30]));
// --- THE VACANT'S YARD KIT (the possession seam, engine/possess.ts): the
// ground the empty kin drift over — cold effigies and shells slumped on
// stakes (visuals in data/doodadVisuals.ts, existing painters re-dressed).
registerDoodadRule('still_effigy', {
  overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 120, bodyScale: 0.4,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerDoodadRule('slumped_shell', {
  overlap: 'solid', blocksMove: true, spacing: 40, bodyScale: 0.35,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
  brittle: { on: ['hit'], color: '#7a7290' },
  dissolve: { material: 'cloth', motion: 'crumble', cut: 'strata', debrisLook: { color: '#5a5470', shape: 'scrap' } }, // THE DISSOLUTION GRAMMAR (D1): the shell FOLDS — strata slump, tatters remain; the line retired
});
registerStamp('still_effigy', stampSingle('still_effigy', [20, 26]));
registerStamp('slumped_shell', stampSingle('slumped_shell', [12, 15]));
registerStamp('gourd_pile', stampSingle('gourd_pile', [12, 18]));
registerStamp('dead_topiary', stampSingle('dead_topiary', [16, 24]));
registerStamp('dust_sheet', stampSingle('dust_sheet', [14, 20]));
registerStamp('candelabra', stampSingle('candelabra', [8, 11]));
registerStamp('standing_portrait', stampSingle('standing_portrait', [11, 15]));
registerStamp('manor_mirror', stampSingle('manor_mirror', [11, 14]));

// A FENCE LINE: a split-rail run down an old field edge — patches sprawl
// along it, and somebody keeps a lantern lit at the stile.
registerFormation({
  id: 'fence_line', arrange: 'line', span: [300, 560], step: 46,
  pieces: [
    { kind: 'rail_fence', radius: [20, 26], jitter: 3, rot: 'chain' },
    { kind: 'pumpkin_patch', radius: [14, 20], every: 4, jitter: 34 },
    { kind: 'jack_o_lantern', radius: [9, 12], every: 6, jitter: 22 },
  ],
});

// A SCARECROW ROW: the watch the fields kept — crosses pacing a furrow
// line, bales and gourds between. Some of the watchers are not furniture.
registerFormation({
  id: 'scarecrow_row', arrange: 'line', span: [280, 520], step: 66,
  pieces: [
    { kind: 'scarecrow', radius: [12, 16], jitter: 10, rot: true },
    { kind: 'pumpkin_patch', radius: [14, 20], every: 2, jitter: 30 },
    { kind: 'hay_bale', radius: [12, 16], every: 3, jitter: 26, rot: true },
  ],
});

// A LANTERN PROCESSION: carved totems wandering off toward the wood —
// whoever carves them walks this way at dusk, and the lights mark the walk.
registerFormation({
  id: 'lantern_procession', arrange: 'meander', span: [340, 620], step: 60,
  params: { wobble: 28 },
  pieces: [
    { kind: 'lantern_totem', radius: [13, 17], jitter: 8, rot: true },
    { kind: 'jack_o_lantern', radius: [9, 12], every: 2, jitter: 18 },
    { kind: 'gourd_pile', radius: [11, 15], every: 3, jitter: 26 },
  ],
});

// AN IRON BOUNDARY: the estate's wrought fence marching its old property
// line, lamps at the piers, the topiary beasts inside the wire.
registerFormation({
  id: 'iron_boundary', arrange: 'line', params: { eastWest: true }, span: [320, 580], step: 44,
  pieces: [
    { kind: 'iron_fence', radius: [20, 26], jitter: 2 },
    { kind: 'lantern_post', radius: [9, 12], every: 5, jitter: 6 },
    { kind: 'dead_topiary', radius: [15, 21], every: 6, jitter: 34, rot: true },
  ],
});

// A TOPIARY WALK: the garden path nobody prunes now — clipped beasts and
// pale statuary pacing a lane, a lamp where the walk turns.
registerFormation({
  id: 'topiary_walk', arrange: 'line', span: [260, 460], step: 62,
  pieces: [
    { kind: 'dead_topiary', radius: [16, 24], jitter: 12, rot: true },
    { kind: 'weathered_statue', radius: [12, 16], every: 3, jitter: 16, rot: true },
    { kind: 'lantern_post', radius: [9, 12], every: 4, jitter: 12 },
  ],
});

// =============================================================================
// THE VESPERLANDS (aether_vesper) — the cosmos country's furniture semantics,
// registered beside the gen graph like every open-registry kit (the gloamwood
// precedent: kinds are open strings, rules live where genqa loads them).
// Every painter is an existing one re-dressed (doodadVisuals.ts).
// =============================================================================
registerDoodadRule('spire_of_evening', {
  overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 300,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
// The veiled way's mouth-mark: knee-high, walk-through-able clutter — a hint,
// never an obstacle (kicking the cairn over is not how you find the bridge).
// walkOnly keeps GATED lays (the star_procession's punctuation) off the open
// sky — a stone stack is a stand, not a float; voidOk stays as insurance for
// the layout's own authored mouth-marks (direct pushes answer to no gate,
// and the ground-required sweep must never eat a veiled way's only hint).
registerDoodadRule('star_cairn', { overlap: 'inert', spacing: 30, voidOk: true, walkOnly: true });
registerDoodadRule('moonwell', {
  overlap: 'solid', blocksMove: true, spacing: 130,
  effect: { id: 'status_wash', statusId: 'moonlit', interval: 0.9, radius: 52, chance: 1, power: 2.5 },
});
registerDoodadRule('sundial_gnomon', { overlap: 'solid', blocksMove: true, spacing: 110 });
registerDoodadRule('orrery_stand', { overlap: 'solid', blocksMove: true, spacing: 90 });
registerDoodadRule('comet_shard', {
  overlap: 'solid', spacing: 64, brittle: { on: ['hit'] },
  dissolve: { material: 'crystal', debrisLook: { color: '#ffe0b8' } }, // THE ROW LAW: the fallen star shatters into warm facets
});
registerDoodadRule('nightbloom_tuft', { overlap: 'ground', spacing: 34 });
// Tethered star-paper over the gaps — the one dressing allowed off standing
// cloud (the sky_lantern precedent: a float, not a stand).
registerDoodadRule('star_lantern', { overlap: 'ground', spacing: 56, voidOk: true });

// A STAR PROCESSION: star-paper strung along a walk — the vesper roads'
// habit of explaining themselves at night. (Not 'lantern_procession' —
// that id is gloamwood's carved-gourd walk; sharing it would shadow it.)
registerFormation({
  id: 'star_procession', arrange: 'line', span: [240, 420], step: 58,
  // siteWalk: the head anchors on an isle/causeway (the country is mostly
  // open sky) — the paper may then run out over the gap (star_lantern is the
  // sanctioned float), while the cairns keep to the ground (walkOnly).
  // siteRadius stays HEAD-sized (not span-derived): the isles' interiors are
  // ribboned with reserved causeway arteries, and a span-scale clearance
  // probe finds no seat there — the head only needs its own footing, and a
  // walk near the roads is the point (they're what the lanterns explain).
  siteWalk: true, siteRadius: 60,
  pieces: [
    { kind: 'star_lantern', radius: [8, 11], jitter: 10 },
    { kind: 'star_cairn', radius: [7, 9], every: 4, jitter: 14 },
  ],
});

// AN OBSERVATORY RING: orreries and dials around a well of moonlight — the
// country's scholars left their instruments mid-question.
registerFormation({
  id: 'observatory_ring', arrange: 'ring', span: [60, 110], step: 44,
  // siteWalk: the ring centers on an isle — every piece is solid (walk-gated),
  // so a blind sky-site would lay NOTHING; arcs that overhang the void still
  // drop their pieces, which is the look ("instruments left mid-question").
  // Span is ISLE-scale (the isles roll r 150-230 with reserved artery spines
  // through their middles): a wider ring sheds nearly every instrument to the
  // walk gate. siteRadius likewise eases below the around-arranger default so
  // the center can seat between the arteries; pieces gate themselves.
  siteWalk: true, siteRadius: 70,
  pieces: [
    { kind: 'orrery_stand', radius: [11, 14], jitter: 8, rot: true },
    { kind: 'sundial_gnomon', radius: [10, 13], every: 3, jitter: 10, rot: true },
    { kind: 'moonwell', radius: [14, 18], every: 4, jitter: 6 },
  ],
});

// =========================== THE ANATOMY WAYSIDE =============================
// Ground-truth for the anatomy gamut's kin (rules + stamps beside the kinds,
// the open registerDoodadRule seam — no levelgen edit): the shore's shell
// middens where the whelks grind their salvage, the carven court's roadside
// idols, and the wrecked howdah rigs the beastkin leave where a siege-mount
// fell. Each is ONE visuals row on a proven painter + one rule + one stamp;
// tilesets opt in with a layout line.
registerDoodadRule('whelk_midden', {
  overlap: 'ground', spacing: 40, walkOnly: true,
  forbidOn: ['water', 'lava', 'chasm'],
});
registerStamp('whelk_midden', stampSingle('whelk_midden', [14, 22]));
registerDoodadRule('harvest_idol', {
  overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 90,
  bodyScale: 0.5, sightShadow: { minR: 10, mul: 0.5 },
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerStamp('harvest_idol', stampSingle('harvest_idol', [13, 17]));
registerDoodadRule('howdah_wreck', {
  overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 110,
  surface: { hw: 1.05, hh: 0.7, orient: 'rot' },
  forbidOn: ['water', 'lava', 'chasm'],
});
registerStamp('howdah_wreck', stampSingle('howdah_wreck', [20, 26]));
// The Risen Host's wayside: the censer-stand a procession set down and never
// took up again (the harvest_idol's shape — a slight solid stand), and the
// bone-lash's shed links raked flat where a whip re-grew its chain.
registerDoodadRule('guttered_thurible', {
  overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 90,
  bodyScale: 0.5,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});
registerStamp('guttered_thurible', stampSingle('guttered_thurible', [10, 14]));
registerDoodadRule('marrow_moult', {
  overlap: 'ground', spacing: 40, walkOnly: true,
  forbidOn: ['water', 'lava', 'chasm'],
});
registerStamp('marrow_moult', stampSingle('marrow_moult', [12, 18]));
// The wilds' wayside: the ettin's gnaw-heap (walk-through litter — a larder,
// never an obstacle), and the Glut's spent birthing caul, farrowed flat.
registerDoodadRule('gnaw_midden', {
  overlap: 'ground', spacing: 44, walkOnly: true,
  forbidOn: ['water', 'lava', 'chasm'],
});
registerStamp('gnaw_midden', stampSingle('gnaw_midden', [13, 18]));
registerDoodadRule('farrow_caul', {
  overlap: 'ground', spacing: 44,
  forbidOn: ['water', 'lava', 'chasm'],
});
registerStamp('farrow_caul', stampSingle('farrow_caul', [12, 16]));

/** THE WAYSIDE LEDGER — anatomy-gamut kin → their home-ground dress kind.
 *  The declaration IS the coverage contract: probe_anatomy's DRESS CENSUS
 *  walks these pairs and demands each dress kind (a) resolves visuals →
 *  registered painter, (b) carries a rule + stamp, and (c) is referenced by
 *  at least one tileset the kin can actually roll in (a direct spawn seat on
 *  any face, or a biome whose patron faction fields the kin). Declare the
 *  row WITH the kit — an undeclared kit is invisible to the gate; a declared,
 *  unplaced one stops the build (the howdah_wreck orphan, never again). */
export const ANATOMY_DRESS: Record<string, string> = {
  pavise_crab: 'whelk_midden',
  effigy_porter: 'harvest_idol',
  siegeback_aurochs: 'howdah_wreck',
  thurible_bearer: 'guttered_thurible',
  marrow_whip: 'marrow_moult',
  twinmaw_ettin: 'gnaw_midden',
  vat_sow: 'farrow_caul',
};

// ============================ THE FLESH GRAMMAR ==============================
// The flesh country's kit, COMPOSED — its first formations. The country's
// pool kinds (blood_pool / chyme_pool / weep_spring) never ride one ON
// PURPOSE: they are REGION LIQUIDS (regions.ts rows carrying stand-in
// gameplay — the vasovagal blood, the digesting bile), and that region truth
// rasterizes only at their own blob stamps, so a formation-planted pool
// would wear a pool's face over dry ground. (Dry pour WASHES — cinder, sand,
// snowdrift — ride formations today; the line is the region contract, not
// the pour field.) Brittle kit pieces (gas_polyp, ocular_knot, eye_stalk)
// ride freely — their pops are the KIND's own rule contract (the caul_sac
// precedent), so a formation-planted polyp belches exactly like a scattered
// one.

// A VESSEL BRAID: arteries plaiting down the gallery the way they grew —
// paired strands crossing on a slow wavelength, thrombi clotted where the
// weave knots, one strand's ground lacework running beneath. The Sanguine's
// severed mains, arranged instead of scattered.
registerFormation({
  id: 'vessel_braid', arrange: 'braid', span: [320, 560], step: 44,
  params: { strands: 2, weave: 28, wavelength: 260 },
  pieces: [
    { kind: 'artery_stalk', radius: [10, 15], jitter: 8, rot: true },
    { kind: 'clot_mound', radius: [14, 22], every: 3, jitter: 18, rot: true },
    { kind: 'vein_cluster', radius: [18, 28], every: 2, jitter: 22 },
  ],
});

// A KNUCKLE MARCH: the tract clenching in file — haustral folds pacing a
// slow peristaltic wander, the absorptive carpet between them, polyps queued
// along the way.
registerFormation({
  id: 'knuckle_march', arrange: 'meander', span: [340, 600], step: 56,
  params: { wobble: 30 },
  pieces: [
    { kind: 'gut_knuckle', radius: [18, 30], jitter: 6, rot: true },
    { kind: 'villus_bed', radius: [20, 34], every: 2, jitter: 26 },
    { kind: 'gas_polyp', radius: [10, 14], every: 3, jitter: 20, rot: true },
  ],
});

// A WATCHING GALLERY: the regard hung in an arc — wall-knots and tracking
// stalks curving a gallery of eyes around whatever walks the chord, lashes
// fringing the floor beneath. Every eye in it is POPPABLE (the stalk's own
// brittle row landed with this formation): burst the gallery blind, press
// close to shut it, or be beheld.
registerFormation({
  id: 'watching_gallery', arrange: 'arc', span: [120, 200], step: 46,
  params: { sweep: 0.45 },
  pieces: [
    { kind: 'ocular_knot', radius: [13, 20], jitter: 10, rot: true },
    { kind: 'eye_stalk', radius: [11, 17], every: 2, jitter: 14, rot: true },
    { kind: 'lash_bed', radius: [18, 30], every: 2, jitter: 24 },
  ],
});

// A CLOT BANK: the spill gone old, in court — mounds banked in a broken
// ring (the pine_stand shape, in meat), the vessels that fed them still
// paying out between, pods grown fat on the supply line.
registerFormation({
  id: 'clot_bank', arrange: 'orbit', span: [130, 210], step: 50,
  params: { rings: [1, 2], innerFrac: 0.55 },
  pieces: [
    { kind: 'clot_mound', radius: [15, 26], jitter: 16, rot: true },
    { kind: 'artery_stalk', radius: [10, 14], every: 2, jitter: 20, rot: true },
    { kind: 'gas_polyp', radius: [10, 13], every: 4, jitter: 18, rot: true },
  ],
});

// ======================= THE CRYSTAL RESPLENDENCE KIT ========================
// The shard country's coating + signature grammar (the crystal commission):
// (1) THE CRYSTALLINE HEM — the Fields' grass-coated edges answered in glass:
//     a `rim` generation field (constant-px edge band, the strata vocabulary)
//     under a walk-through crystalline sward kind, `shardgrass`;
// (2) THE SHARD BED — one reusable "crystal clustering" set-piece (the
//     ClusterDef lives in data/clusters.ts) re-exposed as a plain STAMP KIND
//     so every grammar that speaks only kind+count — meld rows above all —
//     lays the same bed a tileset rolls (the boulder_field precedent);
// (3) THE RIVEN GEODE — the country's signature artifice: the land IS a geode
//     field, and the greatest one has split open. A walk-in vault ringed in
//     singing glass teeth (crystal_spire: see and shoot THROUGH the wall,
//     never past it on foot — the treasure glitters in plain view), entered
//     by one crack, floored with the lode (brittle veins + geodes: the mine
//     that pays the striker), and slept in by the country's own shellbacks.
// Kinds are open strings (the vesperlands precedent); the sward's blob stamp
// rides beside 'grass' in levelgen's blob family (stampBlob is deliberately
// internal); painters in doodadVisuals.ts (`=== THE CRYSTAL RESPLENDENCE`).
import {
  registerGenField, registerLandmark, registerLandmarkBuilder,
  stamp as stampRow,
} from '../engine/levelgen';
import { Mask, disc } from '../engine/genkit';
import { vec as v2 } from '../core/math';

/** 1 flush against the arena's nearest edge → 0 at `reach` px inland
 *  (default 260): the HEM vocabulary — `{field:'rim', min:0.05}` is an edge
 *  coating band, `min:0.5` hugs its outer half. CONSTANT-PX by design
 *  (distance to the nearest side), where 'radial' is rect-PROPORTIONAL — a
 *  long zone hems evenly instead of growing a fat short-axis verge. */
registerGenField('rim', (ctx, params) => {
  const reach = typeof params.reach === 'number' ? params.reach : 260;
  const w = ctx.arena.w, h = ctx.arena.h;
  return (x, y) => Math.max(0, 1 - Math.min(x, w - x, y, h - y) / Math.max(1, reach));
});

// THE SHARDGRASS — the coating itself: a sward of shin-high crystal
// spikelets, walk-through like the meadow grass it answers. walkOnly keeps
// the sward off wall mass in grid faces; the forbid list is the crystal
// family's own (glass doesn't float, soak, or burn — and no `fuel`: this
// grass carries no kindling). Blob patches merge freely (no spacing), so
// the hem reads as a COAT, not confetti.
registerDoodadRule('shardgrass', {
  overlap: 'ground', walkOnly: true,
  forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
});

// THE SHARD BED as a plain stamp kind: one row = one composed bed. The
// nested spec inherits the caller's WHERE band (stamp()'s transient
// fieldGate discipline), so a rim-banded or meld-banded bed keeps to its
// band; every piece still answers its own placement rule.
registerStamp('shard_bed', (ctx) =>
  stampRow(ctx, { kind: 'cluster', cluster: 'shard_bed', count: [1, 1] }));

// THE GEODE RING — the riven geode's shell, a builder in the windlass_ring
// idiom (registered from data, no engine edits). Glass teeth knitted on a
// ring (raw pushes, the fence_ring law: a wall is allowed to knit), one
// crack for a door with two jamb teeth flanking it, the stone matrix
// shouldering the outside, and the lode floor inside off `inner` rows (the
// pit builder's dressing grammar). Teeth are crystal_spire bodies: their own
// kind rule (blocksMove, shot- and sight-transparent, resonance toll) is the
// whole vault's argument — you SEE the hoard through the wall, you walk the
// ring to the crack, and every careless swing against the teeth SINGS.
registerLandmarkBuilder('geode_ring', (b) => {
  const { rng, r, ctx } = b;
  const cx = b.center.x, cy = b.center.y;
  const ringR = r * (b.param('ringFrac', 0.76) as number);
  const gapAt = rng.range(0, Math.PI * 2);
  const gapHalf = b.param('gapArc', 0.42) as number;
  const toothR = b.param('toothRadius', [13, 21]) as [number, number];
  // The teeth — jittered radii and ring wobble so the shell reads GROWN.
  const step = ((toothR[0] + toothR[1]) / 2) * 2.05;
  const n = Math.max(10, Math.round((Math.PI * 2 * ringR) / step));
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + rng.range(-0.05, 0.05);
    const da = Math.abs(Math.atan2(Math.sin(ang - gapAt), Math.cos(ang - gapAt)));
    if (da < gapHalf) continue; // the crack stays open
    const rr = ringR + rng.range(-9, 9);
    ctx.doodads.push({
      pos: v2(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr),
      radius: rng.range(toothR[0], toothR[1]), kind: 'crystal_spire', rot: ang + Math.PI / 2,
    });
  }
  // The jambs — the crack's two great shoulder teeth (the door reads).
  for (const s of [-1, 1]) {
    const ang = gapAt + s * (gapHalf + 0.1);
    ctx.doodads.push({
      pos: v2(cx + Math.cos(ang) * ringR, cy + Math.sin(ang) * ringR),
      radius: rng.range(22, 26), kind: 'crystal_spire', rot: ang + Math.PI / 2,
    });
  }
  // The stone matrix — the shell the lode grew inside, shouldering the
  // glass from outside (and, in the shard country, host mass for veins).
  for (let i = 0, k = Math.round(n * 0.45); i < k; i++) {
    const ang = rng.range(0, Math.PI * 2);
    const da = Math.abs(Math.atan2(Math.sin(ang - gapAt), Math.cos(ang - gapAt)));
    if (da < gapHalf + 0.16) continue; // never crowd the door
    const rr = ringR + rng.range(26, 44);
    ctx.doodads.push({
      pos: v2(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr),
      radius: rng.range(16, 26), kind: 'rock', rot: rng.range(0, Math.PI * 2),
    });
  }
  // The lode floor — what the vault is FOR (rows, the pit dressing idiom).
  const inner = b.param('inner', [] as { kind: string; count: [number, number]; radius: [number, number] }[]);
  for (const row of inner) {
    for (let i = 0, k = rng.int(row.count[0], row.count[1]); i < k; i++) {
      const a = rng.range(0, Math.PI * 2), d = rng.range(0, ringR * 0.6);
      ctx.doodads.push({
        pos: v2(cx + Math.cos(a) * d, cy + Math.sin(a) * d),
        radius: rng.range(row.radius[0], row.radius[1]), kind: row.kind, rot: rng.range(0, Math.PI * 2),
      });
    }
  }
  const floor = Mask.forRect(b.rect.x, b.rect.y, b.rect.w, b.rect.h);
  disc(floor, cx, cy, ringR * 0.78);
  b.interior = floor;
});

// THE RIVEN GEODE — the signature landmark the crystal tileset rolls. The
// lode floor is the ONE place the country concentrates its brittle wealth
// (veins crack loose gems by their own kind rule — the vault is a mine),
// and the sleepers are the tileset's own kin, armed as a visible ambush
// (the giant's-cairn law: the treasure room wakes when robbed).
registerLandmark({
  id: 'riven_geode', builder: 'geode_ring', size: [240, 320],
  clearSite: true, poi: true, mustReach: true,
  params: {
    inner: [
      { kind: 'crystal_vein', count: [3, 5], radius: [12, 14] },
      { kind: 'geode_shell', count: [2, 3], radius: [14, 19] },
      { kind: 'shardgrass', count: [3, 5], radius: [16, 26] },
      { kind: 'crystal_cluster', count: [1, 2], radius: [13, 17] },
    ],
  },
  spawns: {
    table: [
      { id: 'geode_shellback', weight: 2 },
      { id: 'prism_creeper', weight: 2 },
      { id: 'resonant_shardling', weight: 3 },
    ],
    count: [3, 5], where: 'interior',
    ambush: { radius: 160, visible: true, pack: 300 }, // the sleepers STIR when sprung (THE EMERGENCE GRAMMAR) — the caption retired
  },
});

// ======================= THE MARINE FACES, WAVE TWO ==========================
// The deep sea's hazard kit (deepsea tileset variants 'vent field' + 'chasm
// shelf' — data/tilesets.ts; looks in doodadVisuals.ts under the same
// banner). Every consequence rides a standing fabric, faction-blind at the
// payout: the smoker's eruption crowns are hitAll zones (the lava_orb
// volley — the ONE handler lava_vent taught), the polyp's exhaled murk is a
// hazard cloud (hitAll by construction), and the needle bank collects any
// body ARRIVING at push-speed, whoever launched it (the gore_stakes law).
// Baiting is the whole design: what the field does to you it does to them.

// THE BLACK SMOKER — a basalt chimney venting on its own clock: the
// rule-level effect row (the haven_stone idiom) arms every stamped instance
// with a randomized first cooldown, and the volley crowns AROUND the stack
// (ringRadius), never across the zone. Numbers run gentler than the surface
// lava_vent on purpose — everyone in a deepsea arena is SWIMMING, and a
// dodge window priced for running feet would be a lie down here.
registerDoodadRule('black_smoker', {
  overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 140,
  forbidOn: ['chasm'],
  habitat: { near: ['water', 'tide_pool', 'brine_sink'] },
  effect: {
    id: 'lava_orb', interval: 5.2, radius: 130,
    count: 5, ringRadius: 130, jitter: 34, stagger: 0.14, blast: 74,
    chance: 0.6, power: 0,
  },
});

// THE SCALD POLYP — a pressure bladder in chemosynthetic pallor (the
// gas_polyp grammar, sea-dressed): pops to any landed strike or a near
// press, exhaling a boiling murk that lingers where it burst. Swim the
// bank with a pack on your tail and the pops bloom into THEIR faces.
registerDoodadRule('scald_polyp', {
  overlap: 'inert', spacing: 30,
  forbidOn: ['chasm'],
  habitat: { near: ['water', 'tide_pool', 'brine_sink'] },
  brittle: {
    on: ['hit', 'near'], reach: 30, color: '#8fd8c8',
    fume: { radius: 74, linger: 2.8, dmgMult: 0.75, color: '#8fd8c8', fx: 'sporeburst' },
  },
  dissolve: { material: 'pod', debrisLook: { color: '#6e7a66' } }, // THE DISSOLUTION GRAMMAR (D1): the polyp bursts as lobes; the murk as ever; the line retired
});

// THE NEEDLE CORAL — the shelf's launch collector: walk-through on purpose
// (the lane between the needles is the duel's geometry), but any body
// arriving at push-speed — a Heave, a bowling-lane plow, a mauler's toss —
// is shredded and left bleeding. minSpeed 520 is THE calibrated line above
// every ordinary combat knockback's brief peak (the gore_stakes contract);
// the sea spares nobody, so herding the pack through the bank pays.
registerDoodadRule('needle_coral', {
  overlap: 'trigger', spacing: 90,
  forbidOn: ['chasm'],
  habitat: { near: ['water', 'tide_pool', 'brine_sink'] },
  contact: {
    minSpeed: 520,
    hit: { base: 8, perLevel: 1.0, type: 'physical' },
    status: { id: 'bleed', chance: 0.7 },
    icdSec: 0.5,
  },
});

// The kit's scatter stamps (a rule is placement LAW, never a placer — bare
// tileset rows need these; formation pieces place themselves). Bands are
// the defaults the deepsea rows override.
registerStamp('black_smoker', stampSingle('black_smoker', [20, 30]));
registerStamp('scald_polyp', stampSingle('scald_polyp', [10, 15]));
registerStamp('needle_coral', stampSingle('needle_coral', [14, 22]));

// A SMOKER RANK: chimneys strung down the fissure they grew along, polyps
// fattened on the mineral wash between — the vent field's composed read
// (the boulder_train shape, in basalt and steam).
registerFormation({
  id: 'smoker_rank', arrange: 'meander', span: [340, 620], step: 64,
  params: { wobble: 30 },
  pieces: [
    // every 2: chimneys pace ~130px apart along the line — eruption crowns
    // (ring 130) CHAIN down the fissure without stacking whole, and a rank
    // tops out near the ring radius instead of a wall of fire. Polyps share
    // the chimney anchors (jitter beds them at the stacks' feet — fattened
    // on the mineral wash); the rock breaks parity on the third.
    { kind: 'black_smoker', radius: [18, 28], every: 2, jitter: 14 },
    { kind: 'scald_polyp', radius: [10, 14], every: 2, jitter: 26 },
    { kind: 'sea_rock', radius: [18, 30], every: 3, jitter: 24, rot: true },
  ],
});
