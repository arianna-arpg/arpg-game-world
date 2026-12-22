# Inventory pages

Inventory is the parent of the Character sheet, Passives, Arts, each learned skill's tree, and every
owned container board (including Reliquary). These are pages of one development
workspace, with Inventory's ribbons (`Character → Passives → Arts`, followed by owned containers) and the folio's tabs selecting the page.

## Bag search

Select **Search ▾** in the Inventory header or in your own **Bag & Gear**
panel in local co-op. Search starts folded. Fold it again to keep the
highlights and match count while making room for the bag. Closing the
inventory clears the query. Each co-op player has a separate search.

Use controller Confirm on the field or select the keyboard icon to type
on screen. Choose **Done** to see the bag. For a shortcut, select **?**
and pick a tag or example. Each tag shows how many items it matches.
The arrows beside the match count move between results and reveal
offscreen matches.

In Inventory, **Ctrl + F** opens and focuses search. **Enter** and
**Shift + Enter** move forward and back. **Esc** dismisses the keyboard
or guide, then clears a focused query, then folds search.

| Example | Matches |
| --- | --- |
| `firebolt`, `"frost nova"` | A case-insensitive title or base name, with quotes to keep a phrase together |
| `name:ember base:ring` | Both the displayed name and the base family or tier name |
| `type:art tag:fire lvl:5` | Level 5 Art Memories with the fire tag |
| `tag:fire\|cold -tag:melee` | Either elemental tag, excluding melee |
| `type:inscription lvl:3..8` | Inscription Memories at levels 3 through 8, inclusive |
| `type:gear ilvl:>=20 rarity:rare` | Rare gear with an item level of at least 20 |
| `mod:"fire resistance" locked:yes` | Locked gear with a matching modifier line |

Spaces require every term. A vertical bar offers alternatives within a term.
Tags match whole names or IDs on Arts, applicable, granted or drop tags on
Inscriptions, and categories, base tags or modifier tags on gear. `lvl`
reads the stored Art or Inscription level. `ilvl` reads gear item level.
Text matches literally, so pasted expressions cannot run on the game thread.
Search covers loose items in the bag. Equipped gear, learned Arts, other
containers and sealed Memory contents stay outside the results. Dimmed
items keep their usual controls, including salvage. Searching never moves
items or changes which ones a bulk action affects.

## Interaction contract

The **Delete** fitting in the lower-left footer permanently removes the loose bag item or stack dropped onto it, including fitted Vestiges.
Socketed Inscriptions from a loose Art or an Art granted by the deleted item return to the owner's bag, with overflow at their feet.
Their levels, rolls, and locks survive. If an Inscription definition is unavailable, the item stays intact.
The fitting stays accessible while the bag scrolls. Both drag and click-lift use
the same seat-owned action. Locked pieces, quest cargo, and account-bound relics are protected.
Wardrobe → Interface → Item destruction fitting previews the seal, gate and shears in the selected palette.
The choice changes the engraving and its response to an accepted drag. Interface templates preserve it.

On the first successful Inventory opening after the client boots, the pack lining
fades in, its frame stitching catches the light, and equipment and bag contents
resolve in order. Page shortcuts and services use the same opening. Closing early
ends the sequence; later openings, including a new run within the same client,
show the pack immediately. Character fades in when brought forward. The first time Arts is
selected after boot, a wrapped runic scroll slides out of a socket beside its Inventory
ribbon and begins unwinding during the pull. The spindle uncovers the live Wardrobe
frame along one moving edge, holding freshly unrolled parchment blank ahead of the
scribe's active line so socketed Arts, lettering and cards emerge as the nib writes
across each row. The quill shares the Character sword's steel and shield rim's metal,
with a silver calligraphic trail tinted by the current Wardrobe palette that lifts
cleanly across carriage returns while remaining undistorted at any panel height or UI
scale. Its tip and the line follow the same SVG path on the unroll clock. The finials
fade as the last row comes into view. Opening Inventory alone leaves that entrance available. Closing
or shelving Arts mid-reveal spends it. Later visits in the same client are immediate.
The entrance uses the registered page root, the ribbon that names it through
`aria-controls`, and the pane’s current dimensions. Arts owns the content inside that
root. The Wardrobe token `--inv-arts-unroll-ms` sets the duration. The effects respect reduced
motion. `BUILD_PANEL_CFG.firstOpenMs` sets the pack timing. After building,
`balance/inventory-entrance-ui.cjs` checks the reveal across redraws, page
shortcuts, a second run and a client restart.

| Action | Result |
| --- | --- |
| Open Inventory | Restore this player's retained pages and last selected page. |
| Request a page through a key, menu or ribbon | Open Inventory for the requesting player and select that page, overriding the remembered selection. |
| Repeat a keybind or menu toggle for the currently selected page | Close Inventory and hide all its pages. |
| Activate the currently selected page's Inventory ribbon | Dismiss only that page, keeping Inventory open. With no remaining pages, return to Inventory alone; otherwise the folio promotes a remaining page. |
| Activate a skill's tree summary or name, or Font's refund action | Show the requested page; repeated show requests keep it open. |
| Close Inventory by key, glyph, full sweep or owner clear | Hide every page and dismiss transient controls, retaining page membership and selection for the session. |
| Close a page's glyph or folio tab | Dismiss that page and forget its membership; the folio promotes a remaining page. |

Passives starts docked. **Maximize** expands the current tree to the whole game
window. **Restore** docks it beside Inventory. The docked map follows its aspect ratio up to the available height.
In the full window it fills the space below the controls. Dragging pans the camera and the wheel zooms it. Both keep the current realm,
search, zoom and camera center. The separate **Open full screen by default**
checkbox saves the player's preference for future openings from a shortcut,
the menu, the Inventory ribbon or the Font. A full-window opening can start
with Inventory closed. It does not join the folio. Closing the maximized tree
reveals the previous workspace. Escape dismisses a node choice first, then the
tree, before applying the usual Inventory or station close policy.

Esc keeps the configured policy: **step** dismisses the front folio leaf first;
**sweep** closes Inventory with its pages; **keep inventory** dismisses pages and
other windows first, leaving Inventory until the next press. Station interactions
retain their existing reach, priority and close semantics. Stations and Inventory
pages share the owner's folio book even when their initial rectangles do not
overlap. Restoring Inventory
does not displace an active station; explicitly requesting a page does.

## Ownership and extension

Tree surfaces use the shared `skillTreeLinkHtml` presenter: the full tree summary
(label, branch or unchosen state, ticks and point counts) and skill names in the
learned Arts cards open the same page. Native buttons retain keyboard activation
and focus cues without a separate Tree chip. Each tick keeps its own tooltip;
opening the page never spends a point. Existing tree-level and Memory unlock gates
apply to every surface. The `2×4` top rack and the collapsible Arts cards below
share one unified loadout and socket contract: dragging an Art from either a rack
seat or a lower card (collapsed or expanded, including across its title link)
onto any rack seat or lower card moves or hot-swaps keybinds without mistaking a
drag for a click, dragging a learned Art from either surface onto a bag grid cell
unlearns it there (or swaps with a bag Art Memory), and right-clicking a learned
Art on either surface (or pressing `✕` in the rack) unlearns it to the pack.
In the `2×4` top rack, left-clicking a seated Art expands and scrolls to its card
below. Hover and keyboard focus light the entire entry, including the
Inscription column. Clicking an Art keeps a softer light on its card and rack
slot until the player picks another Art or unlearns it. Each player has a
separate selection, independent of which cards are expanded.
Arts cards (`ui/artsPanel.css`) pair a double-rail color-coded left spine
and a pinned `[⌄]`/`[⌃]` toggle button with a collapsible two-column layout
(quick-clicking a collapsed row expands it, and quick-clicking an expanded card's
header outside inner buttons collapses it): collapsed rows show a zero-reflow
marquee title and mini socket medallions, while expanded cards show the full
static title, live output preview, level-up and tree controls, and a top-anchored
centered Inscription conduit. Inscribed Inscriptions support press-drag and
click-lift across sockets, Art cards, rack seats, and bag cells (including
in-place same-Inscription upgrades on multi-socket Arts), and right-clicking any
inscribed Inscription unsockets it back to the pack without unlearning its Art.
Carrying or hovering an Inscription silently masks incompatible Arts across the
rack and card list.

| Concern | Authority |
| --- | --- |
| Parent visibility and owner | `UI.openInventory` / `closeInventory` in `src/ui/panels.ts` |
| Page registration, per-owner membership, availability, effective visibility, entry/exit | `InventoryPages` in `src/ui/inventoryPages.ts` |
| Selected tab, history, station priority and overlap | `FolioCore`, shared `selectionGroup: 'inventory'` |
| Page rendering and interaction | Registered `InventoryPage` callbacks; `ContainerPane` for container content |
| Page placement and viewport bounds | `UI.syncInventoryPages`, `buildPanelSeat`, `BUILD_PANEL_CFG` |
| Input and menu discovery | `ActionId`/bindings in `meta/settings.ts`, dispatch in `main.ts`, `data/menu.ts` and UI menu verbs |
| Saved movable window positions | `panelmove.ts`; pages follow Inventory instead of storing positions |

To add a development page, register its stable id, root, title, preferred width,
availability predicate and renderer. Optional `enter(owner, fresh)` initializes
the owner's view; `leave()` clears transient interactions. Call `request(id,
owner)` from keybind/menu toggles, use mode `toggle-page` for ribbons, or use
mode `show` for navigation within the workspace. This is the control's intent,
not a device check: mouse, touch, controller confirmation and keyboard activation
of a ribbon all dismiss only its page; dedicated shortcuts close the workspace.
Registration supplies the folio adapter and the `inventory-page` layout class.
Keep page-specific zoom, filters and selection data on the renderer; do not add
independent visibility flags, seat lists or close sweeps. Availability must read
the requested owner and the engine's actual access rules.

InventoryPages retains membership separately for each player during the UI
session. Folio stores the selected page separately for each player. Neither is
saved to the character. Switching owners hides the old owner's book before
assigning shared DOM roots. Missing or sealed pages cannot become visible or
block another player's controls.

Pages sit beyond the Inventory ribbons and mirror for the left couch seat.
If that side cannot fit a readable page, the page opens on the roomier side
of the ribbons. The rail stays on-screen and clear of the open page. The
shared height limit reserves the hotbar and resource orbs at the current UI
scale, with `BUILD_PANEL_CFG.edge` as clearance; long skill lists scroll inside
the page below the fixed skill rack. Moving Inventory moves all its pages.
NPC services have their own group and cannot change the player selection or geometry.
Narrow screens may overlap; use the existing movable layout or close a group.
Skills and Passives ribbons carry labels only. Memory Essence counts stay in
the Skills page; unspent passive points appear beside the Passive Tree title
only while positive. Other realms and vocation pools retain their own readouts.
Inventory's header always shows nonzero salvage essence balances from the
essence catalog, with names on hover. It wraps when needed without covering
the close or move controls. Owned vestiges retain a separate dropdown with
their existing lift/drag and socket interactions.
Skill rows distinguish the next automatic level bonus from unlocked bonuses;
each bonus's hover text describes its authored modifiers.
The ribbon rail shares Inventory’s visible edge between its buttons. Its top gap
yields first. As space tightens, ribbons shed secondary hints and counts, then use
compact lettering or their icons. Each keeps its accessible name, tab stop and
lesson glow. A pack moved near the HUD lifts its ribbons just enough to keep them
reachable. The rail has no separate scroll region. Page widths and margins remain
configurable in `BUILD_PANEL_CFG`. Historical saved page positions are ignored.
The [Service workspace](service-workspace.md) supplies the same reading-band
ceiling and compact tab visibility with or without a station visit. Inventory's anchor and this
registry's page lifecycle remain unchanged.

## Verification

Run `npm run check`, `npm run probe -- folio` and `npm run probe -- menubar`.
The hidden `balance/inventory-entrance-ui.cjs` course checks the Arts unroll,
input during the reveal, reduced motion, unlocks and scaled ribbon placement.
Run `npx electron balance/arts-parity-ui.cjs` after building to check player
paintings, shared metals, quill alignment and the selected Art through redraws.
Run `npx electron balance/bag-search-ui.cjs` to check search filters, tag
counts, controller typing, folding, keyboard navigation, redraws, scrolling
and owner changes. `npx electron balance/coop-local-ui.cjs` checks
independent searches and controller cancellation in simultaneous bags.
After `npm run build`, hidden Electron harnesses under `balance/` use isolated
saves and profiles: `inventory-pages-ui.cjs` covers routing, owner isolation,
extensibility and layout; `inventory-tabs-ui.cjs` covers selection across close
paths; `build-panels-ui.cjs` covers content, drag/drop and tooltips;
`font-passives-ui.cjs` and `bounty-focus-ui.cjs` cover station interactions.
