// ---------------------------------------------------------------------------
// SETTINGS — player-customizable keybinds, persisted independently.
//
// One map from ACTION → key. Movement, the six rebindable skill slots (bar
// slots 2–7; slots 0/1 are LMB/RMB and fixed), and the panel toggles are all
// remappable. ESCAPE is deliberately NOT an action — it is hardwired to open
// the menu so you can never lock yourself out of rebinding. Lives in its own
// localStorage key; wipes to defaults on schema mismatch (no migration).
//
// CONTROLLER: a SECOND, parallel map (padBinds) binds the same actions to pad
// buttons ('pad:a' codes — core/gamepad.ts), so keyboard and controller
// coexist; either may drive any action at any moment. The pad map also carries
// skillSlot0/1 (on keyboard those are LMB/RMB, fixed). Sticks are not binds —
// they're axes (move / aim / menu pointer) tuned via the pad options below.
// START is the pad's hardwired Escape, mirroring the keyboard rule.
// ---------------------------------------------------------------------------

import { type EnemyRankStyle, DEFAULT_ENEMY_RANK, enemyRankStyle } from './enemyDisplay';
import { PAD_CFG, AIM_ASSIST_MODES, padDisplay, type AimAssistMode, type PadTuning } from '../core/gamepad';
import type { SeatProfileId } from '../data/couch';
import { NOTICE_CFG, NOTICE_ANCHORS, PICKUP_FEED_CFG, type NoticeAnchorId } from '../world/bulletins';
import { normalizeCursorOptions, DEFAULT_CURSOR_OPTIONS, type CursorOptions } from '../core/cursor';
import { AIM_TICK_STYLES, DEFAULT_AIM_TICK, type AimTickOptions } from '../render/vis/aimtick';
import { MAP_CFG, MAP_LABEL_MODES, type MapLabelMode, MAP_CHART_MODES, type MapChartMode } from '../ui/mapConfig';
import { UI_SCALE_CFG } from '../ui/uiScale';
import { RENDER_SCALE_CFG } from '../render/renderScale';
import { CAMERA_CFG, CAMERA_MODES, type CameraModeId } from '../render/camera';
import { WORLDSTATE_CFG, type ResumeSpawn } from './worldstate';
import { MENU_ANCHORS, MENU_CFG, type MenuAnchorId } from '../ui/menuConfig';
import { ESCAPE_CFG, ESCAPE_MODES, type EscapeCloseMode } from '../ui/escapeConfig';
import { PORTAL_ANCHORS, PORTAL_VISIBILITY, PORTAL_BUTTON_CFG, type PortalAnchorId, type PortalVisibilityId } from '../ui/portalConfig';
import { MEMORY_REVEAL_CFG } from '../ui/memoryRevealConfig';
import { DEFAULT_INTERFACE_STYLE, normalizeInterfaceStyle, type InterfaceStyle } from '../ui/interfaceStyleConfig';
import { DAMAGE_TEXT_CFG, damageSizePercent, sanitizeDamageScope, type DamageNumberScope } from '../world/damageText';

export const SETTINGS_SCHEMA_VERSION = 1;

export type ActionId =
  | 'moveUp' | 'moveDown' | 'moveLeft' | 'moveRight'
  | 'skillSlot2' | 'skillSlot3' | 'skillSlot4' | 'skillSlot5' | 'skillSlot6' | 'skillSlot7'
  | 'metaModifier' | 'pickup' | 'inspectTooltips'
  | 'panelChar' | 'panelTree' | 'panelMap' | 'panelInv'
  | 'panelMenu' | 'townPortal' | 'companionStance';

/** Pad-bindable actions: everything the keyboard binds, PLUS bar slots 0/1
 *  (fixed to LMB/RMB on mouse, free to live on any button on a pad). */
export type PadActionId = ActionId | 'skillSlot0' | 'skillSlot1';

/** The player-tunable controller feel — persisted; PAD_CFG holds the engine
 *  defaults these start from (and the internals players never need). */
export interface PadOptions {
  /** Radial stick deadzone, fraction of full deflection. */
  deadzone: number;
  /** Aim reach at FULL right-stick deflection, world units (half-tilt aims
   *  proportionally closer — analog range control). */
  aimRadius: number;
  /** Menu pointer speed, px/sec at full deflection. */
  pointerSpeed: number;
  /** Southpaw: swap the move and aim sticks. */
  swapSticks: boolean;
  /** Soft aim magnetism while the pad owns the reticle: 0 = off, 1 = the
   *  reticle snaps fully onto the held target. The radii and stickiness live
   *  in engine/aimassist.ts; this is the one player-facing dial. */
  aimAssist: number;
  /** AIM sensitivity (0..1): how eagerly the right stick's tilt becomes
   *  reach. Maps across PAD_CFG.aimCurve — 0 relaxed (fine control near
   *  center), 1 twitchy (reach leaps on a small tilt); 0.5 is the engine's
   *  classic response. Aim stick only — movement keeps the engine curve. */
  aimSensitivity: number;
  /** How the soft assist DELIVERS its pull — an AIM_ASSIST_MODES id
   *  (core/gamepad.ts): 'cursor' (default) steers the aim cursor itself so
   *  a broken lock never snaps your facing back; 'view' is the legacy
   *  bend-the-shot-only mechanic, kept selectable on purpose. */
  assistMode: AimAssistMode;
}

/** Optional per-player local co-op overrides ('p1'..'p4') layered atop the
 *  machine's default padBinds / pad feel settings so couch partners can use
 *  independent southpaw, deadzone, aim-assist, or button bindings. */
export interface SeatPadProfile {
  padBinds?: Partial<Record<PadActionId, string>>;
  pad?: Partial<PadOptions>;
  invertMove?: boolean;
  improvisedStrike?: boolean;
}

export type SeatProfilesMap = Partial<Record<SeatProfileId, SeatPadProfile>>;

export interface Settings {
  schemaVersion: number;
  /** Wardrobe's composable, device-local Inventory presentation. */
  interfaceStyle: InterfaceStyle;
  keybinds: Record<ActionId, string>;
  /** Controller bindings, parallel to keybinds ('' = unbound). */
  padBinds: Record<PadActionId, string>;
  /** Controller feel tunables (deadzone, aim reach, pointer speed, swap). */
  pad: PadOptions;
  /** Per-seat local co-op controller overrides ('p1'..'p4', sparse & additive). */
  seatProfiles: SeatProfilesMap;
  /** The thematic mouse cursor + pad reticle identity (core/cursor.ts):
   *  a style from the registry and a tint that survives visual clutter. */
  cursor: CursorOptions;
  /** The continuous low-life blood vignette (seeps in as life ebbs; a slow
   *  heartbeat presses it inward at the last sliver — VIS_CFG.lowLife). OFF
   *  is a real build choice: a 1/1-life or 90%-reserved hero would otherwise
   *  dwell inside a permanent wound. The hit-while-low surge always shows. */
  lowLifePulse: boolean;
  /** Independent ailment layers: gentle motion, still, or disabled. Icons stay visible. */
  afflictionOverlays: import('../data/afflictionCues').AfflictionOverlayMode;
  skillArtwork: boolean;
  statusReadout: 'hover' | 'focus' | 'corner' | 'off';
  supportReadyHint: boolean;
  rewardLabelAvoidance: boolean;
  floatingTextAvoidance: boolean;
  /** Combine uninterrupted damage popups per target, across all sources. */
  summedDamageText: boolean;
  damageEffectLabels: boolean;
  damageNumberSize: number;
  damageNumberScope: DamageNumberScope;
  castSlotHint: boolean;
  castMovementHint: boolean;
  castNameHint: boolean;
  /** Show exact cast counts and seconds alongside the illustrated meter. */
  castValues: boolean;
  /** Show the cast name alongside its Ultimate illustration. */
  ultimateTitles: boolean;
  /** Brief, contextual prompts on the prologue's control lesson. */
  firstStepsText: boolean;
  crowdedMeters: boolean;
  /** THE FALTER (render/screenFx.ts ScreenFxDef.falter): faintness and the
   *  swoon deliberately HOLD presented frames — a simulated lag spike, the
   *  vasovagal skip. Designed and documented (docs/render/falter.md); the
   *  sim/inputs never stutter. OFF kills only the fake hitches (comfort /
   *  accessibility); every other pall read stays. */
  statusFalter: boolean;
  /** Invert movement axes: up walks down, left walks right — movement keys
   *  and the move stick alike, applied at the device layer in one place
   *  (main.ts readLocalInput). Distinct from pad.southpaw (which trades
   *  WHICH stick moves — this flips WHICH WAY movement goes). The
   *  widdershins hex (engine/status.ts invertMove) flips over whatever
   *  this says: two turns make a true. */
  invertMove: boolean;
  /** GEAR pickup style: 'vacuum' (default) hoovers ground gear by walking
   *  over it, exactly like gems; 'key' keeps it a deliberate press (the
   *  pickup bind). A feel preference — both stay first-class. */
  gearPickup: 'vacuum' | 'key';
  /** FORESIGHT: enemy casts with a ground footprint mark their landing spot
   *  during the wind-up (a faint ring firming toward impact). ON by default;
   *  OFF is the hard-mode read-the-animation purist option. */
  castTelegraphs: boolean;
  /** THE TYPEWRITER (render speech fabric): NPC talk bubbles tell their
   *  lines glyph by glyph, as if the speaker were speaking. ON by default;
   *  OFF shows every line whole at once — the master switch over every
   *  per-kind/per-line typing dial (VIS_CFG.speech, MonsterDef.speech). */
  speechTyping: boolean;
  /** Vault receipt presentation; never changes price, eligibility or outcome. */
  memoryReveal: 'cinematic' | 'instant';
  memoryPreview: boolean;
  /** Presentation shortcut, keyed by character and NPC definition, never account-wide. */
  npcShopVisits: string[];
  /** Enemies use the target bar. 'all' also identifies non-hostile bodies. */
  hoverNameplates: HoverNameplatesMode;
  /** How long the enemy plate and outline follow a visible target on empty ground. */
  targetFocus: 'brief' | 'persistent';
  enemyRankStyle: EnemyRankStyle;
  /** The AIM TICK (the facing/cast-direction pointer on acting bodies):
   *  a style from the registry (render/vis/aimtick.ts — line, dot, …) and
   *  an opacity. 0 hides ticks entirely — see the monster, not the marker. */
  aimTick: AimTickOptions;
  /** When the HUD draws the POISE/INSIGHT pool arcs. 'smart' (default):
   *  around a recent change, or while dented on a build where the pool is
   *  real weight (its damage-worth vs the life stack — VIS_CFG.poolArcs).
   *  'recent': strictly around a recent change. 'always': pinned on — the
   *  min-maxer's steady readout. */
  poolBars: PoolBarsMode;
  /** Where a RELAUNCHED saved run wakes (meta/worldstate.ts): 'exact' — the
   *  spot (and situation) the save captured, so quitting out of trouble
   *  hands the trouble right back; 'town' — the Lastlight sanctuary (the
   *  world stays explored either way; only the body moves). A character
   *  MODE may pin this and ignore the setting (CharacterModeDef.resume). */
  resumeSpawn: ResumeSpawn;
  /** THE UNARMED FLOOR: pressing an EMPTY bar slot swings a fixed, gemless
   *  Improvised Strike (data/skills.ts) — the guarantee that no kit is ever
   *  locked out of touching the world. ON by default and FOUND, not taught
   *  (the first swing names itself). OFF makes empty slots dead keys again —
   *  the fat-finger-near-death dial: whether a stray press mid-dodge may
   *  cost you the half-second is YOUR risk budget, so the switch is yours. */
  improvisedStrike: boolean;
  /** WORLD-MAP NAME CARDS (ui/mapConfig.ts MAP_LABEL_MODES): 'hover' (default)
   *  keeps the chart clean — a zone's card rises under the cursor, and stays
   *  for the pinned zone, the zone you stand in, and pinLabel kinds (towns —
   *  data/zoneKinds.ts), which no mode ever hides. 'always' prints every
   *  charted name, classic-map style. Cards never intercept the cursor in ANY
   *  mode — map hit-testing belongs to zone geometry alone. */
  mapLabels: MapLabelMode;
  /** WORLD-MAP WASH INTENSITY (ui/mapConfig.ts MAP_CFG.wash): one multiplier
   *  on every overlay layer's territory/weather wash opacity — 1 is the
   *  authored look; crank it to READ a warfront's exact reach and gradient
   *  (the QA dial that ships), dim it for a cleaner chart. Badges, sigils
   *  and markers never scale — only the washes. */
  mapWash: number;
  /** WORLD-MAP CHART STYLE (ui/mapConfig.ts MAP_CHART_MODES): 'painted' =
   *  the atlas relief chart under the node graph; 'classic' = the flat
   *  biome wash + river threads (the pre-atlas look, kept for QA + taste). */
  mapChart: MapChartMode;
  /** THE UI SCALE DIAL (ui/uiScale.ts): one multiplier that grows every
   *  reading surface together — DOM panels/tooltips/popups via the fabric
   *  stylesheet, the canvas HUD via the renderer's scaled sub-pass. The
   *  accessibility dial: 11px Verdana is a wall for plenty of eyes, and no
   *  one should need a magnifier to read their own life orb. Rails live in
   *  UI_SCALE_CFG; world-anchored text deliberately does not ride it. */
  uiScale: number;
  /** Tooltip cards choose their detail at reveal and never expand on a timer. */
  tooltipDetail: 'compact' | 'full';
  inspectionAlways: boolean;
  /** Specific travel names reveal near the mouse/controller aim by default. */
  destinationLabels: 'near' | 'always';
  /** THE ESCAPE POLICY (ui/escapeConfig.ts ESCAPE_MODES): what one Esc
   *  press clears past the modal steps — the sweep (everything at once),
   *  the sweep that spares the bag until last, or the classic
   *  one-at-a-time cascade. */
  escapeCloses: EscapeCloseMode;
  /** THE ABILITY POINT PROMPT (skill-mode trees): ON opens the chooser
   *  popup when a skill mints an Ability point (at the next calm moment);
   *  OFF (the default since 2026-09-11) leaves the tell to the shown signals
   *  — the bar slot's blooming pip, the SKILLS drawer's pip, the Menu
   *  button's roll-up — and the drawer or the tree spends it. */
  treePrompt: boolean;
  /** Open an explicitly requested passive tree as its own full-window pane. */
  passiveTreeFullWindow: boolean;
  /** THE CAMERA MODE (render/camera.ts registry): 'hero' locks the view to
   *  your hero everywhere — zone edges simply reveal the void frame — while
   *  'zone' is the classic frame that never leaves the zone. A ZoneDef.camera
   *  pin overrides this per-zone; boundless zones always free-follow. */
  cameraMode: CameraModeId;
  /** ART CAMERA RETURN (render/camera.ts stepCameraLockRelease): when an art
   *  that locks the view frame (such as Caged Comet) ends with your hero far
   *  from the locked center, ON ('SMOOTH', default) glides the camera back
   *  along a zero-jerk S-curve for motion comfort; OFF ('SNAP') restores the
   *  classic instant camera snap. */
  skillCameraSmooth: boolean;
  /** THE RENDER SCALE (render/renderScale.ts): internal resolution as a
   *  dial — the same world view rasterized into a smaller buffer, CSS-
   *  stretched to the window (zoom rides the scale, so framing/camera/aim
   *  are identical at any notch; only pixel density moves). 'auto' (the
   *  default) is the governor: it steps the notch ladder against the live
   *  frame ring — the low-end-machine and degraded-canvas-path lever. A
   *  number pins it by hand (RENDER_SCALE_CFG rails). */
  renderScale: number | 'auto';
  /** LINE-OF-SIGHT SHADE (render/vis/sightVeil.ts SightVeil.userMul): one
   *  multiplier on how DARK the sight veil paints its unseen-shadow — walls,
   *  trunks and roofs throw the same shapes at any setting, and everything
   *  that rides the veil (label gating, hidden-actor fades, roof composites)
   *  scales through the same number, so pixels and text always agree. 1 is
   *  the authored night; dim it to admire what the world builds atop its
   *  structures (aetherial spires, the garden's canopies); 0 lifts the veil
   *  entirely. Purely aesthetic — enemy eyes read the engine's own ray and
   *  never this. */
  veilDarkness: number;
  /** THE INFO STREAM (world/bulletins.ts — the player composes their own
   *  stream of information; registries, never hardwired lists):
   *  noticeSec — how long each world-news line stands in the screen feed
   *  before its fade completes (the stack holds it legible, then lets go). */
  noticeSec: number;
  /** WHERE the notice feed stacks (NOTICE_ANCHORS registry row). */
  noticeAnchor: NoticeAnchorId;
  /** Per-CHANNEL mutes over the notice registry — sparse: a missing id reads
   *  the channel's own default, so new packages' channels arrive live. */
  noticeChannels: Record<string, boolean>;
  /** Per-KIND switches over the world-text registry (damage numbers, combat
   *  cries, xp, drop names…) — sparse, same law as noticeChannels. */
  floatKinds: Record<string, boolean>;
  /** THE PICKUP FEED — the right-flank ledger of what entered your bags
   *  ("Warcry (Common) x1"). Canvas-drawn, so an open inventory panel always
   *  composites above it. */
  pickupFeed: boolean;
  pickupSymbolsOnly?: boolean;
  /** Seconds each pickup row stands (rails in PICKUP_FEED_CFG). */
  pickupFeedSec: number;
  /** THE UI LAYOUT (ui/panelmove.ts): the movable-UI opt-in (OFF = the
   *  classic fixed seats), every dragged panel's remembered seat as
   *  viewport FRACTIONS of its top-left (window sizes differ between
   *  sessions; the keep re-clamps on show), and the per-panel locks —
   *  both keyed by the panel root's id. */
  layout: UiLayoutOptions;
  /** THE MENU BAR (ui/menubar.ts + ui/menuConfig.ts): the button's default
   *  seat (an anchor id — a Movable-UI drag still wins) and THE DOCK opt-in
   *  (every unlocked page as an icon tile beside the button). */
  menuBar: MenuBarOptions;
  /** THE TOWN PORTAL BUTTON (ui/portalbutton.ts + ui/portalConfig.ts): its
   *  seat — over the Menu button (the default) or the classic corner. */
  portalButton: PortalButtonOptions;
  /** THE SALE PROMPT (the Memory QoL pass, 2026-09-12): ON (the default)
   *  interposes a confirm popup before the scrap counter buys a STACKED
   *  Memory pouch (MEMORY_CFG.sell.confirmFrom units and up) — the whole
   *  stack sells in one blow, so a stray click under the armed wheel should
   *  never quietly liquidate a hoard; the popup's own "don't ask again"
   *  writes this OFF. Settings persist beside the account (disk slot +
   *  portage), so the choice survives every run. */
  confirmMemorySale: boolean;
}

/** THE MENU BAR options (ui/menuConfig.ts owns the dials + anchors). */
export interface MenuBarOptions {
  anchor: MenuAnchorId;
  dock: boolean;
}

/** THE TOWN PORTAL BUTTON options (ui/portalConfig.ts owns the registry). */
export interface PortalButtonOptions {
  anchor: PortalAnchorId;
  visibility: PortalVisibilityId;
}

/** THE UI LAYOUT options (ui/panelmove.ts owns the mechanics). */
export interface UiLayoutOptions {
  movable: boolean;
  seats: Record<string, { fx: number; fy: number }>;
  locked: Record<string, boolean>;
}

export const DEFAULT_UI_LAYOUT: UiLayoutOptions = { movable: false, seats: {}, locked: {} };

export type PoolBarsMode = 'smart' | 'recent' | 'always';

/** Hover-nameplate bid policy — see Settings.hoverNameplates. */
export type HoverNameplatesMode = 'named' | 'all';

export interface SettingsSave {
  schemaVersion: number;
  interfaceStyle?: Partial<InterfaceStyle>;
  keybinds: Record<string, string>;
  padBinds?: Record<string, string>;
  pad?: Partial<PadOptions>;
  seatProfiles?: Record<string, SeatPadProfile | undefined>;
  cursor?: Partial<CursorOptions>;
  lowLifePulse?: boolean;
  afflictionOverlays?: import('../data/afflictionCues').AfflictionOverlayMode;
  skillArtwork?: boolean;
  statusReadoutVersion?: number;
  statusReadout?: 'hover' | 'focus' | 'corner' | 'off';
  supportReadyHint?: boolean;
  rewardLabelAvoidance?: boolean;
  floatingTextAvoidance?: boolean;
  summedDamageText?: boolean;
  damageEffectLabels?: boolean;
  damageNumberSize?: number;
  damageNumberScope?: DamageNumberScope;
  castSlotHint?: boolean;
  castMovementHint?: boolean;
  castNameHint?: boolean;
  castValues?: boolean;
  /** Separate from the retired text-only override, which defaulted off. */
  ultimateNames?: boolean;
  firstStepsText?: boolean;
  crowdedMeters?: boolean;
  statusFalter?: boolean;
  invertMove?: boolean;
  gearPickup?: 'vacuum' | 'key';
  castTelegraphs?: boolean;
  speechTyping?: boolean;
  memoryReveal?: 'cinematic' | 'instant';
  memoryPreview?: boolean;
  npcShopVisits?: string[];
  hoverNameplates?: HoverNameplatesMode;
  targetFocus?: Settings['targetFocus'];
  enemyRankStyle?: EnemyRankStyle;
  aimTick?: Partial<AimTickOptions>;
  poolBars?: PoolBarsMode;
  resumeSpawn?: ResumeSpawn;
  improvisedStrike?: boolean;
  mapLabels?: MapLabelMode;
  mapWash?: number;
  mapChart?: MapChartMode;
  uiScale?: number;
  tooltipDetail?: 'compact' | 'full';
  inspectionAlways?: boolean;
  destinationLabels?: 'near' | 'always';
  escapeCloses?: EscapeCloseMode;
  treePrompt?: boolean;
  passiveTreeFullWindow?: boolean;
  cameraMode?: CameraModeId;
  skillCameraSmooth?: boolean;
  renderScale?: number | 'auto';
  veilDarkness?: number;
  noticeSec?: number;
  noticeAnchor?: NoticeAnchorId;
  noticeChannels?: Record<string, boolean>;
  floatKinds?: Record<string, boolean>;
  pickupFeed?: boolean;
  pickupSymbolsOnly?: boolean;
  pickupFeedSec?: number;
  /** THE UI LAYOUT (additive — older saves simply lack it). */
  layout?: { movable?: boolean; seats?: Record<string, unknown>; locked?: Record<string, unknown> };
  /** THE MENU BAR (additive). */
  menuBar?: { anchor?: string; dock?: boolean };
  /** THE TOWN PORTAL BUTTON (additive). */
  portalButton?: { anchor?: string; visibility?: string };
  /** THE SALE PROMPT (additive — a pre-dial save reads ON). */
  confirmMemorySale?: boolean;
}

export const DEFAULT_KEYBINDS: Record<ActionId, string> = {
  moveUp: 'w', moveDown: 's', moveLeft: 'a', moveRight: 'd',
  skillSlot2: '1', skillSlot3: '2', skillSlot4: '3',
  skillSlot5: '4', skillSlot6: '5', skillSlot7: '6',
  metaModifier: 'shift', pickup: 'f', inspectTooltips: 'alt',
  // Page shortcuts select within Inventory.
  panelChar: 'c', panelTree: 'p', panelMap: 'm', panelInv: 'i',
  // THE MENU BAR (ui/menubar.ts): the tray of every page — Tab, the
  // MMO habit; the folio's Tab walk wins while a book of tabs stands.
  panelMenu: 'tab',
  townPortal: 't',
  // THE COMPANION STANCE (engine/companionStances.ts): cycles every bonded
  // beast's conduct on the bar — the hunter's whistle-and-hand-signal key.
  companionStance: 'x',
};

export const ACTION_IDS = Object.keys(DEFAULT_KEYBINDS) as ActionId[];

/** Every remaining rebindable action shares the global input context. */
export function bindingContextsOverlap(_a: string, _b: string): boolean {
  return true;
}

/** A shared contextual key may have several owners. Move each conflicting owner
 * to the displaced binding if it is available in that owner's context. */
export function rebindAction<A extends string>(binds: Record<A,string>, action: A, next: string): void {
  const old = binds[action];
  if (old === next) return;
  const actions = Object.keys(binds) as A[];
  const displaced = actions.filter(a => a !== action && !!next && binds[a] === next && bindingContextsOverlap(a,action));
  binds[action] = next;
  for (const a of displaced) {
    binds[a] = old && !actions.some(b => b !== a && binds[b] === old && bindingContextsOverlap(a,b)) ? old : '';
  }
}

/** Default controller layout. The left stick IS movement (an axis, not a
 *  bind), which frees the D-pad for the four panels; the movement actions
 *  ship unbound on pad — bindable for D-pad-movement styles. Triggers carry
 *  the two primary slots (twin-stick feel), face + bumpers the rest. */
export const DEFAULT_PAD_BINDS: Record<PadActionId, string> = {
  moveUp: '', moveDown: '', moveLeft: '', moveRight: '',
  skillSlot0: 'pad:rt', skillSlot1: 'pad:lt',
  skillSlot2: 'pad:a', skillSlot3: 'pad:b', skillSlot4: 'pad:x', skillSlot5: 'pad:y',
  skillSlot6: 'pad:rb', skillSlot7: 'pad:lb',
  metaModifier: 'pad:select', pickup: 'pad:r3', inspectTooltips: '',
  panelChar: 'pad:up', panelTree: 'pad:right', panelMap: 'pad:left', panelInv: 'pad:down',
  panelMenu: 'pad:l3',
  townPortal: '',
  companionStance: '', // pad buttons are scarce — bindable, ships unbound
};

/** Rebind-UI order for the controller section: the bar first (incl. the two
 *  mouse-fixed slots that only a pad can rebind), then verbs, then movement. */
export const PAD_ACTION_IDS = Object.keys(DEFAULT_PAD_BINDS) as PadActionId[];

export const DEFAULT_PAD_OPTIONS: PadOptions = {
  deadzone: PAD_CFG.deadzone,
  aimRadius: PAD_CFG.aim.maxRadius,
  pointerSpeed: PAD_CFG.pointer.speed,
  swapSticks: false,
  aimAssist: 0.5,
  aimSensitivity: 0.5,
  assistMode: 'cursor',
};

/** Human labels for the rebind UI, in display order. */
export const ACTION_LABELS: Record<ActionId, string> = {
  moveUp: 'Move Up', moveDown: 'Move Down', moveLeft: 'Move Left', moveRight: 'Move Right',
  skillSlot2: 'Art 3', skillSlot3: 'Art 4', skillSlot4: 'Art 5',
  skillSlot5: 'Art 6', skillSlot6: 'Art 7', skillSlot7: 'Art 8',
  metaModifier: 'Meta-Art Modifier', pickup: 'Pick Up Item',
  inspectTooltips: 'Inspect Tooltips / Show Loot (hold)',
  panelChar: 'Character Sheet', panelTree: 'Passive Tree', panelMap: 'World Map',
  panelInv: 'Inventory', panelMenu: 'Menu',
  townPortal: 'Town Portal',
  companionStance: 'Companion Stance (cycle)',
};

/** Labels for the pad-only actions; everything else reuses ACTION_LABELS. */
export const PAD_ACTION_LABELS: Record<PadActionId, string> = {
  ...ACTION_LABELS,
  skillSlot0: 'Art 1 (Primary)', skillSlot1: 'Art 2',
};

/** Named keys whose stored value (KeyboardEvent.key, lowercased) is unreadable
 *  or invisible as a raw label — ' ' rendered rebind buttons and HUD slot keys
 *  BLANK. Every surface that shows a bind goes through keyDisplay. */
const KEY_DISPLAY_NAMES: Record<string, string> = {
  ' ': 'SPACE',
  'arrowup': '↑', 'arrowdown': '↓', 'arrowleft': '←', 'arrowright': '→',
  'control': 'CTRL', 'escape': 'ESC', 'delete': 'DEL', 'backspace': 'BKSP', 'insert': 'INS',
  'pageup': 'PGUP', 'pagedown': 'PGDN', 'capslock': 'CAPS', 'contextmenu': 'MENU',
};

/** Human-readable label for a stored key value. */
export function keyDisplay(key: string): string {
  return KEY_DISPLAY_NAMES[key] ?? key.toUpperCase();
}

/** LIVE-BIND TOKENS — text that names a control never bakes the key in.
 *  A string carries '{bind:<actionId>}' (any ActionId / PadActionId) and the
 *  surface that DISPLAYS it resolves the token at draw time through this —
 *  against the live keybinds, or the pad map while the controller has spoken
 *  recently — so a rebind (or picking the controller up mid-line) re-labels
 *  every hint the same frame. World-authored prompts need no import to
 *  participate: the token is plain text; only display surfaces resolve it.
 *  (The retired Skill Book key taught the hardcoded-hotkey lesson.) */
const BIND_TOKEN_RE = /\{bind:([A-Za-z0-9]+)\}/g;
export function resolveBindTokens(text: string, s: Settings, padActive: boolean, profileKey?: SeatProfileId): string {
  if (!text.includes('{bind:')) return text;
  const pb = padActive && profileKey ? resolveSeatPadBinds(s, profileKey) : s.padBinds;
  return text.replace(BIND_TOKEN_RE, (token, id: string) => {
    const pad = pb[id as PadActionId];
    const key = s.keybinds[id as ActionId];
    if (pad === undefined && key === undefined) return token; // unknown action: stay legible
    if (padActive && pad) return padDisplay(pad);
    if (key) return keyDisplay(key);
    // Slots 0/1 have no keybind row — off-pad their truth is the mouse
    // (exactly what the bar's slot labels print), never a pad glyph the
    // player may not even have plugged in.
    if (id === 'skillSlot0') return 'LMB';
    if (id === 'skillSlot1') return 'RMB';
    return pad ? padDisplay(pad) : '—'; // other pad-only actions off-pad
  });
}

export const makeSettings = (): Settings => ({
  schemaVersion: SETTINGS_SCHEMA_VERSION,
  interfaceStyle: { ...DEFAULT_INTERFACE_STYLE },
  keybinds: { ...DEFAULT_KEYBINDS },
  padBinds: { ...DEFAULT_PAD_BINDS },
  pad: { ...DEFAULT_PAD_OPTIONS },
  seatProfiles: {},
  cursor: { ...DEFAULT_CURSOR_OPTIONS },
  lowLifePulse: true,
  afflictionOverlays: 'gentle',
  skillArtwork: true,
  statusReadout: 'hover',
  supportReadyHint: false,
  rewardLabelAvoidance: false,
  floatingTextAvoidance: false,
  summedDamageText: DAMAGE_TEXT_CFG.defaultSummed,
  damageEffectLabels: false,
  damageNumberSize: DAMAGE_TEXT_CFG.sizePercent.default,
  damageNumberScope: DAMAGE_TEXT_CFG.defaultScope,
  castSlotHint: false,
  castMovementHint: false,
  castNameHint: false,
  castValues: false,
  ultimateTitles: true,
  firstStepsText: true,
  crowdedMeters: false,
  statusFalter: true,
  invertMove: false,
  gearPickup: 'vacuum',
  castTelegraphs: true,
  speechTyping: true,
  memoryReveal: MEMORY_REVEAL_CFG.defaultMode,
  memoryPreview: MEMORY_REVEAL_CFG.autoplayPreview,
  npcShopVisits: [],
  hoverNameplates: 'named',
  targetFocus: 'brief',
  enemyRankStyle: DEFAULT_ENEMY_RANK,
  aimTick: { ...DEFAULT_AIM_TICK },
  poolBars: 'smart',
  resumeSpawn: WORLDSTATE_CFG.resume,
  improvisedStrike: true,
  mapLabels: MAP_CFG.labelMode,
  mapWash: MAP_CFG.wash.default,
  mapChart: MAP_CFG.chart,
  uiScale: UI_SCALE_CFG.default,
  tooltipDetail: 'compact',
  inspectionAlways: false,
  destinationLabels: 'near',
  escapeCloses: ESCAPE_CFG.default,
  treePrompt: false,
  passiveTreeFullWindow: false,
  cameraMode: CAMERA_CFG.default,
  skillCameraSmooth: CAMERA_CFG.lockRelease.defaultSmooth,
  renderScale: 'auto',
  veilDarkness: 1,
  noticeSec: NOTICE_CFG.defaultSec,
  noticeAnchor: NOTICE_CFG.anchorDefault,
  noticeChannels: {},
  floatKinds: {},
  pickupFeed: true,
  pickupSymbolsOnly: false,
  pickupFeedSec: PICKUP_FEED_CFG.defaultSec,
  layout: { ...DEFAULT_UI_LAYOUT, seats: {}, locked: {} },
  menuBar: { anchor: MENU_CFG.anchorDefault, dock: MENU_CFG.dockDefault },
  portalButton: { anchor: PORTAL_BUTTON_CFG.anchorDefault, visibility: PORTAL_BUTTON_CFG.visibilityDefault },
  confirmMemorySale: true,
});

export const serializeSettings = (s: Settings): SettingsSave => ({
  interfaceStyle: normalizeInterfaceStyle(s.interfaceStyle),
  schemaVersion: s.schemaVersion,
  keybinds: { ...s.keybinds },
  padBinds: { ...s.padBinds },
  pad: { ...s.pad },
  seatProfiles: serializeSeatProfiles(s.seatProfiles),
  cursor: { ...s.cursor },
  lowLifePulse: s.lowLifePulse,
  afflictionOverlays: s.afflictionOverlays,
  skillArtwork: s.skillArtwork,
  statusReadout: s.statusReadout,
  statusReadoutVersion: 2,
  supportReadyHint: s.supportReadyHint,
  rewardLabelAvoidance: s.rewardLabelAvoidance,
  floatingTextAvoidance: s.floatingTextAvoidance,
  summedDamageText: s.summedDamageText,
  damageEffectLabels: s.damageEffectLabels,
  damageNumberSize: s.damageNumberSize,
  damageNumberScope: s.damageNumberScope,
  castSlotHint: s.castSlotHint,
  castMovementHint: s.castMovementHint,
  castNameHint: s.castNameHint,
  castValues: s.castValues,
  ultimateNames: s.ultimateTitles,
  firstStepsText: s.firstStepsText,
  crowdedMeters: s.crowdedMeters,
  statusFalter: s.statusFalter,
  invertMove: s.invertMove,
  gearPickup: s.gearPickup,
  castTelegraphs: s.castTelegraphs,
  speechTyping: s.speechTyping,
  memoryReveal: s.memoryReveal,
  memoryPreview: s.memoryPreview,
  npcShopVisits: [...s.npcShopVisits],
  hoverNameplates: s.hoverNameplates,
  targetFocus: s.targetFocus,
  enemyRankStyle: s.enemyRankStyle,
  aimTick: { ...s.aimTick },
  poolBars: s.poolBars,
  resumeSpawn: s.resumeSpawn,
  improvisedStrike: s.improvisedStrike,
  mapLabels: s.mapLabels,
  mapWash: s.mapWash,
  mapChart: s.mapChart,
  uiScale: s.uiScale,
  tooltipDetail: s.tooltipDetail,
  inspectionAlways: s.inspectionAlways,
  destinationLabels: s.destinationLabels,
  escapeCloses: s.escapeCloses,
  treePrompt: s.treePrompt,
  passiveTreeFullWindow: s.passiveTreeFullWindow,
  cameraMode: s.cameraMode,
  skillCameraSmooth: s.skillCameraSmooth,
  renderScale: s.renderScale,
  veilDarkness: s.veilDarkness,
  noticeSec: s.noticeSec,
  noticeAnchor: s.noticeAnchor,
  noticeChannels: { ...s.noticeChannels },
  floatKinds: { ...s.floatKinds },
  pickupFeed: s.pickupFeed,
  pickupSymbolsOnly: s.pickupSymbolsOnly,
  pickupFeedSec: s.pickupFeedSec,
  layout: { movable: s.layout.movable, seats: { ...s.layout.seats }, locked: { ...s.layout.locked } },
  menuBar: { ...s.menuBar },
  portalButton: { ...s.portalButton },
  confirmMemorySale: s.confirmMemorySale,
});

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Keep only honest boolean overrides — a hand-edited save can't smuggle
 *  functions or truthy junk into a sparse toggle record. */
const boolRecord = (r: Record<string, unknown> | undefined): Record<string, boolean> => {
  const out: Record<string, boolean> = {};
  if (r && typeof r === 'object') {
    for (const [k, v] of Object.entries(r)) if (typeof v === 'boolean') out[k] = v;
  }
  return out;
};

/** Keep only honest seats — finite viewport fractions inside a generous
 *  window (a hand-edited save can't park a panel a mile off-screen; THE
 *  KEEP re-clamps on show regardless). */
const seatRecord = (r: Record<string, unknown> | undefined): Record<string, { fx: number; fy: number }> => {
  const out: Record<string, { fx: number; fy: number }> = {};
  if (r && typeof r === 'object') {
    for (const [k, v] of Object.entries(r)) {
      const seat = v as { fx?: unknown; fy?: unknown } | null;
      if (seat && typeof seat.fx === 'number' && typeof seat.fy === 'number'
        && Number.isFinite(seat.fx) && Number.isFinite(seat.fy)) {
        out[k] = { fx: clamp(seat.fx, -0.5, 1.5), fy: clamp(seat.fy, -0.5, 1.5) };
      }
    }
  }
  return out;
};

/** null ⇒ schema mismatch → caller wipes. Unknown/partial keybinds fall back
 *  to the default per-action, so a partial save still yields a complete map.
 *  The pad fields are ADDITIVE (older saves simply lack them) — they fill
 *  from defaults, and the numeric options re-clamp on load so a hand-edited
 *  save can't smuggle in a 0 deadzone or a 10⁶-px pointer. */
export function deserializeSettings(s: SettingsSave): Settings | null {
  if (!s || s.schemaVersion !== SETTINGS_SCHEMA_VERSION) return null;
  const keybinds = { ...DEFAULT_KEYBINDS };
  for (const a of ACTION_IDS) if (typeof s.keybinds?.[a] === 'string') keybinds[a] = s.keybinds[a];
  if (s.keybinds?.inspectTooltips === undefined && ACTION_IDS.some(a => a !== 'inspectTooltips' && keybinds[a] === keybinds.inspectTooltips)) {
    keybinds.inspectTooltips = ''; // An older player's explicit binding keeps its key.
  }
  const padBinds = { ...DEFAULT_PAD_BINDS };
  for (const a of PAD_ACTION_IDS) {
    if (typeof s.padBinds?.[a] === 'string') padBinds[a] = s.padBinds[a];
  }
  const d = DEFAULT_PAD_OPTIONS;
  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION, keybinds, padBinds,
    pad: {
      deadzone: clamp(s.pad?.deadzone ?? d.deadzone, 0.02, 0.6),
      aimRadius: clamp(s.pad?.aimRadius ?? d.aimRadius, 100, 1200),
      pointerSpeed: clamp(s.pad?.pointerSpeed ?? d.pointerSpeed, 200, 3000),
      swapSticks: !!(s.pad?.swapSticks ?? d.swapSticks),
      aimAssist: clamp(s.pad?.aimAssist ?? d.aimAssist, 0, 1),
      aimSensitivity: clamp(s.pad?.aimSensitivity ?? d.aimSensitivity, 0, 1),
      assistMode: AIM_ASSIST_MODES.some(m => m.id === s.pad?.assistMode)
        ? s.pad!.assistMode! : d.assistMode,
    },
    seatProfiles: deserializeSeatProfiles(s.seatProfiles),
    // Cursor identity: unknown styles (a removed mod entry) fall back to the
    // default; the color takes any CSS-safe #rrggbb, else the default tint.
    cursor: normalizeCursorOptions(s.cursor),
    lowLifePulse: s.lowLifePulse ?? true,
    afflictionOverlays: s.afflictionOverlays === 'off' || s.afflictionOverlays === 'still' ? s.afflictionOverlays : 'gentle',
    skillArtwork: s.skillArtwork !== false,
    statusReadout: s.statusReadout === 'corner' || s.statusReadout === 'off' ? s.statusReadout
      : s.statusReadoutVersion === 2 && s.statusReadout === 'focus' ? 'focus' : 'hover',
    supportReadyHint: s.supportReadyHint === true,
    rewardLabelAvoidance: s.rewardLabelAvoidance === true,
    floatingTextAvoidance: s.floatingTextAvoidance === true,
    damageEffectLabels: s.damageEffectLabels === true,
    damageNumberSize: damageSizePercent(s.damageNumberSize),
    damageNumberScope: sanitizeDamageScope(s.damageNumberScope),
    summedDamageText: typeof s.summedDamageText === 'boolean' ? s.summedDamageText : DAMAGE_TEXT_CFG.defaultSummed,
    castSlotHint: s.castSlotHint === true,
    castMovementHint: s.castMovementHint === true,
    castNameHint: s.castNameHint === true,
    castValues: s.castValues === true,
    ultimateTitles: s.ultimateNames !== false,
    firstStepsText: s.firstStepsText !== false,
    crowdedMeters: s.crowdedMeters === true,
    statusFalter: s.statusFalter ?? true,
    invertMove: s.invertMove ?? false,
    gearPickup: s.gearPickup === 'key' ? 'key' : 'vacuum',
    castTelegraphs: s.castTelegraphs ?? true,
    speechTyping: s.speechTyping ?? true,
    memoryReveal: s.memoryReveal === 'instant' || s.memoryReveal === 'cinematic' ? s.memoryReveal : MEMORY_REVEAL_CFG.defaultMode,
    memoryPreview: typeof s.memoryPreview === 'boolean' ? s.memoryPreview : MEMORY_REVEAL_CFG.autoplayPreview,
    interfaceStyle: normalizeInterfaceStyle(s.interfaceStyle),
    npcShopVisits: Array.isArray(s.npcShopVisits) ? [...new Set(s.npcShopVisits.filter((v): v is string => typeof v === 'string'))] : [],
    // Unknown values (and pre-dial saves) fall back to the classic read —
    // the additive-field law: no schema bump, older saves simply lack it.
    hoverNameplates: s.hoverNameplates === 'all' ? 'all' : 'named',
    targetFocus: s.targetFocus === 'persistent' ? 'persistent' : 'brief',
    enemyRankStyle: enemyRankStyle(s.enemyRankStyle),
    // Tick identity: unknown styles (a removed entry) fall back; the alpha
    // re-clamps so a hand-edited save can't smuggle a 500% tick.
    aimTick: {
      style: AIM_TICK_STYLES[s.aimTick?.style ?? ''] ? s.aimTick!.style! : DEFAULT_AIM_TICK.style,
      alpha: clamp(s.aimTick?.alpha ?? DEFAULT_AIM_TICK.alpha, 0, 1),
    },
    // Unknown values (a renamed mode) fall back to the default methodology.
    poolBars: s.poolBars === 'always' || s.poolBars === 'recent' ? s.poolBars : 'smart',
    // Unknown values fall back to the engine default (WORLDSTATE_CFG.resume).
    resumeSpawn: s.resumeSpawn === 'town' || s.resumeSpawn === 'exact' ? s.resumeSpawn : WORLDSTATE_CFG.resume,
    improvisedStrike: s.improvisedStrike ?? true,
    // Unknown values (a renamed mode) fall back to the registry default.
    mapLabels: MAP_LABEL_MODES.some(m => m.id === s.mapLabels) ? s.mapLabels! : MAP_CFG.labelMode,
    // Re-clamped into the wash rails (a hand-edited save can't blind the map).
    mapWash: clamp(s.mapWash ?? MAP_CFG.wash.default, MAP_CFG.wash.min, MAP_CFG.wash.max),
    mapChart: MAP_CHART_MODES.some(m => m.id === s.mapChart) ? (s.mapChart as MapChartMode) : MAP_CFG.chart,
    // Re-clamped into the fabric's rails, like every numeric option.
    uiScale: clamp(s.uiScale ?? UI_SCALE_CFG.default, UI_SCALE_CFG.min, UI_SCALE_CFG.max),
    tooltipDetail: s.tooltipDetail === 'full' ? 'full' : 'compact',
    inspectionAlways: s.inspectionAlways === true,
    destinationLabels: s.destinationLabels === 'always' ? 'always' : 'near',
    // Unknown values (a renamed mode, a pre-dial save) fall back to the registry default.
    escapeCloses: ESCAPE_MODES.some(m => m.id === s.escapeCloses) ? s.escapeCloses! : ESCAPE_CFG.default,
    // The chooser popup is opt-in: a pre-dial save reads OFF (the shown tells stand regardless).
    treePrompt: s.treePrompt === true,
    passiveTreeFullWindow: s.passiveTreeFullWindow === true,
    // Unknown values (a renamed mode, a pre-dial save) fall back to the
    // registry default — currently the hero-locked frame.
    cameraMode: CAMERA_MODES.some(m => m.id === s.cameraMode) ? s.cameraMode! : CAMERA_CFG.default,
    skillCameraSmooth: typeof s.skillCameraSmooth === 'boolean' ? s.skillCameraSmooth : CAMERA_CFG.lockRelease.defaultSmooth,
    // 'auto' passes whole; numbers re-clamp into the fabric's rails; anything
    // else (a pre-dial save) falls back to the governor.
    renderScale: s.renderScale === 'auto' ? 'auto'
      : typeof s.renderScale === 'number'
        ? clamp(s.renderScale, RENDER_SCALE_CFG.min, RENDER_SCALE_CFG.max) : 'auto',
    // Re-clamped like every numeric option (0 = veil lifted, 1 = authored).
    veilDarkness: clamp(s.veilDarkness ?? 1, 0, 1),
    // THE INFO STREAM: durations re-clamp into the fabric's rails; an unknown
    // anchor (a renamed row) falls back to the registry default; the sparse
    // toggle records keep only honest booleans (missing ids read registry
    // defaults live, so new channels/kinds need no save migration).
    noticeSec: clamp(s.noticeSec ?? NOTICE_CFG.defaultSec, NOTICE_CFG.secMin, NOTICE_CFG.secMax),
    noticeAnchor: NOTICE_ANCHORS.some(a => a.id === s.noticeAnchor)
      ? s.noticeAnchor! : NOTICE_CFG.anchorDefault,
    noticeChannels: boolRecord(s.noticeChannels),
    floatKinds: boolRecord(s.floatKinds),
    pickupFeed: s.pickupFeed ?? true,
    pickupSymbolsOnly: s.pickupSymbolsOnly === true,
    pickupFeedSec: clamp(s.pickupFeedSec ?? PICKUP_FEED_CFG.defaultSec,
      PICKUP_FEED_CFG.secMin, PICKUP_FEED_CFG.secMax),
    // THE UI LAYOUT (additive): the opt-in defaults OFF; seats keep only
    // finite fractions; locks keep only honest booleans.
    layout: {
      movable: !!(s.layout?.movable ?? DEFAULT_UI_LAYOUT.movable),
      seats: seatRecord(s.layout?.seats),
      locked: boolRecord(s.layout?.locked),
    },
    // THE MENU BAR (additive): an unknown anchor (a renamed row) falls back
    // to the registry default; the dock keeps only an honest boolean.
    menuBar: {
      anchor: MENU_ANCHORS.some(a => a.id === s.menuBar?.anchor) ? s.menuBar!.anchor as MenuAnchorId : MENU_CFG.anchorDefault,
      dock: typeof s.menuBar?.dock === 'boolean' ? s.menuBar.dock : MENU_CFG.dockDefault,
    },
    // THE SALE PROMPT (additive): a pre-dial save reads ON — the guard is
    // the default, the opt-out is the player's own click.
    confirmMemorySale: s.confirmMemorySale ?? true,
    // THE TOWN PORTAL BUTTON (additive): an unknown anchor (a renamed row,
    // a pre-dial save) falls back to the registry default.
    portalButton: {
      anchor: PORTAL_ANCHORS.some(a => a.id === s.portalButton?.anchor) ? s.portalButton!.anchor as PortalAnchorId : PORTAL_BUTTON_CFG.anchorDefault,
      visibility: PORTAL_VISIBILITY.some(v => v.id === s.portalButton?.visibility) ? s.portalButton!.visibility as PortalVisibilityId : PORTAL_BUTTON_CFG.visibilityDefault,
    },
  };
}

const SEAT_PROFILE_IDS: readonly SeatProfileId[] = ['p1', 'p2', 'p3', 'p4'];

function serializeSeatProfiles(map: SeatProfilesMap | undefined): Record<string, SeatPadProfile> | undefined {
  if (!map) return undefined;
  const out: Record<string, SeatPadProfile> = {};
  let count = 0;
  for (const id of SEAT_PROFILE_IDS) {
    const p = map[id];
    if (!p) continue;
    const row: SeatPadProfile = {};
    if (p.padBinds && Object.keys(p.padBinds).length) row.padBinds = { ...p.padBinds };
    if (p.pad && Object.keys(p.pad).length) row.pad = { ...p.pad };
    if (typeof p.invertMove === 'boolean') row.invertMove = p.invertMove;
    if (typeof p.improvisedStrike === 'boolean') row.improvisedStrike = p.improvisedStrike;
    if (Object.keys(row).length) { out[id] = row; count++; }
  }
  return count > 0 ? out : undefined;
}

function deserializeSeatProfiles(raw: Record<string, SeatPadProfile | undefined> | undefined): SeatProfilesMap {
  const out: SeatProfilesMap = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const id of SEAT_PROFILE_IDS) {
    const p = raw[id];
    if (!p || typeof p !== 'object') continue;
    const row: SeatPadProfile = {};
    if (p.padBinds && typeof p.padBinds === 'object') {
      const binds: Partial<Record<PadActionId, string>> = {};
      for (const a of PAD_ACTION_IDS) {
        if (typeof p.padBinds[a] === 'string') binds[a] = p.padBinds[a];
      }
      if (Object.keys(binds).length) row.padBinds = binds;
    }
    if (p.pad && typeof p.pad === 'object') {
      const po: Partial<PadOptions> = {};
      if (typeof p.pad.deadzone === 'number') po.deadzone = clamp(p.pad.deadzone, 0.02, 0.6);
      if (typeof p.pad.aimRadius === 'number') po.aimRadius = clamp(p.pad.aimRadius, 100, 1200);
      if (typeof p.pad.pointerSpeed === 'number') po.pointerSpeed = clamp(p.pad.pointerSpeed, 200, 3000);
      if (typeof p.pad.swapSticks === 'boolean') po.swapSticks = p.pad.swapSticks;
      if (typeof p.pad.aimAssist === 'number') po.aimAssist = clamp(p.pad.aimAssist, 0, 1);
      if (typeof p.pad.aimSensitivity === 'number') po.aimSensitivity = clamp(p.pad.aimSensitivity, 0, 1);
      if (AIM_ASSIST_MODES.some(m => m.id === p.pad?.assistMode)) po.assistMode = p.pad.assistMode;
      if (Object.keys(po).length) row.pad = po;
    }
    if (typeof p.invertMove === 'boolean') row.invertMove = p.invertMove;
    if (typeof p.improvisedStrike === 'boolean') row.improvisedStrike = p.improvisedStrike;
    if (Object.keys(row).length) out[id] = row;
  }
  return out;
}

export function ensureSeatProfile(s: Settings, id: SeatProfileId): SeatPadProfile {
  return (s.seatProfiles[id] ??= {});
}

export function resolveSeatPadBinds(s: Settings, id?: SeatProfileId): Record<PadActionId, string> {
  const over = id ? s.seatProfiles[id]?.padBinds : undefined;
  if (!over) return s.padBinds;
  return { ...s.padBinds, ...over } as Record<PadActionId, string>;
}

export function resolveSeatPadOptions(s: Settings, id?: SeatProfileId): PadOptions {
  const over = id ? s.seatProfiles[id]?.pad : undefined;
  if (!over) return s.pad;
  return { ...s.pad, ...over };
}

export function resolveSeatPadTuning(s: Settings, id?: SeatProfileId): PadTuning {
  const sp = resolveSeatPadOptions(s, id);
  return {
    deadzone: sp.deadzone,
    stickCurve: PAD_CFG.stickCurve,
    aimCurve: PAD_CFG.aimCurve.relaxed
      + (PAD_CFG.aimCurve.twitchy - PAD_CFG.aimCurve.relaxed) * sp.aimSensitivity,
    triggerThreshold: PAD_CFG.triggerThreshold,
    aimMinRadius: PAD_CFG.aim.minRadius,
    aimMaxRadius: sp.aimRadius,
    pointerSpeed: sp.pointerSpeed,
    swapSticks: sp.swapSticks,
  };
}

export function resolveSeatInvertMove(s: Settings, id?: SeatProfileId): boolean {
  const v = id ? s.seatProfiles[id]?.invertMove : undefined;
  return typeof v === 'boolean' ? v : s.invertMove;
}

export function resolveSeatImprovisedStrike(s: Settings, id?: SeatProfileId): boolean {
  const v = id ? s.seatProfiles[id]?.improvisedStrike : undefined;
  return typeof v === 'boolean' ? v : s.improvisedStrike;
}
