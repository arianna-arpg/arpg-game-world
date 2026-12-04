# Item readability and the earned opening

New characters have no spendable passive points. Their class root is still
granted, and the first level-up grants the first point through the normal XP
path. Existing saves keep their earned and allocated state; no compatibility
reset is needed. `PROGRESSION.startingPassivePoints`, `passivePointsPerLevel`
and `passivePointsAtLevel` in `src/data/classes.ts` define the policy for player
creation, mercenary normalization and the simulation's reference builds.
The passive menu pip and HUD hint continue to read the actual unspent balance.

Inventory supports carry a top-left star. The upper-right lock and bottom
level controls retain their own space. `src/render/itemIcons.ts` holds the
inventory category glyphs and support badge colors/symbol. Ground equipment
uses compact, rarity-tinted silhouettes from the extensible category registry
in `src/render/groundItems.ts`, without inventory tiles. Skills and supports
use small framed diamonds; supports have a hollow core. Neither has initials
or corner badges on the ground. Bare essence glyphs and counts stay distinct
from the framed gemstone shapes; memories and vestiges retain registry sigils.
World-drop sizes, edges, glow, bobbing, and temporary pill-label fade clocks
(`labelHoldSec`, `labelResetHoldSec`, `labelFadeSec`) are tunable in `VIS_CFG.drops`.
Equipment, Memories (tinted by `MEMORY_KINDS`), and bare skill/support gems display
a temporary pill label on drop that smoothly fades out, leaving only the floor
symbol; revisited zone-memory drops restore quietly faded. Currencies (essences and
vestiges) stay glyph-only on drop. Holding the unified `inspectTooltips` bind
(`Alt` by default on keyboard, unbound by default on controller; live in both
menus and gameplay) expands compact UI tooltips to full detail, reveals all ground
item labels (currencies included) at full legibility, and resets their linger-and-fade
review window on release. Rising `'drop'` floating-text proclamations are retired.
Co-op snapshots carry the base, rarity, count, and `born` timestamp needed to draw
the same ground symbols and fade states.

All bag sort modes retain their primary ordering. Ties group by content id,
rarity and level, then the complete saved content. Content identity excludes
uid, grid position and the keeper's lock; it retains rolls, sockets, tree
choices and other gameplay state. Object key order is normalized, and uid
provides the final deterministic tie-break. Keys are computed once per sort.

Duplicate runs prefer an adjacent rectangular block, widest first, so five
common Cleaves can sit on one row instead of filling unrelated equipment
holes. When no block fits, ordinary placement remains available. Locked items
stay pinned; packing retries and exact rollback remain in force. A crowded
or locked bag can therefore constrain adjacency, but sorting never discards
an item or violates its footprint. Registered sort modes inherit this behavior.

Verification: `npm run check`, `npm run sim -- run --suite smoke`,
`npm run probe`. Focused rigs: `probe_bagsort.ts` covers duplicate state,
directions, equipment holes, pins and packing safety; `probe_itemreadability.ts`
covers every class's opening XP/attention and the real drop painter before and
after a co-op snapshot round-trip.
