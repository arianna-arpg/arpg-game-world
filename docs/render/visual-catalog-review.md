# Hollow Wake visual catalog review

The local game yielded 2,256 reproducible comparisons on December 3, 2026. The reviewed build includes locally registered activities and their ordinary scenery covers. Comparing foreground pixels on the same camera, clock and floor found 636 revised appearances.

| Catalog | Compared | Revised |
| --- | ---: | ---: |
| Combat actors | 1,106 | 454 |
| Activity actors | 118 | 59 |
| Puzzle actors | 8 | 1 |
| Zone objects | 604 | 120 |
| Harvest | 13 | 2 |
| Field activities | 303 | 0 |
| Breakables | 33 | 0 |
| Wells | 33 | 0 |
| World interaction states | 38 | 0 |

## Art decisions

- Wheat and barley carry ears, corn carries tassels, flax flowers, and the grass variants grow blades. Wilt still changes the sapling's shape and opacity. Harvest blooms, resin, wisps, and sacs use their own silhouettes and the colors and pulse specified in their visual rows.
- Beds, chairs, tables, shelves, chests, counters, docks, and palisades share planed wood, pegs, and joinery. Upholstery and bedding use a shared folded textile. Stretching hides have an irregular skin edge and visible cord between the hide and frame.
- The harp pillar shows open space between its strings. The two spires share carved marble footings and carry different crowns. Organ pipes have openings, mouths, and a keyboard. Cave passages have a near slope and a dark inner wall. Contact surfaces and timed rims still communicate the bounds of the moving hazards.
- Shoulders, cowls, carapaces, ribs, and skulls follow each actor's existing part placement, palette, and size. The changes propagate to existing monsters and activity actors through their shared part definitions.
- Two combat cues duplicated another cue's silhouette in the original local build. The Bullion Charter Seal now pulls four facets inward around runes. The Cultivar snap now closes a toothed jaw on its recipient while the foliar link retains its growing vine. Both changes use the existing effect timings.

## Evidence and reproduction

The gallery pairs specimens by identity, checks the floor and dimensions, and offers a searchable full catalog alongside the changed artwork. The default sheet uses a representative pose, a single theme and seed, and fitting scales for large actors. Play captures supplement it with native camera, lighting, roofs and canopies. The motion, combat and interface checks exercise additional states. Procedural terrain, arbitrary mod combinations, and concurrent branches have a larger state space than this catalog.

1. On the earlier artwork, run `node balance/debuff-coverage.cjs --visual-sweep-before`. Keep its report when updating the painters.
2. Run `node balance/debuff-coverage.cjs --visual-sweep` and then `node balance/visual-sweep-gallery.cjs path/to/gallery.html`. Both captures live in the ignored QA reports directory. The gallery embeds its images and works offline.
3. Run `node balance/debuff-coverage.cjs --art-habitats` for Lastlight's Waking House and inn, a generated farm, and an Aetherial shelf. The interior capture waits for the native roof reveal to settle.
4. Run the same inspector with `--identity`, `--census`, `--object-motion`, `--activity-covers`, and `--zone-scenes` for the combat silhouettes, visual registrations, motion, disguises, and objective scenes. The local game checks passed for 1,357 skill identities, 17,989 combat-catalog entries, 1,150 object appearances at 20 times, 18 disguises, and 26 objective scenes.
5. The native ability-artwork check covered 1,894 packaged selections. The interface-style check passed 23 checks across the character sheet, inventory, skill tree, Wardrobe, and related screens. The project checks and all 25 combat smoke episodes passed.

All artwork in this pass is drawn by the game. The screenshot comparisons use those same painters. The primary doodad registry was also compared across the 17 existing local checkouts. The directly authored scenery keys found there are represented in the working checkout. Branch-specific rendering and HUD experiments remain with their respective branches.
