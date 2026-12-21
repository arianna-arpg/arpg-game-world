# The front door

The game opens on a full-viewport threshold scene with the existing account and run actions. A resumable run makes Continue the primary action; otherwise Begin / New Run leads. Tutorial, Mu, roster, Vault, co-op and exit semantics remain owned by `UI` and the game shell.

## Extension points

- `src/ui/frontScreenConfig.ts`: typed action definitions, ordering, labels, descriptions, visibility, enabled states, badges, copy, palette and atmosphere settings. `FrontScreenState` contains presentation facts, not a mutable account or save.
- `src/ui/frontScreen.ts`: escaped markup, a decorative vector sigil, a passive backdrop and local keyboard bindings. The view never starts a run or changes progression. Existing `sm-*` IDs retain their handlers in `panels.ts`.
- `src/ui/frontScreen.css`: layout, typography, focus and responsive rules, scoped to the front-screen markup. The existing UI scale remains authoritative; small viewports scroll vertically when needed. Main-menu Options and Immortal Vessels use the shared side-screen shell. Return lifecycles stay with UI.
- `src/ui/assets/threshold.png`: original environment artwork, bundled by Vite through a relative asset URL. It works offline and under a browser deployment subpath.
- Developer menu hooks still receive their own `.esc-btns` slot.

To add an action, add a typed ID and definition to the action registry, then connect its actual command in `UI.renderStartMenu`. Visibility should be derived from the same game-owned eligibility rules as the destination. To change a theme, edit the presentation config and stylesheet; replacing the image requires no simulation change.

The landscape is a decorative `img` sourced from `FRONT_SCREEN.artwork`, with an
empty alt, dragging disabled and no pointer interaction. CSS `object-fit: cover`
and responsive `object-position` preserve the desktop/compact crop beneath the
haze, vignette and motes. It does not depend on a CSS background custom property:
the reported Firefox tab computed that background to `none` despite retaining
the correct asset URL. Verification decodes the displayed image and checks its
viewport coverage and crop through menu refreshes and UI-scale changes.

The root's full-screen sizing is selected by its current child markup, so replacing it with Options, the roster or Exit cannot leave a stale layout mode. Save hydration refreshes only the menu proper and preserves a focused action where possible. Names and boot notices are escaped before insertion.

## Input and motion

Native buttons support pointer and controller activation through the existing pad pointer. Up/Down and Home/End move focus; native Tab traversal is kept separate from the gameplay Tab binding. Enter and Space retain native button activation. Escape invokes the visible menu’s Back or Cancel button (`data-front-back`) and returns keyboard focus to the opening title action when available. Nested readers, inspection and key assignment handle Escape first. A held key takes only one step per press.

The title root and passive backdrop opt into `INTERFACE_SURFACES.entrances`,
using the shared `--inv-enter-ms` opacity fade. The title fades at first entry
and when returning from another menu; the backdrop fades when it becomes
visible, remaining steady between entrance side screens. Animating the stable
roots keeps save hydration, account updates and notices from replaying the
entrance. Navigation stays immediately usable, and reduced motion removes
both fades. Verify cold boot, refreshes, return paths and reduced motion with
`electron balance/front-entrance-ui.cjs` after building.

The atmosphere uses three configurable strata of CSS motes and haze, without a JavaScript animation loop or gameplay time. The mote palette echoes the website's teal/violet/ember insignia and pale aether light, weighted toward the scene's teal soul-flame. Each stratum independently controls count, size, glow, opacity, lifetime, rise and sway. Fixed seeds keep the field stable across menu refreshes; compact screens show half the motes. The lights sit above the vignette but below all interface content. It remains visible across entrance side screens and disappears when all entrance surfaces are hidden. Pause Atmosphere retains its choice during the current session. The operating system's reduced-motion preference suppresses all ambient animation and leaves a faint, still particle field. The UI scale remains configurable through Options, including at 200%.

## Verification

Run `npm run check`, `npm run build`, `npm run smoke`, and `electron balance/front-screen-ui.cjs` (or `node_modules/.bin/electron.cmd balance/front-screen-ui.cjs` on Windows).

The hidden real-client harness uses a disposable profile and save directory under `balance/reports/`. It checks fresh/returning accounts, unlock gates, actual keyboard and controller input, saved-run callbacks, fallen vessels, Options hydration, Vault and Chronicle return paths, browser exit, text escaping, reduced motion, multiple viewport/UI scale combinations, and the real first-account tutorial entry. Its screenshots and JSON report are ignored outputs.


## Shared side screens

Vault, Chronicle, Immortal Vessels and main-menu Options use the same presentation shell. The
entrance version leaves the threshold scene visible on the right; compact
viewports and large UI scales use the full available width. In-world Vault and
Chronicle visits use a centered version over the world, without entrance art.
In-game Options keeps its existing pause-menu presentation.

- `src/ui/sideScreenConfig.ts`: typed profiles own chapter/caption, accent,
  preferred width and selectors identifying header, scroll and footer regions.
  Shared surface colors and entrance duration also live here.
- `src/ui/sideScreen.ts`: `sideScreenContext()` captures the visible origin
  before `hideAll()`; `captureSideScreenFocus(root)` records a stable control
  address before a render; `mountSideScreen(root, profile, context, focus)`
  moves the newly rendered nodes into the frame without replacing their
  controls/listeners. Replacing or hiding a view removes its layout/atmosphere
  through markup-scoped CSS, with no persistent host classes to clean up.
- `src/ui/sideScreen.css`: shared frame, region sizing and responsive rules,
  plus the individual views' visual treatments. Native UI scale remains authoritative.

Vault ownership, purchases, hold-to-invest, shelf scroll and sealing remain with
the existing UI handlers. There is no extra shortcut that bypasses the
Reckoning. Wardrobe still opens its own view and returns to the same Vault
visit/context. The Chronicle shares the Vault’s fixed, wrapping navigation row. Its title, account progress and records scroll together below the sort buttons. Chronicle sorting reads the original records; compact rows show
their field labels. Options keeps its tabs, stored settings and rebind capture.
Tab uses native traversal; surviving focused controls retain focus after a
refresh. Every entrance screen shares the same atmosphere pause preference and
honors the operating system's reduced-motion setting.

Immortal Vessels uses its own configurable profile and the same fixed header,
scrolling body and footer. Cards derive class, level and mode from account/game
definitions; fallen vessels retain their resurrection guidance. Stable control
IDs restore focus after a notice, and roster refreshes retain scroll. The Vault
link returns through its existing sealed visit; release still requires the
existing confirmation, clears that vessel’s invested resurrection and save slot,
and returns to the main menu when the last vessel is released.

The Vault and Reckoning share a fixed `.vault-header-bar` above the shelf tabs.
The title and Mortal Essence balance stay aligned as the shelf scrolls. The
ribbon must never shrink or scroll on either axis, even on a short screen or
with enlarged text. If the two labels cannot fit on one line, the balance
wraps to the right on its own line. The ribbon rules take precedence over the shared `.side-head`
and `h1` defaults, which include a host ID. The front-screen test checks the
computed styles, visible bounds and scroll offsets after changing shelves
and bringing the footer controls into view.

Profiles can declare a `regions.nav` sibling for a fixed, wrapping navigation row.
The Vault keeps its shelf tabs there. Very narrow panes use two columns and omit
supplemental counts to keep each shelf reachable. Receipt and pool tools and
the Bounty Board lesson scroll with the shelf. Memory reveal preferences live
in the footer.
`SIDE_SCREEN.footerMaxHeightPercent`
caps the fixed footer within its content area; wrapped controls scroll inside
that region instead of pushing Back below the viewport. This shared rule applies
to every shell profile, including Vault and fallen-vessel actions at 200% scale.
The acceptance course checks every visible footer action, including reaching
the final control after scrolling, and requires the footer itself to stay onscreen.

The legacy browser exit panel and Co-op lobby also respect the shared UI-scale
dial in their viewport limits. Their text, cards and buttons wrap within that
space, and their contents scroll when enlarged controls exceed the available
height. The menu acceptance course checks both dialogs at compact widths and
200% scale without starting a network session.

### Codex integration

The completed Codex from main uses the same frame through the optional
`CodexOptions.shell` presentation contract. Its profile in
`sideScreenConfig.ts` controls accent, width, chapter, caption and region
selectors; `codexShell.css` styles the reader with the shared shell palette. The
reader retains its data registry, discovery providers, filters, continuous windowed browsing,
portraits and live demonstrations.

`UI.codexView` captures the opening context before replacing any markup.
Menu and Vault visits retain the entrance atmosphere; the escape-menu host
explicitly uses world context and the existing input/pause policy.
Codex tab changes refresh regions within the existing shell and restore surviving
keyboard focus without replaying the entrance animation. The header can scroll
independently; narrow panes switch between results and a full reading view,
and short panes reserve room for the scrolling card window. Back remains in the fixed footer.
The shared atmosphere preference and reduced motion apply.

Vault → Codex · Owned → Back/Escape returns to the original Vault render
closure. It preserves the current tab, shelf scroll, investments, unassigned
essence and sealing contract. Parent close and global navigation still call
the Codex disposer, removing its refresh timer, key listener and demonstration.

The acceptance course checks all five side screens across five viewport/scale
combinations, fixed footer reachability, Codex keyboard and Vault round trips,
purchase and Wardrobe returns, Chronicle sorting/escaped names, entrance/world
context separation and reduced motion. The upstream Codex and Vault discovery
courses additionally cover catalog/discovery rules, live demonstration cleanup
and in-game pause/resume. All QA mutations use disposable profiles and saves.

## Artwork provenance

- Asset: `src/ui/assets/threshold.png`
- Created for this repository on 2026-10-29 using the built-in OpenAI image-generation tool.
- Original generated environment art; no third-party source image, font, code or runtime dependency was introduced.
- Title artwork and the established three-point insignia come from the shared [brand source](brand.md). The earlier arch ornament has been replaced.
- The title uses original outlined vector lettering; supporting text uses locally available serif and sans-serif families.
- The original generated PNG is preserved without edits.

Final generation prompt:

> Use case: stylized-concept. Asset type: original full-screen background painting for Hollow Wake, a dark fantasy action RPG main menu. Create a premium cinematic environment concept painting in ultra-wide 16:9 landscape, ideally 2560x1440. Scene: a silent threshold between life and death, a ruined monumental stone arch on the RIGHT THIRD, a small solitary hooded traveler seen from behind on the stone steps beneath it, an ethereal pale turquoise soul-flame suspended inside the arch. Ancient cliffside ruins and a mist-filled valley recede toward a distant dead citadel, bare branches and weathered stone, a few tiny warm candle lights. Finely detailed atmospheric painterly realism, restrained film grain, deep charcoal and desaturated blue-green, aged bronze accents and pale ivory fog. Restrained ominous beauty with strong silhouettes and sophisticated low-key lighting; subtle reflected teal light on wet stone, atmospheric depth. Composition: entire LEFT 43% intentionally very dark, quiet negative space with faint distant fog only, for readable title and vertically stacked menu text added in code. Arch and traveler must sit in right 60-85% of frame, full arch visible with generous sky margin. Subject hero scale environmental, no closeup faces. Bottom 12% dark vignette. No text, lettering, logos, UI, borders, watermarks. No recognizable existing franchise characters or architecture. Painting fills the frame.
