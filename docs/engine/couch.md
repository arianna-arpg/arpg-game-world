# THE COUCH FABRIC — 1–4 Player Local & Hybrid Co-op

`src/data/couch.ts` (`COUCH_CFG`, `COUCH_PLAYERS`, `CouchSeatTag`, `couchBerthFor`, `couchCameraSpec`) ·
`src/core/padPool.ts` (hardware discovery, deadzone-gated activity, Steam Input virtual/raw shadow-twin deduplication) ·
`src/net/localRoster.ts` (`LocalSeatRoster`, `resolveGuestChoices`) ·
`src/net/couch.ts` (`PadSeatInput`, `findRebindSlot`) ·
`src/ui/coopSetup.ts` (Unified Front Screen Co-op Hub & In-Run Party Manager) ·
`src/ui/couchPanels.ts` (Simultaneous docked per-player build panels) ·
`src/engine/partyTransit.ts` (Seamless-ready party gather & threshold dwell) ·
seams in `engine/world.ts`, `render/camera.ts`, `render/renderer.ts`, `ui/panels.ts`, `ui/padpointer.ts`, `ui/dnd.ts`, `ui/itemhold.ts`, `core/gamepad.ts`, `meta/settings.ts`, `meta/character.ts`, `main.ts` ·
probes `balance/probe_couch.ts` & `balance/coop-local-ui.cjs`.

Up to **4 local players** on one screen — PC Hybrid (`Keyboard & Mouse` + 1–3 controllers) or Steam Deck / Console Mode (2–4 controllers, docked or handheld) — plus **Hybrid Local + Online Co-op** (couch players on the host machine playing alongside remote WebRTC peers).

## THE SOLO INVARIANT (the first law)

With zero couch guests (`!World.couchActive()`), every co-op branch short-circuits:
- `Seat.couch` is absent on `localSeat`.
- `Renderer.couchStretch` pins to `1` (`zoom` reads the classic `1.3`), `world.couchConfine` stays `null`, and the HUD draws the single centered cluster.
- Solo DOM panels (`#inventory`, `#skills-panel`, `#passive-tree`, `#char-sheet`) run untouched.
- `evaluatePartyGather` returns `baseDwell` untouched with zero pips.

## Hardware Pool & Steam Deck / Steam Input Reliability (`src/core/padPool.ts`)

- **Heartbeat Hardware Discovery**: `padPool.readHardwareArray` refreshes on browser `gamepadconnected`/`gamepaddisconnected` events plus a `250ms` zero-pad heartbeat so already-held controllers on SteamOS/gamescope or newly woken Bluetooth controllers appear immediately without counter drift (`launcher/main.cjs` also focuses `webContents` on load so Chromium delivers Gamepad API state under gamescope).
- **Deadzone-Gated Activity (`isPadMeaningfullyActive`)**: Stick axes below `0.22` and triggers below `0.35` never advance a pad's activity or steal roaming focus. Sub-deadzone sensor noise on an idle controller (such as a docked Steam Deck's built-in Neptune controller at `navigator.getGamepads()[0]`) cannot hijack an active player's held movement or channel.
- **Self-Healing Shadow-Twin Deduplication**: When Steam Input / Linux `evdev` exposes one physical controller as both a virtual XInput pad (`28de` / `X-Box 360`) and a raw vendor `evdev` device simultaneously, `padPool` correlates synchronized button edge transitions (`42ms` window) and suppresses the duplicate shadow slot automatically—breaking the link immediately (`130ms` divergence) if a genuine second identical controller speaks independently. Any slot can also be manually muted/enabled (`setPadSlotIgnored`) in the Co-op Hub.
- **Explicit Co-op Device Lock (`src/net/localRoster.ts`)**: Once co-op begins (or devices are chosen in the Co-op Hub), P1 locks explicitly to `'kbm'` (`heroPad.padPin = 'none'`, freeing all controllers—including a sole controller at slot `0`—for Players 2–4) OR `'pad'` at `p1PadIdx`. Players 2–4 each own a dedicated `PadState` bound strictly to `g.padIdx`. Unclaimed pads are read by no seat. Both P1 (when locked to a pad) and P2–P4 run newcomer identity auto-rebind (`findRebindSlot`) on Bluetooth sleep/wake.
- **Confirm/Cancel Release Masking (`PadState.consumeUntilRelease`)**: Closing a menu, dialogue reader, or join ceremony masks still-held `Ⓐ`/`Ⓑ` buttons until physical release so menu exits never bleed into accidental combat swings.

## Unified Co-op Hub, Per-Seat Profiles, & Lane Rules

- **Front Screen & In-Run / Mu Party Manager (`src/ui/coopSetup.ts`)**:
  - Accessible directly from the Front Screen (`Co-op`) AND live mid-run or inside **Mu** (`Pause → Local Co-op`), including while hosting a `WebRtcTransport` session.
  - Displays live connected controllers with activity indicators and `Ignore`/`Enable` toggles, plus 4 seat cards (`Player 1`..`Player 4`).
  - Unclaimed controllers press `Ⓐ` to claim the next open seat, cycle character choices independently via their own `D-Pad`/`Stick` `←`/`→` or `LB`/`RB`, press `Ⓐ`/`MENU` to join/launch, or `Ⓑ` to unclaim. Guests staged on the Front Screen or inside Mu carry automatically into the launched/resumed world.
- **Per-Seat Control Profiles (`Settings.seatProfiles`)**: Sparse, additive `'p1'..'p4'` overrides (`padBinds`, `pad` feel options like Southpaw & Aim Assist, `invertMove`, `improvisedStrike`) persisted in `Settings` and editable live per player card.
- **Immortal-Lane Guest Choices (`resolveGuestChoices`)**: Decoupled pure helper offering (1) existing unfallen unoccupied Immortal vessels on `account.roster`, (2) `Swear New Vessel` when `freeRosterSlot(account, mode)` has capacity, and (3) always-available `Session Companion` fallback so guests are never locked out when extra Vault vessel slots aren't unlocked yet.

## 4-Player HUD, Pointers, & Simultaneous Docked Panels

- **Adaptive 1–4P HUD (`src/render/renderer.ts`)**:
  - **1P**: Classic centered cluster.
  - **2P**: `P1` Left, `P2` Right (status headers Top-Left / Top-Right).
  - **3–4P**: 4-corner berths (`P1` Bottom-Left, `P2` Bottom-Right, `P3` Top-Left, `P4` Top-Right), wider camera stretch floor (`multiMaxStretch: 0.62`), shared world banner below Top-Left, and automatic boss/encounter bar vertical clearance (`oy = 116`).
  - Each bar displays its own seat's live bindings (`KB+M` keys when P1 is on `'kbm'`, resolved per-seat pad glyphs for `'pad'` seats).
- **Multi-Pointer UI Isolation (`src/ui/padpointer.ts`, `dnd.ts`, `itemhold.ts`, `panels.ts`)**: Each controller seat owns a distinct `pointerId` (`PAD_POINTER_ID + 0..3`), player color ring, and `P1`–`P4` badge, parked in its berth. Drag-and-drop, hold-to-lock, and the Couch Action Latch track state per `pointerId` so concurrent cursors never cancel or hijack each other.
- **Simultaneous Docked Build Panels (`src/ui/couchPanels.ts`)**: In local co-op, toggling Bag, Arts, Passives, or Stats opens that player's own berth-docked panel (`Bag & Gear`, `Arts & Bar`, `Passives` with interactive Star mini-map & choice picker, `Stats` with inline inspector) switchable via `LB`/`RB`, so 2–4 players can manage gear, recall Memories, trade drops, and allocate passives simultaneously.

## Seamless-Ready Party Transit & Collision Safety (`src/engine/partyTransit.ts`)

- **Any Human Seat Initiates**: Any living, non-downed, idle human seat (`!seat.merc`) can dwell on bounded zone exits, cave/sidezone mouths, realm gates, arena ward seals, structure doors, and holdfast keepers (even if P1 is downed).
- **Party Gather**: When all living human teammates are within `gatherRadius` (`260` wu), discrete transitions fire at normal `baseDwell` (`~0.5s`). When split across the zone, dwell extends to `splitDwellSec` (`2.4s`) and draws colored per-seat gather pips on the world progress ring (filled = gathered, hollow = distant — *Show, Don't Tell*), completing immediately when distant teammates step close. Continuous terrain streaming needs no exit dwell while discrete mouths/gates uphold gather automatically.
- **Anti-Wedge Screen-Edge Clamp**: `World.applyCouchConfine` routes out-of-frame clamped coordinates through `clampPos` so screen-edge confinement never pushes a hero inside solid walls or across pit rims.
