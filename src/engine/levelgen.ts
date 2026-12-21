// ---------------------------------------------------------------------------
// Level generation — set-piece stamps composed into a layout.
//
// The terrain vocabulary is DOODADS: circles with a kind that decides how
// the engine treats them.
//
//   rock    blocks movement and projectiles (a boulder / tree)
//   cliff   same blocking, but stamped in woven runs that read as walls
//   mud     blocks nothing; actors wading through it move slowly
//   chasm   blocks movement but NOT projectiles — you can shoot across
//   bridge  negates chasm beneath it: the walkable span over the gap
//
// Stamps are the set pieces: a rock cluster, a winding cliff run, a mud
// patch, a chasm lake, a RAVINE that cuts across the map with bridges
// spanning it, and a ruin ring whose center is returned as a point of
// interest (spawner objects and gem caches nest there).
//
// Everything draws from one Rng, so a layout is one seed.
// ---------------------------------------------------------------------------

import type { Actor } from './actor';
import { dist, vec, type Vec2 } from '../core/math';
import { shapeBoundR, shapeAabbHalf, shapeDistance, type HitShape } from './shapes';
import type { TrackSpec, TrackPayload } from './tracks';
import type { TrapworkSpec } from './trapworks';
import type { GeyserSpec } from './geysers'; // authoredVents — the geyser fabric's authoring seam
import type { DebrisLook, DissolveSpec } from './dissolve'; // THE DISSOLUTION GRAMMAR — DoodadRule.dissolve (the break motion row) + Doodad.litterLook (the debris face)
import { rockSurfaceOf, type RockFormSpec } from './rockForms';
import type { AmbushSpec } from './actor';
import type { PostSpec } from './brain'; // THE SPAWN SEAT's duty post (the authored-map fabric)
import { Rng } from '../core/rng';
import type { ExitRoadSpec, PackTableEntry, StampIgnoreRule, StampRuleOverride, StampSpec, WhereSpec, ZoneDef } from '../data/zones';
import { STRUCTURES, legendCell, type CellSpec, type StructureDef } from '../data/structures';
import { hollowShapeOf } from '../data/hollows';
import { ANNEX_CFG, annexKindDef } from '../data/annexes';
import { MONSTERS } from '../data/monsters';
import { presenceTable } from './presence';
import { settlementPlan, wallJoins, type BuildingKit, type WallJoin } from './settlementPlan';
import { runStructureGen } from './structureGen';
// Type-only: veil.ts value-imports this module (rules/Doodad); the type flows
// back erased, so there is no runtime cycle.
import type { VeilSpec } from './veil';
// Type-only for the same reason: interiorGen value-imports this module and
// registers its trap pass through registerTrapPass at eval — the dial/geometry
// types flow back erased.
import type { TrapGenSpec, TrapGeo } from './interiorGen';
import type { DamageType, Modifier } from './stats';
import type { WalkField } from '../world/walk';
import { inheritNativeGridPaintReceipt,withoutNativeGridPaintReceipt,GridWalkField } from '../world/gridWalk';
import { boundsOf, gridSpanOf, insideBounds, type BoundsPiece, type ZoneShape } from '../world/shape';
import { regionKind } from '../world/regions';
import { isFieldPixel } from '../world/fieldRegion';
// Safe despite genkit importing our types: those are `import type` edges,
// erased at runtime — no actual module cycle exists.
import { Mask, GEN_CELL, disc, radial, bearingNoise, paintLiquid, valueNoise2, wanderPath } from './genkit';
import { blendDither, compileBlendField } from './blend';
import { closeRecipeGround, recoverRecipeGround } from './nativeRecipeGround';
import {
  RequiredStructureSeatError, requireStructure, completeRequiredStructure, verifyRequiredStructures,
  closeRequiredStructures, nativeStructureCursor, nativeStructureGeneration, nativeStructureRoll,
  endNativeStructureRoll, nativeStructureAttempt, nativeStructureContext, nativeStructureReturned,
  type NativeStructureAttempt,
} from './nativeStructureProof';
export { beginNativeRequiredStructureReceipt } from './nativeStructureProof';

export type KnownDoodadKind =
  | 'rock' | 'cliff' | 'chasm' | 'bridge' | 'wall'
  // Ground overlays: walkable, but standing in them applies a terrain
  // status (see World.updateTerrainEffects). Mud mires, swamps trudge,
  // bogs poison on entry, water slows by depth, ice steals your traction.
  | 'mud' | 'swamp' | 'bog' | 'water' | 'ice'
  // Flora & furnishing
  | 'tree'      // blocks movement and shots — a rock wearing a canopy
  | 'brush'     // walkable cover: standing in it CONCEALS you
  | 'grass'     // pure decoration — tufts and splotches
  | 'hedgerow'  // pure decoration: the Field's soft boundary fringe (straddles the tallgrass rim)
  | 'campfire'  // pure decoration — a flickering warm light
  | 'road'      // ground overlay: a walkable gravel path — a mild move-speed boost (no status)
  // Biome-expansion terrain (batch 6)
  | 'sand'      // ground overlay: wind-blown grit that slows like mud
  | 'heat_shimmer' // ground overlay: wavering desert air — the scorch bar's fast feed lane (World.updateScorch)
  // (fog_bank RETIRED: volumetric fog is the LIVING fog fabric now — roaming
  //  banks on ZoneTheme.fog, engine/fog.ts — not a stamped doodad.)
  // The doodad kingdom (round 4): biome furniture with playstyle edges.
  | 'dead_tree' // bare snag — solid, no canopy (swamps, wastes, battlefields)
  | 'stump'     // cut bole — blocks feet, NOT shots (logging sites, fell groves)
  | 'log'       // fallen trunk — low cover, blocks feet only
  | 'flowers'   // meadow color drifts — pure decoration
  | 'reeds'     // water-edge blades — CONCEALS like brush (ambush margins)
  | 'cactus'    // desert solid — swollen lobes and spines
  | 'dune_crest' // the marching ridge's comb — pure terrain art laid along dunefield rails
  | 'salt_pillar' // the glasspan's forest: a squat wind-eroded salt column
  | 'glass_shard' // lightning-fused pane heaved from the pan — brittle, sings apart
  | 'bone_arch'  // a colossus rib breaking the sand — the bonepan's architecture
  | 'sun_awning' // a traveler's cloth fly on poles — walk-under SHADE (the heat's mercy)
  | 'vault_gate' // stairs under a half-swallowed lintel — DOWN into the buried vault (sidezone)
  | 'sepulcher_gate' // a gilt-doored tomb stair between flanking plinths — DOWN into the Sepulcher Sands (sidezone)
  // THE UNSEALING's tomb-site furniture (runtime-placed by the engine bridge,
  // never a layout row): the Regent's sealed/open door + its talisman braziers.
  | 'regent_door' | 'regent_door_open'
  | 'regent_brazier' | 'regent_brazier_lit'
  // THE MIRAGE KIT — the desert's lie: distant promises that scatter into
  // hot air when approached (brittle 'near' pops them; one sometimes objects)
  | 'mirage_oasis'   // water and palms that were never there
  | 'mirage_bastion' // a walled refuge on the horizon — walls of heat
  | 'mirage_caravan' // a laden train at rest… until you hail it
  | 'web'       // sticky sheet — slows like mire (spider country)
  | 'geyser'    // scalding vent mouth — steams and glows (marsh/tundra)
  | 'beat_vent' // THE TIMED GEYSER (engine/geysers.ts): the eruption fixture's mouth — NOT the static kind above
  | 'snowdrift' // wind-piled powder — decoration (tundra)
  | 'bone_pile' // scattered remains — decoration (crypts, lairs)
  | 'brazier'   // a standing fire bowl — LIGHT in the dark (crypts, camps)
  | 'standing_stone' // a raised monolith — moor/ritual furniture
  | 'vines'     // blocks movement but NOT shots — a jungle wall you fire through
  | 'thicket'   // blocks movement AND shots — dense impassable bramble
  | 'tombstone' // blocks movement AND shots — a crypt marker
  | 'palm'      // blocks both — a tree variant (beach/jungle canopy)
  | 'conifer'   // evergreen spire (pine crown; tundra/deepwood)
  | 'ancient_tree' // a forest ELDER: huge crown, thick bole, packs hide beneath
  | 'forest_oak' // the FOREST's canopy body: a broad veiled crown built to knit into sealed masses
  | 'gloam_oak' // the GLOAMWOOD's canopy body: the same knitting crown gone grey-dark and crooked
  | 'pumpkin_patch' // walkable gourd tangle (the croft rows; harvest that outlived its farmers)
  | 'jack_o_lantern' // a lone CARVED gourd, candle-lit — grins in the dark, pops when struck
  | 'hanging_cage' // a gibbet: post + chained cage, bone bundle inside (the hanged road)
  | 'feeding_stake' // the Court's larder-post: shackle-ring on a stained stake (the feast lane)
  | 'witch_bell'    // a crook-hung bell in the gloam, rung by no hand you can see (the widdershin court)
  | 'mazing_stone'  // a spiral-carved standing stone — the country's oldest warning about directions
  // ('maddercap' — the court's addling toadstools — is a RUNTIME kind like
  // sarsen_bumper/gore_stakes: its whole rule, touch payload included,
  // lives in data/tracks.ts beside its contact siblings.)
  | 'coach_wreck' // a burned gloom coach — the Court's carriage after somebody's noon
  | 'drained_husk' // walkable pale remains, bled empty and folded where they knelt
  | 'ice_spike' // a rimed crystal fang jutting from frozen ground (taiga/tundra)
  | 'snowman'   // someone built it and left; it watches (winter clutter)
  | 'signpost'  // a fingerboard post naming ways travelers stopped taking
  | 'firewood_pile' // stacked split logs — a camp that meant to come back
  | 'fountain'  // a town square's ringed basin (light sparkle; solid)
  | 'well'      // stone ring over a dark shaft (village water)
  | 'lantern_post' // a lamp on a post — warm standing light (roads, towns)
  | 'bench'     // two planks that have heard everything (town comfort)
  | 'market_stall' // striped awning over a trader's table
  | 'broken_cart'  // a wayfarer's cart that didn't make it (roadside ruin)
  | 'scarecrow' // straw sentry of the fields
  | 'hay_bale'  // rolled fodder (farms, camps)
  | 'pot_cluster' // clay amphorae huddled together (crypts, markets)
  | 'rubble'    // walkable ruin-scatter (broken masonry underfoot)
  | 'banner_post' // a faction's cloth on a pole (camps, war roads)
  | 'masque_banner' // the Mummers' troupe colors (the mimicry camp's standard)
  | 'mirrorglass_shard' // practice glass at the Mummers' camp — sings apart when struck
  | 'beehive'   // a humming skep — strike it and the resident bees answer (resonance)
  | 'bed'       // frame, mattress, someone's blanket — where a run wakes
  | 'hearth'    // a home's stone fire (standing warm light; always lit)
  | 'stool'     // a three-legged seat by the fire
  | 'shelf'     // wall boards holding jars and small keepings
  | 'rug'       // a woven floor decal — walkable comfort underfoot
  // THE INN KIT (the inn wave, 2026-09-05): the home kit grown into a public
  // house's furniture — blueprint-placeable, reusable by any plan anywhere.
  | 'tavern_table' // a round plank-top table with the evening's mugs on it
  | 'chair'     // a seat with a back — pulled to a table, or left by the fire
  | 'bar_counter' // one plank run of an ale counter (chain cells for the whole bar)
  | 'keg'       // a cask racked on its side, tap at the head
  | 'dresser'   // a chest of drawers hugging its wall, somebody's things folded on top
  | 'linen_chest' // an iron-banded lidded chest at the foot of a bed
  | 'candle_stand' // an iron floor stand and its one candle — small standing light
  | 'washstand' // a basin and ewer on a round stand
  | 'coat_rack' // a post hung with travelers' cloaks and a hat
  | 'planter'   // a plank flower box — a doorstep's welcome
  | 'wall_lantern' // a lantern on a bracket hung from a wall's outer face — light without a post to walk around
  | 'stairway'  // THE STOREY FABRIC's drawn flight: a walk-over face laid over a storey_stair link (climbs toward `rot`)
  | 'lava'      // blocks movement but NOT shots — molten, like a chasm
  | 'cave_entrance' // blocks nothing — a transition trigger into a cave sub-zone
  | 'ritual_pentagram' // blocks nothing — a Conclave ritual circle (walkable; cultists ring it)
  | 'tentacle_field' // ground overlay: an Eldritch tentacle patch that ensnares on entry
  | 'crystal'   // blocks both — a faceted shard that periodically fires a laser beam
  | 'lava_vent' // blocks movement not shots — a volcanic vent that launches lava orbs
  // Flesh biome ("Belly of the Beast") themed doodads
  | 'flesh_pod' // blocks both — a bulbous organic sac/polyp growing from the meat
  | 'bone'      // blocks both — a pale ribcage/spine strut jutting from the flesh
  | 'gore'      // ground overlay: a viscera pool (decoration; no terrain effect)
  // Volcanic biome themed doodads
  | 'obsidian'  // blocks both — a glassy black volcanic shard
  | 'cinder'    // ground overlay: an ash/ember patch (decoration)
  | 'ember_vent' // blocks movement not shots — a SMALL vent: a single lava orb, not a volley
  // Descent ("the abyss") themed doodads
  | 'light_spot'   // trigger: a glowing crystalline cluster — run over for a burst of Light
  | 'void_chasm'   // blocks movement not shots, stamped fall:true — a gaping abyss pit (void recovery)
  | 'ruin_obelisk' // blocks both — an ancient cursed monolith that lashes nearby intruders (trap)
  | 'descent_platform' // trigger: the mineshaft platform — dwell to descend / climb out
  // Marine / deep-sea themed doodads
  | 'kelp'         // walkable cover: a swaying kelp frond field (decorative)
  | 'giant_kelp'   // a kelp TREE: thin stipe underfoot, swaying frond crown above (walk-under, sight-breaking)
  | 'coral'        // blocks both — a vibrant branching coral head
  | 'sea_rock'     // blocks both — a barnacled rocky outcropping
  // The littoral country's kit (strand / brine flats / mangrove tangle / drowned margin)
  | 'mangrove'       // a stilt-rooted tide tree — walk-under crown over a many-rooted bole
  | 'kelp_wrack'     // desiccated kelp heaped where the tide left it (walkable wrack)
  | 'bleached_coral' // a dead reef head dried to bone tones — the exposed seabed's fossil furniture
  | 'tide_pool'      // a clear pool the tide forgot — wadeable, mirror-bright
  | 'brine_sink'     // a hypersaline sink in the pan crust — water that BURNS on entry
  | 'hull_wreck'     // a beached hull rotting above its own tideline
  | 'coil_idol'      // the Coilborn's ringed serpent-column shrine
  // The ship-deck kit (the Wraithsail's boarding decks) + the sighted ghost ship
  | 'ship_mast'      // the great oak foot + furled yard — the deck's one solid vertical
  | 'ship_rail'      // a bulwark segment: gunwale plank on stanchions (dressing, not the blocker)
  | 'cargo_stack'    // lashed crates + a barrel — freight cover the crew never unloaded
  | 'ghost_hull'     // the Wraithsail herself, sighted at open sea (non-blocking: sail into her shadow)
  // The River of Souls kit (layoutRecipes 'soulriver' + world/soulriver.ts)
  | 'soul_water'     // the pale flow: true water that MIRRORS and glows from beneath
  | 'bone_pier'      // lashed bone boards over rib joists — the dock's footing
  | 'soul_gate'      // the spirit arch astride every dock walk (walk-through dress)
  | 'wake_lantern'   // a mortal lantern on the apron — warm flame, pale light
  | 'candle_raft'    // a grave-candle float adrift on the flow
  | 'drowned_cairn'  // a mourners' cairn in waterworn slate
  | 'sunken_statue'  // a statue the water took back — may stand waist-deep
  | 'pale_rushes'    // reeds gone pale at the waterline
  // (pale_ferry is deliberately NOT here: the Pale Ferry is a track RIDER
  // look — synthetic doodads through the painter registry — and never a
  // placed doodad, so it needs no rule row and no union seat.)
  // Mycelia ("The Bloom") fungal biome doodads
  | 'giant_mushroom' // blocks both — a towering capped stalk (a tree of fungus)
  | 'spore_pod'      // blocks movement not shots — a bulbous sac that PUFFS a spore cloud
  | 'glow_cap'       // ground overlay: a small bioluminescent cap (decoration + light)
  | 'mycelial_mat'   // ground overlay: a glowing hyphal carpet (the spore-density tell underfoot)
  | 'fruiting_tower' // blocks both — a towering fungal spire raised at HIGH spore density
  // Plan-structure furniture (placeStructurePlan emits these; never scattered)
  | 'door'    // blocks everything while closed; open/broken = walk/shoot/see through
  | 'window'  // an arrow-slit frame: blocks movement, passes shots + sight
  | 'dock'    // a port's harbor planks — dwell to cast off (the Voyage)
  | 'muster_horn' // a harborhold's horn post at the gate — dwell to open the hold panel (muster/restore)
  | 'bounty_board' // a harborhold plaza's writ board — dwell to post bounty writs on the coast's living foes
  | 'breach'  // the torn way into the Underworld (bottom of the cave ladder)
  | 'landmass'    // the Voyage's streamed COASTLINE (a shore-collision blob)
  | 'isle_beacon' // a Voyage Island's guiding light + name (pure signage)
  // The rock grammar's kin (stone-variety round)
  | 'cairn'       // stacked waymark stones — solid, blocks feet not shots
  | 'scree'       // walkable gravel spill (pure decoration)
  | 'boulder_rubble' // a shattered track-stone's drying bones (walkable, evap)
  | 'rock_spire'  // a standing pinnacle — solid, blocks shots, casts long
  // The Karst Country's kit (the petrified weald + the chasm reach)
  | 'petrified_tree'   // BRITTLE stone tree — walk-under cover that SHATTERS when struck
  | 'petrified_elder'  // the weald's permanent anchor crown — never shatters, always tolls
  | 'petrified_trunk'  // a downed stone bole — low cover you shoot over
  | 'watcher_stone'    // a basilisk-carved gaze stone — it WATCHES (theme.gaze)
  // Flora clarity (bush-vs-canopy round)
  | 'berry_bush'  // a fruiting shrub — CONCEALS like brush, wears berries
  | 'fern'        // feathery understory fronds (pure decoration)
  // The thorn kin (the thicket grown into a TREE)
  | 'briarwood'    // a gnarled thorn bole under a walk-under bramble crown
  // The fungal kit (Mycelia identity round)
  | 'shelf_fungus' // blocks feet not shots — bracket shelves off a woody heart
  | 'toadstool'    // ground decoration: speckled little caps (fairy-ring folk)
  // The flesh kit (Belly-of-the-Beast identity round)
  | 'flesh_membrane' // ground overlay: stretched skin breathing to the shared heartbeat
  | 'vein_cluster'   // ground overlay: branching vessels, the pulse rides them
  | 'eye_stalk'      // blocks feet not shots — a fleshy nub whose iris TRACKS the hero
  | 'rib_arch'       // blocks feet not shots — the last tenant's cage
  | 'tooth_row'      // blocks feet not shots — enamel cones on an arc of gum
  // The flesh country kit (the Sanguine / Gutworks / Ocular faces)
  | 'blood_pool'     // ground liquid: pooled open blood — stand in it and the head goes light
  | 'clot_mound'     // blocks feet not shots — a dark coagulate bank, still warm
  | 'artery_stalk'   // blocks feet not shots — a severed standing vessel spurting on the heartbeat
  | 'sphincter'      // a PUCKERING DOOR: carries DoodadDoor state; dwell near and it dilates open
  | 'membrane_seal'  // a drum of stretched skin over a narrow throat — bursts when pressed or shot (the gross little door)
  | 'chyme_pool'     // ground liquid: digestive bile — it wants you broken down
  | 'gas_polyp'      // a swollen bladder (brittle): pops into a sour lingering fume
  | 'villus_bed'     // ground overlay: a carpet of swaying absorptive fronds
  | 'gut_knuckle'    // blocks both — a clenched haustral fold of the tract wall
  | 'ocular_knot'    // blocks feet not shots — a wall-knot of watching eyes; burst it blind (brittle)
  | 'lash_bed'       // ground overlay: a fringe of ground-lashes that shy apart around a walker
  | 'weep_spring'    // ground liquid: a welling tear-pool, clear and salt
  | 'colossal_heart' // blocks both — the country's own heart, a chamber-scale living centerpiece
  // The brittle kit (lifeless breakables — DoodadRule.brittle)
  | 'clay_pots'      // a huddle of pots: pops on a hit or a body brushing through
  | 'crumbling_wall' // a fissured plug that collapses (and carves open) when neared
  | 'secret_wall'    // looks like stone; struck or leaned on, a passage opens (quietly)
  | 'cracked_face'   // a sealed annex's STRIKE face — the fissured fake wall (data/annexes.ts)
  | 'fitted_face'    // a sealed annex's PRESS face — masonry too neat to be structural
  | 'draft_seam'     // a sealed annex's NEAR face — cold air moving where none should
  | 'face_rubble'    // what a reveal face leaves: settled broken facing stone
  | 'verdure_litter' // what a cut verdure face leaves: chopped stems, fallen fronds
  // THE DISSOLUTION GRAMMAR's debris (engine/dissolve.ts): what a break's
  // fragments settle into — inert, pushed at the instant, fading via evap
  | 'debris_clay' | 'debris_glass' | 'debris_rubble' | 'debris_splinters' | 'debris_pulp' | 'debris_rime'
  | 'debris_bone' | 'debris_scraps' // D1: marrow chips; cloth/leather/hide/bent-iron tatters
  // The brittle kit, wave 2 (hazard breakables — pop effects on BrittleSpec)
  | 'rotten_bridge'  // a decayed span: footing that remembers every crossing, then drops you
  | 'gas_pod'        // a bloated marsh bladder: ruptures into a lingering fume
  | 'burst_sac'      // a fungal pressure sac: bursts into spore fume when neared
  | 'puffcap_cluster' // pale puffballs underfoot: a soft fume when trodden
  | 'burial_urn'     // grave clay: spills orbs — and sometimes wakes its tenants
  | 'kiln_urn'       // fired hoard clay: pays in gems — and sometimes spills live embers
  | 'crystal_cluster' // a knee-high lattice: shatters to a strike, pays in gems
  | 'icicle_cluster'  // brittle ice fangs: shatter when brushed or struck
  // The crystal-country kit (the attunement pass — resonant identity)
  | 'crystal_spire'   // a tall singing needle: glassy (see/shoot through), TOLLS when struck
  | 'geode_shell'     // a split geode bowl: crack it open, keep what glitters
  // The bog set (mire/marsh dressing + hazard)
  | 'sunken_log'      // a waterlogged trunk half-swallowed by the mire
  | 'marsh_wisp'      // a hovering bog-light: glow and omen, no body to bar the way
  | 'peat_mound'      // a low cut-peat hummock: dark cover that smells of tar
  | 'venom_bloom'     // a swollen mire-flower: pops into a CONTRACTING venom fume
  // The spelunker kit (cavern identity round — the strata fabric's dressing)
  | 'stalagmite'       // floor teeth in seed-rolled clusters — solid, blocks shots
  | 'dripstone_column' // a floor-to-ceiling flowstone pillar — the cave's colonnade
  | 'flowstone'        // pale mineral sheeting poured over the floor (decoration)
  | 'rimstone_pool'    // terraced mineral pools, mirror-still (decoration)
  | 'glowworm_veil'    // a colony's hanging lure-lights — the dark's own lamp
  | 'crystal_vein'     // a mineral seam surfacing at a wall's foot: strike it loose
  | 'guano_heap'       // what the roosts rain down (decoration, pungent)
  | 'spelunker_pack'   // a lost delver's kit: knock it open, keep what spills
  | 'basalt_column'    // hex-jointed cooled stone — the magma gallery's colonnade
  // The HOLLOWS fabric (secrets carved inside the wall mass — stampHollows)
  | 'hollow_seam'      // cracked stone flush with a wall face: break it and the wall confesses
  | 'crevice_shaft'    // a revealed way DOWN — a sidezone mouth one stratum deeper
  | 'forgotten_crypt_gate' // a revealed DOOR — the walled-away older crypt's mouth
  // The melt (lava is a crossable LIQUID; this is the wall)
  | 'magma_core'      // impassable molten mass — the caldera's spiral walls
  // The wayfarer kit (roadside & village-story furniture)
  | 'weathered_statue' // a mossed monument nobody remembers — solid, blocks shots
  | 'wayshrine'        // a roadside votive shrine — the candle the road still tends
  | 'gallows'          // a crossbeam the crows remember (brigand roads, moors)
  | 'fishing_rack'     // split fish drying on rails (coasts, bog margins)
  | 'charcoal_mound'   // a charcoal-burner's smoldering earth kiln (working woods)
  // The scavenger-web dressing (graveland + mire texture)
  | 'gel_pool'         // quivering ooze shallows — the quag gels' own ground
  | 'sunken_stone'     // a drowned stele barely proud of the water
  | 'black_obelisk'    // a basalt needle over old graves, cold light in its heart
  | 'tallow_stump'     // a stump drowned in decades of candle wax, still lit
  | 'barrow_mound'     // a turfed burial dome — the dead beneath the grass
  | 'hollow_log'       // a rotted trunk big enough to bar the way
  | 'bone_cairn'       // stacked bones as a marker — someone counted these dead
  | 'fulgurite'        // lightning-fused sand, flash-frozen mid-branch
  | 'charged_crystal'  // a crystal still holding somebody's storm
  | 'static_bloom'     // flowers that spark when the wind combs them
  | 'storm_glass'      // a sheet of vitrified ground — the strike's floor
  // The hive kit (the Seethe's warren-country — the desert's fourth face)
  | 'hive_spire'       // a waxed chitin tower heaved out of the sand — the warren's skyline
  | 'resin_node'       // a swollen amber seep, hive-light caught inside
  | 'egg_clutch'       // a resin-set clutch half-buried in the sand
  | 'brood_husk'       // shed carapace litter — the seethe molts where it marches
  // The hell-steppes kit (the Underworld's scorched marches — the outer steppes)
  | 'hell_fin'         // a curved basalt horn-blade heaved out of the scorch — the steppes' skyline
  | 'impaler_stake'    // a leaning stake and what the legions left on it — the warning roads
  | 'hell_chain'       // fixed collar and its overhead span
  | 'hell_chain_pin'   // optional second anchor
  | 'ember_fissure'    // a glowing rent in the ground — the fire underneath showing through
  | 'abyssal_rent'     // blocks movement not shots, stamped fall:true — a bottomless tear (fall recovery)
  | 'gate_stair'       // a switchback stair flight — the descent off a gate terrace (recipe-placed)
  // The ossuary kit (the Necropolis' interior sanctum — bone as the ground truth)
  | 'bone_mound'       // a heaped dune of the counted dead — the bonefields' skyline
  | 'ossuary_niche'    // a stacked bone-shelf wall piece — reliquary rows are made of these
  | 'charnel_pit'      // a sunken pit the ossuary tips its overflow into — pale-rimmed, dark-hearted
  // The leyline kit (the fracture capstone's elemental confluences)
  | 'ley_conduit'      // a flowing energy channel underfoot — chain formations draw the leylines
  | 'ley_font'         // a crystal upwelling where the current breaks surface
  | 'pyre_node'        // a resonance node bleeding FIRE — volleys molten orbs (rule-effect)
  | 'gale_node'        // a resonance node bleeding STORM — lances a lightning beam (rule-effect)
  | 'rime_node'        // a resonance node bleeding FROST — a freezing wash band (rule-effect)
  | 'stone_node'       // a resonance node bleeding EARTH — a grinding dust band (rule-effect)
  // The abyss kit (the fracture capstone's lightless deep)
  | 'abyss_crack'      // a glowing fissure underfoot — the abyss showing through
  | 'abyss_spine'      // a jagged riven spike — the deep's teeth, reefs of them
  // The grand arena (the colosseum recipe's seats)
  | 'crowd_row'        // a bench-row of spectators facing the pit — bobbing, cheering, fickle
  // The river-of-flame kit (hell's artery — the flame course's bank vocabulary)
  | 'hellforge_anvil'  // the demons' great forge-altar: a slag plinth, an ember throat (the terminus monument)
  | 'soul_cage'        // a gibbet cage on a leaning post — the river's toll, still glowing faintly
  | 'demon_banner'     // a legion war-banner: scorched pole, ragged pennant, a lit glyph
  | 'pyre_heap'        // a mounded bone-pyre burning pale — the banks keep their own lights
  // The boundary-gate + durance kit (enclave façades; the hate-citadel's halls)
  | 'gate_arch'        // a monumental arch spanning a boundary-gate mouth (walk-under span)
  | 'gate_pylon'       // a coursed monolith bookending a gate façade
  | 'toll_arch'        // a lashed-log arch over a toll-gate's barred mouth (warm-lit walk-under)
  | 'toll_post'        // a squared timber corner post bookending a palisade façade
  | 'hate_brazier'     // an iron bowl burning cold green — the citadel lights its own
  | 'torture_rack'     // the frame, the rollers, the stain — a hall that confesses what it is
  | 'hate_idol'        // a hooded effigy the halls are kept for — its gaze is the decor
  // The war-wound kit (the surface rift — where the demon war tore through)
  | 'hate_rent'        // a rent in the ground burning cold green — hate showing through the crust
  | 'hate_glass'       // ground vitrified by the tearing — black glass with a hate-lit edge
  | 'hell_breach'      // the torn way into the Underworld STANDING OPEN on the surface (dimension gate)
  // The Aetherial kit (the cloud shelves above the world — the Ascent)
  | 'cloud_billow'     // a heaped sunlit cloud-mound: the shelf's boulder
  | 'aether_crystal'   // a splay of luminous shards leaning out of the cloud (lit)
  | 'seraph_statue'    // pale marble: a bowed winged figure on a plinth, gold-leafed
  | 'harp_pillar'      // a slender fluted column strung with shimmering light
  | 'prayer_bell'      // a small bronze bell in a marble yoke, swaying a whisper
  | 'ascendant_gate'   // THE realm gate: leaning posts, a broken arch, breathing light
  | 'sky_geyser'       // the surface-side mouth of the Ascent: a breathing spray vent
  // The High Heavens kit (the aether_spires biome — courts and spans)
  | 'spire_of_dawn'    // the monumental tiered spire, lanced with standing light
  | 'aureate_brazier'  // a gold bowl burning white — the courts light their own
  // The Driftways kit (the aether_drift biome — wind country over the flux)
  | 'zephyr_totem'     // a carved wind-spirit pole trailing pale streamers (lit)
  | 'sky_lantern'      // a tethered paper lantern bobbing on the wind (warm light)
  | 'mist_font'        // a carved basin breathing a slow plume of cool vapor (soft light)
  | 'skyglass_spur'    // a lone brittle crystal tine — one blow and it sings apart
  | 'updraft_vent'     // a breathing rift in the cloud: stand in the plume, walk quicker
  | 'cloudwool_tuft'   // pale fleece-grass the grazers crop — the shelf's soft floor
  | 'chime_stand'      // an aeolian chime frame — the wind plays the zone's score
  | 'gale_vane'        // a weathervane arrow leaning hard into the prevailing run
  | 'cloud_coral'      // wind-sculpted vapor-stone: layered shelf-fins, rim-lit
  | 'spire_of_gales'   // the monument: a tiered vane-crowned spire, streamered
  // THE WEATHERWORKS KIT — grounded weather ANY land biome may wear (the
  // Aetherial dressing's earthbound cousins; the Cloudherd's world-echo)
  | 'mist_pool'        // a shallow hollow where cold vapor pools and slides (soft floor)
  | 'stormglass_shard' // a storm-charged crystal tine — brittle; pops feed the 'surface' craft
  | 'haven_stone'      // a squat standing stone breathing a slow ring of sheltering vapor
  // The undergrowth kit (the JUNGLE's cut-your-own-path fabric)
  | 'jungle_brush'     // a dense plug of growth choking a trail — one good cut opens it
  | 'verdure_face'     // brush knotted over the living wall — cut it and carve INTO the mass
  | 'liana_veil'       // a hanging curtain of lianas: bodies part it, eyes do not
  | 'canopy_colossus'  // an emergent giant whose crown roofs half a glade (walk-under)
  | 'strangler_root'   // a buttress-root fin heaved out of the loam — low, solid, old
  | 'jungle_bloom'     // a luminous understory flower — the gloom lights its own
  // The sunken-ruin kit (what the jungle swallowed — the rest of the court
  // reuses the fallen-colossus vocabulary: colossus_head/broken_column/
  // ruin_plinth, data/formations.ts)
  | 'ruin_gate'        // a root-split descent into the old halls (sidezone mouth)
  // The undergrowth kit, wave 2 (the wall learns to LOOK alive)
  | 'verdure_fringe'   // broad fronds overhanging a lane from the wall face — pure dressing
  | 'vine_coil'        // one cuttable segment of a greater vine mass (formation-laid)
  // The parity-pass wayside kit (the class expansion's world furniture)
  | 'chronolith'       // a time-eaten monolith, teal-veined and faintly WRONG (ley country)
  | 'meditation_cairn' // a balanced stone stack wearing a stillness of its own (high places)
  | 'rusted_snare'     // an old jaw-trap, still wound — steps on it end badly
  // The Caul kit (the Giger biome: black chitin over pale meat; the flesh
  // kit's biomechanical sibling — same heartbeat, colder light)
  | 'chitin_fin'       // angular black blade-plates heaved out of the ground in rows
  | 'black_umbilic'    // a great braided cable rising out of frame — it goes somewhere
  | 'caul_sac'         // a translucent egg-sac, dimly lit from inside; bursts when pressed
  | 'caul_eyes'        // a stand of eye stalks; the irises track whoever crosses the room
  | 'maw_pit'          // an orifice in the floor: reels wanderers lipward, bites at the lip
  | 'nerve_root'       // black-violet vessel filaments webbing the floor, pulse riding them
  // The apothecary kit (the drinking economy's terrain: brew-yards and
  // the springs that feed the founts)
  | 'alembic'          // a glass still on a burner — brittle; shatters into spilled orbs
  | 'herb_rack'        // drying bundles on a rail — the herbalist's larder
  | 'cauldron'         // a standing brew-pot over coals, lit from beneath
  | 'spring_pool';     // a clear upwelling pool — WELLS UP resource orbs on a beat (orb_spring)

/** Open doodad vocabulary: the known kinds keep autocomplete + the exhaustive
 *  DOODAD_RULES row check, while a package/structure/legend kind registered via
 *  registerDoodadRule rides the same field (the renderer falls back to a generic
 *  disc for kinds it has no bespoke branch for). Same widening idiom as StampKind. */
export type DoodadKind = KnownDoodadKind | (string & {});

/** A periodic AREA INTERACTION a doodad can carry — the doodad-effect framework.
 *  Generic + extensible: a new effect is one registry handler (see world.ts
 *  doodadEffects) keyed on `id`; the handler interprets `power` for its kind
 *  (damage for an Eldritch tentacle SWING, heal for a Thicket pulse, …). `faction`
 *  is whose side the effect serves, so it only ever touches OPPONENTS, never allies.
 *  Assigned at zone-gen for permanent effects, or dynamically at runtime (the
 *  Eldritch doodad_mutation event grafts the swing onto existing doodads). */
export interface DoodadEffect {
  /** Optional registered painter for this effect's contact with a target. */
  impactFx?: string;
  /** Registry id selecting the behavior (world.ts doodadEffects). */
  id: string;
  /** The SKILL a projectile/AoE-flavored effect fires (lava orbs default
   *  'magma_glob'; hazard clouds 'toxic_cloud') — data, so a vent can hurl
   *  anything registered without an engine edit. */
  skillId?: string;
  /** status_wash effects: the STATUS_DEFS row breathed onto the band (an
   *  updraft vent's windswept, a chill font's chill) — any registered
   *  status, so a new pad/font/choke is pure data. */
  statusId?: string;
  /** orb_spring effects: the ORB_DEFS kind welled up (a life spring, a
   *  mana seep, a wakeflame shrinespring — any registry orb). Omit for
   *  the alternating life/mana breath. */
  orbKind?: string;
  /** The side this effect serves. */
  faction?: string;
  /** Who the effect reaches for, resolved by the shared target scan: 'opponent'
   *  (the default — the player or a non-`faction` enemy, e.g. a tentacle SWING),
   *  'ally' (a `faction` member, e.g. a Thicket pulsing HEAL to its Sylvan kin),
   *  or 'owner' — the effect SERVES the actor `ownerId` names and reaches that
   *  owner's enemies (a terraform growth fighting for its planter). */
  target?: 'opponent' | 'ally' | 'owner';
  /** target:'owner' only — the actor id the effect fights for. */
  ownerId?: number;
  /** DAMAGE ELEMENT for direct-damage effects (beam/wash): the resist rolled
   *  against. Defaults preserve each handler's classic element (beam
   *  lightning, wash fire) — a rime node says 'cold' with one field. */
  element?: DamageType;
  /** Presentation tint for the effect's flash/text (defaults per handler). */
  color?: string;
  /** THE EFFECT VOICE (render/vis/effectVoice.ts): the registered painter
   *  this effect's pop/landing flash speaks in — the spore pod's
   *  'sporeburst'. Unset keeps each handler's classic costume. */
  fx?: string;
  /** Seconds between attempts. */
  interval: number;
  /** Live countdown, managed by the engine tick (omit at authoring). */
  cd?: number;
  /** Reach of the interaction (node/world units). For a beam, the beam LENGTH. */
  radius: number;
  /** Beam effects only: half-thickness of the damage band along the ray. */
  width?: number;
  /** Per-attempt chance it actually fires (the "not every time" knob). */
  chance: number;
  /** Magnitude — interpreted per effect (swing damage, heal amount, …). */
  power: number;
  // --- VOLLEY fields (the lava-orb eruption): a doodad ERUPTS a ring of impacts
  // AROUND its own epicenter, like a volcano firing off its vent. All optional so
  // existing effects (tentacle_swing, crystal_beam) and authoring are untouched.
  /** Impacts launched per eruption (default 1 — a single orb). */
  count?: number;
  /** Distance from the source the ring of impacts lands at (defaults to `radius`).
   *  This is what makes it erupt AROUND the vent, not anywhere in the zone. */
  ringRadius?: number;
  /** Random ± applied to each impact's ring distance, so the crown isn't perfect. */
  jitter?: number;
  /** Seconds added per successive impact's fuse, so the volley ripples outward. */
  stagger?: number;
  /** Splat AoE radius of each impact (lava-orb default 86). */
  blast?: number;
}

export interface Doodad {
  /** Origin of a staffed steading, carried only by its surviving fixtures. */
  yardOrigin?: Vec2;
  /** Optional second collar. Only the two physical sockets block movement. */
  chainEnd?: Vec2;
  /** Optional furnishing family, independent of a prop's gameplay identity. */
  furnishing?: BuildingKit['edge'];
  /** Weathering of a perimeter cast, never applied to living insects. */
  moltWear?: number;
  titanWarning?: import('../data/wildSigns').TitanWarningArt;
  /** Runtime contact ownership and shared re-hit grace for one continuous hazard. */
  contactSource?: Actor;
  contactGroup?: string;
  pos: Vec2;
  radius: number;
  kind: DoodadKind;
  /** THE STATION ANCHOR (data/structures.ts — a plan cell's `doodad.anchor` /
   *  a prop's `anchor: true`): the id of the STRUCTURE this piece is the
   *  counter of. Every dwell serving that structure's town site reads the
   *  anchor's live position (World.stationAnchor) — never a coordinate — so
   *  the dwell moves with the piece and is gone while the piece is (felled,
   *  broken, unraised). Stamped at placement; never persisted (a re-entered
   *  zone re-mints it from the plan). */
  anchor?: string;
  /** THE BARE WAY (StampSpec.bare on a course): this way disc wears no
   *  wayside dress — layWaysideDress skips it as it skips an overgrown
   *  stretch. The town's door lane (THE DOOR LANE LAW keeps it clear of
   *  posts). Stamped at lay; never persisted. */
  bare?: true;
  /** BRITTLE kinds: already popped this visit (guards stale spatial-index
   *  hits between the break and the splice). Runtime-only, never authored. */
  gone?: boolean;
  /** Bridges: orientation of the span (for plank rendering). */
  dir?: number;
  /** Water only: a ford — always wading-depth, never swimming. */
  shallow?: boolean;
  /** THE EVAPORATING GROUND (World.updateEvaporation): dwell `t` seconds,
   *  then CONTRACT — radius stepping down at `rate` units/sec (quantized;
   *  EVAP_CFG) until the pool is gone and the floor reverts. Stamped by
   *  creep-front wakes (FrontSpec.convert.fade) and addTempGround's
   *  evaporate option; carried ON the doodad so a revisit within the
   *  zone's memory TTL resumes the drying where it left off. */
  evap?: { t: number; rate: number };
  /** WORLD CLOCK at which this RUNTIME ground was laid (the creep fabric's
   *  convert stamps write it) — the regrowth cycle's age read
   *  (World.updateCharRegrowth: ash relaxes toward the green flush on this
   *  clock). Absent = authored at mint, aged from the zone's own clock
   *  (ZoneMemory.charBorn). Never persisted: a re-entered zone re-mints
   *  its authored ground and its runtime stamps are gone. */
  laidAt?: number;
  /** THE RAMPAGE FABRIC (engine/rampage.ts): this piece is CRUSHED FLAT —
   *  temporarily. The blocking trio below (blocksMovement/-Projectiles/
   *  -SightOf) and the drawn shadow read a felled piece as DOWN, the
   *  renderer draws it squashed/regrowing (fellFace), and World's regrowth
   *  sweep stands it back up at `wake` (+ the swell), staggered and
   *  entomb-safe. Runtime-only, never persisted, never in layouts — zone
   *  re-entry re-mints pristine ground from seed, so however thorough the
   *  obliteration, the land always returns EXACTLY as authored. `k` = the
   *  cause key THE HOLD matches against (the sovereign's instance); `p` =
   *  co-op wire-stamped progress (clients only — the 20 Hz reconcile IS
   *  their felled truth, absence = standing). */
  felled?: { at: number; wake: number; k?: string; p?: number };
  /** WEATHER DRESS tag (engine/weatherDress.ts): the WeatherKind whose front
   *  planted this piece. Runtime-only set-dressing — the reconcile derives
   *  presence from these tags, and hands the piece to `evap` the beat its
   *  front stops covering the zone. Never persisted, never in layouts. */
  weatherDress?: string;
  /** HARBORHOLD DRESS tag (world/harborholds.ts): state dressing on a port
   *  town — the wreckage fires of a fallen hold, the siege camp of a
   *  besieged one. Same law as weatherDress: runtime-only, presence derived
   *  from the tag, replanted deterministically per load, dissolved (evap)
   *  on a state change. Never persisted, never in layouts. */
  holdDress?: boolean;
  /** IMPACT DRESS tag (World.plantImpactDress — ImpactDressSpec): a blast's
   *  drying pock. Same law as weatherDress: runtime-only, already handed to
   *  `evap` at plant, capped per zone. Never persisted, never in layouts. */
  blastDress?: boolean;
  /** DISSOLVE DEBRIS tag (THE DISSOLUTION GRAMMAR — World.dissolveBreak):
   *  this piece is what a break LEFT — the settled rubble/shards/pulp (or
   *  the adopted `remains` / harvest husk) — non-blocking by rule, handed to
   *  `evap` per the kind's DissolveSpec.fade (THE SOFT DRY's router admits
   *  it by this tag), drawn fading IN as the fragments land. Same law as
   *  blastDress: runtime-only, never persisted, never in layouts. */
  dissolveDebris?: true;
  /** THE DEBRIS FACE (THE DISSOLUTION GRAMMAR D1 — DissolveSpec.debrisLook):
   *  the grain color/shape this debris piece wears when its kind paints
   *  through the generic litter painter — stamped by World.dissolveBreak
   *  (and the harvest boot's spent re-place) so ONE litter kind reads as
   *  what broke: amber sherds, rime glints, marrow chips, charred staves.
   *  Runtime-only, never persisted, never in layouts. */
  litterLook?: DebrisLook;
  /** EVENT DRESS tag — the OPEN sibling of weatherDress for world-event
   *  scenes: the id of the event whose scene planted this piece (the Drove's
   *  collapsed pen rails; any future event names itself the same way). Same
   *  law throughout: runtime-only set-dressing, presence derived from the
   *  tag (scene staging is idempotent against standing pieces), handed to
   *  `evap` when the event resolves — and swept to evap by the owning
   *  scene's orphan pass when its event resolved while nobody stood the
   *  ground. Never persisted, never in layouts. */
  eventDress?: string;
  /** THE TIER FABRIC (engine/tiers.ts): the walkable LAYER this doodad lives
   *  on (absent = 0, the ground truth). Tier-tagged pieces are laid by the
   *  tier carvers (a duct's own webs, a butte-top cache): ground sensing,
   *  the mover's collision, flight blockers and the renderer all honor it —
   *  a street web can never snare the tunnel beneath it. */
  tier?: number;
  /** Vegetation/rock random spin (radians), set at stamp time from the seeded
   *  layout rng — so a place keeps its orientations across revisits. */
  rot?: number;
  /** A silhouette adornment grafted onto the doodad (e.g. 'tentacles' from an
   *  Eldritch mutation). Purely visual; replicated to co-op clients on zone load
   *  (a mid-zone mutation shows for a guest already inside only on re-entry). */
  adorn?: string;
  /** A ticking AREA effect this doodad carries (the doodad-effect framework). */
  effect?: DoodadEffect;
  /** TRANSIENT growths only (the terraform framework, data/attunements.ts):
   *  0→1 as the lifespan runs out — the renderer shrinks/fades by it, so the
   *  growth visibly "wilts and withers away". Absent on permanent terrain. */
  wilt?: number;
  /** FALL-ABLE override (the pitfall fabric): per-stamp switch over the
   *  kind-level DoodadRule.fall — `true` makes THIS pit fall-able even where
   *  the rule is silent (the legacy Phase-3 stamps; falls resolve through
   *  the rule's region, else 'void'), `false` makes THIS one a decorative
   *  crack that never drops. Absent = the rule decides (pitRegionOf). */
  fall?: boolean;
  /** GEN-TIME ONLY: placed by a rule-breaker stamp that ignored 'portalClear' —
   *  the convex portal-clear splice spares it (deliberate portal furniture). */
  keep?: boolean;
  /** CLEARWAY discs only (road & kin): this stretch of the way is OVERGROWN —
   *  the land is winning it back. Scatter may stand here (the clearway carve
   *  and placement gate both skip wild discs), the worn moveScale boost does
   *  not apply, and the way-layer plants reclaiming flora along the run. Rolled
   *  in RUNS by the overgrowth dial (layoutParams.overgrowth / ExitRoadSpec),
   *  so a swallowed stretch reads as one deliberate passage, never salt-and-
   *  pepper noise. Genqa's clearway invariant exempts wild ground exactly as
   *  the carve does. */
  wild?: boolean;
  /** Runtime Field Curio cover link (obscuring pots or glitter-hoard cover). */
  curioCoverId?: string;
  /** Runtime Field Curio strike link (ossuary caskets & sealed waystones). */
  curioStrikeId?: string;
  /** Co-op 20 Hz reconciliation key for dynamic Wells & Field Curio doodads. */
  curioNetId?: string;
  wardCount?: import('../data/arenaBindingArt').WardCount;
  /** Replicated dwell-ring invitation & progress fraction for co-op guests. */
  curioNetDwell?: { frac: number; kind: string };
  /** GEN-TIME ONLY: coherence gates this piece was DELIBERATELY placed against
   *  (a rule-breaker stamp ignored 'clearway'/'habitat') — the matching sweep
   *  and genqa invariant spare it, same discipline as `keep` for portal clears.
   *  An authored blockade ACROSS a road, a sorcerer's dry-land reef garden. */
  waive?: ('clearway' | 'habitat')[];
  /** LANDMASS (kind 'landmass', the Voyage's streamed coastline): which land
   *  this shore sample belongs to — the renderer tints it by biome, a bridge
   *  sample reads as a walkable sand isthmus, and an islandId marks a VOYAGE
   *  ISLAND's shore (landing routes to that island's own zone). */
  land?: { biome: string; bridge: boolean; islandId?: string; landingCue?: import('../data/voyageSignals').VoyageSign };
  /** A short caption drawn with the doodad (an island beacon's name). */
  label?: string;
  /** DOOR state (kind 'door'): openable/breakable structure doors. The blocking
   *  derivations (blocksMovement/-Projectiles/-SightOf) consult `open`, so one
   *  state flip opens the way for movement, shots, and AI vision at once. */
  door?: DoodadDoor;
  /** THE HOLLOW this seam seals (HollowSpec.id): popping the doodad routes
   *  through World.openHollow — carve, reveal, persistence. A passage's two
   *  seams share one id and give together. */
  hollow?: string;
  /** THE ANNEX this face seals (BoundsPiece.id — the growing zone, Secrets
   *  Movement II): popping the doodad routes through World.annexReveal —
   *  bounds admission, the walk carve, furnish, found-is-found persistence.
   *  The hollow twin, one fabric over. */
  annex?: string;
  /** THE TRUE COLLISION SURFACE (engine/shapes.ts), when it isn't a disc —
   *  a door's slab rect, authored at gen time in world orientation. Absent =
   *  the classic disc (radius / bodyRadiusOf per channel). Consumers never
   *  read this directly: hitSurfaceOf() is the one resolver. */
  hitbox?: HitShape;
  /** LIGHTWELL state (engine/lightwells.ts): a finite power pool drained by
   *  residents, dimming the glow as it runs down. Present ONLY on pooled
   *  lightwell kinds (steady ambient rows carry none); `id` is the co-op
   *  wire key (wells spawn at runtime and ride their own snapshot channel). */
  well?: { power: number; max: number; id: number };
  /** Broad-phase bound for the spatial index when `hitbox` (or a rule-level
   *  surface) pokes past `radius` — max(radius, shapeBoundR). OWNED by
   *  normalizeDoodadBound (stamped at index-rebuild time); never author it. */
  boundR?: number;
}

/** The live state a door doodad carries. Ids are deterministic per zone seed
 *  (`<structureId>/d<n>`), which is what lets Zone Memory + co-op re-apply
 *  states onto a regenerated layout.
 *
 *  THE SWITCH MODES (the trapworks door lane — engine/trapworks.ts):
 *  'switched' = the push never opens it — the dwell sweep skips it and the
 *  switch lane marks the jamb visually via `doorLatched` (a hero at the door
 *  sees there IS a mechanism, not a bug); its openers are the 'door' trap effect
 *  (a lever, a hidden plate) and the one setDoorState gate's other standing
 *  callers (memory, net). Never author a `lesson` on one — the graduated
 *  replay would open it for free. 'pull' = a LEVER'S OWN record: a
 *  mechanism doodad wearing door state so the throw inherits the door
 *  fabric whole (dwell ring, one-way flip, memory, the co-op doors
 *  channel); the switch lane serves its dwell, the door sweep skips it,
 *  and it carries no `cells` (a lever is furniture, not a breach). */
export interface DoodadDoor {
  id: string;
  mode: 'dwell' | 'breakable' | 'both' | 'sealed' | 'switched' | 'pull';
  open?: boolean;
  broken?: boolean;
  /** Hinge swing sign (+1 toward -normal, -1 toward +normal) so a pushed leaf opens away from the opener. */
  swing?: 1 | -1;
  /** World rect of the door's plan cells — repainted to floor when it opens. */
  cells?: { x: number; y: number; w: number; h: number };
  /** Breakable doors: the door-actor's life override (else level-scaled). */
  life?: number;
  /** Dwell-to-open seconds override (else the DOORS config default). */
  dwell?: number;
  /** A TEACHING latch (CellSpec.door.lesson): the ACCOUNT ledger key this
   *  door stamps on its first dwell-open. Graduated accounts find later
   *  copies minted open at loadZone — tutorial-by-doing, retired for good
   *  once done (the flask-lesson pattern, worn by a door). */
  lesson?: string;
}

/** The door SLAB's collision tuning (the hit-surface fabric): how deep the
 *  closed slab stands along its normal. Breadth always spans the full breach
 *  (flush with the jamb cells — no seam a body could wedge into), depth is
 *  the slab you see: the drawn bar is 12px deep, and a hair of pad keeps
 *  bodies off the planks. Never deeper than the breach cell itself. */
export const DOOR_SURFACE_CFG = {
  /** Half-depth of the closed slab along the door normal, px. */
  slabHalfDepth: 8,
};

/** The one place a door's cells rect becomes its collision slab: breadth
 *  spans the cells, depth is the slab config clamped to the cells' own
 *  thin axis. `normal` picks which axis is depth. Both door creation sites
 *  (interior room mouths, plan-structure breaches) route through here. */
export function doorSurfaceOf(
  cells: { x: number; y: number; w: number; h: number }, normal: Vec2,
): HitShape {
  const alongX = Math.abs(normal.x) >= Math.abs(normal.y); // normal points through the wall
  const hw = alongX ? Math.min(DOOR_SURFACE_CFG.slabHalfDepth, cells.w / 2) : cells.w / 2;
  const hh = alongX ? cells.h / 2 : Math.min(DOOR_SURFACE_CFG.slabHalfDepth, cells.h / 2);
  return { kind: 'rect', hw, hh };
}

/** A garrisonable position inside a placed structure (a tower core). AI claims
 *  a slot via the 'garrison' verb: teleports/walks in, holds it (anchored),
 *  wears the slot's mods while inside. Occupancy is host-authoritative and
 *  SELF-HEALING (dead/absent occupant ids are dropped on each evaluation). */
export interface PlacedSlot {
  id: string;
  pos: Vec2;
  kind: string;
  capacity: number;
  mods?: Modifier[];
  entry: 'teleport' | 'walk';
  /** Claim reach: how far away an AI may notice + claim this slot. */
  leash?: number;
  occupants: number[];
}

/** A door's placement record (the structure-level view of a door doodad). */
export interface PlacedDoor {
  door: DoodadDoor;
  pos: Vec2;
  /** Outward unit normal — where the door's APRON (guaranteed-clear approach
   *  ground outside the doorway) lies. */
  normal: Vec2;
}

/** One ROOM inside a placed plan structure: a 4-connected component of
 *  interior floor — its merged rects, which of the structure's doors open
 *  into it, its see-through wall apertures (window/parapet cells, with the
 *  outward normal), and whether its boundary is fully SEALED (every
 *  neighboring cell a sight-blocking wall, a door, or a see-through
 *  blocker; one walkable gap and the room is OPEN air — a lean-to, not a
 *  chamber). Derived for EVERY plan structure, pure and draw-free, so any
 *  consumer (the room veil today; AI room-holds or sound tomorrow) reads
 *  one truth. confineVision:'rooms' confines the hero's drawn vision to
 *  the enclosed room they stand in (render/vis/roomVeil.ts). */
export interface PlacedRoom {
  rects: { x: number; y: number; w: number; h: number }[];
  /** Indices into PlacedStructure.doors — the doors on this room's rim. */
  doors: number[];
  /** See-through blocker cells on this room's boundary (arrow-slits,
   *  parapet rims): cell rect + outward normal (away from the room). */
  windows: { x: number; y: number; w: number; h: number; nx: number; ny: number }[];
  enclosed: boolean;
}

/** A structure raised into a zone: its true rect footprint, roof rects (merged
 *  from the plan's interior cells), doors, and garrison slots. Persisted on the
 *  layout → World.structures → ZoneMsg, so renderers (roof reveal), AI
 *  (garrison), and interactions (doors) all read ONE record. */
export interface PlacedStructure {
  /** Surface joins for the wall pass. Collision stays on the walk field. */
  wallTiles?: WallJoin[];
  wallFinish?: BuildingKit['edge'];
  id: string;
  defId: string;
  rect: { x: number; y: number; w: number; h: number };
  cellSize: number;
  roofs: { x: number; y: number; w: number; h: number }[];
  roofStyle: string;
  /** REAL FLOORS under the interior (doorways included) — baked into the
   *  terrain chunks by the renderer (FLOOR_STYLES pattern). Empty style =
   *  bare ground, exactly as before. */
  floors: { x: number; y: number; w: number; h: number }[];
  floorStyle?: string;
  /** Paved courtyard cells (work aprons, parade grounds). */
  courtyards: { x: number; y: number; w: number; h: number }[];
  courtyardFloorStyle?: string;
  doors: PlacedDoor[];
  slots: PlacedSlot[];
  /** WAKE HERE (CellSpec.spawn): the plan's declared arrival point, world
   *  coords. Surfaced on GeneratedLayout.spawnAt for World.loadZone. */
  spawn?: Vec2;
  /** INTERIOR CONFINEMENT (StructureDef.confineVision): while the local hero
   *  is under this roof, the room-veil pass closes vision to the room. TRUE
   *  = the whole roofed footprint is one volume; 'rooms' = only the ENCLOSED
   *  room the hero stands in confines (open-fronted rooms — the blacksmith's
   *  lean-to — stay open; the sight veil's wall shadows do their part). */
  confineVision?: boolean | 'rooms';
  /** Veil darkness override for this structure's confinement (0..1 of the
   *  pass's own peak) — a lantern-lit undercroft may confine at 0.6 where a
   *  windowless cottage closes at the full dark. */
  confineAlpha?: number;
  /** The plan's derived room ledger (see PlacedRoom). Absent on legacy
   *  wall-strip structures. */
  rooms?: PlacedRoom[];
  /** THE STOREY FABRIC (engine/storeys.ts): the floors ABOVE this plan, one
   *  record per story — the storey's floor rects (the live floor the
   *  renderer paints when the hero stands the story), its hanging-wall
   *  rects (partitions standing on the room beneath), its own room ledger
   *  + archways (the room veil confines by story), and the story index. */
  storeys?: PlacedStorey[];
}

/** One story of a stacked plan structure (StructureDef.storeys[k-1]). */
export interface PlacedStorey {
  /** The story (Actor.tier / Doodad.tier) this record describes — 1 today. */
  tier: number;
  /** The story's floor (storey floor + landing + stair cells), merged rects. */
  floors: { x: number; y: number; w: number; h: number }[];
  /** Partitions hung on this story over the floor beneath (storey_wall
   *  cells), merged rects — drawn as walls when the hero stands the story. */
  walls: { x: number; y: number; w: number; h: number }[];
  /** ARCHWAYS: the story's doorways — never a slab, always open; the room
   *  ledger reads them as doors so a guest room stays a room. */
  doors: PlacedDoor[];
  /** The story's own room ledger (indices into `doors`). */
  rooms?: PlacedRoom[];
}

/** A SPAWN SEAT — a def at a point, resolved AT GEN (deterministic per seed),
 *  spawned raw by loadZone with the base population (memory-captured like
 *  every resident). The pit-dweller lane (landmark spawns) and the
 *  authored-map fabric (engine/authoredMaps.ts) both speak it; the tempers
 *  are optional so the classic rows stay byte-identical: `rarity` promotes
 *  through the real elite ladder, `post` (+ `facing`) stamps a DUTY POST
 *  at the seat (brain.ts PostSpec — the theater's posted-folk idiom). */
export interface SpawnSeat {
  id: string;
  pos: Vec2;
  ambush?: AmbushSpec;
  tier?: number;
  rarity?: string;
  post?: boolean | PostSpec;
  facing?: number;
}

export interface GeneratedLayout {
  fixturePlacements?: {fixtureIndex:number;structureId:string;requested:Vec2;center:Vec2;rect:{x:number;y:number;w:number;h:number};reseated:boolean}[];
  doodads: Doodad[];
  /** Set-piece centers (ruin interiors, camp yards) — where POIs live. */
  pois: Vec2[];
  /** Walled-camp centers (each gets a guard pack). */
  camps: Vec2[];
  /** Destructible clutter to spawn (barrels, crates) — monster ids. */
  breakables: { id: string; pos: Vec2 }[];
  /** Friendly scenery folk to spawn (the smith at her forge). */
  npcs: { id: string; pos: Vec2; line?: string; tier?: number; sid?: string }[];
  /** THE FOLK SEATS (StructureDef.folk): stands to roll a guest for at load
   *  (data/innfolk.ts) — `key` is stable per structure + seat for the seed. */
  folk?: { pool: string; pos: Vec2; tier?: number; chance?: number; key: string; sid?: string }[];
  /** Pre-inhabited POIs: a faction guard pack posts at each footprint. */
  garrisons: { pos: Vec2; faction: string; size: [number, number] }[];
  /** Cave-mouth seeds, one per 'cave_entrance' doodad (same push order). */
  caveSeeds: number[];
  /** PHASE-2 SEAM (see world/walk.ts): a non-convex layout's walkability model.
   *  Undefined for the convex layouts (plains, bridge-islands) — those rely on the
   *  classic bounds-minus-blocking-discs model in World.clampPos. A true island/
   *  maze/rooms generator will populate this so clampPos / samplers / AI program
   *  against the WalkField instead of the rect/ellipse hull. */
  walk?: WalkField;
  /** Air-pocket discs (underwater zones): centre + radius, surfaced so the renderer
   *  can draw a clean circular wash + rising bubbles over the chunky grid cells. */
  airPockets?: { x: number; y: number; r: number }[];
  /** Plan structures raised in this zone (rects/roofs/doors/slots) — see
   *  PlacedStructure. Absent when the zone rolled none. */
  structures?: PlacedStructure[];
  /** WAKE HERE: a plan structure's declared arrival point (CellSpec.spawn).
   *  loadZone places parties here when they arrive WITHOUT a back-portal
   *  (fresh run, respawn) — zoneEntry itself stays the geometric entry so
   *  spawn reachability, hazard clears and the perf walk keep their ground. */
  spawnAt?: Vec2;
  /** Deliberately foot-unreachable areas (jump/blink pockets) — spawn policy +
   *  the reachability invariant read these; the renderer may hint them. */
  pockets?: { x: number; y: number; r: number }[];
  /** Landmark-seeded entities (pit dwellers) — loadZone spawns them with the
   *  base population (memory-captured like every other resident). A row's
   *  `ambush` arms the instance as a waiting ambusher (the penned herd).
   *  `tier` is the STORY an aloft landmark (LandmarkDef.siteTier) sampled the
   *  seat on — recorded at gen so the materializer can seat the body on its
   *  own floor (a story-blind spawn on a butte top wears tier 0 and the mover
   *  contract snaps it off the rim). */
  landmarkSpawns?: SpawnSeat[];
  /** SECRET HOLLOWS (the hollows fabric, stampHollows): sealed pockets and
   *  through-wall passages hiding inside the wall mass behind brittle seams.
   *  The world consumes these (World.openHollow) — carve, reveal, memory. */
  hollows?: HollowSpec[];
  /** MOVING-HAZARD LANES (the track fabric, engine/tracks.ts): authored at
   *  generation (landmark builders, recipes) so the groove bakes under the
   *  blade. World.loadZone places these; ZoneMsg ships them; rider motion
   *  derives from the synced clock — the geometry is the whole wire. */
  tracks?: TrackSpec[];
  /** TRAPWORK MECHANISMS (the trapworks fabric, engine/trapworks.ts):
   *  trigger→effect rows authored at generation (the interiors' trap pass
   *  lays plates, rays, runways and grooves with full room/corridor
   *  knowledge). World.loadZone places them; sprung state is transient. */
  trapworks?: TrapworkSpec[];
  /** AUTHORED VENTS (the geyser fabric, engine/geysers.ts): GeyserSpec rows a
   *  recipe/builder seated at generation (the lake's offshore metronome).
   *  World.bootGeysers anchors them on the zone's salted stream beside the
   *  theme's own count-rolled vents; transient like the field. */
  authoredVents?: GeyserSpec[];
  /** THE BOSS SEAT (GenCtx.bossSeat): where a 'boss' objective stands its
   *  ask when the recipe names one — World.loadZone spawns the boss there
   *  instead of a far point (the vent cauldron seats its maw IN the vent). */
  bossSeat?: Vec2;
  localeReport?: import('./localeGen').LocaleReport;
  /** SEALED ANNEX FACES (the growing zone — Secrets Movement II): one row
   *  per dormant BoundsPiece the mint rolled, seated by stampAnnexFaces.
   *  The world consumes these (World.annexReveal) — carve, furnish, memory. */
  annexes?: AnnexSpec[];
}

/** One secret carved inside the wall mass (the HOLLOWS fabric). The pocket's
 *  cells keep their native wall kind — identity is the disguise; this record
 *  is the only thing that knows the wall is lying. */
export interface HollowSpec {
  /** Stable per-layout id ('hollow_0'…) — persistence + co-op key on it. */
  id: string;
  /** The reveal registry entry (data/hollows.ts) that furnishes the pocket. */
  kind: string;
  /** World-space carve rect (pocket + doorway face): repainted to ground by
   *  World.openHollow when the seam gives. */
  rect: { x: number; y: number; w: number; h: number };
  /** Seam positions (a pocket has one; a passage one at each end). */
  seams: Vec2[];
  /** Per-hollow seed — reveal contents draw from their own stream, so a
   *  remembered reveal re-furnishes identically. */
  seed: number;
}

/** One sealed ANNEX face + its recorded carve (the growing zone — Secrets
 *  Movement II; kinds in data/annexes.ts). While sealed, a grid annex's
 *  cells keep their native wall kind (the hollows doctrine — identity is
 *  the disguise) and a convex annex is simply outside the active union;
 *  this record is what World.annexReveal repaints and furnishes when the
 *  face gives. Deterministic per layout — the co-op wire ships it whole
 *  (seedless: the furnish stream reads the BoundsPiece row host-side). */
export interface AnnexSpec {
  /** The BoundsPiece this face unseals (ZoneDef.annexes row id). Chain
   *  children ('ax0.1'…) are recorded here too but their face doodads are
   *  planted at the PARENT's reveal — a doodad standing in dormant space
   *  would draw over the void band. */
  piece: string;
  /** The registered annex kind (data/annexes.ts) — face look + furnish. */
  kind: string;
  /** The face doodad's seat (the seam tell; world coords). */
  face: Vec2;
  /** GRID zones: world-space rects the reveal repaints to 'ground' — the
   *  interior chamber + the mouth run through the sealing mass. Convex
   *  zones omit (bounds admission is the whole reveal). */
  carve?: { x: number; y: number; w: number; h: number }[];
  /** The furnishable interior (content scatter bounds; world coords). */
  rect: { x: number; y: number; w: number; h: number };
}

// PLACEMENT RULES — the single per-kind registry that decides everything about how
// a doodad PLACES and COLLIDES, so adding a kind is ONE row, not edits across four
// hand-synced lists (the old OVERLAP_SOLID + blocksMovement + blocksProjectiles +
// scattered spacing/areaFreeOf literals). Pure data; everything below derives from it.
//
//   overlap : 'solid'  — spaced off other solids; in a grid zone it must land on
//                        walkable ground (no boulder embedded in a wall).
//             'ground' — a terrain overlay (mud/water/lava): merges freely, gates
//                        nothing. (walkOnly opts a decorative overlay onto walkable
//                        ground so it stays inside carved chambers.)
//             'inert'  — blocks the body (chasm/vines) but never participates in the
//                        solid-overlap check (preserves today's placement exactly).
//             'trigger'— a non-blocking interaction point (cave mouth) kept on
//                        walkable ground.
//   spacing  — min gap from other SOLIDS when placed via findSpot.
//   forbidOn — ground kinds this may NOT sit inside (a vent won't spawn in a lake).
//   walkOnly — in a GRID zone, reject non-walkable cells (defaults true for
//              solids/triggers; ground/inert opt in).
type OverlapClass = 'solid' | 'ground' | 'inert' | 'trigger';
/** How a ground kind POURS (DoodadRule.pour) — every knob data, per kind:
 *  a package kind opts into contiguous bodies with one row, no engine edits. */
export interface PourSpec {
  /** Rim wobble amplitude as a fraction of the body radius (default 0.3). */
  wobble?: number;
  /** Body radius multiplier over the stamp's rolled R, so a poured footprint
   *  matches the reach the old satellite scatter had (default 1.5). */
  scale?: number;
  /** Keep one full-size disc under the lattice at the pour's heart, so
   *  body-aware depth (groundAt penetration past LIQUID_CFG.deepInset)
   *  survives the pour — the pond keeps its deep middle (default false;
   *  meaningful for any liquid row whose region distinguishes wade/swim —
   *  standStatusDeep: water's own lane and THE DEPTH LEDGER's alike). */
  depthCore?: boolean;
  /** Fuse reach in grid cells: same-kind bodies within ~2×this many cells
   *  of each other merge at the zone-level close pass (fuseGroundBodies);
   *  0 opts the kind out — blocking kinds default to 0, because
   *  auto-bridging two blockers could choke a corridor the navigability
   *  net would then have to chew back open (default 1 for poured kinds). */
  fuseGap?: number;
  /** Max extra clearance (px) a GUARD TRIM recedes by, cell-noised (default
   *  POUR_CFG.bankWobble; 0 restores exact trims). A guard's boundary is a
   *  straight rect/disc edge, and an exact cell trim against it guillotines
   *  the pour dead straight — the wobble laps the trimmed bank organically.
   *  Trim-only-MORE: the guard contract itself never loosens. */
  bankWobble?: number;
}

/** Modular pour defaults — every knob a PourSpec row can override. */
export const POUR_CFG = {
  /** Guard-trim bank wobble: max extra recession (px) off a reservation/
   *  portal/forbid boundary. Without it two ponds trimmed by one route
   *  corridor shared a single RAZOR line across the zone — the "straight
   *  horizontal (or vertical) line with two differently shaded sections"
   *  playtest sighting. */
  bankWobble: 52,
  /** Feature size (px) of the bank-wobble noise — a few cells, so the lap
   *  reads as shoreline, not dither. */
  bankWobbleScale: 96,
} as const;

/** THE COHERENCE DIALS — modular defaults for the clearway/habitat fabric
 *  (never inline literals): pad = extra daylight between a way and the bodies
 *  beside it; fordBodyR = a decked liquid disc BIGGER than this is a real
 *  body, so the way FORDS it (road yields, water marked shallow) instead of
 *  splicing a pond-sized hole; habitatReach = default "near its ground"
 *  distance; wildRun = how many discs one overgrown stretch swallows. */
export const COHERENCE_CFG = {
  clearwayPad: 6,
  fordBodyR: 56,
  habitatReach: 140,
  wildRun: [3, 7] as [number, number],
  /** Reclaiming flora planted along wild runs (chance per wild disc, and the
   *  ground kinds it draws from — walkable cover only, never blockers). */
  wildFlora: { chance: 0.45, kinds: ['fern', 'brush', 'grass'] as DoodadKind[] },
  /** Reservation pad around a reserved way's LIVE discs (layTraveledWay
   *  reserve) — matches the reach the old reserveArtery sausage gave a
   *  30-half-width trail. Wild stretches reserve nothing: what the wood won
   *  back, the landmark rolls may crowd too. */
  wayReservePad: 38,
};

/** A TRAVELED WAY's right-of-way (the clearway fabric). A ground kind carrying
 *  this claims the corridor its discs cover: body-blocking scatter placed later
 *  routes around it (findSpot/roof-sweep gate), scatter placed EARLIER is
 *  carved off it by sweepClearways (exemptions mirror the portal splice:
 *  keep-tagged pieces, doors, plan-structure rects — plus 'clearway'-waived
 *  pieces and spanning bridges). Overgrown (wild) discs opt out per stretch —
 *  the deep wood wins some ground back. */
export interface ClearwaySpec {
  /** Extra clearance beyond disc-touch (default COHERENCE_CFG.clearwayPad). */
  pad?: number;
  /** Liquid/soft ground the way DECKS OVER (a causeway): ground discs of
   *  these kinds under the way are spliced so the path is truly clean ground
   *  — the riverland crossing discipline, generalized. A body disc fatter
   *  than COHERENCE_CFG.fordBodyR fords instead (the WAY yields there and the
   *  body is marked shallow — the path dips through a wade, never a swim). */
  decks?: DoodadKind[];
  /** Ground that CUTS the way (the way yields): a road stops at lava's edge
   *  and resumes beyond — a floating gravel strip over a pit or a flow is a
   *  draw error, not a crossing. Inert blockers (chasm) belong here too:
   *  spanning them honestly is the bridge fabric's job (DoodadRule.spans). */
  yieldsTo?: DoodadKind[];
}

/** GROUND AFFINITY (the habitat fabric): this kind belongs to a context —
 *  live kelp wants water, not a dry meadow. Placement refuses candidates with
 *  no qualifying ground within reach; AQUATIC zones (ZoneDef.aquatic — the
 *  whole arena is seabed) satisfy trivially; a stamp may waive per row
 *  (rules.ignore 'habitat') for a biome that is DELIBERATELY inundated, whose
 *  pieces then carry the waive tag genqa honors. The dry-land vocabulary
 *  (kelp_wrack, bleached_coral — where the tide LEFT things) declares no
 *  habitat: it IS the coherent dry read. */
export interface HabitatSpec {
  /** Ground kinds that satisfy the affinity (any one within reach). */
  near: DoodadKind[];
  /** Max distance from the candidate to a qualifying disc's rim (default
   *  COHERENCE_CFG.habitatReach). */
  reach?: number;
}

/** Bounds of the timber palisade painter, in doodad radii. */
export const PALISADE_FACE = { hw: .85, hh: .85, orient: 'fixed' } as const;

export interface DoodadRule {
  overlap: OverlapClass;
  blocksMove?: boolean;
  blocksShot?: boolean;
  /** Blocks LINE OF SIGHT (AI vision) independently of shots. Defaults to
   *  blocksShot, so every existing kind keeps today's behavior; a WINDOW frame
   *  sets blocksMove true + blocksSight false (see through, walk into). */
  blocksSight?: boolean;
  /** Optical density of walk-through foliage. Eyes cross a finite depth;
   * feet and shots are unaffected. This grants no personal concealment. */
  sightCover?: number;
  /** CASTS A DRAWN VISION SHADOW (render/vis/sightVeil.ts): the sight veil
   *  throws positional occlusion dark behind this kind from the local hero's
   *  eye. Defaults to blocksShot && blocksSight — a body that stops both
   *  arrows and eyes is solid to LOOK past (trunks, boulders, masonry piers);
   *  see-through or walk-through kinds (window frames, kelp, the hearth)
   *  never shadow. Purely visual — engine LoS keeps its own honest ray; this
   *  row only shapes the drawn horizon. Override either way per kind.
   *
   *  The GRADED row is for LOW-PROFILE kinds — bodies a standing eye honestly
   *  sees OVER (fire-ring stones, headstones): strength AND shadow length
   *  scale by `clamp((radius − minR) / (softR − minR)) × mul`, so a knee-high
   *  prop breathes a short faint gloom while the same KIND at boulder size
   *  (past softR) keeps its full dark. A graded row is an explicit opt-in;
   *  {} alone means full strength (all defaults). Resolved once per occluder
   *  gather via sightShadowFrac — drawn and label-tested through the SAME
   *  number, so text can never disagree with pixels about a soft shadow. */
  sightShadow?: boolean | { minR?: number; softR?: number; mul?: number };
  /** INTERACTABLE REVEAL (render/vis/sightVeil.ts): the sight veil punches a
   *  feathered disc of visibility over this kind after every shadow layer,
   *  so the object stays discernible through the dark — a door sits ON the
   *  wall plane and must never read as wall. `true` takes the veil's
   *  defaults (VIS_CFG.sightVeil.pierceRadius/pierceStrength); a row tunes
   *  either. Render-only, like sightShadow — the engine ray never reads it. */
  veilPierce?: boolean | { radius?: number; strength?: number };
  spacing?: number;
  forbidOn?: DoodadKind[];
  walkOnly?: boolean;
  /** May this kind stand over VOID-LIKE region cells (!walkable && !blocks —
   *  cloud_void, flux_void, chasm 'void', 'abyss')? Default NO for EVERY
   *  kind: nothing floats over open sky or a pit unless its rule says so (a
   *  bridge plank, a hanging bloom would opt in). One data flag per kind =
   *  the whole ground-required methodology, all zones. */
  voidOk?: boolean;
  /** THIS KIND WARMS (World.updateWindchill): standing within reach of it
   *  sheds windchill — the campfire/hearth/brazier classifier, one data flag
   *  per kind (the habitat/fuel idiom). `true` = WINDCHILL_CFG.warmReach;
   *  a number = that radius in world units. Lit fires only — a cold fire
   *  ring is a ledger, not a hearth. */
  warms?: number | true;
  /** ROOF-GRADE SHELTER (World.underRoofAt): bodies inside this kind's FULL
   *  disc count as UNDER A ROOF — sky-borne strikes pass over them
   *  (Zone.spareRoofed: the burn rain, storm bolts, meteors), the gale
   *  becalms in its lee, the heat-shade holds. Drawn == tested at the full
   *  radius: an overhang's LIP reaches past its solid body (bodyScale), so
   *  you stand UNDER the shelf, never in it. One data flag per kind; the
   *  Scald Basin's sinter_overhang is the debut (the burn rain's roofed
   *  counterplay — charter §4a). */
  shelter?: boolean;
  /** Renderer occlusion (fake-2D depth): when the LOCAL hero stands within
   *  `radius + pad` of this doodad, its draw fades toward `alpha` so the
   *  character reads through the canopy. Data-driven per kind. */
  occlude?: { pad?: number; alpha?: number };
  /** VEIL (engine/veil.ts): this kind's crowns MERGE into contiguous canopy
   *  PATCHES that hide everything beneath them — near-opaque until the local
   *  hero walks under the patch, when the whole mass opens. Concealment is
   *  gameplay, not just pixels: aim assist can't hold a foe under a patch the
   *  viewer isn't inside, and `standStatus` (the fogveiled pattern) wears on
   *  anyone beneath the leaves. Composes with `occlude` (the per-crown
   *  self-fade still opens the tree directly overhead). One row per kind. */
  veil?: VeilSpec;
  /** This kind is INDEX-PAIRED with a parallel gen-list (cave_entrance ↔
   *  caveSeeds): only its dedicated stamp may emit it — clusters/legends/fx
   *  layers are validator-forbidden from placing it (the zip would shear). */
  seedPaired?: boolean;
  /** A STANDING HAZARD this kind always carries — attached at zone load with a
   *  randomized first cooldown (World's rule-effect pass). THE data seam for
   *  environmental hazards: lava's heat wash, a leyline node's element surge —
   *  one row here instead of a kind-keyed engine special case. */
  effect?: DoodadEffect;
  /** CONTACT PAYLOAD (the track fabric, engine/tracks.ts): touching this
   *  kind's hit surface applies the one moving-hazard payload grammar —
   *  typed mitigated damage, a status, a weight-scaled radial shove (the
   *  bumper). Tested against hitSurfaceOf, so drawn == tested; swept by
   *  World.updateTracks beside the lane riders. A bumper is a rider that
   *  never left home. */
  contact?: TrackPayload;
  /** ENGULFING terrain: when a stamp lays this kind, earlier solids/triggers
   *  its discs cover are spliced (a boulder hovering over a fresh chasm is a
   *  draw error). FALSE keeps the lapping look (a pool around its boulders).
   *  Deliberate overlaps stay available via stamp rule-breakers (`keep`). */
  swallowsSolids?: boolean;
  /** PHYSICAL BODY as a fraction of the visual radius. A tree's TRUNK blocks
   *  movement and shots at radius × bodyScale while its full-radius CANOPY
   *  still occludes, shades, and blocks AI sight — so you walk (and fight)
   *  UNDER the leaves. Omitted = the whole disc is solid (today's kinds). */
  bodyScale?: number;
  /** OBLONG BODY (the hit-surface fabric, engine/shapes.ts): this kind's true
   *  surface is a RECT, half-extents `hw`/`hh` as fractions of the channel
   *  radius (bodyRadiusOf for feet/shots, full radius for sight), oriented by
   *  the instance's spin (`rot`, the default) or facing (`dir`) plus a fixed
   *  `angle` offset — so a bench blocks as the plank you see, not as an
   *  invisible circle swallowing the path beside it. `orient: 'fixed'` pins
   *  the rect to the world axes (+ `angle` alone) for painters that draw
   *  UNSPUN (the palisade square) or only LEAN by sin(rot)·ε (fin blades,
   *  the hellforge) — spinning those surfaces by raw rot would break the
   *  pixels-are-the-contract identity. One row per kind; a per-instance
   *  Doodad.hitbox (doors) overrides entirely. Keep the painter and the
   *  fractions in agreement — the drawn footprint IS the contract. */
  surface?: { hw: number; hh: number; orient?: 'rot' | 'dir' | 'fixed'; angle?: number };
  /** Optional painted face for terminal projectile art on a rounded gameplay collider. */
  shotEndFace?: DoodadRule['surface'];
  /** SEED-ROLLED ROCK FORM (engine/rockForms.ts): this kind's surface derives
   *  PER INSTANCE from the same mono/split/outcrop roll the boulder painter
   *  draws — a split stone blocks as two lobes, an outcrop's satellites block
   *  where they sit. Cluster chance + spire flag live HERE and the painter
   *  prefers them over its visual params, so look and collision cannot
   *  drift. Wins over `surface`; a per-instance hitbox still overrides. */
  rockForm?: RockFormSpec;
  /** BRITTLE: a lifeless breakable — no life bar, no kill ladder; it POPS.
   *  Pure data: any kind (or a package/legend kind via registerDoodadRule)
   *  becomes a pot, a crumbling plug, or a secret door with one row. */
  brittle?: BrittleSpec;
  /** THE DISSOLUTION GRAMMAR (engine/dissolve.ts — docs/engine/dissolution.md):
   *  HOW this kind comes apart when it breaks — the motion (crumble / give
   *  way / shatter / burst / dissolve), its cut, its debris kind and fade,
   *  its accent voice — one data row; a kind names only its motion or its
   *  material and inherits the rest (DISSOLVE_MATERIALS). Consumed by
   *  World.dissolveBreak after the brittle pop's tested work (and by the
   *  harvest settle); a kind wearing this row carries NO brittle text/warn
   *  (THE RETIREMENT CENSUS, probe_dissolve). */
  dissolve?: DissolveSpec;
  /** THE RAMPAGE FABRIC's per-kind override (engine/rampage.ts). Absent =
   *  DERIVED: any STANDING body (a rule that blocks movement, shots, or
   *  sight) may be temporarily crushed by a rampager, state-carrying and
   *  load-bearing kinds refusing structurally (doors, wells, hollow seals,
   *  pits, spans, seed-paired mouths, brittle kinds — see fellableDoodad).
   *  `false` = an authored refusal (the wyrm's own coil walls: overlay-owned
   *  state must never be crushed out from under its ledger); `true` = opt a
   *  non-blocking kind in (crushable brush that flattens underfoot). */
  fell?: boolean;
  /** RESONANCE: struck stone RINGS (the Karst Country's noise fabric). Any
   *  strike that plays the surfaces — and any brittle pop — TOLLS this kind:
   *  a lure ping at the doodad draws the idle zone toward the sound and
   *  already-roused kin go on alert toward it. Fighting quietly (single-
   *  target discipline, skirting the stones) becomes a build consideration.
   *  Pure data per kind; engine cadence in RESONANCE_CFG (world.ts). */
  resonance?: ResonanceSpec;
  /** SPANS hazards: this kind negates chasm blocking where it lies — the
   *  bridge contract. World.bridges collects spanning doodads by THIS flag,
   *  never by kind literal, so a package's rope crossing or a brittle rotten
   *  plank joins the same physics with one row. */
  spans?: boolean;
  /** FALL-ABLE PIT (the pitfall fabric, engine/pitfall.ts): this kind's
   *  interior is a DROP, not a wall — bodies grasp its lip (the aetherial
   *  cloud-edge law), can be shoved past it, and falls resolve through the
   *  named REGION row's boundary policy ('chasm' / 'void' / 'abyss' — or the
   *  zone's ZoneTheme.pitfall override: descend one stratum, classic rim
   *  scramble, whatever the data says). Kind-level; the per-stamp
   *  Doodad.fall boolean overrides either way. Gen-time behavior is
   *  UNCHANGED (blocksMove stays true: placement spacing, navigability and
   *  AI pathing all still treat the pit as impassable — you route around a
   *  hole exactly like a wall; only the RUNTIME mover knows the difference
   *  between stone and a long way down). */
  fall?: { region: string };
  /** TRAVELED WAY (the clearway fabric): this ground kind claims right-of-way
   *  — see ClearwaySpec. One row turns any package's flagstone way or bone
   *  road into a corridor scatter respects and liquids yield to. */
  clearway?: ClearwaySpec;
  /** GROUND AFFINITY (the habitat fabric): this kind belongs near listed
   *  ground — see HabitatSpec. One row keeps a package's new flora coherent
   *  everywhere, no per-tileset gating required. */
  habitat?: HabitatSpec;
  /** FUEL: what an advancing front's consumption reads (the creep fabric's
   *  FrontConsumeRow.fuel — a wildfire eats 'kindling' and 'timber' rows
   *  as it passes, leaving remnants). One word of classification on the
   *  rule, exactly the habitat idiom: the kind declares WHAT it is; which
   *  front eats it and what it leaves stay data on the front's row. */
  fuel?: string;
  /** POURED BODY: blob stamps of this GROUND kind stop scattering big
   *  overlapping circles and instead rasterize ONE organic mask (wobbled
   *  radial core + lobes) emitted through the shared paintLiquid lattice —
   *  the exact geometry landmark recipes pour, so stamps, clusters, fx
   *  layers and landmarks converge on cohesive contiguous bodies. The
   *  zone-level fuse pass (fuseGroundBodies) then closes sliver gaps between
   *  near-touching bodies of the same kind + flags. Ground kinds only. */
  pour?: PourSpec;
  /** HAZARD GROUND: structure/landmark/camp siting refuses to stand on this
   *  kind (the derived hazardGrounds() list — was a literal array). A
   *  package's new pit or pool joins the siting rules with one word. */
  hazardGround?: boolean;
  /** MUTABLE by world events: an Incursion's doodad_mutation may graft onto
   *  this kind (world.ts eldritchMutateDoodads). A derived predicate, never
   *  a literal id set in engine paths. */
  mutable?: boolean;
  /** SHRUB-FAMILY SPIN: blob pieces of this kind roll a per-piece rotation
   *  at stamp time (stampBlob). The rot draw stays CONDITIONAL on this flag
   *  so every unflagged kind keeps its exact historical rng sequence. */
  spin?: boolean;
}

/** How a lifeless breakable gives way (World.popBrittle executes it). */
/** One face of a brittle WAKE (BrittleSpec.spawn): who was really inside.
 *  In the pool (array) form, `w` weights the face rolled per break. */
export interface BrittleSpawn {
  monster: string;
  count?: [number, number];
  chance?: number;
  /** Pool weight (array form only; default 1). */
  w?: number;
  // THE EMERGENCE GRAMMAR (engine/emerge.ts): a wake's bodies BURST OUT of
  // the breaking host (World.emergeBody, host lane) — the old per-row
  // caption ("the dead wake!") retired with the motion; a def-level
  // MonsterDef.emerge row may still re-shape the arrival.
}

export interface BrittleSpec {
  /** What sets it off — any listed trigger fires:
   *  'hit'   = any STRIKE connects: a projectile in flight (the flight step
   *            probes it) or any damaging skill area washing over it — arcs,
   *            sweeps, novas, cones, grounds, leaps, blasts — through the
   *            shared strike-surface seam (World.strikeSurfaces), each with
   *            its own victim geometry. DoT seepage never pops anything;
   *  'near'  = a player-team body inside `reach` (instant, or `dwell`-gated);
   *  'touch' = body contact (walk through a pot and it goes). */
  on: ('hit' | 'near' | 'touch')[];
  /** 'near' reach in world units (default 40). */
  reach?: number;
  /** Sustained seconds inside reach before 'near' fires — a secret wall
   *  gives to a lingering press, not a jog past. Default 0 = instant. */
  dwell?: number;
  /** Chance to spill a life/mana orb (the barrel tradition). */
  orbChance?: number;
  /** Chance to drop a gem (secret pockets pay for the finding). */
  gemChance?: number;
  /** Spill raisable CORPSES (the shallow grave / the plague cart): fuel for
   *  the corpse economy, minted like Exhume's (CORPSE_CFG stand-in life).
   *  `monster` is the defId the bodies claim to be. */
  corpses?: { monster: string; count: [number, number]; chance?: number };
  // (M-SPILL: the spill's old caption retired — the bodies TUMBLE out of the
  //  breaking host, a drawn arc from the seat — docs/design/show-dont-tell.md §3c.)
  /** Carve the walk grid open in this radius on break — a crumbling plug
   *  unblocks itself; a secret wall carves INTO the wall face behind it. */
  carve?: number;
  /** What the break LEAVES BEHIND: a doodad kind pushed at the wreck's seat
   *  (THE QUIET RECLASS — the crumble shows and the dust REMAINS; a reveal
   *  face collapses into its own rubble pile instead of vanishing). Give the
   *  remains kind a non-blocking rule ('inert'/'ground') so the wreck never
   *  re-seals the way it just opened. */
  remains?: string;
  /** Break flavor: floating text + flash tint. */
  text?: string;
  color?: string;
  /** POP DRESS: reshape the break's flash. `haze` swaps the pale blast for
   *  the HEAT-HAZE RING (Flash.haze, a renderer flash STYLE beside
   *  bolt/meteor/beam — faint wobbling refraction rings + rising shimmer
   *  ticks, no fill, no glow; the value scales the wobble): the mirage
   *  kit's death breath. radius/life override the stock d.radius×2.2 /
   *  0.3s. Any brittle kind may wear one, and event-spawn rings can adopt
   *  the same flash style in a later pass. */
  pop?: { haze?: number; radius?: number; life?: number };
  /** One-shot flavor the first time a dwell clock STARTS ticking — the creak
   *  before the drop, the hollow knock behind the stone. THROTTLED per warn
   *  LINE, not per doodad (World.brittleAccrue): a span is MANY planks, and
   *  every board speaking its own first tread would stack the same words
   *  into unreadable spam — one line speaks at most once per `warnEvery`
   *  while the clocks accrue silently underneath. */
  warn?: string;
  /** Seconds between repeats of this spec's warn line (default
   *  BRITTLE_WARN_EVERY, world.ts). A long slow hazard can murmur oftener
   *  or rarer by dialing this — data, never a code change. */
  warnEvery?: number;
  /** Break exhales a FUME: a lingering hazard cloud minted from the named
   *  ground skill (default the reference fume, toxic_cloud) at the wreck.
   *  Radius/linger/damage ride this data; the cloud runs the normal ground-
   *  zone pipeline (ticks, exposure grace, Foresight telegraphs), so a gas
   *  pod is a pot that says one more word. */
  fume?: { skillId?: string; radius?: number; linger?: number; tickInterval?: number;
    dmgMult?: number; delay?: number; color?: string;
    /** THE EFFECT VOICE of the pop (mintHazardCloud opts.fx — e.g.
     *  'sporeburst'); unset keeps the classic costume. */
    fx?: string };
  /** Break WAKES something: monsters spawned at the wreck — urn ambushes,
   *  hive husks. `chance` gates the whole clutch; `count` rolls per break.
   *  ARRAY form = a weighted POOL: ONE row is drawn by `w` per break (then
   *  its own chance gates the clutch exactly as ever) — an ambush has a
   *  single nature, never a mixed crowd. The caravan lie belongs to the
   *  stalkers most days and to the Sirocco Court when the heat is in the
   *  mood; any faction can buy into any wreck with one row. */
  spawn?: BrittleSpawn | BrittleSpawn[];
  /** COLLAPSE: the doodad WAS the footing (a rotten span over a drop).
   *  Bodies riding it when it goes take the fall recovery — confined to the
   *  hazard's edge ('edge', default) or returned to safe ground
   *  ('lastNode') — with the fall's damage. Bodies a surviving span still
   *  holds are spared by the physics itself, not by a special case. */
  collapse?: { to?: 'edge' | 'lastNode';
    damage?: { amount?: number; pctMaxLife?: number; type?: string; canKill?: boolean } };
  /** SYMPATHETIC DOMINO SHATTER: breaking this fragile cluster propagates an
   *  instant acoustic fracture to sibling `sympatheticRadius` brittles within
   *  this radius on the same story (bounded cascade). */
  sympatheticRadius?: number;
  /** MICRO-SURFACE / ELEMENTAL SPLASH: instant arena interaction on break
   *  ('tar' slick / fire-ignitable, 'brine' scorch/burn douse + enemy soak,
   *  'frost' chill ring, 'gloam_light' Gloaming light refill + stealth reveal,
   *  'sap' sticky root, 'static_arc' nearest-foe shock snap, 'life_bias' life orb). */
  splash?: 'tar' | 'brine' | 'frost' | 'gloam_light' | 'sap' | 'static_arc' | 'life_bias';
  /** SQUISHABLE BROOD BURST: scatters harmless underfoot-squishable critters. */
  squishBurst?: { count: [number, number] };
  /** UNDER-RUBBLE SURPRISE: small chance on mundane natural mounds (!curioCoverId)
   *  to uncover a loose vault-glint or an armed rusted_snare beneath. */
  surpriseChance?: number;
  /** UNIFIED BREAKABLE LOOT LIST: leveled `LOOT_TABLES` id resolved on pop
   *  (handling `nothing`, single `orb` / flask-charge sustain, low-quantity
   *  `ilvl`-scaled `essence`, standard `item` gear, and rare `rough` Memory
   *  units). `miTheme` is set ONLY on curios/wreckage whose theme emanates
   *  monster faction or elemental/eldritch power. */
  loot?: { table: string; miTheme?: string };
}

/** A struck-stone RING (DoodadRule.resonance): how far the toll carries and
 *  how often one stone may sound. All fields optional — the engine defaults
 *  live in RESONANCE_CFG (world.ts), so a kind opts in with `resonance: {}`. */
export interface ResonanceSpec {
  /** Lure + alert radius the toll carries (default RESONANCE_CFG.radius). */
  radius?: number;
  /** Seconds this one stone won't ring again (default RESONANCE_CFG.cooldown). */
  cooldown?: number;
  /** THE TOLL's voice (THE EFFECT VOICE): 'toll' (thin rings expanding to
   *  the lure reach — drawn == tested) by default; 'thrum' for a buzzing
   *  body (the skep). The old caption ("the spire sings…") retired — the
   *  rings ARE the toll (docs/design/show-dont-tell.md §3d, M-TOLL). */
  voice?: string;
  /** Toll tint — the ring's color (default limestone grey). */
  color?: string;
}

/** Inside (or overlapping) a placed plan-structure's rect? THE structure
 *  exemption every outcome-side splice shares (portal clears, clearways —
 *  and genqa mirrors it): a fixture answers to its own siting probes, never
 *  to a splice. */
function inStructureRect(ctx: GenCtx, d: Doodad): boolean {
  return (ctx.structures ?? []).some(st =>
    d.pos.x > st.rect.x - d.radius && d.pos.x < st.rect.x + st.rect.w + d.radius
    && d.pos.y > st.rect.y - d.radius && d.pos.y < st.rect.y + st.rect.h + d.radius);
}

/** THE CLEARWAY SWEEP (order-independent, the sweepForbiddenGround pattern):
 *  the outcome half of the traveled-way contract — findSpot's clearway gate
 *  catches what it can see; this catches every other path, whoever laid
 *  what, whenever. Three passes:
 *   1. the way YIELDS: way discs over ground that cuts them
 *      (ClearwaySpec.yieldsTo) are removed — no gravel floating on lava, no
 *      strip pretending across a rent (spanning honestly is the bridge
 *      fabric's job).
 *   2. the way DECKS: soft wet ground under the way (ClearwaySpec.decks) is
 *      spliced causeway-style — the riverland crossing discipline,
 *      generalized; the water laps a clean-parted bank. EXCEPT a true BODY
 *      (disc fatter than COHERENCE_CFG.fordBodyR — a pour's depth heart):
 *      there the way FORDS — its discs over the body drop and the body
 *      marks `shallow`, so the path dips through a wade, never a swim, and
 *      never a pond with a disc-shaped hole.
 *   3. the way CLEARS: body-blocking solids standing on a live (non-wild)
 *      way disc are spliced. Exemptions mirror the portal-clear splice
 *      EXACTLY (`keep`, doors, plan-structure rects — the aligned-contract
 *      lesson) plus the fabric's own: 'clearway'-waived pieces (an authored
 *      blockade ACROSS the road is a story, not a bug) and spanning bridges.
 *      OVERGROWN (wild) stretches clear nothing — the wood keeps what it
 *      won back, and genqa exempts exactly the same set.
 *  Coarse-bucketed so a mega-zone stays O(n); draw-free (no rng), so zones
 *  without traveled ways stay byte-identical. */
function sweepClearways(ctx: GenCtx): void {
  const wayKinds = clearwayKinds();
  if (!wayKinds.size) return;
  const ways = ctx.doodads.filter(d => wayKinds.has(d.kind));
  if (!ways.length) return;
  const CELL = 96;
  const keyOf = (x: number, y: number): number =>
    Math.floor(x / CELL) * 100000 + Math.floor(y / CELL);
  const doomed = new Set<Doodad>();

  // Bucket the TERRAIN (ground + inert — decks/yieldsTo name terrain kinds)
  // once; passes 1 and 2 query locally around each way disc.
  const terrain = new Map<number, Doodad[]>();
  let maxTerrainR = 0;
  for (const g of ctx.doodads) {
    if (wayKinds.has(g.kind)) continue;
    const cls = doodadRule(g.kind).overlap;
    if (cls !== 'ground' && cls !== 'inert') continue;
    const k = keyOf(g.pos.x, g.pos.y);
    const list = terrain.get(k);
    if (list) list.push(g); else terrain.set(k, [g]);
    if (g.radius > maxTerrainR) maxTerrainR = g.radius;
  }
  const eachTerrainNear = (c: Doodad, reach: number, fn: (g: Doodad) => void): void => {
    const r = c.radius + maxTerrainR + reach;
    const x0 = Math.floor((c.pos.x - r) / CELL), x1 = Math.floor((c.pos.x + r) / CELL);
    const y0 = Math.floor((c.pos.y - r) / CELL), y1 = Math.floor((c.pos.y + r) / CELL);
    for (let bx = x0; bx <= x1; bx++) {
      for (let by = y0; by <= y1; by++) {
        const list = terrain.get(bx * 100000 + by);
        if (list) for (const g of list) fn(g);
      }
    }
  };

  for (const c of ways) {
    const cw = doodadRule(c.kind).clearway!;
    // PASS 1 — the way yields.
    if (cw.yieldsTo?.length) {
      eachTerrainNear(c, 0, (g) => {
        if (doomed.has(c) || !cw.yieldsTo!.includes(g.kind)) return;
        if (dist(c.pos, g.pos) < c.radius + g.radius) doomed.add(c);
      });
      if (doomed.has(c)) continue;
    }
    // PASS 2 — deck or ford.
    if (cw.decks?.length) {
      const pad = cw.pad ?? COHERENCE_CFG.clearwayPad;
      eachTerrainNear(c, pad, (g) => {
        if (doomed.has(c) || doomed.has(g) || !cw.decks!.includes(g.kind)) return;
        if (dist(c.pos, g.pos) >= c.radius + g.radius + pad) return;
        if (g.radius > COHERENCE_CFG.fordBodyR) {
          // A true body: the way fords it where it substantially crosses —
          // a mere rim-lap keeps both (the water leaking at the shoulder is
          // the look, and the wade there is honest).
          if (dist(c.pos, g.pos) < g.radius + c.radius * 0.4) {
            doomed.add(c);
            g.shallow = true;
          }
        } else {
          doomed.add(g);
        }
      });
    }
  }

  // PASS 3 — the way clears: bucket the LIVE way discs (surviving, awake —
  // wild stretches don't claim), then test every blocker's BODY against them.
  const live = new Map<number, Doodad[]>();
  let maxWayR = 0;
  for (const c of ways) {
    if (doomed.has(c) || c.wild) continue;
    const k = keyOf(c.pos.x, c.pos.y);
    const list = live.get(k);
    if (list) list.push(c); else live.set(k, [c]);
    if (c.radius > maxWayR) maxWayR = c.radius;
  }
  if (live.size) {
    for (const s of ctx.doodads) {
      if (doomed.has(s) || wayKinds.has(s.kind)) continue;
      if (!blocksMovement(s)) continue;
      if (s.keep || s.kind === 'door' || s.waive?.includes('clearway')) continue;
      if (doodadRule(s.kind).spans) continue;
      if (inStructureRect(ctx, s)) continue;
      const bodyR = bodyRadiusOf(s);
      const reach = bodyR + maxWayR + COHERENCE_CFG.clearwayPad;
      const x0 = Math.floor((s.pos.x - reach) / CELL), x1 = Math.floor((s.pos.x + reach) / CELL);
      const y0 = Math.floor((s.pos.y - reach) / CELL), y1 = Math.floor((s.pos.y + reach) / CELL);
      scan: for (let bx = x0; bx <= x1; bx++) {
        for (let by = y0; by <= y1; by++) {
          const list = live.get(bx * 100000 + by);
          if (!list) continue;
          for (const c of list) {
            const pad = doodadRule(c.kind).clearway!.pad ?? COHERENCE_CFG.clearwayPad;
            if (dist(s.pos, c.pos) < bodyR + c.radius + pad) { doomed.add(s); break scan; }
          }
        }
      }
    }
  }

  if (!doomed.size) return;
  // seedPaired zip (defensive, the sibling splices' contract): splice the
  // parallel seed entries of doomed seedPaired doodads, ordinals descending.
  const ords: number[] = [];
  let ord = 0;
  for (const d of ctx.doodads) {
    if (doodadRule(d.kind).seedPaired) {
      if (doomed.has(d)) ords.push(ord);
      ord++;
    }
  }
  for (let i = ords.length - 1; i >= 0; i--) ctx.caveSeeds.splice(ords[i], 1);
  // In-place compaction (the array reference is shared).
  let w = 0;
  for (const d of ctx.doodads) if (!doomed.has(d)) ctx.doodads[w++] = d;
  ctx.doodads.length = w;
}

/** THE TRAP PASS SEAM (the trapworks fabric's gen half): interiorGen registers
 *  layInteriorTrapworks here at module eval — a registration, not an import,
 *  because interiorGen value-imports us (registerLayout at its eval; a runtime
 *  cycle would touch our registries before they initialize). The interior
 *  generators keep their own in-recipe invocation (their rng stream must not
 *  move); this seam serves recipes that RECORD their geometry (ctx.trapGeo —
 *  the surface rooms maze) so layoutParams.trapworks meets them at the
 *  finished-grid tail, where late wall carves (plan structures) already show
 *  in the walkable truth a lane validates against. */
let TRAP_PASS: ((ctx: GenCtx, spec: TrapGenSpec, geo: TrapGeo) => void) | null = null;
export function registerTrapPass(fn: (ctx: GenCtx, spec: TrapGenSpec, geo: TrapGeo) => void): void {
  TRAP_PASS = fn;
}

/** THE UNDER-TIER PASS (engine/tiers.ts registers at eval — same one-way
 *  seam as the trap pass: tiers.ts value-imports this module, so the carve
 *  is injected rather than imported). Any recipe dials
 *  `layoutParams.underTier: '<lane>'` and the finished-grid tail sinks that
 *  registered lane beneath the zone — no recipe edits. The pass ensures its
 *  own grid AFTER its chance roll (a convex zone that rolls the layer grows
 *  one lazily; gridEnsured keeps the portal-clear splice honest below). */
let UNDER_TIER_PASS: ((ctx: GenCtx, def: ZoneDef) => void) | null = null;
export function registerUnderTierPass(fn: (ctx: GenCtx, def: ZoneDef) => void): void {
  UNDER_TIER_PASS = fn;
}

/** THE ALOFT SITER (the siteTier axis — engine/tiers.ts registers at eval,
 *  the same one-way seam as the passes above): the tier fabric's own truths,
 *  injected so the landmark sitter and the composition anchors can SEAT a
 *  claim on an upper story — `view` is makeTierView (the mover contract's
 *  resolver: drawn == sited), `floorAt` is tierFloorAt, `reaches` is the
 *  layered story-road BFS (a seat must be walkable from the entry through
 *  the stack's own links — asserted, never assumed). Absent (a harness that
 *  never loads the tier fabric): every siteTier declaration stands down
 *  LOUDLY — the dead-dial law, never a silent valley seat. */
export interface TierSiteView {
  isWalkable(x: number, y: number): boolean;
  snapToWalkable(p: Vec2): Vec2;
  regionAt?(x: number, y: number): string;
  cellSize?: number;
}
export interface TierSiting {
  view(grid: { regionAt?(x: number, y: number): string; cell?: number; cellSize?: number }, tier: number): TierSiteView;
  floorAt(kind: string | undefined, tier: number): boolean;
  /** Is this region the story's OWN ground — floor for `tier` alone, no
   *  crossing, no shared deck? The aloft CENTER's law: a dwell seat on a
   *  ramp or a rope span lies twice (the door rides the very way up, and
   *  the return would land the party on a thin crossing). Pieces may still
   *  dress onto spans; only the SEAT is sovereign. */
  sovereignAt(kind: string | undefined, tier: number): boolean;
  reaches(grid: GridWalkField, from: Vec2, to: Vec2, tier: number): boolean;
}
let TIER_SITING: TierSiting | null = null;
export function registerTierSiting(s: TierSiting): void {
  TIER_SITING = s;
}

/** THE BOULDER CHUTES (layoutParams.boulderChutes) — the mountain's rolling
 *  gauntlet, generation-meshed on the FINISHED walkable truth so ANY recipe
 *  can wear it (the overpass ledges, a massif fell, an open pass — one dial,
 *  no recipe edits). Each chute is a long straight clear run probed off the
 *  real grid: worn into the ground as a track_groove runway (the learnable
 *  tell — clearway-protected, so the sweep keeps it unpluggable), headed by
 *  a rock-pile cradle, and run by an ordinary once+rearm TrackSpec — the
 *  stone breaks loose, rolls the chute, shatters at the foot (often the
 *  gorge lip — the run ends where the ground does), and the cradle rests
 *  until the next release (tracks.ts rearm: pure of the synced clock, so
 *  every seat and every resume agree). Uncredited environment; the payload's
 *  sparesAirborne default means a leap clears the stone — dodging is the
 *  whole conversation. Zones without the param draw NOTHING (stream-safe).
 *  Spec fields (all dials): count [lo,hi]; minLen/maxLen; rider (registered
 *  track rider, default ruin_boulder); speed; rest (cradle seconds between
 *  rolls); riders (bodies per lane; default 2 on long chutes); portalClear. */
export interface BoulderChuteSpec {
  count: [number, number];
  minLen?: number; maxLen?: number;
  rider?: string; speed?: number; rest?: number; riders?: number;
  portalClear?: number;
  /** WALL-CAROMS per chute (rolled): when the probe's march is stopped by
   *  STONE (never by the open-field length cap), the run may REFLECT off the
   *  face that stopped it and keep rolling — the Bob-omb switchback. Legs
   *  shorter than `legMin` refuse the carom. 0/absent = straight runs. */
  bounces?: [number, number];
  legMin?: number;
  /** THE STONE'S STAMINA as fractions of the full run's travel time, rolled
   *  per release (TrackSpec.shatter): below 1 the stone dies mid-run at its
   *  own unpredictable point, above 1 it completes and bursts at the foot.
   *  Default [0.65, 1.25]; `false` = tireless stones (the old read). */
  shatterFrac?: [number, number] | false;
}

function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function layBoulderChutes(ctx: GenCtx, def: ZoneDef): void {
  const spec = layoutParam<BoulderChuteSpec | undefined>(def, 'boulderChutes', undefined);
  if (!spec || ctx.lite) return;
  const grid = ctx.walk instanceof GridWalkField ? ctx.walk : null;
  if (!grid) return; // convex layouts carry no walkable truth to probe
  const want = ctx.rng.int(spec.count[0], spec.count[1]);
  if (want <= 0) return;
  const minLen = spec.minLen ?? 480;
  const maxLen = spec.maxLen ?? 1050;
  const portalClear = spec.portalClear ?? 150;
  const heads: Vec2[] = [];
  let laid = 0;
  for (let tries = 0; laid < want && tries < 110; tries++) {
    const ang = ctx.rng.range(0, Math.PI * 2);
    const px = ctx.rng.range(ctx.arena.w * 0.14, ctx.arena.w * 0.86);
    const py = ctx.rng.range(ctx.arena.h * 0.14, ctx.arena.h * 0.86);
    if (!grid.isWalkable(px, py)) continue;
    // March both ways along the bearing to the run's true ends (half-cell
    // steps — the lineWalkable stride), clamped at maxLen.
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const step = grid.cell / 2;
    let lo = 0, hi = 0;
    while (lo > -maxLen && grid.isWalkable(px + dx * (lo - step), py + dy * (lo - step))) lo -= step;
    while (hi < maxLen && grid.isWalkable(px + dx * (hi + step), py + dy * (hi + step))) hi += step;
    if (hi - lo < minLen) continue;
    // What stopped the march decides the ENDING: SOLID stone can carom the
    // run onward (spec.bounces); a fall region swallows it (the stone rolls
    // off the lip — no wall, no bounce); the open-field cap just ends it.
    const solidStopAt = (x: number, y: number, adx: number, ady: number): boolean => {
      const k = grid.kindAt(x + adx * step * 1.5, y + ady * step * 1.5);
      if (k === undefined) return true; // the arena frame is stone enough
      const rk = regionKind(k);
      return !!rk?.blocks;
    };
    const head = vec(px + dx * (lo + 26), py + dy * (lo + 26));
    const pts: Vec2[] = [head, vec(px + dx * (hi - 10), py + dy * (hi - 10))];
    // THE CAROM: the run REFLECTS off the face that stopped it — mirror the
    // bearing across each axis, keep whichever reflected march runs farther,
    // stop when no leg clears legMin or the leg ends anywhere but stone.
    // The Bob-omb switchback, honest to the ground: walls bounce, gorges
    // swallow, open field simply runs out.
    if (spec.bounces && hi < maxLen && solidStopAt(pts[1].x, pts[1].y, dx, dy)) {
      const want = ctx.rng.int(spec.bounces[0], spec.bounces[1]);
      const legMin = spec.legMin ?? 220;
      let ang2 = ang;
      for (let b = 0; b < want; b++) {
        const last = pts[pts.length - 1];
        let bestLen = 0, bestAng = 0;
        for (const na of [Math.PI - ang2, -ang2]) {
          const nx = Math.cos(na), ny = Math.sin(na);
          let run = 0;
          while (run < maxLen && grid.isWalkable(last.x + nx * (run + step), last.y + ny * (run + step))) run += step;
          if (run > bestLen) { bestLen = run; bestAng = na; }
        }
        if (bestLen < legMin) break;
        const end = vec(last.x + Math.cos(bestAng) * (bestLen - 10), last.y + Math.sin(bestAng) * (bestLen - 10));
        pts.push(end);
        ang2 = bestAng;
        // The NEXT bounce needs this leg to have died on stone too.
        if (!(bestLen < maxLen && solidStopAt(end.x, end.y, Math.cos(bestAng), Math.sin(bestAng)))) break;
      }
    }
    // Portals keep their aprons on EVERY leg (the portal-clear contract) and
    // chutes keep their distance from one another (each gauntlet reads alone).
    const nearPortal = [ctx.entry, ...ctx.exits].some(p => {
      for (let s = 1; s < pts.length; s++) {
        if (segDist(p.x, p.y, pts[s - 1].x, pts[s - 1].y, pts[s].x, pts[s].y) < portalClear) return true;
      }
      return false;
    });
    if (nearPortal) continue;
    if (heads.some(h => Math.hypot(h.x - head.x, h.y - head.y) < 220)) continue;
    heads.push(head);
    laid++;
    // The runway — worn stone the whole (possibly caroming) length; the
    // clearway sweep keeps it open.
    const wayStart = ctx.doodads.length;
    layTraveledWay(ctx, pts, { kind: 'track_groove', band: [13, 17], step: 26, overgrowth: 0 });
    // THE LIP CLIP (2026-08-02): the march walks the CENTERLINE on walkable
    // cells, but the way-layer's jittered pieces can straddle the lip where
    // a run dies at the gorge — and a groove needs ground under it (genqa's
    // floating-over-void invariant; a latent seed-lottery class, surfaced
    // when the mountain family's hearth tails re-rolled the chute stream).
    // A pure splice after the roll: no draws, stream-identical — only the
    // overhanging pieces go, the same lip the cradle seat below already
    // refuses to back over.
    for (let i = ctx.doodads.length - 1; i >= wayStart; i--) {
      const gp = ctx.doodads[i];
      if (gp.kind === 'track_groove' && overVoid(ctx, gp.pos.x, gp.pos.y)) ctx.doodads.splice(i, 1);
    }
    // The cradle — a rock BESIDE the head names where the stone comes from.
    // Perpendicular seat: never ON the runway (the clearway sweep would
    // rightly splice it) and never past the lip (the run's head hugs the
    // walkable edge — a back-step would float over the gorge).
    const cpx = head.x - dy * 34, cpy = head.y + dx * 34;
    if (grid.isWalkable(cpx, cpy)) {
      ctx.doodads.push({
        pos: vec(cpx, cpy),
        radius: ctx.rng.range(14, 18), kind: 'rock', rot: ctx.rng.range(0, Math.PI * 2),
      });
    }
    let total = 0;
    for (let s = 1; s < pts.length; s++) total += Math.hypot(pts[s].x - pts[s - 1].x, pts[s].y - pts[s - 1].y);
    const speed = spec.speed ?? 225;
    // THE STAMINA ROLL (spec.shatterFrac -> TrackSpec.shatter): the run's end
    // is driven by the stone wearing thin, not by what it hit — some die
    // mid-lane, some complete. Absolute seconds derive from THIS chute's
    // true travel time, so long and short runs feel the same law.
    const sf = spec.shatterFrac ?? [0.65, 1.25];
    const shatter: [number, number] | undefined = sf === false ? undefined
      : [Math.max(1, Math.round(total / speed * sf[0] * 10) / 10),
        Math.max(1.2, Math.round(total / speed * sf[1] * 10) / 10)];
    const bodies = spec.riders ?? (total > 780 ? 2 : 1);
    (ctx.tracks ??= []).push({
      path: pts, mode: 'once', speed, rearm: spec.rest ?? 7,
      ...(shatter ? { shatter } : {}),
      riders: Array.from({ length: bodies }, (_, i) => ({ kind: spec.rider ?? 'ruin_boulder', phase: i / bodies })),
      groove: true,
    });
  }
}

/** FORBIDON WINS, GLOBALLY (see generateLayout): the stamp gate's inverse as
 *  one final pass. findSpot gates a solid against the ground that exists
 *  when it stamps; landmarks, cluster pieces, melds and post compositions
 *  keep pouring ground AFTERWARDS — so any solid overlapping a ground
 *  doodad its rule forbids is spliced here, order-independent, whoever
 *  poured it. Coarse-bucketed so a mega-zone stays O(n); seedPaired kinds
 *  keep their parallel seed list zipped (the cave-mouth contract). */
function sweepForbiddenGround(ctx: GenCtx): void {
  const forbidden = new Set<string>();
  for (const d of ctx.doodads) {
    const f = doodadRule(d.kind).forbidOn;
    if (f) for (const k of f) forbidden.add(k);
  }
  if (!forbidden.size) return;
  const CELL = 96;
  const buckets = new Map<number, Doodad[]>();
  let maxR = 0;
  for (const g of ctx.doodads) {
    if (!forbidden.has(g.kind)) continue;
    if (doodadRule(g.kind).overlap !== 'ground') continue;
    const key = Math.floor(g.pos.x / CELL) * 100000 + Math.floor(g.pos.y / CELL);
    const list = buckets.get(key);
    if (list) list.push(g); else buckets.set(key, [g]);
    if (g.radius > maxR) maxR = g.radius;
  }
  if (!buckets.size) return;
  for (let i = ctx.doodads.length - 1; i >= 0; i--) {
    const d = ctx.doodads[i];
    if (d.keep) continue;
    const f = doodadRule(d.kind).forbidOn;
    if (!f || !f.length) continue;
    const reach = d.radius + maxR;
    const x0 = Math.floor((d.pos.x - reach) / CELL), x1 = Math.floor((d.pos.x + reach) / CELL);
    const y0 = Math.floor((d.pos.y - reach) / CELL), y1 = Math.floor((d.pos.y + reach) / CELL);
    let hit = false;
    scan: for (let bx = x0; bx <= x1; bx++) {
      for (let by = y0; by <= y1; by++) {
        const list = buckets.get(bx * 100000 + by);
        if (!list) continue;
        for (const g of list) {
          if (g === d || !f.includes(g.kind)) continue;
          const dx = d.pos.x - g.pos.x, dy = d.pos.y - g.pos.y;
          const rr = d.radius + g.radius;
          if (dx * dx + dy * dy < rr * rr) { hit = true; break scan; }
        }
      }
    }
    if (!hit) continue;
    if (doodadRule(d.kind).seedPaired) {
      let ordinal = 0;
      for (let k = 0; k < i; k++) if (ctx.doodads[k].kind === d.kind) ordinal++;
      if (ordinal < ctx.caveSeeds.length) ctx.caveSeeds.splice(ordinal, 1);
    }
    ctx.doodads.splice(i, 1);
  }
}

/** The PHYSICAL radius of a doodad — the trunk, not the crown. Movement,
 *  projectile and spawn-clearance checks use this; sight under an overhead
 *  veil uses the same body. Visual occlusion and shade retain the crown. */
export function bodyRadiusOf(d: Doodad): number {
  return d.radius * (doodadRule(d.kind).bodyScale ?? 1);
}

/** Which body a consumer is asking about: feet ('move'), effects ('shot'),
 *  or eyes ('sight'). Mirrors the classic trunk/crown split — move/shot
 *  resolve at bodyRadiusOf; sight uses that trunk for overhead veils too. */
export type SurfaceChannel = 'move' | 'shot' | 'sight';

/** THE hit-surface resolver — every collision consumer (clampPos, castRay,
 *  nav stamping, the projectile terrain sweep, the debug overlay) asks HERE,
 *  never invents geometry from a kind. Resolution order:
 *    1. Doodad.hitbox — a per-instance authored surface (doors), already in
 *       world orientation; identical across channels.
 *    2. DoodadRule.rockForm — the seed-rolled stone grammar: the SAME
 *       mono/split/outcrop bodies the boulder painter draws, as lobe
 *       circles (engine/rockForms.ts, memoized per instance).
 *    3. DoodadRule.surface — the kind's oblong body, scaled by the channel
 *       radius and spun by the instance's rot/dir (or pinned, 'fixed').
 *    4. The classic disc at the channel radius (all existing kinds). */
interface DoodadHitSurfEntry {
  kind: string;
  radius: number;
  rot: number;
  dir: number;
  body?: HitShape;
  sight?: HitShape;
  shotEnd?: HitShape;
}
const DOODAD_HIT_SURF_CACHE = new WeakMap<Doodad, DoodadHitSurfEntry>();

function buildHitSurface(d: Doodad, channel: SurfaceChannel | 'shotEnd'): HitShape {
  const rule = doodadRule(d.kind);
  // Canopies are overhead art; their solid body blocks eyes.
  const r = channel === 'sight' && !rule.veil ? d.radius : bodyRadiusOf(d);
  const painted = channel === 'shotEnd' ? rule.shotEndFace : undefined;
  if (!painted && rule.rockForm) return rockSurfaceOf(d, r, rule.rockForm);
  const sf = painted ?? rule.surface;
  if (sf) {
    const spin = sf.orient === 'fixed' ? 0
      : sf.orient === 'dir' ? (d.dir ?? d.rot ?? 0) : (d.rot ?? d.dir ?? 0);
    return { kind: 'rect', hw: r * sf.hw, hh: r * sf.hh, rot: spin + (sf.angle ?? 0) };
  }
  return { kind: 'circle', r };
}

export function hitSurfaceOf(d: Doodad, channel: SurfaceChannel | 'shotEnd'): HitShape {
  if (d.hitbox) return d.hitbox;
  const rot = d.rot ?? NaN;
  const dir = d.dir ?? NaN;
  let entry = DOODAD_HIT_SURF_CACHE.get(d);
  if (
    entry === undefined ||
    entry.kind !== d.kind ||
    entry.radius !== d.radius ||
    !Object.is(entry.rot, rot) ||
    !Object.is(entry.dir, dir)
  ) {
    entry = { kind: d.kind, radius: d.radius, rot, dir };
    DOODAD_HIT_SURF_CACHE.set(d, entry);
  }
  if (channel === 'sight') {
    let s = entry.sight;
    if (s === undefined) entry.sight = s = buildHitSurface(d, 'sight');
    return s;
  }
  if (channel === 'shotEnd') {
    let s = entry.shotEnd;
    if (s === undefined) entry.shotEnd = s = buildHitSurface(d, 'shotEnd');
    return s;
  }
  let s = entry.body;
  if (s === undefined) entry.body = s = buildHitSurface(d, 'move');
  return s;
}

/** Broad-phase radius the spatial index must insert this doodad at — the
 *  visual radius unless a surface pokes past it (a door slab's corners, a
 *  rolled outcrop's satellites). World stamps `boundR` through here on every
 *  index rebuild, so runtime doodads (terraforms, mutations, snapshot-applied
 *  guests) self-heal.
 *
 *  THE CHANNEL-HONEST BOUND: the bound covers every channel this body can
 *  actually be TESTED at, and no more. move/shot both resolve at
 *  bodyRadiusOf, so one call bounds the pair; 'sight' resolves at the full
 *  visual radius, but los.castRay only ever asks it of a SIGHT-BLOCKING kind
 *  — so a shrunken body no eye can test must not inflate the index by a
 *  crown-scaled surface it never wears (a hollow_log's fracs are authored
 *  against its 0.6 body: 1.82r drawn, 3.04r inserted). The gate reads the
 *  RULE, never blocksSightOf's live predicate: felled/open state must never
 *  shrink a bound the index was already built on.
 *
 *  Over-selection is always safe here; under-selection is not. Widen the
 *  bound freely, narrow it only for a channel nothing can ask for. */
export function normalizeDoodadBound(d: Doodad): void {
  const rule = doodadRule(d.kind);
  // rockForm kinds carry NO surface key and once fell through this early-out
  // entirely — a rolled outcrop's satellites reach ~1.11r, so up to a quarter
  // of every rock/stalagmite/basalt_column/sea_rock stood in the index a tenth
  // of a body too small (absorbed by SPATIAL_CFG.queryPad, which is reserved
  // for fat query BODIES, not for surfaces the bound underestimates).
  if (!d.hitbox && !rule.surface && !rule.rockForm) { d.boundR = undefined; return; }
  let b = shapeBoundR(hitSurfaceOf(d, 'move'));
  // Only a shrunken body can differ across channels; at bodyScale 1 the move
  // surface IS the sight surface, so the one call above already bounds all
  // three (and rockForm's per-instance memo keeps its single slot).
  if (bodyRadiusOf(d) !== d.radius && (rule.blocksSight ?? !!rule.blocksShot)) {
    b = Math.max(b, shapeBoundR(hitSurfaceOf(d, 'sight')));
  }
  d.boundR = b > d.radius ? b : undefined;
}

const DOODAD_RULES: Record<KnownDoodadKind, DoodadRule> = {
  // Solids (must not pile on each other; walk-gated in grid zones). Spacings are
  // migrated verbatim from the old per-stamp literals so existing zones don't shift.
  // ROCKS collide as ROLLED (DoodadRule.rockForm, engine/rockForms.ts): the
  // same seed roll the boulder painter draws — mono stands honest at its
  // wobbled mass, splits block as two lobes, outcrops as shoulder+satellites.
  // Cluster chances mirror what the painter always rolled for these kinds.
  // rock is EVERY size from fire-ring stone to tor boulder: the graded
  // sightShadow scales its drawn vision shadow with the body (see-over
  // pebbles breathe faint gloom; past softR the boulder keeps full dark).
  rock:      { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 30, mutable: true, rockForm: { cluster: 0.45 }, sightShadow: { softR: 26 } },
  cliff:     { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 40, mutable: true },
  wall:      { overlap: 'solid', blocksMove: true, blocksShot: true, mutable: true, shotEndFace: PALISADE_FACE },
  // THE BRITTLE KIT — lifeless breakables (DoodadRule.brittle; World.popBrittle).
  // Pots pop underfoot or to a stray arrow; the fissured plug collapses when a
  // body nears; the secret face gives to a strike — or a deliberate lean.
  // THE DISSOLUTION GRAMMAR (D0 — her urn ruling): the pots SHATTER as
  // themselves; the line retired — the shatter IS the sentence.
  clay_pots: { overlap: 'inert', spacing: 8,
    brittle: { on: ['hit', 'touch'], loot: { table: 'breakable_mundane' }, color: '#c8a06a' },
    dissolve: { material: 'ceramic' } },
  // THE QUIET RECLASS (Secrets Movement III): the classic secret faces shed
  // their announcements — the crumble SHOWS and the rubble REMAINS (the
  // BrittleSpec.remains lever); the notice is the look itself (the clean
  // strata, the fissures), never a floating line. Pay stands untouched.
  // THE ROW LAW (the dissolution grammar's coda): NO breakable pops the bare
  // ring — every brittle kind wears a motion; the quiet faces GIVE WAY as
  // stone into the rubble that remains (adopted), the dwell-gated ones
  // cracking over the press first.
  crumbling_wall: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 24,
    brittle: { on: ['near', 'hit'], reach: 46, carve: 40, orbChance: 0.15, remains: 'face_rubble', color: '#8a8276' },
    dissolve: { motion: 'giveway', material: 'stone' } },
  // THE DISSOLUTION GRAMMAR (D0): the hidden face GIVES WAY — a drawn crack
  // grows at the stand point over the press (preCrack: the knock made
  // visible), then the strata drop as themselves into the rubble that
  // REMAINS (the remains doodad IS the debris lane's input; the carve fires
  // at the instant as ever).
  secret_wall: { overlap: 'solid', blocksMove: true, blocksShot: true,
    brittle: { on: ['hit', 'near'], reach: 36, dwell: 1.3, carve: 62, gemChance: 0.6, orbChance: 0.8, remains: 'face_rubble', color: '#d8c890' },
    dissolve: { motion: 'giveway', material: 'stone', preCrack: true } },
  // THE REVEAL FACES (Secrets Movement II — data/annexes.ts): the D2 fake
  // wall, one rule per trigger verb (her kind-matched ruling). Each stands at
  // a sealed annex's mouth carrying `annex: <pieceId>`; the pop routes
  // through World.annexReveal (the d.hollow twin). DELIBERATELY QUIET — no
  // text, no warn (THE QUIET RECLASS: the crumble shows, the rubble remains,
  // nothing announces). The annex's carve rides the recorded spec, never the
  // blind brittle.carve disc. Reach/dwell dials are one blessing unit.
  cracked_face: { overlap: 'solid', blocksMove: true, blocksShot: true,
    brittle: { on: ['hit'], remains: 'face_rubble', color: '#8a8276' },
    dissolve: { motion: 'giveway', material: 'stone', preCrack: true } }, // THE DISSOLUTION GRAMMAR: the visual-first crumble, drawn
  fitted_face: { overlap: 'solid', blocksMove: true, blocksShot: true,
    brittle: { on: ['near'], reach: 34, dwell: 1.25, remains: 'face_rubble', color: '#d8c890' },
    dissolve: { motion: 'giveway', material: 'stone', preCrack: true } },
  draft_seam: { overlap: 'solid', blocksMove: true, blocksShot: true,
    brittle: { on: ['near'], reach: 60, dwell: 0.55, remains: 'face_rubble', color: '#a8b4c0' },
    dissolve: { motion: 'giveway', material: 'stone', preCrack: true } },
  // What a reveal face leaves: a low spill of broken facing stone. Inert by
  // law — the wreck must never re-block the mouth it just opened.
  face_rubble: { overlap: 'inert', spacing: 0 },
  // THE DISSOLUTION GRAMMAR's DEBRIS KINDS (engine/dissolve.ts): what a
  // break's fragments SETTLE into — ground-order, inert by law (no blocking
  // trio, no sight shadow — the harvest husk's own contract), pushed at the
  // break instant and handed to Doodad.evap per the kind's DissolveSpec.fade
  // (FADE, NEVER POP). Never stamped by generation; runtime-only pieces.
  debris_clay:      { overlap: 'inert', spacing: 0 },
  debris_glass:     { overlap: 'inert', spacing: 0 },
  debris_rubble:    { overlap: 'inert', spacing: 0 },
  debris_splinters: { overlap: 'inert', spacing: 0 },
  debris_pulp:      { overlap: 'inert', spacing: 0 },
  debris_rime:      { overlap: 'inert', spacing: 0 },
  debris_bone:      { overlap: 'inert', spacing: 0 }, // D1: what bone heaps, middens and husks leave
  debris_scraps:    { overlap: 'inert', spacing: 0 }, // D1: cloth / leather / hide tatters, bent iron
  // WAVE 2 — hazard breakables, every consequence pure BrittleSpec data.
  // The rotten span is FOOTING (ground + spans): it creaks at first tread,
  // remembers every crossing, and drops whoever lingers into the fall
  // recovery. Pods and sacs pop into lingering fume clouds; the urn spills
  // orbs and sometimes wakes its tenants; lattices pay the one who strikes.
  // THE DISSOLUTION GRAMMAR (D0): the span GIVES WAY — the creak is now a
  // DRAWN crack growing at the stand point over the dwell (preCrack), the
  // planks drop as themselves; both lines retired. The collapse/pit law
  // fires at the instant exactly as before.
  rotten_bridge: { overlap: 'ground', spans: true,
    brittle: { on: ['touch'], dwell: 0.85, color: '#8a6e48',
      collapse: { damage: { pctMaxLife: 0.12 } } },
    dissolve: { material: 'wood', preCrack: true } },
  // The pods BURST as lobes of themselves; the fume fires at the instant as
  // ever (its own sporeburst is the cloud's birth); the lines retired.
  gas_pod: { overlap: 'inert', spacing: 26,
    brittle: { on: ['hit', 'touch'], color: '#9fb95a',
      fume: { radius: 78, linger: 3.2, dmgMult: 0.8, color: '#9fb95a', fx: 'sporeburst' } },
    dissolve: { material: 'pod' } },
  burst_sac: { overlap: 'inert', spacing: 24,
    brittle: { on: ['hit', 'near'], reach: 30, color: '#b08ad8',
      fume: { radius: 70, linger: 2.8, dmgMult: 0.7, color: '#b08ad8', fx: 'sporeburst' } },
    dissolve: { material: 'pod' } },
  puffcap_cluster: { overlap: 'inert', spacing: 18,
    brittle: { on: ['touch', 'hit'], orbChance: 0.12, color: '#c8b06a',
      fume: { radius: 54, linger: 2.0, dmgMult: 0.5, delay: 0.3, color: '#c8b06a', fx: 'sporeburst' } },
    dissolve: { material: 'pod' } },
  // HER URN RULING (2026-08-22): the urns SHATTER as themselves — the
  // caption retired the moment the motion landed. The wake's own spawn line
  // is the ambush's announce, not the break's (D1's tail).
  burial_urn: { overlap: 'inert', spacing: 22,
    brittle: { on: ['hit', 'touch'], loot: { table: 'breakable_curio', miTheme: 'undead' }, color: '#b8a890',
      spawn: { monster: 'skeleton_warrior', count: [1, 2], chance: 0.22 } },
    dissolve: { material: 'ceramic' } },
  // The kilnhoard's treasury vessel (the colossal wyrm's floor): pays a
  // little better than grave clay and its tenants are LIVE COALS — smash
  // greedily and the spill fights back, right beside the sleeping coils.
  kiln_urn: { overlap: 'inert', spacing: 22,
    brittle: { on: ['hit', 'touch'], loot: { table: 'breakable_curio', miTheme: 'cinder' }, color: '#d88a4a',
      spawn: { monster: 'ashling', count: [1, 2], chance: 0.15 } },
    dissolve: { material: 'ceramic' } },
  crystal_cluster: { overlap: 'solid', blocksMove: true, spacing: 34, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    brittle: { on: ['hit'], gemChance: 0.3, orbChance: 0.35, color: '#7fc0f0' },
    dissolve: { material: 'crystal' } }, // THE DISSOLUTION GRAMMAR (D0): facets fly; the line retired
  // The crystal-country kit (the attunement pass): the SPIRE is glass all
  // the way up — walk around it, see and shoot through it — and it TOLLS
  // when struck (the karst resonance fabric wearing crystal: a singing
  // field is also an alarm field). The GEODE is the country's brittle
  // treasure pot: crack the bowl, keep what glitters.
  crystal_spire: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 150, bodyScale: 0.55,
    forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    resonance: { color: '#9fd8ff' } },
  geode_shell: { overlap: 'solid', blocksMove: true, spacing: 60, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    brittle: { on: ['hit'], gemChance: 0.6, orbChance: 0.3, color: '#9fd8ff' },
    dissolve: { material: 'crystal' } }, // THE DISSOLUTION GRAMMAR (D1): the bowl splits into facets; the line retired
  icicle_cluster: { overlap: 'solid', blocksMove: true, spacing: 26, forbidOn: ['water', 'lava'],
    brittle: { on: ['hit', 'near'], reach: 30, orbChance: 0.25, color: '#bfe0f0' },
    dissolve: { material: 'ice' } }, // THE DISSOLUTION GRAMMAR (D0): the icicles shatter; the line retired
  // The spelunker kit: the strata fabric's cavern dressing. Stone teeth roll
  // seed-formed cluster bodies (the rock grammar — look and collision married);
  // the column is a mono pinnacle that fades when the hero steps behind it;
  // the vein and the lost pack are brittle finds that PAY the striker.
  stalagmite: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 34,
    forbidOn: ['water', 'lava', 'chasm'], rockForm: { cluster: 0.7 } },
  dripstone_column: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 56,
    forbidOn: ['water', 'lava', 'chasm'], rockForm: { spire: true },
    occlude: { pad: 26, alpha: 0.55 } },
  flowstone: { overlap: 'ground', forbidOn: ['lava', 'chasm'] },
  rimstone_pool: { overlap: 'ground', forbidOn: ['lava', 'chasm'] },
  glowworm_veil: { overlap: 'inert', spacing: 40 },
  crystal_vein: { overlap: 'ground', spacing: 30, forbidOn: ['water', 'lava', 'chasm'],
    brittle: { on: ['hit'], gemChance: 0.5, orbChance: 0.2, color: '#7fc0f0' },
    dissolve: { material: 'crystal' } }, // THE DISSOLUTION GRAMMAR (D1): the vein cracks loose AS facets; the line retired
  guano_heap: { overlap: 'ground', forbidOn: ['water', 'lava'] },
  // THE DISSOLUTION GRAMMAR (D1): the pack bursts open as leather lobes and
  // leaves its tatters — the SPILL is the drop itself (gems + orbs landing
  // at the seat are the drawing); the line retired.
  spelunker_pack: { overlap: 'inert', spacing: 30,
    brittle: { on: ['hit', 'near'], reach: 30, gemChance: 0.85, orbChance: 0.5, color: '#c8a86a' },
    dissolve: { material: 'cloth', debrisLook: { color: '#8a7048' } } },
  basalt_column: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 44,
    forbidOn: ['water', 'chasm'], rockForm: { cluster: 0.5 } },
  // THE HOLLOWS FABRIC: the seam is the pocket's one honest tell — cracked
  // stone flush with a wall face; its pop routes through World.openHollow
  // (Doodad.hollow), which carves the recorded rect and runs the reveal. No
  // carve on the spec: the HOLLOW knows its own shape. QUIET (Movement III):
  // the look is the notice, the rubble is the aftermath — no words.
  hollow_seam: { overlap: 'solid', blocksMove: true, blocksShot: true,
    brittle: { on: ['hit', 'near'], reach: 34, dwell: 1.1, remains: 'face_rubble', color: '#d8c890' },
    dissolve: { motion: 'giveway', material: 'stone', preCrack: true } }, // THE ROW LAW: the seam cracks over the press, then gives way; openHollow carves as ever
  // A revealed way DOWN (data/sidezones.ts 'crevice_shaft'): the wall was
  // hiding a whole further cave — one stratum deeper, face-rolled fresh.
  crevice_shaft: { overlap: 'trigger', spacing: 20 },
  // A revealed DOOR (data/sidezones.ts 'forgotten_crypt_gate'): the wall
  // was younger than what it sealed — the older crypt's own mouth.
  forgotten_crypt_gate: { overlap: 'trigger', spacing: 20 },
  // The bog set: mire dressing + the contracting-fume hazard flower. The
  // bloom's pop is pure BrittleSpec data — its fume names venom_seep, so the
  // cloud inherits the skill's own closing SIZE ENVELOPE (it shrinks away).
  sunken_log: { overlap: 'solid', blocksMove: true, spacing: 26, forbidOn: ['lava', 'chasm'],
    surface: { hw: 1.7, hh: 0.62 } }, // the log painter's trunk proportions
  marsh_wisp: { overlap: 'inert', spacing: 34 },
  peat_mound: { overlap: 'solid', blocksMove: true, spacing: 28, forbidOn: ['water', 'lava', 'chasm'] },
  venom_bloom: { overlap: 'inert', spacing: 24,
    brittle: { on: ['hit', 'near'], reach: 32, color: '#a8d05a',
      fume: { skillId: 'venom_seep', radius: 62, linger: 3.4, dmgMult: 0.8, color: '#a8d05a', fx: 'sporeburst' } },
    dissolve: { material: 'pod', debrisLook: { color: '#4a5e2c' } } }, // THE DISSOLUTION GRAMMAR (D1): the bloom bursts as lobes; the fume as ever; the line retired
  // The parity-pass wayside kit: ley furniture and one honest hazard. The
  // snare is the trapper's craft left in the world — pure BrittleSpec, the
  // collapse damage billing whoever springs it (rotten_bridge's grammar).
  chronolith: { overlap: 'solid', blocksMove: true, spacing: 36, forbidOn: ['water', 'lava', 'chasm'] },
  meditation_cairn: { overlap: 'inert', spacing: 30 },
  // THE DISSOLUTION GRAMMAR (D1): the snare SNAPS as iron — a few hard shards
  // flung, bent scraps left dark; the collapse toll bills as ever; the line retired.
  rusted_snare: { overlap: 'inert', spacing: 26,
    brittle: { on: ['touch', 'hit'], color: '#a89078',
      collapse: { damage: { pctMaxLife: 0.08 } } },
    dissolve: { material: 'iron', pieces: [3, 5] } },
  // THE CAUL KIT — the terrain-that-fights doctrine, both lanes: fixed-point
  // menace on the doodad-effect registry (maw_pit's reel), eruption on the
  // brittle lane (caul_sac's ticks), and everything KILLABLE walks the actor
  // pipeline instead (caul_lasher / vor_maw / amnion_creeper wear ambush).
  chitin_fin: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 30, bodyScale: 0.9,
    forbidOn: ['water', 'lava', 'chasm', 'gore'],
    surface: { hw: 1.5, hh: 0.45, orient: 'rot' } },
  black_umbilic: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 280,
    forbidOn: ['water', 'lava', 'chasm', 'gore'],
    occlude: { pad: 10, alpha: 0.3 } },
  // The sac pops to a hit OR a close press — and sometimes what was inside
  // objects (brittle.spawn: the doodad→actor bridge, the urn's contract).
  caul_sac: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 26,
    forbidOn: ['water', 'lava', 'chasm', 'gore'],
    brittle: { on: ['hit', 'near'], reach: 26, orbChance: 0.12, color: '#9a72c8',
      spawn: { monster: 'caul_tick', count: [1, 2], chance: 0.18 } },
    dissolve: { material: 'pod', debrisLook: { color: '#6a4a8a' } } }, // THE DISSOLUTION GRAMMAR (D1): the sac bursts as lobes; the wake's own line stands
  caul_eyes: { overlap: 'inert', spacing: 44 },
  // THE DUNE SEA's crest comb (dunefield recipe): pure ridge ART riding the
  // duneface region cells — the REGION is the collision truth, so the comb
  // is inert and sits happily on non-walkable sand (no walk gate to fight).
  dune_crest: { overlap: 'inert', spacing: 0 },
  // THE GLASSPAN KIT — the salt flat's standing furniture. Pillars and ribs
  // block feet only (the pan keeps its long sightlines); the glass is
  // brittle both ways — walk through it and it goes.
  salt_pillar: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 56, bodyScale: 0.7,
    forbidOn: ['water', 'lava', 'chasm'] },
  glass_shard: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 34, bodyScale: 0.8,
    brittle: { on: ['hit', 'touch'], orbChance: 0.15, color: '#d8ecf0' },
    dissolve: { material: 'glass' } }, // THE DISSOLUTION GRAMMAR (D0): the glass sings apart AS GLASS; the line retired
  bone_arch: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 120, bodyScale: 0.85,
    forbidOn: ['water', 'lava', 'chasm'],
    surface: { hw: 1.6, hh: 0.35, orient: 'rot' } },
  // WALK-UNDER SHADE: occlude is what World.isShaded reads, so standing
  // beneath the fly SHEDS sunscorch — a placeable answer to the swelter tax
  // (camps and oasis courts wear them; compositions will too).
  sun_awning: { overlap: 'ground', spacing: 90,
    forbidOn: ['water', 'lava', 'chasm'],
    occlude: { pad: 8, alpha: 0.35 } },
  // The buried village's way DOWN (sidezones.ts mints the vault) — the
  // ruin_gate contract in sandstone.
  vault_gate: { overlap: 'trigger', spacing: 500 },
  // The tomb-dynasty's way DOWN (sidezones.ts mints the Sepulcher Sands) —
  // the same contract under a gilt lintel.
  sepulcher_gate: { overlap: 'trigger', spacing: 500 },
  // THE UNSEALING's tomb site (runtime-placed): the door is a wall until it
  // isn't (both faces solid — the OPEN door is a threshold you stand before,
  // not a hole you walk through); the talisman braziers read as furniture.
  regent_door: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 0 },
  regent_door_open: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 0 },
  regent_brazier: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 0 },
  regent_brazier_lit: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 0 },
  // THE MIRAGE KIT: inert light, not matter — bodies and shots pass clean
  // through; walking close enough to KNOW pops the lie (brittle 'near', the
  // whole existing machinery: text, poof tint, and the caravan's ambush on
  // the spawn lane — the doodad→actor bridge, never a moving doodad).
  // All three lies die the same way now: not a blast but a BREATH — the
  // heat-haze ring (brittle.pop.haze) wobbling outward where the promise
  // stood, shimmer ticks rising as the lens lets go.
  // THE DISSOLUTION GRAMMAR (D0): the lie DISSOLVES — the body thins under
  // the mirageGhost's own sideways heat-lean while the haze ring breathes;
  // light leaves no dust; the three lines retired (a vanish that SHOWS
  // needs no caption). The caravan's spawn pool stands untouched.
  mirage_oasis: { overlap: 'inert', spacing: 520,
    brittle: { on: ['near'], reach: 120, color: '#bfe8f0',
      pop: { haze: 1, radius: 150, life: 0.85 } },
    dissolve: { material: 'light' } },
  mirage_bastion: { overlap: 'inert', spacing: 640,
    brittle: { on: ['near'], reach: 130, color: '#bfe8f0',
      pop: { haze: 1, radius: 180, life: 0.85 } },
    dissolve: { material: 'light' } },
  // The caravan's ambush is a POOL: the stalker nest stays the common truth,
  // but the desert's own Court answers sometimes — the dancers were the
  // caravan, or the crew never left at all. Salt keeps.
  mirage_caravan: { overlap: 'inert', spacing: 560,
    dissolve: { material: 'light' },
    brittle: { on: ['near'], reach: 120, color: '#bfe8f0',
      pop: { haze: 1, radius: 170, life: 0.85 },
      spawn: [
        { monster: 'dune_stalker', count: [2, 3], chance: 0.45, w: 3 },
        { monster: 'mirage_dancer', count: [2, 3], chance: 0.45, w: 1.5 },
        { monster: 'salt_husk', count: [2, 4], chance: 0.45, w: 1.5 },
      ] } },
  // The maw is GROUND (nothing to trip on — the reel is the obstacle):
  // hazardGround keeps ambient spawns off the lip, the auto-attached effect
  // reels the nearest intruder each beat and bites whatever reaches the lip.
  maw_pit: { overlap: 'ground', spacing: 240, hazardGround: true,
    forbidOn: ['water', 'lava', 'chasm', 'gore'],
    effect: { id: 'maw_reel', interval: 1.2, chance: 0.85, radius: 230, power: 9 } },
  nerve_root: { overlap: 'inert', spacing: 50 },
  // The apothecary kit: brew-yard furniture + the fount-feeding spring.
  // The still is GLASS (brittle, orb-rich — smashing the workshop pays);
  // the spring is GROUND that wells orbs up on a beat (orb_spring handler)
  // — terrain feeding the whole drinking economy through the ordinary
  // scoop: pours, flask sips and orbPickup procs all ride the same orb.
  alembic: { overlap: 'inert', spacing: 40,
    brittle: { on: ['hit', 'touch'], orbChance: 0.65, color: '#b8d8e8' },
    dissolve: { material: 'glass' } }, // THE DISSOLUTION GRAMMAR (D1): the still shatters AS glass; the line retired
  herb_rack: { overlap: 'solid', blocksMove: true, spacing: 55, bodyScale: 0.5,
    surface: { hw: 2.1, hh: 0.35 } }, // the fishing rack's rail line, hung with greens
  cauldron: { overlap: 'solid', blocksMove: true, spacing: 70 },
  spring_pool: { overlap: 'ground', walkOnly: true, spacing: 460,
    forbidOn: ['water', 'lava', 'chasm', 'gore'],
    effect: { id: 'orb_spring', interval: 5, chance: 1, radius: 120, power: 1 } },
  // Canopy kinds (occlude): their crowns draw ABOVE actors and FADE when the
  // hero stands under them — the fake-2D depth layer (renderer drawCanopies).
  // TREES have TRUNKS now (bodyScale): feet and arrows respect the trunk,
  // eyes respect the canopy — walk under the leaves, fight in the shade,
  // and never see who waits beneath an unfaded crown until you join them.
  // The whole walk-under tree family VEILS (veil: {}): crowns knit into
  // contiguous patches that seal over whatever stands beneath — a lone tree
  // is a one-crown patch (aim assist already can't hold what waits under it),
  // a forest is a roof. veilPresenceAlpha opens only nearby crowns; patch
  // connections batch the backdrop, never extend sight. Cover/reveal/status
  // and the presence radius ride VEIL_DEFAULTS unless a kind says otherwise.
  tree:      { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 18, occlude: { pad: 10, alpha: 0.3 }, bodyScale: 0.3, veil: {}, mutable: true, fuel: 'timber' },
  palm:      { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 18, occlude: { pad: 10, alpha: 0.3 }, bodyScale: 0.26, veil: {}, mutable: true },
  /** Evergreen spire — tundra/deepwood conifer (pineCrown canopy). */
  conifer:   { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 20, occlude: { pad: 10, alpha: 0.3 }, bodyScale: 0.26, veil: {}, fuel: 'timber' },
  /** The FOREST's canopy body: a broad oak whose crown is built to KNIT —
   *  the forest recipe plants them closer than their crowns span, so the
   *  veil index reads whole stands as single sealed masses. */
  forest_oak: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 12, occlude: { pad: 12, alpha: 0.3 }, bodyScale: 0.22, veil: {}, fuel: 'timber' },
  /** The GLOAMWOOD's canopy body: forest_oak's exact walk-under/veil
   *  mechanics under a grey-dark crooked crown (the haunted wood seals its
   *  roof the same way the green one does). */
  gloam_oak: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 12, occlude: { pad: 12, alpha: 0.3 }, bodyScale: 0.22, veil: {}, fuel: 'timber' },
  // The Gloamwood croft kit: a walkable gourd tangle, its lone carved
  // cousin (inert, candle-lit, pops), and the hanged road's gibbets.
  pumpkin_patch: { overlap: 'ground', walkOnly: true, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  // THE DISSOLUTION GRAMMAR (D1): the carved gourd BURSTS as lobes of itself
  // and its candle dies with the body (the light spec leaves with the kind);
  // orange pulp remains; the line retired.
  jack_o_lantern: { overlap: 'inert', spacing: 44,
    brittle: { on: ['hit'], orbChance: 0.3, color: '#ffb44a' },
    dissolve: { material: 'pod', debrisLook: { color: '#d8722a' } } },
  hanging_cage: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 110, bodyScale: 0.4, forbidOn: ['water', 'lava', 'chasm'] },
  /** A forest ELDER: a huge crown over a thick bole — the dense-forest
   *  anchor (whole packs ambush beneath one). Veiled: even a lone elder's
   *  crown is a PATCH (aim assist can't hold what waits beneath), and where
   *  elders knit into a forest canopy the whole mass seals as one. */
  ancient_tree: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 80, occlude: { pad: 14, alpha: 0.25 }, bodyScale: 0.22, veil: {} },
  /** The thicket grown into a TREE: a gnarled thorn bole under a walk-under
   *  bramble crown — the tangle you can stand beneath (and regret). */
  briarwood: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 24, occlude: { pad: 10, alpha: 0.3 }, bodyScale: 0.3, veil: {} },
  // THE PETRIFIED WEALD (the Karst Country's stone forest): the walk-under
  // tree family in STONE. Nothing here burns — there is nothing left to burn;
  // the fire counterlevers live on the KIN, not the wood. The common tree is
  // BRITTLE: struck cover SHATTERS into a stone-shard squall (fume) and every
  // broken or struck stone TOLLS (resonance — the noise draws the zone), so
  // the weald erodes exactly where you fight while the never-breaking elders
  // keep its skeleton standing. Cover that is permanent — except where YOU
  // break it — is the face's whole bargain.
  petrified_tree: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 18,
    occlude: { pad: 10, alpha: 0.3 }, bodyScale: 0.3, veil: {},
    forbidOn: ['water', 'lava', 'chasm'],
    brittle: { on: ['hit'], color: '#b8b2a4', orbChance: 0.06,
      fume: { skillId: 'stone_shards', radius: 54, linger: 2.2, tickInterval: 0.4, dmgMult: 0.55, color: '#9a948a', fx: 'shatter' } },
    dissolve: { material: 'stone', motion: 'shatter' }, // THE DISSOLUTION GRAMMAR (D1): the stone tree shatters AS stone; the squall as ever; the line retired
    resonance: {} },
  petrified_elder: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 80,
    occlude: { pad: 14, alpha: 0.25 }, bodyScale: 0.22, veil: {},
    forbidOn: ['water', 'lava', 'chasm'],
    resonance: { radius: 560 } },
  petrified_trunk: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 26,
    forbidOn: ['water', 'lava', 'chasm'], surface: { hw: 1.9, hh: 0.55 },
    resonance: { radius: 420 } },
  /** The gaze fabric's stone: solid, brittle (bursting it is the counterplay —
   *  and the break TOLLS, so silencing a watcher rings the zone: the
   *  tradeoff is the mechanic), listed in the weald's theme.gaze kinds. */
  watcher_stone: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 46,
    forbidOn: ['water', 'lava', 'chasm'],
    brittle: { on: ['hit'], color: '#9a948a', orbChance: 0.2 },
    dissolve: { material: 'stone', motion: 'shatter' }, // THE DISSOLUTION GRAMMAR (D1): the watcher cracks apart AS stone; its toll still rings
    resonance: { radius: 520 } },
  // Winter clutter (the taiga's furniture).
  ice_spike: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 24 },
  snowman:   { overlap: 'solid', blocksMove: true, spacing: 60 },
  signpost:  { overlap: 'solid', blocksMove: true, spacing: 70, bodyScale: 0.35 },
  // OBLONG FURNITURE (DoodadRule.surface, the hit-surface fabric): kinds whose
  // painter draws an oriented oblong collide as that oblong — half-extents as
  // fractions of the channel radius, spun by the SAME `rot` the painter reads
  // (or PINNED via orient:'fixed' when the painter draws unspun / only leans),
  // so hitbox and pixels agree in every placement mode (scatter, formation
  // rot:'chain', structure sills). Fractions mirror the painter's drawn
  // proportions — keep the two in sync when retuning either. Kinds left as
  // discs on purpose: rib_arch (multi-hoop arch — needs multi-part surfaces),
  // gallows/soul_cage (walk-on platform / hanging cage: the small bodyScale
  // disc IS the intent), wall/cliff/wyrm_coil (stamped as overlapping RUNS,
  // where the run's own overlap is the seal — see THE OVERLAPPING-RUN
  // HOLDOUT below), tooth_row (an offset C-arc no centered
  // rect can hug — it wears a snugged bodyScale disc instead),
  // crumbling_wall/secret_wall (FUNCTIONAL PLUGS: the full disc IS the door —
  // it must seal its gap until popped, so their VISUAL rolls mono
  // [doodadVisuals cluster: 0] to match the sealing mass, never the other way
  // around), and the true circles the sweep verified honest as drawn:
  // mounds, kiln/salt/umbilic columns, wells, pot clusters, vents, domes,
  // shard clusters.
  //
  // THE OVERLAPPING-RUN HOLDOUT (wall/cliff/wyrm_coil). These kinds are not
  // stamped as single bodies but as RUNS whose neighbours overlap, and the
  // overlap IS the seal — so their surface is judged by what survives BETWEEN
  // two stamps, not by how well one stamp hugs its own pixels. The original
  // note argued only about rect joints; the same pinhole opens under a LOBED
  // multi-circle, which is the live temptation here because wyrm_coil paints
  // through the boulder painter with cluster 0.35 (doodadVisuals.ts) while
  // colliding as a disc. Wiring it to rockForm was measured against the real
  // arc World.wyrmWallSpots lays (7 coils, radius 30, fanned 0.85π at 88px —
  // adjacent centres 38.8px apart) over 24k adjacent pairs:
  //   DISC  — every pair overlaps by ≥21.2px. The seal is STRUCTURAL: no body
  //           of any radius, and no zero-width ray, can ever thread it.
  //   LOBED — the widest gap opens to +9.6px. 13.7% of sealed passes grow a
  //           slit a sight ray crosses (the coils declare blocksSight), and
  //           0.4% admit the game's radius-4 bodies (gnatling, soul_mote,
  //           grave_mite, emberling).
  // A blockade whose whole job is that the map must not lie about a sealed
  // road cannot trade a guarantee for a 1-in-7 leak to buy silhouette parity.
  // The honest fix for a functional plug is the crumbling_wall precedent —
  // pin the VISUAL to the sealing mass — never shrink the collision to the
  // rolled look. Re-measure before any future wiring; the probe's RIG H
  // (balance/probe_coherence.ts) fails if wyrm_coil stops resolving as a disc.
  firewood_pile: { overlap: 'solid', blocksMove: true, spacing: 50, surface: { hw: 1.05, hh: 0.55 }, fuel: 'timber' },
  // Settlement + wayside clutter (towns, roads, farms, ruins).
  fountain:  { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 140 },
  well:      { overlap: 'solid', blocksMove: true, spacing: 110 },
  lantern_post: { overlap: 'solid', blocksMove: true, spacing: 90, bodyScale: 0.3 },
  bench:     { overlap: 'solid', blocksMove: true, spacing: 60, surface: { hw: 1.0, hh: 0.42 } },
  market_stall: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 90, surface: { hw: 0.9, hh: 0.85 } },
  broken_cart:  { overlap: 'solid', blocksMove: true, spacing: 80, surface: { hw: 0.85, hh: 0.55, angle: 0.22 } },
  // The night-feast kit: stakes are thin honest posts, the wreck is a
  // cart-class solid, husks are walk-over litter (the feast reads underfoot).
  feeding_stake: { overlap: 'solid', blocksMove: true, spacing: 34, surface: { hw: 0.34, hh: 0.34 } },
  // The widdershin court's dressing (the confusion family's landmarks).
  witch_bell: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 120, bodyScale: 0.35,
    forbidOn: ['water', 'lava', 'chasm'],
    resonance: { radius: 420 } },
  mazing_stone: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 60,
    forbidOn: ['water', 'lava', 'chasm'] },
  coach_wreck:  { overlap: 'solid', blocksMove: true, spacing: 90, surface: { hw: 0.9, hh: 0.55, angle: 0.15 }, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  drained_husk: { overlap: 'ground', walkOnly: true },
  scarecrow: { overlap: 'solid', blocksMove: true, spacing: 90, bodyScale: 0.3 },
  hay_bale:  { overlap: 'solid', blocksMove: true, spacing: 55, fuel: 'kindling',
    surface: { hw: 1.0, hh: 0.72 } }, // the rolled bale's drawn ellipse (r × 0.75r)
  pot_cluster: { overlap: 'solid', blocksMove: true, spacing: 45 },
  rubble:    { overlap: 'ground', walkOnly: true },
  // Home furnishings (blueprint rooms; plan cells pin them, so spacing only
  // matters if a recipe ever scatters them loose). Drawn axis-aligned in a
  // room — surfaces pin 'fixed' so the slab never spins with a stray rot.
  bed:       { overlap: 'solid', blocksMove: true, spacing: 40,
    surface: { hw: 0.72, hh: 1.05, orient: 'fixed' } }, // headboard-north frame (taller than wide)
  hearth:    { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 60, warms: true,
    surface: { hw: 0.85, hh: 0.6, orient: 'fixed' } },  // chest-high stone: stops arrows, not eyes — and WARMS (windchill)
  stool:     { overlap: 'solid', blocksMove: true, spacing: 30, bodyScale: 0.7 },
  shelf:     { overlap: 'solid', blocksMove: true, spacing: 40,
    surface: { hw: 0.95, hh: 0.34, orient: 'fixed' } }, // a wall-hugging board (wide, shallow)
  rug:       { overlap: 'ground', walkOnly: true },
  // THE INN KIT (the inn wave): the same law as the home kit — plan cells
  // pin them, surfaces pin 'fixed' where the painter draws a slab, and the
  // waist-high pieces (a counter, a candle, a flower box) stop feet but
  // never the eye or the arrow. Any plan anywhere furnishes with them
  // (data/structures.ts legend chars t c a K j x i J u l). A CHAIR is
  // walk-over DECOR (her word: a room full of pushed-back chairs must stay
  // walkable — the rug's law, drawn under the bodies that cross it).
  tavern_table: { overlap: 'solid', blocksMove: true, spacing: 50, bodyScale: 0.9 },
  chair:        { overlap: 'ground', walkOnly: true },
  // A WALL LANTERN hangs from a wall's outer face — inert to feet (its
  // bracket is above head height), a light and nothing else on the ground.
  wall_lantern: { overlap: 'inert', spacing: 16 },
  // THE STAIRWAY (engine/storeys.ts): the flight's drawn face over the
  // storey_stair link cells — pure walk-over decor; the LINK REGION under
  // it is the crossing, the painter only shows where the treads climb.
  stairway:     { overlap: 'ground', walkOnly: true },
  bar_counter:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 26,
    surface: { hw: 1.0, hh: 0.42, orient: 'fixed' } }, // one plank run — consecutive cells read as one counter
  keg:          { overlap: 'solid', blocksMove: true, spacing: 30,
    surface: { hw: 0.9, hh: 0.55, orient: 'fixed' } }, // a cask on its side (long east-west)
  dresser:      { overlap: 'solid', blocksMove: true, spacing: 40,
    surface: { hw: 0.95, hh: 0.4, orient: 'fixed' } }, // wall-hugging (wide, shallow) like the shelf
  linen_chest:  { overlap: 'solid', blocksMove: true, spacing: 30,
    surface: { hw: 0.8, hh: 0.55, orient: 'fixed' } },
  candle_stand: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 26, bodyScale: 0.45 },
  washstand:    { overlap: 'solid', blocksMove: true, spacing: 30, bodyScale: 0.75 },
  coat_rack:    { overlap: 'solid', blocksMove: true, spacing: 30, bodyScale: 0.5 },
  planter:      { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 40,
    forbidOn: ['water', 'lava', 'chasm'],
    surface: { hw: 1.0, hh: 0.5, orient: 'fixed' } }, // a plank box (wide, shallow)
  banner_post: { overlap: 'solid', blocksMove: true, spacing: 90, bodyScale: 0.3 },
  // The Mummers' camp kit (the mimicry troupe — data/compositions.ts
  // 'mummers_camp'): the standard flies like any banner; the practice
  // glass is brittle scenery that SINGS when a blow finds it.
  masque_banner: { overlap: 'solid', blocksMove: true, spacing: 90, bodyScale: 0.3 },
  mirrorglass_shard: {
    overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 60, bodyScale: 0.5,
    forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    brittle: { on: ['hit'], color: '#dbe6ee' },
    dissolve: { material: 'glass' }, // THE DISSOLUTION GRAMMAR (D1): the practice glass sings apart AS glass; the line retired
  },
  // THE SKEP WAKES: any strike that plays the surfaces TOLLS the hive
  // (resonance — the doodad-native noise fabric): the hum lures the idle,
  // alerts the pack, and the roused bees' own widened senses close the
  // lock on the offender. The skep itself is the trigger; the bees are
  // the answer (skep_bee: habitat-bound with a territory-wide grace).
  beehive:   { overlap: 'solid', blocksMove: true, spacing: 75,
    resonance: { radius: 420, color: '#e0b048', voice: 'thrum' } }, // the skep BUZZES its toll (M-TOLL)
  // THE THICKET MENDS ITS OWN (thicket_heal — the ally direction's first row):
  // the bramble quietly restores the grove's wounded kin while you fight them.
  // BOTH halves are load-bearing — target 'ally' without a faction matches
  // nobody by construction (isEffectTarget). Burn the brambles to stop it.
  thicket:   { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 28, occlude: { pad: 12, alpha: 0.35 }, mutable: true, fuel: 'kindling',
    effect: { id: 'thicket_heal', target: 'ally', faction: 'sylvan', interval: 2.6, radius: 130, chance: 0.6, power: 5 } },
  tombstone: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 22, mutable: true,
    surface: { hw: 0.65, hh: 0.34 }, // the headstone slab (arch face 1.3r wide; thin depth)
    sightShadow: { mul: 0.35 } },    // waist-high: a soft short gloom, never a rampart's night
  // Hazard solids — now also kept OUT of pools/pits (the QA fix) and apart enough to
  // read as distinct shards/vents (crystal bumped 30→60 so two never near-touch).
  crystal:   { overlap: 'solid', blocksMove: true, blocksShot: true,  spacing: 60, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  lava_vent: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 44, forbidOn: ['water', 'chasm'] },
  // Ground overlays — terrain that merges freely. chasm/lava/vines BLOCK but stay
  // 'inert'/'ground' in the overlap check (today's behaviour).
  // A chasm ENGULFS what it cuts through (a boulder can't hover over the
  // void); lava/water keep the lapping look (boulders shoulder out of pools).
  // The LIQUID family POURS (DoodadRule.pour): blob stamps rasterize one
  // organic body on the landmark lattice instead of scattering big circles,
  // and near-touching bodies of a kind FUSE contiguous. Blocking members
  // (chasm, magma_core) pour but never auto-fuse (fuseGap 0) — merging two
  // blockers could choke a corridor. Water keeps a depth heart so its ponds
  // still swim past the wading shelf. Vines deliberately stay a scatter:
  // a tangle IS an interlocking weave.
  chasm:     { overlap: 'inert',  blocksMove: true,  blocksShot: false, swallowsSolids: true, pour: { fuseGap: 0 }, hazardGround: true,
    // Every chasm is a REAL drop (the pitfall fabric): grasp the lip, fall
    // past it — what falling MEANS stays the 'chasm' region row's policy
    // unless the zone's theme.pitfall says descend.
    fall: { region: 'chasm' } },
  // LAVA is a LIQUID now: crossable ground that COOKS the uninsured (the
  // 'lava' RegionKind carries the standDamage; fliers, habitat-matched
  // bodies and immuneGround bearers wade free). The impassable molten
  // WALL — the caldera's spiral — is the separate magma_core kind below.
  // The heat stands off the melt: both melt kinds carry their rim-band wash
  // as RULE DATA (the world's rule-effect attach) — the old engine special
  // case, now one row any hazard kind can author.
  lava:      { overlap: 'ground', pour: {}, hazardGround: true,
    effect: { id: 'heat_wash', interval: 1.1, radius: 64, chance: 0.55, power: 3 } },
  magma_core: { overlap: 'inert', blocksMove: true, blocksShot: false, pour: { fuseGap: 0 },
    effect: { id: 'heat_wash', interval: 1.1, radius: 64, chance: 0.55, power: 3 } },
  // The wayfarer kit: story furniture for roads, coasts and working woods.
  weathered_statue: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 90, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    // The statue painter's plinth is a FULL ±r SQUARE — the drawn corners
    // used to phase through the old disc; now they block like they look.
    surface: { hw: 1.0, hh: 1.0 } },
  wayshrine:      { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 160, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    surface: { hw: 0.72, hh: 0.78 } }, // the niche hut's body + roof overhang
  gallows:        { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 200, bodyScale: 0.45, forbidOn: ['water', 'lava', 'chasm'] },
  fishing_rack:   { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 70, bodyScale: 0.5, forbidOn: ['lava', 'chasm'],
    // Post-to-post rail line (fracs ride the 0.5 body radius → 1.05r × 0.175r).
    surface: { hw: 2.1, hh: 0.35 } },
  charcoal_mound: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 150, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  // The scavenger-web dressing: graveland + mire texture. gel_pool is a
  // POURED ground liquid (contiguous organic bodies, fuse-welded) — the
  // quag gels' habitat ground; the rest are solids on the wayfarer pattern.
  gel_pool:      { overlap: 'ground', pour: {} },
  sunken_stone:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 80, forbidOn: ['lava', 'chasm'],
    surface: { hw: 0.7, hh: 0.42 } }, // the drowned stele: same monolith base as its dry kin
  black_obelisk: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 200, bodyScale: 0.55, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  tallow_stump:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 120, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  barrow_mound:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 220, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  hollow_log:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 140, bodyScale: 0.6, forbidOn: ['water', 'lava', 'chasm'],
    // The log painter's trunk (1.7r × 0.62r) — fracs ride the 0.6 body radius.
    surface: { hw: 2.85, hh: 1.05 } },
  bone_cairn:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 110, bodyScale: 0.7, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  // The storm-scar kit: where lightning kept an appointment. All INERT —
  // the formations doctrine's look-alikes; the live hazards live elsewhere.
  fulgurite:       { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 150, bodyScale: 0.6, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  charged_crystal: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 130, bodyScale: 0.75, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  static_bloom:    { overlap: 'ground' },
  storm_glass:     { overlap: 'ground', forbidOn: ['water', 'lava', 'chasm'] },
  // The hive kit: the Seethe's warren furniture — spires block like towers,
  // seeps stand solid, clutches and husks are walk-over litter.
  hive_spire:  { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 140, bodyScale: 0.6, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  resin_node:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 90, bodyScale: 0.8, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  egg_clutch:  { overlap: 'ground', walkOnly: true },
  brood_husk:  { overlap: 'ground', walkOnly: true },
  vines:     { overlap: 'inert',  blocksMove: true,  blocksShot: false, spin: true },
  bridge:    { overlap: 'ground', spans: true },
  mud:       { overlap: 'ground', pour: {} },
  swamp:     { overlap: 'ground', pour: {}, hazardGround: true },
  bog:       { overlap: 'ground', pour: {}, hazardGround: true },
  water:     { overlap: 'ground', pour: { depthCore: true }, hazardGround: true },
  ice:       { overlap: 'ground', pour: {} },
  sand:      { overlap: 'ground', pour: {} },
  heat_shimmer: { overlap: 'ground', walkOnly: true, forbidOn: ['water', 'chasm'] },
  // The doodad kingdom (round 4).
  dead_tree: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 24, bodyScale: 0.35, fuel: 'timber' },
  stump:     { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 22 },
  log:       { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 26, surface: { hw: 1.7, hh: 0.62 } },
  flowers:   { overlap: 'ground', fuel: 'kindling' },
  reeds:     { overlap: 'ground', walkOnly: true, fuel: 'kindling', sightCover: 1 },
  cactus:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 30, forbidOn: ['water', 'chasm'] },
  web:       { overlap: 'ground', walkOnly: true },
  geyser:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 48, forbidOn: ['water', 'chasm'] },
  // THE TIMED GEYSER's mouth (engine/geysers.ts — the beat fixture, NOT the
  // static kind above): non-blocking on purpose — standing in the throat
  // when it blows is the country's honest worst idea, so the throat must be
  // standable. Placed at zone LOAD by the fabric's own law (it MAY stand in
  // shallows, which the static kind's forbidOn forbids); never gen-stamped.
  beat_vent: { overlap: 'ground', walkOnly: true },
  snowdrift: { overlap: 'ground', pour: {} },
  bone_pile: { overlap: 'ground', walkOnly: true },
  brazier:   { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 40, warms: true },
  standing_stone: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 46,
    surface: { hw: 0.7, hh: 0.42 } }, // the slab monolith's base (widest ±0.7r)
  // A walkable gravel path (stays on walkable ground in grid zones). THE
  // first traveled way of the clearway fabric: blocking scatter routes
  // around it / is carved off it (overgrown stretches excepted), soft wet
  // ground under it is decked causeway-style (big bodies ford instead), and
  // molten/void ground cuts it — a road that meets lava stops at the shore.
  road:      { overlap: 'ground', walkOnly: true,
    clearway: { decks: ['water', 'tide_pool', 'mud', 'bog', 'swamp', 'ice'],
      yieldsTo: ['lava', 'magma_core', 'cinder', 'gore', 'chasm'] } },
  grass:     { overlap: 'ground', fuel: 'kindling' },
  /** The Field's boundary fringe: pure visual, deliberately NOT walk-gated —
   *  it straddles the tallgrass rim to round the raster's right angles off. */
  hedgerow:  { overlap: 'ground', fuel: 'kindling' },
  brush:     { overlap: 'ground', spin: true, fuel: 'kindling', sightCover: 1 },
  // A lit fire WARMS (the windchill lane's mercy): any camp's ring of light
  // is a warm island on the cold slope — friend's or foe's.
  campfire:  { overlap: 'ground', warms: true },
  ritual_pentagram: { overlap: 'ground' },
  tentacle_field:   { overlap: 'ground' },
  cave_entrance:    { overlap: 'trigger', spacing: 40, seedPaired: true },
  // Flesh themed doodads (walk-gated so they land inside the carved chambers).
  flesh_pod: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 36 },
  bone:      { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 26 },
  gore:      { overlap: 'ground', walkOnly: true, pour: {} },
  // Volcanic themed doodads.
  obsidian:   { overlap: 'solid', blocksMove: true, blocksShot: true,  spacing: 34, forbidOn: ['water', 'lava', 'chasm'] },
  cinder:     { overlap: 'ground', walkOnly: true, pour: {} },
  ember_vent: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 32, forbidOn: ['water', 'chasm'] },
  // Descent doodads. light_spot/descent_platform are non-blocking triggers (touched
  // by the engine); void_chasm is an inert fall pit (reports 'void' → recovery);
  // ruin_obelisk is a solid that carries a lashing trap DoodadEffect.
  light_spot:       { overlap: 'trigger', spacing: 60 },
  void_chasm:       { overlap: 'inert', blocksMove: true, blocksShot: false, swallowsSolids: true, hazardGround: true },
  ruin_obelisk:     { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 46,
    surface: { hw: 0.7, hh: 0.42 } }, // the gem-set monolith's base
  descent_platform: { overlap: 'trigger', spacing: 40 },
  // Marine: kelp is walkable cover (decorative); coral + sea rocks are solids.
  // LIVE marine flora carries HABITAT (the coherence fabric): it belongs in
  // or beside water — an aquatic zone (whole-arena seabed) satisfies
  // trivially, a coastal zone's pieces keep to its shallows and pools, and a
  // dry meadow simply refuses them. The DRY vocabulary (kelp_wrack,
  // bleached_coral — what the tide LEFT) declares none on purpose.
  kelp:     { overlap: 'ground', walkOnly: true,
    habitat: { near: ['water', 'tide_pool', 'brine_sink'] } },
  /** The kelp TREE (the thresher-forest anchor): a thin stipe underfoot —
   *  bodies weave between the stalks, shots sail through — while the frond
   *  crown above BREAKS SIGHT and occlusion-fades near the hero: the forest
   *  hides what stands in it, both ways, without ever walling you in. */
  giant_kelp: { overlap: 'solid', blocksMove: true, blocksShot: false, blocksSight: true,
    spacing: 26, occlude: { pad: 12, alpha: 0.28 }, bodyScale: 0.16, veil: {},
    habitat: { near: ['water', 'tide_pool', 'brine_sink'] } },
  coral:    { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 30,
    habitat: { near: ['water', 'tide_pool', 'brine_sink'] } },
  sea_rock: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 40, rockForm: { cluster: 0.3 }, sightShadow: { softR: 26 } },
  // The littoral kit. The mangrove is a TREE (canopy, veil, walk-under);
  // pools are ground overlays sensed by kind (world/regions.ts rows); the
  // brine sink POURS like water so neighbouring sinks weld into one body
  // with a true deep heart — swimming in the water that burns is on you.
  mangrove:  { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 20, occlude: { pad: 10, alpha: 0.3 }, bodyScale: 0.3, veil: {}, mutable: true },
  kelp_wrack: { overlap: 'ground', walkOnly: true },
  bleached_coral: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 30 },
  tide_pool: { overlap: 'ground', hazardGround: true },
  brine_sink: { overlap: 'ground', pour: { depthCore: true }, hazardGround: true },
  hull_wreck: { overlap: 'solid', blocksMove: true, spacing: 110, surface: { hw: 1.6, hh: 0.55, angle: 0.1 }, forbidOn: ['lava', 'chasm'] },
  coil_idol: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 70, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  // The ship-deck kit: the mast is the deck's one true solid (a thin pole —
  // shots and sight pass over the rigging); rails are pure dressing laid
  // along the bulwark line (the hull wall behind them does the blocking);
  // cargo is honest crate cover. The ghost hull at sea blocks NOTHING —
  // the whole point is sailing into her shadow to board.
  ship_mast: { overlap: 'solid', blocksMove: true, spacing: 120 },
  ship_rail: { overlap: 'ground' },
  cargo_stack: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 60 },
  ghost_hull: { overlap: 'ground' },
  // THE SOULRIVER KIT (the River of Souls — layoutRecipes 'soulriver' +
  // world/soulriver.ts). Soul-water is true water (pour + depth + ground
  // sensing); the pier is footing like any bridge; the spirit gate and the
  // candle rafts are walk-through dress (a gate must never bar its own
  // dock); wake-lanterns are slim standing lights on the aprons.
  soul_water: { overlap: 'ground', pour: { depthCore: true }, hazardGround: true },
  bone_pier:  { overlap: 'ground', spans: true },
  soul_gate:  { overlap: 'ground', walkOnly: true, forbidOn: ['water', 'soul_water', 'lava', 'chasm'] },
  wake_lantern: { overlap: 'solid', blocksMove: true, spacing: 70, bodyScale: 0.3,
    forbidOn: ['water', 'soul_water', 'lava', 'chasm'] },
  // Rafts + rushes carry NO habitat row on purpose: their tileset rows are
  // always SHORE-BANDED (where: field 'shore' over soul_water), which is the
  // stricter, placement-time water-adjacency law already.
  candle_raft: { overlap: 'ground' },
  drowned_cairn: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 80,
    forbidOn: ['water', 'soul_water', 'lava', 'chasm'] },
  // The water took it back: no soul_water forbid ON PURPOSE — a statue may
  // stand waist-deep in the shallows (the channel's sailing lane is kept
  // clear by the recipe's own reservations, never by this rule).
  sunken_statue: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 90,
    forbidOn: ['lava', 'chasm'], surface: { hw: 1.0, hh: 1.0 } },
  pale_rushes: { overlap: 'ground', walkOnly: true },
  // Mycelia fungal doodads. giant_mushroom/fruiting_tower are tree-like solids; spore_pod
  // is an active puffer (blocks move not shots, like lava_vent); glow_cap/mycelial_mat are
  // walkable ground overlays (decoration + the spore carpet).
  // Giant fungus stands on a STALK now (bodyScale, the walk-under-tree
  // mechanism): feet and arrows respect the stalk, eyes respect the cap —
  // fight in the spore-shade beneath the crown.
  giant_mushroom: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 42, occlude: { pad: 12, alpha: 0.3 }, bodyScale: 0.3, veil: {} },
  fruiting_tower: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 54, occlude: { pad: 12, alpha: 0.3 }, bodyScale: 0.26, veil: {} },
  spore_pod:      { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 38, forbidOn: ['water', 'lava', 'chasm', 'bog'] },
  glow_cap:       { overlap: 'ground' },
  mycelial_mat:   { overlap: 'ground', walkOnly: true },
  // Plan-structure furniture. A closed door blocks EVERYTHING; the derivations
  // below consult Doodad.door state, so opening/breaking it clears movement,
  // shots, and sight in one flip. A window passes shots + sight, never bodies.
  // veilPierce: an INTERACTABLE must stay discernible through the sight
  // veil — a door shares the wall's plane and otherwise reads as wall.
  door:   { overlap: 'solid', blocksMove: true, blocksShot: true, blocksSight: true, veilPierce: true },
  window: { overlap: 'solid', blocksMove: true, blocksShot: false, blocksSight: false,
    surface: { hw: 0.7, hh: 0.28 } }, // the sill slab — flush with its wall run, no room-side bulge
  dock:   { overlap: 'trigger', spacing: 40 },
  muster_horn: { overlap: 'trigger', spacing: 30 }, // the harborhold's gate post — a dwell ring, not a wall
  bounty_board: { overlap: 'trigger', spacing: 30 }, // the plaza's writ board — same law
  breach: { overlap: 'trigger', spacing: 60 },
  // The Voyage's streamed coastline: the boat can't drive ashore, but a
  // shot arcs over the shallows (sight too — you can see the beach you round).
  landmass: { overlap: 'inert', blocksMove: true, blocksShot: false },
  isle_beacon: { overlap: 'trigger', spacing: 0 },
  // The rock grammar's kin: a cairn is low (step behind it, shoot over it),
  // scree is decoration underfoot, a spire is a full standing block.
  cairn:      { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 80, forbidOn: ['water', 'lava', 'chasm'] },
  scree:      { overlap: 'ground', walkOnly: true },
  // A shattered track-stone's remains (THE SHATTER READ, engine/tracks.ts
  // shatterFx): planted at the death point by the retire burst, drying away
  // on the evap fabric — decoration underfoot exactly like scree.
  boulder_rubble: { overlap: 'ground', walkOnly: true },
  rock_spire: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 60, forbidOn: ['water', 'lava', 'chasm'],
    rockForm: { spire: true } }, // spires always roll MONO — one snug honest column
  // Flora clarity: a berry bush is walkable cover exactly like brush; ferns
  // are pure understory decoration.
  berry_bush: { overlap: 'ground', spin: true, fuel: 'kindling', sightCover: 1 },
  fern:       { overlap: 'ground', walkOnly: true, spin: true, fuel: 'kindling' },
  // The fungal kit: shelves are low solids (step behind, shoot over);
  // toadstools are walkable fairy-ring decoration.
  shelf_fungus: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 36, forbidOn: ['water', 'lava', 'chasm'] },
  toadstool:    { overlap: 'ground', walkOnly: true },
  // The flesh kit: membranes + veins are walkable tissue (kept inside the
  // carved chambers); stalks, ribs and teeth are LOW solids — cover you can
  // shoot over, growing out of the meat.
  flesh_membrane: { overlap: 'ground', walkOnly: true },
  vein_cluster:   { overlap: 'ground', walkOnly: true },
  // The stalk's iris pops like the wall-knot (brittle 'hit' — the gaze pair,
  // both poppable): the gaze lane's live filter drops a burst stalk, and the
  // fell lane refuses it from here on (breakables BREAK, their own spoils law).
  eye_stalk: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 46, forbidOn: ['water', 'lava', 'chasm'],
    brittle: { on: ['hit'], color: '#d8b04a' },
    dissolve: { material: 'pod', debrisLook: { color: '#8a3848' } } }, // THE DISSOLUTION GRAMMAR (D1): the stalk bursts as meat; the line retired
  rib_arch:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 50, forbidOn: ['water', 'lava', 'chasm'] },
  // The tooth arc is an OFFSET C (gum ring 0.66r, outer stroke 0.82r) — a
  // centered rect can't hug it, so it keeps a disc snugged to the drawn arc.
  tooth_row: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 64, bodyScale: 0.85, forbidOn: ['water', 'lava', 'chasm'] },
  // The flesh country kit: blood/bile/tears pour like gore; clots, arteries,
  // polyps and eye-knots are LOW solids (shoot over the meat); knuckles and
  // the heart are full blocks. The sphincter's rule blocks everything — its
  // Doodad.door state is what opens the way (the derivations consult it).
  blood_pool:   { overlap: 'ground', walkOnly: true, pour: {} },
  clot_mound:   { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 40, forbidOn: ['water', 'lava', 'chasm'] },
  artery_stalk: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 56, forbidOn: ['water', 'lava', 'chasm'] },
  sphincter:    { overlap: 'solid', blocksMove: true, blocksShot: true, blocksSight: true },
  // The gross little door: a taut skin drum you can SEE through (dimly) but
  // not walk or shoot through — until it pops (urn-grammar: press in or
  // strike). Sometimes the pocket paid to be sealed.
  membrane_seal: { overlap: 'solid', blocksMove: true, blocksShot: true, blocksSight: false,
    brittle: { on: ['hit', 'near'], reach: 26, color: '#c86a72',
      orbChance: 0.25, gemChance: 0.08 },
    dissolve: { material: 'pod', debrisLook: { color: '#b06a72' } } }, // THE DISSOLUTION GRAMMAR (D1): the skin drum bursts as lobes; the line retired
  chyme_pool:   { overlap: 'ground', walkOnly: true, pour: {} },
  // The polyp rides the hazard-breakable grammar (gas_pod's sour cousin) —
  // pop it at range or wear the belch.
  gas_polyp:    { overlap: 'inert', spacing: 44,
    brittle: { on: ['hit', 'near'], reach: 34, color: '#a8b86a',
      fume: { radius: 72, linger: 3.0, dmgMult: 0.7, color: '#a8b86a', fx: 'sporeburst' } },
    dissolve: { material: 'pod' } }, // THE DISSOLUTION GRAMMAR (D1): the polyp bursts; the belch as ever; the line retired
  villus_bed:   { overlap: 'ground', walkOnly: true },
  gut_knuckle:  { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 52, forbidOn: ['water', 'lava', 'chasm'] },
  // Burst the eyes and the wall stops watching: a SOLID brittle (the
  // crumbling_wall idiom) — the gaze lane's live filter drops it on pop.
  ocular_knot:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 46, forbidOn: ['water', 'lava', 'chasm'],
    brittle: { on: ['hit'], color: '#d8b04a' },
    dissolve: { material: 'pod', debrisLook: { color: '#5e2030' } } }, // THE DISSOLUTION GRAMMAR (D1): the eyes burst as meat; the line retired
  lash_bed:     { overlap: 'ground', walkOnly: true },
  weep_spring:  { overlap: 'ground', walkOnly: true, pour: {} },
  colossal_heart: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 80 },
  // The hell-steppes kit: fins are standing wall-pieces (full blocks — the
  // steppes' navigate-around skyline at doodad scale); stakes are thin (step
  // behind one, shoot past it); only chain sockets block passage; fissures are small
  // blocking rents; the abyssal rent is the steppes' FALL pit — void_chasm's
  // hell twin (its stamp marks fall:true; the fall physics ride the recovery
  // machinery, not the kind).
  // The fin's rot only LEANS the drawn blade (sin·0.16), so its surface is
  // PINNED ('fixed'): the root ellipse it erupted through, not a spun slab.
  hell_fin:      { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 64, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    surface: { hw: 0.9, hh: 0.42, orient: 'fixed' } },
  impaler_stake: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 90, bodyScale: 0.4, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  hell_chain: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 58,
    occlude: { pad: 0, alpha: 1 }, forbidOn: ['water','lava','chasm','swamp','bog'] },
  hell_chain_pin: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 42,
    forbidOn: ['water','lava','chasm','swamp','bog'] },
  ember_fissure: { overlap: 'inert', blocksMove: true, blocksShot: false, spacing: 70, forbidOn: ['water', 'lava', 'chasm'] },
  abyssal_rent:  { overlap: 'inert', blocksMove: true, blocksShot: false, swallowsSolids: true, hazardGround: true,
    // A REAL drop like its karst twin above (the pitfall fabric): falls
    // resolve through the ABYSS row — hell's burn, its ember rim, "the
    // abyss" — not the generic 'void' the stamp flag alone would reach.
    fall: { region: 'abyss' } },
  gate_stair:    { overlap: 'ground', walkOnly: true },
  // The ossuary kit: mounds are the bonefields' rolling skyline (step around,
  // shoot over); niches are the reliquary's shelf-walls (full blocks — rows of
  // them read as corridors); pits open where the overflow was tipped.
  bone_mound:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 90, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  ossuary_niche: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 30, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    // The shelf bar (reliquary rows lay these rot:'chain' — flat corridor
    // walls now, not scalloped circle-chains).
    surface: { hw: 0.95, hh: 0.46 } },
  charnel_pit:   { overlap: 'inert', blocksMove: true, blocksShot: false, spacing: 130, forbidOn: ['water', 'lava', 'chasm'] },
  // The leyline kit: conduits flow underfoot (pure ground glow — the chain
  // formations draw literal leylines); fonts break the surface as crystal;
  // the RESONANCE NODES carry each element's standing hazard as RULE DATA
  // (DoodadRule.effect) — the playstyle changer: pyre volleys, gale lances,
  // rime chill bands, stone grind. Every number is authorable per kind.
  ley_conduit: { overlap: 'ground', walkOnly: true },
  ley_font:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 84, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  pyre_node:   { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 190, forbidOn: ['water', 'lava', 'chasm'],
    effect: { id: 'lava_orb', skillId: 'magma_glob', interval: 3.6, radius: 330, chance: 0.5, power: 5 } },
  gale_node:   { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 190, forbidOn: ['water', 'lava', 'chasm'],
    effect: { id: 'crystal_beam', interval: 2.8, radius: 300, width: 15, chance: 0.55, power: 7 } },
  rime_node:   { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 190, forbidOn: ['lava', 'chasm'],
    effect: { id: 'heat_wash', element: 'cold', color: '#9fd8ff', interval: 1.2, radius: 110, chance: 0.5, power: 4 } },
  stone_node:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 190, forbidOn: ['water', 'lava', 'chasm'],
    effect: { id: 'heat_wash', element: 'physical', color: '#d8b06a', interval: 1.4, radius: 96, chance: 0.5, power: 5 } },
  // The abyss kit: cracks glow underfoot; spines reef into jagged cover.
  abyss_crack: { overlap: 'ground', walkOnly: true },
  abyss_spine: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 44, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  // The colosseum's seats: pure scenery on the stands (the recipe places them
  // over wall cells deliberately — the crowd sits WHERE you cannot walk).
  crowd_row: { overlap: 'ground' },
  // The river-of-flame kit: the forge-altar monument (a composition centerpiece,
  // huge spacing so two never crowd), gibbet cages that split when struck (the
  // strike-surface seam), banner poles you duck behind but shoot past, and
  // low bone-pyres. Every solid lists the full liquid forbidOn (the inverse
  // invariant genqa asserts).
  hellforge_anvil: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 200, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    // The forge painter draws UNSPUN (no rot read): slag plinth + iron block.
    surface: { hw: 1.05, hh: 0.6, orient: 'fixed' } },
  soul_cage:     { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 84, bodyScale: 0.4, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    // THE DISSOLUTION GRAMMAR (D1) — THE PRECISION TEST: the line carried
    // information (a soul is released), so the release is DRAWN before the
    // line goes: the cage shatters as iron and the pop's own longer flash
    // speaks the 'wisp' voice — a pale mote slipping up and away.
    brittle: { on: ['hit'], color: '#9fd4ff', orbChance: 0.12, pop: { life: 1.1 } },
    dissolve: { material: 'iron', voice: 'wisp' } },
  demon_banner:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 88, bodyScale: 0.35, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  pyre_heap:     { overlap: 'inert', blocksMove: true, blocksShot: false, spacing: 96, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  // The boundary-gate + durance kit: the arch is a walk-UNDER span (its stone
  // flies overhead — nothing on the ground blocks); pylons and idols are true
  // monuments; the rack is low furniture you shoot over.
  gate_arch:     { overlap: 'ground', walkOnly: true },
  gate_pylon:    { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 120, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    surface: { hw: 0.7, hh: 0.42 } }, // coursed monolith (the slab painter's base)
  // The toll-gate's timber kit (the Holdfast waypost — same policies as the
  // stone kit above: the arch is a walk-under span, the post a true solid).
  toll_arch:     { overlap: 'ground', walkOnly: true },
  toll_post:     { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 120, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    surface: { hw: 0.7, hh: 0.42 } }, // squared timber post (the slab painter's base)
  hate_brazier:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 40 },
  torture_rack:  { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 84, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    surface: { hw: 0.85, hh: 0.5 } }, // the rack bed + rollers — low dark furniture, not a pillar
  hate_idol:     { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 110, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    surface: { hw: 1.0, hh: 1.0 } }, // the statue plinth square (weathered_statue's twin)
  // The war-wound kit — the surface rift's ground scars: the rent is the
  // ember_fissure's hate-lit twin (a cut you walk AROUND, shots pass); the
  // glass is obsidian's (a solid you shelter behind).
  hate_rent:  { overlap: 'inert', blocksMove: true, blocksShot: false, spacing: 90, forbidOn: ['water', 'lava', 'chasm', 'gore'],
    // THE TEAR CADENCE — the wound's answer to the lava vent, inverted: the
    // volcano lobs fire OUT in arcs; the rent tears the ground open UNDER
    // the nearby world (the vent-volley seam — payload skill + telegraph
    // tint are the effect's own data).
    effect: { id: 'lava_orb', skillId: 'hate_eruption', color: '#7de84a', interval: 6.5, radius: 170, count: 1, ringRadius: 95, jitter: 55, blast: 80, chance: 0.55, power: 0 } },
  hate_glass: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 34, forbidOn: ['water', 'lava', 'chasm', 'gore'] },
  // The standing breach is a dimension gate (DimensionEntry.gateDoodad scans
  // it at load) — a trigger like every gate mouth, and only ever ONE (the
  // Sundering composition's centerpiece; the spacing makes two a non-event).
  hell_breach: { overlap: 'trigger', spacing: 500 },
  // The Aetherial kit — cloud furniture never blocks SHOTS (there is nothing
  // up here an arrow would argue with except marble), and the built things
  // refuse liquid ground out of habit even though the shelves carry none.
  cloud_billow:   { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 26, bodyScale: 0.85 },
  aether_crystal: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 60 },
  seraph_statue:  { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 120, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    surface: { hw: 0.65, hh: 0.65 } }, // the marble plinth square (±0.62r); wing tips stay walk-through
  harp_pillar:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 46, bodyScale: 0.9 },
  prayer_bell:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 70 },
  // The gate is a TRIGGER (the realm-gate dwell loop owns the interaction) —
  // bodies pass its threshold freely; the dwell ring is the door.
  ascendant_gate: { overlap: 'trigger', spacing: 400 },
  // The geyser mouth is a sidezone TRIGGER (data/sidezones.ts registers the
  // dwell); huge spacing — one spring is a landmark, two is a puddle field.
  sky_geyser:     { overlap: 'trigger', spacing: 500 },
  // The High Heavens kit: the spire is a TRUE monument (blocks shots — solid
  // marble tiers); the brazier is court furniture.
  spire_of_dawn:   { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 300, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  aureate_brazier: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 44 },
  // The Driftways kit: wind furniture — thin poles and light frames an arrow
  // sails past (nothing here blocks shots but the monument), spaced open so
  // the drift's own clouds stay the star.
  zephyr_totem:   { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 90, bodyScale: 0.8 },
  // The lantern is a LIGHT ON A STRING — its stake is no barrier: bodies
  // walk through freely (a dock post that scrapes riders off their raft is
  // a trap, not decor — the live-ride QA found exactly that).
  // TETHERED float: a lantern bobbing on its line may hang over the gaps off
  // a drift coast — the one dressing that's ALLOWED off the standing cloud.
  sky_lantern:    { overlap: 'ground', spacing: 56, voidOk: true },
  mist_font:      { overlap: 'solid', spacing: 120, blocksMove: true, blocksShot: false },
  skyglass_spur:  { overlap: 'solid', spacing: 72, blocksMove: true, blocksShot: false,
    brittle: { on: ['hit'], color: '#cfe8f8' },
    dissolve: { material: 'glass' } }, // THE DISSOLUTION GRAMMAR (D1): the skyglass sings apart AS glass; the line retired
  // THE SPEED PAD axis (status_wash): stand in the plume, walk quicker —
  // the whole pad/font/choke family is one DoodadRule.effect row per kind.
  // Spacing stays modest: the torn lattices are CRAMPED, and a spacing that
  // must clear every billow/pillar starves the roll to zero placements.
  updraft_vent:   { overlap: 'ground', spacing: 90,
    effect: { id: 'status_wash', statusId: 'windswept', interval: 0.8, radius: 46, chance: 1, power: 2.5 } },
  cloudwool_tuft: { overlap: 'ground', spacing: 36 },
  // THE WEATHERWORKS KIT — grounded weather for any land biome: a vapor
  // floor-pool, a brittle storm-crystal (surface-proc food anywhere), and
  // the haven-stone — the status_wash axis breathing the Cloudherd's own
  // cloudhaven, so the world teaches the vocabulary before any gem drops
  // (the found-not-taught doctrine).
  mist_pool:        { overlap: 'ground', spacing: 60 },
  stormglass_shard: { overlap: 'solid', spacing: 76, blocksMove: true, blocksShot: false,
    brittle: { on: ['hit'], color: '#e8f0c8' },
    dissolve: { material: 'glass' } }, // THE DISSOLUTION GRAMMAR (D1): the stormglass rings apart AS glass; the line retired
  haven_stone:      { overlap: 'solid', spacing: 150, blocksMove: true, blocksShot: false,
    effect: { id: 'status_wash', statusId: 'cloudhaven', interval: 0.8, radius: 52, chance: 1, power: 2.5 } },
  chime_stand:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 64, bodyScale: 0.85 },
  gale_vane:      { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 110, bodyScale: 0.7 },
  cloud_coral:    { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 34, bodyScale: 0.88 },
  spire_of_gales: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 300, forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'] },
  // THE UNDERGROWTH KIT — the jungle's cut-your-own-path fabric. The plug and
  // the face-cut are DOORS MADE OF VEGETATION: they stand on walkable ground
  // (the doors-stay-ground doctrine — reachability, AI topology and ambient
  // spawns all see open trail), while bodies, arrows and EYES stop until
  // somebody cuts. brittle on:['hit'] = any damaging delivery pops them
  // (strikeSurfaces + projectile flight): the machete, the stray fireball,
  // and the monster crashing through after you all open the same way.
  jungle_brush: { overlap: 'solid', blocksMove: true, blocksShot: true, blocksSight: true, spacing: 30,
    forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    brittle: { on: ['hit'], orbChance: 0.1, color: '#4f7a2c',
      spawn: { monster: 'fern_stalker', count: [1, 1], chance: 0.07 } },
    dissolve: { material: 'verdure' } }, // THE DISSOLUTION GRAMMAR (D1): the brush GIVES WAY as strata and leaves the cut's own litter; the line retired
  // The face-cut pays like a secret wall but HIDES like nothing — the tell is
  // the wall itself: cut the knot and the pop carves a pocket INTO the verdure.
  // QUIET (Movement III): the cut litter remains; no words.
  verdure_face: { overlap: 'solid', blocksMove: true, blocksShot: true, blocksSight: true, spacing: 40,
    brittle: { on: ['hit'], carve: 52, orbChance: 0.5, gemChance: 0.28,
      remains: 'verdure_litter', color: '#5f8a34' },
    dissolve: { material: 'verdure' } }, // THE ROW LAW: the knot gives way as verdure strata into the litter that remains
  // What a cut face leaves: chopped stems and fallen fronds on the new floor.
  verdure_litter: { overlap: 'inert', spacing: 0 },
  // The curtain: walk THROUGH it freely — but neither you nor they see past
  // it until crossed (occlude fades its strands for whoever stands under).
  liana_veil: { overlap: 'inert', blocksMove: false, blocksShot: false, blocksSight: true,
    spacing: 46, spin: true, occlude: { pad: 8, alpha: 0.3 } },
  canopy_colossus: { overlap: 'solid', blocksMove: true, blocksShot: true, spacing: 90,
    occlude: { pad: 14, alpha: 0.25 }, bodyScale: 0.18, veil: {} },
  strangler_root: { overlap: 'solid', blocksMove: true, blocksShot: false, spacing: 30,
    forbidOn: ['water', 'lava', 'chasm'] },
  jungle_bloom: { overlap: 'inert', spacing: 36 },
  // The sunken-ruin gate: a sidezone TRIGGER (data/sidezones.ts registers the
  // dwell + mint). The rest of the swallowed court dresses in the existing
  // fallen-colossus kit (colossus_head / broken_column / ruin_plinth).
  ruin_gate:     { overlap: 'trigger', spacing: 500 },
  // The undergrowth kit, wave 2. The fringe is pure walk-through dressing
  // (the wall's overhang — it OWNS no cells). The vine coil is one segment
  // of a larger organism (the vine_mass formation): bodies stop at it,
  // arrows snip it in passing, EYES cross it freely — you can see the way
  // through the mass; you just have to cut it. Elongated hit surface along
  // the chain so the blocked band matches the drawn bundle.
  verdure_fringe: { overlap: 'ground', walkOnly: true, spin: true },
  vine_coil: { overlap: 'solid', blocksMove: true, blocksShot: false, blocksSight: false,
    forbidOn: ['water', 'lava', 'chasm', 'bog', 'swamp'],
    surface: { hw: 1.3, hh: 0.6, orient: 'rot' },
    brittle: { on: ['hit'], orbChance: 0.12, color: '#5f8a34' },
    dissolve: { material: 'verdure', pieces: [3, 5] } }, // THE DISSOLUTION GRAMMAR (D1): the coil parts as a few strata; the line retired
};

/** Rules registered at runtime for NEW kinds (packages, structure legends, fx
 *  layers) — the open half of the vocabulary. Known kinds stay in the exhaustive
 *  table above so tsc still proves full coverage for the built-ins. */
const RUNTIME_RULES: Record<string, DoodadRule> = {};
const DEFAULT_DOODAD_RULE: DoodadRule = Object.freeze({ overlap: 'ground' });
const RULE_MAP = new Map<string, DoodadRule>(Object.entries(DOODAD_RULES));
let ruleEpoch = 0;

/** Register a placement/collision rule for a NEW doodad kind (one row = the kind
 *  exists engine-wide; the renderer draws unknown kinds as a generic themed disc
 *  until given a bespoke branch). Warns on collision so two packages can't
 *  silently fight over one id. */
export function registerDoodadRule(kind: string, rule: DoodadRule): void {
  const builtin = (DOODAD_RULES as Record<string, DoodadRule>)[kind];
  if (builtin || RUNTIME_RULES[kind]) {
    console.warn(`[doodads] re-registering rule for '${kind}' — overriding`);
  }
  RUNTIME_RULES[kind] = rule;
  if (!builtin) RULE_MAP.set(kind, rule);
  ruleEpoch++;
  hazardGroundsCache = null; // a late hazard row must join the siting rules
  clearwayKindsCache = null; // a late traveled-way row must join the clearway gate
}

/** Retire a RUNTIME-registered rule (the workshop's ungraft lane — a quiet
 *  remove-then-register is how a re-graft avoids the collision warn above).
 *  Built-in rules are untouchable through this seam by construction. */
export function unregisterDoodadRule(kind: string): void {
  if (!(kind in RUNTIME_RULES)) return;
  delete RUNTIME_RULES[kind];
  if (!(kind in DOODAD_RULES)) RULE_MAP.delete(kind);
  ruleEpoch++;
  hazardGroundsCache = null;
  clearwayKindsCache = null;
}

/** The placement rule for a kind (a safe non-blocking ground default if unlisted). */
function doodadRule(kind: DoodadKind): DoodadRule {
  return RULE_MAP.get(kind) ?? DEFAULT_DOODAD_RULE;
}

/** Doodad kinds that are SIDEZONE ENTRANCES — registered by data/sidezones
 *  (registerSidezone tells this leaf the KIND; the def itself stays over
 *  there, no cycle). Generation needs only the set: a ZoneDef.noDeeper
 *  pocket strips every entrance any face, variant or composition tried to
 *  place — the one chokepoint all placement paths flow through. */
const SIDEZONE_ENTRANCE_KINDS = new Set<string>();
export function registerSidezoneEntranceKind(kind: string): void {
  SIDEZONE_ENTRANCE_KINDS.add(kind);
}
export function isSidezoneEntranceKind(kind: string): boolean {
  return SIDEZONE_ENTRANCE_KINDS.has(kind);
}

/** Monotonic rule-registry epoch bumped when runtime doodad rules change. */
export function doodadRuleEpoch(): number { return ruleEpoch; }

/** Public accessor for consumers outside the generator (renderer occlusion,
 *  validators) — same resolution as the internal lookup. */
export function doodadRuleOf(kind: DoodadKind): DoodadRule { return doodadRule(kind); }

/** Does the kind have a REGISTERED rule (built-in or runtime)? Validators use
 *  this to catch typo'd legend/fx kinds, which would otherwise silently fall
 *  to the walkable 'ground' default and lose their blocking/hazard nature. */
export function hasDoodadRule(kind: string): boolean {
  return RULE_MAP.has(kind);
}

/** Every kind the rules registry knows (built-in + runtime-registered) — the
 *  content validator's coverage sweep walks this so no kind ever ships
 *  undressed without a loud boot line. */
export function doodadRuleKinds(): string[] {
  return [...Object.keys(DOODAD_RULES), ...Object.keys(RUNTIME_RULES)];
}

export function blocksMovement(d: Doodad): boolean {
  if (d.felled) return false; // crushed flat (the rampage fabric) — down is down on EVERY channel
  if (d.door?.open || d.door?.broken) return false; // an open doorway is a doorway
  return !!doodadRule(d.kind).blocksMove;
}
export function blocksProjectiles(d: Doodad): boolean {
  if (d.felled) return false;
  if (d.door?.open || d.door?.broken) return false;
  return !!doodadRule(d.kind).blocksShot;
}
/** Blocks AI line of sight — defaults to the shot rule so existing kinds are
 *  untouched; windows opt out (see through what you cannot walk through). */
export function blocksSightOf(d: Doodad): boolean {
  if (d.felled) return false;
  if (d.door?.open || d.door?.broken) return false;
  const r = doodadRule(d.kind);
  return r.blocksSight ?? !!r.blocksShot;
}

/** THE PITFALL DERIVATION (the pitfall fabric, engine/pitfall.ts): is this
 *  doodad a FALL-ABLE pit, and which REGION row owns its falls? Kind-level
 *  default on the rule (DoodadRule.fall); the stamp-level Doodad.fall boolean
 *  overrides either way (true = fall-able even where the rule is silent —
 *  the legacy Phase-3 stamps, resolving to the rule's region or 'void';
 *  false = a decorative crack that never drops). Null = not a pit: the
 *  doodad keeps blocking like the wall it is. Gen-time consumers keep
 *  reading blocksMovement — only the runtime mover asks this. */
export function pitRegionOf(d: Doodad): string | null {
  if (d.fall === false) return null;
  const rule = doodadRule(d.kind).fall;
  if (d.fall === true) return rule?.region ?? 'void';
  return rule?.region ?? null;
}

/** DRAWN vision-shadow STRENGTH for a body (0 none .. 1 full) — the sight
 *  veil's one per-kind read (DoodadRule.sightShadow). Doors never cast — a
 *  closed door's cells are sealed into the walk grid as rampart (the GRID
 *  throws that shadow, and reopens it the moment the door does), and an open
 *  breach must read exactly as open. A boolean rule is all-or-nothing at the
 *  blocksShot && blocksSight default; a GRADED rule scales by the body's own
 *  authored radius (low-profile kinds: the fire-ring stone you see over
 *  breathes faint gloom, the boulder-sized rock keeps its night). */
export function sightShadowFrac(d: Doodad): number {
  if (d.felled) return 0; // a crushed body throws no dark (the rampage fabric — drawn lifts with tested)
  if (d.door) return 0;
  const r = doodadRule(d.kind);
  const s = r.sightShadow;
  const solid = !!r.blocksShot && (r.blocksSight ?? !!r.blocksShot);
  if (s === undefined) return solid ? 1 : 0;
  if (typeof s === 'boolean') return s ? 1 : 0;
  const minR = s.minR ?? 0, softR = s.softR ?? 0;
  let f = 1;
  if (softR > minR) f = Math.max(0, Math.min(1, (d.radius - minR) / (softR - minR)));
  else if (d.radius < minR) f = 0;
  return f * (s.mul ?? 1);
}

/** Casts a DRAWN vision shadow at all (sightShadowFrac > 0). */
export function castsSightShadow(d: Doodad): boolean {
  return sightShadowFrac(d) > 0;
}

/** A solid doodad rejects placement overlapping other solids (but not ground). */
function isSolid(kind: DoodadKind): boolean { return doodadRule(kind).overlap === 'solid'; }

/** Should this kind be kept on WALKABLE ground in a grid zone? Solids/triggers
 *  always; ground/inert overlays only when they opt in via walkOnly. */
function walkGated(kind: DoodadKind): boolean {
  const rule = doodadRule(kind);
  return rule.walkOnly ?? (rule.overlap === 'solid' || rule.overlap === 'trigger');
}

/** GROUND REQUIRED: is this point over a VOID-LIKE region cell (!walkable &&
 *  !blocks — open sky, a chasm)? Placement rejects it for every kind whose
 *  rule doesn't opt out (DoodadRule.voidOk) — the walk gate keeps solids on
 *  WALKABLE ground, this keeps even non-walk-gated overlays from FLOATING
 *  over nothing. One methodology, every zone with a grid. */
function overVoid(ctx: GenCtx, x: number, y: number): boolean {
  const rk = ctx.walk?.regionAt ? regionKind(ctx.walk.regionAt(x, y)) : undefined;
  return !!rk && !rk.walkable && !rk.blocks;
}

const GEN_SPATIAL_CELL = 128;
const GEN_KEY_OFF = 16384;
const genSpatialKey = (cx: number, cy: number): number =>
  (((cx + GEN_KEY_OFF) & 0x7fff) << 15) | ((cy + GEN_KEY_OFF) & 0x7fff);

interface GenSpatialGrid {
  arrRef: Doodad[];
  indexedLen: number;
  lastCheckedRef: Doodad | null;
  maxIndexedRadius: number;
  epoch: number;
  solidBuckets: Map<number, number[]>;
  allBuckets: Map<number, number[]>;
}

function invalidateGenSpatial(ctx: GenCtx): void {
  if (ctx.spatialSeen) ctx.spatialSeen.epoch = -1;
}

function syncGenSpatialGrid(ctx: GenCtx): GenSpatialGrid {
  const arr = ctx.doodads;
  const len = arr.length;
  let g = ctx.spatialSeen;
  if (!g) {
    g = {
      arrRef: arr,
      indexedLen: 0,
      lastCheckedRef: null,
      maxIndexedRadius: 0,
      epoch: ruleEpoch,
      solidBuckets: new Map<number, number[]>(),
      allBuckets: new Map<number, number[]>(),
    };
    ctx.spatialSeen = g;
  } else if (
    g.arrRef !== arr
    || len < g.indexedLen
    || g.epoch !== ruleEpoch
    || (g.indexedLen > 0 && arr[g.indexedLen - 1] !== g.lastCheckedRef)
  ) {
    g.arrRef = arr;
    g.indexedLen = 0;
    g.lastCheckedRef = null;
    g.maxIndexedRadius = 0;
    g.epoch = ruleEpoch;
    g.solidBuckets.clear();
    g.allBuckets.clear();
  }
  if (len > g.indexedLen) {
    const solidBuckets = g.solidBuckets;
    const allBuckets = g.allBuckets;
    let maxR = g.maxIndexedRadius;
    for (let idx = g.indexedLen; idx < len; idx++) {
      const d = arr[idx];
      const dr = d.radius > 0 ? d.radius : 0;
      if (dr > maxR) maxR = dr;
      const solid = doodadRule(d.kind).overlap === 'solid';
      const x0 = Math.floor((d.pos.x - dr) / GEN_SPATIAL_CELL);
      const x1 = Math.floor((d.pos.x + dr) / GEN_SPATIAL_CELL);
      const y0 = Math.floor((d.pos.y - dr) / GEN_SPATIAL_CELL);
      const y1 = Math.floor((d.pos.y + dr) / GEN_SPATIAL_CELL);
      for (let cy = y0; cy <= y1; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          const k = genSpatialKey(cx, cy);
          const ab = allBuckets.get(k);
          if (ab) ab.push(idx); else allBuckets.set(k, [idx]);
          if (solid) {
            const sb = solidBuckets.get(k);
            if (sb) sb.push(idx); else solidBuckets.set(k, [idx]);
          }
        }
      }
    }
    g.maxIndexedRadius = maxR;
    g.indexedLen = len;
    g.lastCheckedRef = len > 0 ? arr[len - 1] : null;
  }
  return g;
}

/** Does this disc overlap any SOLID doodad placed BEFORE index `before`? Cluster
 *  stamps (grove, thicket) use this to keep their pieces out of pre-existing
 *  rocks/trees from earlier stamps, while still letting their OWN pieces pack
 *  tightly (those live at/after `before`, so they're excluded). */
function overlapsSolidBefore(ctx: GenCtx, p: Vec2, r: number, before: number, spacing = 0): boolean {
  if (before <= 0 || ctx.doodads.length === 0) return false;
  const g = syncGenSpatialGrid(ctx);
  if (g.solidBuckets.size === 0) return false;
  const arr = ctx.doodads;
  const qr = Math.max(0, r + spacing) + 1e-6;
  const x0 = Math.floor((p.x - qr) / GEN_SPATIAL_CELL);
  const x1 = Math.floor((p.x + qr) / GEN_SPATIAL_CELL);
  const y0 = Math.floor((p.y - qr) / GEN_SPATIAL_CELL);
  const y1 = Math.floor((p.y + qr) / GEN_SPATIAL_CELL);
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const b = g.solidBuckets.get(genSpatialKey(cx, cy));
      if (!b) continue;
      for (let i = 0, blen = b.length; i < blen; i++) {
        const idx = b[i];
        if (idx >= before) break;
        const d = arr[idx];
        const lim = spacing === 0 ? r + d.radius : r + d.radius + spacing;
        if (Math.abs(p.x - d.pos.x) > lim || Math.abs(p.y - d.pos.y) > lim) continue;
        if (dist(p, d.pos) < lim) return true;
      }
    }
  }
  return false;
}

/** The generation scratch space a layout generator works in: the seeded rng, the
 *  arena box, the portals to keep clear, and the growing doodad/POI/etc. lists it
 *  appends to. Exported so a new layout family can be authored as a generator that
 *  uses the stamp toolbox (stampRavine, findSpot, …) just like the built-ins. */
/** A footprint later stamps route around: the legacy CIRCLE (camps, ruins, the
 *  classic placeStructure — kept verbatim so existing zones' findSpot accept/
 *  reject sequences never shift) or a true RECT (the plan-structure path, which
 *  stops the circle-slop smushing on big rectangular castles). */
export type Reservation =
  | { pos: Vec2; radius: number }
  | { rect: { x: number; y: number; w: number; h: number }; margin?: number };

export interface GenCtx {
  /** Scoped footprint constraint for dressing authored terrain; never waived by stamp rules. */
  decorationSite?: (p: Vec2, radius: number) => boolean;
  retainedFixtureFit?:boolean;
  rng: Rng;
  /** The zone box. `shape`/`boundless` ride along (generateLayout normalizes
   *  them off the def) so placement passes can ask the RIM LAW — the ellipse
   *  rim is a move-time confine; a DWELL seat beyond it is unreachable
   *  ground. Every classic consumer reads only w/h. */
  arena: { w: number; h: number; shape?: ZoneShape; boundless?: boolean };
  /** The zone's monster level — landmark spawn tables shape by PRESENCE
   *  envelopes against it (deterministic: pure math on a pure table). */
  level?: number;
  entry: Vec2;
  exits: Vec2[];
  doodads: Doodad[];
  pois: Vec2[];
  camps: Vec2[];
  breakables: { id: string; pos: Vec2 }[];
  npcs: { id: string; pos: Vec2; line?: string; tier?: number; sid?: string }[];
  /** THE FOLK SEATS (StructureDef.folk): stands to roll a guest for at load
   *  (data/innfolk.ts) — `key` is stable per structure + seat for the seed. */
  folk?: { pool: string; pos: Vec2; tier?: number; chance?: number; key: string; sid?: string }[];
  garrisons: { pos: Vec2; faction: string; size: [number, number] }[];
  caveSeeds: number[];
  /** Structure footprints (camps, ruins): later stamps route around them. */
  reserved: Reservation[];
  /** TRANSIENT: the running stamp's rule relaxations (set by stamp() around each
   *  handler call, read by clearOf/inReserved/findSpot) — how ONE spec opts out
   *  of individual placement gates without threading params through every stamp. */
  ruleOver?: StampRuleOverride;
  /** TRANSIENT: the running stamp's WHERE band (StampSpec.where compiled to a
   *  sampler + range by stamp(), read by findSpot after every legacy gate) —
   *  the strata lever, riding the exact ruleOver pattern: zero signature
   *  churn, zero rng impact on entries without a band. */
  fieldGate?: { sample: GenFieldSampler; min: number; max: number };
  /** THE BLEND FIELD (engine/blend.ts, compiled once per generation from
   *  def.blend): w(x,y) in 0..1 — 0 the zone's own tileset, 1 the partner.
   *  Read by findSpot's dither gate and the 'blend' WHERE field. Absent on
   *  unblended zones: zero cost, zero rng impact. */
  blendField?: (x: number, y: number) => number;
  /** TRANSIENT: the running stamp's blend SIDE (set by stamp() from
   *  StampSpec.blend — 0 = 'base', 1 = 'with', undefined = ungated): findSpot
   *  dither-accepts candidates against the blend field so each kit thins
   *  where the other country takes over. Pure hash accept — never draws from
   *  the layout rng. */
  blendSide?: 0 | 1;
  /** The zone's layout seed (def.seed), for seed-stable gen FIELDS (noise
   *  bands must not drift between the try-loop's samples or across co-op). */
  seed?: number;
  /** The zone's stable identity (def.id) — THE FIELD-SEED LAW's seedless
   *  anchor: genFieldSeed hashes it where `seed` is absent, so seedless zones
   *  carve their OWN macro patterns instead of all sharing seed 0. Read only
   *  by pure-hash derivations, never by anything that draws from the layout
   *  rng. */
  zoneId?: string;
  /** LITE GENERATION (the understory's aerial): keep the recipe's own
   *  GEOMETRY (grids, liquids, recipe-planted forests) but skip everything
   *  a hazy 0.22-scale silhouette can't show — tileset scatter,
   *  compositions, landmark/structure rolls, boundary gates, exit roads.
   *  A below-zone that costs 200ms at full fidelity paints in a fraction;
   *  NEVER set on a zone that will actually be played. */
  lite?: boolean;
  /** The zone's baked geography (def.geo: biomeDepth + climate axes, sampled
   *  at mint) — read by geo-aware gen fields ('climate') and composition
   *  when-gates. Absent on authored/headless defs: consumers fall back to
   *  their neutral defaults, never draw rng from it. */
  geo?: ZoneDef['geo'];
  /** AQUATIC arena (ZoneDef.aquatic, stamped at mint from the biome's marine
   *  class): the whole floor is seabed — habitat affinities for water-loving
   *  kinds are satisfied everywhere, and the default gravel exit-road never
   *  runs here (an authored ExitRoadSpec.kind still may). */
  aquatic?: boolean;
  /** The zone's resolved OVERGROWTH dial (overgrowthOf(def), 0..1): the share
   *  of any traveled way the land wins back — wayRoller reads it so every
   *  emitter (worn-path stamp, trails, exit roads) breathes with one lung. */
  overgrowth?: number;
  /** TRANSIENT (onClearway's incremental index): doodads classified so far +
   *  the way discs among them, bucketed on the CW_BUCKET lattice with the
   *  widest disc reach — the placement gate stays O(local way discs) per
   *  candidate in a thousands-of-doodads zone (the forest canopy sweep paid
   *  O(ways) per tree against every trail disc). Never authored. */
  cwSeen?: { upto: number; ways: Doodad[]; buckets: Map<number, Doodad[]>; reach: number };
  /** TRANSIENT (incremental spatial index for findSpot / areaFreeOf / habitat probes). */
  spatialSeen?: GenSpatialGrid;
  /** TRANSIENT: restrict findSpot's sample rect to a sub-area (a dungeon room
   *  being furnished, a composition site's surround). Draw COUNT is unchanged
   *  (2 range draws per try, same as the full arena) — unset = byte-identical
   *  sampling for every existing caller. */
  sampleRect?: { x: number; y: number; w: number; h: number };
  /** TRANSIENT (the flesh tract): door/seal seats recorded during the carve,
   *  seated by seatFleshDoors only after EVERY corridor is cut. */
  fleshSeats?: FleshSeat[];
  /** TRANSIENT: a pre-resolved anchor for the running stamp (composition
   *  SITES) — site-aware stamps (clearing/formation/cluster) use it as their
   *  center/origin instead of drawing a findSpot site, so several entries of
   *  one composition coordinate around a shared point. */
  siteAt?: Vec2;
  /** TRANSIENT: site probes (findSpot) keep to WALKABLE ground while set —
   *  the lattice countries (the Vesperlands' isles) are MOSTLY open sky, and
   *  a walk-blind site strands a whole arrangement over the void. Opt-in per
   *  consumer (FormationDef.siteWalk threads it); unset = byte-identical
   *  acceptance for every existing caller. */
  siteWalk?: boolean;
  /** TRANSIENT: multiply findSpot's try budget (26 × this) — set by
   *  plainsLayout from layoutParams.dressTryMul while it walks the zone's
   *  authored layout rows, so a mostly-void archipelago or carved gut hunts
   *  its scarce standing ground as hard as a meadow's 26 tries hunt a meadow
   *  (the density census's starvation class: authored rows delivering 0-2
   *  pieces). Draw SHAPE per try is unchanged; unset = the exact legacy 26
   *  for every existing zone. */
  siteTryMul?: number;
  /** MOVING-HAZARD LANES a builder authored (the track fabric): surfaced on
   *  GeneratedLayout.tracks. Builders push via `(ctx.tracks ??= []).push()` —
   *  absent on every trackless layout, zero cost, zero rng. */
  tracks?: TrackSpec[];
  /** TRAPWORK MECHANISMS a builder/pass authored (the trapworks fabric):
   *  surfaced on GeneratedLayout.trapworks the same way. */
  trapworks?: TrapworkSpec[];
  /** AUTHORED VENTS a recipe/builder seated (the geyser fabric's authoring
   *  seam — engine/geysers.ts GeyserSpec): surfaced on
   *  GeneratedLayout.authoredVents the same way; World.bootGeysers anchors
   *  each (its own band — the metronome law, or the shared current bands
   *  when the row says so). The lake's offshore great vent is the debut.
   *  `(ctx.authoredVents ??= []).push()` — absent on every ventless layout. */
  authoredVents?: GeyserSpec[];
  /** THE OFFERED SEATS (the under-tier fabric, engine/tiers.ts): ground a
   *  recipe HOLDS OUT to the under-tier tail — a disc it minted big enough
   *  to hold a story beneath (the lake's great shoal, engine/lake.ts). A
   *  grotto lane whose spec says `seat: 'offered'` carves ONLY under one of
   *  these (in order; none standing = no story, byte-flat); hunting lanes
   *  ignore them. Gen-internal: never surfaced on GeneratedLayout.
   *  `(ctx.underSeats ??= []).push()` — absent on every recipe that offers
   *  nothing, zero cost, zero rng. */
  underSeats?: { pos: Vec2; r: number }[];
  /** THE BOSS SEAT a recipe authored (the unmade vault's dais, generalized):
   *  a 'boss' objective spawns its ask HERE instead of a random far point —
   *  the den recipe that seats its apex IN the heart vent (the vent cauldron,
   *  engine/ventcauldron.ts) names the seat and the ask stands on it.
   *  Surfaced on GeneratedLayout.bossSeat; absent = the far-point law. */
  bossSeat?: Vec2;
  localeReport?: import('./localeGen').LocaleReport;
  /** ROOM/CORRIDOR TRUTH a recipe RECORDED for the trapworks gen pass
   *  (interiorGen's layInteriorTrapworks, seated via registerTrapPass): set by
   *  roomsLayout — pure bookkeeping of geometry already drawn, zero rng — and
   *  met by layoutParams.trapworks at generateLayout's finished-grid tail
   *  beside the boulder chutes. Absent (every other recipe) = no pass runs. */
  trapGeo?: TrapGeo;
  /** Plan structures raised so far (placeStructurePlan appends). */
  structures?: PlacedStructure[];
  /** THE STOREY STACK (engine/storeys.ts): the tallest story any plan
   *  structure raised in this layout — generateLayout stamps the zone's
   *  `tiers` from it (an interior stack: the map stays silent, no pack
   *  seats upstairs), so the mover, the veils and the AI all walk the
   *  storey through the tier fabric's own doors. */
  storeyLevels?: number;
  /** WAKE HERE: the last spawn cell a plan structure declared (CellSpec.spawn)
   *  — passed through to GeneratedLayout.spawnAt. */
  spawnAt?: Vec2;
  /** The walk grid was LAZILY created by a plan structure in an otherwise-convex
   *  zone (ensureGrid) — the convex portal-clear splice must still run, because
   *  the scatter stamps that ran before the grid existed were never exit-aware. */
  gridEnsured?: boolean;
  /** Extra points the UNIVERSAL reachability invariant must connect to the
   *  entry (landmark anchors, objective set-pieces) — beyond the always-checked
   *  exits/POIs/camps/garrisons/door-aprons. */
  mustReach?: Vec2[];
  /** Deliberately FOOT-UNREACHABLE areas (Pillars-of-Arun jump/blink pockets):
   *  the reachability invariant SKIPS required points inside these — an
   *  unreachable pocket is the feature, not a defect. Spawning policy rides
   *  the landmark that declared the pocket. */
  pockets?: { x: number; y: number; r: number }[];
  /** Entities a landmark seeded (pit dwellers), resolved at gen — loadZone
   *  materializes them inside the memory-tagging window (base population).
   *  Rows may carry an instance ambush arm (the penned herd) and an aloft
   *  row its STORY (`tier` — LandmarkDef.siteTier's sampled seat). */
  landmarkSpawns?: SpawnSeat[];
  /** A non-convex generator sets this; generateLayout passes it through to the
   *  returned GeneratedLayout.walk (the Phase-2 walkability seam). */
  walk?: WalkField;
  /** Air-pocket discs an underwater generator records, for the renderer's bubbles. */
  airPockets?: { x: number; y: number; r: number }[];
  /** SECRET HOLLOWS carved by stampHollows (the hollows fabric). */
  hollows?: HollowSpec[];
  /** SEALED ANNEX FACES seated by stampAnnexFaces (the growing zone). */
  annexes?: AnnexSpec[];
}

/** A whole-zone LAYOUT GENERATOR: given the prepared context (rng/arena/portals,
 *  with fixtures already stamped + reserved) it lays out the zone's terrain by
 *  appending doodads/pois/etc. to ctx. The classic stamp-scatter is the 'plains'
 *  generator; islands/maze/rooms register their own. Keep it seed-deterministic —
 *  it must reproduce identically across revisits, reloads, and co-op clients. */
export type LayoutGenerator = (ctx: GenCtx, def: ZoneDef) => void;

const LAYOUT_GENERATORS: Record<string, LayoutGenerator> = {};

/** Register a layout generator under an open-string id (default 'plains'). */
export function registerLayout(id: string, gen: LayoutGenerator): void {
  LAYOUT_GENERATORS[id] = gen;
}

/** Is a layout id registered? (Boot validation for biome allowedLayouts refs.) */
export function hasLayout(id: string): boolean {
  return id in LAYOUT_GENERATORS;
}

/** Every registered layout id (the generation-QA harness sweeps them all). */
export function layoutIds(): string[] {
  return Object.keys(LAYOUT_GENERATORS);
}

/** A layout-generator KNOB, resolved from the zone's merged layoutParams
 *  (spec ▷ tileset ▷ biome, baked at mint) — how ONE recipe serves a spiral
 *  cauldron, a winding road, and an open expanse without forking.
 *
 *  THE DEPTH-GRADED DIAL: any dial's VALUE may be authored as a ramp
 *  `{ byDepth: [atRim, atHeart] }`, resolved here by lerping over the zone's
 *  baked geography (def.geo.biomeDepth, clamped 0..1) — scalars lerp
 *  (`massifLaneW: { byDepth: [116, 92] }`), [min,max] band dials lerp
 *  END-WISE (two equal-length number arrays:
 *  `massifCoverage: { byDepth: [[0.21, 0.29], [0.28, 0.36]] }`), so ONE
 *  tileset reads open at its biome's fringe and crowds toward the heart
 *  (the needles press, data/tilesets.ts, is the debut regime). THE
 *  ABSENT-GEO LAW: a def with no baked geo (headless QA / genqa mints —
 *  "headless defs bake no geo" is genqa's own contract) reads the ramp's
 *  MIDPOINT (t = 0.5), the neutral read every existing depth consumer
 *  already speaks (`?? 0.5` — overgrowthOf below, the forest recipe).
 *  `byDepth` is a RESERVED marker key: arrays are structurally exempt
 *  (massifMasses, tierKit — and overgrowthOf's historical bare
 *  [fringe, heart] dialect, which this seam passes through untouched), and
 *  no plain-object dial may carry the key (massifBores et al. don't), so a
 *  legitimate object value can never be misread as a ramp. A ramp with the
 *  marker but malformed ends (not two numbers / two equal-length number
 *  arrays) warns once per key and resolves to `dflt` — the reference dials,
 *  never a half-read. Ends lerp as a·(1−t)+b·t, so a rim or heart zone
 *  reads its authored end EXACTLY; count-like dials may resolve fractional
 *  (their `<`/`>=` comparisons effectively ceil). Pure and draw-free: same
 *  def + same geo → the same value, and with no ramp authored the stored
 *  value returns untouched — absent == byte-identical by construction
 *  (probe_massif rig L). */
const warnedRamps = new Set<string>();
export function layoutParam<T>(def: ZoneDef, key: string, dflt: T): T {
  const v = def.layoutParams?.[key];
  if (v === undefined) return dflt;
  if (typeof v === 'object' && v !== null && !Array.isArray(v) && 'byDepth' in v) {
    const ends = (v as { byDepth: unknown }).byDepth;
    const t = Math.max(0, Math.min(1, def.geo?.biomeDepth ?? 0.5));
    if (Array.isArray(ends) && ends.length === 2) {
      const [a, b] = ends as [unknown, unknown];
      if (typeof a === 'number' && typeof b === 'number') {
        return (a * (1 - t) + b * t) as unknown as T;
      }
      if (Array.isArray(a) && Array.isArray(b) && a.length === b.length
        && a.every(n => typeof n === 'number') && b.every(n => typeof n === 'number')) {
        return (a as number[]).map((n, i) => n * (1 - t) + (b as number[])[i] * t) as unknown as T;
      }
    }
    if (!warnedRamps.has(key)) {
      warnedRamps.add(key);
      console.warn(`[levelgen] layoutParam '${key}' carries a malformed byDepth ramp — using the reference default`);
    }
    return dflt;
  }
  return v as T;
}

// --- GENERATION FIELDS -------------------------------------------------------
// Normalized scalar fields over the arena that WHERE bands sample (StampSpec.
// where) — the STRATA vocabulary: a layout entry belongs to the rim, the core,
// a noise patch, or the shore of whatever liquid an earlier entry poured.
// Open registry: a package's elevation/climate field joins with one call.

export type GenFieldSampler = (x: number, y: number) => number;
export type GenFieldFactory = (ctx: GenCtx, params: Record<string, unknown>) => GenFieldSampler;

const GEN_FIELDS: Record<string, GenFieldFactory> = {};

export function registerGenField(id: string, f: GenFieldFactory): void {
  if (GEN_FIELDS[id]) console.warn(`[genfields] re-registering field '${id}' — overriding`);
  GEN_FIELDS[id] = f;
}

export function hasGenField(id: string): boolean { return id in GEN_FIELDS; }

/** 0 at the arena center → EXACTLY 1 on the border, whatever the aspect
 *  ratio (rect-normalized max metric — the naive circular norm over-rejected
 *  the long axis of a wide arena and the corners of a square one, balding
 *  exactly the rims the band was written for): `{min: 0.6}` is a rim band,
 *  `{max: 0.45}` a core. */
registerGenField('radial', (ctx) => {
  const cx = ctx.arena.w / 2, cy = ctx.arena.h / 2;
  return (x, y) => Math.max(Math.abs(x - cx) / Math.max(1, cx), Math.abs(y - cy) / Math.max(1, cy));
});
/** 0 at the west edge → 1 at the east edge (an axis gradient). */
registerGenField('axisX', (ctx) => (x) => x / Math.max(1, ctx.arena.w));
/** 0 at the north edge → 1 at the south edge. */
registerGenField('axisY', (ctx) => (_x, y) => y / Math.max(1, ctx.arena.h));
/** THE ZONE'S BLEND WEIGHT (the blend fabric, engine/blend.ts): 0 = the
 *  zone's own tileset country, 1 = the partner's — so an authored set-piece
 *  can claim one end of a blended zone (`where: { field: 'blend', min: 0.7 }`
 *  = deep in the partner's ground). Reads the sampler generateLayout compiled
 *  from def.blend; unblended zones read 0 everywhere (a min>0 band simply
 *  never sites — the WHERE contract). */
registerGenField('blend', (ctx) => ctx.blendField ?? (() => 0));
/** THE FIELD-SEED LAW — the ONE seed derivation for every pure-hash gen read
 *  (the noise/elevation/climate fields, findSpot's blend dither, the pour's
 *  bank wobble). Seeded zones fold ctx.seed exactly as ever — for a present
 *  seed this is byte-identical to the historical per-site XOR by
 *  construction. SEEDLESS zones (terrain reshuffles per visit) used to read
 *  0 here, so every seedless zone shared one macro pattern; now they hash
 *  their stable zone id (the axisMix string fold), so each carves its OWN
 *  patchwork while still repeating it across its own visits. Pure read,
 *  never draws from the layout rng — no draw-order or co-op skew; a ctx
 *  with neither seed nor zoneId keeps the legacy 0. Exported for the probe
 *  (balance/probe_coherence.ts RIG K). */
export function genFieldSeed(ctx: Pick<GenCtx, 'seed' | 'zoneId'>, salt: number): number {
  let base = ctx.seed;
  if (base === undefined) {
    base = 0;
    const id = ctx.zoneId;
    if (id) for (let i = 0; i < id.length; i++) base = (base * 31 + id.charCodeAt(i)) >>> 0;
  }
  return (base ^ salt) >>> 0;
}
/** Smooth seeded patch noise in 0..1 — drift stripes, moss patches. params:
 *  scale (world units per lattice cell, default 460), seed (mixed with the
 *  zone seed so two entries can carve DIFFERENT patchworks of one zone).
 *  Seedless zones key on genFieldSeed's zone-id hash — each repeats its own
 *  patch MACRO-placement across visits (the scatter inside it reshuffles)
 *  without sharing one patchwork zone-to-zone. */
registerGenField('noise', (ctx, params) => {
  const scale = typeof params.scale === 'number' ? params.scale : 460;
  const seed = genFieldSeed(ctx, typeof params.seed === 'number' ? params.seed : 0);
  return (x, y) => valueNoise2(x, y, scale, seed);
});
/** 0 touching a liquid body of the listed kinds → 1 at `reach` or beyond —
 *  the shoreline field. Reads doodads placed by EARLIER entries (order
 *  matters: pour the lake, then band the reeds). params: kinds (default
 *  ['water']), reach (default 150). */
registerGenField('shore', (ctx, params) => {
  const kinds = Array.isArray(params.kinds) && params.kinds.length
    ? params.kinds as DoodadKind[] : ['water' as DoodadKind];
  const reach = typeof params.reach === 'number' ? Math.max(1, params.reach) : 150;
  // Snapshot the liquid set ONCE (the factory runs once per stamp): the
  // liquids this band measures were poured by EARLIER entries by contract,
  // and re-filtering all doodads per findSpot try was O(tries × zone).
  const liquids = ctx.doodads.filter(d => kinds.includes(d.kind));
  return (x, y) => {
    let best = reach;
    for (const d of liquids) {
      const dd = Math.hypot(x - d.pos.x, y - d.pos.y) - d.radius;
      if (dd < best) { best = dd; if (best <= 0) return 0; }
    }
    return Math.max(0, best) / reach;
  };
});
/** Coherent TERRAIN HEIGHT in 0..1 — octave-summed patch noise, optionally
 *  biased toward a central dome (+) or basin (−) so "high ground" can mean the
 *  zone's heart instead of a random ridge. Draw-free (samples never feed rng).
 *  params: scale (default 760), octaves (1-4, default 2), seed, dome (-1..1,
 *  default 0 — fraction of the range pushed toward/away from the center). */
registerGenField('elevation', (ctx, params) => {
  const scale = typeof params.scale === 'number' ? Math.max(60, params.scale) : 760;
  const octaves = Math.max(1, Math.min(4, typeof params.octaves === 'number' ? Math.round(params.octaves) : 2));
  // THE RELIEF LIFT (world/atlas.ts, baked as geo.relief at the mint): a
  // zone under a summit raises its whole height field and domes it toward
  // its heart, so high-ground stamps find the heights they ask for. Absent
  // = byte-identical (lift 0, the row's own dome).
  const relief = ctx.geo?.relief;
  const dome0 = typeof params.dome === 'number' ? Math.max(-1, Math.min(1, params.dome)) : 0;
  const dome = Math.max(-1, Math.min(1, dome0 + (relief?.dome ?? 0)));
  const lift = relief?.lift ?? 0;
  const seed = genFieldSeed(ctx, (typeof params.seed === 'number' ? params.seed : 0) ^ 0xe1e7);
  const cx = ctx.arena.w / 2, cy = ctx.arena.h / 2;
  return (x, y) => {
    let v = 0, amp = 1, total = 0, sc = scale;
    for (let o = 0; o < octaves; o++) {
      v += valueNoise2(x, y, sc, (seed + o * 101) >>> 0) * amp;
      total += amp; amp *= 0.55; sc *= 0.5;
    }
    v /= total;
    v += lift;
    if (dome) {
      const rim = Math.max(Math.abs(x - cx) / Math.max(1, cx), Math.abs(y - cy) / Math.max(1, cy));
      v += dome * (0.5 - rim);
    }
    return Math.max(0, Math.min(1, v));
  };
});
/** The world's CLIMATE at this spot — base value = the axis baked into the
 *  zone at mint (def.geo.climate, sampled from the world climate field), plus
 *  gentle local variation so a band feathers instead of snapping on/off. The
 *  SAME tileset row dresses differently across the map: reeds thicken where
 *  the world runs wet, ice teeth bare where it runs cold — emergent, zero
 *  bespoke wiring. Zones with no baked climate (authored/headless/directed
 *  mints without samplers) read `base` (default 0.5): bands written around
 *  the midpoint degrade to neutral, never to dead entries.
 *  params: axis (default 'temperature'), vary (local ± amplitude, default
 *  0.12), scale (default 900), seed, base (fallback when nothing is baked). */
registerGenField('climate', (ctx, params) => {
  const axis = typeof params.axis === 'string' ? params.axis : 'temperature';
  const fallback = typeof params.base === 'number' ? params.base : 0.5;
  const base = ctx.geo?.climate?.[axis] ?? fallback;
  const vary = typeof params.vary === 'number' ? Math.max(0, params.vary) : 0.12;
  const scale = typeof params.scale === 'number' ? Math.max(60, params.scale) : 900;
  let axisMix = 0;
  for (let i = 0; i < axis.length; i++) axisMix = (axisMix * 31 + axis.charCodeAt(i)) >>> 0;
  const seed = genFieldSeed(ctx, (typeof params.seed === 'number' ? params.seed : 0) ^ axisMix);
  if (!vary) return () => Math.max(0, Math.min(1, base));
  return (x, y) => Math.max(0, Math.min(1, base + (valueNoise2(x, y, scale, seed) - 0.5) * 2 * vary));
});

/** PLAINS — the classic layout: walk the def.layout StampSpec[] and scatter each
 *  set-piece over the convex floor. This is the byte-identical default; extracting
 *  it changes nothing for any existing zone. */
function plainsLayout(ctx: GenCtx, def: ZoneDef): void {
  // LITE (the understory's aerial): tileset scatter is exactly the detail a
  // hazy silhouette can't show — recipes calling scatterDecoration and
  // plains-based zones both skip it here, one gate for both paths.
  if (ctx.lite) return;
  // THE DRESS BUDGET (layoutParams.dressTryMul): scoped to the authored
  // layout rows only — landmarks, structures and compositions keep their
  // own budgets. 1 (the default) leaves every existing zone draw-for-draw.
  const prevMul = ctx.siteTryMul;
  const mul = layoutParam(def, 'dressTryMul', 1) as number;
  if (mul !== 1) ctx.siteTryMul = mul;
  try {
    let rowIndex = 0;
    for (const spec of def.layout) {
      const index = rowIndex++, isStructure = spec.kind === 'structure';
      const before = isStructure ? nativeStructureCursor(ctx) : undefined;
      const n = ctx.rng.int(spec.count[0], spec.count[1]);
      const prior = isStructure ? nativeStructureRoll(ctx, 'layout', index, spec.structure, before, true, n) : undefined;
      try { for (let i = 0; i < n; i++) stamp(ctx, spec); }
      finally { if (isStructure) endNativeStructureRoll(ctx, prior); }
    }
  } finally {
    ctx.siteTryMul = prevMul;
  }
}
registerLayout('plains', plainsLayout);

/** ISLANDS (the convex-compatible PROOF generator) — carve the convex floor into
 *  lobes with chasm INLETS (each bridged) and pool a sea of water + shallow shores
 *  between them, then lay the tileset's own decoration (palms/rocks/grass) on the
 *  land. The cuts are PARTIAL (stampRavine spans ~0.22-0.34 of the zone), so the
 *  floor stays ONE connected piece — you walk around an inlet's end or cross its
 *  bridge — which is why it needs no walkability model yet. The discrete
 *  islands-in-OPEN-sea + push-into-void-damage version is Phase 2 (it sets
 *  GeneratedLayout.walk). This proves registry + biome→layout + policy end-to-end. */
function islandsLayout(ctx: GenCtx, def: ZoneDef): void {
  const { rng, arena } = ctx;
  const span = Math.min(arena.w, arena.h);
  // Chasm inlets + bridges — 2-4 scaled by zone size (stampRavine self-limits near
  // portals + reserved fixtures and always bridges a long-enough cut).
  const cuts = 2 + (span > 1400 ? 1 : 0) + (rng.chance(0.5) ? 1 : 0);
  for (let i = 0; i < cuts; i++) stampRavine(ctx);
  // A shallow sea between the lobes: deep pools + wadeable shores (island feel,
  // still walkable — water only slows, per the convex model).
  const pools = rng.int(2, 4);
  for (let i = 0; i < pools; i++) stampBlob(ctx, 'water', [44, 80], [6, 12], false);
  const shores = rng.int(2, 3);
  for (let i = 0; i < shores; i++) stampShallows(ctx);
  // Then the tileset's authored decoration scatters on the land (data-driven).
  plainsLayout(ctx, def);
}
registerLayout('islands', islandsLayout);

/** DESCENT — the boundless abyss's STARTER patch (the engine streams more terrain
 *  around the player as they delve, see World.updateDescent). CONVEX (sets no walk
 *  field) so the boundless zone needs no walk-grid: claustrophobic rock pillars +
 *  glowing crystalline light spots (respite) + gaping void pits (fall) + a rare
 *  cursed obelisk (a lashing trap). Hazards are kept clear of the entry so the
 *  player never drops onto a pit. Seed-deterministic like every generator. */
function descentLayout(ctx: GenCtx, def: ZoneDef): void {
  const { rng, entry } = ctx;
  const clearOfEntry = (p: Vec2, gap: number): boolean => dist(p, entry) >= gap;
  // Rock pillars — cover that boxes you in (the claustrophobia). Full size
  // gamut: stubby knuckles to the rare cavern-filling column.
  for (let i = 0; i < 16; i++) {
    const r = sizeRoll(rng, 26, 62);
    const p = findSpot(ctx, r, false, doodadRule('rock').spacing ?? 0, true, 'rock');
    if (p && clearOfEntry(p, 120)) ctx.doodads.push({ pos: p, radius: r, kind: 'rock', rot: rng.range(-0.4, 0.4) });
  }
  // Glowing crystalline clusters — light spots (brief respite). Some near the entry.
  for (let i = 0; i < 5; i++) {
    const r = rng.range(15, 24);
    const p = findSpot(ctx, r, false, doodadRule('light_spot').spacing ?? 0, true, 'light_spot');
    if (p) ctx.doodads.push({ pos: p, radius: r, kind: 'light_spot' });
  }
  // Gaping void pits — fall hazard (reuses the void RegionKind's recovery).
  for (let i = 0; i < 4; i++) {
    const r = rng.range(38, 80);
    const p = findSpot(ctx, r, false, 28, true, 'void_chasm');
    if (p && clearOfEntry(p, 240)) ctx.doodads.push({ pos: p, radius: r, kind: 'void_chasm', fall: true });
  }
  // A cursed obelisk or two — an ancient ruin that lashes nearby intruders.
  for (let i = 0; i < 2; i++) {
    const r = rng.range(20, 28);
    const p = findSpot(ctx, r, false, doodadRule('ruin_obelisk').spacing ?? 0, true, 'ruin_obelisk');
    if (p && clearOfEntry(p, 260)) {
      ctx.doodads.push({ pos: p, radius: r, kind: 'ruin_obelisk',
        effect: { id: 'descent_trap', interval: 2.6, radius: 130, chance: 0.85, power: 8 } });
    }
  }
}
registerLayout('descent', descentLayout);

/** BASTION — the zone IS a structure: one large plan structure (castle,
 *  fortress, labyrinth) raised at the arena center, the tileset's own
 *  decoration scattered around it. The candidate pool comes from the ZONE'S
 *  structure-roll DATA (def.structures entries whose defs carry a `bastion`
 *  weight) — never a literal id list, so a biome curates its own bastions
 *  (a chance of 0 marks a def as bastion-only, never scatter-rolled). */
function bastionLayout(ctx: GenCtx, def: ZoneDef): void {
  const pool = (def.structures ?? [])
    .map(r => STRUCTURES[r.structure])
    .filter((s): s is StructureDef => !!s && !!s.bastion && !!(s.plan || s.generator));
  if (!pool.length) {
    console.warn(`[structures] bastion layout on '${def.id}' with no bastion-capable structure rolls — plains fallback`);
    plainsLayout(ctx, def);
    return;
  }
  const total = pool.reduce((a, s) => a + s.bastion!.weight, 0);
  let roll = ctx.rng.range(0, total);
  let chosen = pool[pool.length - 1];
  for (const s of pool) { roll -= s.bastion!.weight; if (roll <= 0) { chosen = s; break; } }
  // A bought pocket can be smaller than its biome's rolled stronghold.
  // Only an oversized optional plan may yield to the native grounds below.
  // The fit check runs before foundations, props or roads are placed.
  try {
    placeStructurePlan(ctx, chosen, vec(ctx.arena.w / 2, ctx.arena.h / 2));
  } catch (error) {
    if (!def.pocket || chosen.requiredMouth || !(error instanceof OversizedStructureSeatError)) throw error;
  }
  // The tileset's own decoration dresses the grounds around the bastion.
  plainsLayout(ctx, def);
}
registerLayout('bastion', bastionLayout);

/** An L-shaped corridor (horizontal then vertical) carved walkable into the grid. */
function tunnel(grid: GridWalkField, a: { cx: number; cy: number }, b: { cx: number; cy: number }, halfW: number): void {
  grid.carveCorridor(a.cx, a.cy, b.cx, a.cy, halfW);
  grid.carveCorridor(b.cx, a.cy, b.cx, b.cy, halfW);
}

/** A WINDING corridor carved walkable: marches a→b but bows sideways with a coherent
 *  curve plus organic jitter, so the passage SNAKES like a gut instead of the
 *  rectilinear L of tunnel(). Always finishes straight into b, so connectivity holds.
 *  (Works in WORLD coordinates — carveCorridor paints world-space cells.) */
function carveWander(grid: GridWalkField, a: Vec2, b: Vec2, halfW: number, rng: Rng): void {
  const total = Math.hypot(b.x - a.x, b.y - a.y);
  const segs = Math.max(2, Math.round(total / 110));
  const perp = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
  const bow = rng.range(-0.28, 0.28) * total; // one coherent sideways curve per tube
  let prev = a;
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = Math.sin(t * Math.PI) * bow + rng.range(-14, 14); // bow envelope + jitter
    const x = a.x + (b.x - a.x) * t + Math.cos(perp) * off;
    const y = a.y + (b.y - a.y) * t + Math.sin(perp) * off;
    grid.carveCorridor(prev.x, prev.y, x, y, halfW);
    prev = vec(x, y);
  }
  grid.carveCorridor(prev.x, prev.y, b.x, b.y, halfW);
}

/** ROOMS+TUNNELS (the "maggot lair" — the Phase-2 NON-CONVEX proof). Paints a
 *  GridWalkField: rectangular rooms joined by corridors into ONE connected
 *  component, with a room+spur carved at the entry and every exit so portals
 *  always sit on reachable ground. The walkable region is now the EXCEPTION (not
 *  the whole box), so this is the first generator that genuinely needs the grid:
 *  clampPos confines actors to it, AI paths the corridors, spawns land only on it.
 *  Sets ctx.walk; the renderer paints the non-walkable cells as wall/void. */
function roomsLayout(ctx: GenCtx, def: ZoneDef): void {
  const { rng, arena } = ctx;
  const grid = new GridWalkField(arena.w, arena.h, 30);
  const M = 70;
  // Full rects + the room graph are KEPT (not just centers): recorded as
  // ctx.trapGeo below so the trapworks gen pass can measure real corridors.
  const rooms: { x: number; y: number; w: number; h: number; cx: number; cy: number; portal?: boolean }[] = [];
  const n = rng.int(5, 8);
  for (let i = 0; i < n; i++) {
    const rw = rng.range(240, 440), rh = rng.range(220, 380);
    const cx = rng.range(M + rw / 2, Math.max(M + rw / 2, arena.w - M - rw / 2));
    const cy = rng.range(M + rh / 2, Math.max(M + rh / 2, arena.h - M - rh / 2));
    grid.fillRect(cx - rw / 2, cy - rh / 2, cx + rw / 2, cy + rh / 2, true);
    rooms.push({ x: cx - rw / 2, y: cy - rh / 2, w: rw, h: rh, cx, cy });
  }
  // Every portal (entry + exits) gets a room + a spur from the exact portal point,
  // so the player and each exit are guaranteed on connected walkable ground.
  for (const pt of [ctx.entry, ...ctx.exits]) {
    const rw = 260, rh = 240;
    const cx = Math.min(Math.max(pt.x, M + rw / 2), arena.w - M - rw / 2);
    const cy = Math.min(Math.max(pt.y, M + rh / 2), arena.h - M - rh / 2);
    grid.fillRect(cx - rw / 2, cy - rh / 2, cx + rw / 2, cy + rh / 2, true);
    grid.carveCorridor(pt.x, pt.y, cx, cy, 44);
    rooms.push({ x: cx - rw / 2, y: cy - rh / 2, w: rw, h: rh, cx, cy, portal: true });
  }
  // Chain every room (guarantees ONE connected component) + a few extra loops.
  const adj: number[][] = rooms.map(() => []);
  const link = (i: number, j: number): void => {
    if (i === j || adj[i].includes(j)) return;
    adj[i].push(j); adj[j].push(i);
  };
  for (let i = 1; i < rooms.length; i++) { tunnel(grid, rooms[i - 1], rooms[i], 42); link(i - 1, i); }
  const extra = rng.int(2, 4);
  for (let i = 0; i < extra; i++) {
    // rng.pick stays (draw-shape untouched); indexOf recovers the edge.
    const a = rng.pick(rooms), b = rng.pick(rooms);
    tunnel(grid, a, b, 38);
    link(rooms.indexOf(a), rooms.indexOf(b));
  }
  ctx.walk = grid;
  // RECORD the carved truth for the trapworks gen pass (generateLayout's tail
  // meets layoutParams.trapworks there — after plan structures have carved, so
  // lanes validate against the final grid). Pure bookkeeping: no draws, and
  // dial-less zones never run the pass — byte-identical by construction.
  // halfW 42 = the chain corridors' carve (dart reach reads it); no doors here.
  ctx.trapGeo = { rooms, adj, assigned: new Set(), grid, halfW: 42, doors: [] };
  // The tileset's authored clutter scatters INSIDE the carved rooms + corridors —
  // findSpot walk-gates solids/triggers onto walkable cells, same as flesh/mycelia/
  // underwater. (Rooms previously ran NO def.layout stamps at all, so highland
  // passes and rooms-rolled caves generated bare; unmade_vault stays the one
  // generator that skips decoration deliberately.)
  plainsLayout(ctx, def);
}
registerLayout('rooms', roomsLayout);

/** UNDERWATER (the deep-marine Phase-3 instance). The whole zone is DEEP WATER —
 *  walkable but you SWIM (slowed) and your BREATH drains; you must reach AIR POCKETS
 *  to refill. A few VOID TRENCHES are instant-fall hazards. Every portal opens onto
 *  an air pocket so you never spawn drowning. Proves the typed-region + survival +
 *  recovery instances at once; it's all RegionKind DATA the engine already drives. */
function underwaterLayout(ctx: GenCtx, def: ZoneDef): void {
  const { rng, arena } = ctx;
  // The recipe IS the classifier here: the whole arena is open sea by
  // construction, so habitat-bearing flora (live kelp, coral) places freely
  // whatever def minted it — worldgen's biome stamp (ZoneDef.aquatic) and
  // this layout-level truth agree by design.
  ctx.aquatic = true;
  const grid = new GridWalkField(arena.w, arena.h, 30);
  grid.fillRegion(0, 0, arena.w, arena.h, 'deep_water'); // the open sea
  ctx.airPockets = [];
  // CIRCULAR air pockets (fillDisc, not a square fillRegion) of VARIED sizes — recorded
  // so the renderer can draw a clean round wash + rising bubbles inside each.
  const air = (cx: number, cy: number, r: number): void => {
    grid.fillDisc(cx, cy, r, 'air_pocket');
    ctx.airPockets!.push({ x: cx, y: cy, r });
  };
  for (let i = 0, n = rng.int(5, 9); i < n; i++) {
    const r = rng.range(60, 180);
    air(rng.range(r + 40, arena.w - r - 40), rng.range(r + 40, arena.h - r - 40), r);
  }
  // Each portal surfaces in an air pocket (so you don't arrive drowning).
  for (const pt of [ctx.entry, ...ctx.exits]) air(pt.x, pt.y, 130);
  // Void trenches: instant-fall danger threading the sea. Carved AFTER the air
  // pockets, so a trench must never overlap one — else the renderer would still
  // draw a breathing bubble over what is secretly a fatal fall (a lie to the player).
  // The COUNT reads the zone's GEO context: deep inside the deepsea blob the
  // floor tears open (up to +3 trenches at full depth); a coastal fringe zone
  // keeps the gentle legacy roll. def.geo absent = legacy, byte-identical.
  const depthBonus = Math.round((def.geo?.biomeDepth ?? 0) * (layoutParam(def, 'trenchDepthBonus', 3) as number));
  for (let i = 0, n = rng.int(1, 3) + depthBonus; i < n; i++) {
    const tw = rng.range(54, 110), th = rng.range(180, 360);
    const cx = rng.range(tw, arena.w - tw), cy = rng.range(th, arena.h - th);
    if (Math.hypot(cx - ctx.entry.x, cy - ctx.entry.y) < 260) continue; // never on the entry
    // skip if the trench rect overlaps any air pocket disc (AABB-vs-circle bound)
    if (ctx.airPockets!.some(a => Math.abs(cx - a.x) < tw / 2 + a.r && Math.abs(cy - a.y) < th / 2 + a.r)) continue;
    grid.fillRegion(cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2, 'void');
  }
  ctx.walk = grid;
  // Run the tileset's authored decoration (kelp/coral/sea_rock) — findSpot walk-gates
  // solids onto the walkable seabed. (Underwater previously stamped NOTHING from the
  // tileset layout; this makes the sea doodads actually appear.)
  plainsLayout(ctx, def);
}
registerLayout('underwater', underwaterLayout);

/** UNMADE VAULT — the Unmade boss arena (a GridWalkField zone so World.updateBoss
 *  can repaint regions LIVE: a plains zone has walk=null and every reshape silently
 *  no-ops). An inset rectangular vault FLOOR ringed by an abyssal 'void' margin the
 *  boss shoves you toward (weaponized edge; fall-recovery, not instant death). The
 *  centre dais is pois[0] — the boss anchor. Entry + every exit get a carved ground
 *  stem + a corridor to the dais so portals never strand you in the void and the
 *  floor is one connected piece. The flood/meteor/cage/void-crack hazards are all
 *  painted at runtime by updateBoss; the layout just lays the stage. */
function unmadeVaultLayout(ctx: GenCtx, def: ZoneDef): void {
  const { arena } = ctx;
  const grid = new GridWalkField(arena.w, arena.h, 30);
  const cx = arena.w / 2, cy = arena.h / 2;
  const margin = 70; // the abyssal void border the boss knocks you into
  grid.fillRegion(0, 0, arena.w, arena.h, 'void');                 // the surrounding abyss
  grid.fillRegion(margin, margin, arena.w - margin, arena.h - margin, 'ground'); // the vault floor
  // Portals must never sit in the void: carve a ground stem at each + a corridor
  // back to the dais, so entry/exits are always reachable on one connected island.
  grid.fillDisc(ctx.entry.x, ctx.entry.y, 110, 'ground');
  grid.carveCorridor(ctx.entry.x, ctx.entry.y, cx, cy, 80);
  for (const ex of ctx.exits) {
    grid.fillDisc(ex.x, ex.y, 110, 'ground');
    grid.carveCorridor(ex.x, ex.y, cx, cy, 70);
  }
  ctx.walk = grid;
  ctx.airPockets = [];           // updateBoss fills these during the flood phase
  ctx.pois.unshift(vec(cx, cy)); // the dais / boss anchor is pois[0]
  // NO tileset/biome doodads: a SPECIAL arena is a clean stage (the fight's flood/
  // cracks/meteors are the only "terrain"). Deliberately skips plainsLayout(def).
}
registerLayout('unmade_vault', unmadeVaultLayout);

/** The flesh recipe's TRACT dial (layoutParams.fleshTract): instead of scattered
 *  chambers, ONE serpentine gut runs entry → exit — bulb chambers strung on a
 *  swallowing corridor, with SPHINCTER doors seated in the straight throat cut
 *  at each bulb's mouth (dwell near one and it dilates open; the flesh admits
 *  you chamber by chamber). All bands are [lo, hi] rolls per zone. */
interface FleshTractSpec {
  /** Interior bulb chambers strung between the portal ends (default [4, 6]). */
  segments?: [number, number];
  /** Bulb chamber radius band (default [110, 170]). */
  bulbR?: [number, number];
  /** Tract tube carve HALF-width band (default [40, 60]). */
  tubeW?: [number, number];
  /** Chance each bulb mouth grows a sphincter door (default 0.85; 0 = none). */
  doorChance?: number;
  /** Dwell-to-dilate seconds for the sphincters (default 0.45). */
  doorDwell?: number;
  /** Straight throat length cut at each bulb mouth so the door sits in a true
   *  corridor, not a wander's elbow (default 44). */
  stub?: number;
  /** DOORWAY aperture half-width band (default [26, 34]): the flesh PINCHES
   *  back in around every door seat — a muscular annulus narrowing the
   *  throat to a true entryway the sphincter fills (the Durance discipline,
   *  in meat: wall, breach, slab). */
  aperture?: [number, number];
  /** SIDE POCKETS sealed by burstable MEMBRANES (the gross little door):
   *  `chance` per interior bulb (default 0.45), `r` pocket radius band
   *  (default [56, 88]). A narrow throat, a drum of stretched skin over it
   *  (brittle — walk into it or shoot it and it POPS, urn-grammar), and
   *  whatever the pocket was keeping. */
  pockets?: { chance?: number; r?: [number, number] };
}

/** A deferred door/seal seat recorded while the tract carves — SEATED ONLY
 *  AFTER every corridor (portal lashes included) is cut, so no later carve
 *  can widen a finished doorway. */
interface FleshSeat {
  pos: Vec2;
  dir: number;
  halfW: number;
  kind: 'sphincter' | 'membrane_seal';
  /** Membranes: the pocket throat's full line, RE-CARVED just before this
   *  seat is built — heals any earlier seat's pinch that clipped it (seats
   *  are seated in list order; membranes come last). */
  carve?: [Vec2, Vec2];
}

/** The flesh recipe's RING dial (layoutParams.fleshRing): a socketed AMPHITHEATER —
 *  one hub chamber ringed by satellite sockets, radial tubes + a circumferential
 *  loop, and `knots` ocular_knot doodads hugging each chamber's carved rim (the
 *  walls themselves watching). */
interface FleshRingSpec {
  /** Satellite chamber count band (default [5, 7]). */
  satellites?: [number, number];
  /** Hub chamber radius band (default [220, 280]). */
  hubR?: [number, number];
  /** Satellite chamber radius band (default [110, 160]). */
  satR?: [number, number];
  /** Wall-hugging ocular_knot count per chamber (default [2, 4]; 0,0 = none). */
  knots?: [number, number];
  /** THE WATCHING SHELL: ocular_wall blotches laid into the wall mass around
   *  each chamber's rim before the carve — eyes growing within the very
   *  walls. `blotches` per chamber (default [2, 4]); `chance` per chamber
   *  (default 0.85; 0 = a blind ring). */
  eyeWalls?: { blotches?: [number, number]; chance?: number };
}

/** Serpentine spine: bulbs strung entry → exit with alternating lateral throw,
 *  joined by straight throat stubs (door seats) + winding tube runs between. */
function carveFleshTract(ctx: GenCtx, grid: GridWalkField, chambers: Vec2[], spec: FleshTractSpec, M: number): void {
  const { rng, arena } = ctx;
  const segBand = spec.segments ?? [4, 6];
  const bulbBand = spec.bulbR ?? [110, 170];
  const tubeBand = spec.tubeW ?? [40, 60];
  const doorChance = spec.doorChance ?? 0.85;
  const stub = spec.stub ?? 44;
  const clampPt = (p: Vec2, r: number): Vec2 => vec(
    Math.min(Math.max(p.x, M + r), arena.w - M - r),
    Math.min(Math.max(p.y, M + r), arena.h - M - r));
  const a = clampPt(ctx.entry, 130);
  const b = clampPt(ctx.exits[0] ?? vec(arena.w - M - 130, arena.h / 2), 130);
  const perp = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
  const throwAmp = Math.min(arena.w, arena.h) * 0.24;
  const segs = rng.int(segBand[0], segBand[1]);
  const pts: Vec2[] = [a];
  const radii: number[] = [130];
  for (let i = 1; i <= segs; i++) {
    const t = i / (segs + 1);
    const r = rng.range(bulbBand[0], bulbBand[1]);
    const amp = throwAmp * rng.range(0.55, 1) * (i % 2 === 0 ? 1 : -1);
    pts.push(clampPt(vec(
      a.x + (b.x - a.x) * t + Math.cos(perp) * amp,
      a.y + (b.y - a.y) * t + Math.sin(perp) * amp), r));
    radii.push(r);
  }
  pts.push(b); radii.push(130);
  const seats: FleshSeat[] = [];
  for (let i = 0; i < pts.length; i++) grid.fillDisc(pts[i].x, pts[i].y, radii[i], 'flesh');
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1];
    const dir = Math.atan2(q.y - p.y, q.x - p.x);
    const dx = Math.cos(dir), dy = Math.sin(dir);
    const halfW = rng.range(tubeBand[0], tubeBand[1]);
    // Bulbs carved too close for honest throats: one wander, no door.
    if (Math.hypot(q.x - p.x, q.y - p.y) < radii[i] + radii[i + 1] + stub * 2 + 40) {
      carveWander(grid, p, q, halfW, rng);
      continue;
    }
    // Straight throats out of each bulb (the door seats), wander between them.
    const mouthP = vec(p.x + dx * (radii[i] + stub), p.y + dy * (radii[i] + stub));
    const mouthQ = vec(q.x - dx * (radii[i + 1] + stub), q.y - dy * (radii[i + 1] + stub));
    grid.carveCorridor(p.x, p.y, mouthP.x, mouthP.y, halfW);
    carveWander(grid, mouthP, mouthQ, halfW, rng);
    grid.carveCorridor(mouthQ.x, mouthQ.y, q.x, q.y, halfW);
    // The sphincter's SEAT is recorded here and built LATER (seatFleshDoors,
    // after every corridor incl. the portal lashes is cut — no later carve
    // may widen a finished doorway).
    if (rng.chance(doorChance)) {
      seats.push({
        pos: vec(q.x - dx * (radii[i + 1] + stub * 0.5), q.y - dy * (radii[i + 1] + stub * 0.5)),
        dir, halfW, kind: 'sphincter',
      });
    }
  }
  // SIDE POCKETS off the interior bulbs, each sealed by a MEMBRANE (the
  // gross little door: a drum of stretched skin over a narrow throat —
  // burst it to see what the pocket was keeping). Thrown perpendicular to
  // the local tract run so they hang off the snake's flanks.
  const pocketChance = spec.pockets?.chance ?? 0.45;
  const pocketBand = spec.pockets?.r ?? [56, 88];
  if (pocketChance > 0) {
    for (let i = 1; i + 1 < pts.length; i++) {
      if (!rng.chance(pocketChance)) continue;
      const along = Math.atan2(pts[i + 1].y - pts[i - 1].y, pts[i + 1].x - pts[i - 1].x);
      const side = rng.chance(0.5) ? 1 : -1;
      const a2 = along + side * (Math.PI / 2) + rng.range(-0.35, 0.35);
      const pr = rng.range(pocketBand[0], pocketBand[1]);
      const throatLen = rng.range(34, 54);
      const c = vec(
        pts[i].x + Math.cos(a2) * (radii[i] + throatLen + pr),
        pts[i].y + Math.sin(a2) * (radii[i] + throatLen + pr));
      // Clamped pockets that would fold back into the bulb read wrong — skip.
      if (c.x < M + pr || c.x > arena.w - M - pr || c.y < M + pr || c.y > arena.h - M - pr) continue;
      grid.fillDisc(c.x, c.y, pr, 'flesh');
      grid.carveCorridor(pts[i].x, pts[i].y, c.x, c.y, 20);
      seats.push({
        pos: vec(
          pts[i].x + Math.cos(a2) * (radii[i] + throatLen * 0.55),
          pts[i].y + Math.sin(a2) * (radii[i] + throatLen * 0.55)),
        dir: a2, halfW: 20, kind: 'membrane_seal',
        carve: [vec(pts[i].x, pts[i].y), vec(c.x, c.y)],
      });
      ctx.pois.push(vec(c.x, c.y));
    }
  }
  chambers.push(...pts);
  ctx.fleshSeats = seats;
}

/** SEAT THE FLESH DOORS — runs after ALL carving. Every seat gets the
 *  Durance discipline translated into meat: the flesh PINCHES back in
 *  around the seat (two wall bulges — the muscular annulus), a true
 *  APERTURE is re-carved through the pinch (guaranteed open, whatever the
 *  cell quantization did), the finished gap is MEASURED wall-to-wall, and
 *  the door fills it exactly — sphincters as dwell-doors spanning the
 *  breach, membranes as burstable brittle drums (urn-grammar). */
function seatFleshDoors(ctx: GenCtx, grid: GridWalkField, spec: FleshTractSpec): void {
  const seats = ctx.fleshSeats;
  if (!seats?.length) return;
  const { rng } = ctx;
  const doorDwell = spec.doorDwell ?? 0.45;
  const apBand = spec.aperture ?? [26, 34];
  let doorN = 0;
  for (const seat of seats) {
    const dx = Math.cos(seat.dir), dy = Math.sin(seat.dir);
    const perp = seat.dir + Math.PI / 2;
    const px = Math.cos(perp), py = Math.sin(perp);
    // A membrane re-carves its whole pocket throat first: an earlier seat's
    // pinch may have clipped it (membranes seat last, so this always heals).
    if (seat.carve) grid.carveCorridor(seat.carve[0].x, seat.carve[0].y, seat.carve[1].x, seat.carve[1].y, seat.halfW);
    const apHalf = seat.kind === 'membrane_seal'
      ? Math.min(20, apBand[0])
      : rng.range(apBand[0], apBand[1]);
    // THE PINCH: wall bulges swelling in from both flanks. Radius generous
    // enough to bury the quantized corridor edge; centered so their inner
    // rims land at the aperture line.
    const pinchR = seat.halfW + 44;
    for (const sgn of [-1, 1]) {
      grid.fillDisc(seat.pos.x + px * sgn * (apHalf + pinchR), seat.pos.y + py * sgn * (apHalf + pinchR),
        pinchR, 'flesh_wall');
    }
    // THE BREACH: re-carve the doorway through the pinch — deterministic,
    // never at the mercy of cell rounding.
    grid.carveCorridor(seat.pos.x - dx * 26, seat.pos.y - dy * 26,
      seat.pos.x + dx * 26, seat.pos.y + dy * 26, apHalf);
    // MEASURE the finished gap and fill it exactly (the seal contract).
    const probe = (sgn: number): number => {
      let s = 0;
      while (s < apHalf * 2 + 66
        && grid.isWalkable(seat.pos.x + px * sgn * (s + 6), seat.pos.y + py * sgn * (s + 6))) s += 6;
      return s;
    };
    const spanL = probe(-1), spanR = probe(1);
    const mid = (spanR - spanL) / 2;
    const center = vec(seat.pos.x + px * mid, seat.pos.y + py * mid);
    const halfBreadth = (spanL + spanR) / 2 + 4;
    if (seat.kind === 'sphincter') {
      ctx.doodads.push({
        pos: center, radius: halfBreadth + 10, kind: 'sphincter', dir: seat.dir,
        door: { id: `flesh-tract/d${doorN++}`, mode: 'dwell', dwell: doorDwell },
        hitbox: { kind: 'rect', hw: halfBreadth + 6, hh: 14, rot: perp },
      });
    } else {
      ctx.doodads.push({
        pos: center, radius: halfBreadth + 6, kind: 'membrane_seal', dir: seat.dir,
        hitbox: { kind: 'rect', hw: halfBreadth + 5, hh: 12, rot: perp },
      });
    }
  }
}

/** Socketed amphitheater: hub + satellite ring + radial and circumferential
 *  tubes, rims studded with watching ocular_knot doodads. */
function carveFleshRing(ctx: GenCtx, grid: GridWalkField, chambers: Vec2[], spec: FleshRingSpec, M: number): void {
  const { rng, arena } = ctx;
  const hubR = rng.range((spec.hubR ?? [220, 280])[0], (spec.hubR ?? [220, 280])[1]);
  const satBand = spec.satellites ?? [5, 7];
  const satRBand = spec.satR ?? [110, 160];
  const knotBand = spec.knots ?? [2, 4];
  const eyeWalls = spec.eyeWalls ?? { blotches: [2, 4], chance: 0.85 };
  const cx = arena.w / 2, cy = arena.h / 2;
  const hub = vec(cx, cy);
  chambers.push(hub);
  // THE PLAN FIRST (positions + radii), carving after — so the WATCHING
  // SHELL can be laid into the wall mass before the rooms are cut from it.
  const n = rng.int(satBand[0], satBand[1]);
  // Sockets orbit between the hub's rim and the arena edge (never inside either).
  const minOrbit = hubR + satRBand[1] + 60;
  const orbitX = Math.max(minOrbit, arena.w / 2 - M - satRBand[1] - 20);
  const orbitY = Math.max(minOrbit, arena.h / 2 - M - satRBand[1] - 20);
  const sats: { p: Vec2; r: number }[] = [];
  const b0 = rng.range(0, Math.PI * 2);
  for (let i = 0; i < n; i++) {
    const a = b0 + (i / n) * Math.PI * 2 + rng.range(-0.18, 0.18);
    const r = rng.range(satRBand[0], satRBand[1]);
    sats.push({
      p: vec(
        Math.min(Math.max(cx + Math.cos(a) * orbitX, M + r), arena.w - M - r),
        Math.min(Math.max(cy + Math.sin(a) * orbitY, M + r), arena.h - M - r)),
      r,
    });
  }
  // THE WATCHING SHELL: ocular_wall blotches painted around every chamber's
  // rim BEFORE the carve — the carve eats whatever pokes into the room, so
  // what survives sits exactly at the wall surface: eyes growing within the
  // very walls (RegionVisualSpec.eyes bakes the sockets; the wallEyes pass
  // gives them their seeking pupils; GazeSpec.wallKinds makes them COUNT).
  const paintEyeShell = (center: Vec2, r: number): void => {
    if (!rng.chance(eyeWalls.chance ?? 0.85)) return;
    const band = eyeWalls.blotches ?? [2, 4];
    const k = rng.int(band[0], band[1]);
    for (let i = 0; i < k; i++) {
      const a = rng.range(0, Math.PI * 2);
      const br = rng.range(36, 66);
      const d = r + rng.range(4, 36);
      grid.fillDisc(center.x + Math.cos(a) * d, center.y + Math.sin(a) * d, br, 'ocular_wall');
    }
  };
  paintEyeShell(hub, hubR);
  for (const s of sats) paintEyeShell(s.p, s.r);
  // NOW carve the amphitheater out of the (watching) wall mass.
  grid.fillDisc(cx, cy, hubR, 'flesh');
  const rimKnots = (center: Vec2, r: number): void => {
    const k = rng.int(knotBand[0], knotBand[1]);
    if (k <= 0) return;
    const a0 = rng.range(0, Math.PI * 2);
    for (let i = 0; i < k; i++) {
      const a = a0 + (i / k) * Math.PI * 2 + rng.range(-0.3, 0.3);
      ctx.doodads.push({
        pos: vec(center.x + Math.cos(a) * (r - 28), center.y + Math.sin(a) * (r - 28)),
        radius: rng.range(13, 20), kind: 'ocular_knot', dir: a + Math.PI,
      });
    }
  };
  rimKnots(hub, hubR);
  for (const s of sats) {
    grid.fillDisc(s.p.x, s.p.y, s.r, 'flesh');
    carveWander(grid, hub, s.p, rng.range(34, 48), rng); // radial socket tube
    rimKnots(s.p, s.r);
    chambers.push(s.p);
  }
  // The circumferential gallery: every socket sees its neighbors.
  for (let i = 0; i < sats.length; i++) carveWander(grid, sats[i].p, sats[(i + 1) % sats.length].p, rng.range(30, 42), rng);
}

/** FLESH (the "writhing pulsing flesh" biome) — a CIRCLE-based, organic topology:
 *  rounded chambers (fillDisc) joined by tubes, vs the rooms generator's rectangles.
 *  The chambers are a pulsing 'flesh' region (visual throb); tubes are plain floor.
 *  Entry + every exit get a chamber + a tube so portals sit on connected ground.
 *  ONE recipe, dialed per face (the dunefield pattern): the scattered-warren
 *  default reads its bands from layoutParams (absent = the classic literals,
 *  draw-for-draw identical), `fleshTract` swaps in the serpentine gut, and
 *  `fleshRing` swaps in the socketed amphitheater. */
function fleshLayout(ctx: GenCtx, def: ZoneDef): void {
  const { rng, arena } = ctx;
  const grid = new GridWalkField(arena.w, arena.h, 30);
  // The whole zone starts as solid FLESH WALL; chambers + winding tubes are CARVED
  // out of it — so the negative space reads as living tissue ("Belly of the Beast"),
  // not black void. (flesh_wall is non-walkable like a wall, but renders fleshy.)
  grid.fillRegion(0, 0, arena.w, arena.h, 'flesh_wall');
  const M = 90;
  const chambers: Vec2[] = [];
  const tract = layoutParam<FleshTractSpec | undefined>(def, 'fleshTract', undefined);
  const ring = layoutParam<FleshRingSpec | undefined>(def, 'fleshRing', undefined);
  if (tract) carveFleshTract(ctx, grid, chambers, tract, M);
  else if (ring) carveFleshRing(ctx, grid, chambers, ring, M);
  else {
    const nBand = layoutParam<[number, number]>(def, 'fleshChambers', [5, 8]);
    const rBand = layoutParam<[number, number]>(def, 'fleshChamberR', [120, 220]);
    const n = rng.int(nBand[0], nBand[1]);
    for (let i = 0; i < n; i++) {
      const r = rng.range(rBand[0], rBand[1]);
      const cx = rng.range(M + r, Math.max(M + r, arena.w - M - r));
      const cy = rng.range(M + r, Math.max(M + r, arena.h - M - r));
      grid.fillDisc(cx, cy, r, 'flesh');
      chambers.push(vec(cx, cy));
    }
  }
  const beforePortals = chambers.length;
  for (const pt of [ctx.entry, ...ctx.exits]) {
    const cx = Math.min(Math.max(pt.x, M + 130), arena.w - M - 130);
    const cy = Math.min(Math.max(pt.y, M + 130), arena.h - M - 130);
    grid.fillDisc(cx, cy, 130, 'flesh');
    carveWander(grid, vec(pt.x, pt.y), vec(cx, cy), 46, rng); // winding tube to the portal
    chambers.push(vec(cx, cy));
  }
  if (tract || ring) {
    // Structured modes join themselves; only lash each portal chamber onto the
    // nearest structural chamber so side exits still reach the body proper.
    for (let i = beforePortals; i < chambers.length; i++) {
      let best = chambers[0], bd = Infinity;
      for (let j = 0; j < beforePortals; j++) {
        const d = Math.hypot(chambers[j].x - chambers[i].x, chambers[j].y - chambers[i].y);
        if (d < bd) { bd = d; best = chambers[j]; }
      }
      if (bd > 1) carveWander(grid, chambers[i], best, rng.range(34, 48), rng);
    }
    // EVERY corridor is cut — now the doorways: pinch, breach, measure, fill
    // (sphincter dwell-doors + membrane seals; see seatFleshDoors).
    if (tract) seatFleshDoors(ctx, grid, tract);
  } else {
    // Join chambers with WINDING tubes (one connected component) + a few extra loops.
    const tubeBand = layoutParam<[number, number]>(def, 'fleshTubeW', [34, 50]);
    const loopBand = layoutParam<[number, number]>(def, 'fleshLoops', [2, 4]);
    for (let i = 1; i < chambers.length; i++) carveWander(grid, chambers[i - 1], chambers[i], rng.range(tubeBand[0], tubeBand[1]), rng);
    const extra = rng.int(loopBand[0], loopBand[1]);
    for (let i = 0; i < extra; i++) carveWander(grid, rng.pick(chambers), rng.pick(chambers), rng.range(Math.max(24, tubeBand[0] - 2), Math.max(26, tubeBand[1] - 6)), rng);
  }
  ctx.walk = grid;
  // Themed organic clutter scatters INSIDE the carved chambers — findSpot walk-gates
  // flesh_pod/bone/gore onto walkable cells, so nothing embeds in the flesh walls.
  plainsLayout(ctx, def);
}
registerLayout('flesh', fleshLayout);

/** MYCELIA — a carved fungal GROTTO. Bulbous chambers + winding hyphal tubes are cut
 *  from solid FUNGAL WALL (the negative space reads as dense living mycelium, not void);
 *  the carved floor is plain walkable ground (the tileset paints it violet), into which
 *  the fungal clutter (caps / pods / glow-caps / mats) scatters walk-gated. Mirrors flesh. */
function myceliaLayout(ctx: GenCtx, def: ZoneDef): void {
  const { rng, arena } = ctx;
  const grid = new GridWalkField(arena.w, arena.h, 30);
  grid.fillRegion(0, 0, arena.w, arena.h, 'fungal_wall');
  const M = 90;
  const chambers: Vec2[] = [];
  const n = rng.int(5, 8);
  for (let i = 0; i < n; i++) {
    const r = rng.range(130, 230);
    const cx = rng.range(M + r, Math.max(M + r, arena.w - M - r));
    const cy = rng.range(M + r, Math.max(M + r, arena.h - M - r));
    grid.fillDisc(cx, cy, r, 'ground');
    chambers.push(vec(cx, cy));
  }
  for (const pt of [ctx.entry, ...ctx.exits]) {
    const cx = Math.min(Math.max(pt.x, M + 130), arena.w - M - 130);
    const cy = Math.min(Math.max(pt.y, M + 130), arena.h - M - 130);
    grid.fillDisc(cx, cy, 130, 'ground');
    carveWander(grid, vec(pt.x, pt.y), vec(cx, cy), 48, rng); // winding hyphal tube to the portal
    chambers.push(vec(cx, cy));
  }
  for (let i = 1; i < chambers.length; i++) carveWander(grid, chambers[i - 1], chambers[i], rng.range(36, 52), rng);
  const extra = rng.int(2, 4);
  for (let i = 0; i < extra; i++) carveWander(grid, rng.pick(chambers), rng.pick(chambers), rng.range(34, 46), rng);
  ctx.walk = grid;
  plainsLayout(ctx, def);
}
registerLayout('mycelia', myceliaLayout);

/** The thicket family's DIALS — one bag of defaults per registered FACE.
 *  Every dial stays layoutParams-overridable per zone/tileset/biome (the
 *  layoutParam calls below pass these as the fallback); the two faces
 *  registered underneath differ ONLY in this bag:
 *    'thicket' — the THROAT: narrow tightening lanes, plugs everywhere,
 *                dens behind them (claustrophobia as terrain).
 *    'gallery' — the CATHEDRAL: wide lanes and tall light, colossus
 *                pillars, vine masses slung across the way, few plugs —
 *                the awe face that makes the dense face feel denser. */
interface ThicketDials {
  heart: [number, number]; glades: [number, number]; gladeR: [number, number];
  trailW: [number, number]; coreTighten: number;
  plugChance: number; plugCoreBonus: number; plugSpacing: number;
  dens: [number, number]; faceCuts: [number, number];
  fringeChance: number; fringeSpacing: number;
  vineMasses: [number, number]; pillars: [number, number];
}
const THICKET_DIALS: ThicketDials = {
  heart: [110, 150], glades: [6, 9], gladeR: [70, 130],
  trailW: [26, 40], coreTighten: 0.6,
  plugChance: 0.42, plugCoreBonus: 0.34, plugSpacing: 150,
  dens: [2, 4], faceCuts: [1, 3],
  fringeChance: 0.14, fringeSpacing: 58,
  vineMasses: [0, 1], pillars: [0, 0],
};
const GALLERY_DIALS: ThicketDials = {
  heart: [150, 190], glades: [4, 6], gladeR: [110, 170],
  trailW: [48, 66], coreTighten: 0.85,
  plugChance: 0.2, plugCoreBonus: 0.12, plugSpacing: 200,
  dens: [1, 2], faceCuts: [1, 2],
  fringeChance: 0.1, fringeSpacing: 66,
  vineMasses: [2, 3], pillars: [2, 4],
};

/** THE THICKET FAMILY (the jungle) — claustrophobia as terrain. The whole
 *  zone is one living VERDURE mass (a step/shot/SIGHT-blocking wall region,
 *  foliage-baked so it reads as packed vegetation) carved into a web of game
 *  trails and glades; the deeper toward the heart, the tighter the lanes and
 *  the denser the growth (every lever keys off the same rect-normalized
 *  radial the WHERE field uses). What makes it a JUNGLE and not a maze: the
 *  walls are CUTTABLE — brush PLUGS choke trail throats (doors made of
 *  vegetation: the cells stay ground, so reachability, AI topology and
 *  ambient spawns read open trail while bodies/arrows/eyes stop until
 *  somebody cuts), pocket DENS hide behind plugged throats carved off the
 *  lanes, verdure FACE-CUTS pay whoever hacks into the mass itself, VINE
 *  MASSES lie across the way (cut any segment; the organism keeps its form),
 *  and a frond FRINGE overhangs every lane so the wall's silhouette is
 *  growth, not geometry. All knobs are layoutParams; the dial bag picks the
 *  registered face's defaults. */
function thicketCore(ctx: GenCtx, def: ZoneDef, d: ThicketDials): void {
  const { rng, arena } = ctx;
  const grid = new GridWalkField(arena.w, arena.h, 30);
  const wallKind = layoutParam<string>(def, 'thicketWall', 'verdure');
  grid.fillRegion(0, 0, arena.w, arena.h, wallKind);
  const cx = arena.w / 2, cy = arena.h / 2;
  // 0 at the heart → 1 on the border (matches the 'radial' gen field).
  const rad = (x: number, y: number): number =>
    Math.max(Math.abs(x - cx) / Math.max(1, cx), Math.abs(y - cy) / Math.max(1, cy));
  const tightenAt = layoutParam<number>(def, 'thicketCoreTighten', d.coreTighten);
  const tighten = (x: number, y: number): number => tightenAt + (1 - tightenAt) * rad(x, y);
  const M = 90;

  // 1. THE HEART — the deepest glade, dead center: the zone's one wide room
  // (ruin courts, POIs and the worst of the packs pool here by walk-gating).
  const heartBand = layoutParam<[number, number]>(def, 'thicketHeart', d.heart);
  const heartR = rng.range(heartBand[0], heartBand[1]);
  grid.fillDisc(cx, cy, heartR, 'ground');
  const chambers: Vec2[] = [vec(cx, cy)];

  // 2. GLADES — pocket clearings scattered through the mass, SMALLER the
  // deeper they sit (the rim breathes; the interior presses in).
  const gladeBand = layoutParam<[number, number]>(def, 'thicketGlades', d.glades);
  const gladeR = layoutParam<[number, number]>(def, 'thicketGladeR', d.gladeR);
  const glades = rng.int(gladeBand[0], gladeBand[1]);
  for (let i = 0; i < glades; i++) {
    const r0 = rng.range(gladeR[0], gladeR[1]);
    const gx = rng.range(M + r0, Math.max(M + r0, arena.w - M - r0));
    const gy = rng.range(M + r0, Math.max(M + r0, arena.h - M - r0));
    const r = r0 * (0.55 + 0.45 * rad(gx, gy));
    grid.fillDisc(gx, gy, r, 'ground');
    chambers.push(vec(gx, gy));
  }

  // 2b. RESERVED GROUND becomes GLADE: a composition's pre-clearing (or any
  // earlier circle reservation) was a PROMISE of open ground — a convex zone
  // keeps scatter out of it, but in a carved layout the verdure itself must
  // honor it, or the ruin court the composition planned would sit ENTOMBED
  // in solid wall and every site-pinned piece would fail its walk gate.
  // Realize each as a carved glade and let the trail web pick it up.
  for (const r of ctx.reserved) {
    if (!('pos' in r) || !('radius' in r)) continue; // rects are structures' business
    grid.fillDisc(r.pos.x, r.pos.y, r.radius + 12, 'ground');
    chambers.push(vec(r.pos.x, r.pos.y));
  }

  // 3. PORTAL MOUTHS + THE TRAIL WEB — every portal gets a small clearing and
  // a winding tube in; the chamber chain + loops make the lane web. Trail
  // width TIGHTENS toward the heart (the claustrophobia gradient).
  const trailBand = layoutParam<[number, number]>(def, 'thicketTrailW', d.trailW);
  const wander = (a: Vec2, b: Vec2): void => {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const halfW = Math.max(20, rng.range(trailBand[0], trailBand[1]) * tighten(mx, my));
    carveWander(grid, a, b, halfW, rng);
  };
  for (const pt of [ctx.entry, ...ctx.exits]) {
    const px = Math.min(Math.max(pt.x, M + 100), arena.w - M - 100);
    const py = Math.min(Math.max(pt.y, M + 100), arena.h - M - 100);
    grid.fillDisc(px, py, 100, 'ground');
    wander(vec(pt.x, pt.y), vec(px, py));
    chambers.push(vec(px, py));
  }
  for (let i = 1; i < chambers.length; i++) wander(chambers[i - 1], chambers[i]);
  const loopBand = layoutParam<[number, number]>(def, 'thicketLoops', [2, 4]);
  const loops = rng.int(loopBand[0], loopBand[1]);
  for (let i = 0; i < loops; i++) wander(rng.pick(chambers), rng.pick(chambers));
  // The heart is never a dead end: two extra spokes guarantee ways THROUGH.
  for (let i = 0; i < 2; i++) wander(chambers[0], rng.pick(chambers));
  ctx.walk = grid;

  // 4. BRUSH PLUGS — cuttable vegetation doors on narrow trail throats
  // (walkable corridor cells walled across one axis). Denser toward the
  // heart; never near a portal; spaced so lanes breathe between cuts.
  const cs = 30;
  const plugChance = layoutParam<number>(def, 'thicketPlugChance', d.plugChance);
  const plugCore = layoutParam<number>(def, 'thicketPlugCoreBonus', d.plugCoreBonus);
  const plugSpacing = layoutParam<number>(def, 'thicketPlugSpacing', d.plugSpacing);
  const walk = (x: number, y: number): boolean => grid.isWalkable(x, y);
  const plugs: Vec2[] = [];
  const trailCells: Vec2[] = [];
  for (let y = cs * 3; y < arena.h - cs * 3; y += cs) {
    for (let x = cs * 3; x < arena.w - cs * 3; x += cs) {
      if (!walk(x, y)) continue;
      trailCells.push(vec(x, y));
      // A throat = the lane runs along ONE axis while the wall presses in
      // within TWO cells on both perpendicular sides (trails are 2-3 cells
      // wide — demanding wall at exactly one cell found almost nothing).
      const walledY = (!walk(x, y - cs) || !walk(x, y - 2 * cs)) && (!walk(x, y + cs) || !walk(x, y + 2 * cs));
      const walledX = (!walk(x - cs, y) || !walk(x - 2 * cs, y)) && (!walk(x + cs, y) || !walk(x + 2 * cs, y));
      const throatX = walk(x - cs, y) && walk(x + cs, y) && walledY;
      const throatY = walk(x, y - cs) && walk(x, y + cs) && walledX;
      if (!throatX && !throatY) continue;
      const p = vec(x, y);
      if (dist(p, ctx.entry) < 300 || ctx.exits.some(e => dist(p, e) < 190)) continue;
      if (inReserved(ctx, p, 26)) continue;
      if (plugs.some(q => dist(p, q) < plugSpacing)) continue;
      if (!rng.chance(Math.min(0.92, plugChance + plugCore * (1 - rad(x, y))))) continue;
      plugs.push(p);
      ctx.doodads.push({ pos: p, radius: rng.range(26, 34), kind: 'jungle_brush', rot: rng.range(0, Math.PI * 2) });
    }
  }

  // 5. POCKET DENS — small chambers carved INTO the mass off a trail, joined
  // by one plugged throat: the packs that wait, the caches that pay.
  const denBand = layoutParam<[number, number]>(def, 'thicketDens', d.dens);
  const denR = layoutParam<[number, number]>(def, 'thicketDenR', [55, 85]);
  const dens = rng.int(denBand[0], denBand[1]);
  let made = 0;
  for (let t = 0; t < dens * 14 && made < dens; t++) {
    const at = trailCells.length ? trailCells[rng.int(0, trailCells.length - 1)] : null;
    if (!at) break;
    const dir = rng.pick([vec(1, 0), vec(-1, 0), vec(0, 1), vec(0, -1)]);
    const r = rng.range(denR[0], denR[1]);
    const c = vec(at.x + dir.x * (r + 52), at.y + dir.y * (r + 52));
    if (c.x < M + r || c.y < M + r || c.x > arena.w - M - r || c.y > arena.h - M - r) continue;
    if (dist(c, ctx.entry) < 320 || ctx.exits.some(e => dist(c, e) < 260)) continue;
    // The den must be cut from SOLID growth (a den punched into another lane
    // is just a lane) — probe the disc's cross before carving.
    if (walk(c.x, c.y) || walk(c.x + r * 0.7, c.y) || walk(c.x - r * 0.7, c.y)
      || walk(c.x, c.y + r * 0.7) || walk(c.x, c.y - r * 0.7)) continue;
    grid.fillDisc(c.x, c.y, r, 'ground');
    grid.carveCorridor(at.x, at.y, c.x, c.y, 22);
    const throat = vec((at.x + c.x) / 2, (at.y + c.y) / 2);
    ctx.doodads.push({ pos: throat, radius: 26, kind: 'jungle_brush', rot: rng.range(0, Math.PI * 2) });
    ctx.doodads.push({ pos: vec(c.x + rng.range(-14, 14), c.y + rng.range(-14, 14)), radius: rng.range(10, 14), kind: 'clay_pots' });
    made++;
  }

  // 6. FACE-CUTS — brush-knotted spots on the verdure itself that pay whoever
  // carves in (the secret wall's jungle twin, hidden in plain sight).
  const cutBand = layoutParam<[number, number]>(def, 'thicketFaceCuts', d.faceCuts);
  const cuts = rng.int(cutBand[0], cutBand[1]);
  for (let i = 0; i < cuts; i++) stamp(ctx, { kind: 'verdure_face', count: [1, 1] });

  // 7. THE FRINGE — broad fronds overhanging the lanes from the wall faces,
  // so the carved corridor's silhouette is GROWTH, not geometry. Each sits
  // on a lane cell hugging its wall, rot = the outward normal (the average
  // of every open direction away from adjacent wall). Pure dressing: the
  // kind owns no cells and blocks nothing.
  const fringeChance = layoutParam<number>(def, 'thicketFringeChance', d.fringeChance);
  const fringeSpacing = layoutParam<number>(def, 'thicketFringeSpacing', d.fringeSpacing);
  const fringes: Vec2[] = [];
  for (let y = cs * 2; y < arena.h - cs * 2; y += cs) {
    for (let x = cs * 2; x < arena.w - cs * 2; x += cs) {
      if (!walk(x, y)) continue;
      let nx = 0, ny = 0;
      if (!walk(x - cs, y)) nx += 1;
      if (!walk(x + cs, y)) nx -= 1;
      if (!walk(x, y - cs)) ny += 1;
      if (!walk(x, y + cs)) ny -= 1;
      if (nx === 0 && ny === 0) continue; // no wall touches this cell
      if (!rng.chance(fringeChance)) continue;
      const p = vec(x - nx * 9, y - ny * 9); // hug the wall it grows from
      if (dist(p, ctx.entry) < 160 || ctx.exits.some(e => dist(p, e) < 140)) continue;
      if (fringes.some(q => dist(p, q) < fringeSpacing)) continue;
      fringes.push(p);
      ctx.doodads.push({
        pos: p, radius: rng.range(13, 19), kind: 'verdure_fringe',
        rot: Math.atan2(ny, nx),
      });
    }
  }

  // 8. VINE MASSES + PILLARS — the gallery's slung organisms and colossus
  // columns (the throat rolls few of either; the dial bag decides, the
  // params can override). Solids land before the tileset scatter so
  // everything later routes around them. The mass IGNORES the walk gate on
  // purpose: it drapes OVER the verdure and across the lanes in one body —
  // the wall-riding segments are the form it keeps, the lane-crossing
  // segments are the cuts you make (brittle-on-hit counts OPEN to the
  // navigability belt, so nothing seals).
  const vmBand = layoutParam<[number, number]>(def, 'thicketVineMasses', d.vineMasses);
  const vms = rng.int(vmBand[0], vmBand[1]);
  for (let i = 0; i < vms; i++) {
    stamp(ctx, { kind: 'formation', formation: 'vine_mass', count: [1, 1], rules: { ignore: ['walk'] } });
  }
  const pillarBand = layoutParam<[number, number]>(def, 'thicketPillars', d.pillars);
  const pillars = rng.int(pillarBand[0], pillarBand[1]);
  for (let i = 0; i < pillars; i++) stamp(ctx, { kind: 'canopy_colossus', count: [1, 1] });

  // 9. THE GAME TRAIL — beaten earth traced along the entry→heart lane (pure
  // pathStep follow, deterministic), so the way IN reads walked. Discs ride
  // the wayRoller: a jungle's overgrowth dial swallows stretches of its own
  // trail (draw-free at dial 0, exactly the old stream).
  const trailRoll = wayRoller(ctx);
  let cur = vec(ctx.entry.x, ctx.entry.y);
  for (let step = 0; step < 320; step++) {
    const nxt = grid.pathStep(cur, chambers[0]);
    if (!nxt) break;
    if (step % 2 === 0) trailRoll(vec(nxt.x, nxt.y), 20, 'road');
    if (dist(nxt, chambers[0]) < 40) break;
    cur = nxt;
  }

  // The tileset's own scatter walk-gates into the lanes/glades/dens.
  plainsLayout(ctx, def);
}
registerLayout('thicket', (ctx, def) => thicketCore(ctx, def, THICKET_DIALS));
registerLayout('gallery', (ctx, def) => thicketCore(ctx, def, GALLERY_DIALS));

/** Integer clamp helper for area-scaled flora counts. */
function clampInt(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

/** Inscribed-ellipse test (the FIELD generator's fallback silhouette when a zone has
 *  no def.field — a directed mint onto Field ground that never went through fieldifyZone). */
function ellipseHas(arena: { w: number; h: number }, px: number, py: number): boolean {
  const rx = arena.w / 2, ry = arena.h / 2;
  const nx = (px - rx) / rx, ny = (py - ry) / ry;
  return nx * nx + ny * ny <= 1;
}

/** A tight clump of grass tufts around an anchor — the meadow's dappled texture. */
function stampGrassClump(ctx: GenCtx, center: Vec2, onBlob: (p: Vec2, r: number) => boolean): void {
  const n = ctx.rng.int(4, 8);
  for (let i = 0; i < n; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2), off = ctx.rng.range(0, 52);
    const r = ctx.rng.range(14, 32);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (onBlob(p, r)) ctx.doodads.push({ pos: p, radius: r, kind: 'grass' });
  }
}

/** A tight cluster of rocks with MUD coalescing in a ring AROUND them (the user's
 *  "mud especially near the rock clusters"). Rocks pack among themselves (overlapsSolidBefore)
 *  but avoid earlier solids; the mud is a soft ground overlay lapping their skirt. */
function stampRockMudCluster(ctx: GenCtx, center: Vec2, onBlob: (p: Vec2, r: number) => boolean): void {
  const before = ctx.doodads.length;
  const rocks = ctx.rng.int(3, 6);
  for (let i = 0; i < rocks; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2), off = ctx.rng.range(8, 46);
    const r = sizeRoll(ctx.rng, 16, 34);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (!onBlob(p, r) || overlapsSolidBefore(ctx, p, r, before)) continue;
    ctx.doodads.push({ pos: p, radius: r, kind: 'rock', rot: ctx.rng.range(-0.4, 0.4) });
  }
  const muds = ctx.rng.int(5, 9);
  for (let i = 0; i < muds; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2), off = ctx.rng.range(40, 92);
    const r = ctx.rng.range(20, 38);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (onBlob(p, r)) ctx.doodads.push({ pos: p, radius: r, kind: 'mud' });
  }
}

/** FIELD — the open grassland EXPANSE, shaped to the contiguous Field heat-map blob.
 *  Rasterizes def.field (the region→pixel map) by re-sampling biomeAt per grid cell:
 *  Field cells become walkable 'ground' (the grass floor), everything else a non-
 *  walkable 'tallgrass' hedge — so the zone's SILHOUETTE IS the heat map. Entry + every
 *  exit get a carved grass stem onto the blob (a portal never strands in the hedge).
 *  Flora: dense grass clumps, tight rock clusters with mud coalescing around them, and
 *  a little brush — NO trees / water / void. A wide, walkable expedition expanse. */
function fieldLayout(ctx: GenCtx, def: ZoneDef): void {
  const { rng, arena } = ctx;
  const grid = new GridWalkField(arena.w, arena.h, 30);
  grid.fillRegion(0, 0, arena.w, arena.h, 'tallgrass'); // the off-blob hedge boundary
  const f = def.field;
  const cell = grid.cell, cols = grid.cols, rows = grid.rows;
  const inBlob = (px: number, py: number): boolean =>
    f ? isFieldPixel(f, px, py) : ellipseHas(arena, px, py);
  // Rasterize the blob as walkable 'ground' (per-row runs keep the fillRegion count
  // down), collecting Field-cell centres as flora + portal-stem anchors.
  const anchors: Vec2[] = [];
  for (let cy = 0; cy < rows; cy++) {
    let run = -1;
    for (let cx = 0; cx <= cols; cx++) {
      const here = cx < cols && inBlob((cx + 0.5) * cell, (cy + 0.5) * cell);
      if (here) { if (run < 0) run = cx; anchors.push(vec((cx + 0.5) * cell, (cy + 0.5) * cell)); }
      // fillRegion is cell-INCLUSIVE on both ends, so paint exactly the run's field cells
      // [run..cx-1] on THIS row (cx is the first non-field col) — no +1 down-right bleed.
      else if (run >= 0) { grid.fillRegion(run * cell, cy * cell, (cx - 1) * cell, cy * cell, 'ground'); run = -1; }
    }
  }
  ctx.walk = grid;
  // Every portal sits on connected ground: carve a clearing + a corridor to the nearest
  // blob cell (a path in from the expanse's edge).
  const nearestAnchor = (p: Vec2): Vec2 => {
    let best = p, bd = Infinity;
    for (const a of anchors) { const d = dist(p, a); if (d < bd) { bd = d; best = a; } }
    return best;
  };
  for (const pt of [ctx.entry, ...ctx.exits]) {
    grid.fillDisc(pt.x, pt.y, 120, 'ground');
    if (anchors.length) { const a = nearestAnchor(pt); grid.carveCorridor(pt.x, pt.y, a.x, a.y, 54); }
  }
  // CONNECTIVITY GUARANTEE: the blob is ONE component in node-space and its features are
  // many cells wide at this scale, so 30px rasterization can't normally fragment it — but
  // as belt-and-suspenders, any exit not reachable from the entry gets a direct carved road
  // across the meadow (reachable() uses the grid's connected components), so a portal can
  // NEVER strand the player behind the hedge. Each carve invalidates the region cache.
  for (const pt of ctx.exits) {
    if (!grid.reachable(ctx.entry, pt)) grid.carveCorridor(ctx.entry.x, ctx.entry.y, pt.x, pt.y, 54);
  }
  if (!anchors.length) return; // degenerate (no blob sampled) — the carved clearings stand alone

  // THE SOFT BOUNDARY: the 30px raster leaves the hedge line as right-angle
  // staircase — so walk the FINAL boundary (after every portal clearing and
  // connectivity carve) and lay overlapping hedgerow mounds straddling each
  // ground↔tallgrass face, jittered off the grid beat. Blended tuft blobs
  // round the corners off; the physical boundary stays the grid's.
  for (let cy = 1; cy < rows - 1; cy++) {
    for (let cx = 1; cx < cols - 1; cx++) {
      const px = (cx + 0.5) * cell, py = (cy + 0.5) * cell;
      if (grid.regionAt(px, py) !== 'ground') continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (grid.regionAt(px + dx * cell, py + dy * cell) !== 'tallgrass') continue;
        if (rng.chance(0.22)) continue; // the odd gap keeps it a hedge, not a fence
        const jx = (rng.range(0, 1) - 0.5) * cell * 0.8;
        const jy = (rng.range(0, 1) - 0.5) * cell * 0.8;
        ctx.doodads.push({
          pos: vec(px + dx * cell * 0.55 + jx, py + dy * cell * 0.55 + jy),
          radius: rng.range(22, 36), kind: 'hedgerow',
        });
        break; // one mound per boundary cell is plenty — neighbours overlap it
      }
    }
  }

  // Flora — area-scaled by the blob's cell count, all kept on walkable ground.
  const area = anchors.length;
  const pick = (): Vec2 => rng.pick(anchors);
  const onBlob = (p: Vec2, r: number): boolean =>
    grid.isWalkable(p.x, p.y) && dist(p, ctx.entry) > ENTRY_CLEAR
    && !ctx.exits.some(e => dist(p, e) < EXIT_CLEAR * 0.6) && !inReserved(ctx, p, r);
  for (let i = 0, n = clampInt(area / 12, 10, 70); i < n; i++) stampGrassClump(ctx, pick(), onBlob);
  for (let i = 0, n = clampInt(area / 46, 4, 26); i < n; i++) stampRockMudCluster(ctx, pick(), onBlob);
  for (let i = 0, n = clampInt(area / 70, 2, 16); i < n; i++) {
    const c = pick(), r = rng.range(24, 42);
    if (onBlob(c, r)) ctx.doodads.push({ pos: c, radius: r, kind: 'brush', rot: rng.range(0, Math.PI * 2) });
  }
}
registerLayout('field', fieldLayout);

/** A crystal shard: solid, and it periodically fires a laser beam (the crystal_beam
 *  doodad-effect) in a random direction — the constant-movement "dance" hazard. */
function stampCrystal(ctx: GenCtx): void {
  const r = ctx.rng.range(20, 34);
  const p = findSpot(ctx, r, true, doodadRule('crystal').spacing ?? 0, true, 'crystal');
  if (p) ctx.doodads.push({
    pos: p, radius: r, kind: 'crystal', rot: ctx.rng.range(0, Math.PI * 2),
    effect: { id: 'crystal_beam', interval: 2.6, cd: ctx.rng.range(0, 2.6), radius: 560, width: 16, chance: 0.7, power: 4 },
  });
}

/** A lava vent: a molten fissure that periodically ERUPTS — launching a VOLLEY of
 *  lava orbs in a ring around its OWN epicenter (the lava_orb doodad-effect, now
 *  count/ringRadius/stagger-driven), like a volcano firing off the vent. */
function stampLavaVent(ctx: GenCtx): void {
  const r = ctx.rng.range(26, 44);
  const p = findSpot(ctx, r, true, doodadRule('lava_vent').spacing ?? 0, true, 'lava_vent');
  if (p) ctx.doodads.push({
    pos: p, radius: r, kind: 'lava_vent', rot: ctx.rng.range(0, Math.PI * 2),
    effect: { id: 'lava_orb', interval: 4.4, cd: ctx.rng.range(0, 4.4), radius: 150,
      count: 6, ringRadius: 150, jitter: 38, stagger: 0.12, blast: 82, chance: 0.7, power: 0 },
  });
}

/** A spore-pod: a bulbous fungal sac that periodically PUFFS a lingering spore cloud
 *  (the spore_puff doodad-effect — a gentle poison cloud, area-denial not a damage volley). */
function stampSporePod(ctx: GenCtx): void {
  const r = ctx.rng.range(18, 30);
  const p = findSpot(ctx, r, true, doodadRule('spore_pod').spacing ?? 0, true, 'spore_pod');
  if (p) ctx.doodads.push({
    pos: p, radius: r, kind: 'spore_pod', rot: ctx.rng.range(0, Math.PI * 2),
    // fx 'sporeburst' (THE EFFECT VOICE): the pop is a cloud being born,
    // never the sky-strike bolt the shared hazard seam used to derive.
    effect: { id: 'spore_puff', interval: 5.0, cd: ctx.rng.range(0, 5.0), radius: 95,
      count: 1, ringRadius: 0, jitter: 0, stagger: 0, blast: 0, chance: 0.6, power: 0,
      fx: 'sporeburst' },
  });
}

/** A SMALL ember vent: a lesser cousin of the lava vent that coughs up a SINGLE orb
 *  (count 1) close by — peppering the ground between full eruptions. Same effect
 *  handler, different data: the volley framework scales from one orb to a crown. */
function stampEmberVent(ctx: GenCtx): void {
  const r = ctx.rng.range(14, 24);
  const p = findSpot(ctx, r, true, doodadRule('ember_vent').spacing ?? 0, true, 'ember_vent');
  if (p) ctx.doodads.push({
    pos: p, radius: r, kind: 'ember_vent', rot: ctx.rng.range(0, Math.PI * 2),
    effect: { id: 'lava_orb', interval: 3.4, cd: ctx.rng.range(0, 3.4), radius: 64,
      count: 1, ringRadius: 56, jitter: 28, stagger: 0, blast: 60, chance: 0.55, power: 0 },
  });
}

/** Is this disc free of the given doodad kinds? (Site suitability.) */
/** No doodad of the listed kinds within reach — the forbidOn ground test
 *  (exported for composables that direct-push dressing: they honor the same
 *  ground gates the scatter does, or genqa's inverse invariant flags them). */
export function areaFreeOf(ctx: GenCtx, p: Vec2, radius: number, kinds: DoodadKind[]): boolean {
  if (!kinds.length || !ctx.doodads.length) return true;
  const g = syncGenSpatialGrid(ctx);
  const arr = ctx.doodads;
  const qr = Math.max(0, radius) + 1e-6;
  const x0 = Math.floor((p.x - qr) / GEN_SPATIAL_CELL);
  const x1 = Math.floor((p.x + qr) / GEN_SPATIAL_CELL);
  const y0 = Math.floor((p.y - qr) / GEN_SPATIAL_CELL);
  const y1 = Math.floor((p.y + qr) / GEN_SPATIAL_CELL);
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const b = g.allBuckets.get(genSpatialKey(cx, cy));
      if (!b) continue;
      for (let i = 0, blen = b.length; i < blen; i++) {
        const d = arr[b[i]];
        if (!kinds.includes(d.kind)) continue;
        const lim = radius + d.radius;
        if (Math.abs(p.x - d.pos.x) > lim || Math.abs(p.y - d.pos.y) > lim) continue;
        if (dist(p, d.pos) < lim) return false;
      }
    }
  }
  return true;
}

/** Is this point inside a reserved structure footprint? Handles both the legacy
 *  circles and the plan-structure rects; honors a stamp's 'reserved' relaxation
 *  (which thereby covers EVERY caller — findSpot, blobs, cliffs, ravines).
 *  Exported for recipe passes that place directly (the settled belt's crop
 *  parcels) — the same gate the scatter runs, never a parallel one. */
export function inReserved(ctx: GenCtx, p: Vec2, radius: number, ownSite?: Vec2): boolean {
  if (ctx.decorationSite && !ctx.decorationSite(p, radius)) return true;
  if (ruleIgnored(ctx, 'reserved')) return false;
  return ctx.reserved.some(r => {
    // A clearing at a named composition site holds the very same point.
    // Footprints belonging to other sites still apply, even at equal coordinates.
    if (ownSite && 'pos' in r && r.pos === ownSite) return false;
    if ('rect' in r) {
      const m = (r.margin ?? 0) + radius;
      return p.x > r.rect.x - m && p.x < r.rect.x + r.rect.w + m
          && p.y > r.rect.y - m && p.y < r.rect.y + r.rect.h + m;
    }
    return dist(p, r.pos) < r.radius + radius;
  });
}

const ENTRY_CLEAR = 220;
const EXIT_CLEAR = 150;
const BORDER = 50;
/** Radius (around each entry/exit) that a CONVEX layout's blocking doodads are
 *  cleared from post-generation, so a scattered solid never walls off a portal. */
const EXIT_CLEAR_CARVE = 95;

/** The BOUNDARY-GATE builder (layoutRecipes registers carveBoundaryGate at
 *  import — the setRouteGuard idiom, so this core never imports a recipe).
 *  generateLayout raises it at every exit whose def.exitBoundaries entry
 *  names a treatment (data/boundaryGates.ts); null (boot order, bare tests)
 *  = plain portals, nothing lost. */
type BoundaryGateBuilder = (ctx: GenCtx, at: Vec2, gateId: string) => void;
let boundaryGateBuilder: BoundaryGateBuilder | null = null;
export function setBoundaryGateBuilder(b: BoundaryGateBuilder): void { boundaryGateBuilder = b; }

/** The EXIT-ROAD builder (layoutRecipes registers carveApproachRoad at
 *  import — the boundary-gate idiom, so this core never imports a recipe).
 *  generateLayout lays a traveled way for every exit whose def.exitRoads
 *  entry carries a spec (a TRANSIENT per-load annotation the World stamps
 *  beside exitBoundaries); null (boot order, bare tests) = plain ground,
 *  nothing lost. */
type ExitRoadBuilder = (ctx: GenCtx, def: ZoneDef, exitIndex: number, spec: ExitRoadSpec) => void;
let exitRoadBuilder: ExitRoadBuilder | null = null;
export function setExitRoadBuilder(b: ExitRoadBuilder): void { exitRoadBuilder = b; }

/** The BIOME-MELD builder (layoutRecipes registers buildBiomeMeld at import —
 *  the boundary-gate idiom, so this core never imports a recipe or the meld
 *  registry). generateLayout grows a band of the NEIGHBOR biome's kit along
 *  every exit edge whose def.exitMelds entry names a meld (a TRANSIENT
 *  per-load annotation the World stamps beside exitBoundaries); null (boot
 *  order, bare tests) = plain edges, nothing lost. */
type MeldBuilder = (ctx: GenCtx, def: ZoneDef, exitIndex: number, meldId: string) => void;
let meldBuilder: MeldBuilder | null = null;
export function setMeldBuilder(b: MeldBuilder): void { meldBuilder = b; }

/** THE HOLLOWS FABRIC — intelligent secrets carved INSIDE the wall mass.
 *  A hollow is a sealed void the layout knows about and the walls don't show:
 *  a POCKET (a small room swallowed whole by solid mass, ringed by more solid
 *  on every side but its doorway) or a PASSAGE (a through-wall corridor
 *  pierced between two open floors, sealed at both ends). The only tell is a
 *  HOLLOW SEAM doodad flush with the wall face — cracked stone that rings
 *  hollow when neared and gives to a blow (BrittleSpec); its pop routes
 *  through World.openHollow, which repaints the recorded rect to ground
 *  (chunk re-bake, LoS, and pathing all ride the grid's own dirty/version
 *  machinery) and runs the hollow's REVEAL (data/hollows.ts — an open
 *  registry: caches, ambushes, mineral veins, a hermit's cold camp, or a
 *  crevice shaft descending one stratum deeper).
 *
 *  Runs LAST — after ensureReachability and ensureDoodadNavigability — so a
 *  pocket can never be carved open by a rescue and its cells can never host
 *  scatter. Grid zones only (a convex cave's walls are its arena border; the
 *  classic secret_wall keeps that beat). The pocket's cells KEEP their native
 *  wall kind — identity is the disguise, whatever the zone builds its walls
 *  from. Deterministic: a fixed-order face scan collects candidates; every
 *  pick, size, and content seed draws from the zone rng. */
function stampHollows(ctx: GenCtx, def: ZoneDef): void {
  const spec = def.hollows;
  const grid = ctx.walk instanceof GridWalkField ? ctx.walk : null;
  if (!spec || !grid || ctx.lite) return;
  const entries = Object.entries(spec.table).filter(([, w]) => w > 0);
  const want = ctx.rng.int(spec.count[0], spec.count[1]);
  if (want <= 0 || !entries.length) return;
  const cs = grid.cell;
  const cols = Math.floor(ctx.arena.w / cs), rows = Math.floor(ctx.arena.h / cs);
  const open = (gx: number, gy: number): boolean =>
    gx >= 0 && gy >= 0 && gx < cols && gy < rows
    && grid.isWalkable((gx + 0.5) * cs, (gy + 0.5) * cs);
  const solid = (gx: number, gy: number): boolean =>
    gx >= 2 && gy >= 2 && gx < cols - 2 && gy < rows - 2 && !open(gx, gy);
  const cellCenter = (gx: number, gy: number): Vec2 => vec((gx + 0.5) * cs, (gy + 0.5) * cs);
  // Candidate FACES: an open cell beside solid mass, scanned in fixed order
  // (determinism), kept off the entry's doorstep.
  const faces: { gx: number; gy: number; dx: number; dy: number }[] = [];
  for (let gy = 2; gy < rows - 2; gy++) {
    for (let gx = 2; gx < cols - 2; gx++) {
      if (!open(gx, gy)) continue;
      if (dist(cellCenter(gx, gy), ctx.entry) < 300) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (solid(gx + dx, gy + dy)) faces.push({ gx, gy, dx, dy });
      }
    }
  }
  if (!faces.length) return;
  const placedRects: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const overlapsPlaced = (x0: number, y0: number, x1: number, y1: number): boolean =>
    placedRects.some(r => x0 <= r.x1 + cs && x1 >= r.x0 - cs && y0 <= r.y1 + cs && y1 >= r.y0 - cs);
  const reservedAt = (gx: number, gy: number): boolean =>
    inReserved(ctx, cellCenter(gx, gy), cs * 0.6);
  let made = 0;
  for (let n = 0; n < want; n++) {
    // Kind first (one weighted draw), geometry second — a passage hunts a
    // pierceable run, a pocket hunts swallowing mass. Best-effort: cramped
    // grids may place fewer than rolled (genqa asserts only what placed).
    const total = entries.reduce((a, [, w]) => a + w, 0);
    let roll = ctx.rng.range(0, total);
    let kind = entries[entries.length - 1][0];
    for (const [id, w] of entries) { roll -= w; if (roll <= 0) { kind = id; break; } }
    const passage = hollowShapeOf(kind) === 'passage';
    for (let attempt = 0; attempt < 28; attempt++) {
      const f = faces[ctx.rng.int(0, faces.length - 1)];
      const fx = f.gx + f.dx, fy = f.gy + f.dy; // the face (seam) cell
      if (passage) {
        // Pierce the wall run: face onward through solid to open floor.
        let k = 0;
        while (k < 9 && solid(fx + f.dx * k, fy + f.dy * k)) k++;
        if (k < 3 || k >= 9) continue;
        if (!open(fx + f.dx * k, fy + f.dy * k)) continue;
        let ok = true;
        for (let i = 0; i < k && ok; i++) if (reservedAt(fx + f.dx * i, fy + f.dy * i)) ok = false;
        if (!ok) continue;
        const bx = fx + f.dx * (k - 1), by = fy + f.dy * (k - 1);
        const x0 = Math.min(fx, bx) * cs, y0 = Math.min(fy, by) * cs;
        const x1 = (Math.max(fx, bx) + 1) * cs, y1 = (Math.max(fy, by) + 1) * cs;
        if (overlapsPlaced(x0, y0, x1, y1)) continue;
        const id = `hollow_${made}`;
        const seamA = cellCenter(fx, fy), seamB = cellCenter(bx, by);
        ctx.doodads.push({ pos: seamA, radius: cs * 0.55, kind: 'hollow_seam', hollow: id, rot: ctx.rng.range(0, Math.PI * 2) });
        ctx.doodads.push({ pos: seamB, radius: cs * 0.55, kind: 'hollow_seam', hollow: id, rot: ctx.rng.range(0, Math.PI * 2) });
        (ctx.hollows ??= []).push({
          id, kind, rect: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
          seams: [seamA, seamB],
          seed: (ctx.rng.int(0, 0x7fffffff) ^ 0x6011) >>> 0,
        });
        placedRects.push({ x0, y0, x1, y1 }); made++; break;
      } else {
        // A pocket room swallowed whole: width ACROSS the doorway's axis,
        // depth INTO the mass, every rim cell (but the doorway) still solid.
        const w = ctx.rng.int(3, 5), dpt = ctx.rng.int(3, 5);
        const half = Math.floor(w / 2);
        const px = (i: number, j: number): number => fx + f.dx * (1 + i) + (f.dy !== 0 ? j : 0);
        const py = (i: number, j: number): number => fy + f.dy * (1 + i) + (f.dx !== 0 ? j : 0);
        let ok = true;
        for (let i = 0; i < dpt && ok; i++) for (let j = -half; j <= half && ok; j++) {
          if (!solid(px(i, j), py(i, j)) || reservedAt(px(i, j), py(i, j))) ok = false;
        }
        // The RING: everything bordering the pocket stays solid except the
        // one doorway cell — the reveal opens ONLY through the seam.
        for (let i = -1; i <= dpt && ok; i++) for (let j = -half - 1; j <= half + 1 && ok; j++) {
          const inPocket = i >= 0 && i < dpt && j >= -half && j <= half;
          if (inPocket) continue;
          if (i === -1 && j === 0) continue; // the doorway (the face cell itself)
          if (open(px(i, j), py(i, j))) ok = false;
        }
        if (!ok) continue;
        let minX = fx, maxX = fx, minY = fy, maxY = fy;
        for (let i = 0; i < dpt; i++) for (let j = -half; j <= half; j++) {
          minX = Math.min(minX, px(i, j)); maxX = Math.max(maxX, px(i, j));
          minY = Math.min(minY, py(i, j)); maxY = Math.max(maxY, py(i, j));
        }
        // The carve rect is the POCKET's exact block; the doorway cell rides
        // the seam list (openHollow carves a cell square at every seam).
        const x0 = (minX + (f.dx === 1 ? 1 : 0)) * cs, y0 = (minY + (f.dy === 1 ? 1 : 0)) * cs;
        const x1 = (maxX + (f.dx === -1 ? 0 : 1)) * cs, y1 = (maxY + (f.dy === -1 ? 0 : 1)) * cs;
        if (overlapsPlaced(x0, y0, x1, y1)) continue;
        const id = `hollow_${made}`;
        const seam = cellCenter(fx, fy);
        ctx.doodads.push({ pos: seam, radius: cs * 0.55, kind: 'hollow_seam', hollow: id, rot: ctx.rng.range(0, Math.PI * 2) });
        (ctx.hollows ??= []).push({
          id, kind, rect: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
          seams: [seam],
          seed: (ctx.rng.int(0, 0x7fffffff) ^ 0x6011) >>> 0,
        });
        placedRects.push({ x0, y0, x1, y1 }); made++; break;
      }
    }
  }
}

/** Regrow a carve grid to a wider span, every cell keeping its kind; new
 *  cells are born 'wall' (byte 0) — the virgin sealing mass dormant annexes
 *  live in. Run-coalesced fillRegion copy; at generation time nothing has
 *  baked against the grid yet, so the dirty ring's overflow costs nothing.
 *  Generators never see the wider grid — their interior math ran classic
 *  before this, which is exactly why the regrow is safe for every recipe. */
function regrowWalkGrid(g: GridWalkField, w: number, h: number): GridWalkField {
  const ng = new GridWalkField(w, h, g.cell);
  const cs = g.cell;
  for (let cy = 0; cy < g.rows; cy++) {
    const wy = cy * cs + cs / 2;
    let run: string | null = null;
    let start = 0;
    for (let cx = 0; cx <= g.cols; cx++) {
      const k = cx < g.cols ? g.regionAt(cx * cs + cs / 2, wy) : null;
      if (k !== run) {
        if (run !== null && run !== 'wall') {
          ng.fillRegion(start * cs + 1, cy * cs + 1, cx * cs - 1, (cy + 1) * cs - 1, run);
        }
        run = k;
        start = cx;
      }
    }
  }
  inheritNativeGridPaintReceipt(g,ng);
  return ng;
}

/** THE ANNEX STAMP (the growing zone — Secrets Movement II; data/annexes.ts).
 *  Runs LAST of all (the stampHollows law: after every rescue/navigability
 *  pass, so nothing scatters a seal open): for every dormant BoundsPiece the
 *  mint rolled onto the def, seat the sealed reveal FACE and record the
 *  carve World.annexReveal repaints when it gives.
 *
 *  GRID zones — the walk grid REGROWS to the generation span first (it never
 *  grows at runtime, so the dormant chain's cells must exist now, born
 *  wall). The chamber is RECORDED, never carved — the seal is the native
 *  wall mass, the hollows doctrine — and an honest dead-end APPROACH
 *  corridor is carved on the host side where no floor already nears the
 *  mouth (the D2 read: a corridor that ends at a suspicious wall). CONVEX
 *  zones — the face doodad alone seats where the piece laps the rim;
 *  bounds admission is the whole reveal.
 *
 *  Ring-0 faces plant as generation doodads; a chain child's face is only
 *  RECORDED here (a doodad standing in dormant space would draw over the
 *  void band) — World.annexReveal plants it when the parent opens.
 *  Best-effort: a face that can find no host floor is skipped and its
 *  piece stays sealed forever — dormant ground admits nothing, so the
 *  failure mode is invisible, never a leak. Annex-less defs return before
 *  any draw (byte-identity by construction). */
function stampAnnexFaces(ctx: GenCtx, def: ZoneDef): void {
  const pieces = def.annexes;
  if (!pieces?.length || ctx.lite || def.boundless) return;
  const cs0 = ctx.walk instanceof GridWalkField ? ctx.walk.cell : 30;
  if (ctx.walk instanceof GridWalkField) {
    const span = gridSpanOf({ w: ctx.arena.w, h: ctx.arena.h, pieces });
    if (span.w > ctx.walk.cols * cs0 || span.h > ctx.walk.rows * cs0) {
      ctx.walk = regrowWalkGrid(ctx.walk, span.w, span.h);
    }
  }
  const g = ctx.walk instanceof GridWalkField ? ctx.walk : null;
  if (ctx.walk && !g) return; // an exotic walk impl: no faces, seals keep
  const cs = g?.cell ?? 30;
  const byId = new Map<string, BoundsPiece>();
  for (const pc of pieces) byId.set(pc.id, pc);
  const chambers = new Map<string, { x: number; y: number; w: number; h: number }>();
  const parentOf = (id: string): BoundsPiece | null => {
    const dot = id.lastIndexOf('.');
    if (dot < 0) return null;
    const d = Number(id.slice(dot + 1));
    const stem = id.slice(0, dot);
    return byId.get(d <= 1 ? stem : `${stem}.${d - 1}`) ?? null;
  };
  for (const pc of pieces) {
    const kd = annexKindDef(pc.kind ?? '');
    if (!kd) continue;
    const parent = parentOf(pc.id);
    if (parent && !chambers.has(parent.id) && g) continue; // parent seatless — chain dies sealed
    const east = (pc.dir ?? 'e') === 'e';
    if (!g) {
      // CONVEX: the face seats mid-lap on the piece's host seam, inside the
      // active silhouette; the furnish rect is the piece box, inset.
      const face = east
        ? vec(pc.x + ANNEX_CFG.lap * 0.55, pc.y + pc.h / 2)
        : vec(pc.x + pc.w / 2, pc.y + ANNEX_CFG.lap * 0.55);
      const inset = 40;
      const rect = { x: pc.x + inset, y: pc.y + inset, w: Math.max(1, pc.w - inset * 2), h: Math.max(1, pc.h - inset * 2) };
      (ctx.annexes ??= []).push({ piece: pc.id, kind: pc.kind!, face, rect });
      if (!parent) {
        ctx.doodads.push({ pos: face, radius: cs * 0.62, kind: kd.face, annex: pc.id, rot: ctx.rng.range(0, Math.PI * 2) });
      }
      continue;
    }
    // GRID: host edge = where the sealing band begins (the base box's rim
    // for ring-0; the parent's box rim for children). The chamber sits one
    // sealing cell beyond it, one wall-ring cell inside the piece's far
    // side, cross-axis inset one cell — RECORDED, never carved.
    const hostEdge = parent
      ? (east ? parent.x + parent.w : parent.y + parent.h)
      : (east ? ctx.arena.w : ctx.arena.h);
    const chx = east ? hostEdge + cs : Math.max(0, pc.x) + cs;
    const chy = east ? Math.max(0, pc.y) + cs : hostEdge + cs;
    const ch = { x: chx, y: chy, w: pc.x + pc.w - cs - chx, h: pc.y + pc.h - cs - chy };
    if (ch.w < cs * 2 || ch.h < cs * 2) continue; // too small to be a room
    // The mouth's cross-axis seat: a child centers on its overlap with the
    // parent's chamber; ring-0 hunts the nearest standing host floor row by
    // row (fixed scan order — deterministic, zero draws).
    const mouthHalf = (ANNEX_CFG.mouthCells * cs) / 2;
    const crossLo = (east ? ch.y : ch.x) + mouthHalf;
    const crossHi = (east ? ch.y + ch.h : ch.x + ch.w) - mouthHalf;
    let seat: { at: number; from: number } | null = null;
    if (parent) {
      const pch = chambers.get(parent.id)!;
      const lo = Math.max(crossLo - mouthHalf, east ? pch.y : pch.x);
      const hi = Math.min(crossHi + mouthHalf, east ? pch.y + pch.h : pch.x + pch.w);
      if (hi - lo >= mouthHalf * 2) {
        seat = {
          at: Math.min(Math.max((lo + hi) / 2, crossLo), crossHi),
          from: east ? pch.x + pch.w - cs : pch.y + pch.h - cs, // one cell into the parent chamber
        };
      }
    } else {
      const mid = (crossLo + crossHi) / 2;
      const rows: number[] = [mid];
      for (let k = 1; k <= 4; k++) rows.push(mid + k * cs, mid - k * cs);
      const maxScan = 20; // approach-hunt reach in cells (a dial, one blessing unit)
      let best: { at: number; floor: number; distC: number } | null = null;
      for (const at of rows) {
        if (at < crossLo || at > crossHi) continue;
        for (let i = 1; i <= maxScan; i++) {
          const along = hostEdge - cs * (i + 0.5);
          if (along < cs) break;
          if (g.isWalkable(east ? along : at, east ? at : along)) {
            if (!best || i < best.distC) best = { at, floor: hostEdge - cs * i, distC: i };
            break;
          }
        }
        if (best && best.distC <= 2) break; // adjacent floor — take it
      }
      if (best) {
        seat = { at: best.at, from: best.floor };
        // The approach: an honest dead-end corridor carved from the found
        // floor to one cell short of the host edge — the seal band is never
        // pierced at generation (the reveal's mouth carve opens it).
        if (best.distC > 2) {
          const a0 = best.floor + 1, a1 = hostEdge - cs - 1;
          if (east) g.fillRegion(a0, best.at - mouthHalf + 1, a1, best.at + mouthHalf - 1, 'ground');
          else g.fillRegion(best.at - mouthHalf + 1, a0, best.at + mouthHalf - 1, a1, 'ground');
        }
      }
    }
    if (!seat) continue; // no host floor in reach: sealed forever, never a leak
    // The mouth run: host floor through the seal, one cell INTO the chamber.
    const m1 = (east ? ch.x : ch.y) + cs;
    const mouth = east
      ? { x: seat.from, y: seat.at - mouthHalf, w: m1 - seat.from, h: mouthHalf * 2 }
      : { x: seat.at - mouthHalf, y: seat.from, w: mouthHalf * 2, h: m1 - seat.from };
    // The face: astride the seal's host-side surface, proud into the
    // corridor's (or parent chamber's) dead end — visible, strikeable,
    // leanable, and gone the moment it gives.
    const faceAlong = hostEdge - cs * 0.4;
    const face = east ? vec(faceAlong, seat.at) : vec(seat.at, faceAlong);
    chambers.set(pc.id, ch);
    (ctx.annexes ??= []).push({
      piece: pc.id, kind: pc.kind!, face,
      carve: [{ x: ch.x, y: ch.y, w: ch.w, h: ch.h }, mouth],
      rect: { x: ch.x, y: ch.y, w: ch.w, h: ch.h },
    });
    if (!parent) {
      ctx.doodads.push({ pos: face, radius: cs * 0.62, kind: kd.face, annex: pc.id, rot: ctx.rng.range(0, Math.PI * 2) });
    }
  }
}

/** Generate a zone's terrain from its layout spec. */
export function generateLayout(
  def: ZoneDef, arena: { w: number; h: number },
  rng: Rng, entry: Vec2, exits: Vec2[],
  // EXTRA fixtures a live system injects for THIS load only (crusade works
  // matching the tier held at entry) — same pipeline as authored fixtures
  // (plan walls carve the grid, doors/slots/breakables live, footprints
  // reserve), never mutating the def. Omitted everywhere else = byte-identical.
  extraFixtures?: { structure: string; x: number; y: number }[],
  // LITE (GenCtx.lite): the understory's aerial pass — geometry only.
  opts?: { lite?: boolean },
): GeneratedLayout {
  const ctx: GenCtx = {
    rng,
    // THE RIM PLUMB: the def's shape rides ctx.arena so placement passes can
    // ask insideBounds (the rim law). World callers already pass a full
    // Bounds; headless callers' bare {w,h} normalizes to rect.
    arena: {
      w: arena.w, h: arena.h,
      shape: def.shape ?? (arena as { shape?: ZoneShape }).shape ?? 'rect',
      ...(def.boundless ? { boundless: true } : {}),
    },
    entry, exits, level: def.level, seed: def.seed, zoneId: def.id, geo: def.geo,
    doodads: [], pois: [], camps: [], breakables: [], npcs: [],
    garrisons: [], caveSeeds: [], reserved: [],
    lite: opts?.lite,
    aquatic: def.aquatic,
    overgrowth: overgrowthOf(def),
  };
  try {
  nativeStructureGeneration(ctx);
  // THE BLEND FIELD (engine/blend.ts): compiled ONCE per generation from the
  // def's resolved blend — findSpot's dither gate and the 'blend' WHERE field
  // both sample it. Pure math off (arena, seed): zero rng, zero cost when
  // absent, byte-identical replay on revisits and co-op clients.
  if (def.blend) ctx.blendField = compileBlendField(def.blend.field, arena, def.seed ?? 0);
  const allFixtures = [...(def.fixtures ?? []), ...(extraFixtures ?? [])];
  const fixturePlacements:NonNullable<GeneratedLayout["fixturePlacements"]>=[];
  // LEGACY FIXTURES first (common to EVERY layout): hand-placed structures at
  // exact zone coordinates (the town's smithy stands where the town says it
  // stands). They reserve their footprints, so whatever layout generator runs
  // flows around them.
  for (const f of allFixtures) {
    const s = STRUCTURES[f.structure];
    if (s && !s.plan && !s.generator) placeStructure(ctx, s, vec(f.x, f.y));
  }
  // COMPOSITION PLANS (whole-zone planning): the zone's picked bundles resolve
  // their shared sites and stamp their PRE entries before the base layout, so
  // the negative space they promise suppresses the scatter that follows. Zones
  // without composition rolls draw nothing here (byte-identical). LITE skips
  // planning wholesale (an aerial can't see a gallows court through the haze).
  const compositions = ctx.lite ? [] : planCompositions(ctx, def);
  // Dispatch to the zone's layout generator (default 'plains' = byte-identical).
  const gen = LAYOUT_GENERATORS[def.layoutType ?? 'plains'] ?? plainsLayout;
  gen(ctx, def);
  // THE ANCHOR SNAP: a composition site declaring siteWalk steps onto the walk
  // field the generator just painted (an open-sky country's court has to land
  // ON an isle, not between them). Pure reads, zero rng — a zone that declared
  // none finds nothing to move.
  snapWalkSites(ctx, compositions);
  // BOUNDARY GATES: exits crossing an ENCLAVE biome's boundary wear its
  // monumental gate (data/boundaryGates.ts) — raised for EVERY layout family.
  // The annotation rides the def (stamped per-load by the World off the same
  // heat-map prediction the portal labels use). After the base layout so the
  // façade carves into the final terrain; before landmark/structure rolls so
  // they honor its reservation. Zones without annotations draw nothing.
  if (boundaryGateBuilder && def.exitBoundaries && !ctx.lite) {
    for (let i = 0; i < ctx.exits.length && i < def.exitBoundaries.length; i++) {
      const b = def.exitBoundaries[i];
      if (b) boundaryGateBuilder(ctx, ctx.exits[i], b);
    }
  }
  // EXIT ROADS: exits annotated with a TRAVELED-WAY spec (def.exitRoads —
  // stamped per-load beside exitBoundaries; the Holdfast's kept gravel road
  // is the first rider) get a worn way carved from a source portal to their
  // mouth. After the gates, so a road can END at a façade's throat instead
  // of under its walls; before the landmark/structure rolls, so they honor
  // its artery reservation. Zones without annotations draw nothing.
  if (exitRoadBuilder && def.exitRoads && !ctx.lite) {
    for (let i = 0; i < ctx.exits.length && i < def.exitRoads.length; i++) {
      const r = def.exitRoads[i];
      if (r) exitRoadBuilder(ctx, def, i, r);
    }
  }
  // BIOME MELDS: exits facing a DIFFERENT biome wear that neighbor's edge
  // dressing (def.exitMelds — stamped per-load beside exitBoundaries off the
  // same heat-map prediction seam): a band of the foreign kit growing along
  // this zone's edge, so "there really is a jungle past that treeline" reads
  // in the TERRAIN before the crossing. After gates + roads (the growth
  // dresses around them); before landmarks/structures/fuse (pours and
  // reservations act on it like any other scatter). Zones without
  // annotations draw nothing — and the builder itself draws from a
  // DEDICATED rng, so annotation presence never shifts this stream.
  if (meldBuilder && def.exitMelds && !ctx.lite) {
    for (let i = 0; i < ctx.exits.length && i < def.exitMelds.length; i++) {
      const m = def.exitMelds[i];
      if (m) meldBuilder(ctx, def, i, m);
    }
  }
  // PLAN fixtures raise AFTER the layout: a grid generator REPLACES ctx.walk,
  // which would wipe a plan fixture's painted walls into ghost geometry (roofs
  // over open rock, unenforced ramparts) if it painted first. Placing here, the
  // fixture carves into whatever grid the layout built (or ensures one).
  const placeFixtures=(start:number,end:number):void=>{for(let fixtureIndex=start;fixtureIndex<end;fixtureIndex++){
    const f=allFixtures[fixtureIndex],s=STRUCTURES[f.structure];
    if(s&&(s.plan||s.generator)){
      const placed=placeStructurePlan(ctx,s,vec(f.x,f.y));
      if(placed){const expected=plannedRect(vec(f.x,f.y),placed.rect.w,placed.rect.h);fixturePlacements.push({fixtureIndex,structureId:placed.id,requested:vec(f.x,f.y),center:vec(placed.rect.x+placed.rect.w/2,placed.rect.y+placed.rect.h/2),rect:{...placed.rect},reseated:expected.x!==placed.rect.x||expected.y!==placed.rect.y});}
    }
  }};
  placeFixtures(0,allFixtures.length);
  // LANDMARK ROLLS first (they're TERRAIN — the ground-before-solids
  // convention: a structure sites around a lake, never under it), then
  // STRUCTURE ROLLS — both the zone's data-declared chances (merged from
  // tileset + biome at mint, or authored on the def). Rolled HERE, after the
  // layout dispatch, so they are layout-agnostic (a field zone and a plains
  // zone roll alike) and draw rng only when the data exists (byte-identity
  // for every zone without rolls).
  for (const roll of ctx.lite ? [] : def.landmarks ?? []) {
    if (!ctx.rng.chance(roll.chance)) continue;
    const n = roll.count ? ctx.rng.int(roll.count[0], roll.count[1]) : 1;
    for (let i = 0; i < n; i++) stamp(ctx, { kind: 'landmark', landmark: roll.landmark, count: [1, 1] });
  }
  let structureRollIndex = 0;
  for (const roll of ctx.lite ? [] : def.structures ?? []) {
    const index = structureRollIndex++, before = nativeStructureCursor(ctx);
    if (!ctx.rng.chance(roll.chance)) {
      const prior = nativeStructureRoll(ctx, 'structures', index, roll.structure, before, false, 0);
      endNativeStructureRoll(ctx, prior);
      continue;
    }
    const n = roll.count ? ctx.rng.int(roll.count[0], roll.count[1]) : 1;
    const prior = nativeStructureRoll(ctx, 'structures', index, roll.structure, before, true, n);
    try { for (let i = 0; i < n; i++) stamp(ctx, { kind: 'structure', structure: roll.structure, count: [1, 1] }); }
    finally { endNativeStructureRoll(ctx, prior); }
  }
  // COMPOSITION POST entries: after the base layout + landmark/structure rolls
  // so their shore bands measure EVERY liquid (authored and landmark-poured)
  // and their pieces route around every reservation. Before the fuse/splice/
  // reachability tail — the finalizers act on the complete geometry.
  runCompositionPost(ctx, compositions);
  // THE FUSE: near-touching poured ground bodies (same kind + flags) merge
  // into one contiguous body — the parity pass over every placement system
  // (stamps, landmarks, clusters, fx layers). Draw-free; runs before the
  // portal splice + reachability guards so they act on the final geometry.
  fuseGroundBodies(ctx);
  // THE TRAP PASS on recorded geometry (layoutParams.trapworks): a recipe that
  // captured its room/corridor truth (ctx.trapGeo — the surface rooms maze)
  // meets the interior trap pass HERE, on the finished grid (a plan structure
  // carved after the layout splits a stretch honestly) and BEFORE the clearway
  // sweep (grooves take their right-of-way). The interior generators invoke it
  // in-recipe instead and never set trapGeo — no double-lay; dial-less zones
  // draw nothing.
  if (ctx.trapGeo && !ctx.lite) {
    const trapSpec = layoutParam<TrapGenSpec | undefined>(def, 'trapworks', undefined);
    if (trapSpec) {
      if (TRAP_PASS) TRAP_PASS(ctx, trapSpec, ctx.trapGeo);
      else console.warn(`[trapworks] '${def.id}' authors layoutParams.trapworks but no trap pass is registered — the dial is dead`);
    }
  }
  // THE BOULDER CHUTES (layoutParams.boulderChutes): probed off the finished
  // walkable truth, BEFORE the clearway sweep so each runway immediately
  // holds its right-of-way — the gauntlet can never be plugged by scatter.
  layBoulderChutes(ctx, def);
  // THE UNDER-TIER LANES (layoutParams.underTier — engine/tiers.ts): a zone
  // that dials a registered lane sinks its covered story HERE, on the
  // finished walkable truth (any recipe, no recipe edits), before the
  // sweeps so they judge the final ground.
  if (!ctx.lite && layoutParam<string | undefined>(def, 'underTier', undefined) !== undefined) {
    if (UNDER_TIER_PASS) UNDER_TIER_PASS(ctx, def);
    else console.warn(`[tiers] '${def.id}' authors layoutParams.underTier but no under-tier pass is registered — the dial is dead`);
  }
  // THE WAYSIDE DRESS (layoutParams.wayside): kerb flora and waymarkers
  // seated BESIDE every live way laid above — the coherence fabric's beside
  // lane. After the chutes/under-tier so its gates judge the final ground
  // (a chute groove refuses dress like any live way), before the sweeps so
  // the invariants audit the dress like any scatter. Absent = zero work;
  // present = a DEDICATED rng (the meld idiom), so the pass only APPENDS —
  // no existing fixture or seeded pick ever shifts.
  layWaysideDress(ctx, def);
  // THE CLEARWAY CONTRACT, GLOBALLY: traveled ways collect their right-of-way
  // after every placement system has spoken — ways yield to molten/void
  // ground, deck the soft wet ground they cross (ford the true bodies), and
  // clear un-waived blockers off their live stretches. Order-independent for
  // the same reason as the forbidOn sweep below; runs FIRST so the forbidOn
  // pass judges the final ground truth.
  sweepClearways(ctx);
  // FORBIDON WINS, GLOBALLY: findSpot gates a solid against the ground that
  // EXISTS when it stamps — but landmarks, cluster pieces, melds and post
  // compositions keep pouring ground afterwards (an oasis under a scattered
  // fulgurite). One order-independent inverse pass at the end: any solid
  // overlapping a ground doodad its rule forbids is spliced — terrain wins,
  // whoever poured it, whenever. Bucketed so a big zone stays O(n).
  sweepForbiddenGround(ctx);
  // REACHABILITY GUARD: a CONVEX layout (no walk grid) scatters its solids without
  // exit awareness, so a rock / cliff / wall can land ON a portal and wall it off —
  // the player then can't reach the exit (seen on crusade-minted + wall-heavy zones).
  // Walk-grid layouts already carve a ground disc at every exit; the convex
  // equivalent is to CLEAR blocking doodads from a disc around each entry/exit, so
  // every portal stays reachable. (No-op for grid layouts — they set ctx.walk —
  // EXCEPT when the grid was lazily ensured by a plan structure: the scatter that
  // ran before it existed was never exit-aware, so the splice still applies.)
  if (!ctx.walk || ctx.gridEnsured) {
    const pts = [ctx.entry, ...ctx.exits];
    // Only clear GENERATED scatter — and the exemption set mirrors genqa's
    // portal invariant EXACTLY (the splice is the mechanism, the harness
    // asserts the promise): `keep` (the portalClear-waiver tag — THE opt-in
    // for authored near-portal pieces), doors (openable, never a seal), and
    // plan-structure rects (their walls are the point, and a fixture answers
    // to its own siting probes). A bare Reservation is deliberately NOT
    // exempt: it promises that LATER stamps route around the footprint, never
    // that whatever already stood inside is authored — recipe scatter a
    // site/clearing reservation lands on top of walls off a portal exactly as
    // hard as bare scatter, so it is carved all the same
    // (balance/probe_portal_contract.ts pins the alignment).
    for (let i = ctx.doodads.length - 1; i >= 0; i--) {
      const d = ctx.doodads[i];
      if (blocksMovement(d) && !d.keep && d.kind !== 'door' && !inStructureRect(ctx, d)
        && pts.some(p => dist(p, d.pos) < EXIT_CLEAR_CARVE + d.radius)) {
        // seedPaired kinds ride an index-zip with a parallel gen list (the
        // cave_entrance ↔ caveSeeds contract every other splice site keeps).
        // No seedPaired kind blocks movement today, so this is the same
        // defensive guard the sibling splices carry — not a live path.
        if (doodadRule(d.kind).seedPaired) {
          const ordinal = ctx.doodads.slice(0, i).filter(x => doodadRule(x.kind).seedPaired).length;
          ctx.caveSeeds.splice(ordinal, 1);
        }
        ctx.doodads.splice(i, 1);
      }
    }
  }
  // GROUND-REQUIRED SWEEP (DoodadRule.voidOk): whatever path placed it —
  // recipe push, cluster, formation, composition, legend layer — nothing
  // without the opt-out stands over a VOID-LIKE cell (open sky, a chasm).
  // The placement-time gates (findSpot/cellGuarded/structure probes) catch
  // what they can see; this outcome-side splice catches every OTHER path,
  // present and future, so the genqa invariant holds by construction.
  // Authored keeps and reserved fixture geometry are exempt — a fixture
  // answers to its own siting probes.
  if (ctx.walk) {
    for (let i = ctx.doodads.length - 1; i >= 0; i--) {
      const d = ctx.doodads[i];
      if (d.keep || doodadRule(d.kind).voidOk || inReserved(ctx, d.pos, d.radius)) continue;
      if (!overVoid(ctx, d.pos.x, d.pos.y)) continue;
      if (doodadRule(d.kind).seedPaired) {
        const ordinal = ctx.doodads.slice(0, i).filter(x => doodadRule(x.kind).seedPaired).length;
        ctx.caveSeeds.splice(ordinal, 1);
      }
      ctx.doodads.splice(i, 1);
    }
  }
  // NO WAY ON (ZoneDef.noDeeper — pit-dropped hollows): the pocket refuses
  // to grow new doors. Any sidezone ENTRANCE a face, variant, composition,
  // structure plan or landmark managed to place is stripped HERE — the one
  // chokepoint every placement path flows through (mintCave already filters
  // the authored rows, the deeper roll, the breach and the descending
  // hollows; this catches strays so future content obeys for free). Draw-
  // free: the placements already drew — same def, same rng, same strip.
  // Seed-PAIRED kinds (cave_entrance) splice their zip entry in lockstep,
  // exactly like the void sweep above.
  if (def.noDeeper) {
    for (let i = ctx.doodads.length - 1; i >= 0; i--) {
      const d = ctx.doodads[i];
      if (!isSidezoneEntranceKind(d.kind)) continue;
      if (doodadRule(d.kind).seedPaired) {
        const ordinal = ctx.doodads.slice(0, i).filter(x => doodadRule(x.kind).seedPaired).length;
        ctx.caveSeeds.splice(ordinal, 1);
      }
      ctx.doodads.splice(i, 1);
    }
  }
  // THE UNIVERSAL REACHABILITY INVARIANT: an entrance or exit that is not
  // accessible is neither an entrance nor an exit; an objective set-piece the
  // player cannot walk to may as well not exist. Draw-free (no rng), no-op
  // when everything already connects — the belt-and-suspenders every layout,
  // structure, and landmark composition inherits for free.
  // THE CAVE LADDER'S GUARANTEE: a cave that ROLLED a deeper mouth (mintCave's
  // seeded chance appends the stamp) MUST hold one — a cramped grid can
  // exhaust the stamp's placement tries. Force it deterministically — the
  // walkable point FARTHEST from the entry (draw-free: pure geometry, no rng)
  // — so a rolled way down always exists. A cave whose roll came up empty has
  // no stamp and gets no force (the rarity IS the roll). Runs BEFORE the
  // reachability invariant and joins its required points, so a mouth in a
  // sealed pocket gets carved to. The paired seed derives from the zone seed
  // (lockstep append with the seeds list).
  // A purchased POCKET (ZoneDef.pocket) shares the guarantee: its guardian's
  // PocketSpec floors a cave row into the layout as a PROMISE ("something
  // under the camp worth the digging") — but a bespoke generator that never
  // walks def.layout (the field expanse) would silently drop it. Same force,
  // same seed zip, same reachability join.
  // (Boundless zones — the Descent's streamed abyss — are exempt: their layout
  // deliberately hosts no deeper mouth, and a mouth in the starter patch would
  // splice the Underworld ladder into a mode built around resurfacing.)
  // (noDeeper pockets are exempt by definition — their mint filtered every
  // 'cave' row, and the strip above owns the stray case.)
  if ((def.caveDepth || def.pocket) && !def.breach && !def.boundless && !def.noDeeper
    && def.layout.some(s => s.kind === 'cave')
    && !ctx.doodads.some(d => d.kind === 'cave_entrance')) {
    let best: Vec2 | null = null;
    let bd = -1;
    const step = 60;
    for (let y = BORDER + 30; y < arena.h - BORDER; y += step) {
      for (let x = BORDER + 30; x < arena.w - BORDER; x += step) {
        if (ctx.walk && !ctx.walk.isWalkable(x, y)) continue;
        if (inReserved(ctx, vec(x, y), 20)) continue;
        // Reject ALL movement blockers — lava/chasm blobs are 'inert', not
        // 'solid', but a mouth inside one is just as unreachable.
        if (ctx.doodads.some(d => doodadRule(d.kind).blocksMove && dist(vec(x, y), d.pos) < 30 + d.radius)) continue;
        const d = dist(vec(x, y), ctx.entry);
        if (d > bd) { bd = d; best = vec(x, y); }
      }
    }
    if (best) {
      ctx.doodads.push({ pos: best, radius: 22, kind: 'cave_entrance' });
      ctx.caveSeeds.push(((def.seed ?? 1) ^ 0x9e3779b9) >>> 0);
      (ctx.mustReach ??= []).push(best);
    }
  }
  // Place only on free ground before the ordinary connectivity repair runs.
  // An obstructed or culled second seat makes a free end, never a phantom wall.
  const ironPairs: [Doodad, Doodad][] = [];
  let ironIndex = 0;
  for (const d of ctx.doodads) {
    if (d.kind !== 'hell_chain' || d.gone || d.tier) continue;
    if ((ironIndex++ + Math.floor(d.pos.y / 300)) % 2) continue;
    const radius = d.radius * .84;
    for (let j = 0; j < 6; j++) {
      const a = (d.rot ?? 0) + j * 2.4;
      const p = vec(d.pos.x + Math.cos(a) * radius * 7.5, d.pos.y + Math.sin(a) * radius * 5.6);
      if (!insideBounds(p,radius,boundsOf(ctx.arena)) || !clearOf(ctx,p,radius,true)
          || inReserved(ctx,p,radius) || onClearway(ctx,p,radius)
          || ctx.walk && !ctx.walk.isWalkable(p.x,p.y)
          || ctx.decorationSite && !ctx.decorationSite(p,radius)
          || !areaFreeOf(ctx,p,radius,['water','deep_water','swamp','bog','lava','chasm','road','bridge'])
          || ctx.pois.some(q => dist(p,q) < radius + 40)
          || ctx.doodads.some(q => dist(p,q.pos) < radius+q.radius+9 &&
            (isSolid(q.kind) || doodadRule(q.kind).blocksMove || doodadRule(q.kind).overlap === 'trigger'))) continue;
      const pin: Doodad = {kind:'hell_chain_pin',pos:p,radius};
      ctx.doodads.push(pin);
      ironPairs.push([d,pin]);
      break;
    }
  }
  ensureReachability(ctx);
  ensureDoodadNavigability(ctx);
  for (const [d,pin] of ironPairs) {
    const i=ctx.doodads.indexOf(pin);
    if (i < 0) continue;
    if (ctx.doodads.includes(d)) d.chainEnd = pin.pos;
    else ctx.doodads.splice(i,1);
  }
  // SECRET HOLLOWS last of all (the hollows fabric): carved after every
  // rescue and navigability pass, so a pocket stays sealed and unscattered.
  stampHollows(ctx, def);
  // SEALED ANNEX FACES after even the hollows (the growing zone): the walk
  // grid regrows to the generation span and every dormant piece gets its
  // face seated + carve recorded — nothing later may scatter a seal open.
  stampAnnexFaces(ctx, def);
  // THE STOREY STACK (engine/storeys.ts): a plan structure raised a floor
  // above — the zone declares the story so the tier fabric's every door
  // opens (the mover's swap, the per-story fields, the veils). An INTERIOR
  // stack: open exposure (the storey layer culls per building), the map
  // stays silent, no ambient pack seats upstairs. A recipe that already
  // stamped its own country keeps it (its levels stand at or above one).
  if (ctx.storeyLevels && !def.tiers) {
    def.tiers = { kind: 'over', exposure: 'open', levels: ctx.storeyLevels, packSplit: 0, interior: true };
  }
  verifyRequiredStructures(ctx, def);
  nativeStructureReturned(ctx);
  return {
    ...(fixturePlacements.length ? {fixturePlacements} : {}),
    doodads: ctx.doodads, pois: ctx.pois, camps: ctx.camps,
    breakables: ctx.breakables, npcs: ctx.npcs,
    garrisons: ctx.garrisons, caveSeeds: ctx.caveSeeds,
    walk: ctx.walk, airPockets: ctx.airPockets,
    structures: ctx.structures,
    folk: ctx.folk,
    spawnAt: ctx.spawnAt,
    pockets: ctx.pockets,
    landmarkSpawns: ctx.landmarkSpawns,
    hollows: ctx.hollows,
    annexes: ctx.annexes,
    tracks: ctx.tracks,
    trapworks: ctx.trapworks,
    authoredVents: ctx.authoredVents,
    bossSeat: ctx.bossSeat,
    localeReport: ctx.localeReport,
  };
  } finally {
    closeRecipeGround(ctx);
    closeRequiredStructures(ctx);
  }
}

/** The universal invariant's engine (grid zones; convex zones stay guaranteed
 *  by the portal-clear splice + their connected-by-construction floors):
 *  every exit, POI, camp, garrison post, door APRON (open-doors topology), and
 *  declared mustReach point must share the entry's component. A stranded point
 *  gets a corridor carved to the nearest reachable ground along the best of 8
 *  bearings — never through a structure's reserved rect (a rescue that
 *  breaches a castle wall would be a worse defect than the one it fixes).
 *  Points inside a declared POCKET are exempt: unreachable-on-foot is their
 *  feature (jump/blink islands). */
function ensureReachability(ctx: GenCtx): void {
  const grid = ctx.walk;
  if (!(grid instanceof GridWalkField)) return;
  const inPocket = (p: Vec2): boolean =>
    (ctx.pockets ?? []).some(k => dist(p, vec(k.x, k.y)) <= k.r);
  // Open-doors topology: door cells pass for the check, then RESTORED to
  // whatever they held before (not blanket-resealed to rampart: plan
  // structures seal their door cells, but the interior generators leave
  // theirs GROUND — the doodad does the blocking so spawns/pathing see the
  // open topology — and a forced reseal would wall the dungeon at every
  // rolled door).
  const doorRects: { x: number; y: number; w: number; h: number }[] = [];
  for (const st of ctx.structures ?? []) {
    for (const pd of st.doors) if (pd.door.cells) doorRects.push(pd.door.cells);
  }
  const cs = grid.cellSize ?? 30;
  const priorCells: { x: number; y: number; kind: string }[] = [];
  for (const c of doorRects) {
    for (let y = c.y + cs / 2; y < c.y + c.h; y += cs) {
      for (let x = c.x + cs / 2; x < c.x + c.w; x += cs) {
        priorCells.push({ x, y, kind: grid.regionAt(x, y) });
      }
    }
  }
  withoutNativeGridPaintReceipt(()=>{for (const c of doorRects) grid.fillRegion(c.x, c.y, c.x + c.w - 0.01, c.y + c.h - 0.01, 'ground');});

  const required: Vec2[] = [
    ...ctx.exits,
    ...ctx.pois,
    ...ctx.camps,
    ...ctx.garrisons.map(g => g.pos),
    ...(ctx.mustReach ?? []),
  ];
  for (const st of ctx.structures ?? []) {
    for (const pd of st.doors) {
      required.push(vec(
        pd.pos.x + pd.normal.x * st.cellSize * APRON_CELLS,
        pd.pos.y + pd.normal.y * st.cellSize * APRON_CELLS));
    }
  }

  // The carve swath is halfW≈36 and fillRegion is intersect-inclusive — the
  // no-breach test must hold for the SWATH, not just the ray line, so the
  // structure rects are checked with a swath-wide margin.
  const CARVE_MARGIN = ((grid.cellSize ?? 30) * 1.2) + (grid.cellSize ?? 30);
  const insideStructure = (x: number, y: number): boolean =>
    (ctx.structures ?? []).some(st =>
      x > st.rect.x - CARVE_MARGIN && x < st.rect.x + st.rect.w + CARVE_MARGIN
      && y > st.rect.y - CARVE_MARGIN && y < st.rect.y + st.rect.h + CARVE_MARGIN);

  for (const p of required) {
    if (inPocket(p)) continue;
    if (!grid.reachable) break;
    // Snap the required point to its nearest walkable cell first (a POI's
    // center may sit on a decorative rim); still unreachable = act. If the
    // snap itself lands in a POCKET, the point belongs to the jump-only
    // feature — never carve a land bridge to it.
    const q = grid.isWalkable(p.x, p.y) ? p : grid.snapToWalkable(vec(p.x, p.y));
    if (inPocket(q)) continue;
    if (grid.reachable(ctx.entry, q)) continue;
    // 8-bearing ray march: find the SHORTEST ray to reachable ground that
    // never crosses a structure rect NOR a pocket (a rescue causeway across a
    // void gulf would foot-bridge the blink-only islands); carve that corridor.
    let bestPts: Vec2[] | null = null;
    let bestLen = Infinity;
    for (let b = 0; b < 8; b++) {
      const ang = (b / 8) * Math.PI * 2;
      const step = grid.cellSize ?? 30;
      for (let d = step; d <= Math.max(ctx.arena.w, ctx.arena.h) * 0.6; d += step) {
        const x = q.x + Math.cos(ang) * d, y = q.y + Math.sin(ang) * d;
        if (x < 0 || y < 0 || x > ctx.arena.w || y > ctx.arena.h) break;
        if (insideStructure(x, y)) break; // never breach a castle to rescue a POI
        if (inPocket(vec(x, y))) break;   // never bridge a jump-only pocket
        if (grid.isWalkable(x, y) && grid.reachable(ctx.entry, vec(x, y))) {
          if (d < bestLen) { bestLen = d; bestPts = [vec(q.x, q.y), vec(x, y)]; }
          break;
        }
      }
    }
    if (bestPts) {
      grid.carveCorridor(bestPts[0].x, bestPts[0].y, bestPts[1].x, bestPts[1].y, (grid.cellSize ?? 30) * 1.2);
    } else {
      console.warn(`[levelgen] reachability: point ${Math.round(p.x)},${Math.round(p.y)} unrescuable (no clear bearing) — check the layout recipe`);
    }
  }

  // Restore the door cells to their pre-check kinds (a plan structure's seal
  // comes back rampart; an interior door's floor stays floor).
  withoutNativeGridPaintReceipt(()=>{for (const pc of priorCells) grid.fillRegion(pc.x - 1, pc.y - 1, pc.x + 1, pc.y + 1, pc.kind);});
}

/** A flat int deque (head/tail window over a growable Int32Array) with the
 *  exact shift/unshift/push semantics of the JS-array deque it replaced —
 *  without Array.prototype.shift's O(n) slide. The navigability belt runs
 *  one 0-1 BFS per required point over the whole cell lattice; the slide
 *  made that quadratic per point. Same op order in = same pop order out. */
class NavRing {
  private buf: Int32Array;
  private head = 0;
  private tail = 0;
  constructor(cap: number) {
    this.buf = new Int32Array(Math.max(16, cap));
    this.reset();
  }
  get size(): number { return this.tail - this.head; }
  reset(): void { this.head = this.tail = this.buf.length >> 1; }
  pushBack(v: number): void {
    if (this.tail === this.buf.length) this.grow();
    this.buf[this.tail++] = v;
  }
  pushFront(v: number): void {
    if (this.head === 0) this.grow();
    this.buf[--this.head] = v;
  }
  popFront(): number { return this.buf[this.head++]; }
  private grow(): void {
    const next = new Int32Array(this.buf.length * 2);
    const n = this.tail - this.head;
    const off = (next.length - n) >> 1;
    next.set(this.buf.subarray(this.head, this.tail), off);
    this.buf = next;
    this.head = off;
    this.tail = off + n;
  }
}

/** SOLIDS NEVER SEAL — the doodad-aware belt over ensureReachability's grid
 *  suspenders. The walk grid guarantees carved connectivity, but scattered
 *  SOLID doodads (boulders, trunks, palisade posts) live OFF the grid — a
 *  ring of them can still corral an exit, a POI, or a door apron. Rasterize:
 *  grid walls HARD (doors counted open, per the open-doors topology), body
 *  discs of movement-blocking scatter SOFT (authored keeps / reserved
 *  footprints / doors HARD — never remove a castle to rescue a footpath),
 *  then 0-1 BFS from the entry to every required point. A point only
 *  reachable through soft cells gets its cheapest blocking doodads REMOVED.
 *  Draw-free (no rng): zones that never seal are byte-identical. */
const NAV_DX = [1, -1, 0, 0];
const NAV_DY = [0, 0, 1, -1];

function ensureDoodadNavigability(ctx: GenCtx): void {
  const cs = 30;
  const cols = Math.max(1, Math.ceil(ctx.arena.w / cs));
  const rows = Math.max(1, Math.ceil(ctx.arena.h / cs));
  const totalCells = cols * rows;
  const grid = ctx.walk instanceof GridWalkField ? ctx.walk : null;
  const pockets = ctx.pockets;
  const inPocket = (p: Vec2): boolean => {
    if (!pockets || !pockets.length) return false;
    for (let i = 0; i < pockets.length; i++) {
      const k = pockets[i];
      if (Math.hypot(p.x - k.x, p.y - k.y) <= k.r) return true;
    }
    return false;
  };

  const required: Vec2[] = [
    ...ctx.exits, ...ctx.pois, ...ctx.camps,
    ...ctx.garrisons.map(g => g.pos), ...(ctx.mustReach ?? []),
  ];
  for (const st of ctx.structures ?? []) {
    for (const pd of st.doors) {
      required.push(vec(
        pd.pos.x + pd.normal.x * st.cellSize * APRON_CELLS,
        pd.pos.y + pd.normal.y * st.cellSize * APRON_CELLS));
    }
  }
  if (!required.length) return;

  // Door cells count OPEN for the check (their aprons are the guarantee).
  const doorRects: { x: number; y: number; w: number; h: number }[] = [];
  for (const st of ctx.structures ?? []) {
    for (const pd of st.doors) if (pd.door.cells) doorRects.push(pd.door.cells);
  }
  const hasDoors = doorRects.length > 0;
  const inDoor = (x: number, y: number): boolean => {
    for (let i = 0; i < doorRects.length; i++) {
      const r = doorRects[i];
      if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true;
    }
    return false;
  };

  // 0 open · 1 soft (removable scatter) · 2 hard (walls, keeps, reserved).
  const state = new Uint8Array(totalCells);
  if (grid) {
    for (let gy = 0; gy < rows; gy++) {
      const rowOff = gy * cols;
      const y = (gy + 0.5) * cs;
      for (let gx = 0; gx < cols; gx++) {
        const x = (gx + 0.5) * cs;
        if (!grid.isWalkable(x, y) && (!hasDoors || !inDoor(x, y))) state[rowOff + gx] = 2;
      }
    }
  }
  let hasSoft = false;
  for (let i = 0, dlen = ctx.doodads.length; i < dlen; i++) {
    const d = ctx.doodads[i];
    const rule = doodadRule(d.kind);
    // Doors count OPEN, and so does anything brittle to a STRIKE (the jungle's
    // brush plugs, crystal lattices): a blocker any hit pops is a door made of
    // matter, not a seal — cutting through is the intended traversal, so the
    // belt must not "rescue" the zone by deleting the very walls the biome is
    // about. (Derived from the rule, never a kind literal.)
    if (!rule.blocksMove || d.kind === 'door' || rule.brittle?.on.includes('hit')) continue;
    const hard = d.keep || inReserved(ctx, d.pos, d.radius);
    const rr = bodyRadiusOf(d) + 12;
    const rr2 = rr * rr;
    const gx0 = Math.max(0, Math.floor((d.pos.x - rr) / cs));
    const gx1 = Math.min(cols - 1, Math.floor((d.pos.x + rr) / cs));
    const gy0 = Math.max(0, Math.floor((d.pos.y - rr) / cs));
    const gy1 = Math.min(rows - 1, Math.floor((d.pos.y + rr) / cs));
    for (let gy = gy0; gy <= gy1; gy++) {
      const ny = clampNum(d.pos.y, gy * cs, (gy + 1) * cs);
      const dy = ny - d.pos.y;
      const dy2 = dy * dy;
      if (dy2 > rr2) continue;
      const rowOff = gy * cols;
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = rowOff + gx;
        if (state[idx] === 2) continue;
        // Disc vs cell-rect intersection (conservative: small solids between
        // cell centers still register).
        const nx = clampNum(d.pos.x, gx * cs, (gx + 1) * cs);
        const dx = nx - d.pos.x;
        if (dx * dx + dy2 > rr2) continue;
        if (hard) state[idx] = 2;
        else { state[idx] = 1; hasSoft = true; }
      }
    }
  }
  if (!hasSoft) return;

  const cellOf = (p: Vec2): number => {
    const gx = Math.min(cols - 1, Math.max(0, Math.floor(p.x / cs)));
    const gy = Math.min(rows - 1, Math.max(0, Math.floor(p.y / cs)));
    return gy * cols + gx;
  };
  // Snap the start to the nearest open cell (the entry itself is never built
  // over, but its center may sit on a soft rim).
  let start = cellOf(ctx.entry);
  if (state[start] !== 0) {
    outer: for (let ring = 1; ring <= 4; ring++) {
      for (let dy = -ring; dy <= ring; dy++) {
        for (let dx = -ring; dx <= ring; dx++) {
          const gx = (start % cols) + dx, gy = Math.floor(start / cols) + dy;
          if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
          if (state[gy * cols + gx] === 0) { start = gy * cols + gx; break outer; }
        }
      }
    }
  }

  const isTarget = new Uint8Array(totalCells);
  const targetCells: number[] = [];
  for (let i = 0; i < required.length; i++) {
    const p = required[i];
    if (inPocket(p)) continue;
    const t = cellOf(p);
    if (t === start || state[t] === 2 || isTarget[t]) continue;
    isTarget[t] = 1;
    targetCells.push(t);
  }
  if (!targetCells.length) return;

  // Single-source multi-target 0-1 BFS (deque): cost = soft cells crossed;
  // parents rebuild the exact same paths as per-target searches while walking
  // the lattice once and stopping as soon as every reachable target is settled.
  const navCost = new Int32Array(totalCells);
  const navParent = new Int32Array(totalCells);
  const popped = new Uint8Array(totalCells);
  navCost.fill(-1);
  navParent.fill(-1);
  const ring = new NavRing(totalCells);
  ring.pushBack(start);
  navCost[start] = 0;
  let remaining = targetCells.length;

  while (ring.size) {
    const cur = ring.popFront();
    if (popped[cur]) continue;
    popped[cur] = 1;
    if (isTarget[cur] && --remaining === 0) break;
    const cy = (cur / cols) | 0;
    const cx = cur - cy * cols;
    const curCost = navCost[cur];
    for (let dir = 0; dir < 4; dir++) {
      const nx = cx + NAV_DX[dir], ny = cy + NAV_DY[dir];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = ny * cols + nx;
      const st = state[ni];
      if (st === 2) continue;
      const nc = curCost + (st === 1 ? 1 : 0);
      const prevCost = navCost[ni];
      if (prevCost !== -1 && prevCost <= nc) continue;
      navCost[ni] = nc;
      navParent[ni] = cur;
      if (st === 1) ring.pushBack(ni); else ring.pushFront(ni);
    }
  }

  let anySealed = false;
  for (let i = 0; i < targetCells.length; i++) {
    if (navCost[targetCells[i]] > 0) { anySealed = true; break; }
  }
  if (!anySealed) return;

  // Lazily mark doomed soft cells along sealed target paths (zero upfront Map
  // or array allocations when all required points are cleanly reachable).
  const doomedCell = new Uint8Array(totalCells);
  for (let i = 0; i < targetCells.length; i++) {
    const target = targetCells[i];
    if (navCost[target] <= 0) continue;
    for (let at = target; at !== -1 && at !== start; at = navParent[at]) {
      if (state[at] === 1) doomedCell[at] = 1;
    }
  }

  const removed: number[] = [];
  for (let i = ctx.doodads.length - 1; i >= 0; i--) {
    const d = ctx.doodads[i];
    const rule = doodadRule(d.kind);
    if (!rule.blocksMove || d.kind === 'door' || rule.brittle?.on.includes('hit')) continue;
    if (d.keep || inReserved(ctx, d.pos, d.radius)) continue;
    const rr = bodyRadiusOf(d) + 12;
    const rr2 = rr * rr;
    const gx0 = Math.max(0, Math.floor((d.pos.x - rr) / cs));
    const gx1 = Math.min(cols - 1, Math.floor((d.pos.x + rr) / cs));
    const gy0 = Math.max(0, Math.floor((d.pos.y - rr) / cs));
    const gy1 = Math.min(rows - 1, Math.floor((d.pos.y + rr) / cs));
    let hit = false;
    outerHit: for (let gy = gy0; gy <= gy1; gy++) {
      const rowOff = gy * cols;
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = rowOff + gx;
        if (!doomedCell[idx]) continue;
        const nx = clampNum(d.pos.x, gx * cs, (gx + 1) * cs);
        const ny = clampNum(d.pos.y, gy * cs, (gy + 1) * cs);
        const dx = nx - d.pos.x, dy = ny - d.pos.y;
        if (dx * dx + dy * dy <= rr2) { hit = true; break outerHit; }
      }
    }
    if (hit) removed.push(i);
  }
  if (!removed.length) return;
  for (const i of removed) {
    const d = ctx.doodads[i];
    // A removed SEED-PAIRED doodad takes its caveSeeds entry with it (the
    // mouth↔seed zip must never shear) — same discipline as the site-clear.
    if (doodadRule(d.kind).seedPaired) {
      let ordinal = 0;
      for (let k = 0; k < i; k++) if (ctx.doodads[k].kind === d.kind) ordinal++;
      if (ordinal < ctx.caveSeeds.length) ctx.caveSeeds.splice(ordinal, 1);
    }
    ctx.doodads.splice(i, 1);
  }
  invalidateGenSpatial(ctx);
  console.info(`[levelgen] navigability: cleared ${removed.length} sealing solid(s) so every required point stays walkable`);
}

function clampNum(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Stamp a structure blueprint: wall strips, props, clutter, folk. */
function placeStructure(ctx: GenCtx, s: StructureDef, at: Vec2): void {
  ctx.reserved.push({ pos: at, radius: Math.max(s.halfW, s.halfH) * 1.25 + 20 });
  const segR = 11;
  for (const strip of s.walls ?? []) {
    const steps = Math.max(1, Math.round(strip.length / (segR * 1.8)));
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * strip.length;
      ctx.doodads.push({
        pos: vec(
          at.x + strip.x + (strip.dir === 'h' ? t : 0),
          at.y + strip.y + (strip.dir === 'v' ? t : 0)),
        radius: segR, kind: 'wall',
      });
    }
  }
  for (const prop of s.props ?? []) {
    ctx.doodads.push({
      pos: vec(at.x + prop.x, at.y + prop.y),
      radius: prop.radius ?? 12, kind: prop.kind,
      ...(prop.anchor ? { anchor: s.id } : {}),
      ...(prop.rot !== undefined ? { rot: prop.rot } : {}),
    });
  }
  for (const b of s.breakables ?? []) {
    ctx.breakables.push({ id: b.id, pos: vec(at.x + b.x, at.y + b.y) });
  }
  for (const n of s.npcs ?? []) {
    ctx.npcs.push({ id: n.id, pos: vec(at.x + n.x, at.y + n.y), ...(n.line ? { line: n.line } : {}), sid: s.id }); // sid = THE SPEECH GRAMMAR's company
  }
  // Pre-inhabited: a faction posts a guard pack at the structure's heart.
  if (s.garrison) {
    ctx.garrisons.push({ pos: vec(at.x, at.y), faction: s.garrison, size: s.garrisonSize ?? [3, 5] });
  }
  ctx.pois.push(vec(at.x, at.y));
}

// --- PLAN STRUCTURES (the char-grid pipeline) --------------------------------

/** One resolved plan cell (position + spec), the working unit of placement. */
interface PlanCell { cx: number; cy: number; char: string; spec: CellSpec }

/** Resolve a def's plan rows (authored or generator-emitted) into cells. */
function resolvePlan(ctx: GenCtx, def: StructureDef): { rows: string[]; cells: PlanCell[] } | null {
  // Fixed fixtures do not consume a position draw. Salt by placement
  // ordinal so neighbouring lots have independent, replayable plans.
  const rows = def.plan && def.buildingKit
    ? settlementPlan(def.plan, def.buildingKit, ctx.rng.snapshot() ^
        genFieldSeed(ctx, 0x4d61736f) ^ Math.imul(ctx.structures?.length ?? 0, 0x9e3779b1))
    : def.plan ?? (def.generator ? runStructureGen(def.generator, ctx.rng, def.genParams ?? {}) : null);
  if (!rows || !rows.length) return null;
  const cells: PlanCell[] = [];
  for (let cy = 0; cy < rows.length; cy++) {
    for (let cx = 0; cx < rows[cy].length; cx++) {
      const char = rows[cy][cx];
      const spec = legendCell(char, def.legend);
      if (spec) cells.push({ cx, cy, char, spec });
    }
  }
  return { rows, cells };
}

/** Does a candidate footprint rect overlap any reservation? (rect-vs-circle +
 *  rect-vs-rect — the rect-aware sibling of inReserved's point test). */
function rectReserved(ctx: GenCtx, rect: { x: number; y: number; w: number; h: number }): boolean {
  return ctx.reserved.some(r => {
    if ('rect' in r) {
      const m = r.margin ?? 0;
      return rect.x < r.rect.x + r.rect.w + m && rect.x + rect.w > r.rect.x - m
          && rect.y < r.rect.y + r.rect.h + m && rect.y + rect.h > r.rect.y - m;
    }
    const nx = Math.max(rect.x, Math.min(r.pos.x, rect.x + rect.w));
    const ny = Math.max(rect.y, Math.min(r.pos.y, rect.y + rect.h));
    return dist(vec(nx, ny), r.pos) < r.radius;
  });
}

/** Grow the walk grid lazily for a plan structure in a convex zone: everything
 *  starts walkable 'ground' (the plains floor), and the structure paints its
 *  walls into it. Sets gridEnsured so the convex portal-clear splice still runs.
 *  Exported: layout recipes compose on the same grid. */
export function ensureGrid(ctx: GenCtx): GridWalkField {
  if (ctx.walk instanceof GridWalkField) return ctx.walk;
  const grid = new GridWalkField(ctx.arena.w, ctx.arena.h, 30);
  grid.fillRect(0, 0, ctx.arena.w, ctx.arena.h, true);
  ctx.walk = grid;
  ctx.gridEnsured = true;
  return grid;
}

const APRON_CELLS = 1.6;      // how far outside a door its guaranteed-clear apron sits
/** The walk lattice a plan structure quantizes to (see placeStructurePlan's
 *  quantization note): plan cells are rounded to a multiple of this and the
 *  footprint origin snaps onto it, so every plan cell maps to exactly k×k walk
 *  cells and no wall lands on a half cell. */
const WALK_CELL = 30;

/** The rect a plan structure will ACTUALLY paint from a sited center — the
 *  footprint snapped onto the walk lattice. Siting tests must model this and
 *  not the raw candidate: half a cell of phase decides which cells the walls
 *  land on, and a severance test reading the unsnapped rect would judge a
 *  different building than the one that gets built. */
export function plannedRect(c: Vec2, w: number, h: number): { x: number; y: number; w: number; h: number } {
  return {
    x: Math.round((c.x - w / 2) / WALK_CELL) * WALK_CELL,
    y: Math.round((c.y - h / 2) / WALK_CELL) * WALK_CELL,
    w, h,
  };
}

// THE APRON SEARCH (one law, two readers): how far out along a door's normal
// the apron pass hunts for open ground — and, through ApronOffset, the same
// march the SITING gate runs so a spot is only taken where the guarantee can
// actually be met. Cells, not pixels: a plan's own cellSize scales it.
const APRON_SEARCH_FROM = 1.2, APRON_SEARCH_TO = 3.4, APRON_SEARCH_STEP = 0.5;

/** THE APRON MARCH: step outward from a door along its normal and return the
 *  first open ground on an UNBROKEN run — the samples walk cell by cell, and a
 *  BLOCKED one ENDS the march. Ground beyond a band of masonry is not this
 *  door's apron however open it looks: you cannot step onto it. (A townhouse
 *  whose street face stood two cells off the room found floor at 2.7 cells,
 *  called its apron satisfied, and stayed sealed — the whole house, its POI
 *  and its inner door stranded behind a door that drew as a door.) The band
 *  still starts OUTSIDE the door cell, so the classic "a fixed offset lands on
 *  a second wall line" case is answered by the near samples, not by hopping. */
function apronMarch(
  walkableAt: (x: number, y: number) => boolean, from: Vec2, n: Vec2, cell: number,
): Vec2 | null {
  for (let step = APRON_SEARCH_FROM; step <= APRON_SEARCH_TO; step += APRON_SEARCH_STEP) {
    const p = vec(from.x + n.x * cell * step, from.y + n.y * cell * step);
    if (!walkableAt(p.x, p.y)) break;
    return p;
  }
  return null;
}

/** One door's siting apron: the classic offset point (`dx/dy` — arena bounds +
 *  reservation tests) plus the door-center offset (`ox/oy`), its outward
 *  `n`ormal and the plan's `cell`, so the ground test can march the guarantee's
 *  own search. `edge` marks a PERIMETER door (its group touches the plan's
 *  boundary): only those open onto pre-existing ground — an interior door's
 *  apron is floor the build itself carves. */
interface ApronOffset {
  dx: number; dy: number;
  ox: number; oy: number;
  n: Vec2;
  cell: number;
  edge: boolean;
}

/** Hazard grounds structure/landmark/camp siting must refuse — DERIVED from
 *  DoodadRule.hazardGround (never a literal list: a package's tar pit joins
 *  the siting rules with one row flag). Memoized; registerDoodadRule
 *  invalidates so late package registrations count. Consumers are boolean
 *  ANY-tests, so derivation order can never shift a placement. */
let hazardGroundsCache: DoodadKind[] | null = null;
function hazardGrounds(): DoodadKind[] {
  if (!hazardGroundsCache) {
    hazardGroundsCache = [
      ...(Object.keys(DOODAD_RULES) as DoodadKind[]),
      ...Object.keys(RUNTIME_RULES),
    ].filter(k => doodadRule(k).hazardGround);
  }
  return hazardGroundsCache;
}

/** Traveled-way kinds, DERIVED from DoodadRule.clearway exactly as
 *  hazardGrounds derives (never a literal list: a package's flagstone way
 *  joins the right-of-way with one row flag). */
let clearwayKindsCache: Set<string> | null = null;
function clearwayKinds(): Set<string> {
  if (!clearwayKindsCache) {
    clearwayKindsCache = new Set([
      ...(Object.keys(DOODAD_RULES) as DoodadKind[]),
      ...Object.keys(RUNTIME_RULES),
    ].filter(k => doodadRule(k).clearway));
  }
  return clearwayKindsCache;
}

/** Would a body of radius `bodyR` at `p` stand ON a traveled way? The
 *  placement half of the clearway contract (sweepClearways is the outcome
 *  half): tested against the way's discs plus its pad; OVERGROWN (wild)
 *  stretches don't claim — the wood may keep what it won back.
 *
 *  The scan rides an INCREMENTAL index (ctx.cwSeen): each doodad is
 *  classified once as the array grows, so a dense zone's thousands of
 *  candidate probes each cost O(way discs), never O(zone) — the jungle's
 *  entry burst stays inside its budget. Mid-generation removals (a
 *  fixture's footprint splice) can only over-RETAIN a dead way disc, which
 *  over-refuses a candidate near it — the outcome sweep owns the truth. */
export function onClearway(ctx: GenCtx, p: Vec2, bodyR: number): boolean {
  const kinds = clearwayKinds();
  if (!kinds.size) return false;
  const seen = ctx.cwSeen ??= { upto: 0, ways: [] as Doodad[], buckets: new Map<number, Doodad[]>(), reach: 0 };
  const all = ctx.doodads;
  while (seen.upto < all.length) {
    const d = all[seen.upto++];
    if (kinds.has(d.kind)) {
      seen.ways.push(d);
      const cw = doodadRule(d.kind).clearway!;
      seen.reach = Math.max(seen.reach, d.radius + (cw.pad ?? COHERENCE_CFG.clearwayPad));
      const k = cwBucketKey(d.pos.x, d.pos.y);
      const list = seen.buckets.get(k);
      if (list) list.push(d); else seen.buckets.set(k, [d]);
    }
  }
  // Bucketed prune: a disc outside the (bodyR + widest reach) window around
  // `p` fails the distance test by construction, so only the local buckets
  // are scanned — the per-disc test below is verbatim, the answer identical.
  const r = bodyR + seen.reach;
  const gx0 = Math.floor((p.x - r) / CW_BUCKET), gx1 = Math.floor((p.x + r) / CW_BUCKET);
  const gy0 = Math.floor((p.y - r) / CW_BUCKET), gy1 = Math.floor((p.y + r) / CW_BUCKET);
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const list = seen.buckets.get((gx + 2048) * 4096 + (gy + 2048));
      if (!list) continue;
      for (const d of list) {
        if (d.wild) continue;
        const cw = doodadRule(d.kind).clearway!;
        if (dist(p, d.pos) < bodyR + d.radius + (cw.pad ?? COHERENCE_CFG.clearwayPad)) return true;
      }
    }
  }
  return false;
}

/** onClearway's prune lattice (world → CW_BUCKET cells). The +2048 offset
 *  keeps a disc nosing slightly past the arena rim in range; keys are unique
 *  within ±2048 cells (±450k world units) of the origin. */
const CW_BUCKET = 220;
function cwBucketKey(x: number, y: number): number {
  return (Math.floor(x / CW_BUCKET) + 2048) * 4096 + (Math.floor(y / CW_BUCKET) + 2048);
}

/** A DOOR IS TWO THINGS: the doodad the world draws (and blocks/opens with)
 *  and the PlacedDoor record its structure keeps — door state, Zone Memory,
 *  the co-op ZoneMsg, breakable door-actors, and the open-doors topology every
 *  reachability test reads. A pass that splices the doodad and leaves the
 *  record behind ships a PHANTOM door: a door the zone still believes in with
 *  nothing drawn, usually standing in the very masonry that killed it. Call
 *  this beside any splice that can swallow a door, so the two halves die
 *  together (the boundary-gate façade is the one that taught us). */
export function dropDoorRecord(ctx: GenCtx, id: string): void {
  for (const st of ctx.structures ?? []) {
    const i = st.doors.findIndex(d => d.door.id === id);
    if (i >= 0) { st.doors.splice(i, 1); return; }
  }
}

/** THE SEVERANCE GATE: build the test "would this footprint, standing solid,
 *  CUT the map?" — or null when the question doesn't arise (no pre-existing
 *  grid, no connectivity model, nothing promised yet).
 *
 *  A plan structure paints its whole rect. Where that rect is the only throat
 *  between two halves of a carved layout, everything beyond it strands — and
 *  nothing downstream can heal it: ensureReachability's 8-bearing rescue march
 *  BREAKS on `insideStructure`, so it will never carve a causeway through (or
 *  around, it marches straight) a castle to reach what the castle cut off. A
 *  stranded EXIT is a dead zone, so this is judged at siting, where the answer
 *  is still free: the spot is simply refused and the next try rolled.
 *
 *  The footprint is modelled SOLID, doors and all. That is deliberately
 *  conservative — walking through a stranger's parlour is not a corridor, and
 *  a house that is the only way onward reads as a bug however open its doors.
 *
 *  What must survive is what the layout has ALREADY promised: exits, POIs,
 *  camps, garrisons, mustReach. Each is filtered against the grid as it stands
 *  TODAY, so ground that was already cut off (a sealed structure's own centre,
 *  a pocket) is never blamed on the newcomer. One flood per candidate, over
 *  cell centres, early-out the moment every promise is met; the buffers and
 *  the promise list are built once because the grid cannot change between
 *  tries. */
function severanceTest(ctx: GenCtx): ((rect: { x: number; y: number; w: number; h: number }) => boolean) | null {
  const grid = ctx.walk;
  if (!grid || ctx.gridEnsured || !grid.reachable) return null;
  if (!grid.isWalkable(ctx.entry.x, ctx.entry.y)) return null;
  const cell = grid.cellSize ?? WALK_CELL;
  const cols = Math.max(1, Math.ceil(ctx.arena.w / cell));
  const rows = Math.max(1, Math.ceil(ctx.arena.h / cell));
  const cellOf = (p: Vec2): number =>
    Math.min(rows - 1, Math.max(0, Math.floor(p.y / cell))) * cols
    + Math.min(cols - 1, Math.max(0, Math.floor(p.x / cell)));
  const promised = new Set<number>();
  for (const p of [...ctx.exits, ...ctx.pois, ...ctx.camps,
    ...ctx.garrisons.map(g => g.pos), ...(ctx.mustReach ?? [])]) {
    if (grid.isWalkable(p.x, p.y) && grid.reachable(ctx.entry, p)) promised.add(cellOf(p));
  }
  promised.delete(cellOf(ctx.entry));
  if (!promised.size) return null;
  // Stamped visit marks (no per-try clear) + a ring buffer sized to the grid.
  const seenAt = new Int32Array(cols * rows);
  const queue = new Int32Array(cols * rows);
  let stamp = 0;
  return rect => {
    stamp++;
    let head = 0, tail = 0, met = 0;
    const start = cellOf(ctx.entry);
    seenAt[start] = stamp;
    queue[tail++] = start;
    while (head < tail && met < promised.size) {
      const i = queue[head++];
      const ix = i % cols, iy = (i - ix) / cols;
      for (let d = 0; d < 4; d++) {
        const nx = ix + (d === 0 ? 1 : d === 1 ? -1 : 0);
        const ny = iy + (d === 2 ? 1 : d === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const ni = ny * cols + nx;
        if (seenAt[ni] === stamp) continue;
        const px = nx * cell + cell / 2, py = ny * cell + cell / 2;
        if (px > rect.x && px < rect.x + rect.w && py > rect.y && py < rect.y + rect.h) continue;
        if (!grid.isWalkable(px, py)) continue;
        seenAt[ni] = stamp;
        queue[tail++] = ni;
        if (promised.has(ni)) met++;
      }
    }
    return met < promised.size;
  };
}

/** Does qualifying habitat ground lie within reach of `p`? (Rim distance —
 *  standing beside the pool is as coherent as standing in it.) */
function nearHabitatGround(ctx: GenCtx, p: Vec2, hab: HabitatSpec): boolean {
  const near = hab.near;
  if (!near.length || !ctx.doodads.length) return false;
  const reach = hab.reach ?? COHERENCE_CFG.habitatReach;
  const g = syncGenSpatialGrid(ctx);
  const arr = ctx.doodads;
  const qr = Math.max(0, reach) + 1e-6;
  const x0 = Math.floor((p.x - qr) / GEN_SPATIAL_CELL);
  const x1 = Math.floor((p.x + qr) / GEN_SPATIAL_CELL);
  const y0 = Math.floor((p.y - qr) / GEN_SPATIAL_CELL);
  const y1 = Math.floor((p.y + qr) / GEN_SPATIAL_CELL);
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const b = g.allBuckets.get(genSpatialKey(cx, cy));
      if (!b) continue;
      for (let i = 0, blen = b.length; i < blen; i++) {
        const d = arr[b[i]];
        if (!near.includes(d.kind)) continue;
        const lim = reach + d.radius;
        if (Math.abs(p.x - d.pos.x) > lim || Math.abs(p.y - d.pos.y) > lim) continue;
        if (dist(p, d.pos) - d.radius <= reach) return true;
      }
    }
  }
  return false;
}

/** Is a point inside any doodad of the given kinds? (Point probe — the cheap
 *  siting test big footprints use instead of a whole-disc areaFreeOf, which a
 *  decorated zone can never satisfy at castle scale.) */
function pointOnKinds(ctx: GenCtx, p: Vec2, kinds: DoodadKind[]): boolean {
  if (!kinds.length || !ctx.doodads.length) return false;
  const g = syncGenSpatialGrid(ctx);
  const arr = ctx.doodads;
  const x0 = Math.floor((p.x - 1e-6) / GEN_SPATIAL_CELL);
  const x1 = Math.floor((p.x + 1e-6) / GEN_SPATIAL_CELL);
  const y0 = Math.floor((p.y - 1e-6) / GEN_SPATIAL_CELL);
  const y1 = Math.floor((p.y + 1e-6) / GEN_SPATIAL_CELL);
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const b = g.allBuckets.get(genSpatialKey(cx, cy));
      if (!b) continue;
      for (let i = 0, blen = b.length; i < blen; i++) {
        const d = arr[b[i]];
        if (kinds.includes(d.kind) && dist(p, d.pos) < d.radius) return true;
      }
    }
  }
  return false;
}

/** Find a center for a plan structure's rect footprint: clear of the entry, the
 *  portals, reservations, and hazard grounds — and with every perimeter door's
 *  APRON on viable ground. Draws-before-filters like findSpot (2 draws/try).
 *  Hazards are POINT-probed (center/corners/edge midpoints): light overlap is
 *  fine because placement then CLEARS the footprint (builders drain the pond). */
function structureOpenTopology(ctx: GenCtx): WalkField | undefined {
  const g=ctx.walk;if(!g)return undefined;
  const doors=(ctx.structures??[]).flatMap(st=>st.doors).flatMap(d=>d.door.cells?[d.door.cells]:[]);
  if(!(g instanceof GridWalkField)||!doors.length)return g;
  const open=GridWalkField.unpack(g.pack());
  for(const c of doors)open.fillRegion(c.x,c.y,c.x+c.w-0.01,c.y+c.h-0.01,'ground');
  return open;
}
/** Re-seat the SAME resolved/native-selected plan, draw-free, before stamping.
 * Ordinary valid candidates retain all native operations and random cursors. */
/** Distance/y/x ordered lattice traversal; work depends on examined seats, not arena area. */
function* structureSeatCandidates(original: {x:number;y:number},loX:number,hiX:number,loY:number,hiY:number): Generator<{x:number;y:number;distance:number}> {
  if([loX,hiX,loY,hiY].some(n=>!Number.isSafeInteger(n)||n+WALK_CELL===n))throw Error('resolved structure has unsafe reseating lattice');
  type Seat={x:number;y:number;distance:number};const heap:Seat[]=[],seen=new Set<string>();
  const cmp=(a:Seat,b:Seat)=>a.distance-b.distance||a.y-b.y||a.x-b.x;
  const push=(x:number,y:number)=>{if(x<loX||x>hiX||y<loY||y>hiY)return;const key=x+','+y;if(seen.has(key))return;seen.add(key);
    const v={x,y,distance:(x-original.x)**2+(y-original.y)**2};let i=heap.length;heap.push(v);
    while(i>0){const p=(i-1)>>1;if(cmp(heap[p],v)<=0)break;heap[i]=heap[p];i=p;}heap[i]=v;};
  push(Math.max(loX,Math.min(hiX,original.x)),Math.max(loY,Math.min(hiY,original.y)));
  let examined=0;
  while(heap.length){if(examined++>=65536)throw Error('resolved structure exhausted bounded reseating search');
    const v=heap[0],last=heap.pop()!;if(heap.length){let i=0;while(true){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&cmp(heap[c+1],heap[c])<0)c++;if(cmp(last,heap[c])<=0)break;heap[i]=heap[c];i=c;}heap[i]=last;}
    yield v;push(v.x-WALK_CELL,v.y);push(v.x+WALK_CELL,v.y);push(v.x,v.y-WALK_CELL);push(v.x,v.y+WALK_CELL);
  }
}

/** A complete structure cannot be seated without changing protected ground. */
export class ResolvedStructureSeatError extends Error {}
class OversizedStructureSeatError extends ResolvedStructureSeatError {}
/** Only this native function can return a refusal; arbitrary callback throws
 * are never caught, inspected, message-matched or treated as recovery rights. */
function nativeResolvedStructureSeat(ctx: GenCtx, at: Vec2, w: number, h: number,
  aprons: ApronOffset[], explicit: boolean): Vec2 | 'whole-arena' | 'no-seat' {
  const original=plannedRect(at,w,h), center=vec(original.x+w/2,original.y+h/2), edge=aprons.filter(a=>a.edge);
  // Generation owns the native convex BASE arena (annex union admission is later).
  // Convexity makes corner containment a whole rectangular footprint proof and
  // the two radius-inset endpoint checks a complete straight apron proof.
  const bounds=boundsOf(ctx.arena);
  // A plan stamps onto ensureGrid's finite backing even in a boundless arena.
  // Keep the native no-rim rule separate from the cells this whole plan owns.
  const backing=ctx.walk instanceof GridWalkField
    ? boundsOf({w:ctx.walk.cols*ctx.walk.cell,h:ctx.walk.rows*ctx.walk.cell})
    : boundsOf({w:Math.max(1,Math.ceil(ctx.arena.w/WALK_CELL))*WALK_CELL,h:Math.max(1,Math.ceil(ctx.arena.h/WALK_CELL))*WALK_CELL});
  const admitted=(p:Vec2,r:number)=>insideBounds(p,r,bounds)&&insideBounds(p,r,backing);
  const inBounds=(r:{x:number;y:number;w:number;h:number},c:Vec2)=>
    [vec(r.x,r.y),vec(r.x+r.w,r.y),vec(r.x,r.y+r.h),vec(r.x+r.w,r.y+r.h)].every(p=>admitted(p,0))
    &&edge.every(a=>admitted(vec(c.x+a.ox,c.y+a.oy),WALK_CELL/2)&&admitted(vec(c.x+a.dx,c.y+a.dy),WALK_CELL/2));
  const grid=structureOpenTopology(ctx);
  const solidTier0=ctx.doodads.filter(d=>(d.tier??0)===0&&!d.door&&blocksMovement(d));
  const grounded=(c:Vec2)=>{
    const r={x:c.x-w/2,y:c.y-h/2,w,h};
    let retained:Doodad[]|null=null;
    return edge.every(a=>{
      const from=vec(c.x+a.ox,c.y+a.oy),end=vec(c.x+a.dx,c.y+a.dy);
      if(grid&&(!grid.isWalkable(end.x,end.y)||(grid.isWalkable(ctx.entry.x,ctx.entry.y)&&grid.reachable&&!grid.reachable(ctx.entry,end))))return false;
      const bodyR=WALK_CELL/2,steps=Math.max(1,Math.ceil(dist(from,end)/5)),samplePad=dist(from,end)/steps/2;
      if(!retained)retained=solidTier0.filter(d=>!(d.pos.x>r.x-d.radius*.4&&d.pos.x<r.x+w+d.radius*.4&&d.pos.y>r.y-d.radius*.4&&d.pos.y<r.y+h+d.radius*.4));
      for(let i=0;i<=steps;i++){
        const p=vec(from.x+(end.x-from.x)*i/steps,from.y+(end.y-from.y)*i/steps);
        if(retained.some(d=>shapeDistance(hitSurfaceOf(d,'move'),d.pos.x,d.pos.y,p.x,p.y)<bodyR+samplePad))return false;
        if(!grid)continue;
        if(i!==0)continue;
        // Door normals are cardinal. The exact distance from the complete axial
        // approach to a grid cell admits tangent, body-width native corridors;
        // padding point samples would falsely close every such entrance.
        const cs=grid.cellSize??WALK_CELL,loX=Math.min(from.x,end.x),hiX=Math.max(from.x,end.x),loY=Math.min(from.y,end.y),hiY=Math.max(from.y,end.y);
        for(let gy=Math.floor((loY-bodyR)/cs);gy<=Math.floor((hiY+bodyR)/cs);gy++)for(let gx=Math.floor((loX-bodyR)/cs);gx<=Math.floor((hiX+bodyR)/cs);gx++){
          const x=gx*cs,y=gy*cs,cx=x+cs/2,cy=y+cs/2;
          if(cx>r.x&&cx<r.x+w&&cy>r.y&&cy<r.y+h)continue;
          const dx=Math.max(x-hiX,0,loX-x-cs),dy=Math.max(y-hiY,0,loY-y-cs);
          if(Math.hypot(dx,dy)<bodyR&&!grid.isWalkable(cx,cy))return false;
        }
      }
      return true;
    });
  };
  if(inBounds(original,center)&&(explicit||grounded(center))&&(!ctx.retainedFixtureFit||!rectReserved(ctx,original)&&grounded(center)))return at;
  const minRelX=Math.min(0,...edge.map(a=>w/2+a.dx)),maxRelX=Math.max(w,...edge.map(a=>w/2+a.dx));
  const minRelY=Math.min(0,...edge.map(a=>h/2+a.dy)),maxRelY=Math.max(h,...edge.map(a=>h/2+a.dy));
  // No native arena rim: search the real finite backing, not an artificial base box.
  const span=ctx.arena.boundless?backing:ctx.arena,margin=ctx.arena.boundless?0:BORDER;
  const loX=Math.ceil((margin-minRelX)/WALK_CELL)*WALK_CELL,hiX=Math.floor((span.w-margin-maxRelX)/WALK_CELL)*WALK_CELL;
  const loY=Math.ceil((margin-minRelY)/WALK_CELL)*WALK_CELL,hiY=Math.floor((span.h-margin-maxRelY)/WALK_CELL)*WALK_CELL;
  if(loX>hiX||loY>hiY)return 'whole-arena';
  const candidates=structureSeatCandidates(original,loX,hiX,loY,hiY);
  const severs=severanceTest(ctx);
  for(const p of candidates){
    const r={x:p.x,y:p.y,w,h},c=vec(p.x+w/2,p.y+h/2);
    if(!inBounds(r,c))continue;
    const nearest=(a:Vec2)=>dist(a,vec(Math.max(r.x,Math.min(a.x,r.x+w)),Math.max(r.y,Math.min(a.y,r.y+h))));
    if(nearest(ctx.entry)<ENTRY_CLEAR||ctx.exits.some(e=>nearest(e)<EXIT_CLEAR)||rectReserved(ctx,r))continue;
    if(edge.some(a=>inReserved(ctx,vec(c.x+a.dx,c.y+a.dy),20))||!grounded(c))continue;
    const probes=[c,vec(r.x+4,r.y+4),vec(r.x+w-4,r.y+4),vec(r.x+4,r.y+h-4),vec(r.x+w-4,r.y+h-4),vec(c.x,r.y+4),vec(c.x,r.y+h-4),vec(r.x+4,c.y),vec(r.x+w-4,c.y)];
    if(probes.some(a=>pointOnKinds(ctx,a,hazardGrounds())||overVoid(ctx,a.x,a.y)))continue;
    if(ctx.walk&&!ctx.gridEnsured&&probes.slice(0,5).some(a=>!ctx.walk!.isWalkable(a.x,a.y)))continue;
    if(severs&&severs(r))continue;
    return c;
  }
  return 'no-seat';
}

/** The only inherited entry overlap recovery accepts: one actual unrotated
 * door slab, with both centers strictly outside the SAME face and a linear
 * outward escape. Native pushOutOfShape projects an outside-face overlap in
 * this direction. No door state/position or portal ground is changed here. */
function recipeEntryDoorEscape(ctx: GenCtx, from: Vec2, to: Vec2,
  bodyRadius: number, paddedRadius: number): Doodad | null {
  if (![from.x, from.y, to.x, to.y, bodyRadius, paddedRadius].every(Number.isFinite)
    || bodyRadius <= 0 || paddedRadius < bodyRadius) return null;
  let inherited: Doodad | null = null;
  for (let i = 0; i < ctx.doodads.length; i++) {
    const d = ctx.doodads[i];
    if ((d.tier ?? 0) !== 0 || d.kind !== 'door' || !d.door) continue;
    const shape = hitSurfaceOf(d, 'move');
    // Shipped doorSurfaceOf slabs are unrotated rectangles. Refuse unsupported
    // authored door geometry instead of inferring an escape through a corner.
    if (shape.kind !== 'rect' || (shape.rot ?? 0) !== 0
      || ![shape.hw, shape.hh, d.pos.x, d.pos.y].every(Number.isFinite)
      || shape.hw <= 0 || shape.hh <= 0) return null;
    if (shapeDistance(shape, d.pos.x, d.pos.y, from.x, from.y) >= bodyRadius) continue;
    if (inherited) return null;
    const fx = from.x - d.pos.x, fy = from.y - d.pos.y;
    const tx = to.x - d.pos.x, ty = to.y - d.pos.y;
    const face = (a: number, b: number, tangentA: number, tangentB: number,
      halfDepth: number, halfBreadth: number): boolean => {
      const gap = a - halfDepth, endGap = b - halfDepth;
      return gap > 0 && gap < bodyRadius && endGap > gap && endGap >= paddedRadius
        && Math.abs(tangentA) <= halfBreadth && Math.abs(tangentB) <= halfBreadth;
    };
    // The tangent stays within the face for the whole linear stub; its signed
    // clearance is therefore linear and strictly increasing, not merely clear
    // at sampled points. Inside-center, corner, parallel and reversed stubs fail.
    if (!face(fx, tx, fy, ty, shape.hw, shape.hh)
      && !face(-fx, -tx, fy, ty, shape.hw, shape.hh)
      && !face(fy, ty, fx, tx, shape.hh, shape.hw)
      && !face(-fy, -ty, fx, tx, shape.hh, shape.hw)) return null;
    inherited = d;
  }
  return inherited;
}

function repairStructureGround(ctx: GenCtx, at: Vec2, w: number, h: number,
  aprons: ApronOffset[], audit?: NativeStructureAttempt): Vec2 | null {
  const facts = audit ? { terminal: 'declined', considered: 0, routeCells: 0,
    paintedCells: 0, firstRefusals: {} as Record<string, number> } : undefined;
  if (audit) audit.recovery = facts;
  return recoverRecipeGround(ctx, at, w, h, aprons, {
    cell: WALK_CELL, border: BORDER, entryClear: ENTRY_CLEAR, exitClear: EXIT_CLEAR,
    rectReserved, inReserved, candidates: structureSeatCandidates, entryDoorEscape: recipeEntryDoorEscape,
    // Interior-only physical topology: all doors stay barriers regardless of
    // open/broken state. Current ground-level movement blockers (including
    // functional passage plugs) also separate the OLD floor components.
    barrierRects: cx => {
      const rects: { x: number; y: number; w: number; h: number }[] = [];
      for (const d of cx.doodads) if (d.door || (d.tier ?? 0) === 0 && blocksMovement(d)) {
        if (d.door) {
          if (!d.door.cells) return null;
          rects.push(d.door.cells);
        }
        const { ex, ey } = shapeAabbHalf(hitSurfaceOf(d, 'move'));
        rects.push({ x: d.pos.x - ex, y: d.pos.y - ey, w: ex * 2, h: ey * 2 });
      }
      for (const structure of cx.structures ?? []) {
        if (!Array.isArray(structure.doors)) return null;
        for (const placed of structure.doors) {
          if (!placed.door.cells) return null;
          rects.push(placed.door.cells);
        }
      }
      return rects;
    },
    // This is the original site-clear predicate on ALL tiers. Recovery has
    // no provenance to delete even a nonblocking foreign doodad.
    erases: (cx, rect) => cx.doodads.some(d => !Number.isFinite(d.radius)
      || !Number.isFinite(d.pos.x) || !Number.isFinite(d.pos.y)
      || d.pos.x > rect.x - d.radius * .4 && d.pos.x < rect.x + rect.w + d.radius * .4
        && d.pos.y > rect.y - d.radius * .4 && d.pos.y < rect.y + rect.h + d.radius * .4),
    // AABB overlap is a conservative WHOLE-shape exclusion, not sampled
    // circles. Reject every tier/record whose shape can touch a repainted cell;
    // the original live-body route check below remains a separate tier-0 gate.
    paintBlocked: (cx, rect) => cx.doodads.some(d => {
      const { ex, ey } = shapeAabbHalf(hitSurfaceOf(d, 'move'));
      if (![ex, ey, d.pos.x, d.pos.y].every(Number.isFinite) || ex < 0 || ey < 0) return true;
      return d.pos.x + ex > rect.x && d.pos.x - ex < rect.x + rect.w
        && d.pos.y + ey > rect.y && d.pos.y - ey < rect.y + rect.h;
    }) || [...cx.pois, ...cx.camps, ...cx.garrisons.map(g => g.pos), ...cx.npcs.map(n => n.pos),
      ...cx.breakables.map(b => b.pos), ...(cx.mustReach ?? [])].some(p =>
      !Number.isFinite(p.x) || !Number.isFinite(p.y) || dist(p, vec(
        Math.max(rect.x, Math.min(p.x, rect.x + rect.w)),
        Math.max(rect.y, Math.min(p.y, rect.y + rect.h)))) < WALK_CELL / 2),
    blocked: (cx, p, r) => cx.doodads.some(d => (d.tier ?? 0) === 0
      && (d.keep || d.door || blocksMovement(d) || hazardGrounds().includes(d.kind))
      && shapeDistance(hitSurfaceOf(d, 'move'), d.pos.x, d.pos.y, p.x, p.y) < r)
      || [...cx.pois, ...cx.camps, ...cx.garrisons.map(g => g.pos), ...cx.npcs.map(n => n.pos),
        ...cx.breakables.map(b => b.pos), ...(cx.mustReach ?? [])].some(q => dist(p, q) < r + WALK_CELL / 2),
    admit: (cx, p, sw, sh, as) => {
      const result = nativeResolvedStructureSeat(cx, p, sw, sh, as, false);
      return typeof result === 'string' ? null : result;
    },
    way: (cx, points) => {
      const roll = wayRoller(cx, 0);
      const reserved: Reservation[] = [];
      for (const p of points) {
        const before = cx.doodads.length;
        roll(p, WALK_CELL / 2, 'road');
        if (cx.doodads.length === before) throw Error('Native recipe clearway refused its ground');
        reserved.push({ pos: p, radius: WALK_CELL / 2 + COHERENCE_CFG.wayReservePad });
      }
      return reserved;
    },
  }, facts);
}
function fitResolvedStructure(ctx: GenCtx, at: Vec2, w: number, h: number,
  aprons: ApronOffset[], explicit: boolean, audit?: NativeStructureAttempt): Vec2 {
  const result = nativeResolvedStructureSeat(ctx, at, w, h, aprons, explicit);
  if (typeof result !== 'string') return result;
  if (audit) { audit.nativeTerminal = result; audit.context = nativeStructureContext(ctx); }
  const recovered = explicit ? null : repairStructureGround(ctx, at, w, h, aprons, audit);
  if (recovered) return recovered;
  if (audit) audit.terminal = 'native-refusal';
  if (result === 'whole-arena') throw new OversizedStructureSeatError('resolved structure cannot fit whole arena');
  throw new ResolvedStructureSeatError('resolved structure has no whole admissible seat');
}

function findStructureSpot(
  ctx: GenCtx, w: number, h: number, aprons: ApronOffset[], audit?: { tries: number },
): Vec2 | null {
  const severs = severanceTest(ctx);
  for (let tries = 0; tries < 18; tries++) {
    if (audit) audit.tries++;
    const c = vec(
      ctx.rng.range(BORDER + w / 2, Math.max(BORDER + w / 2, ctx.arena.w - BORDER - w / 2)),
      ctx.rng.range(BORDER + h / 2, Math.max(BORDER + h / 2, ctx.arena.h - BORDER - h / 2)));
    const rect = { x: c.x - w / 2, y: c.y - h / 2, w, h };
    // Entry/portal clearance measured to the rect's closest point.
    const nearest = (p: Vec2): number => dist(p, vec(
      Math.max(rect.x, Math.min(p.x, rect.x + rect.w)),
      Math.max(rect.y, Math.min(p.y, rect.y + rect.h))));
    if (nearest(ctx.entry) < ENTRY_CLEAR) continue;
    if (ctx.exits.some(e => nearest(e) < EXIT_CLEAR)) continue;
    if (rectReserved(ctx, rect)) continue;
    const hazardProbes = [c,
      vec(rect.x, rect.y), vec(rect.x + w, rect.y), vec(rect.x, rect.y + h), vec(rect.x + w, rect.y + h),
      vec(c.x, rect.y), vec(c.x, rect.y + h), vec(rect.x, c.y), vec(rect.x + w, c.y)];
    if (hazardProbes.some(p => pointOnKinds(ctx, p, hazardGrounds()))) continue;
    // Pre-existing grid zones (field/rooms/flesh): the footprint's anchor points
    // must sit on walkable ground pre-paint, or the castle lands inside rock.
    if (ctx.walk && !ctx.gridEnsured) {
      const probes = [c,
        vec(rect.x + 4, rect.y + 4), vec(rect.x + rect.w - 4, rect.y + 4),
        vec(rect.x + 4, rect.y + rect.h - 4), vec(rect.x + rect.w - 4, rect.y + rect.h - 4)];
      if (probes.some(p => !ctx.walk!.isWalkable(p.x, p.y))) continue;
    }
    // NO FLOATING KEEPS (any grid, ensured included): a footprint may stamp
    // into rock — the build carves its own floor — but never overhang
    // VOID-LIKE cells (open sky, chasm): the aether courts stand ON cloud.
    // Center + corners + edge midpoints, the hazard-probe idiom, so an
    // isle-straddling rect can't pass on corners alone.
    if (ctx.walk) {
      const vProbes = [c,
        vec(rect.x + 4, rect.y + 4), vec(rect.x + rect.w - 4, rect.y + 4),
        vec(rect.x + 4, rect.y + rect.h - 4), vec(rect.x + rect.w - 4, rect.y + rect.h - 4),
        vec(c.x, rect.y + 4), vec(c.x, rect.y + rect.h - 4),
        vec(rect.x + 4, c.y), vec(rect.x + rect.w - 4, c.y)];
      if (vProbes.some(p => overVoid(ctx, p.x, p.y))) continue;
    }
    // Every door apron must land inside the arena and off reservations.
    const apronsOk = aprons.every(a => {
      const p = vec(c.x + a.dx, c.y + a.dy);
      return p.x > BORDER && p.x < ctx.arena.w - BORDER
          && p.y > BORDER && p.y < ctx.arena.h - BORDER
          && !inReserved(ctx, p, 20);
    });
    if (!apronsOk) continue;
    // NO DOOR ONTO MASONRY: on a PRE-EXISTING grid (rooms/dungeon/field — a
    // grid the structure did not make), a PERIMETER door's apron must stand on
    // open ground the walk grid agrees is connected to the entry. Interior
    // doors are exempt: the build carves its own floor, so their aprons are
    // rock until the walls rise. Without this the footprint probe alone can
    // seat a house with its street face against the rock — the guarantee below
    // then digs a blind egress stub that dead-ends, and the house, its POI and
    // both aprons strand (a metropolis townhouse in a 'rooms' arena taught us:
    // its only outside door faced 200px of stone while the open room lay
    // behind it). The probe MIRRORS the guarantee's own outward search, so
    // what sites is exactly what the apron pass can satisfy — drawn == tested.
    if (ctx.walk && !ctx.gridEnsured) {
      const grid = ctx.walk;
      const entryOn = grid.isWalkable(ctx.entry.x, ctx.entry.y);
      const apronGrounded = aprons.every(a => {
        if (!a.edge) return true;
        const p = apronMarch((x, y) => grid.isWalkable(x, y), vec(c.x + a.ox, c.y + a.oy), a.n, a.cell);
        if (!p) return false;
        return !(entryOn && grid.reachable) || grid.reachable(ctx.entry, p);
      });
      if (!apronGrounded) continue;
    }
    // NO PLUGGED THROATS: last because it is the dearest test — one flood per
    // surviving candidate, and only on a pre-existing grid. The rect judged is
    // the one that will be PAINTED (lattice-snapped), never the raw candidate.
    if (severs && severs(plannedRect(c, w, h))) continue;
    return c;
  }
  return null;
}

/** Raise a PLAN structure (char-grid blueprint or generator-emitted): reserve a
 *  true rect, paint the walk grid (walls/windows/parapets/floors), emit door +
 *  window + prop doodads, record roofs/slots/doors on a PlacedStructure, stamp
 *  fx layers, and guarantee every door an open apron reachable from the entry. */
function placeStructurePlan(ctx: GenCtx, def: StructureDef, at?: Vec2): PlacedStructure | undefined {
  const audit = nativeStructureAttempt(ctx, def, at);
  const required = requireStructure(ctx, def);
  const resolved = resolvePlan(ctx, def);
  if (!resolved) {
    if (audit) audit.terminal = 'no-plan';
    if (required) throw new RequiredStructureSeatError('required structure has no plan: ' + def.id);
    return;
  }
  const { rows, cells } = resolved;
  // QUANTIZE the plan cell to a multiple of the WALK cell (WALK_CELL), and
  // later snap the footprint origin to the walk lattice (plannedRect): every
  // plan cell then maps to exactly k×k walk cells. Unaligned cells bleed via
  // fillRegion's intersect-inclusive painting and can pinch a 1-cell corridor
  // SHUT depending on the footprint's pixel phase (the fortress ring corridor
  // taught us that).
  const cell = Math.max(1, Math.round((def.cellSize ?? WALK_CELL) / WALK_CELL)) * WALK_CELL;
  const planW = Math.max(...rows.map(r => r.length));
  const planH = rows.length;
  const w = planW * cell, h = planH * cell;

  // Group door cells (4-adjacent, same mode) into logical doors and compute the
  // outward normal of each BEFORE siting, so aprons can gate the spot choice.
  const doorCells = cells.filter(c => c.spec.door);
  const doorGroups: { cells: PlanCell[]; mode: NonNullable<CellSpec['door']> }[] = [];
  const seen = new Set<PlanCell>();
  for (const dc of doorCells) {
    if (seen.has(dc)) continue;
    const group = [dc]; seen.add(dc);
    for (let i = 0; i < group.length; i++) {
      for (const other of doorCells) {
        if (seen.has(other)) continue;
        if (Math.abs(other.cx - group[i].cx) + Math.abs(other.cy - group[i].cy) === 1
            && other.spec.door!.mode === dc.spec.door!.mode) {
          group.push(other); seen.add(other);
        }
      }
    }
    // Door state repaints operate on the group's BOUNDING BOX — a non-
    // rectangular (L/blob) group would hole the wall on open. All shipped
    // doors are straight runs; warn loudly the day a plan authors otherwise.
    const minX = Math.min(...group.map(c => c.cx)), maxX = Math.max(...group.map(c => c.cx));
    const minY = Math.min(...group.map(c => c.cy)), maxY = Math.max(...group.map(c => c.cy));
    if (group.length !== (maxX - minX + 1) * (maxY - minY + 1)) {
      console.warn(`[structures] '${def.id}': non-rectangular door group (${group.length} cells in a ${maxX - minX + 1}×${maxY - minY + 1} box) — open/close repaints will hole the wall`);
    }
    doorGroups.push({ cells: group, mode: dc.spec.door! });
  }
  // Plan-cell probes for the interior-door normal: which cells the PLAN
  // itself says are floor (interior/courtyard/ground-painting furniture) vs
  // wall-region. Doors count as floor — a passage continues through them.
  const planSpecAt = (cx: number, cy: number): CellSpec | undefined => {
    const ch = rows[cy]?.[cx];
    return ch ? legendCell(ch, def.legend) : undefined;
  };
  const planFloorAt = (cx: number, cy: number): boolean => {
    const s = planSpecAt(cx, cy);
    if (!s) return false;
    if (s.region && !s.door) return false;
    return !!(s.interior || s.courtyard || s.slot || s.breakable || s.npc || s.doodad || s.door);
  };
  const groupNormal = (g: PlanCell[]): Vec2 => {
    if (g.some(c => c.cy === 0)) return vec(0, -1);
    if (g.some(c => c.cy === planH - 1)) return vec(0, 1);
    if (g.some(c => c.cx === 0)) return vec(-1, 0);
    if (g.some(c => c.cx === planW - 1)) return vec(1, 0);
    // INTERIOR door (a BSP partition, a keep gate): the passage runs
    // PERPENDICULAR to the wall it pierces — never "away from the plan
    // center", which for a partition door can point straight down its own
    // wall line into masonry (the walled_manor's d2/d5/d7/d8 taught us:
    // no walkable apron ever lay that way). The group's run gives the wall
    // axis; a single-cell door reads its wall-region neighbors instead. The
    // SIGN takes whichever side the plan says is floor (both sides of a
    // partition are rooms — the first found wins, deterministically).
    const minX = Math.min(...g.map(c => c.cx)), maxX = Math.max(...g.map(c => c.cx));
    const minY = Math.min(...g.map(c => c.cy)), maxY = Math.max(...g.map(c => c.cy));
    const midX = Math.round((minX + maxX) / 2), midY = Math.round((minY + maxY) / 2);
    let axes: Vec2[];
    if (maxX - minX > maxY - minY) {
      axes = [vec(0, -1), vec(0, 1)];       // door run along X → passage along Y
    } else if (maxY - minY > maxX - minX) {
      axes = [vec(-1, 0), vec(1, 0)];       // door run along Y → passage along X
    } else {
      const wallAt = (cx: number, cy: number): boolean => {
        const s = planSpecAt(cx, cy);
        return !!s?.region && !s.door;
      };
      axes = wallAt(minX - 1, midY) || wallAt(maxX + 1, midY)
        ? [vec(0, -1), vec(0, 1)]           // walled left/right → passage along Y
        : [vec(-1, 0), vec(1, 0)];
    }
    for (const a of axes) {
      if (planFloorAt(midX + a.x, midY + a.y)) return a;
    }
    // Neither side reads as floor in the plan (odd authoring): the old
    // center-away heuristic stays as the last resort.
    const gx = g.reduce((a, c) => a + c.cx, 0) / g.length;
    const gy = g.reduce((a, c) => a + c.cy, 0) / g.length;
    const ddx = gx - planW / 2, ddy = gy - planH / 2;
    return Math.abs(ddx) >= Math.abs(ddy) ? vec(Math.sign(ddx) || 1, 0) : vec(0, Math.sign(ddy) || 1);
  };
  const apronOffsets: ApronOffset[] = doorGroups.map(g => {
    const n = groupNormal(g.cells);
    const gx = (g.cells.reduce((a, c) => a + c.cx, 0) / g.cells.length + 0.5 - planW / 2) * cell;
    const gy = (g.cells.reduce((a, c) => a + c.cy, 0) / g.cells.length + 0.5 - planH / 2) * cell;
    // PERIMETER == touching the plan's boundary — the same four edges
    // groupNormal reads first, so `edge` and the outward normal always agree.
    const edge = g.cells.some(c => c.cy === 0 || c.cy === planH - 1 || c.cx === 0 || c.cx === planW - 1);
    return { dx: gx + n.x * cell * APRON_CELLS, dy: gy + n.y * cell * APRON_CELLS, ox: gx, oy: gy, n, cell, edge };
  });

  if (audit) audit.resolved = { w, h, cell, aprons: apronOffsets.map(a => ({ ...a, n: { ...a.n } })) };
  const finder = audit && at === undefined ? { tries: 0 } : undefined;
  const beforeFinder = finder ? ctx.rng.snapshot() : 0;
  const selected = at ?? findStructureSpot(ctx, w, h, apronOffsets, finder);
  if (audit && finder) audit.finder = { tries: finder.tries, before: beforeFinder,
    after: ctx.rng.snapshot(), selected: selected ? { ...selected } : null };
  let sited: Vec2;
  if (!selected) {
    if (audit) { audit.nativeTerminal = 'finder-null'; audit.context = nativeStructureContext(ctx); }
    if (!required) { if (audit) audit.terminal = 'no-spot'; return; }
    // The original finder exhausted all 18 tries and their 36 draws. Only the
    // selected required feature gets a draw-free annex attempt from this stop.
    const recovered = repairStructureGround(ctx, ctx.entry, w, h, apronOffsets, audit);
    if (!recovered) {
      if (audit) audit.terminal = 'required-no-spot';
      throw new RequiredStructureSeatError('required structure has no whole admissible seat: ' + def.id);
    }
    sited = recovered;
  } else sited = fitResolvedStructure(ctx, selected, w, h, apronOffsets, at !== undefined, audit);
  // Snap the footprint origin onto the walk lattice (see the quantization
  // note) — the SAME derivation the siting gates judged the candidate by.
  const rect = plannedRect(sited, w, h);
  const center = vec(rect.x + w / 2, rect.y + h / 2);
  ctx.reserved.push({ rect, margin: def.margin ?? cell * 1.5 });
  // CLEAR THE SITE: builders drain the pond and fell the trees — every doodad
  // whose center falls inside the footprint is removed before the walls rise
  // (rolls run AFTER the layout's scatter, so the structure wins its ground).
  // Draw-free, so the rng sequence is untouched. A removed SEED-PAIRED doodad
  // (cave_entrance) takes its caveSeeds entry with it — the index zip between
  // mouths and seeds must never shear (every surviving mouth keeps ITS cave).
  // A removed DOOR takes its structure record with it (dropDoorRecord — the
  // boundary-gate façade's law): when footprints overlap, the earlier
  // structure's swallowed flank must not survive as a PHANTOM door the zone
  // still believes in (the boulevards' market_row on undersized plots is the
  // case that taught us — the plot-fit law in cityBlocks now prevents the
  // overlap itself; this keeps the two halves dying together wherever any
  // future claim swallows a door).
  for (let i = ctx.doodads.length - 1; i >= 0; i--) {
    const d = ctx.doodads[i];
    if (d.pos.x > rect.x - d.radius * 0.4 && d.pos.x < rect.x + rect.w + d.radius * 0.4
        && d.pos.y > rect.y - d.radius * 0.4 && d.pos.y < rect.y + rect.h + d.radius * 0.4) {
      if (doodadRule(d.kind).seedPaired) {
        let ordinal = 0;
        for (let k = 0; k < i; k++) if (ctx.doodads[k].kind === d.kind) ordinal++;
        if (ordinal < ctx.caveSeeds.length) ctx.caveSeeds.splice(ordinal, 1);
      }
      if (d.door) dropDoorRecord(ctx, d.door.id);
      ctx.doodads.splice(i, 1);
    }
  }

  // Plan structures always paint the grid: interiors are real carved space.
  const grid = ensureGrid(ctx);
  const cellRect = (cx: number, cy: number): { x0: number; y0: number; x1: number; y1: number } => ({
    x0: rect.x + cx * cell, y0: rect.y + cy * cell,
    x1: rect.x + (cx + 1) * cell - 0.01, y1: rect.y + (cy + 1) * cell - 0.01,
  });
  const cellCenter = (cx: number, cy: number): Vec2 =>
    vec(rect.x + (cx + 0.5) * cell, rect.y + (cy + 0.5) * cell);

  // Paint floors first, then walls/regions, then door cells (closed = rampart),
  // so overlapping specs resolve wall-wins deterministically.
  // THE THRESHOLD PAINT: door cells are the structure's own floor too. A door
  // seated over pre-existing rock (a self-sited house flush against a massif
  // lobe) otherwise keeps that rock UNDER the doorway, and the open-doors
  // stamp check below floods against a threshold no open door could ever
  // have — the metropolis townhouse's interior-door apron warned exactly
  // this way. Painted ground here, sealed rampart at the end as before, so
  // the FINISHED grid is byte-identical; only the mid-stamp topology (which
  // setDoorState's open repaint already promises is floor) tells the truth.
  for (const c of cells) {
    if (c.spec.interior || c.spec.courtyard || c.spec.slot || c.spec.breakable || c.spec.npc || c.spec.doodad || c.spec.door) {
      const r = cellRect(c.cx, c.cy);
      grid.fillRegion(r.x0, r.y0, r.x1, r.y1, 'ground');
    }
  }
  for (const c of cells) {
    if (c.spec.region && !c.spec.door) {
      const r = cellRect(c.cx, c.cy);
      grid.fillRegion(r.x0, r.y0, r.x1, r.y1, c.spec.region);
    }
  }
  // (Door cells stay FLOOR for now — they seal LAST, after the apron guarantee
  // below has verified the open-doors topology: the true invariant is "every
  // apron reachable once its doors open", not "while the castle is sealed".)

  // THE STOREY COMPOSITE (engine/storeys.ts — THE STOREY FABRIC): each
  // storey plan is read CELL FOR CELL over the ground plan and folded into
  // ONE region kind per cell (the tier fabric's law: one cell, one row) —
  // a storey floor over a ground floor is storey_floor (both floors), a
  // storey floor over a ground wall is storey_deck, a storey wall over a
  // ground floor is a HANGING WALL (storey_wall), a storey wall over a
  // ground wall is the ground's own wall. The stair ('A' → storey_stair)
  // and its landing ('^' → storey_landing) were painted by the ground pass
  // and stand; the storey above them must read floor. Doodads and npcs on
  // a storey plan are stamped with its story; 'D' cells are ARCHWAYS (the
  // story's room ledger reads them as doors; no slab is ever raised).
  const storeyRecords: PlacedStorey[] = [];
  const storeyDoodads: Doodad[] = [];
  const storeyNpcs: { id: string; pos: Vec2; tier: number }[] = [];
  for (let si = 0; si < (def.storeys?.length ?? 0); si++) {
    const sdef = def.storeys![si];
    const tier = si + 1;
    if (tier > 1) { console.warn(`[structures] '${def.id}': storey ${tier} skipped — the tier fabric keeps ONE elevated floor per cell today`); break; }
    const groundAt = new Map<number, PlanCell>();
    for (const c of cells) groundAt.set(c.cy * planW + c.cx, c);
    const floorIdx = new Set<number>();
    const wallIdx = new Set<number>();   // hanging walls painted (drawn as walls on the story)
    const sealIdx = new Set<number>();   // every storey wall cell (the ledger's rim law)
    const archCells: { cx: number; cy: number }[] = [];
    for (let cy = 0; cy < sdef.plan.length; cy++) {
      for (let cx = 0; cx < sdef.plan[cy].length; cx++) {
        const ch = sdef.plan[cy][cx];
        const spec = legendCell(ch, sdef.legend);
        if (!spec) continue;
        const key = cy * planW + cx;
        const g = groundAt.get(key);
        if (!g || cx >= planW || cy >= planH) {
          console.warn(`[structures] '${def.id}': storey ${tier} cell (${cx},${cy}) '${ch}' stands over no ground cell — skipped`);
          continue;
        }
        const r = cellRect(cx, cy);
        const groundKind = g.spec.region;
        const groundWall = !!groundKind && !g.spec.door && regionKind(groundKind)?.walkable === false
          && regionKind(groundKind)?.tier === undefined; // a true ground wall (not the landing)
        const floorish = !!(spec.interior || spec.courtyard || spec.doodad || spec.npc || spec.spawn || spec.slot || spec.breakable);
        if (spec.door) {
          // An ARCHWAY: the story's floor + a doorway record (no slab).
          if (g.spec.door) { console.warn(`[structures] '${def.id}': storey ${tier} archway over a ground door at (${cx},${cy}) — skipped`); continue; }
          if (!groundWall) grid.fillRegion(r.x0, r.y0, r.x1, r.y1, 'storey_floor');
          else grid.fillRegion(r.x0, r.y0, r.x1, r.y1, 'storey_deck');
          archCells.push({ cx, cy });
          continue;
        }
        if (spec.region && !floorish) {
          // A storey WALL. Over a ground wall it is the ground's wall
          // (nothing to paint); over ground floor it HANGS.
          sealIdx.add(key);
          if (g.spec.door) continue; // the wall row above a ground door stays the door's
          if (!groundWall) {
            if (groundKind === 'storey_stair' || groundKind === 'storey_landing') {
              console.warn(`[structures] '${def.id}': storey ${tier} wall over the stair/landing at (${cx},${cy}) — the flight needs floor above it`);
              continue;
            }
            grid.fillRegion(r.x0, r.y0, r.x1, r.y1, 'storey_wall');
            wallIdx.add(key);
          }
          continue;
        }
        if (!floorish) continue;
        // A storey FLOOR cell.
        if (groundKind === 'storey_stair' || groundKind === 'storey_landing') {
          floorIdx.add(key); // the flight + its head are the story's floor already
        } else if (g.spec.door) {
          console.warn(`[structures] '${def.id}': storey ${tier} floor over a ground door at (${cx},${cy}) — skipped (a door cell repaints)`);
          continue;
        } else if (groundWall) {
          grid.fillRegion(r.x0, r.y0, r.x1, r.y1, 'storey_deck');
          floorIdx.add(key);
        } else {
          grid.fillRegion(r.x0, r.y0, r.x1, r.y1, 'storey_floor');
          floorIdx.add(key);
        }
        const p = cellCenter(cx, cy);
        if (spec.doodad) {
          storeyDoodads.push({
            pos: p, radius: spec.doodad.radius ?? cell * 0.55, kind: spec.doodad.kind, tier,
            effect: spec.doodad.effect ? { ...spec.doodad.effect } : undefined,
            ...(spec.doodad.anchor ? { anchor: def.id } : {}),
            ...(spec.doodad.rot !== undefined ? { rot: spec.doodad.rot } : {}),
          });
        }
        if (spec.npc) storeyNpcs.push({ id: spec.npc, pos: p, tier });
      }
    }
    // The ground plan's stair + landing cells belong to the story's floor
    // whatever the storey plan drew over them (they were validated above).
    for (const c of cells) {
      if (c.spec.region === 'storey_stair' || c.spec.region === 'storey_landing') floorIdx.add(c.cy * planW + c.cx);
    }
    storeyRecords.push({ tier, floors: [], walls: [], doors: [], ...({ floorIdx, wallIdx, sealIdx, archCells } as object) } as PlacedStorey);
  }

  const sid = `${def.id}#${ctx.structures?.length ?? 0}`;
  const placed: PlacedStructure = {
    id: sid, defId: def.id, rect, cellSize: cell,
    ...(def.buildingKit ? { wallTiles: wallJoins(rows), wallFinish: def.buildingKit.edge } : {}),
    roofs: [], roofStyle: def.roofStyle ?? 'timber',
    floors: [], floorStyle: def.floorStyle,
    courtyards: [], courtyardFloorStyle: def.courtyardFloorStyle,
    doors: [], slots: [],
    ...(def.confineVision ? { confineVision: def.confineVision } : {}),
    ...(def.confineAlpha !== undefined ? { confineAlpha: def.confineAlpha } : {}),
  };

  // Doodads / breakables / npcs / slots from cells.
  for (const c of cells) {
    const p = cellCenter(c.cx, c.cy);
    if (c.spec.doodad) {
      ctx.doodads.push({
        pos: p, radius: c.spec.doodad.radius ?? cell * 0.55, kind: c.spec.doodad.kind,
        ...(def.buildingKit ? {furnishing:def.buildingKit.edge} : {}),
        effect: c.spec.doodad.effect ? { ...c.spec.doodad.effect } : undefined,
        ...(c.spec.doodad.anchor ? { anchor: def.id } : {}), // THE STATION ANCHOR
        ...(c.spec.doodad.rot !== undefined ? { rot: c.spec.doodad.rot } : {}),
      });
    }
    // Window cells get a frame doodad (the arrow-slit sill dressing) oriented
    // along the wall run they sit in — draw-free w.r.t. rng.
    if (c.spec.region === 'window') {
      const wallish = (cx: number, cy: number): boolean => {
        const ch = rows[cy]?.[cx];
        const spec = ch ? legendCell(ch, def.legend) : undefined;
        return !!spec?.region;
      };
      const horizontal = wallish(c.cx - 1, c.cy) || wallish(c.cx + 1, c.cy);
      ctx.doodads.push({ pos: p, radius: cell * 0.5, kind: 'window', rot: horizontal ? 0 : Math.PI / 2 });
    }
    if (c.spec.breakable) ctx.breakables.push({ id: c.spec.breakable, pos: p });
    if (c.spec.npc) ctx.npcs.push({ id: c.spec.npc, pos: p });
    // WAKE HERE: the plan claims the layout's arrival point (fresh copies —
    // the cell center is also a doodad pos when a plan co-authors both).
    if (c.spec.spawn) { placed.spawn = vec(p.x, p.y); ctx.spawnAt = vec(p.x, p.y); }
    if (c.spec.slot) {
      placed.slots.push({
        id: `${sid}/s${placed.slots.length}`, pos: p, kind: c.spec.slot.kind,
        capacity: c.spec.slot.capacity ?? 1, mods: c.spec.slot.mods,
        entry: c.spec.slot.entry ?? 'teleport', leash: c.spec.slot.leash,
        occupants: [],
      });
    }
  }

  // DEF-LEVEL dressing (props / breakables / npcs): the walls/props vocabulary
  // rides plan structures too — offsets hang off the plan's true CENTER exactly
  // as they hang off `at` on a legacy def. (The plan conversion dropped these
  // silently — the smith vanished from her own forge.) Draw-free.
  for (const prop of def.props ?? []) {
    ctx.doodads.push({
      pos: vec(center.x + prop.x, center.y + prop.y), radius: prop.radius ?? 12, kind: prop.kind,
      ...(prop.anchor ? { anchor: def.id } : {}),
      ...(prop.rot !== undefined ? { rot: prop.rot } : {}),
    });
  }
  for (const b of def.breakables ?? []) {
    ctx.breakables.push({ id: b.id, pos: vec(center.x + b.x, center.y + b.y) });
  }
  for (const n of def.npcs ?? []) {
    ctx.npcs.push({ id: n.id, pos: vec(center.x + n.x, center.y + n.y), ...(n.line ? { line: n.line } : {}), ...(n.tier ? { tier: n.tier } : {}), sid }); // sid = THE SPEECH GRAMMAR's company
  }
  // THE FOLK SEATS: recorded, never rolled here (generation draws nothing
  // for them — the world rolls each seat on its own per-day seed).
  (def.folk ?? []).forEach((fk, i) => {
    (ctx.folk ??= []).push({ pool: fk.pool, pos: vec(center.x + fk.x, center.y + fk.y), ...(fk.tier ? { tier: fk.tier } : {}), ...(fk.chance !== undefined ? { chance: fk.chance } : {}), key: `${sid}:folk${i}`, sid }); // sid = THE SPEECH GRAMMAR's company
  });

  // Door doodads: one per group, sized to span the breach.
  for (let gi = 0; gi < doorGroups.length; gi++) {
    const g = doorGroups[gi];
    const n = groupNormal(g.cells);
    const minCx = Math.min(...g.cells.map(c => c.cx)), maxCx = Math.max(...g.cells.map(c => c.cx));
    const minCy = Math.min(...g.cells.map(c => c.cy)), maxCy = Math.max(...g.cells.map(c => c.cy));
    const cellsRect = {
      x: rect.x + minCx * cell, y: rect.y + minCy * cell,
      w: (maxCx - minCx + 1) * cell, h: (maxCy - minCy + 1) * cell,
    };
    const pos = vec(cellsRect.x + cellsRect.w / 2, cellsRect.y + cellsRect.h / 2);
    const door: DoodadDoor = {
      id: `${sid}/d${gi}`, mode: g.mode.mode,
      cells: cellsRect, life: g.mode.life, dwell: g.mode.dwell,
      lesson: g.mode.lesson,
    };
    ctx.doodads.push({
      pos, radius: Math.max(cellsRect.w, cellsRect.h) / 2,
      kind: 'door', dir: Math.atan2(n.y, n.x), door,
      ...(def.buildingKit ? { furnishing: def.buildingKit.edge } : {}),
      // The slab IS the hitbox: flush with the wall line, thin as the bar
      // you see — not the old breach-spanning circle bulging into the yard.
      hitbox: doorSurfaceOf(cellsRect, n),
    });
    placed.doors.push({ door, pos, normal: n });
  }

  // CELL-RECT MERGER: rows of matching cells → runs → vertically stacked
  // rects. Roofs, floors and paved courtyards all reduce through it.
  const mergeCells = (member: (c: (typeof cells)[number]) => boolean): { x: number; y: number; w: number; h: number }[] => {
    const set = new Set(cells.filter(member).map(c => c.cy * planW + c.cx));
    const runs: { cx0: number; cx1: number; cy: number }[] = [];
    for (let cy = 0; cy < planH; cy++) {
      let start = -1;
      for (let cx = 0; cx <= planW; cx++) {
        if (cx < planW && set.has(cy * planW + cx)) { if (start < 0) start = cx; }
        else if (start >= 0) { runs.push({ cx0: start, cx1: cx - 1, cy }); start = -1; }
      }
    }
    const merged: { cx0: number; cx1: number; cy0: number; cy1: number }[] = [];
    for (const run of runs) {
      const prev = merged.find(m => m.cx0 === run.cx0 && m.cx1 === run.cx1 && m.cy1 === run.cy - 1);
      if (prev) prev.cy1 = run.cy;
      else merged.push({ cx0: run.cx0, cx1: run.cx1, cy0: run.cy, cy1: run.cy });
    }
    return merged.map(m => ({
      x: rect.x + m.cx0 * cell, y: rect.y + m.cy0 * cell,
      w: (m.cx1 - m.cx0 + 1) * cell, h: (m.cy1 - m.cy0 + 1) * cell,
    }));
  };
  // Roofs: interior, not courtyard, NOT doors — a roofed gate hides the
  // closed-gate art + its guard's health bar exactly while the door render
  // matters most.
  if (def.roofs === 'auto') {
    placed.roofs = mergeCells(c => !!c.spec.interior && !c.spec.courtyard && !c.spec.door);
  }
  // Floors run under the whole interior AND through its doorways (a
  // threshold is floored); paved courtyards merge separately.
  if (def.floorStyle) {
    placed.floors = mergeCells(c => !!(c.spec.interior || c.spec.door));
  }
  if (def.courtyardFloorStyle) {
    placed.courtyards = mergeCells(c => !!c.spec.courtyard);
  }

  // THE ROOM LEDGER (PlacedRoom): flood the plan's interior floor into
  // 4-connected components and audit each component's boundary — a door or a
  // see-through blocker (window/parapet) is an APERTURE, a sight-blocking
  // region is a sealed wall, and anything else (courtyard, open plan edge,
  // unregistered char) is an OPEN GAP that unseals the room. Pure derivation,
  // no draws, run for every plan structure — so confineVision:'rooms' (and
  // any future consumer) reads one truth instead of re-deriving geometry.
  {
    const specAt = new Map<number, (typeof cells)[number]>();
    for (const c of cells) specAt.set(c.cy * planW + c.cx, c);
    const isMember = (c: (typeof cells)[number] | undefined): boolean =>
      !!c && !!c.spec.interior && !c.spec.courtyard && !c.spec.door
      && !(c.spec.region && regionKind(c.spec.region)?.walkable === false); // a closet under the stairs is no floor
    const doorGroupOf = new Map<number, number>();
    for (let gi = 0; gi < doorGroups.length; gi++) {
      for (const dc of doorGroups[gi].cells) doorGroupOf.set(dc.cy * planW + dc.cx, gi);
    }
    const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    const seen = new Set<number>();
    for (const c of cells) {
      const k0 = c.cy * planW + c.cx;
      if (seen.has(k0) || !isMember(c)) continue;
      const comp = new Set<number>();
      const queue = [k0];
      seen.add(k0);
      while (queue.length) {
        const k = queue.pop()!;
        comp.add(k);
        const cx = k % planW, cy = (k - cx) / planW;
        for (const [dx, dy] of STEPS) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= planW || ny >= planH) continue;
          const nk = ny * planW + nx;
          if (!seen.has(nk) && isMember(specAt.get(nk))) { seen.add(nk); queue.push(nk); }
        }
      }
      let enclosed = true;
      const doorIdx = new Set<number>();
      const windows: PlacedRoom['windows'] = [];
      const winSeen = new Set<number>();
      for (const k of comp) {
        const cx = k % planW, cy = (k - cx) / planW;
        for (const [dx, dy] of STEPS) {
          const nx = cx + dx, ny = cy + dy;
          const nk = ny * planW + nx;
          if (comp.has(nk)) continue;
          const inPlan = nx >= 0 && ny >= 0 && nx < planW && ny < planH;
          const n = inPlan ? specAt.get(nk) : undefined;
          if (n?.spec.door) {
            const gi = doorGroupOf.get(nk);
            if (gi !== undefined) doorIdx.add(gi);
            continue;
          }
          const rk = n?.spec.region ? regionKind(n.spec.region) : undefined;
          if (rk && !rk.walkable) {
            // Sealed either way — a wall keeps the dark, a see-through
            // blocker (window/parapet) is recorded as an aperture the veil
            // spills sight through.
            if (!rk.blocksSight && !winSeen.has(nk)) {
              winSeen.add(nk);
              const r = cellRect(nx, ny);
              windows.push({ x: r.x0, y: r.y0, w: r.x1 - r.x0, h: r.y1 - r.y0, nx: dx, ny: dy });
            }
            continue;
          }
          enclosed = false;
        }
      }
      (placed.rooms ??= []).push({
        rects: mergeCells(cc => comp.has(cc.cy * planW + cc.cx)),
        doors: [...doorIdx], windows, enclosed,
      });
    }
  }

  // THE STOREY LEDGER (engine/storeys.ts): each story's floor and hanging-wall
  // rects (merged through the same cell merger), its archways as PlacedDoor
  // records (open forever, never a doodad — the veil punches them, the
  // ledger counts them), and its own room flood: a storey room's rim is a
  // storey wall (hung or the ground's), the plan's edge, or an archway;
  // the flight's cells and the landing are its floor.
  if (storeyRecords.length) {
    const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    for (const rec of storeyRecords) {
      const scratch = rec as unknown as { floorIdx: Set<number>; wallIdx: Set<number>; sealIdx: Set<number>; archCells: { cx: number; cy: number }[] };
      const { floorIdx, wallIdx, sealIdx, archCells } = scratch;
      rec.floors = mergeCells(c => floorIdx.has(c.cy * planW + c.cx));
      rec.walls = mergeCells(c => wallIdx.has(c.cy * planW + c.cx));
      // Archways: one PlacedDoor per cell (a doorway is one cell wide upstairs).
      const archIdx = new Map<number, number>();
      for (const ac of archCells) {
        const r = cellRect(ac.cx, ac.cy);
        // The arch's normal: toward whichever neighbor is NOT storey floor
        // along the wall it pierces (a doorway on a room's south wall opens
        // south); default south.
        let n = vec(0, 1);
        for (const [dx, dy] of STEPS) {
          const nk = (ac.cy + dy) * planW + (ac.cx + dx);
          if (floorIdx.has(nk)) { n = vec(-dx, -dy); }
        }
        const door: DoodadDoor = {
          id: `${sid}:storey${rec.tier}:arch${rec.doors.length}`, mode: 'sealed', open: true,
          cells: { x: r.x0, y: r.y0, w: r.x1 - r.x0, h: r.y1 - r.y0 },
        };
        archIdx.set(ac.cy * planW + ac.cx, rec.doors.length);
        rec.doors.push({ door, pos: cellCenter(ac.cx, ac.cy), normal: n });
      }
      // The room flood over the story's floor cells.
      const seen = new Set<number>();
      for (const k0 of floorIdx) {
        if (seen.has(k0)) continue;
        const comp = new Set<number>();
        const queue = [k0];
        seen.add(k0);
        while (queue.length) {
          const k = queue.pop()!;
          comp.add(k);
          const cx = k % planW, cy = (k - cx) / planW;
          for (const [dx, dy] of STEPS) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= planW || ny >= planH) continue;
            const nk = ny * planW + nx;
            if (!seen.has(nk) && floorIdx.has(nk)) { seen.add(nk); queue.push(nk); }
          }
        }
        let enclosed = true;
        const doorIdx = new Set<number>();
        for (const k of comp) {
          const cx = k % planW, cy = (k - cx) / planW;
          for (const [dx, dy] of STEPS) {
            const nx = cx + dx, ny = cy + dy;
            const nk = ny * planW + nx;
            if (comp.has(nk)) continue;
            const ai = archIdx.get(nk);
            if (ai !== undefined) { doorIdx.add(ai); continue; }
            const inPlan = nx >= 0 && ny >= 0 && nx < planW && ny < planH;
            if (!inPlan) continue; // the plan's edge is the building's outer wall
            if (sealIdx.has(nk)) continue; // a storey wall seals (hung, or the ground's own wall/door row)
            const g = cells.find(c => c.cx === nx && c.cy === ny);
            const gk = g?.spec.region ? regionKind(g.spec.region) : undefined;
            if (gk && gk.walkable === false && !g?.spec.door) continue; // the ground's wall seals both floors
            enclosed = false; // storey floor meeting open air / a ground doorway
          }
        }
        (rec.rooms ??= []).push({ rects: mergeCells(c => comp.has(c.cy * planW + c.cx)), doors: [...doorIdx], windows: [], enclosed });
      }
      delete (rec as unknown as { floorIdx?: unknown }).floorIdx;
      delete (rec as unknown as { wallIdx?: unknown }).wallIdx;
      delete (rec as unknown as { sealIdx?: unknown }).sealIdx;
      delete (rec as unknown as { archCells?: unknown }).archCells;
    }
    placed.storeys = storeyRecords;
    for (const d of storeyDoodads) ctx.doodads.push(d);
    for (const n of storeyNpcs) ctx.npcs.push({ ...n, sid }); // sid = THE SPEECH GRAMMAR's company (the storey's folk keep the house's)
    ctx.storeyLevels = Math.max(ctx.storeyLevels ?? 0, storeyRecords.length);
    // THE STAIRWAY FACE: one walk-over 'stairway' doodad per connected run of
    // storey_stair cells, sized to the run and turned to climb toward the
    // landing it meets (the '^' cells at its head) — the drawn flight over
    // the crossing the tier fabric walks.
    const stairIdx = new Set<number>();
    for (const c of cells) if (c.spec.region === 'storey_stair') stairIdx.add(c.cy * planW + c.cx);
    const seenS = new Set<number>();
    for (const k0 of stairIdx) {
      if (seenS.has(k0)) continue;
      const comp: number[] = [];
      const queue = [k0];
      seenS.add(k0);
      while (queue.length) {
        const k = queue.pop()!;
        comp.push(k);
        const cx = k % planW, cy = (k - cx) / planW;
        for (const [dx, dy] of STEPS) {
          const nk = (cy + dy) * planW + (cx + dx);
          if (stairIdx.has(nk) && !seenS.has(nk)) { seenS.add(nk); queue.push(nk); }
        }
      }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const k of comp) { const cx = k % planW, cy = (k - cx) / planW; x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy); }
      const centre = vec(rect.x + (x0 + x1 + 1) / 2 * cell, rect.y + (y0 + y1 + 1) / 2 * cell);
      let lx = 0, ly = 0, ln = 0;
      for (const c of cells) {
        if (c.spec.region !== 'storey_landing') continue;
        const near = comp.some(k => { const cx = k % planW, cy = (k - cx) / planW; return Math.abs(cx - c.cx) + Math.abs(cy - c.cy) === 1; });
        if (!near) continue;
        const p = cellCenter(c.cx, c.cy);
        lx += p.x; ly += p.y; ln++;
      }
      const rot = ln ? Math.atan2(ly / ln - centre.y, lx / ln - centre.x) : -Math.PI / 2;
      ctx.doodads.push({ pos: centre, radius: Math.max(x1 - x0 + 1, y1 - y0 + 1) * cell / 2, kind: 'stairway', rot });
    }
  }

  // FX LAYERS — the interwoven ground effects (a fire-laden siege: cinder floors
  // + ember vents INSIDE the castle). Doodads scattered over matching cells.
  // Door + slot cells are NEVER matched (a solid vent centered on a doorway
  // corks the breach forever — the door 'opens' but the disc still blocks),
  // and a blocking fx kind rejects spots overlapping already-placed solids.
  for (const fx of def.fx ?? []) {
    const matches = cells.filter(c =>
      !c.spec.door && !c.spec.slot
      && (fx.where === 'interior' ? (c.spec.interior || c.spec.courtyard)
        : fx.where === 'perimeter' ? c.spec.region === 'rampart'
          : c.char === fx.char));
    if (!matches.length) continue;
    const fxBlocks = !!doodadRule(fx.doodad.kind).blocksMove;
    const n = Math.round(ctx.rng.range(fx.countPer100Cells[0], fx.countPer100Cells[1]) * matches.length / 100);
    for (let i = 0; i < n; i++) {
      // Draws BEFORE the overlap filter, so a rejected spot never shifts the
      // sequence of later instances.
      const m = matches[ctx.rng.int(0, matches.length - 1)];
      const p = cellCenter(m.cx, m.cy);
      const jx = ctx.rng.range(-cell * 0.3, cell * 0.3), jy = ctx.rng.range(-cell * 0.3, cell * 0.3);
      const r = ctx.rng.range(fx.doodad.radius[0], fx.doodad.radius[1]);
      // Effect clones get a random cd phase so a castle's vents RIPPLE instead
      // of erupting in a synchronized full-castle barrage from tick 1.
      const cd = fx.doodad.effect ? ctx.rng.range(0, fx.doodad.effect.interval) : 0;
      const pos = vec(p.x + jx, p.y + jy);
      if (fxBlocks && overlapsSolidBefore(ctx, pos, r, ctx.doodads.length)) continue;
      ctx.doodads.push({
        pos, radius: r, kind: fx.doodad.kind,
        effect: fx.doodad.effect ? { ...fx.doodad.effect, cd } : undefined,
      });
    }
  }

  // APRON GUARANTEE: every door needs open ground just outside it, connected to
  // the zone entry ONCE ITS DOORS OPEN (A-9: the guard targets the APRON, never
  // the door cell — a carve through the wall would pre-breach every castle).
  // The apron is SEARCHED along the door's outward normal (a fixed offset can
  // land on a second wall line — the concentric fortress taught us that); blind
  // carves are allowed only OUTSIDE the footprint, so a wall is never breached.
  //
  // RESOLVE, THEN VERIFY. Resolution (searches, reverse flips, egress carves)
  // runs for EVERY door before any verdict is spoken: a door's egress carve is
  // part of standing the structure up, and an interior door judged before a
  // later perimeter door had carved its way out reads as stranded when the
  // finished stamp is whole (the metropolis townhouse jammed in manor mass:
  // d0 warned, then d1's stub reached daylight and healed the very island the
  // warn described). The verdicts below judge the SAME predicate on the
  // topology the stamp actually leaves behind — carves only ever ADD ground,
  // so deferral can silence a premature warn, never invent a pass.
  const resolvedAprons: (Vec2 | null)[] = [];
  for (let gi = 0; gi < doorGroups.length; gi++) {
    const pd = placed.doors[gi];
    const searchAlong = (nx: number, ny: number): Vec2 | null =>
      apronMarch((x, y) => grid.isWalkable(x, y), pd.pos, vec(nx, ny), cell);
    let apron: Vec2 | null = searchAlong(pd.normal.x, pd.normal.y);
    if (!apron) {
      // Which side does the recorded normal face? A PERIMETER door's apron
      // lives OUTSIDE the footprint — when its outward span is pre-existing
      // rock (a grid layout), carve egress rather than trying the reverse:
      // the reverse search always finds the structure's own interior floor,
      // which would leave the gate sealed in rock with its normal flipped
      // INTO the keep (and the carve branch could never run).
      const p = vec(pd.pos.x + pd.normal.x * cell * APRON_CELLS, pd.pos.y + pd.normal.y * cell * APRON_CELLS);
      const outside = p.x < rect.x || p.x > rect.x + rect.w || p.y < rect.y || p.y > rect.y + rect.h;
      if (outside) {
        // Perimeter door into pre-existing rock (a grid layout): carve egress.
        grid.fillDisc(p.x, p.y, cell, 'ground');
        const far = vec(p.x + pd.normal.x * cell * 4, p.y + pd.normal.y * cell * 4);
        grid.carveCorridor(p.x, p.y, far.x, far.y, cell * 0.8);
        apron = p;
      } else {
        // The REVERSE side: an interior door opens into a room either way —
        // if the derived normal faced masonry, the working side becomes the
        // normal (guards, apron requirements, open-doors topology read it).
        const back = searchAlong(-pd.normal.x, -pd.normal.y);
        if (back) {
          pd.normal.x *= -1;
          pd.normal.y *= -1;
          apron = back;
        }
      }
    }
    resolvedAprons.push(apron);
  }
  for (let gi = 0; gi < doorGroups.length; gi++) {
    const pd = placed.doors[gi];
    const apron = resolvedAprons[gi];
    if (!apron) {
      // Once per def+door — a generator gap repeats identically on every
      // mint of that blueprint; the first line says everything.
      const key = `${def.id}/d${gi}`;
      if (!apronWarned.has(key)) {
        apronWarned.add(key);
        console.warn(`[structures] ${sid}: door ${pd.door.id} has no walkable apron along either normal (authoring/generator gap)`);
      }
      continue;
    }
    if (grid.reachable && !grid.reachable(ctx.entry, apron)) {
      console.warn(`[structures] ${sid}: door ${pd.door.id} apron not reachable from entry (open-doors topology)`);
    }
  }

  // NOW seal the doors: paint their cells rampart (closed). Opening a door
  // (setDoorState) repaints exactly these cells back to floor.
  for (const c of doorCells) {
    const r = cellRect(c.cx, c.cy);
    grid.fillRegion(r.x0, r.y0, r.x1, r.y1, 'rampart');
  }

  (ctx.structures ??= []).push(placed);
  ctx.pois.push(center);
  if (def.garrison) {
    ctx.garrisons.push({ pos: center, faction: def.garrison, size: def.garrisonSize ?? [3, 5] });
  }
  completeRequiredStructure(ctx, required, placed);
  if (audit) {
    audit.terminal = 'placed'; audit.after = ctx.rng.snapshot();
    audit.placed = { id: placed.id, defId: placed.defId, rect: { ...placed.rect } };
  }
  return placed;
}

/** Build a structure's SOLID pieces (wall posts + props) as world-space doodads,
 *  for stamping a structure into a LIVE arena AFTER generation. Used by the
 *  Crusade, which decides a zone's structures at LOAD time from its influence
 *  tier (camp → fortress → labyrinth-city), not at zone-mint. Returns only the
 *  doodads; the caller spawns whatever garrison it wants with full control. Pure
 *  (no GenCtx, no rng), so it reproduces identically each visit. */
export function structureDoodads(s: StructureDef, at: Vec2): Doodad[] {
  // PLAN defs are gen-time only (they need the grid painter + deterministic ids);
  // a runtime materializer (Crusade/Holdfast) must use walls/props defs — loud
  // guard so a def wired into the wrong path fails visibly, not silently empty.
  if (s.plan || s.generator) {
    console.warn(`[structures] '${s.id}' is a PLAN structure — structureDoodads (runtime path) cannot raise it; use a walls/props def`);
    return [];
  }
  const out: Doodad[] = [];
  const segR = 11;
  for (const strip of s.walls ?? []) {
    const steps = Math.max(1, Math.round(strip.length / (segR * 1.8)));
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * strip.length;
      out.push({
        pos: vec(at.x + strip.x + (strip.dir === 'h' ? t : 0),
          at.y + strip.y + (strip.dir === 'v' ? t : 0)),
        radius: segR, kind: 'wall',
      });
    }
  }
  for (const prop of s.props ?? []) {
    out.push({
      pos: vec(at.x + prop.x, at.y + prop.y), radius: prop.radius ?? 12, kind: prop.kind,
      ...(prop.anchor ? { anchor: s.id } : {}),
      ...(prop.rot !== undefined ? { rot: prop.rot } : {}),
    });
  }
  return out;
}

// STAMP REGISTRY — the open dispatch that replaced the closed switch. Every
// built-in case below registers a VERBATIM closure (same functions, same
// per-kind default args), so the rng draw sequence for existing layouts is
// byte-identical (golden-seed verified). A package adds a set-piece with ONE
// registerStamp call; boot validation (validateStamps) checks every layout
// entry in ZONES/TILESETS against the live registry, so the safety net the
// closed union provided lives on as a loud warning instead of a compile error.
export type StampHandler = ((ctx: GenCtx, spec: StampSpec) => void) & { decorationKind?: DoodadKind };

const STAMP_HANDLERS: Record<string, StampHandler> = {};
const DECORATION_STAMPS = new Set<string>();

/** Register a set-piece stamp under an open-string kind (see StampKind). */
export function registerStamp(id: string, h: StampHandler, decoration = false): void {
  if (STAMP_HANDLERS[id]) console.warn(`[stamps] re-registering stamp '${id}' — overriding`);
  STAMP_HANDLERS[id] = h;
  if (decoration) DECORATION_STAMPS.add(id); else DECORATION_STAMPS.delete(id);
}

/** Opt-in scenery handlers preserve terrain, routes, POIs and gameplay lists.
 * Single-doodad helpers qualify automatically, except registered sidezone doors. */
export function isDecorationStamp(id: string): boolean {
  const kind = STAMP_HANDLERS[id]?.decorationKind;
  return DECORATION_STAMPS.has(id) || (kind !== undefined && !isSidezoneEntranceKind(kind) && !doodadRule(kind).seedPaired);
}

/** Is a stamp kind registered? (Boot validation for layout refs.) */
export function hasStamp(id: string): boolean { return id in STAMP_HANDLERS; }

const unknownStampWarned = new Set<string>();

/** Apron-gap warns fire ONCE per def+door (`<defId>/d<n>`): a generator gap
 *  repeats identically on every mint of that blueprint — one line suffices. */
const apronWarned = new Set<string>();
const unknownFieldWarned = new Set<string>();

/** Compile a WHERE band into a fieldGate (the strata gate findSpot reads).
 *  Shared by stamp() and composition-site resolution so both speak the same
 *  vocabulary. Unknown fields warn once and gate nothing — a band that failed
 *  to load degrades to ungated placement, never to a dead entry. */
function compileFieldGate(ctx: GenCtx, where: WhereSpec | undefined): GenCtx['fieldGate'] {
  if (!where) return undefined;
  const factory = GEN_FIELDS[where.field];
  if (!factory) {
    if (!unknownFieldWarned.has(where.field)) {
      unknownFieldWarned.add(where.field);
      console.warn(`[genfields] layout entry references unregistered field '${where.field}' — band ignored`);
    }
    return undefined;
  }
  return {
    sample: factory(ctx, where.params ?? {}),
    min: where.min ?? 0,
    max: where.max ?? Infinity,
  };
}

export function stamp(ctx: GenCtx, spec: StampSpec): void {
  const h = STAMP_HANDLERS[spec.kind];
  if (!h) {
    if (!unknownStampWarned.has(spec.kind)) {
      unknownStampWarned.add(spec.kind);
      console.warn(`[stamps] layout references unregistered stamp '${spec.kind}' — skipped`);
    }
    return;
  }
  // The stamp's rule relaxations ride the ctx for the duration of the handler
  // (read by clearOf/inReserved/findSpot); doodads born under a 'portalClear'
  // waiver are tagged keep so the convex portal-clear splice spares them.
  const n0 = ctx.doodads.length;
  // SAVE/RESTORE the transients (not clear-to-undefined): a future composite
  // handler that re-enters stamp() must hand the outer stamp its band and
  // relaxations back, and a throwing field factory must not leak ruleOver.
  const prevRule = ctx.ruleOver;
  const prevGate = ctx.fieldGate;
  const prevBlend = ctx.blendSide;
  try {
    ctx.ruleOver = spec.rules;
    // WHERE band: compile the spec's strata gate once for the handler's whole
    // run (findSpot reads it after every legacy check). Unset bounds are
    // UNBOUNDED (min ?? 0, max ?? Infinity): `{field:'radial', min:0.6}`
    // means "the rim, however far it runs", not "up to 1".
    ctx.fieldGate = compileFieldGate(ctx, spec.where);
    // BLEND side (the blend fabric): which end of a blended zone this entry
    // belongs to — findSpot dither-gates its sitings against the weight
    // field. 'any'/untagged rows (and every row in unblended zones) pass
    // ungated, byte-identical to today.
    ctx.blendSide = ctx.blendField && (spec.blend === 'base' || spec.blend === 'with')
      ? (spec.blend === 'with' ? 1 : 0) : undefined;
    h(ctx, spec);
  } finally {
    ctx.ruleOver = prevRule;
    ctx.fieldGate = prevGate;
    ctx.blendSide = prevBlend;
  }
  if (spec.rules?.ignore?.includes('portalClear')) {
    for (let i = n0; i < ctx.doodads.length; i++) ctx.doodads[i].keep = true;
  }
  // Coherence waivers ride the SAME discipline as `keep`: pieces born under a
  // stamp that deliberately ignored 'clearway'/'habitat' carry the tag, so
  // the matching sweep and genqa invariant spare exactly the authored set.
  const waived = (['clearway', 'habitat'] as const)
    .filter(t => spec.rules?.ignore?.includes(t));
  if (waived.length) {
    for (let i = n0; i < ctx.doodads.length; i++) {
      const d = ctx.doodads[i];
      d.waive = [...new Set([...(d.waive ?? []), ...waived])];
    }
  }
  // TERRAIN SWALLOWS SCATTER: a stamp that lays ENGULFING terrain (chasm
  // ravines/pools — DoodadRule.swallowsSolids) removes earlier solids and
  // triggers its discs now cover: a boulder hovering over a freshly-cut pit is
  // a draw error, not composition. Water/mud deliberately keep LAPPING their
  // boulders (their rule stays false); rule-breaker stamps' `keep` doodads and
  // reserved structure footprints are spared. Draw-free (no rng) — zones
  // without an engulf overlap stay byte-identical.
  let frame = n0; // where this stamp's own doodads begin — shifts as pre-stamp doodads splice out
  for (let i = frame; i < ctx.doodads.length; i++) {
    const blob = ctx.doodads[i];
    if (!doodadRule(blob.kind).swallowsSolids) continue;
    for (let j = frame - 1; j >= 0; j--) {
      const s = ctx.doodads[j];
      const cls = doodadRule(s.kind).overlap;
      if (s.keep || (cls !== 'solid' && cls !== 'trigger')) continue;
      if (inReserved(ctx, s.pos, s.radius)) continue;
      if (dist(s.pos, blob.pos) >= blob.radius - s.radius * 0.2) continue;
      if (doodadRule(s.kind).seedPaired) {
        let ordinal = 0;
        for (let k = 0; k < j; k++) if (ctx.doodads[k].kind === s.kind) ordinal++;
        if (ordinal < ctx.caveSeeds.length) ctx.caveSeeds.splice(ordinal, 1);
      }
      ctx.doodads.splice(j, 1);
      i--; frame--; // everything at or above j shifted down one
    }
  }
}

// DEFAULT SIZE RANGES are deliberately WIDE (roughly ±40% past the old
// bounds, skewed larger): the same stamp rolls a puddle in one zone and a
// proper lake in the next, a pebble field here and a boulder run there —
// terrain features stop reading as same-sized cookie cutters. A layout entry
// that wants a tight band still overrides via `spec.radius`.
registerStamp('rocks', (ctx, spec) => stampRock(ctx, spec.radius ?? [14, 58]), true);
registerStamp('cliff', (ctx) => stampCliff(ctx));
registerStamp('mud', (ctx) => stampBlob(ctx, 'mud', [20, 62], [5, 9], false));
registerStamp('swamp', (ctx) => stampBlob(ctx, 'swamp', [24, 68], [7, 12], false));
registerStamp('bog', (ctx) => stampBlob(ctx, 'bog', [22, 60], [5, 9], false));
registerStamp('water', (ctx, spec) => stampBlob(ctx, 'water', spec.radius ?? [26, 92], [6, 12], false));
registerStamp('ice', (ctx) => stampBlob(ctx, 'ice', [26, 80], [6, 11], false));
registerStamp('chasm', (ctx) => stampBlob(ctx, 'chasm', [28, 76], [6, 12], true));
registerStamp('ravine', (ctx) => stampRavine(ctx));
registerStamp('river', (ctx) => stampRiver(ctx));
registerStamp('ruin', (ctx, spec) => stampRuin(ctx, spec));
registerStamp('camp', (ctx, spec) => stampCamp(ctx, spec));
registerStamp('trees', (ctx, spec) => stampTree(ctx, spec.radius ?? [12, 30]), true);
registerStamp('grove', (ctx) => stampGrove(ctx));
registerStamp('grass', (ctx) => stampBlob(ctx, 'grass', [16, 54], [4, 8], false), true);
registerStamp('brush', (ctx) => stampBlob(ctx, 'brush', [20, 56], [3, 6], false), true);
registerStamp('sand', (ctx) => stampBlob(ctx, 'sand', [24, 72], [5, 9], false));
// Desert heat: shimmering-air patches (scorch-bar feed fields — World.updateScorch).
registerStamp('heat_shimmer', (ctx, spec) => stampBlob(ctx, 'heat_shimmer', spec.radius ?? [40, 85], [2, 4], false));
/** THE DOOR GUARANTEE's forced seat (the cave ladder's precedent at the
 *  generateLayout tail, generalized to the STAMP moment — batch 25): a
 *  layout row that PROMISES a sidezone door (registered entrance kinds —
 *  taproot/crypt gates, the vault stairs) must not lose it to a crowded
 *  floor. stampSingle's 26 tries starve against packed recipes — measured:
 *  stalkwood (forestCoverDeep 0.85, and the gate rule's 420 solid spacing
 *  rejects nearly every sample) placed ZERO of its promised [1,1] taproot
 *  gates across a 10-seed census — and a silently missing door severs
 *  load-bearing ways (sidezone mouths, the rooted web's ladder). The seat
 *  is found DRAW-FREE (pure geometry, no rng — the precedent's own
 *  discipline, so zones whose stamps place naturally stay byte-identical
 *  by construction): an exhaustive lattice scan takes the farthest
 *  standing point from the entry that clears the border/portal law
 *  (clearOf), reserved rects, blocking bodies, and sibling doors (the
 *  relocate pass's own 90u separation). The rule's SPACING preference is
 *  deliberately relaxed here — the promise outranks the preference.
 *  Seating at the stamp (not the tail) keeps ordering whole: the
 *  under-tier relocate still gets to sink a forced gate onto its story. */
function doorGuaranteeSeat(ctx: GenCtx, r: number): Vec2 | null {
  // ONE bucket pass over the doodad list (a packed forest holds thousands —
  // the naive per-point some() cost real milliseconds per starved mint):
  // every blocking body is filed into each cell its rejection disc overlaps
  // (blockers at r+8+radius; sibling doors at the relocate pass's 90u), so
  // each lattice point consults only its own cell. Still draw-free.
  const cell = 150;
  const bc = Math.max(1, Math.ceil(ctx.arena.w / cell));
  const br = Math.max(1, Math.ceil(ctx.arena.h / cell));
  const buckets: { x: number; y: number; rr: number }[][] = Array.from({ length: bc * br }, () => []);
  const put = (x: number, y: number, rr: number): void => {
    const x0 = Math.max(0, Math.floor((x - rr) / cell)), x1 = Math.min(bc - 1, Math.floor((x + rr) / cell));
    const y0 = Math.max(0, Math.floor((y - rr) / cell)), y1 = Math.min(br - 1, Math.floor((y + rr) / cell));
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) buckets[gy * bc + gx].push({ x, y, rr });
  };
  for (const d of ctx.doodads) {
    const blocks = doodadRule(d.kind).blocksMove;
    const door = isSidezoneEntranceKind(d.kind);
    if (!blocks && !door) continue;
    put(d.pos.x, d.pos.y, Math.max(blocks ? r + 8 + d.radius : 0, door ? 90 : 0));
  }
  let best: Vec2 | null = null;
  let bd = -1;
  const step = 60;
  // THE RIM LAW: the farthest-from-entry preference LOVES corners, exactly
  // the ground an ellipse rim seals off — the lattice must skip them or the
  // guarantee itself seats dead doors. Rect zones: every lattice point
  // passes; draw-free either way.
  const rim = boundsOf(ctx.arena);
  for (let y = BORDER + 30; y < ctx.arena.h - BORDER; y += step) {
    for (let x = BORDER + 30; x < ctx.arena.w - BORDER; x += step) {
      const p = vec(x, y);
      if (!insideBounds(p, 28, rim)) continue;
      if (!clearOf(ctx, p, r, true)) continue;
      if (inReserved(ctx, p, r)) continue;
      if (ctx.walk && !ctx.walk.isWalkable(x, y)) continue;
      const bk = buckets[Math.floor(y / cell) * bc + Math.floor(x / cell)];
      if (bk.some(b => (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y) < b.rr * b.rr)) continue;
      const d0 = dist(p, ctx.entry);
      if (d0 > bd) { bd = d0; best = p; }
    }
  }
  return best;
}

// The doodad kingdom (round 4): singles place like trees; patches blob.
// Exported: data-side kits (formations.ts, packages) register their own
// simple scatters through the same helper the base kinds use.
export const stampSingle = (kind: DoodadKind, dflt: [number, number]) =>
  Object.assign((ctx: GenCtx, spec: StampSpec): void => {
    const r = ctx.rng.range((spec.radius ?? dflt)[0], (spec.radius ?? dflt)[1]);
    const p = findSpot(ctx, r, true, doodadRule(kind).spacing ?? 0, true, kind);
    if (p) {
      const rot = ctx.rng.range(0, Math.PI * 2);
      // THE RIM LAW (task_e2243782): findSpot samples the RECT, but the
      // ellipse rim is a move-time confine — a DWELL door landed beyond it
      // is a dead door (drawn on ground no body can reach). Such a door
      // falls through to the guarantee reseat below; the rot draw stands
      // regardless so every later stamp's dice hold. Scenery keeps the
      // classic seat; rect zones never fire.
      if (!isSidezoneEntranceKind(kind) || insideBounds(p, 28, boundsOf(ctx.arena))) {
        ctx.doodads.push({ pos: p, radius: r, kind, rot });
        return;
      }
    }
    // THE DOOR GUARANTEE (doorGuaranteeSeat above): a starved SIDEZONE door
    // is forced draw-free onto standing ground and joins mustReach so the
    // reachability invariant carves to it; scenery kinds keep the classic
    // silent drop (density texture, not a promise). A zone with no standing
    // ground anywhere is named LOUD — never a silent missing door again.
    if (!isSidezoneEntranceKind(kind)) return;
    const seat = doorGuaranteeSeat(ctx, r);
    if (!seat) {
      console.warn(`[stamps] door guarantee: no standing ground anywhere for promised '${kind}' — the door is dropped`);
      return;
    }
    ctx.doodads.push({ pos: seat, radius: r, kind });
    (ctx.mustReach ??= []).push(seat);
  }, { decorationKind: kind });
registerStamp('dead_tree', stampSingle('dead_tree', [14, 26]));
registerStamp('stump', stampSingle('stump', [9, 15]));
registerStamp('log', stampSingle('log', [12, 20]));
registerStamp('cactus', stampSingle('cactus', [10, 18]));
registerStamp('dune_crest', stampSingle('dune_crest', [24, 40]));
registerStamp('salt_pillar', stampSingle('salt_pillar', [10, 16]));
registerStamp('glass_shard', stampSingle('glass_shard', [8, 14]));
registerStamp('bone_arch', stampSingle('bone_arch', [22, 34]));
registerStamp('sun_awning', stampSingle('sun_awning', [26, 36]));
registerStamp('vault_gate', stampSingle('vault_gate', [26, 32]));
registerStamp('sepulcher_gate', stampSingle('sepulcher_gate', [26, 32]));
registerStamp('mirage_oasis', stampSingle('mirage_oasis', [44, 62]));
registerStamp('mirage_bastion', stampSingle('mirage_bastion', [50, 70]));
registerStamp('mirage_caravan', stampSingle('mirage_caravan', [44, 60]));
// Ruin furniture rows (clusters place these as pieces already; the buried
// vault's tileset rows scatter them straight, so they need stamps too).
registerStamp('broken_column', stampSingle('broken_column', [12, 17]));
registerStamp('ruin_plinth', stampSingle('ruin_plinth', [12, 16]));
registerStamp('geyser', stampSingle('geyser', [12, 17]));
registerStamp('brazier', stampSingle('brazier', [8, 11]));
registerStamp('standing_stone', stampSingle('standing_stone', [12, 20]));
registerStamp('bone_pile', stampSingle('bone_pile', [12, 22]));
// The rock grammar's kin: waymark cairns, gravel spills, standing pinnacles,
// and the composed BOULDER FIELD outcrop.
registerStamp('cairn', stampSingle('cairn', [11, 16]));
// The wayfarer kit: roadside & village-story singles.
registerStamp('weathered_statue', stampSingle('weathered_statue', [16, 24]));
registerStamp('wayshrine', stampSingle('wayshrine', [13, 18]));
registerStamp('gallows', stampSingle('gallows', [22, 30]));
// The parity-pass wayside kit: ley clocks, high-country stillness, and the
// poacher's tooth (its bite is a BrittleSpec — see DOODAD_RULES.rusted_snare).
registerStamp('chronolith', stampSingle('chronolith', [16, 24]));
registerStamp('meditation_cairn', stampSingle('meditation_cairn', [12, 16]));
registerStamp('rusted_snare', stampSingle('rusted_snare', [8, 11]));
// The Gloamwood croft kit: crooked canopy single (the recipe plants the
// mass; authored rows can still call one down), gourd tangles, the lone
// carved lantern, the hanged road's gibbets.
registerStamp('gloam_oak', stampSingle('gloam_oak', [38, 58]));
registerStamp('pumpkin_patch', (ctx, spec) => stampBlob(ctx, 'pumpkin_patch', spec.radius ?? [16, 30], [2, 4], false), true);
registerStamp('jack_o_lantern', stampSingle('jack_o_lantern', [9, 12]));
// The widdershin court's furniture: the bell stands alone; maddercaps puff
// in walkable clumps (their touch-rule in data/tracks.ts does the arguing);
// the mazing stone is an honest solid.
registerStamp('witch_bell', stampSingle('witch_bell', [14, 18]));
registerStamp('maddercap', (ctx, spec) => stampBlob(ctx, 'maddercap', spec.radius ?? [12, 20], [2, 4], false));
registerStamp('mazing_stone', (ctx, spec) => stampSolid(ctx, 'mazing_stone', spec.radius ?? [14, 20]), true);
registerStamp('hanging_cage', stampSingle('hanging_cage', [20, 27]));
registerStamp('fishing_rack', stampSingle('fishing_rack', [16, 24]));
registerStamp('charcoal_mound', stampSingle('charcoal_mound', [18, 28]));
registerStamp('scree', (ctx, spec) => stampBlob(ctx, 'scree', spec.radius ?? [18, 46], [3, 6], false), true);
registerStamp('rock_spire', (ctx, spec) => stampSolid(ctx, 'rock_spire', spec.radius ?? [14, 26]), true);
// The Karst Country's kit: stone trees ride the tree stamp (walk-under
// contract intact), the fallen bole and the watcher are singles/solids.
registerStamp('petrified_tree', (ctx, spec) => stampTree(ctx, spec.radius ?? [30, 48], 'petrified_tree'), true);
registerStamp('petrified_elder', stampSingle('petrified_elder', [44, 62]));
registerStamp('petrified_trunk', stampSingle('petrified_trunk', [16, 24]));
registerStamp('watcher_stone', (ctx, spec) => stampSolid(ctx, 'watcher_stone', spec.radius ?? [14, 20]), true);
// The mass fabric's standing argument (data/tracks.ts rule + bumperDome
// painter): walk-through trigger, so a single-place is honest — the rule's
// contact payload does the arguing, not the footprint.
registerStamp('sarsen_bumper', stampSingle('sarsen_bumper', [15, 19]));
// The grab fabric's staked ground (data/tracks.ts speed-gated contact
// rule + the impaler painter): walk-through trigger the same way — feet
// pick through free, HURLED bodies are shredded. Stand-sized on purpose
// (a needle disc lets a fast body slip between contact samples).
registerStamp('gore_stakes', stampSingle('gore_stakes', [16, 22]));
registerStamp('boulder_field', (ctx) => stampBoulderField(ctx), true);
// Flora clarity: fruiting bush clumps + feathery fern understory.
registerStamp('berry_bush', (ctx, spec) => stampBlob(ctx, 'berry_bush', spec.radius ?? [16, 34], [2, 4], false), true);
registerStamp('fern', (ctx, spec) => stampBlob(ctx, 'fern', spec.radius ?? [14, 30], [3, 6], false), true);
// The fungal kit: bracket shelves + toadstool huddles.
registerStamp('shelf_fungus', (ctx, spec) => stampSolid(ctx, 'shelf_fungus', spec.radius ?? [12, 22]), true);
registerStamp('toadstool', (ctx, spec) => stampBlob(ctx, 'toadstool', spec.radius ?? [10, 20], [2, 4], false), true);
// The brittle kit: pot huddles, fissured plugs, and the hidden face.
registerStamp('clay_pots', (ctx, spec) => stampBlob(ctx, 'clay_pots', spec.radius ?? [9, 14], [2, 4], false), true);
registerStamp('crumbling_wall', (ctx, spec) => stampSolid(ctx, 'crumbling_wall', spec.radius ?? [18, 30]), true);
// A SECRET WALL hides flush against something that reads as wall. GRID zones:
// scan for wall-adjacent walkable cells (deterministic order), pick one far
// from the entry with the zone rng — the pop carves a pocket INTO the face.
// CONVEX zones: tuck it against the flank of a big standing solid (cliff,
// boulder) — no carve to give, but the hidden cache still pays. Draw counts:
// one pick when candidates exist, none otherwise.
registerStamp('secret_wall', (ctx) => {
  const grid = ctx.walk instanceof GridWalkField ? ctx.walk : null;
  if (grid) {
    const cs = grid.cell;
    const spots: Vec2[] = [];
    for (let y = cs * 2; y < ctx.arena.h - cs * 2; y += cs) {
      for (let x = cs * 2; x < ctx.arena.w - cs * 2; x += cs) {
        if (!grid.isWalkable(x, y)) continue;
        if (dist(vec(x, y), ctx.entry) < 320) continue;
        if (inReserved(ctx, vec(x, y), 24)) continue;
        if (!grid.isWalkable(x + cs, y) || !grid.isWalkable(x - cs, y)
          || !grid.isWalkable(x, y + cs) || !grid.isWalkable(x, y - cs)) {
          spots.push(vec(x, y));
        }
      }
    }
    if (!spots.length) return;
    const p = spots[ctx.rng.int(0, spots.length - 1)];
    ctx.doodads.push({ pos: p, radius: 16, kind: 'secret_wall' });
    return;
  }
  const hosts = ctx.doodads.filter(d =>
    (d.kind === 'cliff' || d.kind === 'rock') && d.radius >= 28
    && dist(d.pos, ctx.entry) > 320 && !inReserved(ctx, d.pos, d.radius));
  if (!hosts.length) return;
  const host = hosts[ctx.rng.int(0, hosts.length - 1)];
  const ang = ctx.rng.range(0, Math.PI * 2);
  ctx.doodads.push({
    pos: vec(host.pos.x + Math.cos(ang) * (host.radius + 12),
      host.pos.y + Math.sin(ang) * (host.radius + 12)),
    radius: 16, kind: 'secret_wall',
  });
});
// The verdure FACE-CUT sites a brush knot on a lane-facing wall cell (grid
// zones — the verdure IS the wall its pop carves into); convex zones tuck it
// against a big standing solid like its stone twin above. Draw counts: one
// pick when candidates exist, none otherwise (the secret_wall discipline).
registerStamp('verdure_face', (ctx) => {
  const grid = ctx.walk instanceof GridWalkField ? ctx.walk : null;
  if (grid) {
    const cs = grid.cell;
    const spots: Vec2[] = [];
    for (let y = cs * 2; y < ctx.arena.h - cs * 2; y += cs) {
      for (let x = cs * 2; x < ctx.arena.w - cs * 2; x += cs) {
        if (!grid.isWalkable(x, y)) continue;
        if (dist(vec(x, y), ctx.entry) < 300) continue;
        if (inReserved(ctx, vec(x, y), 24)) continue;
        if (!grid.isWalkable(x + cs, y) || !grid.isWalkable(x - cs, y)
          || !grid.isWalkable(x, y + cs) || !grid.isWalkable(x, y - cs)) {
          spots.push(vec(x, y));
        }
      }
    }
    if (!spots.length) return;
    const p = spots[ctx.rng.int(0, spots.length - 1)];
    ctx.doodads.push({ pos: p, radius: 17, kind: 'verdure_face', rot: ctx.rng.range(0, Math.PI * 2) });
    return;
  }
  const hosts = ctx.doodads.filter(d =>
    (d.kind === 'thicket' || d.kind === 'rock' || d.kind === 'cliff') && d.radius >= 26
    && dist(d.pos, ctx.entry) > 300 && !inReserved(ctx, d.pos, d.radius));
  if (!hosts.length) return;
  const host = hosts[ctx.rng.int(0, hosts.length - 1)];
  const ang = ctx.rng.range(0, Math.PI * 2);
  ctx.doodads.push({
    pos: vec(host.pos.x + Math.cos(ang) * (host.radius + 12),
      host.pos.y + Math.sin(ang) * (host.radius + 12)),
    radius: 17, kind: 'verdure_face', rot: ctx.rng.range(0, Math.PI * 2),
  });
});
// The brittle kit, wave 2: hazard breakables (pop effects ride BrittleSpec).
registerStamp('gas_pod', stampSingle('gas_pod', [14, 20]));
registerStamp('burst_sac', stampSingle('burst_sac', [12, 18]));
registerStamp('puffcap_cluster', stampSingle('puffcap_cluster', [12, 17]));
registerStamp('burial_urn', stampSingle('burial_urn', [12, 16]));
registerStamp('kiln_urn', stampSingle('kiln_urn', [12, 16]));
registerStamp('crystal_cluster', stampSingle('crystal_cluster', [14, 20]));
registerStamp('icicle_cluster', stampSingle('icicle_cluster', [13, 19]));
// The crystal-country kit (the attunement pass): tall singing needles +
// treasure geodes — plain solids; the identity rides their rules
// (spire resonance toll, geode brittle spill) and painters.
registerStamp('crystal_spire', (ctx, spec) => stampSolid(ctx, 'crystal_spire', spec.radius ?? [16, 26]), true);
registerStamp('geode_shell', stampSingle('geode_shell', [15, 22]));
// The crystalline SWARD (the resplendence kit — rule + consumers in
// data/formations.ts): walk-through spikelet patches in the grass blob
// grammar, the shard country's edge coating. Registered here beside its
// family because stampBlob is deliberately internal.
registerStamp('shardgrass', (ctx, spec) => stampBlob(ctx, 'shardgrass', spec.radius ?? [14, 40], [3, 6], false));
// The spelunker kit: cavern furniture (strata fabric). Solids ride the rock
// grammar; sheets and pools merge as ground; the vein hunts a wall's foot
// (grid zones) or a standing stone's flank (convex) — the secret_wall
// discipline: one pick when candidates exist, none otherwise.
registerStamp('stalagmite', (ctx, spec) => stampSolid(ctx, 'stalagmite', spec.radius ?? [14, 26]), true);
registerStamp('dripstone_column', (ctx, spec) => stampSolid(ctx, 'dripstone_column', spec.radius ?? [16, 26]), true);
registerStamp('flowstone', (ctx, spec) => stampBlob(ctx, 'flowstone', spec.radius ?? [22, 44], [2, 4], false));
registerStamp('rimstone_pool', (ctx, spec) => stampBlob(ctx, 'rimstone_pool', spec.radius ?? [16, 30], [2, 3], false));
registerStamp('glowworm_veil', stampSingle('glowworm_veil', [18, 30]));
registerStamp('guano_heap', (ctx, spec) => stampBlob(ctx, 'guano_heap', spec.radius ?? [14, 26], [1, 3], false));
registerStamp('spelunker_pack', stampSingle('spelunker_pack', [10, 14]));
registerStamp('basalt_column', (ctx, spec) => stampSolid(ctx, 'basalt_column', spec.radius ?? [15, 26]), true);
registerStamp('crystal_vein', (ctx) => {
  const grid = ctx.walk instanceof GridWalkField ? ctx.walk : null;
  if (grid) {
    const cs = grid.cell;
    const spots: Vec2[] = [];
    for (let y = cs * 2; y < ctx.arena.h - cs * 2; y += cs) {
      for (let x = cs * 2; x < ctx.arena.w - cs * 2; x += cs) {
        if (!grid.isWalkable(x, y)) continue;
        if (dist(vec(x, y), ctx.entry) < 140) continue;
        if (inReserved(ctx, vec(x, y), 20)) continue;
        if (!grid.isWalkable(x + cs, y) || !grid.isWalkable(x - cs, y)
          || !grid.isWalkable(x, y + cs) || !grid.isWalkable(x, y - cs)) {
          spots.push(vec(x, y));
        }
      }
    }
    if (!spots.length) return;
    const p = spots[ctx.rng.int(0, spots.length - 1)];
    ctx.doodads.push({ pos: p, radius: 13, kind: 'crystal_vein', rot: ctx.rng.range(0, Math.PI * 2) });
    return;
  }
  // Convex hosts: crag mass at boulder scale — or a crystal_spire's flank at
  // the needle's own slimmer gauge (the shard country's standing bodies; its
  // surface zones starved veinless when only rock-family hosts counted —
  // the density census D3). Order still rules: a vein row must run AFTER
  // its hosts' rows (layout-tail; commons prepend).
  const hosts = ctx.doodads.filter(d =>
    ((d.kind === 'cliff' || d.kind === 'rock' || d.kind === 'rock_spire') && d.radius >= 24
      || d.kind === 'crystal_spire' && d.radius >= 15)
    && !inReserved(ctx, d.pos, d.radius));
  if (!hosts.length) return;
  const host = hosts[ctx.rng.int(0, hosts.length - 1)];
  const ang = ctx.rng.range(0, Math.PI * 2);
  ctx.doodads.push({
    pos: vec(host.pos.x + Math.cos(ang) * (host.radius + 10),
      host.pos.y + Math.sin(ang) * (host.radius + 10)),
    radius: 13, kind: 'crystal_vein', rot: ctx.rng.range(0, Math.PI * 2),
  });
});
// The bog set: mire dressing + the contracting-fume bloom.
registerStamp('sunken_log', stampSingle('sunken_log', [16, 24]));
registerStamp('marsh_wisp', stampSingle('marsh_wisp', [7, 10]));
registerStamp('peat_mound', stampSingle('peat_mound', [18, 26]));
registerStamp('venom_bloom', stampSingle('venom_bloom', [12, 16]));
// The scavenger-web dressing: graveland + mire singles, and the gels'
// poured shallows (a blob body like every liquid — the pour rule welds it).
registerStamp('gel_pool', (ctx, spec) => stampBlob(ctx, 'gel_pool', spec.radius ?? [30, 56], [3, 6], false));
registerStamp('sunken_stone', stampSingle('sunken_stone', [11, 17]));
registerStamp('black_obelisk', stampSingle('black_obelisk', [13, 19]));
registerStamp('tallow_stump', stampSingle('tallow_stump', [10, 15]));
registerStamp('barrow_mound', stampSingle('barrow_mound', [26, 40]));
registerStamp('hollow_log', stampSingle('hollow_log', [16, 26]));
registerStamp('bone_cairn', stampSingle('bone_cairn', [11, 16]));
// The storm-scar kit: glassed ground, branched glass, charged shards, blooms.
registerStamp('fulgurite', stampSingle('fulgurite', [11, 17]));
registerStamp('charged_crystal', stampSingle('charged_crystal', [9, 14]));
registerStamp('static_bloom', stampSingle('static_bloom', [10, 16]));
registerStamp('storm_glass', stampSingle('storm_glass', [16, 28]));
// The hive kit: the Seethe's spires through the solid path, litter as scatter.
registerStamp('hive_spire', (ctx, spec) => stampSolid(ctx, 'hive_spire', spec.radius ?? [16, 30]), true);
registerStamp('resin_node', stampSingle('resin_node', [10, 15]));
registerStamp('egg_clutch', stampSingle('egg_clutch', [10, 16]));
registerStamp('brood_husk', stampSingle('brood_husk', [11, 17]));
// The hell-steppes kit: horn-blade fins, the legions' stakes, titan chains,
// glowing crust-rents — and the abyssal rent, a FALL pit (the descent's
// void_chasm idiom: the stamp marks fall:true, the recovery does the physics).
registerStamp('hell_fin', (ctx, spec) => stampSolid(ctx, 'hell_fin', spec.radius ?? [18, 34]), true);
registerStamp('impaler_stake', stampSingle('impaler_stake', [12, 16]));
registerStamp('hell_chain', stampSingle('hell_chain', [9, 19]));
registerStamp('ember_fissure', stampSingle('ember_fissure', [16, 26]));
registerStamp('abyssal_rent', (ctx, spec) => {
  const band = spec.radius ?? [34, 66];
  const r = ctx.rng.range(band[0], band[1]);
  const p = findSpot(ctx, r, false, 44, true, 'abyssal_rent');
  if (p) ctx.doodads.push({ pos: p, radius: r, kind: 'abyssal_rent', fall: true });
});
// The Caul kit: the invader's anatomy (data/tilesets.ts 'caul') — solid
// fins/cables/sacs through the solid path (spacing + forbidOn honored),
// ground orifices and nerve-webs through the plain scatter.
registerStamp('chitin_fin', (ctx, spec) => stampSolid(ctx, 'chitin_fin', spec.radius ?? [16, 30]), true);
registerStamp('black_umbilic', (ctx, spec) => stampSolid(ctx, 'black_umbilic', spec.radius ?? [22, 30]), true);
registerStamp('caul_sac', (ctx, spec) => stampSolid(ctx, 'caul_sac', spec.radius ?? [12, 20]), true);
registerStamp('caul_eyes', stampSingle('caul_eyes', [12, 18]));
registerStamp('maw_pit', stampSingle('maw_pit', [26, 36]));
registerStamp('nerve_root', stampSingle('nerve_root', [20, 30]));
// The apothecary kit: brew-yard furniture (formations.ts herbalists_croft
// composes them) + the lone wellspring pool.
registerStamp('alembic', stampSingle('alembic', [10, 14]));
registerStamp('herb_rack', (ctx, spec) => stampSolid(ctx, 'herb_rack', spec.radius ?? [12, 16]), true);
registerStamp('cauldron', (ctx, spec) => stampSolid(ctx, 'cauldron', spec.radius ?? [12, 16]), true);
registerStamp('spring_pool', stampSingle('spring_pool', [34, 52]));
// The ossuary kit: bone dunes, reliquary shelf-walls, and the overflow pits —
// the Necropolis' interior vocabulary (data/tilesets.ts 'ossuary').
registerStamp('bone_mound', (ctx, spec) => stampSolid(ctx, 'bone_mound', spec.radius ?? [26, 48]), true);
registerStamp('ossuary_niche', (ctx, spec) => stampSolid(ctx, 'ossuary_niche', spec.radius ?? [18, 26]), true);
registerStamp('charnel_pit', stampSingle('charnel_pit', [26, 44]));
// The leyline + abyss kits: fonts and resonance nodes stand solid; conduits
// and cracks lay as ground glow (their chains come from formations).
registerStamp('ley_conduit', stampSingle('ley_conduit', [18, 28]));
registerStamp('ley_font', (ctx, spec) => stampSolid(ctx, 'ley_font', spec.radius ?? [14, 24]), true);
registerStamp('pyre_node', (ctx, spec) => stampSolid(ctx, 'pyre_node', spec.radius ?? [16, 22]), true);
registerStamp('gale_node', (ctx, spec) => stampSolid(ctx, 'gale_node', spec.radius ?? [16, 22]), true);
registerStamp('rime_node', (ctx, spec) => stampSolid(ctx, 'rime_node', spec.radius ?? [16, 22]), true);
registerStamp('stone_node', (ctx, spec) => stampSolid(ctx, 'stone_node', spec.radius ?? [16, 22]), true);
registerStamp('abyss_crack', stampSingle('abyss_crack', [20, 34]));
registerStamp('abyss_spine', (ctx, spec) => stampSolid(ctx, 'abyss_spine', spec.radius ?? [12, 22]), true);
// The colosseum's seats (recipe-placed in rings; the stamp keeps the kind a
// legal tileset row for any other builder that wants a bench of watchers).
registerStamp('crowd_row', stampSingle('crowd_row', [20, 28]));
// The river-of-flame kit: the forge-altar (cluster-anchored in practice; the
// stamp keeps it a legal tileset row), gibbet cages, banners, bone-pyres.
registerStamp('hellforge_anvil', (ctx, spec) => stampSolid(ctx, 'hellforge_anvil', spec.radius ?? [38, 46]), true);
registerStamp('soul_cage', stampSingle('soul_cage', [11, 15]));
registerStamp('demon_banner', stampSingle('demon_banner', [11, 15]));
registerStamp('pyre_heap', stampSingle('pyre_heap', [16, 24]));
// The River of Souls' wayside kit (layoutRecipes 'soulriver' + the
// river_of_souls tileset rows).
registerStamp('drowned_cairn', stampSingle('drowned_cairn', [12, 17]));
registerStamp('sunken_statue', stampSingle('sunken_statue', [16, 24]));
registerStamp('candle_raft', stampSingle('candle_raft', [8, 12]));
registerStamp('pale_rushes', (ctx, spec) => stampBlob(ctx, 'pale_rushes', spec.radius ?? [18, 34], [3, 6], false), true);
// The boundary-gate + durance kit (arch/pylon are composable-pushed in
// practice; their stamps keep them legal tileset rows).
registerStamp('gate_arch', stampSingle('gate_arch', [60, 80]));
registerStamp('gate_pylon', (ctx, spec) => stampSolid(ctx, 'gate_pylon', spec.radius ?? [20, 28]), true);
registerStamp('hate_brazier', stampSingle('hate_brazier', [8, 11]));
registerStamp('torture_rack', stampSingle('torture_rack', [16, 22]));
registerStamp('hate_idol', stampSingle('hate_idol', [14, 20]));
// The war-wound kit (the surface rift): the ground-scar pair.
registerStamp('hate_rent', stampSingle('hate_rent', [16, 26]));
registerStamp('hate_glass', (ctx, spec) => stampSolid(ctx, 'hate_glass', spec.radius ?? [18, 36]), true);
// The thorn kin: a lone gnarled briar tree (walk-under bramble crown).
registerStamp('briarwood', stampSingle('briarwood', [18, 30]));
// The undergrowth kit: the jungle's own scatter — cuttable plugs, sight-only
// curtains, emergent giants, root fins, and the gloom's own lights.
registerStamp('jungle_brush', stampSingle('jungle_brush', [22, 30]));
registerStamp('liana_veil', stampSingle('liana_veil', [26, 40]));
registerStamp('canopy_colossus', (ctx, spec) => stampTree(ctx, spec.radius ?? [64, 96], 'canopy_colossus'), true);
registerStamp('strangler_root', (ctx, spec) => stampSolid(ctx, 'strangler_root', spec.radius ?? [16, 28]), true);
registerStamp('jungle_bloom', stampSingle('jungle_bloom', [10, 14]));
// The sunken-ruin gate (usually composition-cluster-placed — this row exists
// for layouts that want a stray descent).
registerStamp('ruin_gate', stampSingle('ruin_gate', [26, 32]));
// The undergrowth kit, wave 2: the fringe is recipe-placed along wall faces
// (these rows serve layouts that want strays); coils usually arrive as the
// vine_mass formation.
registerStamp('verdure_fringe', stampSingle('verdure_fringe', [13, 19]));
registerStamp('vine_coil', stampSingle('vine_coil', [15, 20]));
// The Aetherial kit: cloud furniture + the choir's marble.
registerStamp('cloud_billow', stampSingle('cloud_billow', [22, 44]));
registerStamp('aether_crystal', stampSingle('aether_crystal', [13, 22]));
registerStamp('seraph_statue', stampSingle('seraph_statue', [16, 24]));
registerStamp('harp_pillar', stampSingle('harp_pillar', [10, 14]));
registerStamp('prayer_bell', stampSingle('prayer_bell', [9, 12]));
// The High Heavens kit: monuments of the courts.
registerStamp('spire_of_dawn', stampSingle('spire_of_dawn', [26, 36]));
registerStamp('aureate_brazier', stampSingle('aureate_brazier', [9, 12]));
// The Driftways kit: wind furniture.
registerStamp('zephyr_totem', stampSingle('zephyr_totem', [11, 15]));
registerStamp('sky_lantern', stampSingle('sky_lantern', [8, 11]));
registerStamp('mist_font', stampSingle('mist_font', [14, 18]));
registerStamp('skyglass_spur', stampSingle('skyglass_spur', [9, 14]));
registerStamp('updraft_vent', stampSingle('updraft_vent', [16, 22]));
registerStamp('cloudwool_tuft', stampSingle('cloudwool_tuft', [10, 16]));
registerStamp('chime_stand', stampSingle('chime_stand', [10, 13]));
registerStamp('mist_pool', stampSingle('mist_pool', [16, 24]));
registerStamp('stormglass_shard', stampSingle('stormglass_shard', [9, 14]));
registerStamp('haven_stone', stampSingle('haven_stone', [12, 16]));
registerStamp('gale_vane', stampSingle('gale_vane', [9, 12]));
registerStamp('cloud_coral', stampSingle('cloud_coral', [16, 30]));
registerStamp('spire_of_gales', stampSingle('spire_of_gales', [24, 32]));
// The Vesperlands kit: the cosmos country's furniture (rules registered in
// data/formations.ts — the open-registry pair every stamp needs).
registerStamp('star_lantern', stampSingle('star_lantern', [8, 11]));
registerStamp('nightbloom_tuft', stampSingle('nightbloom_tuft', [10, 16]));
registerStamp('comet_shard', stampSingle('comet_shard', [9, 14]));
registerStamp('moonwell', stampSingle('moonwell', [14, 18]));
registerStamp('sundial_gnomon', stampSingle('sundial_gnomon', [10, 13]));
registerStamp('orrery_stand', stampSingle('orrery_stand', [11, 14]));
registerStamp('star_cairn', stampSingle('star_cairn', [7, 9]));
registerStamp('spire_of_evening', stampSingle('spire_of_evening', [24, 32]));
// The flesh kit: breathing membranes, pulsing veins, watching stalks, the
// last tenant's ribs, and (rarely) a row of teeth.
registerStamp('flesh_membrane', (ctx, spec) => stampBlob(ctx, 'flesh_membrane', spec.radius ?? [24, 48], [3, 5], false));
registerStamp('vein_cluster', (ctx, spec) => stampBlob(ctx, 'vein_cluster', spec.radius ?? [22, 42], [2, 4], false));
registerStamp('eye_stalk', (ctx, spec) => stampSolid(ctx, 'eye_stalk', spec.radius ?? [11, 18]), true);
registerStamp('rib_arch', (ctx, spec) => stampSolid(ctx, 'rib_arch', spec.radius ?? [16, 28]), true);
registerStamp('tooth_row', (ctx, spec) => stampSolid(ctx, 'tooth_row', spec.radius ?? [18, 30]), true);
// The flesh country kit: blood/bile/tear pools pour; clots, arteries, polyps,
// knuckles and eye-knots are chamber clutter. (Sphincters are never scattered —
// the tract generator seats them in the throats it carves, door state and all.)
registerStamp('blood_pool', (ctx, spec) => stampBlob(ctx, 'blood_pool', spec.radius ?? [28, 54], [3, 6], false));
registerStamp('clot_mound', (ctx, spec) => stampSolid(ctx, 'clot_mound', spec.radius ?? [16, 28]), true);
registerStamp('artery_stalk', (ctx, spec) => stampSolid(ctx, 'artery_stalk', spec.radius ?? [10, 16]), true);
registerStamp('chyme_pool', (ctx, spec) => stampBlob(ctx, 'chyme_pool', spec.radius ?? [24, 48], [3, 5], false));
registerStamp('gas_polyp', (ctx, spec) => stampSolid(ctx, 'gas_polyp', spec.radius ?? [10, 15]), true);
registerStamp('villus_bed', (ctx, spec) => stampBlob(ctx, 'villus_bed', spec.radius ?? [22, 44], [3, 5], false));
registerStamp('gut_knuckle', (ctx, spec) => stampSolid(ctx, 'gut_knuckle', spec.radius ?? [18, 32]), true);
registerStamp('ocular_knot', (ctx, spec) => stampSolid(ctx, 'ocular_knot', spec.radius ?? [13, 20]), true);
registerStamp('lash_bed', (ctx, spec) => stampBlob(ctx, 'lash_bed', spec.radius ?? [20, 40], [2, 4], false));
registerStamp('weep_spring', (ctx, spec) => stampBlob(ctx, 'weep_spring', spec.radius ?? [14, 26], [2, 3], false));
registerStamp('colossal_heart', (ctx, spec) => stampSolid(ctx, 'colossal_heart', spec.radius ?? [40, 56]), true);
registerStamp('membrane_seal', (ctx, spec) => stampSolid(ctx, 'membrane_seal', spec.radius ?? [22, 34]), true);
registerStamp('flowers', (ctx, spec) => stampBlob(ctx, 'flowers', spec.radius ?? [16, 44], [3, 6], false), true);
registerStamp('reeds', (ctx, spec) => stampBlob(ctx, 'reeds', spec.radius ?? [16, 36], [3, 6], false), true);
registerStamp('web', (ctx, spec) => stampBlob(ctx, 'web', spec.radius ?? [18, 40], [2, 4], false), true);
registerStamp('snowdrift', (ctx, spec) => stampBlob(ctx, 'snowdrift', spec.radius ?? [22, 60], [4, 7], false), true);
// A FAIRY RING: glow-caps standing in a circle (grove/mycelia set-piece).
registerStamp('mushroom_ring', (ctx, spec) => {
  const R = ctx.rng.range((spec.radius ?? [34, 60])[0], (spec.radius ?? [34, 60])[1]);
  const center = findSpot(ctx, R + 14, true, 24, true, 'glow_cap');
  if (!center) return;
  // The FAIRY RING proper: glow-caps alternating with speckled toadstool
  // huddles around the circle — folklore says don't stand in the middle.
  const n = ctx.rng.int(5, 8);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ctx.rng.range(-0.15, 0.15);
    const toad = i % 2 === 1;
    ctx.doodads.push({
      pos: vec(center.x + Math.cos(a) * R, center.y + Math.sin(a) * R),
      radius: toad ? ctx.rng.range(8, 13) : ctx.rng.range(6, 10),
      kind: toad ? 'toadstool' : 'glow_cap',
    });
  }
});
registerStamp('vines', (ctx) => stampBlob(ctx, 'vines', [20, 56], [4, 8], true));
registerStamp('lava', (ctx) => stampBlob(ctx, 'lava', [26, 68], [5, 9], true));
registerStamp('magma_core', (ctx) => stampBlob(ctx, 'magma_core', [24, 60], [4, 8], true));
registerStamp('shallows', (ctx) => stampShallows(ctx));
registerStamp('palm', (ctx, spec) => stampTree(ctx, spec.radius ?? [16, 28], 'palm'), true);
registerStamp('conifers', (ctx, spec) => stampTree(ctx, spec.radius ?? [13, 26], 'conifer'), true);
registerStamp('ancient_tree', (ctx, spec) => stampTree(ctx, spec.radius ?? [56, 88], 'ancient_tree'), true);
/** Resolve a zone's OVERGROWTH dial (0..1): how much of a traveled way the
 *  land wins back. `layoutParams.overgrowth` is a scalar, or a
 *  [fringe, heart] pair lerped by geo.biomeDepth — the deep wood swallows
 *  more of its paths than its edges do. A per-spec override (ExitRoadSpec)
 *  beats both. Absent everywhere = 0: every way stays clean-kept. */
export function overgrowthOf(def: ZoneDef, override?: number): number {
  const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
  if (override !== undefined) return clamp01(override);
  const og = layoutParam<number | [number, number]>(def, 'overgrowth', 0);
  if (Array.isArray(og)) {
    const t = def.geo?.biomeDepth ?? 0.5;
    return clamp01(og[0] + (og[1] - og[0]) * t);
  }
  return clamp01(og);
}

/** THE WAY-ROLLER: every traveled-way emitter (exit roads, game trails, the
 *  worn-path stamp) pushes its discs through one of these, so overgrowth is
 *  ONE implementation — wild stretches roll in RUNS (a swallowed passage,
 *  never salt-and-pepper), reclaiming flora sprouts along them, and the
 *  clearway carve/gate/genqa all read the same `wild` tag. Draw discipline:
 *  overgrowth 0 draws NOTHING beyond the caller's own disc radius. */
export function wayRoller(ctx: GenCtx, overgrowth = ctx.overgrowth ?? 0):
(pos: Vec2, radius: number, kind: DoodadKind) => void {
  const og = Math.max(0, Math.min(1, overgrowth));
  const [runLo, runHi] = COHERENCE_CFG.wildRun;
  // Run-start probability that makes the expected WILD SHARE equal the dial:
  // share = L / (L + 1/q) for mean run L and per-disc start chance q.
  const meanRun = (runLo + runHi) / 2;
  const startQ = og >= 1 ? 1 : Math.min(1, og / (meanRun * (1 - og)));
  let wildLeft = 0;
  return (pos, radius, kind) => {
    // THE WALL-HONESTY LAW: a way never paves THROUGH architecture. A disc
    // whose center lands on a movement-BLOCKING region (a rampart, a marble
    // wall, a hedgerow) is refused whole — pavement must never promise a
    // passage the wall denies (exit roads and worn-path stamps land after
    // structures raise, so without this the gravel drew straight over the
    // masonry and read walkable). Liquids and voids stay payable on
    // purpose: decking water is the clearway fabric's own lane, and the
    // floating-doodad net owns the void case — only BLOCKING ground
    // refuses. The rng below still draws exactly as before a refusal
    // (wild-run bookkeeping runs first), so a clipped way keeps its
    // downstream rolls stable.
    let wild = false;
    if (og > 0) {
      if (wildLeft > 0) { wild = true; wildLeft--; }
      else if (ctx.rng.chance(startQ)) { wild = true; wildLeft = ctx.rng.int(runLo, runHi) - 1; }
    }
    const grid = ctx.walk;
    if (grid instanceof GridWalkField && regionKind(grid.regionAt(pos.x, pos.y))?.blocks) return;
    ctx.doodads.push({ pos, radius, kind, ...(wild ? { wild: true } : {}) });
    // The land reclaiming its ground: walkable flora sprouting through the
    // gravel — the overgrown stretch READS distinct before a single tree
    // stands on it.
    if (wild && ctx.rng.chance(COHERENCE_CFG.wildFlora.chance)) {
      const kinds = COHERENCE_CFG.wildFlora.kinds;
      const fk = kinds[ctx.rng.int(0, kinds.length - 1)];
      const fang = ctx.rng.range(0, Math.PI * 2);
      const foff = ctx.rng.range(0, radius * 0.7);
      ctx.doodads.push({
        pos: vec(pos.x + Math.cos(fang) * foff, pos.y + Math.sin(fang) * foff),
        radius: ctx.rng.range(9, 16), kind: fk,
        ...(doodadRule(fk).spin ? { rot: ctx.rng.range(0, Math.PI * 2) } : {}),
      });
    }
  };
}

/** Lay a TRAVELED WAY along a polyline: chained discs through the wayRoller
 *  (path-mode blend, moveScale, clearway right-of-way and overgrowth all ride
 *  the kind + tags). The disc gauge/spacing mirror the historical chains.
 *  `reserve` marks the way an ARTERY: its LIVE (non-wild) discs reserve
 *  ground so later landmark/structure rolls route around them — wild
 *  stretches deliberately reserve nothing (what the wood won back, the world
 *  may crowd). Returns the way's discs. */
export function layTraveledWay(ctx: GenCtx, pts: Vec2[], opts?: {
  band?: [number, number]; kind?: DoodadKind; overgrowth?: number; step?: number;
  reserve?: boolean;
}): Doodad[] {
  const roll = wayRoller(ctx, opts?.overgrowth ?? ctx.overgrowth ?? 0);
  const band = opts?.band ?? [16, 22];
  const kind = opts?.kind ?? 'road';
  const step = opts?.step ?? 30;
  const n0 = ctx.doodads.length;
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let t = 0; t <= steps; t++) {
      roll(vec(a.x + (b.x - a.x) * (t / steps), a.y + (b.y - a.y) * (t / steps)),
        ctx.rng.range(band[0], band[1]), kind);
    }
  }
  const laid = ctx.doodads.slice(n0).filter(d => d.kind === kind);
  if (opts?.reserve) {
    // Every third live disc — the same sausage coverage the old 100-step
    // reserveArtery gave, without tripling the reservation list every
    // placement gate scans. The counter resets at wild gaps so a swallowed
    // stretch's shoulders still hold their ground.
    let ri = 0;
    for (const d of laid) {
      if (d.wild) { ri = 0; continue; }
      if (ri++ % 3 === 0) ctx.reserved.push({ pos: d.pos, radius: d.radius + COHERENCE_CFG.wayReservePad });
    }
  }
  return laid;
}

/** THE WAYSIDE DIALS — the beside-lane's modular defaults (per-spec overrides
 *  on WaysideSpec; never inline literals). step/chance pace the verge scatter,
 *  offset is the beside band beyond a way disc's rim, chainBreak is the gap
 *  that ends one way's polyline, minGap keeps the dress from stacking,
 *  maxPieces is the restraint bar per zone, margin/portalClear keep the verge
 *  off the arena rim and the portal aprons. `kinds` is the way vocabulary the
 *  dress serves by default: true ROADS only — track grooves are hazard lanes
 *  (the rake telegraph must stay readable) and processional ways carry their
 *  own authored dress, so both stay out unless a spec names them. */
export const WAYSIDE_CFG = {
  kinds: ['road', 'paved_way'] as DoodadKind[],
  step: 110,
  chance: 0.55,
  offset: [10, 34] as [number, number],
  chainBreak: 90,
  minGap: 26,
  maxPieces: 90,
  margin: 42,
  portalClear: 150,
};

/** One wayside dress row: a verge-pool entry (weighted scatter rolled every
 *  WaysideSpec.step of way), or — with `every` — a cadenced MARKER lane (one
 *  piece per ~`every` px of way, alternating sides: mile-cairns, signposts,
 *  the khan's banners). */
export interface WaysideRow {
  kind: DoodadKind;
  radius: [number, number];
  /** Verge-pool share (default 1). Ignored on `every` rows. */
  weight?: number;
  /** MARKER cadence: one piece per ~this many px of chained way. */
  every?: number;
  /** Hard per-zone cap for this row. */
  max?: number;
}

/** THE WAYSIDE SPEC (layoutParams.wayside) — the beside lane the coherence
 *  fabric lacked: kerb flora and waymarkers seated BESIDE the traveled ways,
 *  never on them. The pass walks every laid way of `kinds` at generateLayout's
 *  tail and seats dress at a perpendicular offset, gated by the way's own
 *  right-of-way (onClearway), walkability, portal clears, structure rects and
 *  the arena rim — then the standing outcome sweeps audit it like any
 *  scatter. */
export interface WaysideSpec {
  /** Way kinds dressed (default WAYSIDE_CFG.kinds — true roads only). */
  kinds?: DoodadKind[];
  /** Verge candidate cadence along the way, px (default WAYSIDE_CFG.step). */
  step?: number;
  /** Verge seat chance per candidate (default WAYSIDE_CFG.chance). */
  chance?: number;
  /** Beside band beyond the way disc's rim (default WAYSIDE_CFG.offset). */
  offset?: [number, number];
  /** Per-zone piece cap (default WAYSIDE_CFG.maxPieces). */
  maxPieces?: number;
  rows: WaysideRow[];
}

/** THE WAYSIDE DRESS PASS — dress the traveled ways' shoulders as data.
 *
 *  Runs at generateLayout's finished-ground tail (before the clearway/
 *  forbidOn sweeps, so every invariant audits the dress), only when the zone
 *  authors layoutParams.wayside — absent = return before any work, and even
 *  when present every draw comes from a DEDICATED seeded stream (the meld
 *  builder's idiom), so the pass can only ever APPEND dress: no existing
 *  fixture, seeded pick or layout roll ever shifts (the batch-41 re-deal law,
 *  honored by construction).
 *
 *  Geometry: laid way discs of the spec's kinds are rechained in lay order
 *  (consecutive discs within chainBreak = one way), each chain marched by arc
 *  length — the verge lane rolls the weighted pool every `step` px, marker
 *  rows pace their `every` cadence on alternating sides. Seats sit at the
 *  anchor disc's rim + offset, perpendicular to the way; wild (overgrown)
 *  stretches seat nothing — the wood's own reclaiming flora dresses those.
 *  Every seat passes: arena bounds (ellipse-honest), portal clears, grid
 *  walkability where a grid exists (the dressWayLamps gate), never ON any
 *  live way (onClearway at body radius — chute grooves stay unpluggable by
 *  construction), never inside a plan-structure rect, never overlapping a
 *  standing blocker, minGap from its own kin. Pieces inherit the anchor
 *  disc's story (`tier`) so the tier fabric reads them at the way's own
 *  height, and spin kinds roll their `rot` like any stamp. */
export function layWaysideDress(ctx: GenCtx, def: ZoneDef): void {
  const spec = layoutParam<WaysideSpec | undefined>(def, 'wayside', undefined);
  if (!spec?.rows?.length || ctx.lite) return;
  const wayKinds = new Set(spec.kinds ?? WAYSIDE_CFG.kinds);
  // Rechain the laid ways in lay order (each emitter pushes its polyline
  // consecutively; a gap or kind change ends the chain).
  const chainBreak = WAYSIDE_CFG.chainBreak;
  const chains: Doodad[][] = [];
  let cur: Doodad[] | null = null;
  for (const d of ctx.doodads) {
    if (!wayKinds.has(d.kind)) continue;
    const prev = cur?.[cur.length - 1];
    if (!cur || !prev || prev.kind !== d.kind
      || Math.hypot(d.pos.x - prev.pos.x, d.pos.y - prev.pos.y) > chainBreak) {
      cur = [d];
      chains.push(cur);
    } else cur.push(d);
  }
  const usable = chains.filter(c => c.length >= 3);
  if (!usable.length) return;
  // THE DEDICATED STREAM (the meld builder's idiom): presence never shifts
  // the layout rng — the pass only appends.
  const rng = new Rng((((def.seed ?? 1) ^ 0x57a9d) >>> 0) || 1);
  const bounds = boundsOf(ctx.arena);
  const grid = ctx.walk instanceof GridWalkField ? ctx.walk : null;
  const portals = [ctx.entry, ...ctx.exits];
  const blockerBuckets = new Map<number, { x: number; y: number; br: number }[]>();
  for (let i = 0, len = ctx.doodads.length; i < len; i++) {
    const b = ctx.doodads[i];
    if (!blocksMovement(b)) continue;
    const br = bodyRadiusOf(b);
    const entry = { x: b.pos.x, y: b.pos.y, br };
    const x0 = Math.floor((b.pos.x - br) / GEN_SPATIAL_CELL);
    const x1 = Math.floor((b.pos.x + br) / GEN_SPATIAL_CELL);
    const y0 = Math.floor((b.pos.y - br) / GEN_SPATIAL_CELL);
    const y1 = Math.floor((b.pos.y + br) / GEN_SPATIAL_CELL);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const k = genSpatialKey(cx, cy);
        const list = blockerBuckets.get(k);
        if (list) list.push(entry); else blockerBuckets.set(k, [entry]);
      }
    }
  }
  const hitsBlocker = (px: number, py: number, bodyR: number): boolean => {
    if (blockerBuckets.size === 0) return false;
    const qr = Math.max(0, bodyR + 4) + 1e-6;
    const x0 = Math.floor((px - qr) / GEN_SPATIAL_CELL);
    const x1 = Math.floor((px + qr) / GEN_SPATIAL_CELL);
    const y0 = Math.floor((py - qr) / GEN_SPATIAL_CELL);
    const y1 = Math.floor((py + qr) / GEN_SPATIAL_CELL);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const list = blockerBuckets.get(genSpatialKey(cx, cy));
        if (!list) continue;
        for (let i = 0, llen = list.length; i < llen; i++) {
          const b = list[i];
          const lim = bodyR + b.br + 4;
          if (Math.abs(px - b.x) > lim || Math.abs(py - b.y) > lim) continue;
          if (Math.hypot(px - b.x, py - b.y) < lim) return true;
        }
      }
    }
    return false;
  };
  const placed: { x: number; y: number }[] = [];
  const rowCount = new Map<WaysideRow, number>();
  const cap = spec.maxPieces ?? WAYSIDE_CFG.maxPieces;
  let total = 0;
  const bodyROf = (kind: DoodadKind, r: number): number => {
    const rule = doodadRule(kind);
    return rule.blocksMove ? r * (rule.bodyScale ?? 1) : Math.max(4, r * 0.4);
  };
  const trySeat = (row: WaysideRow, at: Vec2, perp: Vec2, side: number,
    anchor: Doodad, r: number, off: number, rot: number): void => {
    if (total >= cap) return;
    if ((rowCount.get(row) ?? 0) >= (row.max ?? Infinity)) return;
    if (anchor.wild) return; // the wood won that stretch — its flora dresses it
    if (anchor.bare) return; // THE BARE WAY (StampSpec.bare): no dress — the door lane
    const bodyR = bodyROf(row.kind, r);
    const p = vec(at.x + perp.x * side * (anchor.radius + bodyR + off),
      at.y + perp.y * side * (anchor.radius + bodyR + off));
    if (!insideBounds(p, r + WAYSIDE_CFG.margin, bounds)) return;
    if (portals.some(pt => Math.hypot(p.x - pt.x, p.y - pt.y) < WAYSIDE_CFG.portalClear + r)) return;
    if (grid && !grid.isWalkable(p.x, p.y)) return;
    if (onClearway(ctx, p, bodyR)) return;
    if (inStructureRect(ctx, { pos: p, radius: r, kind: row.kind })) return;
    if (hitsBlocker(p.x, p.y, bodyR)) return;
    if (placed.some(q => Math.hypot(p.x - q.x, p.y - q.y) < WAYSIDE_CFG.minGap)) return;
    ctx.doodads.push({
      pos: p, radius: r, kind: row.kind,
      ...(anchor.tier !== undefined ? { tier: anchor.tier } : {}),
      ...(doodadRule(row.kind).spin ? { rot } : {}),
    });
    placed.push({ x: p.x, y: p.y });
    rowCount.set(row, (rowCount.get(row) ?? 0) + 1);
    total++;
  };
  // March one chain at `cadence`, calling `seat` per candidate with the
  // local along-way frame (position, perpendicular, nearest disc).
  const march = (chain: Doodad[], cadence: number, start: number,
    seat: (at: Vec2, perp: Vec2, anchor: Doodad) => void): void => {
    let walked = 0, next = start;
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1].pos, b = chain[i].pos;
      const dx = b.x - a.x, dy = b.y - a.y;
      const seg = Math.hypot(dx, dy);
      if (seg < 1e-3) continue;
      while (walked + seg >= next) {
        const t = (next - walked) / seg;
        seat(vec(a.x + dx * t, a.y + dy * t), vec(-dy / seg, dx / seg),
          t < 0.5 ? chain[i - 1] : chain[i]);
        next += cadence;
      }
      walked += seg;
    }
  };
  const verge = spec.rows.filter(r => !r.every);
  const markers = spec.rows.filter(r => r.every);
  const vergeStep = spec.step ?? WAYSIDE_CFG.step;
  const vergeChance = spec.chance ?? WAYSIDE_CFG.chance;
  const offBand = spec.offset ?? WAYSIDE_CFG.offset;
  const totalWeight = verge.reduce((a, r) => a + (r.weight ?? 1), 0);
  for (const chain of usable) {
    // THE VERGE LANE — the weighted pool rolled every step. Draw shape is
    // fixed per candidate (the findSpot discipline): a refused seat never
    // shifts the stream of later pieces.
    if (verge.length && totalWeight > 0) {
      march(chain, vergeStep, vergeStep * 0.5, (at, perp, anchor) => {
        const hit = rng.chance(vergeChance);
        let pickRoll = rng.range(0, totalWeight);
        let row = verge[verge.length - 1];
        for (const r of verge) { pickRoll -= r.weight ?? 1; if (pickRoll <= 0) { row = r; break; } }
        const r = rng.range(row.radius[0], row.radius[1]);
        const off = rng.range(offBand[0], offBand[1]);
        const side = rng.chance(0.5) ? 1 : -1;
        const rot = rng.range(0, Math.PI * 2);
        if (hit) trySeat(row, at, perp, side, anchor, r, off, rot);
      });
    }
    // THE MARKER LANES — cadenced waymarks pacing the way, alternating
    // sides (the dressWayLamps rhythm, per row).
    for (const row of markers) {
      let side = rng.chance(0.5) ? 1 : -1;
      march(chain, row.every!, row.every! * 0.5, (at, perp, anchor) => {
        const r = rng.range(row.radius[0], row.radius[1]);
        const off = rng.range(offBand[0], offBand[1]);
        const rot = rng.range(0, Math.PI * 2);
        trySeat(row, at, perp, side, anchor, r, off, rot);
        side = -side;
      });
    }
  }
}

/** A WORN PATH — road discs marching a jittered line clear across the zone:
 *  the desire path travelers cut when nobody builds them a road. Crosses the
 *  whole space so paths INTERSECT into worn crossings when stamped twice.
 *  Discs ride the wayRoller: the zone's overgrowth dial applies here too. */
registerStamp('road', (ctx) => {
  const { w, h } = ctx.arena;
  const ang = ctx.rng.range(0, Math.PI);
  const cx = w / 2 + ctx.rng.range(-w * 0.18, w * 0.18);
  const cy = h / 2 + ctx.rng.range(-h * 0.18, h * 0.18);
  const reach = Math.hypot(w, h) * 0.6;
  const step = 34;
  const R: [number, number] = [20, 30];
  const roll = wayRoller(ctx);
  for (let d = -reach; d <= reach; d += step) {
    const wob = Math.sin(d * 0.008 + ang * 7) * 46 + ctx.rng.range(-10, 10);
    const px = cx + Math.cos(ang) * d + Math.cos(ang + Math.PI / 2) * wob;
    const py = cy + Math.sin(ang) * d + Math.sin(ang + Math.PI / 2) * wob;
    if (px < 40 || py < 40 || px > w - 40 || py > h - 40) continue;
    roll(vec(px, py), ctx.rng.range(R[0], R[1]), 'road');
  }
});
registerStamp('ice_spike', stampSingle('ice_spike', [10, 20]));
registerStamp('snowman', stampSingle('snowman', [11, 14]));
registerStamp('signpost', stampSingle('signpost', [10, 12]));
registerStamp('firewood_pile', stampSingle('firewood_pile', [12, 16]));
registerStamp('fountain', stampSingle('fountain', [34, 42]));
registerStamp('well', stampSingle('well', [16, 20]));
registerStamp('lantern_post', stampSingle('lantern_post', [9, 11]));
registerStamp('bench', stampSingle('bench', [12, 15]));
registerStamp('market_stall', stampSingle('market_stall', [22, 28]));
registerStamp('broken_cart', stampSingle('broken_cart', [18, 24]));
registerStamp('feeding_stake', stampSingle('feeding_stake', [9, 12]));
registerStamp('coach_wreck', stampSingle('coach_wreck', [20, 26]));
registerStamp('drained_husk', stampSingle('drained_husk', [12, 17]));
registerStamp('scarecrow', stampSingle('scarecrow', [10, 13]));
registerStamp('hay_bale', stampSingle('hay_bale', [13, 17]));
registerStamp('pot_cluster', stampSingle('pot_cluster', [11, 15]));
registerStamp('rubble', (ctx, spec) => stampBlob(ctx, 'rubble', spec.radius ?? [22, 48], [2, 4], false), true);
registerStamp('banner_post', stampSingle('banner_post', [9, 11]));
registerStamp('beehive', stampSingle('beehive', [10, 13]));
registerStamp('thicket', (ctx) => stampThicket(ctx), true);
registerStamp('tombstone', (ctx) => stampGraves(ctx));
registerStamp('cave', (ctx) => stampCaveMouth(ctx));
registerStamp('crystal', (ctx) => stampCrystal(ctx));
registerStamp('lava_vent', (ctx) => stampLavaVent(ctx));
// Flesh themed clutter (solids land in carved chambers; gore is a ground pool).
registerStamp('flesh_pod', (ctx, spec) => stampSolid(ctx, 'flesh_pod', spec.radius ?? [18, 30]), true);
registerStamp('bone', (ctx, spec) => stampSolid(ctx, 'bone', spec.radius ?? [12, 20]), true);
registerStamp('gore', (ctx, spec) => stampBlob(ctx, 'gore', spec.radius ?? [26, 46], [4, 7], false), true);
// Volcanic themed clutter.
registerStamp('obsidian', (ctx, spec) => stampSolid(ctx, 'obsidian', spec.radius ?? [20, 40]), true);
registerStamp('cinder', (ctx, spec) => stampBlob(ctx, 'cinder', spec.radius ?? [28, 50], [4, 8], false), true);
registerStamp('ember_vent', (ctx) => stampEmberVent(ctx));
// Marine clutter: kelp fields (walkable beds), coral heads + rocky outcrops (solids).
registerStamp('kelp', (ctx, spec) => stampBlob(ctx, 'kelp', spec.radius ?? [22, 40], [3, 6], false), true);
// The littoral kit: tide trees place like palms; wrack and pools blob; the
// wreck and the idol stand alone.
registerStamp('mangrove', (ctx, spec) => stampTree(ctx, spec.radius ?? [18, 30], 'mangrove'), true);
registerStamp('kelp_wrack', (ctx, spec) => stampBlob(ctx, 'kelp_wrack', spec.radius ?? [16, 34], [3, 6], false), true);
registerStamp('bleached_coral', (ctx, spec) => stampSolid(ctx, 'bleached_coral', spec.radius ?? [14, 26]), true);
registerStamp('tide_pool', (ctx, spec) => stampBlob(ctx, 'tide_pool', spec.radius ?? [12, 24], [2, 4], false));
registerStamp('brine_sink', (ctx, spec) => stampBlob(ctx, 'brine_sink', spec.radius ?? [20, 44], [3, 6], false));
registerStamp('hull_wreck', stampSingle('hull_wreck', [22, 30]));
registerStamp('coil_idol', stampSingle('coil_idol', [12, 16]));
// The ship-deck kit (the boarding decks scatter these walk-gated; the layout
// itself plants the masts and rails deterministically along the hull).
registerStamp('ship_mast', stampSingle('ship_mast', [16, 20]));
registerStamp('cargo_stack', (ctx, spec) => stampSolid(ctx, 'cargo_stack', spec.radius ?? [14, 22]), true);
// The kelp TREE — a lone stipe; forests come from the 'kelp_forest' cluster.
registerStamp('giant_kelp', (ctx, spec) => stampSolid(ctx, 'giant_kelp', spec.radius ?? [26, 42]), true);
registerStamp('coral', (ctx, spec) => stampSolid(ctx, 'coral', spec.radius ?? [16, 28]), true);
registerStamp('sea_rock', (ctx, spec) => stampSolid(ctx, 'sea_rock', spec.radius ?? [22, 40]), true);
// Mycelia fungal clutter: towering caps + spires (solids), puffing spore-pods
// (active), glow-caps + a hyphal carpet (walkable ground overlays).
registerStamp('giant_mushroom', (ctx, spec) => stampSolid(ctx, 'giant_mushroom', spec.radius ?? [24, 42]), true);
registerStamp('fruiting_tower', (ctx, spec) => stampSolid(ctx, 'fruiting_tower', spec.radius ?? [26, 40]), true);
registerStamp('spore_pod', (ctx) => stampSporePod(ctx));
registerStamp('glow_cap', (ctx, spec) => stampSolid(ctx, 'glow_cap', spec.radius ?? [8, 14]), true);
registerStamp('mycelial_mat', (ctx, spec) => stampBlob(ctx, 'mycelial_mat', spec.radius ?? [30, 52], [4, 7], false), true);
registerStamp('structure', (ctx, spec) => {
  const s = spec.structure ? STRUCTURES[spec.structure] : undefined;
  if (!s) return;
  // Plan/generator defs route through the plan pipeline; legacy walls/props defs
  // keep the VERBATIM classic path (dispatch gated on the def, so the rng draw
  // pattern of every existing structure stamp is untouched).
  // Compositions may seat a plan structure ON their shared site (the estate
  // pattern: one authored idea = the house AND its grounds); outside a
  // composition ctx.siteAt is undefined and the plan sites itself as ever.
  if (s.plan || s.generator) { placeStructurePlan(ctx, s, ctx.siteAt); return; }
  const at = findSpot(ctx, Math.max(s.halfW, s.halfH) * 1.3, true, 30);
  if (at && areaFreeOf(ctx, at, Math.max(s.halfW, s.halfH) * 1.2, hazardGrounds())) {
    placeStructure(ctx, s, at);
  }
});
registerStamp('cluster', (ctx, spec) => {
  const def = spec.cluster ? CLUSTERS[spec.cluster] : undefined;
  if (!def) return;
  stampCluster(ctx, def);
});
registerStamp('landmark', (ctx, spec) => {
  const def = spec.landmark ? LANDMARKS[spec.landmark] : undefined;
  if (!def) return;
  placeLandmark(ctx, def);
});

// LANDMARKS — geographic set-pieces (a fjord, a caldera, an oasis) as DATA
// recipes over the genkit shape primitives. A LandmarkDef names a registered
// BUILDER + its params; builders live in engine/landmarkBuilders.ts, recipe
// data in data/landmarks.ts. Landmarks require the walk grid (their shapes
// paint regions), reserve a circle footprint, honor the universal reachability
// invariant (mustReach anchors) or declare deliberate jump-only POCKETS, and
// may seed entity SPAWNS over their interior (an open pit crawling with them).
export interface LandmarkSpawns {
  /** Rows may carry PRESENCE envelopes — shaped by the zone's level at gen. */
  table: PackTableEntry[];
  count: [number, number];
  /** Where the bodies seat. 'interior' is the builder's USABLE-GROUND mask (a
   *  lake's interior is its SHORE — see placeLandmark's anchor note), 'rim' its
   *  edge, and 'liquid' THE LIQUID SEAT: inside the body of liquid the builder
   *  poured, for a dweller whose whole identity is being IN it (the wellspring
   *  naiad, rooted on water). A builder that pours nothing exposes no liquid
   *  mask, and the seat degrades to the shore with a warning. */
  where: 'interior' | 'rim' | 'liquid';
  /** ARM the spawned INSTANCES as waiting ambushers (the ambush fabric,
   *  engine/actor.ts AmbushSpec) — the penned herd: visible, sprung as one
   *  pack when approached or wounded, while the same kinds roam free
   *  everywhere else. loadZone stamps + arms each body. */
  ambush?: AmbushSpec;
}

export interface LandmarkDef {
  id: string;
  /** LANDMARK_BUILDERS id (engine/landmarkBuilders.ts registers the library). */
  builder: string;
  /** Builder knobs — sizes, counts, variant switches; pure data. */
  params?: Record<string, unknown>;
  /** Footprint DIAMETER range (px), rolled per placement. */
  size: [number, number];
  /** Liquid id (genkit registry) builders resolve via bctx.liquid() — the
   *  same coast recipe pours water, lava, poison bog, ice, or the void. */
  liquid?: string;
  /** The anchor joins the reachability invariant (objective-grade landmark). */
  mustReach?: boolean;
  /** The interior is a deliberate jump/blink-only pocket (exempt from the
   *  invariant; spawn policy rides `spawns`). */
  pocket?: boolean;
  /** Entities seeded over the landmark (pit dwellers). */
  spawns?: LandmarkSpawns;
  /** Record the anchor as a POI (spawners/caches nest there). */
  poi?: boolean;
  /** Clear pre-existing doodads under the footprint before building. */
  clearSite?: boolean;
  /** THE AIMED DART — site the footprint on WALKABLE ground (the composition
   *  anchor snap's landmark sibling): findLandmarkSpot STEPS a void dart to
   *  the nearest standing ground before the filters judge it (snapToWalkable
   *  — pure, rng-free, so the draw stream is untouched). Opt in where the
   *  country is mostly open sky (the wind reaches' ~10% archipelagos starve
   *  the 18 uniform darts structurally). Unset = byte-identical siting for
   *  every existing def. */
  siteWalk?: boolean;
  /** THE ALOFT SEAT — site the footprint on an UPPER STORY's floor (the tier
   *  fabric, engine/tiers.ts): darts aim at cells whose story-`siteTier`
   *  floor stands (the aimed dart's STORY sibling — snap, then the SITE
   *  CONTRACT owns the filter: center-on-story at the exact span-quantized
   *  center placeLandmark will derive, so the built seat IS the judged one),
   *  the seat obeys THE RIM LAW (insideBounds — a dwell seat beyond the
   *  ellipse rim is a dead door), and every accepted dart is ASSERTED
   *  reachable from the entry through the stack's own links (the story-road
   *  BFS — a rampless butte is refused, never trusted). The builder's pieces
   *  become the STORY's furniture (stamped `tier`, judged by their own
   *  floor), its mouth doodads dwell/return through the standing mouthTier +
   *  caveReturn.tier law, and spawn rows record the story. An aloft def's
   *  `poi`/`mustReach` never join the tier-0 nets (a valley corridor to a
   *  summit is a lie — the story road is the guarantee); builders that PAINT
   *  regions (floorKind pours, structure walls) are not aloft-honest — keep
   *  to doodad-dressing builders. Takes precedence over siteWalk; ≥1;
   *  unset = byte-identical siting for every existing def. */
  siteTier?: number;
  /** THE DART BUDGET (the dress budget's landmark sibling — ctx.siteTryMul's
   *  per-def kin): multiplies findLandmarkSpot's 18 darts for a def whose
   *  legal ground is a sliver of the arena (the multi-story sweep's measured
   *  case: a half-cone's story-3 bench seats 20/40 forced mints at the
   *  standing budget — every refusal honest, half the country's mints
   *  doorless). Draw SHAPE per dart is unchanged, so a declared def's stream
   *  widens only on ITS OWN failures; unset = the exact legacy 18 for every
   *  existing def. */
  siteTryMul?: number;
}

/** What a builder receives: the reserved footprint, the ensured grid, the
 *  zone rng, param/liquid resolution, and an OUT mask it fills with its
 *  interior (spawn + pocket sampling reads it; defaults to the inner disc). */
export interface LandmarkBuildCtx {
  ctx: GenCtx;
  grid: GridWalkField;
  rect: { x: number; y: number; w: number; h: number };
  center: Vec2;
  r: number;
  rng: Rng;
  def: LandmarkDef;
  param<T>(key: string, dflt: T): T;
  interior: Mask;
  /** THE LIQUID SEAT's source: the body of liquid this builder poured, when it
   *  poured one. `interior` is deliberately the DRY complement for water
   *  builders ("spawns/POIs live on the shore"), so a body that belongs IN the
   *  water has no other way to ask for it. Set it beside paintLiquid. */
  liquid?: Mask;
  /** A builder whose jump-only geometry stops short of the footprint sets the
   *  TRUE pocket radius here (the pillars' gulf ends at 0.9r); placeLandmark
   *  registers the pocket at this instead of the whole footprint, so ordinary
   *  ground on the outer ring stays under the reachability net. */
  pocketR?: number;
}

export type LandmarkBuilder = (b: LandmarkBuildCtx) => void;

const LANDMARK_BUILDERS: Record<string, LandmarkBuilder> = {};
const LANDMARKS: Record<string, LandmarkDef> = {};

export function registerLandmarkBuilder(id: string, b: LandmarkBuilder): void {
  if (LANDMARK_BUILDERS[id]) console.warn(`[landmarks] re-registering builder '${id}' — overriding`);
  LANDMARK_BUILDERS[id] = b;
}

export function registerLandmark(def: LandmarkDef): void {
  if (LANDMARKS[def.id]) console.warn(`[landmarks] re-registering '${def.id}' — overriding`);
  LANDMARKS[def.id] = def;
}

export function hasLandmark(id: string): boolean { return id in LANDMARKS; }

/** Read a registered landmark def (THE ADOPTIVE LANE's derivation reads
 *  builder/params/spawns to classify what a standing lair actually is —
 *  data/objectives.ts; pure read, registry stays module-private). */
export function landmarkOf(id: string): LandmarkDef | undefined { return LANDMARKS[id]; }

/** COMPOSITION EXPORTS — the pieces a layout RECIPE assembles (see
 *  engine/layoutRecipes.ts): the tileset's own decoration scatter, a landmark
 *  by id at a chosen anchor, a plan structure at a plot. Everything a recipe
 *  composes routes through the same placement/reachability machinery. */
export function scatterDecoration(ctx: GenCtx, def: ZoneDef): void { plainsLayout(ctx, def); }

export function placeLandmarkById(ctx: GenCtx, id: string, at?: Vec2): void {
  const def = LANDMARKS[id];
  if (!def) { console.warn(`[landmarks] placeLandmarkById: unknown '${id}'`); return; }
  placeLandmark(ctx, def, at);
}

export function raiseStructure(ctx: GenCtx, defId: string, at?: Vec2): void {
  const s = STRUCTURES[defId];
  if (!s) { console.warn(`[structures] raiseStructure: unknown '${defId}'`); return; }
  if (s.plan || s.generator) placeStructurePlan(ctx, s, at);
  else if (at) placeStructure(ctx, s, at);
}

/** The WORST-CASE footprint a structure can paint (px), DRAW-FREE — the bound
 *  a placer may budget plots and spots by BEFORE resolvePlan rolls anything:
 *  literal plans are measured exactly through the same cell quantization the
 *  raise uses; generator plans read their authored w/h cell BANDS at the top
 *  end (resolving one would draw from the layout stream); anything else falls
 *  back to the declared halves. Null only for an unknown id. */
export function structureMaxFootprint(defId: string): { w: number; h: number } | null {
  const def = STRUCTURES[defId];
  if (!def) return null;
  const cell = Math.max(1, Math.round((def.cellSize ?? WALK_CELL) / WALK_CELL)) * WALK_CELL;
  if (def.plan) {
    return { w: Math.max(def.buildingKit?.width[1]??0,...def.plan.map(r => r.length)) * cell,
      h: Math.max(def.buildingKit?.depth[1]??0,def.plan.length) * cell };
  }
  const gw = def.genParams?.w, gh = def.genParams?.h;
  if (def.generator && Array.isArray(gw) && Array.isArray(gh)) {
    return { w: gw[1] * cell, h: gh[1] * cell };
  }
  return { w: def.halfW * 2, h: def.halfH * 2 };
}
export function hasLandmarkBuilder(id: string): boolean { return id in LANDMARK_BUILDERS; }
export function landmarkDefs(): LandmarkDef[] { return Object.values(LANDMARKS); }

/** Site a landmark footprint: portal/entry clearance + reservations + (on a
 *  pre-existing grid) walkable anchor probes. Draws-before-filters. */
function findLandmarkSpot(
  ctx: GenCtx, r: number, siteWalk?: boolean, siteTier?: number, tryMul?: number,
): Vec2 | null {
  // THE ALOFT DART (LandmarkDef.siteTier — the aimed dart's STORY sibling):
  // resolve the story view once. A declared def with no tier fabric or no
  // grid stands DOWN loudly (the dead-dial law) — never a silent valley seat.
  let aloftView: TierSiteView | null = null;
  if (siteTier && siteTier >= 1) {
    if (!TIER_SITING || !(ctx.walk instanceof GridWalkField)) {
      if (!unknownStampWarned.has('aloft:landmark')) {
        unknownStampWarned.add('aloft:landmark');
        console.warn('[landmarks] siteTier asks an aloft seat but no tier fabric/grid stands — the landmark stands down');
      }
      return null;
    }
    aloftView = TIER_SITING.view(ctx.walk, siteTier);
  }
  // THE DART BUDGET (LandmarkDef.siteTryMul): scarce-ground defs widen the
  // dart count, never the per-dart draw shape — unset = the legacy 18.
  const darts = Math.max(1, Math.round(18 * (tryMul ?? 1)));
  for (let tries = 0; tries < darts; tries++) {
    let p = vec(
      ctx.rng.range(BORDER + r, Math.max(BORDER + r, ctx.arena.w - BORDER - r)),
      ctx.rng.range(BORDER + r, Math.max(BORDER + r, ctx.arena.h - BORDER - r)));
    // THE AIMED DART (LandmarkDef.siteWalk — the composition anchor snap's
    // landmark sibling): on a mostly-void face the uniform dart lands in open
    // sky nine times in ten and the filters below refuse it — structural
    // starvation. A declared def STEPS a void dart to the nearest standing
    // ground first (snapToWalkable — pure and rng-free, so the draw stream is
    // untouched), then the filters judge the stepped point like any other. A
    // step that leaves the border inset is refused outright (the footprint
    // stays fully in-arena — the draw's own clamp semantics). Unset =
    // byte-identical: no dart moves, every filter reads as today.
    if (aloftView) {
      // The story aim: step a valley/sky dart to the nearest story floor
      // (the view's snap — pure, rng-free, the mover's own resolver).
      if (!aloftView.isWalkable(p.x, p.y)) p = aloftView.snapToWalkable(p);
      // THE QUANTIZE-HOP KILLER: judge the EXACT span-quantized center
      // placeLandmark will derive (idempotent re-derivation below), so the
      // accepted seat and the built seat are one point — a mouth a hop off
      // the story would be a dead door (the 264px crypt-gate class).
      const span = Math.ceil((r * 2) / GEN_CELL) * GEN_CELL, qr = span / 2;
      p = vec(
        Math.round((p.x - qr) / GEN_CELL) * GEN_CELL + qr,
        Math.round((p.y - qr) / GEN_CELL) * GEN_CELL + qr);
      // THE SOVEREIGN CENTER: the seat must be the story's OWN ground — a
      // mouth on a ramp or a rope span would ride the very crossing the
      // story road needs (and the climb-out would land the party mid-deck).
      if (!TIER_SITING!.sovereignAt(aloftView.regionAt?.(p.x, p.y), siteTier!)) continue;
      const xHi = Math.max(BORDER + r, ctx.arena.w - BORDER - r);
      const yHi = Math.max(BORDER + r, ctx.arena.h - BORDER - r);
      if (p.x < BORDER + r || p.x > xHi || p.y < BORDER + r || p.y > yHi) continue;
      // THE RIM LAW: an aloft seat is a DWELL seat (the mouth stands at the
      // center) — it must survive the mouth clamp unmoved (insideBounds, the
      // seatInArena margin; rect zones pass free, boundless zones have no rim).
      if (!insideBounds(p, 28, boundsOf(ctx.arena))) continue;
    } else if (siteWalk && ctx.walk && !ctx.walk.isWalkable(p.x, p.y)) {
      p = ctx.walk.snapToWalkable(p);
      const xHi = Math.max(BORDER + r, ctx.arena.w - BORDER - r);
      const yHi = Math.max(BORDER + r, ctx.arena.h - BORDER - r);
      if (p.x < BORDER + r || p.x > xHi || p.y < BORDER + r || p.y > yHi) continue;
    }
    if (!clearOf(ctx, p, r * 0.8, true)) continue;
    if (inReserved(ctx, p, r * 0.8)) continue;
    // Anchor probes run on ANY grid — including a lazily-ensured one a carving
    // recipe (winding/spiral) has since repainted mostly wall: a landmark must
    // never site blind into solid rock (all-ground ensured grids pass free).
    // Under siteWalk the SITE CONTRACT replaces them — center-on-walk, the
    // same promise findSpot's walk gate and the composition anchor snap make:
    // a mostly-void face has no fully-grounded footprint to offer, so the
    // directional probes would refuse the very rims the step just found and
    // re-starve the lever (measured: the aimed dart with probes kept placed
    // exactly as often as the blind one). A declared def's builder paints its
    // own footprint (the pit precedent); the center test still refuses an
    // empty-grid snap fallback. Under siteTier the same contract is the
    // STORY's (center-on-story, already held at the quantized point above —
    // the tier-0 probes would refuse every summit by construction).
    if (ctx.walk && !aloftView) {
      if (siteWalk) {
        if (!ctx.walk.isWalkable(p.x, p.y)) continue;
      } else {
        const probes = [p, vec(p.x - r * 0.5, p.y), vec(p.x + r * 0.5, p.y), vec(p.x, p.y - r * 0.5), vec(p.x, p.y + r * 0.5)];
        if (probes.some(q => !ctx.walk!.isWalkable(q.x, q.y))) continue;
      }
    }
    // Hazard-ground probes (the structure sitter's discipline): a pit straddling
    // an earlier recipe's lava river would bury its own approach.
    const hz = [p, vec(p.x - r * 0.6, p.y), vec(p.x + r * 0.6, p.y), vec(p.x, p.y - r * 0.6), vec(p.x, p.y + r * 0.6)];
    if (hz.some(q => pointOnKinds(ctx, q, hazardGrounds()))) continue;
    // THE STORY ROAD (aloft, last — one flood per surviving dart): the seat
    // must be walkable FROM the entry through the stack's own links (ramps,
    // spans) — asserted, never assumed. A rampless butte is refused here.
    if (aloftView && siteTier
      && !TIER_SITING!.reaches(ctx.walk as GridWalkField, ctx.entry, p, siteTier)) continue;
    return p;
  }
  return null;
}

function placeLandmark(ctx: GenCtx, def: LandmarkDef, at?: Vec2): void {
  const builder = LANDMARK_BUILDERS[def.builder];
  if (!builder) { console.warn(`[landmarks] '${def.id}': unknown builder '${def.builder}'`); return; }
  const dia = ctx.rng.range(def.size[0], def.size[1]);
  const sited = at ?? findLandmarkSpot(ctx, dia / 2, def.siteWalk, def.siteTier, def.siteTryMul);
  if (!sited) return;
  // SNAP the footprint onto the walk lattice (the plan-structure rule): an
  // unsnapped mask origin phase-shifts every painted run one bleed cell in
  // +x/+y (fillRegion is intersect-inclusive) — thin rims seal, floors shrink.
  // Origin AND span are cell-quantized, so Mask.ox/oy/cols land exactly.
  const span = Math.ceil(dia / GEN_CELL) * GEN_CELL;
  const r = span / 2;
  const ox = Math.round((sited.x - r) / GEN_CELL) * GEN_CELL;
  const oy = Math.round((sited.y - r) / GEN_CELL) * GEN_CELL;
  const center = vec(ox + r, oy + r);
  ctx.reserved.push({ pos: vec(center.x, center.y), radius: r * 1.12 });
  if (def.clearSite) {
    for (let i = ctx.doodads.length - 1; i >= 0; i--) {
      const d = ctx.doodads[i];
      // Authored keeps survive the clearing — the aligned-contract lesson
      // (portal-clear / void-sweep / clearway all honor the same waiver): a
      // recipe's FUNCTIONAL fixture (a bore mouth's culvert_stair, any
      // future keep-tagged door furniture) must never be silently swallowed
      // by a rolled footprint whose siting probe (a 0.8r disc) passed while
      // the square's corner lapped the piece.
      if (d.keep) continue;
      // The FULL square footprint, not the inner disc: a lake builder's lobes
      // can reach the rect's corners, and a survivor there ends up standing
      // in the poured liquid (the dune-country fulgurite lesson).
      const pad = d.radius * 0.4;
      if (d.pos.x > center.x - r - pad && d.pos.x < center.x + r + pad
        && d.pos.y > center.y - r - pad && d.pos.y < center.y + r + pad) {
        if (doodadRule(d.kind).seedPaired) {
          let ordinal = 0;
          for (let k = 0; k < i; k++) if (ctx.doodads[k].kind === d.kind) ordinal++;
          if (ordinal < ctx.caveSeeds.length) ctx.caveSeeds.splice(ordinal, 1);
        }
        ctx.doodads.splice(i, 1);
      }
    }
  }
  const grid = ensureGrid(ctx);
  const rect = { x: center.x - r, y: center.y - r, w: r * 2, h: r * 2 };
  // The interior mask frames the footprint at walk-cell resolution; builders
  // overwrite it with their true interior (spawn/pocket sampling reads it).
  const interior = Mask.forRect(rect.x, rect.y, rect.w, rect.h);
  const b: LandmarkBuildCtx = {
    ctx, grid, rect, center: vec(center.x, center.y), r, rng: ctx.rng, def,
    param: <T>(key: string, dflt: T): T => {
      const v = def.params?.[key];
      return v === undefined ? dflt : (v as T);
    },
    interior,
  };
  const preBuild = ctx.doodads.length;
  builder(b);
  // THE ALOFT SEAT (LandmarkDef.siteTier): the builder's pieces become the
  // STORY's furniture — every piece it laid on story floor is stamped with
  // the def's story (mouth doodads then dwell/return through the standing
  // mouthTier + caveReturn.tier law; collision/draw gates read the stamp).
  // Runs BEFORE the terrain-wins sweep (splices shift indices). Pieces the
  // builder threw past the rim onto valley ground keep tier 0 honestly.
  const aloftTier = def.siteTier && def.siteTier >= 1 ? def.siteTier : undefined;
  const aloftView = aloftTier && TIER_SITING ? TIER_SITING.view(grid, aloftTier) : null;
  if (aloftView && aloftTier) {
    for (let i = preBuild; i < ctx.doodads.length; i++) {
      const d = ctx.doodads[i];
      if (d.tier === undefined && aloftView.isWalkable(d.pos.x, d.pos.y)) d.tier = aloftTier;
    }
  }
  // TERRAIN WINS: the builder painted rims/walls/gulfs AFTER the base layout's
  // open-ground scatter, so an earlier doodad whose footing is no longer
  // walkable is now embedded in a crater wall or hovering over a gulf — splice
  // it. Builder-placed pieces (rim rocks ON the wall ring, gulf islands) are
  // deliberate and stay: only indices < preBuild are candidates. seedPaired
  // kinds keep their parallel seed list zipped. Draw-free. Under an aloft
  // seat each piece answers to ITS OWN story's floor (the tier kit's rocks on
  // the top are honest footing the tier-0 read would lie about); unset =
  // today's exact judgment.
  // (A builder that POURS engulfing terrain can splice pre-build doodads and
  // shrink the array below preBuild — clamp, or the sweep reads past the end.)
  for (let i = Math.min(preBuild, ctx.doodads.length) - 1; i >= 0; i--) {
    const d = ctx.doodads[i];
    if (d.keep) continue;
    if (Math.abs(d.pos.x - center.x) > r + d.radius || Math.abs(d.pos.y - center.y) > r + d.radius) continue;
    if (aloftView && TIER_SITING
      ? ((d.tier ?? 0) === 0
        ? grid.isWalkable(d.pos.x, d.pos.y)
        : TIER_SITING.floorAt(grid.regionAt(d.pos.x, d.pos.y), d.tier ?? 0))
      : grid.isWalkable(d.pos.x, d.pos.y)) continue;
    // (Solids over builder-POURED ground are the global sweepForbiddenGround
    // pass's job — one inverse, every producer.)
    if (doodadRule(d.kind).seedPaired) {
      let ordinal = 0;
      for (let k = 0; k < i; k++) if (ctx.doodads[k].kind === d.kind) ordinal++;
      if (ordinal < ctx.caveSeeds.length) ctx.caveSeeds.splice(ordinal, 1);
    }
    ctx.doodads.splice(i, 1);
  }
  // POI/mustReach anchors sit on the landmark's INTERIOR — the builder's own
  // usable-ground mask (a lake's interior is its SHORE ring, a crater's its
  // bowl floor) — snapped to the nearest interior cell that's grid-walkable.
  // The recipes' contract ("spawns/POIs live on the shore") now holds for the
  // anchor too: an oasis quest spawner sits among the palms, not mid-pool,
  // and an anchor can never strand inside a poured liquid the walk grid
  // doesn't see. Draw-free: pure geometry, row-major tie-break.
  // ALOFT SEATS NEVER JOIN THE TIER-0 NETS: the grid-walkable snap would seat
  // the anchor in a rect-corner VALLEY cell (the ditch POI), and the
  // reachability invariant would then promise a corridor to ground the claim
  // never stood on — the story-road assert at the dart is the aloft
  // guarantee, so a declared poi/mustReach simply stands down up there.
  if ((def.poi || def.mustReach) && !aloftView) {
    let anchor = vec(center.x, center.y);
    if (!b.interior.has(center.x, center.y) || !grid.isWalkable(center.x, center.y)) {
      let bd = Infinity;
      b.interior.forEach((icx, icy) => {
        const c = b.interior.center(icx, icy);
        if (!grid.isWalkable(c.x, c.y)) return;
        const dd = (c.x - center.x) ** 2 + (c.y - center.y) ** 2;
        if (dd < bd) { bd = dd; anchor = c; }
      });
    }
    if (def.poi) ctx.pois.push(vec(anchor.x, anchor.y));
    if (def.mustReach) (ctx.mustReach ??= []).push(vec(anchor.x, anchor.y));
  }
  // The pocket covers the builder's ACTUAL jump-only geometry (b.pocketR —
  // the pillars' void stops at 0.9r), not the whole footprint: ground on the
  // rim ring outside the gulf must stay under the reachability net.
  if (def.pocket) (ctx.pockets ??= []).push({ x: center.x, y: center.y, r: b.pocketR ?? r });
  // Entity SPAWNS over the landmark: weighted picks over interior/rim cells,
  // resolved AT GEN (deterministic per seed) — loadZone materializes them.
  if (def.spawns) {
    // THE LIQUID SEAT: 'liquid' seats the body IN the poured liquid rather than
    // on the shore `interior` means. paintLiquid lays its doodads from this very
    // mask at radius 1.05× the cell, so a cell centre here is always inside one
    // — the drawn water and the tested groundKind cannot disagree.
    let src: Mask;
    if (def.spawns.where === 'rim') src = b.interior.edge();
    else if (def.spawns.where === 'liquid') {
      if (b.liquid) src = b.liquid;
      else {
        console.warn(`[landmarks] '${def.id}': spawns.where 'liquid' but builder `
          + `'${def.builder}' pours none — seating on the shore instead`);
        src = b.interior;
      }
    } else src = b.interior;
    const cells: Vec2[] = [];
    // Aloft, the spawn seats are the STORY's floor (the tier-0 read would
    // keep only the rect-corner valley cells and quietly seat the court in
    // the ditch); rows record the story so the materializer can seat the
    // body on its own floor.
    src.forEach((cx, cy) => {
      const c = src.center(cx, cy);
      if (aloftView ? aloftView.isWalkable(c.x, c.y)
        : (!ctx.walk || ctx.walk.isWalkable(c.x, c.y))) cells.push(c);
    });
    if (cells.length) {
      // Presence envelopes shape the table at the ZONE's level before the
      // seeded walk — still deterministic (pure math on a pure table).
      const table = presenceTable(def.spawns.table, ctx.level ?? 1, id => MONSTERS[id]?.presence);
      const total = table.reduce((a, e) => a + e.weight, 0);
      const n = ctx.rng.int(def.spawns.count[0], def.spawns.count[1]);
      for (let i = 0; i < n; i++) {
        let roll = ctx.rng.range(0, total);
        let pick = table[table.length - 1];
        for (const e of table) { roll -= e.weight; if (roll <= 0) { pick = e; break; } }
        const cell = cells[ctx.rng.int(0, cells.length - 1)];
        (ctx.landmarkSpawns ??= []).push({
          id: pick.id, pos: vec(cell.x, cell.y),
          ...(def.spawns.ambush ? { ambush: def.spawns.ambush } : {}),
          ...(aloftTier ? { tier: aloftTier } : {}),
        });
      }
    }
  }
}


// CLUSTER STAMPS — data-driven composites. One ClusterDef generalizes the
// bespoke grove/thicket/rock-mud stamps: an ANCHOR found by the normal
// placement rules, then PIECES scattered on a radial band around it. Pieces
// avoid solids placed before them (spread look) unless `packed`, which lets a
// cluster's own pieces overlap each other while still avoiding everything that
// existed before the cluster began (grove semantics). Registered clusters ride
// the 'cluster' stamp: `{ kind: 'cluster', cluster: 'boulder_field', count: [1,3] }`.
export interface ClusterPiece {
  kind: DoodadKind;
  radius: [number, number];
  count: [number, number];
  /** Radial offset band from the anchor center (default [20, 85]). */
  ring?: [number, number];
  /** Pieces may PACK among themselves (only avoid pre-cluster solids). */
  packed?: boolean;
  /** Draw a random spin per piece (trees/rocks read better rotated). */
  rot?: boolean;
  /** A composition CENTERPIECE: may stand inside reservations — the clearing
   *  that swept its court exists FOR it (scatter stays out, the monument
   *  stands). Every other gate still holds (solids, walk, forbidOn). */
  centerpiece?: boolean;
}

export interface ClusterDef {
  id: string;
  /** findSpot params for the cluster's center (kind supplies spacing/walk/forbid
   *  gates from its DOODAD_RULES row when given). */
  anchor: { radius: number; hard?: boolean; spacing?: number; kind?: DoodadKind };
  pieces: ClusterPiece[];
  /** Offset the visitor position when the centre is occupied by a solid fixture. */
  poiOffset?: Vec2;
  /** Record the anchor as a POI (spawners/caches nest there). */
  poi?: boolean;
}

const CLUSTERS: Record<string, ClusterDef> = {};

/** Register a composite cluster stamp (pure data — no new engine code). */
export function registerCluster(def: ClusterDef): void {
  if (CLUSTERS[def.id]) console.warn(`[stamps] re-registering cluster '${def.id}' — overriding`);
  CLUSTERS[def.id] = def;
}

/** Is a cluster id registered? (Boot validation for layout refs.) */
export function hasCluster(id: string): boolean { return id in CLUSTERS; }

/** All registered cluster defs (boot validation walks their piece kinds). */
export function clusterDefs(): ClusterDef[] { return Object.values(CLUSTERS); }

function stampCluster(ctx: GenCtx, def: ClusterDef): void {
  const a = def.anchor;
  const spacing = a.spacing ?? (a.kind ? doodadRule(a.kind).spacing ?? 0 : 0);
  const center = ctx.siteAt ?? findSpot(ctx, a.radius, a.hard ?? true, spacing, true, a.kind);
  if (!center) return;
  const clusterStart = ctx.doodads.length;
  for (const piece of def.pieces) {
    const rule = doodadRule(piece.kind);
    const hard = !!rule.blocksMove;
    const ring = piece.ring ?? [20, 85];
    const n = ctx.rng.int(piece.count[0], piece.count[1]);
    for (let i = 0; i < n; i++) {
      // Draws happen BEFORE the filters (findSpot discipline) so a rejected
      // spot never shifts the sequence of later pieces.
      const ang = ctx.rng.range(0, Math.PI * 2);
      const off = ctx.rng.range(ring[0], ring[1]);
      const r = ctx.rng.range(piece.radius[0], piece.radius[1]);
      const rot = piece.rot ? ctx.rng.range(0, Math.PI * 2) : undefined;
      const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
      if (!clearOf(ctx, p, r, hard)) continue;
      if (!piece.centerpiece && inReserved(ctx, p, r)) continue;
      if (ctx.walk && walkGated(piece.kind) && !ruleIgnored(ctx, 'walk') && !ctx.walk.isWalkable(p.x, p.y)) continue;
      // The kind's forbidOn holds for cluster pieces exactly as it does for
      // findSpot placements and formation pieces (a cluster's cairn must not
      // balance on lava any more than a scattered one).
      if (rule.forbidOn && !ruleIgnored(ctx, 'forbid') && !areaFreeOf(ctx, p, r, rule.forbidOn)) continue;
      // The coherence gates hold here too: a huddle's blockers stay off
      // traveled ways, its ground-affine kinds keep to their ground — the
      // ARRANGEMENT conforms to the land (a kelp stand hugs its pool's rim
      // and simply drops the pieces that strayed dry). Waivable per row
      // (rules.ignore), like every other gate in this chain.
      if (rule.blocksMove && !ruleIgnored(ctx, 'clearway')
        && onClearway(ctx, p, r * (rule.bodyScale ?? 1))) continue;
      if (rule.habitat && !ctx.aquatic && !ruleIgnored(ctx, 'habitat')
        && !nearHabitatGround(ctx, p, rule.habitat)) continue;
      if (isSolid(piece.kind)
          && overlapsSolidBefore(ctx, p, r, piece.packed ? clusterStart : ctx.doodads.length)) continue;
      ctx.doodads.push({ pos: p, radius: r, kind: piece.kind, rot });
    }
  }
  if (def.poi) ctx.pois.push(def.poiOffset ? vec(center.x + def.poiOffset.x, center.y + def.poiOffset.y) : center);
}

// FORMATION STAMPS — patterned arrangements along ANCHOR CHAINS: the grammar
// layer above clusters. A cluster is a radial huddle around one point; a
// formation is a line of windbreak pines, a meandering boulder train, an arc
// of dune ridges, a ring of gravestones — pieces planted along a chain a
// registered ARRANGER lays out. Everything data: a FormationDef names its
// arranger + pieces; new arrangement shapes register alongside line/meander/
// arc/ring with one call; tilesets ride `{kind:'formation', formation: id}`
// exactly like clusters. Pieces honor every placement gate the scatter does
// (portal clears, reservations, walk-gating, forbidOn) and pack freely among
// THEMSELVES — a windrow's crowns are supposed to knit.

export interface FormationPiece {
  /** Optional seats in a small site with a distinct purpose for each anchor. */
  anchorSlots?: number[];
  kind: DoodadKind;
  radius: [number, number];
  // (rot below: `true` = random spin per piece; `'chain'` = face ALONG the
  // anchor chain — walls and shelf-rows align to their line, a ring's pieces
  // face its tangent. 'chain' draws NO rng — the heading is the chain's own.)
  /** Plant at every Nth chain anchor (default 1 = each anchor). */
  every?: number;
  /** Radial scatter around the anchor (default 0 = dead on the chain). */
  jitter?: number;
  /** Pieces per selected anchor (default [1, 1]). */
  count?: [number, number];
  /** Random spin per piece (trees/stones read better rotated). */
  rot?: boolean | 'chain';
}

export interface FormationDef {
  /** Report a surviving site as a point of interest. */
  poi?: boolean;
  id: string;
  /** Furnish this composition's own pre-clearing. Keep new solid pieces apart. */
  furnishClearing?: boolean;
  /** The anchor-chain ARRANGER (open registry): 'line' | 'meander' | 'arc' |
   *  'ring' | a package's own. */
  arrange: string;
  /** Chain extent band, world units — line/meander LENGTH, arc/ring RADIUS. */
  span: [number, number];
  /** Anchor spacing along the chain (default 46). */
  step?: number;
  /** Arranger knobs (meander wobble, arc sweep fraction…). */
  params?: Record<string, unknown>;
  pieces: FormationPiece[];
  /** Chain siting clearance override (default derives from span + arrange). */
  siteRadius?: number;
  /** Portal-margin policy for the chain + pieces (default false = soft). */
  hard?: boolean;
  /** Site the chain head/center on WALKABLE ground (GenCtx.siteWalk): opt in
   *  where the geometry is mostly void (the Vesperlands' cloud isles) — a
   *  walk-blind site there strands the arrangement over open sky. Unset =
   *  the exact acceptance (and rng stream) of today. */
  siteWalk?: boolean;
}

/** Lays the anchor chain: `start` is the sited chain origin (line/meander) or
 *  center (arc/ring). Draw ONLY from rng (seed-deterministic), return the
 *  anchors in chain order. */
export type FormationArranger = (ctx: GenCtx, def: FormationDef, start: Vec2, rng: Rng) => Vec2[];

/** How an arranger USES its start point — drives the default siting clearance
 *  (stampFormation): `around` arrangers (arc/ring/orbit/grid) treat start as a
 *  CENTER and want their whole extent clear-ish; chain arrangers (line/
 *  meander/braid) treat it as an origin and only need their head sited.
 *  `siteFrac` overrides the span[1] fraction used for the clearance probe. */
export interface FormationArrangerMeta {
  around?: boolean;
  siteFrac?: number;
}

const FORMATION_ARRANGERS: Record<string, FormationArranger> = {};
const FORMATION_ARRANGER_META: Record<string, FormationArrangerMeta> = {};
const FORMATIONS: Record<string, FormationDef> = {};

export function registerFormationArranger(id: string, a: FormationArranger, meta?: FormationArrangerMeta): void {
  if (FORMATION_ARRANGERS[id]) console.warn(`[formations] re-registering arranger '${id}' — overriding`);
  FORMATION_ARRANGERS[id] = a;
  if (meta) FORMATION_ARRANGER_META[id] = meta;
}

export function registerFormation(def: FormationDef): void {
  if (FORMATIONS[def.id]) console.warn(`[formations] re-registering '${def.id}' — overriding`);
  FORMATIONS[def.id] = def;
}

export function hasFormation(id: string): boolean { return id in FORMATIONS; }
export function hasFormationArranger(id: string): boolean { return id in FORMATION_ARRANGERS; }

/** All registered formation defs (boot validation walks their pieces). */
export function formationDefs(): FormationDef[] { return Object.values(FORMATIONS); }

registerFormationArranger('line', (ctx, def, start, rng) => {
  const span = rng.range(def.span[0], def.span[1]);
  const heading = rng.range(0, Math.PI * 2);
  const dir = def.params?.eastWest ? 0 : heading;
  const step = def.step ?? 46;
  const pts: Vec2[] = [];
  for (let s = 0; s <= span; s += step) {
    pts.push(vec(start.x + Math.cos(dir) * s, start.y + Math.sin(dir) * s));
  }
  return pts;
});

registerFormationArranger('meander', (ctx, def, start, rng) => {
  const span = rng.range(def.span[0], def.span[1]);
  const dir = rng.range(0, Math.PI * 2);
  const wobble = typeof def.params?.wobble === 'number' ? def.params.wobble : 26;
  const to = vec(start.x + Math.cos(dir) * span, start.y + Math.sin(dir) * span);
  return wanderPath(rng, start, to, { step: def.step ?? 46, wobble });
});

registerFormationArranger('arc', (ctx, def, start, rng) => {
  const radius = rng.range(def.span[0], def.span[1]);
  const sweep = (typeof def.params?.sweep === 'number' ? def.params.sweep : rng.range(0.3, 0.6)) * Math.PI * 2;
  const a0 = rng.range(0, Math.PI * 2);
  const step = def.step ?? 46;
  const pts: Vec2[] = [];
  for (let a = 0; a <= sweep; a += step / Math.max(step, radius)) {
    pts.push(vec(start.x + Math.cos(a0 + a) * radius, start.y + Math.sin(a0 + a) * radius));
  }
  return pts;
});

registerFormationArranger('ring', (ctx, def, start, rng) => {
  const radius = rng.range(def.span[0], def.span[1]);
  const a0 = rng.range(0, Math.PI * 2);
  const step = def.step ?? 46;
  const n = Math.max(3, Math.round((Math.PI * 2 * radius) / step));
  const pts: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2;
    pts.push(vec(start.x + Math.cos(a) * radius, start.y + Math.sin(a) * radius));
  }
  return pts;
});

/** A rotated LATTICE around `start` — orchard rows, tomb plots, pillar halls.
 *  span = the lattice's LONG side; step = column gap along each row. params:
 *  rows ([lo,hi] roll, default derives near-square from `aspect`), rowGap
 *  (default step), aspect (short/long ratio when rows derive, default 0.62).
 *  Anchors run SERPENTINE (row 0 left→right, row 1 right→left…) so `every`
 *  cadences stay spatially coherent. Draws: span, angle, then rows only when
 *  the def asks for a roll — def-conditional, stable per def. */
registerFormationArranger('grid', (ctx, def, start, rng) => {
  const span = rng.range(def.span[0], def.span[1]);
  const angle = rng.range(0, Math.PI * 2);
  const step = def.step ?? 46;
  const rowGap = typeof def.params?.rowGap === 'number' ? def.params.rowGap : step;
  const aspect = typeof def.params?.aspect === 'number' ? def.params.aspect : 0.62;
  const rowBand = Array.isArray(def.params?.rows) ? def.params.rows as [number, number] : undefined;
  const rows = Math.max(2, rowBand
    ? rng.int(rowBand[0], rowBand[1])
    : Math.round((span * aspect) / Math.max(1, rowGap)) + 1);
  const cols = Math.max(2, Math.floor(span / step) + 1);
  const ux = Math.cos(angle), uy = Math.sin(angle);        // along a row
  const vx = -uy, vy = ux;                                 // across rows
  const w = (cols - 1) * step, h = (rows - 1) * rowGap;
  const pts: Vec2[] = [];
  for (let rI = 0; rI < rows; rI++) {
    for (let cI = 0; cI < cols; cI++) {
      const c = rI % 2 ? cols - 1 - cI : cI;               // serpentine
      const ox = c * step - w / 2, oy = rI * rowGap - h / 2;
      pts.push(vec(start.x + ux * ox + vx * oy, start.y + uy * ox + vy * oy));
    }
  }
  return pts;
}, { around: true, siteFrac: 0.55 });

/** CONCENTRIC RINGS around `start` — druidic stone circles, fairy courts,
 *  camp rings. span = the OUTER radius; each ring's anchor count derives from
 *  its circumference / step. params: rings ([lo,hi] roll, default [2,3]),
 *  innerFrac (innermost ring's fraction of the outer radius, default
 *  1/rings). Rings run inner→outer, each phase-offset by the golden angle so
 *  spokes never align into artificial rays. Draws: radius, a0, rings roll. */
registerFormationArranger('orbit', (ctx, def, start, rng) => {
  const outer = rng.range(def.span[0], def.span[1]);
  const a0 = rng.range(0, Math.PI * 2);
  const ringBand = Array.isArray(def.params?.rings) ? def.params.rings as [number, number] : [2, 3];
  const rings = Math.max(1, rng.int(ringBand[0], ringBand[1]));
  const step = def.step ?? 46;
  const innerFrac = typeof def.params?.innerFrac === 'number' ? def.params.innerFrac : 1 / rings;
  const inner = outer * Math.max(0.1, Math.min(1, innerFrac));
  const GOLDEN = 2.399963229728653;
  const pts: Vec2[] = [];
  for (let rI = 0; rI < rings; rI++) {
    const radius = rings === 1 ? outer : inner + ((outer - inner) * rI) / (rings - 1);
    const n = Math.max(3, Math.round((Math.PI * 2 * radius) / step));
    const phase = a0 + rI * GOLDEN;
    for (let i = 0; i < n; i++) {
      const a = phase + (i / n) * Math.PI * 2;
      pts.push(vec(start.x + Math.cos(a) * radius, start.y + Math.sin(a) * radius));
    }
  }
  return pts;
}, { around: true, siteFrac: 0.9 });

/** INTERLEAVED STRANDS woven along one bearing — braided reeds, kelp ropes,
 *  root plaits. span = the braid's LENGTH; strands cross where their sine
 *  offsets meet zero. Anchors interleave strand-by-strand at each step
 *  (s0,s1,… then advance), so `every: strands` picks out ONE strand and
 *  `every: 1` plants the full weave. params: strands (default 2), weave
 *  (perpendicular amplitude, default 30), wavelength (default step*6).
 *  Draws: span, dir, phase — geometry after that is pure. */
registerFormationArranger('braid', (ctx, def, start, rng) => {
  const span = rng.range(def.span[0], def.span[1]);
  const dir = rng.range(0, Math.PI * 2);
  const phase = rng.range(0, Math.PI * 2);
  const step = def.step ?? 46;
  const strands = Math.max(2, Math.min(4, typeof def.params?.strands === 'number' ? Math.round(def.params.strands) : 2));
  const weave = typeof def.params?.weave === 'number' ? def.params.weave : 30;
  const wavelength = typeof def.params?.wavelength === 'number' ? Math.max(step, def.params.wavelength) : step * 6;
  const ux = Math.cos(dir), uy = Math.sin(dir);
  const px = -uy, py = ux;
  const pts: Vec2[] = [];
  for (let s = 0; s <= span; s += step) {
    for (let k = 0; k < strands; k++) {
      const off = Math.sin((s / wavelength) * Math.PI * 2 + phase + (k * Math.PI * 2) / strands) * weave;
      pts.push(vec(start.x + ux * s + px * off, start.y + uy * s + py * off));
    }
  }
  return pts;
}, { siteFrac: 0.3 });

function stampFormation(ctx: GenCtx, def: FormationDef): void {
  const arranger = FORMATION_ARRANGERS[def.arrange];
  if (!arranger) {
    if (!unknownStampWarned.has(`formation:${def.arrange}`)) {
      unknownStampWarned.add(`formation:${def.arrange}`);
      console.warn(`[formations] '${def.id}': unknown arranger '${def.arrange}' — skipped`);
    }
    return;
  }
  // Siting clearance: around-arrangers (arc/ring/orbit/grid) need their whole
  // extent clear-ish; chains just need their head sited (the per-piece gates
  // walk the rest). New arrangers declare their policy via registration META;
  // the arc/ring fallback keeps the pre-meta built-ins byte-identical.
  const meta = FORMATION_ARRANGER_META[def.arrange];
  const around = meta?.around ?? (def.arrange === 'arc' || def.arrange === 'ring');
  const siteFrac = meta?.siteFrac ?? (around ? 0.9 : 0.3);
  const site = def.siteRadius ?? Math.round(def.span[1] * siteFrac);
  // A composition SITE pre-resolves the origin (shared with the bundle's other
  // entries); otherwise the chain sites itself exactly as before — on walkable
  // ground when the def demands it (siteWalk: the cloud-isle geometries).
  let start: Vec2 | null | undefined = ctx.siteAt;
  if (!start) {
    const prevSiteWalk = ctx.siteWalk;
    try {
      ctx.siteWalk = def.siteWalk;
      start = findSpot(ctx, site, def.hard ?? false, 24, false);
    } finally {
      ctx.siteWalk = prevSiteWalk;
    }
  }
  if (!start) return;
  const anchors = arranger(ctx, def, start, ctx.rng);
  if (anchors.length < 2) return;
  const formationStart = ctx.doodads.length;
  // 'chain' rot: face ALONG the chain (a row's line, a ring's tangent) —
  // computed from the anchors themselves, so it costs the rng stream NOTHING
  // (boolean rot keeps drawing exactly as before).
  const chainRot = (i: number): number => {
    const a = anchors[i === anchors.length - 1 ? i - 1 : i];
    const b = anchors[i === anchors.length - 1 ? i : i + 1];
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  for (const piece of def.pieces) {
    const rule = doodadRule(piece.kind);
    const hard = !!rule.blocksMove;
    const every = Math.max(1, piece.every ?? 1);
    for (let i = 0; i < anchors.length; i++) {
      if (i % every || (piece.anchorSlots && !piece.anchorSlots.includes(i))) continue;
      const n = piece.count ? ctx.rng.int(piece.count[0], piece.count[1]) : 1;
      for (let k = 0; k < n; k++) {
        // Draws BEFORE filters (findSpot discipline): a rejected anchor must
        // not shift the sequence for the rest of the chain.
        const r = ctx.rng.range(piece.radius[0], piece.radius[1]);
        const rot = piece.rot === 'chain' ? chainRot(i)
          : piece.rot ? ctx.rng.range(0, Math.PI * 2) : undefined;
        let p = anchors[i];
        if (piece.jitter) {
          const ang = ctx.rng.range(0, Math.PI * 2);
          const off = ctx.rng.range(0, piece.jitter);
          p = vec(p.x + Math.cos(ang) * off, p.y + Math.sin(ang) * off);
        }
        if (!clearOf(ctx, p, r, hard)) continue;
        if (inReserved(ctx, p, r, def.furnishClearing ? ctx.siteAt : undefined)) continue;
        if (ctx.walk && walkGated(piece.kind) && !ruleIgnored(ctx, 'walk') && !ctx.walk.isWalkable(p.x, p.y)) continue;
        if (rule.forbidOn && !ruleIgnored(ctx, 'forbid') && !areaFreeOf(ctx, p, r, rule.forbidOn)) continue;
        // The coherence gates: an arrangement CONFORMS to the land — a kelp
        // curtain follows its water and drops the anchors that meandered
        // dry; a boulder train breaks for the road it crosses (the way's
        // sweep would carve them regardless — refusing here keeps the chain
        // reading arranged, not carved). Waivable per row (rules.ignore).
        if (rule.blocksMove && !ruleIgnored(ctx, 'clearway')
          && onClearway(ctx, p, r * (rule.bodyScale ?? 1))) continue;
        if (rule.habitat && !ctx.aquatic && !ruleIgnored(ctx, 'habitat')
          && !nearHabitatGround(ctx, p, rule.habitat)) continue;
        if (isSolid(piece.kind) && overlapsSolidBefore(ctx, p, r, def.furnishClearing ? ctx.doodads.length : formationStart)) continue;
        ctx.doodads.push({ pos: p, radius: r, kind: piece.kind, rot,
          ...(def.arrange === 'steading' ? { yardOrigin: start } : {}) });
      }
    }
  }
  if (def.poi && ctx.doodads.length > formationStart) ctx.pois.push(start);
}

registerStamp('formation', (ctx, spec) => {
  const def = spec.formation ? FORMATIONS[spec.formation] : undefined;
  if (def) stampFormation(ctx, def);
});

// NEGATIVE SPACE — a clearing: a reserved glade EVERY placement path already
// flows around (findSpot, blobs, pours, cliffs, ravines, rivers, landmarks,
// structures all consult reservations). Order in the layout list decides what
// it suppresses: clearings authored FIRST keep the whole scatter out — open
// sightlines, breathing room, a fight arena the composition promises. Pure
// data, no new physics: the reservation IS the feature.
registerStamp('clearing', (ctx, spec) => {
  const band = spec.radius ?? [90, 170];
  const r = ctx.rng.range(band[0], band[1]);
  const p = ctx.siteAt ?? findSpot(ctx, r * 0.7, false, 0, false);
  if (!p) return;
  ctx.reserved.push({ pos: p, radius: r });
});

// COMPOSITIONS — whole-zone PLANNING above single layout entries: one picked
// bundle COORDINATES clearings, formations, and banded scatter around shared
// named SITES, so "a glade ringed by standing stones" is one authored idea, not
// three independent rolls that happen to miss each other. Everything data: a
// CompositionDef names its sites + pre/post entries (the same StampSpec
// vocabulary tilesets speak, plus `at` referencing a site); zones pick from
// weighted CompositionRoll pools merged at mint (tileset + biome, like
// structure rolls). PRE entries stamp before the base layout (their clearings
// suppress the whole scatter); POST entries stamp after landmark/structure
// rolls (their shore bands measure every liquid, their pieces route around
// every reservation). `when` gates a bundle on the zone's BAKED geography
// (def.geo climate/biomeDepth) — a frost hollow only where the world runs
// cold — checked after the pick roll so filters never shift draws.

export interface CompositionSite {
  id: string;
  /** Probe clearance band (rolled, then sited via findSpot). */
  radius: [number, number];
  /** Optional strata band the site must satisfy (the WhereSpec vocabulary —
   *  a heart on the rim, a hollow where the climate field runs cold). */
  where?: WhereSpec;
  /** Portal-margin policy for the site probe (default false = soft). */
  hard?: boolean;
  /** Resolve this anchor on WALKABLE ground (GenCtx.siteWalk): opt in where the
   *  bundle's country is mostly open sky (the Aetherial shelves, the Driftways'
   *  isles) — a walk-blind site strands the whole bundle, clearing and pieces
   *  together, over the void. Unset = the exact acceptance (and rng stream) of
   *  today, because the filter lives INSIDE findSpot's try loop. */
  siteWalk?: boolean;
  /** THE ALOFT SITE (the tier fabric — the landmark siteTier's composition
   *  sibling): the anchor STEPS to the nearest story-`siteTier` floor once
   *  the generator has painted one (the anchor snap's story half — sites
   *  resolve before any grid exists, so the walk gate cannot run inside
   *  findSpot here), and while this site's entries stamp, the walk truth IS
   *  the story's floor: every piece gate (walk-gating, void, cluster/
   *  formation) judges the story, and pieces seated on it are stamped with
   *  its tier — the bundle becomes the STORY's arrangement. Boot validation
   *  refuses structure entries (walls would flatten the story) and POI
   *  clusters (a tier-0 promise) at an aloft site. Takes precedence over
   *  siteWalk; ≥1; unset = byte-identical. */
  siteTier?: number;
}

export interface CompositionDef {
  id: string;
  /** Named shared anchors resolved ONCE per pick — entries reference them via
   *  StampSpec.at, so a clearing and the orbit ringing it share one center. */
  sites?: CompositionSite[];
  /** Stamped BEFORE the zone's base layout (reservations land first). */
  pre?: StampSpec[];
  /** Stamped AFTER the base layout + landmark/structure rolls. */
  post?: StampSpec[];
  /** Geo gates on def.geo: keys are 'biomeDepth' or a climate axis id; a zone
   *  missing the datum PASSES (neutral — authored zones without baked climate
   *  still roll the bundle). */
  when?: Record<string, { min?: number; max?: number }>;
}

const COMPOSITIONS: Record<string, CompositionDef> = {};

export function registerComposition(def: CompositionDef): void {
  if (COMPOSITIONS[def.id]) console.warn(`[compositions] re-registering '${def.id}' — overriding`);
  COMPOSITIONS[def.id] = def;
}

export function hasComposition(id: string): boolean { return id in COMPOSITIONS; }

/** All registered composition defs (boot validation + the generation QA sweep). */
export function compositionDefs(): CompositionDef[] { return Object.values(COMPOSITIONS); }

/** The stamps that consume a composition site (ctx.siteAt) as their anchor —
 *  validation warns when `at` rides any other kind (it would be silently
 *  ignored: those handlers site themselves). */
export const SITE_AWARE_STAMPS: ReadonlySet<string> = new Set(['clearing', 'formation', 'cluster', 'structure']);

interface CompositionPlan {
  def: CompositionDef;
  sites: Record<string, Vec2>;
  /** Index into ctx.reserved where this bundle's PRE entries began — the window
   *  the anchor snap carries with it (see snapWalkSites). */
  reservedFrom?: number;
}

/** Resolve a bundle's shared anchors. Each site's band draw happens BEFORE its
 *  filters (the findSpot discipline), and both transients it rides — the strata
 *  band and the walk gate — are saved and restored per site, so neither leaks
 *  into the next site or out into the zone's own scatter. */
function resolveSites(ctx: GenCtx, c: CompositionDef): Record<string, Vec2> {
  const sites: Record<string, Vec2> = {};
  for (const s of c.sites ?? []) {
    const r = ctx.rng.range(s.radius[0], s.radius[1]);
    const prevGate = ctx.fieldGate;
    const prevSiteWalk = ctx.siteWalk;
    try {
      ctx.fieldGate = compileFieldGate(ctx, s.where);
      ctx.siteWalk = s.siteWalk;
      const p = findSpot(ctx, r, s.hard ?? false, 0, false);
      if (p) sites[s.id] = p;
    } finally {
      ctx.fieldGate = prevGate;
      ctx.siteWalk = prevSiteWalk;
    }
  }
  return sites;
}

function compositionEligible(def: ZoneDef, c: CompositionDef): boolean {
  if (!c.when) return true;
  for (const [key, band] of Object.entries(c.when)) {
    const v = key === 'biomeDepth' ? def.geo?.biomeDepth : def.geo?.climate?.[key];
    if (v === undefined) continue; // datum not baked → neutral pass
    if (v < (band.min ?? -Infinity) || v > (band.max ?? Infinity)) return false;
  }
  return true;
}

/** Stamp one phase's entries, threading each entry's site (if any) through the
 *  ctx.siteAt transient. The count roll mirrors plainsLayout exactly; an entry
 *  whose site failed to resolve stands down AFTER its count draw (the
 *  rolls-before-filters discipline, at bundle scale).
 *
 *  THE ALOFT WINDOW (CompositionSite.siteTier, via `siteDefs`): while an
 *  aloft site's entry stamps, ctx.walk IS the story's floor view — every
 *  piece gate in the chain (findSpot's walk gate, cluster/formation
 *  walk-gating, the void probe's read-through) judges the story instead of
 *  the valley, and pieces the entry seated on story floor are stamped with
 *  its tier (the bundle becomes the STORY's arrangement; strays past the rim
 *  keep tier 0 honestly). A declared story with no tier fabric or no grid
 *  stands the entry down loudly AFTER its count draw. Entries at ordinary
 *  sites save/restore the same transients untouched — byte-identical. */
function stampCompositionEntries(
  ctx: GenCtx, entries: StampSpec[] | undefined, sites: Record<string, Vec2>,
  siteDefs?: CompositionSite[],
): void {
  for (const spec of entries ?? []) {
    const aloftSite = spec.at ? siteDefs?.find(s => s.id === spec.at) : undefined;
    const aloftTier = aloftSite?.siteTier && aloftSite.siteTier >= 1 ? aloftSite.siteTier : undefined;
    const n = ctx.rng.int(spec.count[0], spec.count[1]);
    for (let i = 0; i < n; i++) {
      if (spec.at && !sites[spec.at]) continue;
      const prev = ctx.siteAt;
      const prevWalk = ctx.walk;
      const from = ctx.doodads.length;
      try {
        ctx.siteAt = spec.at ? sites[spec.at] : undefined;
        if (aloftTier) {
          if (!TIER_SITING || !ctx.walk) {
            if (!unknownStampWarned.has(`aloft:site:${spec.at}`)) {
              unknownStampWarned.add(`aloft:site:${spec.at}`);
              console.warn(`[compositions] site '${spec.at}' asks an aloft seat but no tier fabric/grid stands — its entries stand down`);
            }
            continue;
          }
          ctx.walk = TIER_SITING.view(ctx.walk, aloftTier);
        }
        stamp(ctx, spec);
      } finally {
        ctx.siteAt = prev;
        ctx.walk = prevWalk;
        if (aloftTier && TIER_SITING && prevWalk) {
          const v = TIER_SITING.view(prevWalk, aloftTier);
          for (let k = from; k < ctx.doodads.length; k++) {
            const d = ctx.doodads[k];
            if (d.tier === undefined && v.isWalkable(d.pos.x, d.pos.y)) d.tier = aloftTier;
          }
        }
      }
    }
  }
}

/** Roll the zone's composition picks, resolve their shared sites, and stamp
 *  their PRE entries. Returns the plans so the POST phase reuses the exact
 *  same sites. Draws rng only when def.compositions exists — zones without
 *  rolls are byte-identical. */
function planCompositions(ctx: GenCtx, def: ZoneDef): CompositionPlan[] {
  const plans: CompositionPlan[] = [];
  for (const roll of def.compositions ?? []) {
    const hit = ctx.rng.chance(roll.chance); // roll BEFORE the filters
    if (!hit) continue;
    const c = COMPOSITIONS[roll.composition];
    if (!c) {
      if (!unknownStampWarned.has(`composition:${roll.composition}`)) {
        unknownStampWarned.add(`composition:${roll.composition}`);
        console.warn(`[compositions] zone rolls unregistered composition '${roll.composition}' — skipped`);
      }
      continue;
    }
    if (!compositionEligible(def, c)) continue;
    const sites = resolveSites(ctx, c);
    const reservedFrom = ctx.reserved.length;
    stampCompositionEntries(ctx, c.pre, sites, c.sites);
    plans.push({ def: c, sites, reservedFrom });
  }
  return plans;
}

/** THE ANCHOR SNAP — the walk half of CompositionSite.siteWalk.
 *
 *  A bundle's shared anchor is resolved HERE, before the layout generator, on
 *  purpose: a PRE clearing has to sweep its court before the scatter fills it.
 *  But ctx.walk is painted BY that generator, so at plan time there is no walk
 *  field to gate against and the probe inside findSpot passes everything — a
 *  declared siteWalk site would be a lever that silently does nothing.
 *
 *  So the anchor is resolved exactly like any other (identical draws — every
 *  zone's generation stays byte-identical, declared or not), and the moment the
 *  grid exists a declared anchor STEPS to the nearest standing ground, carrying
 *  the reservations its own PRE entries swept along with it so the court and
 *  the pieces it was cleared for stay one arrangement. snapToWalkable is a pure
 *  deterministic resolver: no rng is drawn, so nothing downstream re-phases.
 *  (Should a walk field ever predate this phase, findSpot's probe gates the
 *  site directly and this pass simply finds nothing to move.)
 */
function snapWalkSites(ctx: GenCtx, plans: CompositionPlan[]): void {
  const walk = ctx.walk;
  if (!walk) return;
  for (const plan of plans) {
    for (const s of plan.def.sites ?? []) {
      // THE ALOFT SITE steps through the STORY's own view (siteTier wins over
      // siteWalk); a declared story with no tier fabric leaves the site put —
      // the entry stamp stands the bundle down loudly there.
      const aloftTier = s.siteTier && s.siteTier >= 1 ? s.siteTier : undefined;
      if (!s.siteWalk && !aloftTier) continue;
      const view = aloftTier ? (TIER_SITING ? TIER_SITING.view(walk, aloftTier) : null) : walk;
      if (!view) continue;
      const p = plan.sites[s.id];
      if (!p || view.isWalkable(p.x, p.y)) continue;
      const q = view.snapToWalkable(p);
      // Carry only what this anchor itself swept: a site-anchored clearing
      // reserves a circle centred EXACTLY on the site point, so identity of
      // position is an exact attribution — a sibling site's court in the same
      // bundle can never be mistaken for this one's.
      for (let i = plan.reservedFrom ?? ctx.reserved.length; i < ctx.reserved.length; i++) {
        const r = ctx.reserved[i];
        if ('pos' in r && r.pos.x === p.x && r.pos.y === p.y) r.pos = q;
      }
      plan.sites[s.id] = q;
    }
  }
}

function runCompositionPost(ctx: GenCtx, plans: CompositionPlan[]): void {
  for (const plan of plans) stampCompositionEntries(ctx, plan.def.post, plan.sites, plan.def.sites);
}

/** Run a list of layout entries through the stamp dispatcher (count rolls
 *  mirror plainsLayout exactly) — the furnishing primitive: interior room
 *  roles, package dressings, and future composed generators reuse the whole
 *  stamp vocabulary (where bands, rule overrides, clusters) without touching
 *  the dispatcher. Combine with ctx.sampleRect for scoped scatter. */
export function stampEntries(ctx: GenCtx, entries: StampSpec[] | undefined): void {
  stampCompositionEntries(ctx, entries, {});
}

/** BOOT VALIDATION for composition defs (mirrors validateStamps' contract:
 *  callers feed entry specs into validateStamps separately; this checks the
 *  composition-LOCAL invariants — `at` refs resolve to declared sites, `at`
 *  rides only site-aware stamps, `when` keys name a known geo datum). The
 *  climate-axis check is a callback so this module stays data-import-free. */
export function validateCompositions(isClimateAxis?: (id: string) => boolean): string[] {
  const errs: string[] = [];
  for (const c of compositionDefs()) {
    const siteIds = new Set((c.sites ?? []).map(s => s.id));
    for (const s of c.sites ?? []) {
      if (s.radius[0] > s.radius[1]) errs.push(`composition '${c.id}': site '${s.id}' radius band inverted`);
      if (s.where && !hasGenField(s.where.field)) {
        errs.push(`composition '${c.id}': site '${s.id}' names unregistered field '${s.where.field}'`);
      }
    }
    // PRE runs BEFORE the layout generator — no walk grid exists yet, so a
    // piece-planting stamp there would embed doodads in cells a grid layout
    // later paints as wall. Reservation stamps are the pre vocabulary.
    for (const e of c.pre ?? []) {
      if (e.kind !== 'clearing') {
        errs.push(`composition '${c.id}': pre entry '${e.kind}' — pre precedes the layout generator (no walk grid yet); only reservation stamps (clearing) belong there, pieces go in post`);
      }
    }
    const aloftIds = new Set((c.sites ?? []).filter(s => s.siteTier && s.siteTier >= 1).map(s => s.id));
    for (const [phase, entries] of [['pre', c.pre], ['post', c.post]] as const) {
      for (const e of entries ?? []) {
        if (!e.at) continue;
        if (!siteIds.has(e.at)) errs.push(`composition '${c.id}': ${phase} entry '${e.kind}' references undeclared site '${e.at}'`);
        if (!SITE_AWARE_STAMPS.has(e.kind)) errs.push(`composition '${c.id}': ${phase} entry '${e.kind}' carries at:'${e.at}' but that stamp sites itself — the site would be ignored`);
        // A pinned entry never calls findSpot, so a where band on it is dead
        // data — the SITE carries the band instead (CompositionSite.where).
        if (e.where) errs.push(`composition '${c.id}': ${phase} entry '${e.kind}' carries BOTH at:'${e.at}' and a where band — the band is ignored (put it on the site)`);
        // THE ALOFT SITE's honesty gates (CompositionSite.siteTier): a
        // structure RAISES WALLS (region paint — the story would be
        // flattened into valley masonry), and a POI cluster registers a
        // TIER-0 promise the reachability net would then carve a valley
        // corridor toward. Both refused at boot, never silently up there.
        if (aloftIds.has(e.at)) {
          if (e.kind === 'structure') {
            errs.push(`composition '${c.id}': ${phase} entry 'structure' at aloft site '${e.at}' — walls would flatten the story (aloft sites serve doodad vocabularies: clearing/formation/cluster)`);
          }
          if (e.kind === 'cluster' && e.cluster && CLUSTERS[e.cluster]?.poi) {
            errs.push(`composition '${c.id}': ${phase} cluster '${e.cluster}' at aloft site '${e.at}' declares poi — a tier-0 promise no story seat may make`);
          }
        }
      }
    }
    for (const key of Object.keys(c.when ?? {})) {
      if (key !== 'biomeDepth' && isClimateAxis && !isClimateAxis(key)) {
        errs.push(`composition '${c.id}': when-gate names unknown geo datum '${key}'`);
      }
    }
  }
  return errs;
}

/** BOOT VALIDATION (wired in sim.ts like the biome validators): every layout
 *  entry across the authored data must name a registered stamp, every cluster/
 *  structure ref must resolve, and no cluster piece may emit a seed-paired kind
 *  (cave_entrance's caveSeeds zip would shear). The caller supplies the layout
 *  sources so this module stays data-import-free (no engine→data cycle). */
export function validateStamps(sources: { source: string; specs: StampSpec[]; allowAt?: boolean }[]): string[] {
  const bad: string[] = [];
  for (const { source, specs, allowAt } of sources) {
    for (const s of specs ?? []) {
      if (!hasStamp(s.kind)) bad.push(`${source}: unregistered stamp '${s.kind}'`);
      // `at` is composition-site vocabulary — on a tileset/zone row it names a
      // site that can never exist, and the stamp would silently self-site.
      if (s.at && !allowAt) bad.push(`${source}: entry '${s.kind}' carries at:'${s.at}' outside a composition — sites only exist there`);
      if (s.kind === 'cluster' && (!s.cluster || !hasCluster(s.cluster))) {
        bad.push(`${source}: cluster stamp names unknown cluster '${s.cluster ?? '(none)'}'`);
      }
      if (s.kind === 'landmark' && (!s.landmark || !hasLandmark(s.landmark))) {
        bad.push(`${source}: landmark stamp names unknown landmark '${s.landmark ?? '(none)'}'`);
      }
      if (s.kind === 'structure' && s.structure && !STRUCTURES[s.structure]) {
        bad.push(`${source}: structure stamp names unknown structure '${s.structure}'`);
      }
      if (s.kind === 'formation' && (!s.formation || !hasFormation(s.formation))) {
        bad.push(`${source}: formation stamp names unknown formation '${s.formation ?? '(none)'}'`);
      }
      if (s.where) {
        if (!hasGenField(s.where.field)) {
          bad.push(`${source}: where band names unregistered gen field '${s.where.field}'`);
        }
        // Effective bounds (unset = unbounded), so a defaulted bound crossing
        // an explicit one is caught too.
        if ((s.where.min ?? 0) >= (s.where.max ?? Infinity)) {
          bad.push(`${source}: where band is empty (min ${s.where.min} ≥ max ${s.where.max ?? '∞'})`);
        }
      }
    }
  }
  for (const f of formationDefs()) {
    if (!hasFormationArranger(f.arrange)) {
      bad.push(`formation '${f.id}': unknown arranger '${f.arrange}'`);
    }
    if (!(f.span[0] > 0) || !(f.span[1] >= f.span[0])) {
      bad.push(`formation '${f.id}': degenerate span [${f.span[0]}, ${f.span[1]}]`);
    }
    // A zero/negative step never advances an arranger's chain loop — the one
    // authoring typo that HANGS generation instead of degrading.
    if (f.step !== undefined && !(f.step > 0)) {
      bad.push(`formation '${f.id}': step must be > 0 (got ${f.step})`);
    }
    for (const p of f.pieces) {
      if (doodadRule(p.kind).seedPaired) {
        bad.push(`formation '${f.id}': piece kind '${p.kind}' is seed-paired (only its dedicated stamp may emit it)`);
      }
      if (!hasDoodadRule(p.kind)) {
        bad.push(`formation '${f.id}': piece kind '${p.kind}' has NO registered rule (falls to walkable ground — typo?)`);
      }
    }
  }
  for (const c of clusterDefs()) {
    for (const p of c.pieces) {
      if (doodadRule(p.kind).seedPaired) {
        bad.push(`cluster '${c.id}': piece kind '${p.kind}' is seed-paired (only its dedicated stamp may emit it)`);
      }
      // A mistyped piece kind silently becomes default walkable ground with
      // the generic-disc render — flag it like legend/fx kinds are flagged.
      if (!hasDoodadRule(p.kind)) {
        bad.push(`cluster '${c.id}': piece kind '${p.kind}' has NO registered rule (falls to walkable ground — typo?)`);
      }
    }
    if (c.anchor.kind && !hasDoodadRule(c.anchor.kind)) {
      bad.push(`cluster '${c.id}': anchor kind '${c.anchor.kind}' has NO registered rule (typo?)`);
    }
  }
  return bad;
}

/** A single tree (or palm): a rock that grew up. The kind is parametric so a
 *  palm reuses the exact placement logic — modularity for the next canopy. */
function stampTree(ctx: GenCtx, radius: [number, number], kind: DoodadKind = 'tree'): void {
  const r = ctx.rng.range(radius[0], radius[1]);
  const p = findSpot(ctx, r, true, doodadRule(kind).spacing ?? 0, true, kind);
  if (p) ctx.doodads.push({ pos: p, radius: r, kind, rot: ctx.rng.range(0, Math.PI * 2) });
}

/** A thicket: a tight cluster of impassable bramble wrapped in a vine mat —
 *  real cover you cannot push through, only fight around. */
function stampThicket(ctx: GenCtx): void {
  const center = findSpot(ctx, 80, true, doodadRule('thicket').spacing ?? 0, true, 'thicket');
  if (!center) return;
  const before = ctx.doodads.length; // thicket pieces avoid earlier solids, pack among themselves
  const n = ctx.rng.int(4, 7);
  for (let i = 0; i < n; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2);
    const off = ctx.rng.range(14, 70);
    const r = ctx.rng.range(16, 26);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (!clearOf(ctx, p, r, true) || inReserved(ctx, p, r)) continue;
    if (overlapsSolidBefore(ctx, p, r, before)) continue;
    ctx.doodads.push({ pos: p, radius: r, kind: 'thicket', rot: ctx.rng.range(0, Math.PI * 2) });
  }
  ctx.doodads.push({ pos: center, radius: ctx.rng.range(30, 46), kind: 'vines' });
}

/** A single tombstone — generateLayout already loops per rolled count, so the
 *  crypt's headstone field grows from a `tombstone` stamp with a high count. */
function stampGraves(ctx: GenCtx): void {
  const r = ctx.rng.range(10, 16);
  const p = findSpot(ctx, r, true, doodadRule('tombstone').spacing ?? 0, true, 'tombstone');
  // A slight lean (±~17°), not a full spin — headstones stand upright, just
  // weathered askew like an old graveyard.
  if (p) ctx.doodads.push({ pos: p, radius: r, kind: 'tombstone', rot: ctx.rng.range(-0.3, 0.3) });
}

/** A shallow swathe: a wading-depth water patch (beaches and isle shores). It
 *  reuses the water kind with `shallow:true`, so groundAt wades it, never swims. */
function stampShallows(ctx: GenCtx): void {
  // Shallow water pours like every water body now — one wadeable organic
  // sheet (no depth heart: shallows are shallow by contract), fused with
  // whatever channel or pool it laps against by the zone-level pass.
  if (doodadRule('water').pour) {
    pourBody(ctx, 'water', [26, 78], [5, 9], false, { shallow: true });
    return;
  }
  const R = ctx.rng.range(26, 78);
  const center = findSpot(ctx, R * 1.6, false, 16, false); // ground: merges over solids
  if (!center) return;
  const n = ctx.rng.int(5, 9);
  ctx.doodads.push({ pos: center, radius: R, kind: 'water', shallow: true });
  for (let i = 0; i < n; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2);
    const off = ctx.rng.range(R * 0.5, R * 1.2);
    const r = R * ctx.rng.range(0.55, 0.95);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (!clearOf(ctx, p, r, false) || inReserved(ctx, p, r)) continue;
    ctx.doodads.push({ pos: p, radius: r, kind: 'water', shallow: true });
  }
}

/** A cave mouth: a non-blocking trigger doodad with a STABLE per-entrance seed
 *  recorded in lock-step, so the same cave regenerates on every revisit. The
 *  doodad and its seed are pushed together; loadZone zips them back by index. */
function stampCaveMouth(ctx: GenCtx): void {
  const p = findSpot(ctx, 30, true, doodadRule('cave_entrance').spacing ?? 0, true, 'cave_entrance');
  if (!p) return;
  const seed = (ctx.rng.int(0, 0x7fffffff) ^ 0xca5e) >>> 0;
  ctx.doodads.push({ pos: p, radius: 28, kind: 'cave_entrance' });
  ctx.caveSeeds.push(seed);
}

/** A grove: trees crowded around brush and grass — real cover. */
function stampGrove(ctx: GenCtx): void {
  const center = findSpot(ctx, 90, true, 30);
  if (!center) return;
  const before = ctx.doodads.length; // grove trees avoid earlier solids, not each other
  const trees = ctx.rng.int(3, 6);
  for (let i = 0; i < trees; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2);
    const off = ctx.rng.range(20, 85);
    const r = ctx.rng.range(13, 22);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (!clearOf(ctx, p, r, true) || inReserved(ctx, p, r)) continue;
    if (overlapsSolidBefore(ctx, p, r, before)) continue;
    ctx.doodads.push({ pos: p, radius: r, kind: 'tree', rot: ctx.rng.range(0, Math.PI * 2) });
  }
  ctx.doodads.push({ pos: center, radius: ctx.rng.range(34, 50), kind: 'brush', rot: ctx.rng.range(0, Math.PI * 2) });
  ctx.doodads.push({
    pos: vec(center.x + ctx.rng.range(-30, 30), center.y + ctx.rng.range(-30, 30)),
    radius: ctx.rng.range(24, 40), kind: 'grass',
  });
}

/** Is this rule relaxed by the RUNNING stamp's override? (Transient, set by
 *  stamp() — reads draw nothing, so rng sequences are untouched.) */
function ruleIgnored(ctx: GenCtx, rule: StampIgnoreRule): boolean {
  return !!ctx.ruleOver?.ignore?.includes(rule);
}

/** Is this spot clear of the entry, the portals, and the zone border? */
function clearOf(ctx: GenCtx, p: Vec2, r: number, hard: boolean): boolean {
  if (!ruleIgnored(ctx, 'border')) {
    if (p.x < BORDER + r || p.x > ctx.arena.w - BORDER - r) return false;
    if (p.y < BORDER + r || p.y > ctx.arena.h - BORDER - r) return false;
  }
  if (ruleIgnored(ctx, 'portalClear')) return true;
  if (dist(p, ctx.entry) < r + ENTRY_CLEAR) return false;
  // Soft terrain (mud) may lap closer to portals than blocking terrain.
  const margin = hard ? EXIT_CLEAR : EXIT_CLEAR * 0.6;
  return !ctx.exits.some(e => dist(p, e) < r + margin);
}

/** Try a few random placements; null when the zone is too crowded. When
 *  `checkSolids` (default), the spacing test rejects spots overlapping any
 *  SOLID doodad — so solids never pile on each other. Ground stamps pass false
 *  so a blob may merge freely over rocks/trees (a pool laps the boulders). The
 *  placement DRAWS happen before the filter, so the rng sequence is unchanged. */
function findSpot(
  ctx: GenCtx, r: number, hard: boolean, spacing = 0, checkSolids = true, kind?: DoodadKind,
): Vec2 | null {
  const rule = kind ? doodadRule(kind) : null;
  const over = ctx.ruleOver;
  // Rule-breaker relaxations (absent = today's path, byte-identical): a spacing
  // override swaps the caller's gap; 'border' WIDENS the sample rect (the draw
  // COUNT is unchanged — 2 range draws per try either way, so rng stays aligned).
  // ignore:'spacing' keeps the OVERLAP test alive at zero gap (abut, never
  // intersect) — distinct from ignore:'solids', which skips the test entirely.
  const spacingIgnored = ruleIgnored(ctx, 'spacing');
  const effSpacing = spacingIgnored ? 0 : (over?.spacing ?? spacing);
  const inset = ruleIgnored(ctx, 'border') ? r : BORDER + r;
  // SCOPED SAMPLING (ctx.sampleRect, transient): a furnisher confines the try
  // rect to its room/site. Same 2 range draws per try — unset keeps the full
  // arena and the exact draw values of today. The inset floors at 0 so a
  // degenerate rect (sub-2px) samples inside itself instead of a REVERSED
  // range interval spraying tries outside the room.
  const sx = ctx.sampleRect?.x ?? 0, sy = ctx.sampleRect?.y ?? 0;
  const sw = ctx.sampleRect?.w ?? ctx.arena.w, sh = ctx.sampleRect?.h ?? ctx.arena.h;
  const rInset = ctx.sampleRect ? Math.max(0, Math.min(r, sw / 2 - 1, sh / 2 - 1)) : inset;
  // THE DRESS BUDGET (ctx.siteTryMul, transient): scarce-ground zones widen
  // the try count, never the per-try draw shape — unset = the legacy 26.
  const tryBudget = Math.max(1, Math.round(26 * (ctx.siteTryMul ?? 1)));
  for (let tries = 0; tries < tryBudget; tries++) {
    const p = vec(
      ctx.rng.range(sx + rInset, sx + sw - rInset),
      ctx.rng.range(sy + rInset, sy + sh - rInset));
    if (!clearOf(ctx, p, r, hard)) continue;
    if (inReserved(ctx, p, r)) continue;
    // WALKABLE SITE (ctx.siteWalk, transient): a mostly-void lattice rejects
    // the open-sky samples here, inside the try loop, so the 26 tries hunt
    // ground instead of settling for sky. Unset = no draw is filtered.
    if (ctx.siteWalk && ctx.walk && !ctx.walk.isWalkable(p.x, p.y)) continue;
    if ((effSpacing > 0 || spacingIgnored) && checkSolids && !ruleIgnored(ctx, 'solids')
        && overlapsSolidBefore(ctx, p, r, ctx.doodads.length, effSpacing)) continue;
    // RULE gates (only when a kind is supplied): keep solids/decoration on walkable
    // ground in grid zones, and out of forbidden pools/pits. Placed AFTER the legacy
    // checks so the rng draw sequence is byte-identical for callers passing no kind.
    if (rule) {
      // A row may OPT IN to walkable siting past its kind's own rule
      // (StampRuleOverride.walkOnly): a carved gut pours its pools into the
      // channels, not the rock — grid zones only, convex zones unchanged.
      if (!ruleIgnored(ctx, 'walk') && ctx.walk && (over?.walkOnly || walkGated(kind!))
        && !ctx.walk.isWalkable(p.x, p.y)) continue;
      // GROUND REQUIRED: nothing stands over open void (cloud_void, chasm)
      // unless its rule opts out — the walk gate covers walkability for
      // solids; this covers FLOATING for the non-walk-gated overlays too.
      if (!ruleIgnored(ctx, 'walk') && !rule.voidOk && overVoid(ctx, p.x, p.y)) continue;
      const forbid = over?.forbidOn ?? rule.forbidOn;
      if (!ruleIgnored(ctx, 'forbid') && forbid && !areaFreeOf(ctx, p, r, forbid)) continue;
      // CLEARWAY: body-blockers keep off traveled ways — tested at the BODY
      // radius (a crown may overhang the path; the trunk stays beside it).
      // Wild (overgrown) stretches don't claim. Acceptance-only, draw-free.
      if (!ruleIgnored(ctx, 'clearway') && rule.blocksMove
        && onClearway(ctx, p, r * (rule.bodyScale ?? 1))) continue;
      // HABITAT: ground-affine kinds keep to their context — an aquatic
      // arena satisfies everywhere; elsewhere qualifying ground must lie
      // within reach (pour the water, then bed the kelp — the ground-before
      // convention the shore field already documents).
      if (!ruleIgnored(ctx, 'habitat') && rule.habitat && !ctx.aquatic
        && !nearHabitatGround(ctx, p, rule.habitat)) continue;
    }
    // STRATA: the running entry's WHERE band (compiled by stamp()) — placed
    // LAST like the rule gates, so entries without a band keep their exact
    // rng acceptance sequence.
    if (ctx.fieldGate) {
      const v = ctx.fieldGate.sample(p.x, p.y);
      if (v < ctx.fieldGate.min || v > ctx.fieldGate.max) continue;
    }
    // BLEND: dither-accept against the zone's weight field — a 'base' entry
    // keeps (1-w) of its sitings, a 'with' entry keeps w, so the two kits
    // interleave along the field. The roll is a pure position hash (never
    // the layout rng): a gated entry can't shift any other entry's stream,
    // and the try-loop stays deterministic across co-op clients.
    if (ctx.blendField && ctx.blendSide !== undefined) {
      const w = ctx.blendField(p.x, p.y);
      const keep = ctx.blendSide === 1 ? w : 1 - w;
      if (keep < 1 && blendDither(p.x, p.y, genFieldSeed(ctx, 0x3b1d)) >= keep) continue;
    }
    return p;
  }
  return null;
}

// --- the stamps --------------------------------------------------------------

/** A single SOLID doodad placed by its own rule (spacing + walk-gating + forbidden
 *  grounds) — the generic body most solids share (boulders, organic pods, obsidian
 *  shards). Adding a solid kind needs only a DOODAD_RULES row + this stamp + a render
 *  branch; no bespoke placement code. */
function stampSolid(ctx: GenCtx, kind: DoodadKind, radius: [number, number]): void {
  const r = ctx.rng.range(radius[0], radius[1]);
  const p = findSpot(ctx, r, true, doodadRule(kind).spacing ?? 0, true, kind);
  if (p) ctx.doodads.push({ pos: p, radius: r, kind, rot: ctx.rng.range(0, Math.PI * 2) });
}

/** ONE-DRAW natural-size roll: most stones land small-to-mid (power-curve
 *  skew), a rare tail lands truly HUGE — pebbles to monoliths out of the same
 *  band. Exactly one rng draw, so every call site keeps its draw count; only
 *  the VALUE distribution widens (a bigger stone can still shift a later
 *  placement's acceptance — the golden-seed/baseline gates judge that). */
function sizeRoll(rng: GenCtx['rng'], lo: number, hi: number,
  opts?: { curve?: number; tail?: number; tailMul?: number }): number {
  const curve = opts?.curve ?? 1.6;
  const tail = opts?.tail ?? 0.06;
  const tailMul = opts?.tailMul ?? 1.9;
  const u = rng.range(0, 1);
  if (u >= 1 - tail) return hi * (1 + (tailMul - 1) * ((u - (1 - tail)) / tail));
  return lo + (hi - lo) * Math.pow(u / (1 - tail), curve);
}

/** Natural stone scatters at REAL spread — the lone 'rocks' stamp rolls the
 *  full pebble→boulder→rare-monolith gamut instead of a flat band. */
function stampRock(ctx: GenCtx, radius: [number, number]): void {
  const r = sizeRoll(ctx.rng, radius[0], radius[1]);
  const p = findSpot(ctx, r, true, doodadRule('rock').spacing ?? 0, true, 'rock');
  if (p) ctx.doodads.push({ pos: p, radius: r, kind: 'rock', rot: ctx.rng.range(0, Math.PI * 2) });
}

/** A BOULDER FIELD — an outcrop shrugging out of the ground: one anchor stone,
 *  shoulder rocks packed around it, scree spilling away downhill, and sometimes
 *  a cairn somebody balanced on the mess. The composed set-piece the lone
 *  'rocks' stamp scatters toward. */
function stampBoulderField(ctx: GenCtx): void {
  const center = findSpot(ctx, 90, true, doodadRule('rock').spacing ?? 0, true, 'rock');
  if (!center) return;
  const before = ctx.doodads.length;
  ctx.doodads.push({ pos: center, radius: sizeRoll(ctx.rng, 34, 54), kind: 'rock', rot: ctx.rng.range(0, Math.PI * 2) });
  const shoulders = ctx.rng.int(2, 4);
  for (let i = 0; i < shoulders; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2), off = ctx.rng.range(50, 94);
    const r = sizeRoll(ctx.rng, 14, 28);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (!clearOf(ctx, p, r, true) || inReserved(ctx, p, r)) continue;
    if (overlapsSolidBefore(ctx, p, r, before)) continue;
    ctx.doodads.push({ pos: p, radius: r, kind: 'rock', rot: ctx.rng.range(0, Math.PI * 2) });
  }
  const spills = ctx.rng.int(1, 3);
  for (let i = 0; i < spills; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2), off = ctx.rng.range(64, 124);
    // Draw the size BEFORE the reservation filter (the draws-before-filter
    // discipline every sibling loop here keeps): a spill skipped by a
    // reservation must not shift every later placement's rng, and the
    // reservation probe tests the disc's real radius.
    const r = ctx.rng.range(20, 34);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (inReserved(ctx, p, r)) continue;
    ctx.doodads.push({ pos: p, radius: r, kind: 'scree' });
  }
  if (ctx.rng.range(0, 1) < 0.25) {
    const ang = ctx.rng.range(0, Math.PI * 2);
    const p = vec(center.x + Math.cos(ang) * 132, center.y + Math.sin(ang) * 132);
    const r = ctx.rng.range(11, 15);
    if (clearOf(ctx, p, r, true) && !inReserved(ctx, p, r) && !overlapsSolidBefore(ctx, p, r, before)) {
      ctx.doodads.push({ pos: p, radius: r, kind: 'cairn', rot: ctx.rng.range(0, Math.PI * 2) });
    }
  }
}

/**
 * A cliff run: overlapping circles deposited along a wandering walk, so the
 * pieces weave together into a wall. Stops early rather than sealing off an
 * entry or portal.
 */
function stampCliff(ctx: GenCtx): void {
  const start = findSpot(ctx, 60, true, doodadRule('cliff').spacing ?? 0, true, 'cliff');
  if (!start) return;
  let dir = ctx.rng.range(0, Math.PI * 2);
  const steps = ctx.rng.int(7, 14);
  const baseR = ctx.rng.range(20, 30);
  let p = vec(start.x, start.y);
  for (let i = 0; i < steps; i++) {
    const r = baseR * ctx.rng.range(0.85, 1.2);
    if (!clearOf(ctx, p, r, true)) break;
    if (inReserved(ctx, p, r)) break; // cliffs don't wall off structures
    ctx.doodads.push({ pos: vec(p.x, p.y), radius: r, kind: 'cliff' });
    dir += ctx.rng.range(-0.45, 0.45);
    p = vec(p.x + Math.cos(dir) * r * 1.5, p.y + Math.sin(dir) * r * 1.5);
  }
}

/** Should a poured/fused cell at `c` be CUT? The SAME gates the piece scatter
 *  honored — zone border, entry/exit clears, reservations, and (for walk-gated
 *  kinds) the walk grid — each honoring the running stamp's rule-breaker
 *  relaxations, so a poured body flows around exactly what a scattered one
 *  skipped. `cr` is the reach the lattice actually paints (cell × 1.05). */
function cellGuarded(ctx: GenCtx, c: Vec2, cr: number, kind: DoodadKind, hard: boolean): boolean {
  const exitMargin = hard ? EXIT_CLEAR : EXIT_CLEAR * 0.6;
  // Border honored = the scatter's BORDER inset; ignored = still inside the
  // arena (the rule-breaker widened findSpot's rect, it never left the zone).
  const edge = ruleIgnored(ctx, 'border') ? cr : BORDER + cr;
  if (c.x < edge || c.x > ctx.arena.w - edge || c.y < edge || c.y > ctx.arena.h - edge) return true;
  if (!ruleIgnored(ctx, 'portalClear')) {
    if (dist(c, ctx.entry) < cr + ENTRY_CLEAR) return true;
    if (ctx.exits.some(e => dist(c, e) < cr + exitMargin)) return true;
  }
  if (inReserved(ctx, c, cr)) return true;
  // A row's walkOnly opt-in (StampRuleOverride) binds the poured CELLS too,
  // so an opted pour follows its carved channel instead of spilling into rock.
  if (!ruleIgnored(ctx, 'walk') && ctx.walk && (ctx.ruleOver?.walkOnly || walkGated(kind))
    && !ctx.walk.isWalkable(c.x, c.y)) return true;
  // GROUND REQUIRED: a poured cell never floats over open void either.
  if (!ruleIgnored(ctx, 'walk') && !doodadRule(kind).voidOk && overVoid(ctx, c.x, c.y)) return true;
  return false;
}

/** The solids whose rule FORBIDS standing in `kind` ground — every path that
 *  adds `kind` AFTER solids landed (pour, fuse) must flow around them, so the
 *  forbidOn contract holds regardless of stamp order: a geyser stays dry even
 *  when the marsh pours its pools afterwards. */
function forbiddersOf(ctx: GenCtx, kind: DoodadKind): Doodad[] {
  return ctx.doodads.filter(d => doodadRule(d.kind).forbidOn?.includes(kind));
}

/** Trim a poured mask by cellGuarded, cell by cell — plus the inverse
 *  forbidOn cut (the pour laps AROUND a forbid-carrying solid, leaving it a
 *  dry notch, exactly as the fuse does). */
function maskGuards(ctx: GenCtx, m: Mask, kind: DoodadKind, hard: boolean): void {
  const cr = m.cell * 1.05;
  const forbidders = ruleIgnored(ctx, 'forbid') ? [] : forbiddersOf(ctx, kind);
  // BANK WOBBLE (POUR_CFG / PourSpec.bankWobble): each cell's guard clearance
  // grows by seeded value noise, so a trim against a straight reservation or
  // portal boundary recedes on an organic lap instead of a guillotine line —
  // two ponds trimmed by one route corridor read as one razor line across
  // the zone (the straight-line playtest sighting). Trim-only-MORE by
  // construction: the guard tests run at cr + wob ≥ cr, so no contract
  // (reservation, portal clear, forbid) ever loosens.
  const wobAmp = doodadRule(kind).pour?.bankWobble ?? POUR_CFG.bankWobble;
  const wobSeed = genFieldSeed(ctx, 0x6b4a);
  for (let cy = 0; cy < m.rows; cy++) {
    for (let cx = 0; cx < m.cols; cx++) {
      if (!m.get(cx, cy)) continue;
      const c = m.center(cx, cy);
      const wob = wobAmp > 0
        ? valueNoise2(c.x, c.y, POUR_CFG.bankWobbleScale, wobSeed) * wobAmp : 0;
      if (cellGuarded(ctx, c, cr + wob, kind, hard)
        || forbidders.some(f => dist(c, f.pos) < cr + wob + f.radius)) {
        m.set(cx, cy, false);
      }
    }
  }
}

/** THE POUR — a blob stamp routed through the landmark geometry: one organic
 *  mask (a wobbled radial core + a lobe where the scatter rolled each piece)
 *  rasterized to the gen lattice and emitted via the shared paintLiquid
 *  idiom, so a bog reads as one cohesive body instead of a weave of stamped
 *  circles. Siting is unchanged (findSpot center, reserved/portal respect) —
 *  the guards act on CELLS now instead of piece centers, which is strictly
 *  finer-grained. Opt-in per kind via DoodadRule.pour; every knob data. */
function pourBody(
  ctx: GenCtx, kind: DoodadKind,
  radius: [number, number], pieces: [number, number], hard: boolean,
  opts?: { shallow?: boolean },
): void {
  const pour = doodadRule(kind).pour ?? {};
  const R = ctx.rng.range(radius[0], radius[1]);
  const center = findSpot(ctx, R * 1.8, hard, 20, false, kind);
  if (!center) return;
  const body = R * (pour.scale ?? 1.5);
  const wob = pour.wobble ?? 0.3;
  const seed = ctx.rng.int(0, 0x7fffffff);
  // Frame the mask over the body's worst reach, SNAPPED to the gen lattice
  // (an unsnapped mask bleeds against the walk grid — the placeLandmark rule).
  const reach = body * 2.2;
  const ox = Math.floor((center.x - reach) / GEN_CELL) * GEN_CELL;
  const oy = Math.floor((center.y - reach) / GEN_CELL) * GEN_CELL;
  const m = Mask.forRect(ox, oy, reach * 2 + GEN_CELL, reach * 2 + GEN_CELL);
  radial(m, center.x, center.y, a => body * (1 + bearingNoise(a, wob, seed)));
  // LOBES: the piece rolls, reshaped — each a smaller wobbled radial ORed on,
  // so a multi-lobed marsh keeps its sprawl without the circle seams. Lobe
  // radii keep the union INSIDE `reach` (0.95 + 0.55×(1+wob) < 2.2 for any
  // wobble ≤ 1), so the frame never clips a lobe.
  const n = ctx.rng.int(pieces[0], pieces[1]);
  for (let i = 0; i < n; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2);
    const off = ctx.rng.range(body * 0.45, body * 0.95);
    const lr = body * ctx.rng.range(0.3, 0.55);
    radial(m, center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off,
      a => lr * (1 + bearingNoise(a, wob, (seed + i + 1) >>> 0)));
  }
  maskGuards(ctx, m, kind, hard);
  // Depth heart FIRST (under the lattice): the scatter's old center disc,
  // kept so a poured pond still swims past LIQUID_CFG.deepInset at its
  // middle. The core's radius R never pokes past the wobbled rim (mask
  // radius ≥ body×(1−wob) = 1.05R at the default scale/wobble). Skipped when
  // it would flood a forbid-carrying solid (the inverse-forbidOn contract —
  // the lattice around it is already trimmed by maskGuards).
  if (pour.depthCore && !opts?.shallow) {
    const coreR = Math.min(R, body * 0.85);
    const dry = ruleIgnored(ctx, 'forbid') ? [] : forbiddersOf(ctx, kind);
    if (!dry.some(f => dist(center, f.pos) < coreR + f.radius)) {
      ctx.doodads.push({ pos: center, radius: coreR, kind });
    }
  }
  paintLiquid(ctx, null, m, { doodad: kind, ...(opts?.shallow ? { shallow: true } : {}) });
}

/** THE FUSE — the zone-level closure over poured ground kinds: bodies of the
 *  same kind that landed NEXT TO (or interlocked with) each other merge into
 *  ONE contiguous body instead of reading as circles jammed together. Two
 *  complementary halves, both additive and draw-free (no rng), so a zone
 *  without near-touching bodies is untouched and every already-placed disc
 *  keeps its exact geometry:
 *
 *  1. CLOSE (per kind + flag signature): the union rasterizes to the gen
 *     lattice and morphologically closes (grow+erode by fuseGap) — this fills
 *     the interlock artifacts, the pinholes and concave slivers where several
 *     circles almost meet. Signature-pure, so a fill never changes a ford
 *     into deep water.
 *  2. WELD (per kind, across signatures): a close cannot keep a tangent-thin
 *     bridge (erosion eats one-cell isthmuses), so near-touching BODIES are
 *     found by union-find over the discs and welded with a straight lattice
 *     seam wherever their rim gap is within reach (fuseGap × 2 cells). A weld
 *     touching a ford stays `shallow` — a junction may get easier to cross,
 *     never surprise-deep.
 *
 *  Runs before the portal splice + reachability passes, so every guard sees
 *  the fused geometry. This is the parity seam: stamps, landmarks, clusters,
 *  fx layers — however two bodies of a kind arrive near each other, they
 *  read as one. Seam cells emit at full density (no checker thinning): they
 *  are one-or-two-cell isthmuses, and a thinned isthmus would leak a gap. */
function fuseGroundBodies(ctx: GenCtx): void {
  const byKind = new Map<DoodadKind, { gap: number; discs: Doodad[] }>();
  for (const d of ctx.doodads) {
    if (d.keep || d.fall || d.gone) continue; // bespoke flags stay bespoke
    const pour = doodadRule(d.kind).pour;
    if (!pour) continue;
    const gap = pour.fuseGap ?? 1;
    if (gap <= 0) continue;
    let g = byKind.get(d.kind);
    if (!g) byKind.set(d.kind, g = { gap, discs: [] });
    g.discs.push(d);
  }
  const cell = GEN_CELL, cr = cell * 1.05;
  for (const [kind, g] of byKind) {
    if (g.discs.length < 2) continue;
    // INVERSE forbidOn: the fuse adds ground AFTER the solids landed, so it
    // honors their forbidOn retroactively — a weld between two lava bodies
    // must never flood the obsidian that legally sat in the gap between them
    // (the same contract maskGuards holds for pours).
    const forbidders = forbiddersOf(ctx, kind);
    const floods = (c: Vec2): boolean =>
      forbidders.some(f => dist(c, f.pos) < cr + f.radius);

    // --- 1. CLOSE, per flag signature -----------------------------------
    const bySig = new Map<string, Doodad[]>();
    for (const d of g.discs) {
      const key = d.shallow ? 's' : '';
      const list = bySig.get(key);
      if (list) list.push(d); else bySig.set(key, [d]);
    }
    for (const [sig, list] of bySig) {
      if (list.length < 2) continue;
      const m = Mask.forRect(0, 0, ctx.arena.w, ctx.arena.h);
      for (const d of list) disc(m, d.pos.x, d.pos.y, d.radius);
      const closed = m.clone().grow(g.gap).erode(g.gap).subtract(m);
      maskGuards(ctx, closed, kind, false);
      closed.forEach((cx, cy) => {
        const pos = closed.center(cx, cy);
        if (floods(pos)) return;
        const d: Doodad = {
          pos, radius: cr, kind,
          ...(sig === 's' ? { shallow: true } : {}),
        };
        ctx.doodads.push(d);
        g.discs.push(d); // welds below see the filled geometry
      });
    }

    // --- 2. WELD near-tangent bodies -------------------------------------
    const discs = g.discs;
    const parent = discs.map((_, i) => i);
    const find = (i: number): number => parent[i] === i ? i : (parent[i] = find(parent[i]));
    const reach = g.gap * 2 * cell;
    // Bucketed pair prune (the naive double scan was O(n²) dist calls — the
    // riverland's poured course made it the mint's second-largest cost): any
    // pair either scan ACTS on lies within 2·maxR + reach, so one lattice at
    // that pitch holds every candidate in its 3×3 ring. Candidates come back
    // in ascending index order and the exact tests below are unchanged, so
    // union/weld state evolves exactly as the full scan's — a pruned pair is
    // one both scans would have `continue`d without side effects.
    let fuseMaxR = 0;
    for (const d of discs) fuseMaxR = Math.max(fuseMaxR, d.radius);
    const bcell = Math.max(64, fuseMaxR * 2 + reach);
    const fuseBuckets = new Map<number, number[]>();
    for (let i = 0; i < discs.length; i++) {
      const k = (Math.floor(discs[i].pos.x / bcell) + 2048) * 4096 + (Math.floor(discs[i].pos.y / bcell) + 2048);
      const list = fuseBuckets.get(k);
      if (list) list.push(i); else fuseBuckets.set(k, [i]);
    }
    const pairCandidates = (i: number): number[] => {
      const gx = Math.floor(discs[i].pos.x / bcell), gy = Math.floor(discs[i].pos.y / bcell);
      const out: number[] = [];
      for (let yy = gy - 1; yy <= gy + 1; yy++) {
        for (let xx = gx - 1; xx <= gx + 1; xx++) {
          const list = fuseBuckets.get((xx + 2048) * 4096 + (yy + 2048));
          if (list) for (const j of list) if (j > i) out.push(j);
        }
      }
      return out.sort((x, y) => x - y);
    };
    for (let i = 0; i < discs.length; i++) {
      for (const j of pairCandidates(i)) {
        if (dist(discs[i].pos, discs[j].pos) < discs[i].radius + discs[j].radius - 6) {
          const ri = find(i), rj = find(j);
          if (ri !== rj) parent[ri] = rj;
        }
      }
    }
    // The weld's seam-cell membership probe was O(all doodads) per cell —
    // the same answer read from a set of this kind's exact positions (seeded
    // from every standing doodad of the kind, fed as welds land).
    const fuseSeen = new Set<string>();
    for (const d of ctx.doodads) if (d.kind === kind) fuseSeen.add(d.pos.x + ',' + d.pos.y);
    // Deterministic pair scan (index order); union as welds land so a chain
    // A–B–C lays two seams, never a redundant third.
    for (let i = 0; i < discs.length; i++) {
      for (const j of pairCandidates(i)) {
        const ri = find(i), rj = find(j);
        if (ri === rj) continue;
        const a = discs[i], b = discs[j];
        const gapPx = dist(a.pos, b.pos) - a.radius - b.radius;
        if (gapPx > reach) continue;
        // Seam: lattice cells along a→b spanning the gap, one cell INTO each
        // body so the weld's discs genuinely overlap both rims.
        const span = dist(a.pos, b.pos);
        const dir = vec((b.pos.x - a.pos.x) / (span || 1), (b.pos.y - a.pos.y) / (span || 1));
        let welded = false, interrupted = false;
        for (let s = a.radius - cell; s <= span - b.radius + cell; s += cell * 0.9) {
          const px = a.pos.x + dir.x * s, py = a.pos.y + dir.y * s;
          const c = vec(
            (Math.floor(px / cell) + 0.5) * cell,
            (Math.floor(py / cell) + 0.5) * cell);
          if (cellGuarded(ctx, c, cr, kind, false) || floods(c)) { interrupted = true; continue; }
          if (fuseSeen.has(c.x + ',' + c.y)) { welded = true; continue; }
          ctx.doodads.push({
            pos: c, radius: cr, kind,
            ...(a.shallow || b.shallow ? { shallow: true } : {}),
          });
          fuseSeen.add(c.x + ',' + c.y);
          welded = true;
        }
        // A partial seam is not a connection. Claiming it suppresses later
        // candidate joins that could actually connect around the guard.
        if (welded && !interrupted) parent[ri] = rj;
      }
    }
  }
}

/** A blob of overlapping circles — mud patches and chasm lakes. */
function stampBlob(
  ctx: GenCtx, kind: DoodadKind,
  radius: [number, number], pieces: [number, number], hard: boolean,
): void {
  // POURED kinds trade the satellite scatter for one organic mask — the
  // landmark-parity path (DoodadRule.pour, pure data per kind).
  if (doodadRule(kind).pour) { pourBody(ctx, kind, radius, pieces, hard); return; }
  const R = ctx.rng.range(radius[0], radius[1]);
  // Blobs are terrain, not solids: they merge freely over rocks/trees (a pool
  // laps the boulders) — checkSolids=false. Only the shrub-family kinds spin
  // per-piece, and the rot draw stays conditional so every other blob keeps
  // the exact same rng sequence it always had.
  const center = findSpot(ctx, R * 1.8, hard, 20, false, kind);
  if (!center) return;
  const n = ctx.rng.int(pieces[0], pieces[1]);
  const crot = (): number | undefined => doodadRule(kind).spin ? ctx.rng.range(0, Math.PI * 2) : undefined;
  ctx.doodads.push({ pos: center, radius: R, kind, rot: crot() });
  for (let i = 0; i < n; i++) {
    const ang = ctx.rng.range(0, Math.PI * 2);
    const off = ctx.rng.range(R * 0.5, R * 1.2);
    const r = R * ctx.rng.range(0.55, 0.95);
    const p = vec(center.x + Math.cos(ang) * off, center.y + Math.sin(ang) * off);
    if (!clearOf(ctx, p, r, hard)) continue;
    if (inReserved(ctx, p, r)) continue;
    // The kind's own forbidOn holds for satellites like everywhere else (the
    // center already passed it via findSpot): a heat shimmer's fringe must
    // not drift onto the oasis pool. Draw-free — acceptance only.
    if (doodadRule(kind).forbidOn && !ruleIgnored(ctx, 'forbid')
      && !areaFreeOf(ctx, p, r, doodadRule(kind).forbidOn!)) continue;
    ctx.doodads.push({ pos: p, radius: r, kind, rot: crot() });
  }
}

/**
 * A ravine: a chasm strip cut across the middle of the map, spanned by one
 * or two plank bridges. Circles that would crowd the entry or a portal are
 * simply skipped — the gap becomes a natural crossing.
 */
function stampRavine(ctx: GenCtx): void {
  const { rng, arena } = ctx;
  const dir = rng.range(0, Math.PI);
  const center = vec(
    arena.w * rng.range(0.35, 0.65),
    arena.h * rng.range(0.35, 0.65));
  const half = Math.min(arena.w, arena.h) * rng.range(0.22, 0.34);
  const r = rng.range(36, 46);
  const step = r * 1.1;

  // The inverse-forbidOn contract (see forbiddersOf): a path stamp adds chasm
  // AFTER solids landed, so it must route around anything that forbids it —
  // the same skip that already bends the cut around reservations.
  const dry = ruleIgnored(ctx, 'forbid') ? [] : forbiddersOf(ctx, 'chasm');
  const path: Vec2[] = [];
  let wob = 0;
  for (let s = -half; s <= half; s += step) {
    wob += rng.range(-0.12, 0.12);
    const d = dir + wob;
    const p = vec(center.x + Math.cos(d) * s, center.y + Math.sin(d) * s);
    if (p.x < BORDER || p.x > arena.w - BORDER || p.y < BORDER || p.y > arena.h - BORDER) continue;
    if (dist(p, ctx.entry) < r + ENTRY_CLEAR * 0.8) continue;
    if (ctx.exits.some(e => dist(p, e) < r + EXIT_CLEAR)) continue;
    if (inReserved(ctx, p, r)) continue; // ravines route around structures
    if (dry.some(f => dist(p, f.pos) < r + f.radius)) continue;
    ctx.doodads.push({ pos: p, radius: r, kind: 'chasm' });
    path.push(p);
  }
  if (path.length < 4) return;

  // Bridges span the gap perpendicular to the cut. The GUARANTEED spans are
  // sound timber (progression never rides a trap); a chance-rolled EXTRA
  // crossing is rotten — a shortcut that creaks, remembers, and drops you.
  const spans = path.length > 10 ? 2 : 1;
  const fracs = spans === 2 ? [0.3, 0.72] : [rng.range(0.35, 0.65)];
  const laySpan = (f: number, kind: DoodadKind): void => {
    const i = Math.max(1, Math.min(path.length - 2, Math.round(f * path.length)));
    const at = path[i];
    const along = Math.atan2(path[i + 1].y - path[i - 1].y, path[i + 1].x - path[i - 1].x);
    const perp = along + Math.PI / 2;
    const reach = r * 1.7;
    for (let s = -reach; s <= reach; s += 18) {
      ctx.doodads.push({
        pos: vec(at.x + Math.cos(perp) * s, at.y + Math.sin(perp) * s),
        radius: 24, kind, dir: perp,
      });
    }
  };
  for (const f of fracs) laySpan(f, 'bridge');
  if (rng.chance(0.6)) {
    laySpan(spans === 2 ? 0.5 : (fracs[0] > 0.5 ? fracs[0] - 0.24 : fracs[0] + 0.24), 'rotten_bridge');
  }
}

/**
 * A river: a winding strip of water cut across the map. Crossable anywhere
 * (water slows, it doesn't block), but FORDS — marked shallow stretches —
 * are the dignified way over: wading-depth no matter how wide the channel.
 */
function stampRiver(ctx: GenCtx): void {
  const { rng, arena } = ctx;
  const dir = rng.range(0, Math.PI);
  const center = vec(
    arena.w * rng.range(0.35, 0.65),
    arena.h * rng.range(0.35, 0.65));
  const half = Math.min(arena.w, arena.h) * rng.range(0.3, 0.45);
  // Channel width varies river-to-river (a creek here, a broad flow there);
  // step stays proportional so the discs always overlap into ONE body and
  // the deep channel never strobes at the seams (see groundAt's deepInset).
  const r = rng.range(32, 60);
  const step = r * 0.95;

  // The inverse-forbidOn contract (see forbiddersOf): the channel is laid
  // AFTER solids landed, so it flows around anything that forbids water —
  // the same skip that already bends it around camps and ruins.
  const dry = ruleIgnored(ctx, 'forbid') ? [] : forbiddersOf(ctx, 'water');
  const placed: Doodad[] = [];
  let wob = 0;
  for (let s = -half; s <= half; s += step) {
    wob += rng.range(-0.16, 0.16);
    const d = dir + wob;
    const p = vec(center.x + Math.cos(d) * s, center.y + Math.sin(d) * s);
    if (p.x < BORDER || p.x > arena.w - BORDER || p.y < BORDER || p.y > arena.h - BORDER) continue;
    if (dist(p, ctx.entry) < r + ENTRY_CLEAR * 0.7) continue;
    if (ctx.exits.some(e => dist(p, e) < r + EXIT_CLEAR * 0.7)) continue;
    if (inReserved(ctx, p, r)) continue; // rivers bend around camps and ruins
    if (dry.some(f => dist(p, f.pos) < r + f.radius)) continue;
    const doo: Doodad = { pos: p, radius: r * rng.range(0.9, 1.1), kind: 'water' };
    ctx.doodads.push(doo);
    placed.push(doo);
  }
  if (placed.length < 4) return;
  // Fords: 1-2 shallow windows along the channel.
  const fords = placed.length > 11 ? 2 : 1;
  const fracs = fords === 2 ? [0.28, 0.7] : [rng.range(0.35, 0.65)];
  for (const f of fracs) {
    const i = Math.round(f * (placed.length - 1));
    for (const j of [i - 1, i, i + 1]) {
      if (placed[j]) placed[j].shallow = true;
    }
  }
}

/**
 * THE AUTHORED COURSE (StampSpec.path / lay / spans): a hand-laid polyline of
 * ground for zones whose terrain is DATA — the town's brook, a paved lane
 * between two seats. Where the rolled river derives its centre from the arena
 * (and so moves the moment the arena grows), a course lays fused discs along
 * exactly the points its row names, honoring the same gates the river does
 * (portal clears, reservations, the inverse-forbid contract) so an authored
 * brook still bends around a structure raised over it. A LIQUID course may
 * carry `spans`: plank bridges laid ACROSS the water at those path fractions
 * (the ravine's own span idiom — sound timber, never a trap). A WAY course
 * (paved_way, road) rolls through wayRoller, so the wall-honesty law and the
 * clearway sweep apply exactly as to every other traveled way.
 */
function stampCourse(ctx: GenCtx, spec: StampSpec): void {
  const path = spec.path ?? [];
  const lay = (spec.lay ?? 'water') as DoodadKind;
  if (path.length < 2) {
    console.warn(`[stamps] course stamp needs a path of ≥2 points (got ${path.length}) — skipped`);
    return;
  }
  const { rng, arena } = ctx;
  const [rLo, rHi] = spec.radius ?? [24, 30];
  const isWay = !!doodadRule(lay).walkOnly;
  const roll = isWay ? wayRoller(ctx) : null;
  const dry = ruleIgnored(ctx, 'forbid') ? [] : forbiddersOf(ctx, lay);
  // Sample the polyline at a step that keeps consecutive discs overlapping
  // into ONE body (the river's 0.95 × r idiom), with a small lateral wobble
  // so an authored line still reads as water, never a ruler.
  const rMid = (rLo + rHi) / 2;
  const step = rMid * 0.95;
  const samples: Vec2[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len <= 0) continue;
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k < n; k++) {
      const f = k / n;
      samples.push(vec(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f));
    }
  }
  const last = path[path.length - 1];
  samples.push(vec(last.x, last.y));
  const placed: Doodad[] = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const nx = samples[Math.min(i + 1, samples.length - 1)];
    const px = samples[Math.max(i - 1, 0)];
    const along = Math.atan2(nx.y - px.y, nx.x - px.x);
    const perp = along + Math.PI / 2;
    const wob = isWay ? 0 : rng.range(-0.25, 0.25) * rMid;
    const p = vec(s.x + Math.cos(perp) * wob, s.y + Math.sin(perp) * wob);
    const r = rng.range(rLo, rHi);
    if (p.x < 0 || p.x > arena.w || p.y < 0 || p.y > arena.h) continue;
    if (!isWay) {
      if (dist(p, ctx.entry) < r + ENTRY_CLEAR * 0.7) continue;
      if (ctx.exits.some(e => dist(p, e) < r + EXIT_CLEAR * 0.7)) continue;
      if (inReserved(ctx, p, r)) continue; // the brook bends around a raised structure
      if (dry.some(f => dist(p, f.pos) < r + f.radius)) continue;
      const doo: Doodad = { pos: p, radius: r, kind: lay };
      ctx.doodads.push(doo);
      placed.push(doo);
    } else {
      const n0 = ctx.doodads.length;
      roll!(p, r, lay);
      // THE BARE WAY: the discs a `bare` course lays carry the mark the
      // wayside pass reads (the door lane wears no lamps).
      if (spec.bare) for (let j = n0; j < ctx.doodads.length; j++) if (ctx.doodads[j].kind === lay) ctx.doodads[j].bare = true;
    }
  }
  // Spans across a liquid course: perpendicular plank lines at the named
  // fractions of the LAID body (the ravine's laySpan idiom).
  if (!isWay && placed.length >= 3) {
    for (const f of spec.spans ?? []) {
      const i = Math.max(1, Math.min(placed.length - 2, Math.round(f * (placed.length - 1))));
      const at = placed[i].pos;
      const along = Math.atan2(placed[i + 1].pos.y - placed[i - 1].pos.y, placed[i + 1].pos.x - placed[i - 1].pos.x);
      const perp = along + Math.PI / 2;
      const reach = placed[i].radius * 1.7;
      for (let s = -reach; s <= reach; s += 18) {
        ctx.doodads.push({
          pos: vec(at.x + Math.cos(perp) * s, at.y + Math.sin(perp) * s),
          radius: 24, kind: 'bridge', dir: perp,
        });
      }
    }
  }
}
registerStamp('course', (ctx, spec) => stampCourse(ctx, spec));

/** THE SITE WALK GATE, ring half: is every sampled point of a stamp's ring on
 *  ground the walk field calls walkable? A convex layout carries NO walk field
 *  (plains, bridge-islands) and passes exactly as today; the maze/lattice
 *  countries answer honestly. Pure reads — no rng draw — so a walk-blind zone's
 *  sequence is untouched and a rejected candidate only burns a siting try.
 *  Pairs with ctx.siteWalk, which gates the CENTER inside findSpot: together
 *  they are the whole footprint the stamp will actually draw. */
function allWalkable(ctx: GenCtx, pts: Vec2[]): boolean {
  const walk = ctx.walk;
  if (!walk) return true;
  for (const p of pts) if (!walk.isWalkable(p.x, p.y)) return false;
  return true;
}

/** The reference camp's half-extent bands — the palisade's authored default.
 *  A layout row may narrow the WIDTH band via StampSpec.radius; the height
 *  band scales with it (see stampCamp). */
const CAMP_HALF: { w: [number, number]; h: [number, number] } = { w: [130, 190], h: [110, 160] };

/** The reference ruin ring's radius band (StampSpec.radius overrides it). */
const RUIN_R: [number, number] = [95, 140];

type CampSide = { side: 'n' | 's' | 'e' | 'w'; from: Vec2; to: Vec2 };

/** The palisade's four runs. ONE geometry, shared by the siting walk gate and
 *  the segment draw below — the ring that is TESTED is the ring that is DRAWN. */
function campSides(center: Vec2, halfW: number, halfH: number): CampSide[] {
  return [
    { side: 'n', from: vec(center.x - halfW, center.y - halfH), to: vec(center.x + halfW, center.y - halfH) },
    { side: 's', from: vec(center.x - halfW, center.y + halfH), to: vec(center.x + halfW, center.y + halfH) },
    { side: 'w', from: vec(center.x - halfW, center.y - halfH), to: vec(center.x - halfW, center.y + halfH) },
    { side: 'e', from: vec(center.x + halfW, center.y - halfH), to: vec(center.x + halfW, center.y + halfH) },
  ];
}

/** Every seat the palisade would push a segment at — the four corners included,
 *  each shared by two runs. Gate gaps are NOT excused: the gate roll happens
 *  after siting (moving it would shift the stream), and a gate mouth opening
 *  onto a gulf is no better than a wall hanging over one. */
function campRingPoints(sides: CampSide[], spacing: number): Vec2[] {
  const pts: Vec2[] = [];
  for (const s of sides) {
    const len = dist(s.from, s.to);
    const steps = Math.ceil(len / spacing);
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * len;
      pts.push(vec(
        s.from.x + (s.to.x - s.from.x) * (t / len),
        s.from.y + (s.to.y - s.from.y) * (t / len)));
    }
  }
  return pts;
}

/** A ring of `n` evenly spaced points at radius R — the ruin ring's walk probe.
 *  Sampled FINER than any rolled segment cadence, so no drawn piece can slip
 *  between two probes. */
function ringPoints(center: Vec2, R: number, n: number): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(vec(center.x + Math.cos(a) * R, center.y + Math.sin(a) * R));
  }
  return pts;
}

/**
 * A walled camp: a palisade rectangle with 1-2 gate gaps, its yard a POI
 * (spawners, caches, shrines and altars nest inside) — and the world posts
 * a guard pack at the center. Wall pieces block movement AND projectiles,
 * so storming a camp is a real proposition.
 */
function stampCamp(ctx: GenCtx, spec: StampSpec): void {
  const { rng } = ctx;
  // THE FORT'S SIZE IS DATA (StampSpec.radius = the HALF-WIDTH band): the
  // default is the reference camp, and a country whose ground comes in small
  // pockets authors a smaller stockade instead of deleting its camp row. The
  // height band scales with the width one, so the fort keeps its proportions
  // and the two rolls stay two rolls — an unset radius is byte-identical.
  const wBand = (spec.radius ?? CAMP_HALF.w);
  const halfW = rng.range(wBand[0], wBand[1]);
  const halfH = rng.range(
    CAMP_HALF.h[0] * (wBand[0] / CAMP_HALF.w[0]),
    CAMP_HALF.h[1] * (wBand[1] / CAMP_HALF.w[1]));
  // Camps tolerate company — a boulder inside the palisade is flavor — but
  // nobody builds a fort over a chasm or in a lake: the footprint must be
  // free of hazard terrain, and once sited it's RESERVED so later rivers
  // and ravines route around it.
  const footprint = Math.max(halfW, halfH) * 1.15;
  const segR = 13;
  const spacing = segR * 1.7;
  let center: Vec2 | null = null;
  // THE WALK GATE (the karst lesson): a palisade rect was walk-BLIND — sited by
  // clearance and hazard terrain alone, it hung 38% of its segments over the
  // Overpass's gorges and 67% over the Reach's gulfs, which is why both
  // countries deleted their camp rows rather than ship a fort over a chasm.
  // ctx.siteWalk keeps the CENTER on ground inside findSpot's try loop; the
  // ring probe keeps every corner and segment seat there too. Both are pure
  // reads on ctx.walk, absent on every convex layout — those zones draw
  // byte-identically.
  const prevSiteWalk = ctx.siteWalk;
  try {
    ctx.siteWalk = true;
    for (let tries = 0; tries < 14 && !center; tries++) {
      const p = findSpot(ctx, Math.max(halfW, halfH) * 0.55, true, 0);
      if (!p || !areaFreeOf(ctx, p, footprint, hazardGrounds())) continue;
      if (!allWalkable(ctx, campRingPoints(campSides(p, halfW, halfH), spacing))) continue;
      center = p;
    }
  } finally {
    ctx.siteWalk = prevSiteWalk;
  }
  if (!center) return;
  ctx.reserved.push({ pos: center, radius: footprint + 20 });
  const gates: ('n' | 's' | 'e' | 'w')[] = ['n', 's', 'e', 'w'];
  const gateSides = new Set([gates[rng.int(0, 3)]]);
  if (rng.chance(0.45)) gateSides.add(gates[rng.int(0, 3)]);
  const gateAt = rng.range(-0.4, 0.4); // gate position along its side
  // Generous: walk through, don't squeeze — but a stockade narrower than the
  // reference camp scales its mouth down with it, or the gate eats the wall.
  // Every default-sized camp clamps to exactly 58, as before.
  const gateHalf = 58 * Math.min(1, halfW / CAMP_HALF.w[0]);

  const sides = campSides(center, halfW, halfH);
  for (const s of sides) {
    const len = dist(s.from, s.to);
    const steps = Math.ceil(len / spacing);
    const gateCenter = len / 2 + gateAt * len * 0.5;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * len;
      if (gateSides.has(s.side) && Math.abs(t - gateCenter) < gateHalf) continue;
      const p = vec(
        s.from.x + (s.to.x - s.from.x) * (t / len),
        s.from.y + (s.to.y - s.from.y) * (t / len));
      if (!clearOf(ctx, p, segR, true)) continue; // broken walls are flavor
      ctx.doodads.push({ pos: p, radius: segR, kind: 'wall' });
    }
  }
  ctx.pois.push(center);
  ctx.camps.push(center);
}

/**
 * A ruin ring: broken walls around an interior worth visiting. The center
 * is recorded as a POI — spawners and gem caches are placed there first.
 */
function stampRuin(ctx: GenCtx, spec: StampSpec): void {
  const rBand = (spec.radius ?? RUIN_R); // the ring's size is data too
  const R = ctx.rng.range(rBand[0], rBand[1]);
  let center: Vec2 | null = null;
  // THE WALK GATE (stampCamp's law on a circle): a broken wall ring is scenery
  // you fight through, so it belongs on ground. 24 probes sit closer together
  // than a 15-22px segment is wide at every rolled R, so no drawn piece can
  // slip between them — and the rolled segment COUNT (10-14) is still free to
  // draw after siting.
  const prevSiteWalk = ctx.siteWalk;
  try {
    ctx.siteWalk = true;
    for (let tries = 0; tries < 10 && !center; tries++) {
      const p = findSpot(ctx, R + 40, true, 30);
      if (!p || !areaFreeOf(ctx, p, R + 30, hazardGrounds())) continue;
      if (!allWalkable(ctx, ringPoints(p, R, 24))) continue;
      center = p;
    }
  } finally {
    ctx.siteWalk = prevSiteWalk;
  }
  if (!center) return;
  ctx.reserved.push({ pos: center, radius: R + 40 });
  const segments = ctx.rng.int(10, 14);
  const gapAt = ctx.rng.range(0, Math.PI * 2);
  const gapWidth = ctx.rng.range(0.9, 1.5);
  const secondGap = ctx.rng.chance(0.5) ? gapAt + Math.PI + ctx.rng.range(-0.6, 0.6) : null;
  for (let i = 0; i < segments; i++) {
    const ang = (i / segments) * Math.PI * 2;
    const da = Math.abs(Math.atan2(Math.sin(ang - gapAt), Math.cos(ang - gapAt)));
    if (da < gapWidth / 2) continue;
    if (secondGap !== null) {
      const db = Math.abs(Math.atan2(Math.sin(ang - secondGap), Math.cos(ang - secondGap)));
      if (db < gapWidth / 2) continue;
    }
    const r = ctx.rng.range(15, 22);
    const p = vec(center.x + Math.cos(ang) * R, center.y + Math.sin(ang) * R);
    if (!clearOf(ctx, p, r, true)) continue;
    // DRAWN == TESTED, exactly. The siting probe above samples a FIXED 24-point
    // ring, but the segment count is rolled here, AFTER siting — so a piece at
    // (i/10)·2π sits between two probes and can straddle a gulf lip the probe
    // cleared. The camp needs no twin of this line: its probe walks the very
    // seats its segments are pushed at. A dropped stone is already this ring's
    // idiom (clearOf drops them too — broken walls are the look).
    if (!allWalkable(ctx, [p])) continue;
    ctx.doodads.push({ pos: p, radius: r, kind: 'rock', rot: ctx.rng.range(0, Math.PI * 2) });
  }
  ctx.pois.push(center);
}
