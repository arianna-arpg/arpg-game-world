# Hollow Wake creature fieldbook

Download [review.html](review.html) from this branch or open it from a checkout in a modern browser. The viewer works offline as a single file. To preview the work directly on GitHub, see the [scale lineup](scale-review.png), [humanoid comparisons](form-review.png), [face comparisons](face-review.png) and [expansion lineup](expansion-lineup.png).

The offline fieldbook contains every current actor-library addition without a matching 2D identity in the audited game registries. Search by name, select a family, or open a study directly from the coverage ledger. The enlarged body, game-scale body, silhouette and original 3D reference appear together. A URL fragment such as `#empyrean_dawncoil` opens a named creature.

| Census group | Identities | Visual status |
| --- | ---: | --- |
| Models already mapped to a 2D counterpart | 1,109 | Existing game entities or classes |
| Active additions | 456 | 10 approved studies and 446 new studies |
| Retained Blackglass concepts | 6 | Separate from the active roster |

The 22 families include 88 regional wildlife and eight woodland fauna. Source faction placements marked for review keep that designation. Game presence and visual coverage are separate fields in **coverage.json**. These studies are isolated from the live game. The next design pass can select a stable identity and bring its look into the game alongside an authored kit.

## Alternate art

[Wickling](review.html#wickling) keeps the four-legged candle from the base roster’s pages 37–40 review. Select **Alternate studies** or search for Wickling. The pose control moves its legs and flame together. Game scale compares the current game radius of 8 with the proposed 12. Its drawing and model preview live in `wickling.ts` and `wickling.webp`. The gallery includes this extra study alongside the 456 additions. The model ledger retains its existing game match.

## Standing figures and hybrids

Open **review.html#forms/orc_pathfinder** or select **Humanoid redraws (169)**. All 456 studies were screened against the actor descriptions and model proportions. This pass revises 169 figures in 17 families, including all 18 Orcs and 20 Kobolds. In the artwork view, **Before** shows the preceding overhead face pass and **After** shows the revised anatomy. The face filter still compares the two historical head editions. The normal gallery shows the latest artwork.

The shoulder line now runs across the direction of travel. Look for offset elbows and a cloak on the Pathfinder, webbed hands and folded legs in Sunfen, armored fins on the Hammerhead, and empty collars among the Vacant. **form-art.ts** supplies the new drawing parts. **form-studies.ts** contains the stances, individual layers, radii, and pose assignments. **form-review.png** shows six comparisons and a lineup at game zoom.

Open **review.html#scale/forms/orc_pathfinder** to see the previous and current drawings at their respective proposed radii beside a Goblin Skirmisher and a Warrior. The Pathfinder is a lean scout who should still read as an Orc. Its proposed radius stayed at 21. At the fieldbook's resting angle the old study covered 85% of the Warrior's painted area and the new one covers 150%. These figures include visible gear. They describe screen presence at one pose and angle.

## Game scale

Select **Larger creatures (154)** in the study filter or open **review.html#scale/giants** to compare the preceding sizes with the new ones across 18 families. The Stormcoil Behir starts the lineup. Use `#scale/giants/cinderhook_wyvern` to start with the Wyvern. This pass gives winged, long-bodied and heavy creatures different amounts of space. **pre-giant-radii.json** preserves the immediate prior radius for each changed study. The regular Game scale view keeps the original first-draft size comparison.

Select **Game scale** or open `review.html#scale` to compare the Windpipe Leviathan with the Goblin Skirmisher and Warrior. Outside the humanoid filter, the previous and current sizes share the same illustration and motion. Choose a size group or sort the roster by body radius. The family, study and search filters work in both views. A link such as `#scale/mirecrown_hydra` opens that creature directly. **scale-review.png** shows a cross-section of the changes.

The 456 proposed radii span 6–160 world units. The first drafts ranged from 8 to 28, and the preceding scale pass ranged from 6 to 72. The 24 largest figures are in the Colossal band. The Goblin Skirmisher uses the game's monster definition with radius 10. The Warrior's radius is 15 in `World.makePlayerSeat`, and the fieldbook uses the regular 1.3× single-player camera. The comparison fits the whole scene together on narrow displays. A ratio of 2× means twice the Warrior's body radius. Wings, tails and equipment extend different distances from that center. The stage holds its zoom and actor positions across all 456 studies. Larger cards span two columns so the longest bodies and widest wings can extend across the grid.

The 3D library's actor scale audit supplied relative dimensions, including the selected height, width or length for species with explicit scale intent. The drawings use individual game radii, checked against familiar actors and the space occupied by the painted body. Small wildlife, ordinary opponents and exceptional giants have different ranges. Shape and role matter as well as the model's longest dimension.

The earlier humanoid review changed 50 radii across the roster, enlarging 37 and reducing 13. The active values live in **creatures.ts** and the expansion drawing rows, with **form-studies.ts** taking precedence for revised bodies. **previous-radii.json** preserves the original values for comparison. These are fieldbook proposals for future gameplay integration. Encounters, hit detection and pathfinding are outside this viewer.

## Artwork

Select **Face redraws (341)** in the study filter to browse the original 16 overhead revisions and the 325 follow-ups together. The pass covers the 456-creature fieldbook, including the first ten approved studies. The Hush Lantern Guide is available in both the approved group and the face filter. Creatures with an existing overhead read, including the Hammerhead Bulwark and Earthstar Clasp, remain in the full roster.

**Before**, **After**, and **Side by side** use the same pose and camera. **Face detail** enlarges the head while the lower drawings stay at game size. Open `review.html#faces` to start with the Sweetpea Pocket Drake. Open `review.html#faces/deepsea_daggermaw_viper` to inspect the Daggermaw's skull and paired fangs with the full filter active.

**face-review.png** shows six close-ups from the comparison viewer. **face-studies.ts** preserves the first 16 revisions. **roster-face-art.ts** draws the new heads, and **roster-face-plans.ts** assigns them to individual expansion studies. The Hush Lantern Guide's alternate hood shares the cloak folds and lantern joint in **anatomy.ts**. Both editions retain each creature's placement and animation.

The approved ten live in **anatomy.ts** and **creatures.ts**. **comparison.png** places five of those originals above five expansion studies rendered through the same portrait painter. **lineup.png** preserves the original lineup and **expansion-lineup.png** shows fifteen of the redraws.

Each expansion entry names its body arrangement, pigments, proposed game radius, action, and individually placed parts. The species drawings are in **wildlife.ts**, **courts.ts**, **underworld.ts**, **depths.ts**, **hunters.ts**, and **outliers.ts**. Shared anatomical arrangements and pigments are in **rigs.ts**. The strokes, ink shapes, and species-specific landmarks are in **ink.ts**, **features.ts**, **landmarks.ts**, and **insignia.ts**.

**expansion.ts** assembles these drawings into native glyphs and looks. A paired limb has a joint on each side. An attached feature uses the same pivot as its parent. The Boughdraw draws the two halves of its bowstring from the nocks, then releases its reed arrow. The fieldbook offers motion playback, a pose slider, and a silhouette view for every study. The catalog supplies identity notes and a reference thumbnail alongside the 2D artwork.

## Continue the 2D studies

Use the `codex/creature-fieldbook` branch. After installing the game dependencies, run these commands from the repository root. Edit the drawing sources and keep the rebuilt viewer and any changed comparison sheets with the edits.

```sh
node balance/creature-fieldbook/build.cjs
npx tsc --noEmit -p balance/creature-fieldbook/tsconfig.json
node balance/creature-fieldbook/verify.cjs
```

The default build reads catalog notes and 3D reference thumbnails from the checked-in viewer. It rebuilds the artwork, movement and size proposals from the editable files and checks the original draft skill references. No separate model library or Python installation is needed for this workflow. The offline renderer checks every portrait, silhouette, source reference, windup and response, the scale comparisons, clipping and navigation.

## Refresh the 3D references

For a fresh census, run `node audit.cjs "<Hollow Wake Assets directory>"` from this directory. The optional arguments after the path override the two game refs. See [coverage.json](coverage.json) for the exact revisions. Check for newly missing studies or newly matched actors before rebuilding.

Run `node build.cjs "<Hollow Wake Assets directory>"` to regenerate reference images from the library. This uses Python with Pillow. Set `FIELDBOOK_PYTHON` to the interpreter path when needed. Both commands also accept `HOLLOW_WAKE_ASSETS` in place of the directory argument. Leave it unset for the portable build.

The actor census includes initialized monsters, generated residents, commanders, apparitions, Odyssey registrations and classes. Scenery, effects, alternate LODs and retired proxies are excluded from the independent actor count.
