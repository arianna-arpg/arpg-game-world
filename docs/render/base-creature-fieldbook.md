# Base Creature Fieldbook

The game and the website database use the same approved vector paintings for
1,230 monsters, companions, townsfolk, scenery objects and apparitions.
The review gallery, its thumbnails and the side bestiary are independent of
both client bundles. The simulation-only Sparring Partner still uses its
training dummy look.

## Selecting a painting

`src/render/fieldbook/art.ts` registers the studies in review order, with
later batches taking precedence by monster ID. The opening selection in
`frontierFinish.ts` keeps the chosen earlier versions, including Wickling.
`packAndTribes.ts` supplies the final Gnoll Pack and Horned Tribe revisions.
`retained.ts` and `cuts.ts` contain the editable articulated part placements
and strokes used by the retained studies and the underpainting of several
later ones. The registration tables carry descriptions to make paintings
searchable by name, anatomy and motif.

Use the stable definition ID to resolve a design. A look name alone can be
shared by several monsters. Playable seats resolve their worn class look
through the class registry after Wardrobe overrides. They share the matching
Mu apparition's painting, pose cache and radius ratio. The Wardrobe preview
and model tiles use the same class art. Wisps, custom forms and models
without a painting keep their own part grammar.
To add a painting, register a plate and include its collection in the
registry. Draw in facing space, where +X points forward, 100 units equal
one painted radius, and the brush's pose ranges from −1 to +1.

## Live bodies and portraits

World rendering scales the drawing by the ratio of the approved radius to the
definition radius. This preserves individual size modifiers and leaves
collision, range, navigation and item targeting unchanged. The body cache keys
include the pose, tint, handedness and segment. Status coatings, contrast
edges and hit flashes therefore follow the visible silhouette. The dragon's
wings need more padding than the standard sprite.

Class paintings include the hands, weapons and feet. The stride uses actual
travel and the class gait cycle, settling into idle motion when the actor
stops. Windup and release take precedence. A downed hero holds the neutral
frame. The visuals leave the actor's definition, equipment and radius intact.

Creature motion uses the same bounded pose cache. `src/render/vis/bodyMotion.ts`
maps the painting family and flight state to a gait. The Beast family includes
snakes, plants and snails, so add a four-legged creature to `quadrupeds` only
when its anatomy fits the bounding stride. An unclassified painting keeps its
authored movement. The six practice posts hold still between hits.
Hares, jerboas and frogs extend their legs together at the top of a hop.
Low reptiles roll from foot to foot. Segmented snakes and worms turn their
heads with travel while their sections still follow the simulation path.

For a painting that needs a full cycle, register its period in seconds in
`src/render/fieldbook/livingMotion.ts`. Use the brush's optional `phase`
in radians for delayed joints, orbits and pulses. With neither phase nor stride the original
signed `t` owns the drawing, including resting tiles, attacks and falls.
Keep the two ends of a cycle continuous. The game shares 24 frames per
design and look, independent of actor count. The Bestiary detail canvas
draws fractional frames and measures the moving silhouette once. Static
tiles keep their own framing. Reduced motion skips the living loops.

For walking insects, spiders and burrowers with separate recovery and
stance poses, put the idle period in `articulated`. This also registers
the living loop. Use the brush's `stride` angle for the 12 travel frames.
The angle follows displacement in body radii. Only one cycle runs at a
time, so cache cost is additive. `footfall` alternates the front and rear
feet on one side with the middle foot on the other. Delay successive legs
for spiders and longer rows. Render the original signed pose when both
angles are absent so attacks and reduced motion retain their usual art.

For a flying creature with no ground stride, the living cycle continues
in motion. The Rookery Condor keeps its nest fixed and folds the wings
at the shoulders. The Zephyr Eel rotates each ring with the local spine
tangent. For a quadruped with a living cycle, plant the feet while idle
and keep the signed stride for travel, as on the Star Grazer and Comet
Hound. Check both the moving and resting states in the game renderer.

The Gauntlet Swarm is three haunted pieces of armor. Each empty cuff
drifts near a fixed position and twitches independently. Leave the gap
between them open. The motion check samples the three paths at fractional
frames to catch spinning or synchronized movement. The Helm Choir keeps
its own musical cues.

For a segmented living study, the section painter gets the same phase as
the head. Offset individual links by index in the brush, keeping the shared
beat in the cache key. Living Blades demonstrates alternating rotation.
The trail keeps turning when an attack takes over the head. Preserve the
ordinary signed pose when phase is absent, including the static tile.
The parity check covers all moving links as well as the leading body.

Skills select sweep, thrust, cast or pulse through `src/engine/bodyAction.ts`.
Body profiles interpret that windup and release without changing combat timing.
Ordinary deaths carry a short pose on the actual corpse, or on the material
burst when the body leaves no remains. Removing the corpse also removes its
pose. Player recovery, detached parts and silent departures stay separate.

In play, a breakable mount is a separate actor. Use the brush sockets for
portrait attachments or check the brush's world flag before painting an
embedded part. Segmented bodies supply a section painter. The game feeds it
the actual path and wound scale. Tiles compose a short curved trail instead.
The database uses the client portrait compositor with the exported monster
rows, without importing the simulation or the review gallery.

## Verification

Run from the repository root.

```
npm run check
npx tsx balance/body-motion-check.ts
npm run build:portraits
npm run export-web-data
node balance/fieldbook-parity.cjs
npm run build
npx electron balance/body-motion-ui.cjs
npm run smoke
```

The parity check runs in an isolated hidden window. It paints the website
bundle and game tiles, checks sprite edges and empty frames at three poses,
renders each idle beat in the game and detail pane, checks each registered
travel frame for clipping and duplication, and exercises
every worm segment. Pass a trusted local path to the approved
`review.html` as the last argument to also compare the original scale and
three reference frames per entry. The reference check allows 1% normalized
pixel difference for rasterization. The test removes its profile on exit.
