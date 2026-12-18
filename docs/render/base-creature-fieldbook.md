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
and exercises every worm segment. Pass a trusted local path to the approved
`review.html` as the last argument to also compare the original scale and
three reference frames per entry. The reference check allows 1% normalized
pixel difference for rasterization. The test removes its profile on exit.
