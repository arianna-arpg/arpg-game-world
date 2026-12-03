# World object motion

World props use the simulation clock. A paused world holds its frame. A hoard's wood,
stone and dull mineral edges form its body. A separate surface attachment briefly
catches the light at one of the openings. Nearby objects have independent phases.
After a hoard releases its contents, the ordinary break and zone-memory paths own
the spent object.

## Authoring

- Give a doodad visual a `surfaceMotion` attachment. Coordinates and size are in
  local body radii. The wood, stone or furniture can still use `bakeWhole`. The
  visible, standing object draws its attachment between its body and its cover.
  A spent visual can omit the attachment. See `glitter_hoard_log`, `candle_stand`,
  `harvest_geode` and `puffcap_cluster` in the doodad and field-curio registries.
- Edit `SURFACE_RHYTHMS` in `src/render/vis/surfaceMotion.ts` to tune the
  interval and duration. Keep duration shorter than the period to leave a quiet
  interval. Use a reflection for metal or glass, drifting spores for fungi and
  wick motion for a flame. For geometry generated inside a painter, draw its
  reflection along the actual edge using `surfaceBeat` and `mineralTrace`.
- Actor-bodied crystals use `facetReflection` in their look's `live` parts.
  Match its transform to the prism it lights. `staggerLive` offsets the
  clock by stable actor identity. The actor's native attunement still supplies
  the gameplay color.
- A waystone seal's `breakCues` and a deadfall's `releaseCue` select world
  moments. Contact, wear, shattering, rider speed and opened or spent states
  come from the existing interaction. A chock's debris starts at its wedge.
- A Glitter Hoard rolls its cover on a separate site-seeded stream. Edit
  `GLITTER_HOARD_FORMS` to weight the original covers and disguises. A disguise
  references a scenery kind and supplies reflection anchors. The resolved body
  inherits the scenery palette, shadows and baking settings. Both covers use
  their material's break rules and restore its debris from zone memory.
- The Breach crown uses the three pulse profiles in `VIS_CFG.encounterField`.
  Each profile controls the period, tendon movement and local light. Elemental
  spawners use the `runeCurrent` live part. Fractures use `faultGrains` on the
  current bank or head, and a `dust` or `scree` surface can dress a vent or pit.

## Local QA

Run `node balance/debuff-coverage.cjs --object-motion` to write
`balance/reports/object-motion.json`. The course samples every registered
doodad, the activity and puzzle actors, and native interaction views at
twenty times with a fixed camera. It separately checks quiet intervals at
30 frames per second and runs nine material releases and a hoard encounter
through the game. Track travel, break reactions and changing lights also
appear in the audit; a fixed-position specimen may have a still body.

To compare another pass, retain its original report under a separate name
before running the course again. Build the standalone review with
`node balance/object-motion-gallery.cjs <current.json> <review.html> [before.json]`.
The two material panels share a clock. The encounter player has its own frame
control. The gallery respects reduced-motion preferences and works offline.

For the encounter and disguise sweep, use `--world-resonance-before` before
an art change and `--world-resonance` afterwards. The latter reuses the first
capture's terrain. Compare `world-resonance.json` with `world-resonance-before.json`
using the same gallery command. The two disguise studies use ordinary scenery
as the reference. The game recordings include both covers opening on contact
and a Breach opening and collapsing with a shortened open timer.

## Ordinary scenery at activity sites

`ACTIVITY_COVER_POOLS` in `src/data/activityDisguises.ts` pairs an undiscovered
activity face with ordinary scenery and an intermittent surface motion. The
eligible scenery comes from the freshly generated layout, before saved changes
are replayed. The current weights give a single local option a one-in-three
chance. With two local options,
each has a one-in-four chance. The roll has its own seed.

The sweep reviewed the 23 field-curio families and the resource harvest nodes.
Graves, hearths, smuggler stashes, fallen adventurers, ravenous maws, ley
capacitors, wild font shards and sinking coffers can use local scenery. Amberbole
and marrow harvests use the same system. Reveals follow the native activity
transition. A coffer exposes its depth markings on the tick its clock starts.

The Glitter Hoard already has its own weighted covers. Obscured ritual altars
already use actual local breakables. Waystones and caskets show their seals
and straps, and casks and deadfalls expose their fuse or release hardware.
Cages and caravans show whom the player might free or defend. Racks, stills,
chalices, muster instruments and scrying pools communicate what interaction
they offer. The glimmer guide and geode chimes carry directional and sequence
cues. Spring wells also show available charges. These features informed the
choice of covers and when to reveal each site.

Run `node balance/debuff-coverage.cjs --activity-covers` and pass
`balance/reports/activity-covers.json` to the motion gallery command. Each
study shows the usual activity, the local source prop and the rolled disguise
at the same size, rotation and clock. The separate recordings use the zone
renderer and normal game updates.

Upgrade the ordinary scenery definition when its silhouette or materials need
work. The concealed face inherits that definition and adds its timed surface
motion. The barrow, cut peat, marked grave and excavation share the earthwork
brush. Their data selects the soil, crown and form. The local floor tints the
bank. Cut peat exposes reed bedding, turf exposes roots, and turned earth
shows spade cuts. An opened burial cairn adds displaced stone in the same
palette as its standing face.

To compare a grave revision against its immediate predecessor, run the
`--grave-style-before` inspection before editing, then `--grave-style`
afterward. Both use the activity cover inspection command below. The plates
in `balance/reports/grave-style*.json` include the play-scale body and a
detail-camera view alongside crypt and marsh scenery at the same scale.

For before-and-after art review, capture the unedited build with
`node balance/debuff-coverage.cjs --activity-covers-before`. The capture stores
the pose, ground and original art for each pairing in
`balance/reports/activity-covers-art-before.json`. The regular activity cover
course uses those references when present. Its gallery can compare either the
local scenery or the usual activity alongside the live tell.
