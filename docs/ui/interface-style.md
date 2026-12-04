# Shared interface styles

Inventory and its registered development pages share a presentation layer:
Skills, Passives, Character, skill trees and container pages such as Reliquary.
The default combines the Aether frame, Silver Inlay title divider and Refined
Pennants. It preserves the native grid, equipment seats, page widths, rail
placement, scrolling, folio selection, close policies and player ownership.
The same choices now cover the upper folio tabs, nested category tabs, NPC
dialogue, station windows, menus, tooltips and smaller decision dialogs.

Wardrobe stores the tooltip frame and statistic ruling independently. The defaults are Astronomer’s Folio and Ruled bands. Named Art references draw their ink from the Art definition. Holding Inspect shows each variable modifier’s minimum and maximum for this item, including Exalted or Relic scaling where applicable. Releasing Inspect hides those ranges even on Full tooltips and while a linked detail is pinned.

An overflowing hover card waits for three seconds of stillness before it starts reading down. Pointer movement pauses it, and the wheel scrolls it from the hovered source. Automatic reading resumes at the current line. Reduced motion keeps scrolling manual.

Navigation uses the same bone text, frame accent, neutral card material and
hover/focus glow in Pause, Codex, Wardrobe, Options and Mu's vessel chooser.
Shared control rules own ink, borders, corners and shadows as well as fills;
legacy menu rules consume these tokens instead of supplying a separate gold
palette. Cosmetic swatches, class identity, rarity and warning colors remain
meaningful content. Selected catalogue cards retain a distinct inset accent.

The initial release-loader page, game, skill-showcase document and isolated
Crossing declare an authored dark color scheme and the supported
`darkreader-lock` metadata. Dark Reader's
dynamic rewrite otherwise loses the decorative gradients' sizes and fills
whole panels aqua. Palette changes remain owned by Wardrobe; OS forced-color
accessibility is not disabled, and no extension settings are changed.
Protecting the initial loader matters: a rewrite started there can survive
`document.write` even when the replacement game document carries the opt-out.

`ui/zorder.ts` seats navigation roots above the HUD Menu and Town Portal in
every configured portal seat. Pause, Codex, Wardrobe, Options, front-door and
journey cards cover the controls wherever they overlap, including hit testing.
Ordinary books retain their existing relation to the HUD, and Portal visibility
preferences are unchanged. New navigation roots enroll in that shared registry.

Back sits last, at the lower right, in menu navigation footers. Wardrobe and
its Interface page keep that footer visible while the body scrolls; Options,
Save & Exit, class selection and the browser exit fallback follow the same
placement. Codex's compact Results action precedes Back. Existing Vault,
Chronicle and Immortal footers retain their original return/seal actions.

`INTERFACE_SURFACES.entrances` opts menu panes, dialogue/station panels and
small dialogs into a shared opacity entrance. Its duration and the control
transition/glow are configurable `--inv-*` tokens. No transforms, input delays,
gameplay holds or per-frame scans are added. Reduced motion disables these
entrances and control transitions. `renderInterfacePage` keeps Wardrobe's outer
page stable across picker redraws, so searching, choosing a cosmetic or saving
does not replay the entrance. Real navigation creates a new page. The sample
inherits its parent's UI scale exactly once, including its folio tabs.
Plain menu roots use `presentInterfaceView` to distinguish navigation from
settings/census refreshes. It uses the same duration, cancels superseded motion
and responds to reduced-motion changes without delaying navigation or input.

## Wardrobe

Open **Menu → Wardrobe → Interface**, or enter Wardrobe from the Vault.
Choose Aether, Brass Ledger, Midnight Atlas or Field Kit, then adjust the
frame, divider, ribbons, palette, page finish and equipment marks individually.
Aether reproduces the default inventory. The template name follows the six
current selections and reads **Custom mix** when they depart from a template.
**Inventory lettering** offers Classic, Clear print and Book hand for Inventory,
Arts and Character. Changing templates preserves the lettering preference.
**Warded vellum** prints a palette-colored seal behind the equipment and bag.
The Inventory and Skills preview tabs use the game's equipment stamps, ability
artwork and shared materials. Previewing,
restoring the default preview, or leaving the section does not change saved
choices. **Save interface style** applies the draft without rebuilding live
panels, then uses the normal settings persistence path. Returning through the
Wardrobe retains its original Vault/Reckoning or in-world return closure.
Its sample includes the upper folio tabs as well as the side ribbons; draft
changes affect both samples without changing the rest of the Wardrobe.

The **Reliquary rune activity** slider previews the number and pace of backdrop
runes. Selecting a template keeps the current activity value. Lively (50)
is the default when a saved value is absent. Saving a value
from 0 (Off) to 100 (Matrix) applies it to the open Reliquary and future visits.

These choices are free, device-local UI preferences, shared by characters and
runs on that device. They are not account cosmetic entitlements and never spend
credits or enter co-op appearance snapshots. Existing account cosmetics and the
hotbar's cosmetic slot remain independent. Missing settings adopt the approved
default; each unknown selection falls back independently when loading.

## Extension

- `ui/interfaceStyleConfig.ts`: attributed choice registries, defaults and
  presentation tokens. `INTERFACE_TEMPLATES` composes the six visual choices.
  Persist only the resolved choices and rune activity. Frame colors apply
  first, followed by any explicit palette. Add a choice using an existing `motif` and token overrides
  to create another palette. New structural motifs add scoped stylesheet rules;
  neither path requires changing the Wardrobe selector code or page gameplay.
- `ui/interfaceSurfaces.ts`: selector registry and shared paint rules for
  frames, compact cards, controls, headings and tabs. Existing and future
  matching elements inherit the selected tokens immediately. There is no DOM
  observer, per-frame scan or markup replacement. Add a selector to the relevant
  role, or use `.interface-dialog` for a new dialog and `.interface-heading`
  for a non-heading title. Layout and interaction still belong to its owner.
- `ui/interfaceStyle.ts`: applies choices to live surfaces and adds decorative
  markup after real panel rebuilds. Decorations are hidden from assistive
  technology, absolutely positioned and pointer-transparent. Character's native
  sticky band hosts its divider beneath the starter information.
- `ui/interfaceStyle.css`: shared surfaces, frames, divider grammars, ribbon
  faces and controls. Imported only by the browser entry in `main.ts` so Node
  checks can continue importing shared UI modules.
- `ui/wardrobeInterface.ts`: isolated draft/sample and explicit save action.
- `ui/inventoryFolio.css` uses the selected frame's materials for the equipment
  board, character sheet and individual skill charts. The Passive
  Tree retains its native chart and tools inside the Wardrobe frame. Frame finish follows the
  selected frame. Ruled Ledger, Celestial Chart and Plain Stock apply directly
  to the folio interiors. The class portrait and skill icons come
  from the existing artwork catalogues.
- The Character sheet inspects one learned skill at a time. The selection
  belongs to the character for the session. The engine preview supplies the
  per-hit range, ordinary critical strikes and repeat cadence for direct hits,
  or effect statistics such as minion cap, shield capacity and buff duration.
  Committing a picker choice updates the face, live values and any expanded
  details together. The ribbon remembers its open state across skill changes.
  The picker follows the Wardrobe palette and lettering. Its hover hint
  disappears while choosing a skill and returns on a fresh hover. Selecting
  a skill leaves its hotbar assignment intact. Movement Speed lives
  under Misc, with Life and Mana above the statistics tabs.
- The ribbon beside the learned skill opens its cast statistics and summon
  roster. The open card refreshes on the panel clock, including when only
  a summoned actor changes. The roster reads the selected body's own ability
  instances, including its construct payload. Remote players request that
  same reading from the host. Triggered payloads show average damage per hit.
  Linked terms open pinned details, and Escape returns to the preceding term.
- `render/equipmentArt.ts` holds the engraved silhouettes and interior cuts by
  equipment category. Empty seats, worn gear and carried gear use the same
  stamp. Categories without a stamp fall back to their registered glyph.
- `ui/interfacePage.ts`: reusable stable page, scrolling body and navigation
  footer; each provider still owns its content and handlers.
- `Settings.interfaceStyle`: additive persistence; no schema reset. Main applies
  the selection at initial load and again after authoritative disk hydration.

## Coverage

| Surfaces | Shared presentation |
| --- | --- |
| Inventory and development pages | Original ornamental frame, title rule and vertical ribbons |
| Upper folio tabs; book, realm, Wardrobe and Codex tabs | Horizontal version of the selected ribbon material; native active/fresh states |
| Dialogue and NPC service windows | Frame, heading rule, portrait surround, controls; speaker ink and responses preserved |
| Vendors, salvage, Font, Recall, Oracle, Bestiary, Borough, bounties, Caravan, Harbor, Hold, mercenaries and vocation offers | Shared frame and controls, irrespective of the dwell/menu path that opens them |
| World map/journal, reward and imbue choices | Frame, rules, controls and neutral card fills; map and quest markings unchanged |
| Pause, Save & Exit, menu tray, Options, Vault, Chronicle, Immortals, Codex and Wardrobe | Shared materials; existing shells, logo and return paths preserved |
| Tooltips, skill choices, opening-kit cards, confirmations, local/online co-op setup and crafting dialogs | Appropriate full or compact material; original dimensions and hit targets |
| Vendor and stash grids | Inventory materials; rarity, reservation, price/refusal and lock markings retained |
| The Crossing | Copy of the selected palette sent with each loading request; controls and progress inherit inside the isolated frame |

Full-screen backdrop containers are excluded from card framing; their inner
cards receive it. The title scene retains its authored atmospheric artwork.
The canvas HUD, world-space dwell rings, speech, map markings, minigame playfield
and combat/rarity colors remain semantic visualizations, independent of menu
skin choices. Developer tools and fatal-error recovery are separate utilities.
No dwell timing, reach, opening, selection, purchase or reward rules change.

`decorateInventoryPanel` is called after markup writes, not in the animation
loop. `setPanelHtml` and the container's live-render cache still compare their
original content, retaining focus, listeners and node identity on idle refresh.
New registered pages should call the presenter after writing markup, or use
the shared `setPanelHtml` path. All roots use `.inventory-surface`; no control
handler or data ownership moves into the styling layer.

Item, socket, skill and currency colors retain their semantic sources. Neutral
item/cell fills use optional CSS variables in existing markup; rarity borders,
unique glows, tutorial pulses, lock feedback and drag/drop landing overlays keep
their native rules. No `!important` overrides are used. Reduced motion gives
ribbon lessons a steady highlight. UI scale and movable-window settings remain
the existing layout authorities. The title line-height token preserves the
native heading height while changing its typeface.

## Options and Wardrobe

Both Options entrances use the tabs in `src/ui/optionsNavigation.ts`.
The title menu gives the ribbon its own fixed navigation row. Long lists scroll beneath it.
Gameplay covers combat, loot and progression. Keyboard and Controller own
bindings. Interface groups tooltip behavior, scaling and panel placement.
Combat feedback controls battlefield readouts. Display & motion covers camera,
resolution and motion comfort. Notifications owns feeds and channels. Save
data owns export, import and its overwrite confirmation.

Opening Wardrobe from Options preserves the tab and scroll position on return. Panel style owns the
theme, fonts and runes. Pointer & HUD owns cursor shape, tint and idle motion,
facing markers, skill artwork and world map artwork. Preview changes there
and choose Save appearance to apply them to the existing device settings.

## Inspectable mechanics

Mechanic links in panels and the Codex resolve through `src/meta/mechanics.ts`.
Use a registered stat, attribute, status, proc, combo or skill key when adding a link.
Its name, rules and related entries then come from the same source in the pane
and in **Codex → Mechanics → All mechanics**. The learned-skill ribbon can add
actor-specific readings alongside those shared rules. Hover for the ordinary
card. Hold the inspection binding (initially Alt) to reveal links and keep
item cards beside their source. Options → Interface → Tooltips offers
**Advanced tooltips by default** to keep links available. Rebind Inspect in
Keyboard or Controller. On a keyboard-focused item, press Inspect to reach its
first linked stat or effect. On a hovered item, hold the inspection modifier and
press Tab, or press a rebound letter directly. Tab selects another link, Enter
opens it, and Escape steps back. Delete during assignment clears the shortcut.
Click a term to pin its
detail. Releasing Alt leaves pinned details open. Drag a detail by its title,
or use Shift and the arrow keys while it has focus. Escape returns one level.
Unique grants print their rolled chance and registered proc name inline. The
linked record carries the trigger, payload and cooldown.
Inventory and Reliquary render each modifier from its rolled definition. A
custom-written line opens the underlying mechanic even when its wording omits
the stat name. Slot-granted supports show the registered support's effect,
and companion grants link to their summon skill.

Skill previews carry their mechanic keys alongside the computed values.
The skill book, Character card, inspection ribbon and skill references read
those keys directly. Level growth, thresholds and tree modifiers link from
their stat definitions. Shared preview rules also appear in the Mechanics shelf.

Character places its frame on the content wrapper (`data-frame-content`).
The heading, skill ribbon and complete statistics list determine its height.
Other scrolling pages can use the same wrapper to seat their Wardrobe frame.

Skill names on the Character card and in tooltips open a read-only skill card.
Registered proc and combo casts link to their payload skill. Triggers that use
the caster's own copy read the same instance as combat, including learned skills
off the hotbar and worn item grants. When the triggering level is unknown, the
card labels its level-one reference. Trigger cards show a single hit before
defenses and trigger modifiers. Learned skills use their normal cast cadence
for estimated hit DPS.

## Verification

`npm run probe -- codex` checks registry coverage and links. The in-game
walkthrough `electron balance/inventory-comparison.cjs mechanics` exercises
Character statistics, a Unique proc and the Codex using mouse and keyboard.

Run `npm run check` and `npm run probe -- interfacestyle`.
For a visual comparison, run `electron balance/inventory-comparison.cjs before`
against the baseline build, then run it with `after` against the revised build.
`HOLLOW_WAKE_QA_DIST` selects a build relative to the repository root. Both
captures use the same inventory and learned skills. The after run selects every
template in the real Wardrobe and includes its Reliquary. Open
`balance/reports/inventory-comparison/index.html` to compare any two looks.
For the lettering and Skills density comparison, use `study-before` and
`study-after` against the respective builds. The second run checks the learned
skill selector, live damage changes and removal of an inspected skill, and
writes `balance/reports/inventory-pane-study/index.html`.
Use the `inspector` capture phase to check live build modifiers, summon
selection, nested tooltips and Wardrobe inheritance in the game.
After building, run the hidden Electron courses `interface-style-ui.cjs`,
`inventory-ui.cjs`, `inventory-pages-ui.cjs`, `inventory-tabs-ui.cjs`,
`build-panels-ui.cjs` and `cosmetics-ui.cjs`, plus boot smoke. The focused course
checks shared decorations, native hit targets and geometry, idle focus/node
retention, preview isolation, saving, disk reload, responsive Wardrobe layout,
default restore and the account return flow. Reports use disposable saves and
profiles under `balance/reports/`.

For shared coverage, also run `interface-surfaces-ui.cjs`, `dialogue-ui.cjs`,
`dialogue-services-ui.cjs`, `menu-tray-ui.cjs` and the loading-screen acceptance
courses after building. The surface course checks real folio selection and
geometry, draft isolation, live saving, future dynamically created panels,
station coverage, vendor materials, Pause, the menu tray, Vault and the isolated
loading palette. Inventory and service courses retain the gesture/ownership
contracts; no new skin-specific gameplay policies are introduced.

`balance/interface-cohesion-ui.cjs` checks actual mouse hover and keyboard
focus, matching menu materials before/after a saved theme change, live fade
keyframes, picker redraw stability, lower-right Back placement, narrow/enlarged
Wardrobe layouts, reduced motion and nested Vault returns. Run it after a build,
alongside the Codex, cosmetics, front-screen and Save & Exit courses.

`balance/menu-presentation-ui.cjs` checks rendered panel pixels across UI scales,
actual HUD overlap and dismissal, all portal seats, saved Wardrobe alternatives,
the standalone showcase and isolated Crossing declarations. It is included in
the reliability UI course. For the external recoloring reproduction, optionally
set `HOLLOW_WAKE_QA_DARKREADER` to a local Dark Reader script (tested with 4.9.134);
the library is test-only and is neither a game dependency nor a bundled asset.
