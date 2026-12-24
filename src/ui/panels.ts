import type { SaveExitDestination } from './exitMenu';
import type { SceneCardSpec } from '../data/scenes';
import { newCodexState } from './codex';
import { configureSkillArtwork } from '../render/skillIcons';
import { passiveTreeRoutes, highlightPassiveRoutes } from './passiveTreeRoutes';
import { TreeViewportStage } from './treeViewportStage';
import { MemoryReveal } from './memoryReveal';
import { StorageMotion } from './storageMotion';
import { decorateInventoryPanel } from './interfaceStyle';
import { BUILD_PANEL_CFG, buildPanelSeat, buildRibbonSeat } from './buildPanels';
import { InventoryEntrance, openPackFilm } from './inventoryEntrance';
import { BagSearch } from './bagSearch';
import { ArtsEngraving } from './artsEngraving';
import { openArtsFilm } from './artsEntrance';
import { openCharacterFilm } from './characterEntrance';
import { openPassiveFilm } from './passiveEntrance';
import { BranchVeil } from './branchVeil';
import { ServiceWorkspace } from './serviceWorkspace';
import { MemoryRecallBatch } from './memoryRecall';
import { RecallMotion } from './recallMotion';
import type { DialogueUI } from './dialogue';
import { DIALOGUE_CFG } from '../data/dialogue';
import { showWaypointBlock } from './waypointBlock';
import { DEV } from '../config';
import { attributeRequirementText, type AttributeId } from '../engine/stats';
import type { SkillInstance, SupportInstance } from '../engine/skills';
import type { SupportRolled } from '../engine/supportbase';
import type { ItemInstance } from '../engine/items';
import type { MemoryKind } from '../engine/memories';
import { ContainerPane } from './containerPane';
import { InventoryPages, type InventoryPage, type InventoryPageRequest } from './inventoryPages';
import { CONTAINER_DEFS } from '../data/containers';
import type { BagSortDir } from '../engine/bagsort';
import { replaceAbilityPanelHtml, prewarmAbilityIconStyle } from '../render/abilityArtwork';
import { PortalButton } from './portalbutton';
import { ItemHoldController, type ItemHoldTarget } from './itemhold';
import { InlayMotion } from './inlayMotion';
import { CounterMotion } from './counterMotion';
import { MerchantMotion } from './merchantMotion';
import type { MerchantBlock } from '../engine/merchantBlock';
import { HomecomingMotion } from './homecomingMotion';
import { OathMotion } from './oathMotion';
import { StarBlockMotion } from './starBlockMotion';
import { InscriptionMotion } from './inscriptionMotion';
import { BranchMotion } from './branchMotion';
import { ForgeMotion } from './forgeMotion';
import { QuayMotion } from './quayMotion';
import { PledgeMotion } from './pledgeMotion';
import { SlateMotion } from './slateMotion';
import { CargoMotion } from './cargoMotion';
import { SalvageMotion } from './salvageMotion';
import { WorkshopMotion } from './workshopMotion';
import { FontRiteMotion } from './fontRiteMotion';
import type { WorkshopBlock, WorkshopCue } from '../engine/workshop';
import { WorkshopBlockMotion } from './workshopBlockMotion';
import type { MemoryBlock } from '../engine/memoryBlock';
import { MemoryBlockMotion } from './memoryBlockMotion';
import { clearInspection, InspectableTooltips, type InspectionReader } from './inspectableTooltips';
import { skillReferenceCard } from './skillReferenceCard';
import { contextualMechanicCard } from './contextualMechanicCard';
import { mechanicTooltip } from './mechanicReference';
import { inspectionGestureHeld } from './inspectionMode';
import type { OptionsTab } from './optionsNavigation';
import type { AbilityCost, EssenceCost } from '../data/essences';
import { spectreAttunable } from '../data/bestiary';
import { dndCancel, dndCarried, dndSwallowClick, registerDragSource, registerDropTarget, type DragPayload } from './dnd';
import { isPadPointerId } from './padpointer';
import { uiScaleNow } from './uiScale';
import { bindFolioKeys, FolioCore, FolioStrip, FOLIO_SHELVED_CLASS, installFolioStyles, type FolioLeafSpec } from './folio';
import type { TownSiteId } from '../data/townBuild';
import type { SuiteStation } from '../data/suites';
import { MONSTERS, type MonsterDef } from '../data/monsters';
import type { Actor } from '../engine/actor';
import type { SkillPreview } from '../engine/skillPreview';
import { SheetSkillInspector } from './sheetSkillDrawer';
import { installUiPressGuard, uiPressHeld } from './uiPressGuard';
import type { ClassDef } from '../data/classes';
import { PASSIVE_NODES, type PassiveNode } from '../data/passives';
import { rotatedPassiveAdjacency, type StarRingRotations } from '../data/passiveRingRotation';
import { PassiveAstrolabe, type AstrolabeMountSlice } from './passiveAstrolabe';
import { MAIN_REALM } from '../data/passiveRealms';
import { collectMarkers } from '../world/mapMarkers';
import type { BearingTarget } from './mapBearings';
import type { Seat, World } from '../engine/world';
import { COUCH_CFG } from '../data/couch';
import type { Account } from '../meta/account';
import { ownedUnlockById } from '../meta/unlocks';
import { MenuBar, type CssRect, type MenuVerb } from './menubar';
import { WaystarMotion } from './waystarMotion';
import '../data/menu';
import type { Settings } from '../meta/settings';
import type { CharacterSave } from '../meta/character';
import type { SaveImportPlan } from '../meta/portage';
import { DEFAULT_MODE_ID, type RosterEntry } from '../meta/modes';
import type { ZoneDef } from '../data/zones';
import { esc } from './dom';
import { PanelSurfaceRegistry } from './panelRegistry';
import type { DeathRecap } from '../engine/deathRecap';
import { panelCloseHtml } from './panelClose';
import { bindTooltips, configureTooltipDetail, installTooltipHints, hideTooltip, tooltipSource, tooltipSweep, TIP_CFG, type TooltipContent } from './tooltip';
import { VENDORS } from '../data/vendors';
import { attachPanelMove, configurePanelLayout, panelLayoutSync, panelMoved, panelMoveEpoch, panelMoveReset, panelMoveTo, panelSeatOf, persistPanelSeat } from './panelmove';
import { escapeModeOf } from './escapeConfig';
import { atlasChartReset, setAtlasReadyListener, type AtlasChartInput } from './atlasPaint';
import { AtlasInputCache } from './atlasInputCache';
import { DIALOGUE_AVAILABLE, DIALOGUE_UNAVAILABLE, EMPTY_OBSTRUCTION_RECTS, TREE_REACH_PX, SALVAGE_STATION, BAG_CELL_PX, type RunReckoning, type SkillTreePane, type SalvageModeView, type BagLanding, type PassiveRouteView } from './panels/sharedFormatters';
import * as sharedFormatters from './panels/sharedFormatters';
import * as tooltipBuilders from './panels/tooltipBuilders';
import * as charSheetPanel from './panels/charSheetPanel';
import * as inventoryBagPanel from './panels/inventoryBagPanel';
import * as artsGrimoirePanel from './panels/artsGrimoirePanel';
import * as passiveTreePanel from './panels/passiveTreePanel';
import * as skillTreePanel from './panels/skillTreePanel';
import * as craftingStationsPanel from './panels/craftingStationsPanel';
import * as townParleyPanels from './panels/townParleyPanels';
import * as bountyBoardPanel from './panels/bountyBoardPanel';
import * as worldMapPanel from './panels/worldMapPanel';
import * as accountVaultPanel from './panels/accountVaultPanel';
import * as runFlowPanels from './panels/runFlowPanels';
export { type RunReckoning, meetsRequirements, tierMapTell, tierMapTint } from './panels/sharedFormatters';

export class UI {
  portalButton: PortalButton;
  classSelect = document.getElementById('class-select')!;
  charSheet = document.getElementById('char-sheet')!;
  inventory = document.getElementById('inventory')!;
  buildPanel = document.getElementById('skills-panel')!;
  artsStateByMeta = new WeakMap<Seat['meta'], { expanded: Set<string>; seen: Set<string>; selected?: string }>();
  artsFlashSkillId: string | null = null;
  paintedArtId?: string;
  readonly artsEngraving = new ArtsEngraving(this.buildPanel);
  hoveredBagSupportUid: number | null = null;
  lastHoveredBagTileUid: number | null = null;
  appliedArtsMaskKey = '';
  artsMarqueeRaf = 0;
  artsResizeObserver?: ResizeObserver;
  readonly artHeadlineMemo = new WeakMap<SkillPreview, { lvl: number; html: string }>();
  readonly bagIndexCache = new WeakMap<Seat['meta'], {
    len: number;
    firstUid: number;
    lastUid: number;
    byUid: Map<number, number>;
  }>();
  artsSupportCache: {
    world: World;
    stamp: string;
    crewByInst: WeakMap<SkillInstance, ReturnType<World['summonCrewSkills']>>;
    compatHtmlByKey: Map<string, string>;
    bagSlotFitByKey: Map<string, boolean>;
    bagArtFitByKey: Map<string, Map<string, boolean>>;
  } | null = null;
  fastBagItem(m: Seat['meta'], uid: number): ItemInstance | undefined {
    return inventoryBagPanel.fastBagItem.call(this, m, uid);
  }
  supportCutKey(def: SupportInstance['def'], rolled: SupportRolled | undefined): string {
    return artsGrimoirePanel.supportCutKey.call(this, def, rolled);
  }
  artsLoadoutStamp(world: World, seat: Seat): string {
    return artsGrimoirePanel.artsLoadoutStamp.call(this, world, seat);
  }
  cachedSummonCrew(world: World, seat: Seat, inst: SkillInstance): ReturnType<World['summonCrewSkills']> {
    return artsGrimoirePanel.cachedSummonCrew.call(this, world, seat, inst);
  }
  cachedSupportCompatibilityHtml(world: World,
    seat: Seat,
    gem: Pick<SupportInstance, 'def' | 'rolled'>): string {
    return artsGrimoirePanel.cachedSupportCompatibilityHtml.call(this, world, seat, gem);
  }
  canBagSupportSocketAt(world: World, seat: Seat, item: ItemInstance, skillId: string, socketIndex: number): boolean {
    return artsGrimoirePanel.canBagSupportSocketAt.call(this, world, seat, item, skillId, socketIndex);
  }
  passiveTree = document.getElementById('passive-tree')!;
  worldMap = document.getElementById('world-map')!;
  caravanMenu = document.getElementById('caravan-menu')!;
  salvageMenu = document.getElementById('salvage-menu')!;
  fontMenu = document.getElementById('font-menu')!;
  recallMenu = document.getElementById('recall-menu')!;
  oracleMenu = document.getElementById('oracle-menu')!;
  bestiaryMenu = document.getElementById('bestiary-menu')!;
  vendorMenu = document.getElementById('vendor-menu')!;
  boroughMenu = document.getElementById('borough-menu')!;
  bountyMenu = document.getElementById('bounty-menu')!;
  /** THE KINSHIP: which board this panel reads (set at the dwell). */
  bountyBoardId = 'lastlight';
  sailMenu = document.getElementById('sail-menu')!;
  holdMenu = document.getElementById('hold-menu')!;
  vocationMenu = document.getElementById('vocation-menu')!;
  mercMenu = document.getElementById('merc-menu')!;
  deathScreen = document.getElementById('death-screen')!;
  storyCard = document.getElementById('story-card')!;
  /** THE MU CARD (data/mu.ts — the hub between lives): one class's card,
   *  opened by a still linger at an awake apparition. Blocking while up, so
   *  typing a name never also walks the wisp. */
  muCard = document.getElementById('mu-card')!;
  muCardOpen = false;
  accountScreen = document.getElementById('account-screen')!;
  memoryReveal = new MemoryReveal(() => this.getSettings(), () => this.saveSettings());
  frontBannerPreviewId: string | undefined;
  vaultBannerExpanded = false;
  escapeMenu = document.getElementById('escape-menu')!;
  startMenu = document.getElementById('start-menu')!;
  expeditionSetup = document.getElementById('expedition-setup')!;

  /** The resumable character save, if any (set after the async boot load). */
  continueSave: CharacterSave | null = null;
  /** The rolled class roster for the CURRENT new-run offer. Cached so menu
   *  navigation (Vault, Event Weights, Back) doesn't re-roll it; reset only when
   *  a run ends (resetClassRoster, called on death) so each new run deals fresh. */
  /** The dealt hand + locked teasers, cached per offer. `dealtFor` fingerprints
   *  the deal INPUTS (hand size + unlocked-class pool + DISCOVERED set) so
   *  buying a Class Slot OR a Class bundle mid-offer re-deals — including a
   *  purchase whose ownership chain reveals new kin; menu navigation keeps
   *  the hand. `rumors` are the shrouded cards: hints of UNDISCOVERED
   *  classes, dealt into the leftover teaser slots — mystery with a compass,
   *  never a name (the objective web, meta/unlocks.ts). */
  classRoster: {
    picks: ClassDef[];
    teasers: { def: ClassDef; reason: 'slots' | 'class' }[];
    rumors: string[];
    dealtFor: string;
  } | null = null;
  /** The LIFE-CONTRACT selected on the class screen (meta/modes.ts). Sticky
   *  across menu navigation like the class hand; reset with it each new offer. */
  pendingModeId: string = DEFAULT_MODE_ID;
  /** THE OFFERED CONTRACT the open Mu card's vessel stands under (the mode
   *  id engine/scenes.ts muOfferOf read off the seated deal), null for an
   *  ordinary waking. Seeds pendingModeId at the fresh open, gates the
   *  card's contract row through modesSwearableFrom, and lights the header. */
  muOffer: string | null = null;
  /** THE OPENING CHOOSER's picks this offer (classId → base starter →
   *  chosen skill), seeded from the account's remembered picks per class;
   *  reset with the hand each new offer. Resolved against what the account
   *  OWNS at the wake (main.ts startGame → meta/classkit.ts), never here. */
  pendingKitPicks: Record<string, Record<string, string>> = {};
  /** THE NAME typed on the class screen this offer. null = untouched (falls
   *  back to account.namePref); '' = explicitly Nameless. Survives the mode
   *  picker's re-renders; reset with the hand. */
  pendingCharName: string | null = null;
  /** Start-menu callbacks, retained so Vault/Keybinds sub-views can return. */
  startHandlers: {
    onStart: (d: ClassDef, modeId?: string) => void;
    onContinue: (s?: CharacterSave | null) => void;
    onCoop?: () => void;
    onRoster?: (e: RosterEntry) => void;
    /** Why we landed here (a co-op session that ended under the player). Shown
     *  until the menu is next opened without one — the Vault/Options sub-views
     *  return through showStartMenu with no notice, which clears it. */
    notice?: string;
  } | null = null;
  /** START-MENU SUBSCREEN BACK: set while a sub-view (Options, the Immortal
   *  roster) is rendered into the start-menu root — the pane's delegated ✕
   *  glyph walks it, and null doubles as "the menu proper is showing" (so the
   *  async continue-save refresh never yanks a reader out of a subscreen). */
  startMenuBack: (() => void) | null = null;
  /** CLASS-SELECT BACK: armed when the screen is reached from the start menu
   *  (the New Run press), so its ✕ glyph + Back button can return there —
   *  the old one-way door soft-locked a player into starting a run. Null on
   *  the co-op rejoin offers, whose Back would mean abandoning the session. */
  classSelectBack: (() => void) | null = null;
  /** The pending rebind keydown-capture listener (armed when a row is clicked,
   *  before a key is pressed). Tracked so it can be torn down on re-render / any
   *  navigation away — a leaked capture would swallow & silently rebind the next
   *  gameplay keystroke. */
  armedRebind: ((e: KeyboardEvent) => void) | null = null;
  /** Pad-capture bridge, injected by main (panels never touch the device layer):
   *  arm = the NEXT pad button press is swallowed and delivered as a binding
   *  code; disarm = cancel. Same leak discipline as armedRebind — disarmRebind
   *  tears both down on every re-render / navigation. */
  armPadCapture: ((cb: (code: string) => void) => void) | null = null;
  disarmPadCapture: (() => void) | null = null;
  /** Wired by main (same altitude as the capture bridge): has the CONTROLLER
   *  spoken recently? Slot labels and bind hints follow the device of the
   *  moment — pad glyphs while it drives, keyboard keys when the mouse does. */
  getPadActive: (() => boolean) | null = null;

  get charSheetOpen(): boolean { return this.inventoryPages.isOpen('character'); }
  /** The Statistics tab open on the character sheet (persists across
   *  re-renders — a page stays where you left it). */
  charTab = 'offense';
  /** The Options menu's active tab (the character sheet's book-tab idiom —
   *  the panel long outgrew "Customize Keybinds"). */
  optionsTab: OptionsTab = 'gameplay';
  /** SAVE PORTAGE (options → Interface, meta/portage.ts): the transient
   *  status line and the validated import awaiting its overwrite confirm.
   *  Session-local by design — an abandoned confirm simply lapses. */
  savePortNote: string | null = null;
  savePortPending: SaveImportPlan | null = null;
  codexState = newCodexState();
  codexDispose: (() => void) | null = null;

  /** THE VAULT SHELVES (meta/unlocks.ts VAULT_TABS — the store's organization
   *  as data): the active shelf, plus each shelf's remembered scroll — the
   *  store keeps your place per aisle across purchases, flips, and re-opens.
   *  '' = first open this session: land where there is something to buy. */
  vaultTab = '';
  vaultScroll: Record<string, number> = {};
  /** THE RUN CHRONICLE's remembered ordering (personal-leaderboard axis). */
  chronicleSort: 'essence' | 'renown' | 'latest' = 'essence';
  /** THE TREE LENS — the passive tree's live search query (sticky across
   *  refreshes; matches name + description + granted lines, hits glow,
   *  the rest dims). */
  treeSearch = '';
  treeRefundMode = false;
  treeResizeObserver?: ResizeObserver;
  treeResizeRaf = 0;
  observedTreeSvg?: SVGSVGElement;
  treeOpener: HTMLElement | null = null;
  /** Suppresses the trailing synthetic click after a handled pointer press
   *  on an Unlock card (native mice AND the pad pointer both send one) —
   *  the keyboard lane is exactly the clicks arriving with no recent press. */
  investPointerAt = 0;
  investPointerDown = false;
  vaultPressCleanup: (() => void) | null = null;
  /** THE RUMOR FOLD: the rumor wall's open/closed latch (the satchel idiom —
   *  remembered across re-renders, reopens and shelf flips this session). */
  vaultRumorsOpen = true;
  /** "Show unused": list every seated stat on the active tab, base or not
   *  (generated families still surface only once touched — see sheet.ts). */
  charShowAll = false;
  inventoryOpen = false;
  readonly inventoryEntrance = new InventoryEntrance('data-pack-opening', openPackFilm);
  readonly passiveEntrance = new InventoryEntrance('data-passive-opening', openPassiveFilm);
  readonly artsEntrance = new InventoryEntrance('data-arts-opening',
    (panel, signal) => openArtsFilm(panel, this.inventory, signal));
  readonly characterEntrance = new InventoryEntrance('data-character-opening', (panel, lifetime) =>
    openCharacterFilm(panel, PASSIVE_NODES[this.charSheetOwnerSeat().meta.classDef.startNode]?.attributes, lifetime));
  /** Socket materials keep their own dropdown; essence balances stay visible. */
  vestigeSatchelOpen = false;
  /** All development-page lifecycle and ownership live in this registry. */
  readonly inventoryPages = new InventoryPages({
    owner: () => this.panelSeat(this.inventory).id,
    isOpen: () => this.inventoryOpen,
    open: owner => this.openInventory(owner, true),
    close: () => this.closeInventory(),
    assign: (el, owner) => this.panelSeatIds.set(el, owner),
    enroll: page => this.enrollInventoryPage(page),
    changed: () => {
      hideTooltip();
      this.inventoryPages.sync();
      this.folio.sync();
      if (this.inventoryOpen) {
        this.refreshInventory();
      } else {
        this.syncInventoryPages();
        this.refreshSkillTree();
      }
      this.refreshTree();
      this.refreshCharSheet();
      for (const p of this.inventoryPages.entries()) {
        if (this.inventoryPages.isIndependent(p.id) || (this.inventoryPages.isOpen(p.id) && this.folioDrawn(p.el))) {
          p.presented?.(true);
        }
      }
      this.folioStrip.update();
    },
    selected: () => this.folioStrip.update(),
    folio: () => this.folio,
  });
  /** THE CONTAINER FABRIC's face (ui/containerPane.ts): the bag column's
   *  tab strip and every side board's face — the Reliquary first. Reads the
   *  panel live through this host; keeps only which face is showing. */
  readonly storageMotion = new StorageMotion(
    () => this.getWorld(), panel => this.panelSeat(panel === this.oracleMenu ? panel : this.inventory),
    () => this.inventory, panel => this.folioDrawn(panel));

  readonly containerPane = new ContainerPane({
    storage: this.storageMotion,
    world: () => this.getWorld(),
    seat: () => this.panelSeat(this.inventory),
    pages: this.inventoryPages,
    refresh: () => { this.refreshInventory(); this.refreshCharSheet(); this.refreshOracle(); },
    cellPx: BAG_CELL_PX,
    breaking: () => this.salvageLaneFor(this.inventory) !== null,
    lockGestureText: () => this.lockGestureText(),
    lockHintHtml: () => this.lockHintHtml(),
    closeGlyphHtml: () => this.closeGlyphHtml(),
    bindItemTooltips: (el) => bindTooltips(el, (t, ext) =>
      t.dataset.tip === 'item' ? this.itemTooltip(Number(t.dataset.itemUid), ext, this.panelSeat(this.inventory), null) : null,
    { extend: true }),
    padLock: (ev) => ev.button === 0 && isPadPointerId(ev.pointerId),
    beginLockHold: (ev, uid, pad) => this.beginLockHold(ev, uid, this.panelSeatIds.get(this.inventory), pad),
  });
  get skillsOpen(): boolean { return this.inventoryPages.isOpen('skills'); }
  get skillsPaneOpen(): boolean { return this.skillsOpen; }
  isCharSheetPressHeld(): boolean { return uiPressHeld(this.charSheet); }
  isInventoryPressHeld(): boolean {
    if (uiPressHeld(this.inventory)) return true;
    const pages = this.inventoryPages.entries();
    for (let i = 0; i < pages.length; i++) {
      if (uiPressHeld(pages[i].el)) return true;
    }
    return false;
  }
  charSheetOwnerSeat(): Seat { return this.panelSeat(this.charSheet); }
  learnedSkillChoiceState(): { skill: string; expanded: boolean; body: string; drawn: boolean } {
    return charSheetPanel.learnedSkillChoiceState.call(this);
  }
  refreshSocketReadiness(): void {
    artsGrimoirePanel.refreshSocketReadiness.call(this);
  }
  /** Skill-tree roots keep rendering state; inventoryPages owns their lifecycle. */
  skillTreePanes = new Map<string, SkillTreePane>();
  /** Independently movable windows. Inventory pages inherit the bag's seat. */
  movableRoots: HTMLElement[] = [];
  /** THE MENU BAR (ui/menubar.ts) — built in the constructor, enrolled in
   *  the movable roots, synced per frame by main.ts (menuBarSync). */
  menuBar: MenuBar;
  readonly waystarMotion = new WaystarMotion();
  /** The hero's DRAWN HUD cluster in CSS px (main.ts feeds the renderer's
   *  published rect) — the bar's 'bar' anchor seats beside it. */
  hudCluster?: () => CssRect | null;
  /** THE BOOK MOVES AS ONE (folioLeaf.present): the seat a shelving or
   *  closing front hands to the leaf that takes its place — null seat = the
   *  stylesheet's; cleared on a microtask so only the same synchronous
   *  fronting consumes it. */
  folioHandoff: { el: HTMLElement; seat: { left: number; top: number } | null } | null = null;
  // (The flap's TUTORIAL GLOW carries no UI state of its own — like the
  //  flask bag tiles', it reads LIVE off World.mireilleGiftLesson each
  //  render: glowing while the lesson pends and the drawer is closed,
  //  quiet the moment the lesson advances or latches LIVED. An early idle
  //  browse can't silence a step that hasn't been walked yet.)
  // (THE RESIDENCE, skill-items M1: the inventory's gem tabs retired — loose
  //  gems are 1×1 bag items on the one gear face; invTab died with them.)
  /** The floating CHOICE-NODE popup (appended to body — it must ride above
   *  the SVG and survive nothing: every refresh/pan/close dismisses it). */
  choicePopup: HTMLDivElement | null = null;
  choicePopupDismiss: ((ev: PointerEvent) => void) | null = null;
  /** The passive-tree panel's active REALM TAB (data/passiveRealms.ts). */
  treeRealm: string = MAIN_REALM;
  /** GRAFT bind flow: the lifted graft key awaiting its carrier skill click. */
  liftedGraftKey: string | null = null;
  get treeFullWindow(): boolean { return this.inventoryPages.isIndependent('passives'); }
  get treeOpen(): boolean { return this.treeFullWindow || this.inventoryPages.isOpen('passives'); }
  mapOpen = false;
  caravanOpen = false;
  mercOpen = false;
  salvageOpen = false;
  /** THE BREAKER'S HAMMER (bench break mode): while the salvage tab is up
   *  and this is armed, the BAG is the salvage menu — the break cursor rides
   *  the inventory and clicks there salvage. Re-armed on every bench visit;
   *  the panel's toggle stands it down. */
  benchBreakMode = SALVAGE_STATION.autoArm;
  /** Station view state: which tab, and the craft tab's chosen piece. */
  salvageTab: 'salvage' | 'craft' = 'salvage';
  craftTargetUid: number | null = null;
  oracleOpen = false;
  oracleTargetUid: number | null = null;
  oracleRelicQuery = '';
  relicStashPage = 0;
  /** The Sacrificial Font's recipe screen (skill-mode trees, M1 — §7). */
  fontOpen = false;
  readonly fontRiteMotion = new FontRiteMotion();
  fontTab: 'merge' | 'convert' | 'reset' = 'merge';
  /** THE RECALL (skill-items M2/M3, §3b): the Memory pouches' picker. */
  recallOpen = false;
  recallUid = 0;
  readonly recallBatch = new MemoryRecallBatch();
  readonly recallMotion = new RecallMotion();
  recallWorld: World | null = null;
  recallOwner: Seat | null = null;
  recallRefreshAt = 0;
  recallViewKey = '';
  /** The open pouch's KIND (last seen — outlives the pouch for the spent
   *  panel's header) and, on a Preformed pouch, THE FACET the player has
   *  committed to (a triad's lead attribute id; null until chosen — the
   *  RECALL buttons arm only once it is). */
  recallKind: MemoryKind = 'rough';
  recallFacet: string | null = null;
  /** THE REVEAL rows: dropper id → the grant its row last flipped to. */
  recallReveals = new Map<string, { name: string; color: string; sockets: number; itemUid: number; id: string; kind: string }>();
  /** Found-flash marks: freshly-recalled bag uids → flash-until (ms). */
  memFlash = new Map<number, number>();
  /** The Tracker's book: which leaf is open, and which page is under the thumb. */
  bestiaryOpen = false;
  bestiaryPage = 0;
  bestiarySel: string | null = null;
  vendorOpen = false;
  vendorPages = new Map<string, number>();
  /** The Borough arming panel: which villager the dwell offered. */
  boroughOpen = false;
  boroughFolkId = -1;
  /** The scrap wheel (the SELL lane's armed flag): while ON, the BAG is the
   *  sell menu — the ⚙ cursor rides the counter and the (same-seat)
   *  inventory, and clicks there SELL for Coarse Essence (the Breaker's Eye
   *  baseline on the sell lane). Armed on arrival at an open scrap counter
   *  only if SALVAGE_STATION.autoArm says so (OFF: the toggle arms it);
   *  reset on close — never sticky. */
  scrapMode = false;
  salvageModes = new Map<HTMLElement, SalvageModeView>();
  /** THE STANDING ORDER picker: which counter's pane is open + its filter. */
  vendorCommOpen: string | null = null;
  vendorCommQuery = '';
  /** The vendor screen's live ticker (countdown in place; repaint on restock). */
  readonly salvageMotion = new SalvageMotion();
  readonly workshopMotion = new WorkshopMotion();
  readonly workshopBlockMotion = new WorkshopBlockMotion();
  readonly memoryBlockMotion = new MemoryBlockMotion();
  readonly counterMotion = new CounterMotion();
  readonly merchantMotion = new MerchantMotion();
  readonly homecomingMotion = new HomecomingMotion();
  readonly branchVeil = new BranchVeil();
  readonly oathMotion = new OathMotion();
  readonly branchMotion = new BranchMotion();
  readonly inscriptionMotion = new InscriptionMotion();
  readonly starBlockMotion = new StarBlockMotion();
  readonly forgeMotion = new ForgeMotion();
  readonly quayMotion = new QuayMotion();
  readonly pledgeMotion = new PledgeMotion();
  readonly slateMotion = new SlateMotion();
  readonly cargoMotion = new CargoMotion();
  bountySession = 0;
  vendorTicker: number | null = null;
  vendorTickerRestockAt = 0;
  /** A minigame overlay is running — the panels beneath hold still. */
  minigameActive = false;
  /** THE BOUNTY BOARD's postings panel (docs/design/bounty-board.md M0). */
  bountiesOpen = false;
  /** Its live ticker (countdown in place; repaint when the slate turns). */
  bountyTicker: number | null = null;
  bountyFingerprint = '';
  /** THE TEAR-OFF (BOUNTY_BOARD_CFG.counter.closeOnAccept): the posting the
   *  player just reached for. The board closes the moment the world shows
   *  it IN HAND (synchronous on the host; the next snapshot on a client) —
   *  a refused take (hand full, a struck card) never closes anything. */
  bountyPendingTake: string | null = null;
  /** Tactile Bounty Board layout: normalized [0..1] positions, rotation, and z-order
   *  per `${boardId}:${offerId}`, persisted across refreshes so player-arranged and
   *  tacked (`locked`) postings hold their place on the corkboard. */
  bountyNotePoses = new Map<string, { nx: number; ny: number; rot: number; z: number }>();
  bountyPosesLoaded = false;
  bountyPosesDirty = false;
  bountyPersistTimer = 0;
  bountyUnpinnedZ = 40;
  bountyPinnedZ = 1040;
  bountyGestureActive = false;
  bountyBoardResizeObs: ResizeObserver | null = null;
  bountyResizeRaf = 0;
  bountyTornScraps: { boardId: string; nx: number; ny: number; rot: number }[] = [];
  sailOpen = false;
  holdOpen = false;
  vocationOpen = false;
  /** World-map zoom (1 = fit-all; >1 = zoomed in) + pan offset (user-units from
   *  the fitted centre). Persist across opens; reset via the map's % button. As
   *  the charted map grows and the fixed-size text shrinks, zoom in to read it. */
  mapZoom = 1;
  mapPan = { x: 0, y: 0 };
  /** Which view the world-map panel shows: the map, or the quest journal. */
  mapTab: 'map' | 'quests' = 'map';
  /** Which DIMENSION the map tab shows (surface / underworld / …) — tabs
   *  appear once a run breaches a second dimension (the PoE Acts pattern). */
  mapDimension = 'surface';
  /** Sim layers the user has toggled OFF on the map (by overlay id) — so a
   *  drifting weather front or territory tint can be silenced and never
   *  misread as the biome heat map "changing at random". Session-scoped. */
  mapLayersOff = new Set<string>();
  /** True while the wash-intensity slider is held — the map's auto-refresh
   *  must not rebuild the very element under the pointer mid-drag. */
  mapWashDragging = false;
  /** The fitted map box (set each refreshMap) so the wheel/drag handlers can
   *  recompute the viewBox without a full re-render. */
  mapBox = { minX: 0, minY: 0, w: 1, h: 1 };
  mapBoxDimension: string | null = null;
  /** Cached ocean-wash SVG keyed on the sampled box — the landmass field is
   *  pure per seed, so the O(map-area) sweep only reruns when charting GROWS
   *  the visible box, not on every 0.5s map refresh. */
  oceanCache: { key: string; svg: string } | null = null;
  /** The painted chart's build-tick timer (0 = none pending). */
  chartTimer = 0;
  atlasInputsMemo = new AtlasInputCache<AtlasChartInput>();
  atlasInteractionUntil = 0;
  atlasContext = '';
  atlasWorld: World | null = null;
  /** The last label markup the atlas layer printed (the in-place sync compares). */
  atlasLabelsHtml = '';
  /** The raster keys the atlas layer shows (base / zoom window). */
  atlasShown = { base: '', window: '' };
  /** The side box's last text (the in-place sync compares; a rebuild resets it). */
  asideHtml = '';
  /** The zone the cursor is over (transient) and the zone CLICKED to pin (sticky,
   *  so you can move the cursor away to read a long list). The info box shows the
   *  pinned zone, else the hovered zone, else the zone you stand in. Both reset on
   *  close. They drive ONLY the side box — never a full map re-render. */
  hoveredZone: string | null = null;
  pinnedZone: string | null = null;
  /** True while a map drag-pan is in progress. The map auto-refreshes on a 0.5s
   *  timer (main.ts) to keep sim washes/markers live; that rebuild wholesale-swaps
   *  the SVG, which would kill an in-flight drag (closure drag state dies with the
   *  old node) and misfire the click-to-pin guard. This INSTANCE flag survives the
   *  swap so refreshMap can skip it mid-gesture. */
  mapDragging = false;
  /** Last markup written per live-refreshed panel (setPanelHtml): an UNCHANGED
   *  rebuild is skipped whole — no teardown under the cursor, no tooltip
   *  anchor torn mid-read, no listener re-wiring, no GC churn, twice a second. */
  panelHtml = new WeakMap<Element, string>();
  inventoryRenderOwner?: { world: World; seat: Seat; meta: Seat['meta'] };
  /** THE COUCH LENS (data/couch.ts): per-player panels remember which LOCAL
   *  seat opened them — the refresh renders THAT seat's data and the panel
   *  docks to that seat's flank. No entry = the local hero, and solo play
   *  never writes one that matters (panelSeat falls back to the local seat). */
  panelSeatIds = new Map<HTMLElement, string>();
  /** THE HELD RIGHT-CLICK in flight on a bag tile / worn chip (beginLockHold),
   *  or null. Panel-level, never tile-level: a re-render mid-hold replaces
   *  the tile, and the hold must neither strand nor double-arm. */
  itemHold = new ItemHoldController(pad => {
    if (pad) { dndCancel(); dndSwallowClick(); }
    hideTooltip();
    if (this.inventoryOpen) this.refreshInventory();
    if (this.salvageOpen) this.refreshSalvage();
    if (this.vendorOpen) this.refreshVendor();
  });
  /** THE BAG SORT's last press: the lit glyph and its direction — pressing
   *  the lit mode again flips it. Panel state, never saved (the bag's cells
   *  are the truth; this only says what the NEXT press will do). */
  bagSort: { mode: string; dir: BagSortDir } | null = null;
  /** THE FOLIO (ui/folio.ts): dwell dialogs that would overlap bind into ONE
   *  tabbed book — the first opened holds the front, later ones arrive as
   *  shelved tabs on its thumb index. The core keeps no open flag of its own:
   *  every leaf enrolled below reads the panel's own `xOpen` and closes
   *  through the panel's own close path. One dialog up is byte-identical. */
  readonly folio = new FolioCore(() => performance.now() / 1000);
  readonly folioStrip = new FolioStrip(this.folio, undefined,
    () => `${panelMoveEpoch()}|${this.invLayoutKey}|${uiScaleNow()}|${window.innerWidth}|${window.innerHeight}`);
  readonly folioSurfaces = new Map<HTMLElement, { id: string; isOpen: () => boolean; kind: string }>();
  readonly emptyServices: HTMLElement[] = [];
  conversation: DialogueUI | null = null;
  conversationSpeakerId: number | null = null;
  readonly serviceWorkspace = new ServiceWorkspace({
    services: () => {
      let out: HTMLElement[] | null = null;
      const local = this.getWorld().localSeat;
      for (const [el, row] of this.folioSurfaces) {
        if (row.kind === 'station' && row.isOpen() && this.panelSeat(el) === local) {
          (out ??= []).push(el);
        }
      }
      return out ?? this.emptyServices;
    },
    hudTop: () => this.hudCluster?.()?.y,
  });
  /** True while the couch JOIN overlay is up (main.ts owns the claim scan). */
  couchJoinOpen = false;
  readonly panelSurfaces: PanelSurfaceRegistry;
  /** The escape menu's MAIN view re-renderer, live only while the menu is up
   *  (showEscapeMenu sets it, hideEscapeMenu clears it) — the couch census
   *  watcher re-runs it so the join row enables the moment a second
   *  controller first speaks. */
  escRefresh: (() => void) | null = null;
  /** Re-render the pause menu's MAIN view in place (couch census change).
   *  Subviews are left alone — esc-resume standing in the DOM marks the
   *  main view; options/keybinds replace it and must not be yanked. */
  refreshEscapeCouchRow(): void {
    if (this.escapeMenuOpen && this.escRefresh
      && this.escapeMenu.querySelector('#esc-resume')) this.escRefresh();
  }
  /** Wired by main.ts when a couch session is possible at all — opens the
   *  join flow. Unset (solo build / net client) = no menu row exists. */
  onCouchJoin?: () => void;
  /** Wired beside it: every seated guest leaves (vessels saved first). */
  onCouchLeave?: () => void;
  /** Optional hooks registered by CouchPanelManager (simultaneous 1–4P docked panels). */
  couchPanelBlocking?: (seatId: string) => boolean;
  couchPanelEsc?: (seatId: string) => boolean;
  couchPanelHideAll?: () => void;
  couchPanelRects?: () => { x: number; y: number; w: number; h: number }[];
  /** Passive-tree zoom/pan — same model as the map, so the tree stays legible AND
   *  extensible: the fitted box is the node bounds (auto-fits any layout), and you
   *  zoom/drag to navigate as more nodes are added. Persist across opens. */
  treeZoom = 1;
  treePan = { x: 0, y: 0 };
  treeViewOwner?: string | Seat;
  treeBox = { minX: 0, minY: 0, w: 1000, h: 1000 };
  /** True while the Escape menu / rebind overlay is up — gameplay input pauses. */
  escapeMenuOpen = false;
  // (The book is single-view now; the inventory is too — the old gem tabs
  // retired with THE RESIDENCE: loose gems are bag items, skill-items M1.)
  /** DEV passive-tree editor hook: invoked at the end of every refreshTree so the
   *  editor can re-attach its select/drag/link handlers to the freshly-drawn SVG
   *  (set by mountPassiveEditor when DEV.passiveTreeEditor is on; else unused). */
  onTreeRender?: () => void;
  /** DEV start-menu hook: invoked at the end of every renderStartMenu (the menu
   *  rebuilds its innerHTML per render, so injected entries must re-inject).
   *  Set by mountEntityForge when DEV.entityForge is on; else unused. */
  onStartMenuRender?: () => void;
  /** THE MU REROUTE (data/mu.ts): when armed by the shell, the start menu's
   *  New Run / Begin press goes here instead of the class-select screen —
   *  the virgin lane walks the tutorial, everyone else drifts into Mu. The
   *  legacy screen stays whole beneath it (co-op rejoin still uses it). */
  onBeginRun: (() => void) | null = null;
  /** The shell owns persistence and session teardown for both exit destinations. */
  onSaveExit?: (destination: SaveExitDestination) => void | Promise<void>;
  saveExitPending = false;

  constructor(
    public getWorld: () => World,
    public getAccount: () => Account,
    public saveAccount: () => void,
    public getSettings: () => Settings,
    public saveSettings: () => void,
    /** True when this client is a NETWORK co-op CLIENT (world is a render shell,
     *  not the authority) — gates host-authoritative controls like End Run. */
    public isCoopClient: () => boolean = () => false,
    /** Tear down a co-op session and return to the menu. */
    public onLeaveCoop: () => void = () => { /* default no-op */ },
  ) {
    configureTooltipDetail(() => this.getSettings().tooltipDetail);
    configureSkillArtwork(() => this.getSettings().skillArtwork);
    installTooltipHints();
    new InspectableTooltips(document.body,this.readSkillMechanic);
    setAtlasReadyListener(() => {
      if (!this.mapOpen || this.mapTab !== 'map' || document.hidden) return;
      const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
      if (svg) this.syncAtlas(svg);
    });
    if (typeof ResizeObserver === 'function') {
      const invRo = new ResizeObserver(() => { this.invResizeRev++; });
      invRo.observe(this.inventory);
    }
    document.addEventListener('pointerdown', (e) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('.inventory-page, .build-ribbons')) this.setWorkspaceFront('player');
      else if (e.target.closest('.service-workspace, .npc-dialogue')) this.setWorkspaceFront('npc');
      else {
        const tab = e.target.closest<HTMLElement>('[data-folio-tab]');
        if (tab) {
          const isPlayer = this.inventoryPages.entries().some(p => p.id === tab.dataset.folioTab);
          this.setWorkspaceFront(isPlayer ? 'player' : 'npc');
        }
      }
    }, true);
    this.worldMap.addEventListener('click', (e) => {
      if (!(e.target instanceof Element)) return;
      const wp = e.target.closest<SVGElement>('.wp-node');
      const id=wp?.dataset.wp;
      if(wp && id && this.getWorld().travelToWaypoint(id,block=>showWaypointBlock(this.worldMap,wp,id,block))) this.refreshMap();
    });
    this.portalButton = new PortalButton(this.getWorld, this.getSettings,
      () => this.menuBar.buttonRect(), () => this.menuBar.controls);
    // Tooltips: bound ONCE on the stable panel containers (delegation survives
    // their innerHTML re-renders); content is read from live data each hover.
    bindTooltips(this.charSheet, (el, ext) =>
      el.dataset.tip === 'class' ? this.classTooltip()
        : el.dataset.tip === 'stat' ? this.statTooltip(el.dataset.statId!, ext)
        : el.dataset.tip === 'attr' ? this.attrTooltip(el.dataset.attrId as AttributeId) : null,
    { extend: true });
    // The saved tooltipDetail preference chooses compact or full at reveal.
    // Items offer on-swap comparisons; skills offer a full stat breakdown.
    for (const root of [this.inventory, this.buildPanel]) bindTooltips(root, (el, ext) =>
      el.dataset.tip === 'item' ? this.itemTooltip(Number(el.dataset.itemUid), ext, this.panelSeat(this.inventory), this.salvageLaneFor(this.inventory))
        : el.dataset.tip === 'skill' ? this.skillTooltip(el.dataset.skillId!, ext, this.panelSeat(root))
        : el.dataset.tip === 'skill-threshold' ? this.skillThresholdTooltip(el.dataset.skillId!, Number(el.dataset.threshold))
        : el.dataset.tip === 'socketed-support' ? this.socketedSupportTooltip(el, this.panelSeat(root))
        : el.dataset.tip === 'bag-socketed-support' ? this.bagSocketedSupportTooltip(el, this.panelSeat(root))
        : el.dataset.tip === 'tree-point' ? this.skillTreePointTooltip(el.dataset.skillId!, Number(el.dataset.point), this.panelSeat(root), ext)
        : el.dataset.tip === 'vestige' ? this.vestigeTooltip(el.dataset.vestigeId!) : null,
    { extend: true });
    bindTooltips(this.salvageMenu, (el, ext) => el.dataset.tip === 'item' ? this.itemTooltip(Number(el.dataset.itemUid), ext, this.panelSeat(this.salvageMenu)) : null, { extend: true });
    bindTooltips(this.oracleMenu, (el, ext) => el.dataset.tip === 'item' ? this.itemTooltip(Number(el.dataset.itemUid), ext, this.panelSeat(this.oracleMenu)) : null, { extend: true });
    bindTooltips(this.bountyMenu, (el, ext) => el.dataset.tip === 'item' ? this.itemTooltip(Number(el.dataset.itemUid), ext, this.panelSeat(this.bountyMenu)) : null, { extend: true });
    bindTooltips(this.vendorMenu, (el, ext) =>
      el.dataset.tip === 'item' ? this.vendorWareTooltip(Number(el.dataset.itemUid), ext, el.dataset.vware)
        : el.dataset.tip === 'vgem' ? this.vendorGemTooltip(el.dataset.vgem!, ext)
        : el.dataset.tip === 'gem-overview' ? this.gemOverviewTooltip(el.dataset.gemKind, el.dataset.gemId, this.panelSeat(this.vendorMenu)) : null,
    { extend: true });
    bindTooltips(this.classSelect, (el) => el.dataset.tip === 'cskill' ? this.classSkillTooltip(el.dataset.skillId!)
      : el.dataset.tip === 'attr' ? this.attrTooltip(el.dataset.attrId as AttributeId) : null);
    // THE MU CARD (data/mu.ts) speaks the same chip tongue: its skill chips
    // carry data-tip="cskill" exactly like the class screen's — tooltips are
    // bound PER PANEL ROOT, so the card needs its own delegation row.
    bindTooltips(this.muCard, (el) => el.dataset.tip === 'cskill' ? this.classSkillTooltip(el.dataset.skillId!)
      : el.dataset.tip === 'attr' ? this.attrTooltip(el.dataset.attrId as AttributeId) : null);
    // THE VAULT reads compact — name and price on the card, the kind on the
    // section header above it — and keeps each unlock's full story in the
    // shared tooltip behind a HOVER-INTENT dwell: the wall of text speaks
    // only once the cursor has settled on a card (interest, then detail).
    // Content resolves from the LIVE catalog by id each hover, so purchases
    // and re-renders can never strand stale copy.
    bindTooltips(this.accountScreen, (el) =>
      el.dataset.tip === 'unlock' ? this.unlockTooltip(el.dataset.unlockId!)
        : el.dataset.tip === 'sealedunlock' ? this.sealedUnlockTooltip(el.dataset.unlockId!)
        : el.dataset.tip === 'rumor' ? this.rumorTooltip(Number(el.dataset.rumorI)) : null,
    { delayMs: TIP_CFG.intentMs });
    // Delegation works on SVG descendants too — tree nodes carry data-tip like
    // any DOM row, so mouse AND the pad pointer's synthetic hover both hit it.
    // PROXIMITY: zoomed out, nodes shrink toward pixels — the box anchors to
    // the nearest node within reach of the cursor (sticky, direct hit wins),
    // so reading the tree never demands surgical hovering.
    bindTooltips(this.passiveTree,
      (el, ext) => el.dataset.tip === 'pnode' ? this.passiveNodeTooltip(el.dataset.node!, ext) : null,
      { proximity: { selector: '.tree-node', radiusPx: TREE_REACH_PX, hysteresis: 0.35,
        suspended: () => !!this.passiveTreeDomCache?.astrolabe?.moving }, extend: true,
        onAnchor: el => highlightPassiveRoutes(this.passiveTree,el?.dataset.node) });
    this.passiveTree.addEventListener('pointermove', () => {
      this.passiveTreeDomCache?.astrolabe?.ink.deferWarmOnActivity();
    }, { passive: true });
    this.updateHintBar(); // replace the static index.html placeholder with live binds

    // THE GRIMOIRE BINDING GESTURE (ui/dnd.ts — the drag fabric's first
    // consumer): a MASTERED, attunable bestiary page lifts from its book row
    // (press-drag or click-lift alike) and lands on a Spectre skill's slot in
    // the grimoire strip. The drop routes through requestMeta like every
    // mutation — and the ENGINE gate (World.attuneSpectre, attuneAtBook)
    // decides legality, so the UI never pretends an authority it lacks.
    registerDragSource({
      kind: 'bestiaryForm',
      clickLift: true,
      payload: (defId) => {
        const def = MONSTERS[defId];
        if (!def || !spectreAttunable(this.getAccount(), def)) return null;
        // With no grimoire skill learned there is nowhere to land — refuse
        // the lift so a row click stays a plain page-open.
        if (this.grimoireSkills().length === 0) return null;
        return {
          kind: 'bestiaryForm', arg: defId, label: def.name,
          ghostHtml: `${this.monsterGlyph(def, false)} ${def.name}`,
        };
      },
    });
    registerDropTarget({
      kind: 'spectreSlot',
      accepts: (p, skillId) => p.kind === 'bestiaryForm'
        && this.grimoireSkills().some(inst => inst.def.id === skillId),
      drop: (p, skillId) => {
        this.getWorld().requestMeta({ t: 'attuneSpectre', skillId, formId: p.arg });
        this.refreshBestiary();
        if (this.inventoryOpen) this.refreshInventory();
      },
    });
    this.installGearDnd();
    this.installRackDnd();

    // THE FOLIO's enrollment: one row per dwell dialog (folioLeaf), the
    // strip's sheet, and Tab / Shift+Tab as the keyboard walk of the hero's
    // open book (suppressed only while such a book stands).
    installFolioStyles();
    this.enrollFolioLeaves();
    bindFolioKeys(this.folio, l => !this.treeFullWindow && l.owner() === (this.localSeatId() ?? ''), () => this.folioStrip.update());
    this.passiveTree.addEventListener('keydown', e => {
      if (!this.treeFullWindow || e.key !== 'Tab' || this.choicePopup) return;
      const controls = Array.from(this.passiveTree.querySelectorAll<HTMLElement>('button:enabled,input:enabled,[tabindex="0"]'))
        .filter(el => el.getClientRects().length > 0);
      const end = e.shiftKey ? controls[0] : controls.at(-1);
      if (end && document.activeElement === end) {
        e.preventDefault();
        (e.shiftKey ? controls.at(-1) : controls[0])?.focus();
      }
    });

    // THE MENU BAR (ui/menubar.ts): the host table names how each page
    // opens; the reads hand the fold the account, the world, the hero's
    // seat and the catalog's ownership closure.
    this.menuBar = new MenuBar({
      verbs: this.menuVerbs(),
      reads: () => {
        const w = this.getWorld();
        const account = this.getAccount();
        return { account, world: w, seat: w.localSeat, ownedUnlock: ownedUnlockById(account) };
      },
      settings: () => this.getSettings(),
      padActive: () => this.getPadActive?.() ?? false,
      hudCluster: () => this.hudCluster?.() ?? null,
      couchActive: () => this.getWorld().couchActive(),
    });

    // Independent windows opt into header dragging; development pages
    // inherit Inventory's position through syncInventoryPages.
    this.movableRoots = [this.inventory, this.worldMap,
      this.vendorMenu, this.salvageMenu, this.fontMenu, this.recallMenu, this.oracleMenu,
      this.bestiaryMenu, this.boroughMenu, this.bountyMenu, this.caravanMenu, this.sailMenu,
      this.holdMenu, this.mercMenu, this.vocationMenu, this.menuBar.root];
    for (const el of this.movableRoots) attachPanelMove(el, { onMove: () => this.folioStrip.update() });
    // THE LAYOUT (Settings.layout): the opt-in, the remembered seats and the
    // locks live in settings; the fabric reads them live and saves through
    // the same door every option uses. The per-frame sync rides folioSync.
    configurePanelLayout({ get: () => this.getSettings().layout, save: () => this.saveSettings() });

    // Declarative panel lifecycle registry: one enrollment per surface drives
    // close-glyph delegation, couch seat-action routing, gameplay input
    // blocking, Escape cascades, and speech-bubble obstruction bounds.
    this.panelSurfaces = new PanelSurfaceRegistry([
      { id: 'kitPop', el: () => this.kitPop?.el ?? null, isOpen: () => this.kitPop !== null,
        close: () => this.closeKitPopover(), ownership: 'global', escPopup: true },
      { id: 'choicePopup', el: () => this.choicePopup, isOpen: () => this.choicePopup !== null,
        close: () => this.closeChoicePopup(), ownership: 'global', escPopup: true },
      { id: 'treePopup', el: () => this.treePopup, isOpen: () => this.treePopup !== null,
        close: () => this.closeTreePopup(), ownership: 'seat', routesSeatActions: true, escPopup: true },
      { id: 'memorySellPopup', el: () => this.memorySellPopup, isOpen: () => this.memorySellPopup !== null,
        close: () => this.closeMemorySellPrompt(), ownership: 'seat', routesSeatActions: true, escPopup: true },
      { id: 'character', el: () => this.charSheet, isOpen: () => this.charSheetOpen,
        close: () => this.inventoryPages.close('character'), ownership: 'seat', routesSeatActions: true, obstructs: true },
      { id: 'inventory', el: () => this.inventory, isOpen: () => this.inventoryOpen,
        close: () => this.closeInventory(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, obstructs: true },
      { id: 'map', el: () => this.worldMap, isOpen: () => this.mapOpen,
        close: () => this.toggleMap(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, obstructs: true },
      { id: 'caravan', el: () => this.caravanMenu, isOpen: () => this.caravanOpen,
        close: () => this.closeCaravan(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'vendor', el: () => this.vendorMenu, isOpen: () => this.vendorOpen,
        close: () => this.closeVendor(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'salvage', el: () => this.salvageMenu, isOpen: () => this.salvageOpen,
        close: () => this.closeSalvage(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'font', el: () => this.fontMenu, isOpen: () => this.fontOpen,
        close: () => this.closeFont(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'recall', el: () => this.recallMenu, isOpen: () => this.recallOpen,
        close: () => this.closeRecall(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'oracle', el: () => this.oracleMenu, isOpen: () => this.oracleOpen,
        close: () => this.closeOracle(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'bestiary', el: () => this.bestiaryMenu, isOpen: () => this.bestiaryOpen,
        close: () => this.closeBestiary(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'bounties', el: () => this.bountyMenu, isOpen: () => this.bountiesOpen,
        close: () => this.closeBounties(), ownership: 'seat', routesSeatActions: true, closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'sail', el: () => this.sailMenu, isOpen: () => this.sailOpen,
        close: () => this.closeSail(), ownership: 'host', closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'hold', el: () => this.holdMenu, isOpen: () => this.holdOpen,
        close: () => this.closeHold(), ownership: 'host', closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'merc', el: () => this.mercMenu, isOpen: () => this.mercOpen,
        close: () => this.closeMercMenu(), ownership: 'host', closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'borough', el: () => this.boroughMenu, isOpen: () => this.boroughOpen,
        close: () => this.closeBorough(), ownership: 'host', closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'vocation', el: () => this.vocationMenu, isOpen: () => this.vocationOpen,
        close: () => this.closeVocationMenu(), ownership: 'host', closeGlyph: true, escDialog: true, obstructs: true },
      { id: 'escape', el: () => this.escapeMenu, isOpen: () => this.escapeMenuOpen,
        close: () => this.hideEscapeMenu(), ownership: 'global', closeGlyph: true, obstructs: true },
      { id: 'startMenu', el: () => this.startMenu, isOpen: () => !this.startMenu.classList.contains('hidden'),
        close: () => this.startMenuBack?.(), ownership: 'global', closeGlyph: true },
      { id: 'classSelect', el: () => this.classSelect, isOpen: () => !this.classSelect.classList.contains('hidden'),
        close: () => this.classSelectBack?.(), ownership: 'global', closeGlyph: true },
      { id: 'muCard', el: () => this.muCard, isOpen: () => this.muCardOpen,
        close: () => this.closeMuClassCard(), ownership: 'global', closeGlyph: true },
      { id: 'storyCard', el: () => this.storyCard, isOpen: () => this.storyCardOpen(),
        close: () => this.hideStoryCard(), ownership: 'global' },
      { id: 'accountScreen', el: () => this.accountScreen, isOpen: () => !this.accountScreen.classList.contains('hidden'),
        close: () => { this.accountScreen.classList.add('hidden'); }, ownership: 'global' },
      { id: 'expeditionSetup', el: () => this.expeditionSetup, isOpen: () => !this.expeditionSetup.classList.contains('hidden'),
        close: () => { this.expeditionSetup.classList.add('hidden'); }, ownership: 'global' },
      { id: 'deathScreen', el: () => this.deathScreen, isOpen: () => !this.deathScreen.classList.contains('hidden'),
        close: () => { this.deathScreen.classList.add('hidden'); }, ownership: 'global' },
      { id: 'memoryReveal', el: () => null, isOpen: () => this.memoryReveal.isOpen,
        close: () => this.memoryReveal.close(), ownership: 'global' },
      { id: 'minigame', el: () => null, isOpen: () => this.minigameActive,
        close: () => {}, ownership: 'global' },
      { id: 'couchJoin', el: () => null, isOpen: () => this.couchJoinOpen,
        close: () => {}, ownership: 'global' },
    ]);
    this.panelSurfaces.bindCloseGlyphs();

    installUiPressGuard();

    // THE COUCH DOCK styles (data/couch.ts COUCH_CFG.panels): a guest-owned
    // panel claims its opener's flank instead of the centered classic.
    // Divide vw by --ui-scale so CSS zoom does not blow flanks past 50% screen width.
    const couchWidthVw = Math.round(COUCH_CFG.panels.sideWidthFrac * 100);
    let couchCss = document.getElementById('ui-couch-flank-styles') as HTMLStyleElement | null;
    if (!couchCss) {
      couchCss = document.createElement('style');
      couchCss.id = 'ui-couch-flank-styles';
      document.head.appendChild(couchCss);
    }
    couchCss.textContent = `
      .panel.couch-left { left: 12px !important; right: auto !important;
        transform: none !important; max-width: calc(${couchWidthVw}vw / var(--ui-scale, 1)) !important; }
      .panel.couch-right { right: 12px !important; left: auto !important;
        transform: none !important; max-width: calc(${couchWidthVw}vw / var(--ui-scale, 1)) !important; }`;

    // THE COUCH ACTION LATCH: while a DOM interaction inside a guest-owned
    // panel dispatches, world.uiActionSeatId names that guest — so every
    // requestMeta the handler fires routes to the GUEST's seat with zero
    // per-call-site edits.
    const gestureSeats = new Map<number, string>();
    let lastReleasedSeat: string | null = null;
    const couchOwnerOf = (t: EventTarget | null): string | null =>
      this.panelSeatIds.size === 0
        ? null
        : this.panelSurfaces.couchOwnerOf(t, this.localSeatId(), this.panelSeatIds, this.inventoryPages.entries());
    // uiActionSeatId lives ONLY for the duration of one dispatch (microtask-
    // cleared) — the frame loop between events always sees null, so a
    // mid-drag frame can never misroute the hero's own keyed actions. The
    // gesture memory (which seat's press this drag belongs to) is UI-local
    // and survives through the trailing click, then expires on a timeout.
    const stamp = (id: string | null): void => {
      if (id === null) return;
      const w = this.getWorld();
      w.uiActionSeatId = id;
      queueMicrotask(() => { w.uiActionSeatId = null; });
    };
    window.addEventListener('pointerdown', (e) => {
      const s = couchOwnerOf(e.target);
      if (s) gestureSeats.set(e.pointerId, s);
      else gestureSeats.delete(e.pointerId);
      stamp(s);
    }, { capture: true });
    window.addEventListener('pointerup', (e) => {
      const remembered = gestureSeats.get(e.pointerId) ?? null;
      gestureSeats.delete(e.pointerId);
      lastReleasedSeat = remembered;
      stamp(couchOwnerOf(e.target) ?? remembered);
      setTimeout(() => { if (lastReleasedSeat === remembered) lastReleasedSeat = null; }, 0);
    }, { capture: true });
    window.addEventListener('click', (e) => {
      const pid = e instanceof PointerEvent ? e.pointerId : -1;
      stamp(couchOwnerOf(e.target) ?? gestureSeats.get(pid) ?? lastReleasedSeat);
    }, { capture: true });
    window.addEventListener('change', (e) => stamp(couchOwnerOf(e.target)), { capture: true });
    // After the drag fabric's capture listener: a carried item's cancel wins.
    // Consume the press before item holds, reservation holds or gameplay see it.
    document.addEventListener('pointerdown', e => {
      if (e.button !== 2 || e.defaultPrevented || dndCarried()
        || this.escapeMenuOpen || this.minigameActive || this.couchJoinOpen) return;
      const seatId = couchOwnerOf(e.target) ?? this.localSeatId();
      if (!seatId || !this.cancelSalvageMode(seatId)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, { capture: true });
  }

  /** Write a live-refreshed panel's markup only when it CHANGED since the
   *  last write. The 0.5s auto-refresh rebuilds from live data every tick,
   *  but most ticks nothing moved — skipping the identical write keeps the
   *  standing DOM (hover states, tooltip anchors, wired listeners) instead
   *  of tearing it out under the cursor. Returns whether the DOM was
   *  (re)built, so callers re-wire handlers exactly when new nodes exist. */
  invLayoutKey = '';
  invResizeRev = 0;
  invHtmlRev = 0;
  panelHtmlRev = 0;
  folioWidthCache = new WeakMap<HTMLElement, { epoch: number; vw: number; vh: number; rev: number; positive: boolean }>();
  cachedObstructions: { x: number; y: number; w: number; h: number }[] = [];
  obstrCacheKey = '';
  passiveFlapEl: Element | null = null;
  passiveFlapRev = -1;
  lastFlapExpanded: boolean | null = null;
  bagCellsHtmlCache = new Map<string, string>();
  buildPropCache = new WeakMap<HTMLElement, string>();
  invMountedDom: {
    ribbons: HTMLElement;
    wallet: HTMLElement;
    frame: HTMLElement;
    scroll: HTMLElement;
    footer: HTMLElement;
    search: BagSearch;
    couchLeft: boolean;
    frameMin: number;
    bodyStamp: string;
  } | null = null;

  setPanelHtml(el: Element, html: string): boolean {
    if (this.panelHtml.get(el) === html && (el.childElementCount > 0 || html === '')) return false;
    this.panelHtml.set(el, html);
    this.panelHtmlRev++;
    if (el === this.inventory) this.invHtmlRev++;
    if (el === this.inventory || el === this.buildPanel || el === this.invMountedDom?.scroll) replaceAbilityPanelHtml(el, html);
    else el.innerHTML = html;
    decorateInventoryPanel(el);
    return true;
  }

  /** Unconditional station/dialog markup write that still bumps panelHtmlRev
   *  (invalidating obstruction & dialogue rect caches) and applies surface chrome. */
  writePanelHtml(el: Element, html: string): void {
    this.panelHtml.set(el, html);
    this.panelHtmlRev++;
    el.innerHTML = html;
    decorateInventoryPanel(el);
  }

  /** THE CLOSE GLYPH — the (x) every closeable panel wears in its top-right
   *  corner (index.html .panel-x): the mouse/touch twin of Esc. Templates
   *  place it FIRST (a zero-height sticky row, so it displaces nothing and
   *  rides a scrolling panel); the click is DELEGATED per root through the
   *  panelClosers ledger in the constructor, so a template rebuild never
   *  loses the wire, and every close walks the panel's OWN close path (the
   *  toggle for the keyed four, close* for the dialogs — the vocation offer
   *  still DECLINES, the vendor still sheds its verbs, the bag still cancels
   *  its drag). `title` names what the press does where it is more than a
   *  plain close. */
  closeGlyphHtml(title = 'Close (Esc)'): string {
    return panelCloseHtml(title);
  }

  /** One enrollment supplies ownership, tab memory, close and page placement. */
  private enrollInventoryPage(page: InventoryPage): void {
    page.el.addEventListener('click', e => {
      if (e.target instanceof Element && e.target.closest('[data-panel-x]')) {
        if (page.id === 'passives') this.closeTree();
        else this.inventoryPages.close(page.id);
      }
    });
    this.folio.enroll(this.folioLeaf(page.id, page.el, page.title,
      () => this.inventoryPages.isOpen(page.id), () => this.inventoryPages.close(page.id), {
        kind: 'page', group: 'player', selectionGroup: 'inventory', bay: () => 'build',
        refresh: () => { if (!this.inventoryPages.isRequesting()) page.refresh(); },
      }, page.presented));
  }
  toggleBuildPanel(seatId?: string, mode: InventoryPageRequest = 'toggle'): void {
    artsGrimoirePanel.toggleBuildPanel.call(this, seatId, mode);
  }

  /** Update ribbon aria-expanded and tutorial glow attributes in-place so
   *  toggling pages never tears down and recreates ribbon buttons mid-press. */
  syncRibbonStates(): void {
    const ribbons = this.inventory.querySelector<HTMLElement>('.build-ribbons');
    if (!ribbons) return;
    const setExp = (sel: string, open: boolean): HTMLElement | null => {
      const el = ribbons.querySelector<HTMLElement>(sel);
      if (el) {
        const v = String(open);
        if (el.getAttribute('aria-expanded') !== v) el.setAttribute('aria-expanded', v);
      }
      return el;
    };
    setExp('[data-characterflap]', this.charSheetOpen);
    setExp('[data-passiveflap]', this.treeOpen);
    const buildBtn = setExp('[data-buildflap]', this.skillsOpen);
    if (buildBtn) {
      const world = this.getWorld();
      const invSeat = this.panelSeat(this.inventory);
      const flapGlow = (world.mireilleGiftLesson() !== null
        || world.hasSkillTreeFirstOpenGlow(invSeat)) && !this.skillsOpen;
      buildBtn.classList.toggle('tut-glow', flapGlow);
    }
    ribbons.querySelectorAll<HTMLElement>('button[data-containerflap]').forEach(btn => {
      const cid = btn.dataset.containerflap;
      if (!cid) return;
      const v = String(this.containerPane.isOpen(cid));
      if (btn.getAttribute('aria-expanded') !== v) btn.setAttribute('aria-expanded', v);
    });
  }

  /** Development pages always follow the inventory edge, including when moved. */
  syncInventoryPages(): void {
    this.inventoryPages.sync();
    this.syncRibbonStates();
    if (! this.inventoryOpen) {
      this.invLayoutKey = '';
      this.treeSvgOrigin = null;
      return;
    }
    const scale = uiScaleNow();
    // Reserve the drawn HUD's band, including its resource orbs. Long pages
    // scroll within this shared limit instead of growing behind HUD controls.
    const pageBottom = Math.min(window.innerHeight, this.hudCluster?.()?.y ?? window.innerHeight);
    const pages = this.inventoryPages.entries();
    let movedPages = 0;
    let openMask = 0;
    let indepMask = 0;
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      if (this.inventoryPages.isIndependent(p.id)) {
        indepMask |= 1 << i;
        continue;
      }
      if (panelMoved(p.el)) movedPages |= 1 << i;
      if (this.inventoryPages.isOpen(p.id)) openMask |= 1 << i;
    }
    const couchClass = this.inventory.classList.contains('couch-left') ? 1
      : this.inventory.classList.contains('couch-right') ? 2 : 0;
    const nextKey = `${panelMoveEpoch()}|${this.invResizeRev}|${this.invHtmlRev}|${couchClass}|${window.innerWidth}|${window.innerHeight}|${scale}|${Math.round(pageBottom)}|${openMask}|${indepMask}|${movedPages}`;
    if (nextKey === this.invLayoutKey) return;

    const inv = this.inventory.getBoundingClientRect();
    if (!inv.width) {
      this.invLayoutKey = '';
      return;
    }
    const couchLeft = couchClass === 1;
    const rail = buildRibbonSeat(inv, window.innerWidth, scale, couchLeft);
    const top = inv.top / scale;
    const room = (pageBottom - inv.top) / scale - BUILD_PANEL_CFG.edge;
    const heightPx = `${Math.max(100, room)}px`;
    for (const { id, el, width } of pages) {
      if (this.inventoryPages.isIndependent(id)) {
        this.buildPropCache.delete(el);
        continue;
      }
      // Older saved independent page seats no longer participate in layout.
      if (panelMoved(el)) panelMoveReset(el);
      const at = buildPanelSeat(rail, window.innerWidth / scale, couchLeft, width);
      const propKey = `${at.left}|${top}|${at.width}|${heightPx}`;
      if (this.buildPropCache.get(el) !== propKey) {
        this.buildPropCache.set(el, propKey);
        el.style.setProperty('--build-left', `${at.left}px`);
        el.style.setProperty('--build-top', `${top}px`);
        el.style.setProperty('--build-width', `${at.width}px`);
        el.style.setProperty('--build-height', heightPx);
        if (el === this.passiveTree) this.passiveTreeDomCache?.stage?.invalidateViewportSize();
      }
    }
    const ribbons = this.inventory.querySelector<HTMLElement>('.build-ribbons');
    if (ribbons) {
      const minimum = ribbons.childElementCount * BUILD_PANEL_CFG.minRibbonPitch;
      const lift = Math.max(0, Math.min(top, minimum - room));
      ribbons.style.setProperty('--rail-room', `${Math.max(0, room + lift)}px`);
      ribbons.style.setProperty('--rail-shift', `${rail.offset}px ${-lift}px`);
    }
    this.treeSvgOrigin = null;
    this.invLayoutKey = `${panelMoveEpoch()}|${this.invResizeRev}|${this.invHtmlRev}|${couchClass}|${window.innerWidth}|${window.innerHeight}|${scale}|${Math.round(pageBottom)}|${openMask}|${indepMask}|0`;
  }

  // --- THE FOLIO (ui/folio.ts) -----------------------------------------------

  setWorkspaceFront(group: 'player' | 'npc'): void {
    if (group === 'player') document.documentElement.dataset.workspaceFront = 'player';
    else delete document.documentElement.dataset.workspaceFront;
  }

  /** One leaf row: the panel root + its own open flag + its own close path.
   *  bay/owner read the couch lens live (a guest's flank is its own bay),
   *  rect is the drawn box (THE MEASURED LAW + the strip's seat), and
   *  present() toggles ONLY the shelved class — the panel's `hidden` stays
   *  the panel's. `extra` carries the per-station reads (engaged/range),
   *  the arrival policy and the front refresh. */
  folioLeaf(id: string, el: HTMLElement, title: () => string, isOpen: () => boolean,
    close: () => void, extra: Partial<FolioLeafSpec> = {}, pagePresented?: InventoryPage['presented']): FolioLeafSpec {
    this.folioSurfaces.set(el, { id, isOpen, kind: extra.kind ?? 'page' });
    return {
      id, title, isOpen, close,
      group: extra.kind === 'station' ? 'npc' : extra.kind === 'modal' ? 'modal' : 'player',
      present: (front) => {
        this.serviceWorkspace.sync();
        if (el.classList.contains('inventory-page')) {
          if (front && this.inventoryPages.isRequesting()) this.setWorkspaceFront('player');
          if (!front && el === this.passiveTree && el.contains(document.activeElement)) {
            (document.activeElement as HTMLElement | null)?.blur?.();
          }
          el.classList.toggle(FOLIO_SHELVED_CLASS, !front);
          if (!front || !this.inventoryPages.isRequesting()) {
            pagePresented?.(this.inventoryPages.isIndependent(id) || (front && isOpen()));
          }
          this.folioHandoff = null;
          return; // Inventory owns this page's position, not a station's handoff.
        }
        if (front && (extra.kind === 'station' || extra.group === 'npc') && isOpen()) this.setWorkspaceFront('npc');
        // THE BOOK MOVES AS ONE (ui/panelmove.ts): a front that shelves
        // (or a closed front the book is about to replace) hands its seat
        // to the leaf that takes its place — the stylesheet's seat when it
        // was never moved — so switching or closing a tab never teleports
        // the book. The handoff lives for one microtask: only the same
        // synchronous fronting consumes it.
        if (front) {
          el.classList.remove(FOLIO_SHELVED_CLASS);
          if (!isOpen()) {
            this.stashFolioSeat(el, panelSeatOf(el));
          } else {
            const from = this.folioHandoff;
            this.folioHandoff = null;
            if (from && from.el !== el) {
              if (from.seat) {
                panelMoveTo(el, from.seat.left, from.seat.top);
                persistPanelSeat(el);
              } else if (panelMoved(el)) {
                panelMoveReset(el); persistPanelSeat(el);
              }
              // A default berth is not a user edit. In particular, do not
              // erase a saved seat before the freshly opened panel loads it.
            }
          }
        } else {
          if (!el.classList.contains('hidden') && !el.classList.contains(FOLIO_SHELVED_CLASS)) {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) this.stashFolioSeat(el, panelSeatOf(el));
          }
          el.classList.add(FOLIO_SHELVED_CLASS);
        }
      },
      bay: () => el.classList.contains('couch-left') ? 'left' : el.classList.contains('couch-right') ? 'right' : 'centre',
      owner: () => this.panelSeatIds.get(el) ?? this.localSeatId() ?? '',
      rect: () => {
        if (el.classList.contains('hidden') || el.classList.contains(FOLIO_SHELVED_CLASS)) return null;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
      },
      ...extra,
    };
  }

  stashFolioSeat(el: HTMLElement, seat: { left: number; top: number } | null): void {
    this.folioHandoff = { el, seat };
    queueMicrotask(() => { if (this.folioHandoff?.el === el) this.folioHandoff = null; });
  }

  /** The thirteen dwell dialogs. `engaged` is each station's own near-read
   *  for the panel's seat (THE STANDING LAW — a master the hero walked away
   *  from yields the front; THE DEPARTURE LAW — a leaf the hero walked out
   *  of reach of closes on the next sync, the same read THE MENU BAR seals
   *  its page on); `range` is the seat's distance to the station's town
   *  site where one stands (THE NEARER LAW — a same-arrival tie fronts the
   *  station the hero actually walked to); `kind` is the leaf's rung on THE
   *  PRIMACY LAW's ladder within its own group. Stations never bind to
   *  player pages, including when their measured rectangles overlap. The pouch
   *  picker and the calling are MODALS (they arrive in FRONT and no offer
   *  shoves them aside). The crafting members carry `reach` (THE REACH LAW,
   *  World.stationReach: at the station OR at a counter that summons it)
   *  so a summoned tab stands at the counter while the physical `engaged`
   *  keeps the standing law honest. Titles are the tab labels. A new dialog
   *  is one row here + one adopt at its show path. */
  enrollFolioLeaves(): void {
    const w = (): World => this.getWorld();
    const seat = (el: HTMLElement): Seat => this.panelSeat(el);
    const site = (el: HTMLElement, id: TownSiteId) => (): number | null => {
      const p = w().townSite(id);
      const at = seat(el).actor.pos;
      return p ? Math.hypot(at.x - p.x, at.y - p.y) : null;
    };
    // A leaf coming to the front re-reads the bag: its verbs and cursor
    // follow the FRONT station (sell under the counter, break under the
    // bench, plain under the stone — THE SUITE's S6).
    const fronted = (fn: () => void) => (): void => {
      hideTooltip();
      fn();
      this.applyBreakChrome();
      if (this.inventoryOpen) this.refreshInventory();
    };
    const enroll = (spec: FolioLeafSpec): void => this.folio.enroll(spec);
    enroll(this.folioLeaf('vendor', this.vendorMenu, () => 'Vendors', () => this.vendorOpen, () => this.closeVendor(), {
      kind: 'station', engaged: () => w().nearAnyVendor(seat(this.vendorMenu)), range: site(this.vendorMenu, 'blacksmith'),
      refresh: fronted(() => this.refreshVendor()) }));
    enroll(this.folioLeaf('salvage', this.salvageMenu, () => 'Salvage', () => this.salvageOpen, () => this.closeSalvage(), {
      kind: 'station', engaged: () => w().nearSalvage(seat(this.salvageMenu)), range: site(this.salvageMenu, 'salvage'),
      reach: () => w().stationReach('salvage', seat(this.salvageMenu)),
      refresh: fronted(() => this.refreshSalvage()) }));
    enroll(this.folioLeaf('font', this.fontMenu, () => 'Font', () => this.fontOpen, () => this.closeFont(), {
      kind: 'station', engaged: () => w().nearFont(seat(this.fontMenu)), range: site(this.fontMenu, 'font'),
      refresh: fronted(() => this.refreshFont()) }));
    enroll(this.folioLeaf('recall', this.recallMenu, () => 'Recall', () => this.recallOpen, () => this.closeRecall(), {
      kind: 'modal', arrive: 'front', refresh: fronted(() => this.refreshRecall()) }));
    enroll(this.folioLeaf('oracle', this.oracleMenu, () => 'Oracle', () => this.oracleOpen, () => this.closeOracle(), {
      kind: 'station', engaged: () => w().nearOracle(seat(this.oracleMenu)), range: site(this.oracleMenu, 'oracle'),
      reach: () => w().stationReach('oracle', seat(this.oracleMenu)),
      refresh: fronted(() => this.refreshOracle()) }));
    enroll(this.folioLeaf('bestiary', this.bestiaryMenu, () => 'Bestiary', () => this.bestiaryOpen, () => this.closeBestiary(), {
      kind: 'station', engaged: () => w().nearTracker(seat(this.bestiaryMenu)), range: site(this.bestiaryMenu, 'tracker'),
      refresh: fronted(() => this.refreshBestiary()) }));
    // (The arming panel's villager is the dwell's own nearest-folk ledger —
    //  no seat-level near-read stands for it, so it never departs by law.)
    enroll(this.folioLeaf('borough', this.boroughMenu, () => 'Borough', () => this.boroughOpen, () => this.closeBorough(), {
      kind: 'station', refresh: fronted(() => this.refreshBorough()) }));
    enroll(this.folioLeaf('bounties', this.bountyMenu, () => 'Bounties', () => this.bountiesOpen, () => this.closeBounties(), {
      arrive: 'behind', binding: 'active',
      kind: 'station', engaged: () => w().nearBountyBoard(seat(this.bountyMenu), this.bountyBoardId), range: site(this.bountyMenu, 'bounty_board'),
      refresh: fronted(() => this.refreshBounties()) }));
    enroll(this.folioLeaf('caravan', this.caravanMenu, () => 'Caravan', () => this.caravanOpen, () => this.closeCaravan(), {
      kind: 'station', engaged: () => w().nearCaravan(seat(this.caravanMenu)), range: site(this.caravanMenu, 'caravan'),
      refresh: fronted(() => this.refreshCaravan()) }));
    // The harbor board, the muster horn and the captain's parley engage on
    // the SAME reads their dwells fire on and THE MENU BAR seals on
    // (nearHarborBoard / nearMusterHorn / mercParley — the parley's `near`
    // is its physical half; calm and company gate only the opening).
    enroll(this.folioLeaf('sail', this.sailMenu, () => 'Harbor', () => this.sailOpen, () => this.closeSail(), {
      kind: 'station', engaged: () => w().nearHarborBoard(seat(this.sailMenu)),
      refresh: fronted(() => this.refreshSail()) }));
    enroll(this.folioLeaf('hold', this.holdMenu, () => 'Hold', () => this.holdOpen, () => this.closeHold(), {
      kind: 'station', engaged: () => w().nearMusterHorn(seat(this.holdMenu)),
      refresh: fronted(() => this.refreshHold()) }));
    enroll(this.folioLeaf('merc', this.mercMenu, () => 'Mercenaries', () => this.mercOpen, () => this.closeMercMenu(), {
      kind: 'station', engaged: () => w().mercParley(seat(this.mercMenu)).near,
      refresh: fronted(() => this.refreshMercMenu()) }));
    enroll(this.folioLeaf('vocation', this.vocationMenu, () => 'A Calling', () => this.vocationOpen, () => this.closeVocationMenu(), {
      kind: 'modal', arrive: 'front', refresh: fronted(() => this.refreshVocationMenu()) }));
    this.inventoryPages.register({ id: 'character', el: this.charSheet, title: () => 'Character',
      width: BUILD_PANEL_CFG.characterWidth,
      available: () => !w().panelSealed('character'),
      presented: visible => this.characterEntrance.present(this.charSheet, visible),
      refresh: () => this.refreshCharSheet() });
    this.inventoryPages.register({ id: 'passives', el: this.passiveTree, title: () => 'Passives',
      width: BUILD_PANEL_CFG.passivesWidth,
      available: () => !w().panelSealed('passives'),
      presented: visible => {
        if (!visible) this.artsEngraving.hidePassives();
        this.passiveEntrance.present(this.passiveTree, visible && !DEV.passiveTreeEditor);
      },
      enter: (_owner, fresh) => { if (fresh) this.centerTreeOnStart(); },
      leave: () => {
        if (this.passiveTree.contains(document.activeElement)) {
          (document.activeElement as HTMLElement | null)?.blur?.();
        }
        this.stopTreeResize();
        this.treeOpener = null;
        this.passiveTreeDomCache?.astrolabe?.suspend();
        this.treeRefundMode = false;
        this.closeChoicePopup();
        this.closeTreePopup();
      },
      refresh: () => this.refreshTree() });
    this.inventoryPages.register({ id: 'skills', el: this.buildPanel, title: () => 'Arts',
      width: BUILD_PANEL_CFG.skillsWidth, leave: () => this.closeMemorySellPrompt(),
      presented: visible => {
        if (!visible) this.artsEngraving.hideArts();
        this.artsEntrance.present(this.buildPanel, visible);
      },
      refresh: () => this.refreshInventory() });

    // THE SUITE (data/suites.ts): a counter's dialog SUMMONS the station
    // dialogs that stand genuinely unlocked in this zone. The world folds
    // counters × members × "stands here" (World.suiteSummons); the UI only
    // knows how to open each station for the seat at the counter.
    const stationShow: Record<SuiteStation, (seatId: string) => void> = {
      salvage: (s) => this.showSalvage(s),
      oracle: (s) => this.showOracle(s),
    };
    this.folio.enrollSuite({
      anchor: 'vendor',
      members: (Object.keys(stationShow) as SuiteStation[]).map(id => ({
        id,
        stands: () => w().suiteSummons(seat(this.vendorMenu)).includes(id),
        open: () => {
          stationShow[id](seat(this.vendorMenu).id);
          // The summoned station arms its verbs on the bag (the breaker's
          // eye) before the folio shelves it — re-read the bag off the FRONT.
          this.applyBreakChrome();
          if (this.inventoryOpen) this.refreshInventory();
        },
      })),
    });
  }

  // --- THE MENU BAR (ui/menubar.ts) ----------------------------------------

  /** The host table: verb id → how the page opens for a seat + its own open
   *  flag (the fold's pageOpen read — a lesson glow on an open page has been
   *  followed). One row per verb data/menu.ts names; toggles toggle (a menu
   *  press on an open page closes it — the keyed grammar), dwell dialogs open
   *  exactly as their dwell would. The probe's census pins every named verb
   *  has a row here. */
  onCosmeticsChanged: (() => void) | null = null;

  wardrobeDispose: (() => void) | null = null;
  closeWardrobeView(): void {
    accountVaultPanel.closeWardrobeView.call(this);
  }
  wardrobeView(root: HTMLElement, back: () => void): void {
    accountVaultPanel.wardrobeView.call(this, root, back);
  }
  closeCodexView(): void {
    accountVaultPanel.closeCodexView.call(this);
  }
  codexView(root: HTMLElement, back: () => void, page?: string): void {
    accountVaultPanel.codexView.call(this, root, back, page);
  }
  showCodex(page?: string): void {
    accountVaultPanel.showCodex.call(this, page);
  }
  showWardrobe(): void {
    accountVaultPanel.showWardrobe.call(this);
  }

  private menuVerbs(): Record<string, MenuVerb> {
    const w = (): World => this.getWorld();
    const service = (id: string, show: (seatId?: string) => void): MenuVerb => ({
      open: seatId => {
        show(seatId);
        this.folio.front(id); this.folioStrip.update();
      },
      isOpen: () => this.folio.leaf(id)?.isOpen() ?? false,
    });
    return {
      codex: { open: () => this.showCodex(), isOpen: () => this.escapeMenuOpen && !!this.escapeMenu.querySelector('.codex') },
      wardrobe: { open: () => this.showWardrobe(), isOpen: () => this.escapeMenuOpen && !!this.escapeMenu.querySelector('.wardrobe') },
      inventory: { open: id => this.toggleInventory(id), isOpen: () => this.inventoryOpen },
      // THE CONTAINER FABRIC: one host row per registered side board — the
      // menu's 'container:<id>' verb opens the inventory on that face.
      ...Object.fromEntries(CONTAINER_DEFS.map(c => [`container:${c.id}`, {
        open: (id?: string) => this.containerPane.openFromMenu(c.id, id),
        isOpen: () => this.containerPane.isOpen(c.id),
      } satisfies MenuVerb])),
      townPortal: { open: id => {
        const world = w(), previous = world.uiActionSeatId; world.uiActionSeatId = id ?? null;
        try { world.requestMeta({ t: 'townPortal' }); } finally { world.uiActionSeatId = previous; }
      }, isOpen: () => false },
      character: { open: id => this.toggleCharSheet(id), isOpen: () => this.charSheetOpen },
      skills: { open: id => this.toggleBuildPanel(id), isOpen: () => this.skillsOpen },
      passives: { open: id => this.toggleTree(id), isOpen: () => this.treeOpen },
      map: { open: () => this.openMapTab('map'), isOpen: () => this.mapOpen && this.mapTab === 'map' },
      journal: { open: () => this.openMapTab('quests'), isOpen: () => this.mapOpen && this.mapTab === 'quests' },
      vendor: service('vendor', id => this.showVendor(id)),
      salvage: service('salvage', id => this.showSalvage(id)),
      font: service('font', id => this.showFont(id)),
      oracle: service('oracle', id => this.showOracle(id)),
      bestiary: service('bestiary', id => this.showBestiary(id)),
      bounties: service('bounties', id => {
        // The board under the seat's feet, never the last dwell's.
        const seat = this.couchSeatFor(id);
        const b = w().bountyBoardsHere().find(x => w().nearBountyBoard(seat, x.id));
        if (b) this.showBounties(id, b.id);
      }),
      caravan: service('caravan', id => this.showCaravan(id)),
      harbor: service('sail', () => this.showSail()),
      hold: service('hold', () => this.showHold()),
      mercs: service('merc', () => this.showMercMenu()),
      pause: { open: () => this.showEscapeMenu(), isOpen: () => this.escapeMenuOpen },
    };
  }
  openMapTab(tab: 'map' | 'quests'): void {
    worldMapPanel.openMapTab.call(this, tab);
  }
  showQuestReward(): void {
    worldMapPanel.showQuestReward.call(this);
  }

  /** The bind's toggle (main.ts handleLocalPanels). */
  toggleMenu(): void { if (!this.treeFullWindow) this.menuBar.toggleTray(); }
  menuTrayOpen(): boolean { return this.menuBar.isTrayOpen(); }
  /** Dialogue uses the menu's registry and live gates, never a second station list. */
  dialogueMenuRefusal(entryId: string): string | null { return this.menuBar.refusal(entryId); }
  activateDialogueMenu(entryId: string): boolean { return this.menuBar.pick(entryId); }

  /** Conversation and services share NPC tabs; player pages have their own book. */
  enrollConversation(dialogue: DialogueUI): void {
    this.conversation = dialogue;
    this.folio.enroll(this.folioLeaf('conversation', dialogue.root, () => 'Conversation',
      () => !!dialogue.session.reading && !dialogue.root.hidden, () => { dialogue.close(); }, {
        kind: 'station', group: 'npc',
        engaged: () => dialogue.engaged,
      }));
    this.movableRoots.push(dialogue.root);
    attachPanelMove(dialogue.root, { onMove: () => this.folioStrip.update() });
  }

  syncConversation(): void {
    const id = this.conversation?.session.reading?.offer.speakerId ?? null;
    if (id === this.conversationSpeakerId) return;
    this.conversationSpeakerId = id;
    if (id === null || !this.conversation) return;
    this.setWorkspaceFront('npc');
    this.ownPanel(this.conversation.root, this.getWorld().localSeat);
    this.folio.adopt('conversation', this.vendorOpen ? 'behind' : 'front');
    if (this.conversationShopAvailable(id) && this.shopVisited(id)) {
      if (!this.vendorOpen) this.showVendor();
      this.folio.front('vendor');
    }
    this.folioStrip.update();
  }

  conversationShopAvailable(speakerId: number): boolean {
    const world = this.getWorld(), actor = world.actors.find(a => a.id === speakerId && !a.dead);
    return !!actor?.defId && VENDORS.some(v => v.npcRole === MONSTERS[actor.defId!]?.npcRole && v.near(world, world.localSeat))
      && world.npcDialogueReachable(speakerId) && this.dialogueMenuRefusal('vendor') === null;
  }

  shopVisitKey(speakerId: number): string {
    return JSON.stringify([this.getWorld().meta.charId, this.getWorld().actors.find(a => a.id === speakerId)?.defId]);
  }
  shopVisited(speakerId: number): boolean {
    return this.getSettings().npcShopVisits.includes(this.shopVisitKey(speakerId));
  }
  openConversationShop(speakerId: number): void {
    if (!this.conversationShopAvailable(speakerId)) return;
    this.activateDialogueMenu('vendor');
  }
  openVendorOnDwell(seatId?: string): void {
    const world = this.getWorld(), seat = this.couchSeatFor(seatId);
    const speaker = world.actors.find(a => !!a.defId && VENDORS.some(v => v.npcRole === MONSTERS[a.defId!]?.npcRole)
      && world.npcDialogueReachable(a.id));
    // The conversation's single arrival owns both the first Shop choice and
    // the remembered shop. The later service timer must not undo an X/Esc.
    if (DIALOGUE_CFG.presentation === 'dialogue' && seat === world.localSeat && speaker) return;
    if (!this.vendorOpen) this.showVendor(seatId);
  }
  /** Esc's first step: fold the tray. True = the press was consumed. */
  menuTrayClose(): boolean {
    if (!this.menuBar.isTrayOpen()) return false;
    this.menuBar.closeTray();
    return true;
  }
  // Read the host verdict after reconciliation. Resolve the real socket
  // again, since a predicted transfer can replace both pages of the folio.
  acceptInscriptionReply(world: World, visible: boolean): void {
    const seat = this.panelSeat(this.inventory);
    if (!world.inscriptionReplies?.has(seat)) return;
    if (visible && this.inventoryOpen && this.isInventoryPressHeld()) return;
    const reply = world.inscriptionReplies.take(seat, world.time, world.zone.id);
    if (!reply || !visible || !this.inventoryOpen) return;
    // A rollback can have exactly the same serialized contents as the
    // last confirmed build. The normal network diff then skips the redraw.
    if (world.clientActionHook) this.refreshInventory(true);
    const { target, block } = reply;
    const cell = 'x' in target && target.x !== undefined && target.y !== undefined;
    const root = cell ? this.inventory : this.buildPanel;
    if (!this.folioDrawn(root)) return;
    const match = (attr: string, key: string) =>
      root.querySelector<HTMLElement>('[' + attr + '="' + CSS.escape(key) + '"]');
    const tile = cell ? match('data-drop', 'bagCell:' + target.x + ':' + target.y)
      : target.flow === 'recover' ? match('data-unsocket-bag', target.uid + ':' + target.socket)
      : match('data-drop', 'gemSlot:' + target.art + ':' + Math.max(0, target.socket));
    if (!tile) return;
    this.inscriptionMotion.show(root, tile, block, () =>
      tile.isConnected && this.getWorld() === world && this.panelSeat(this.inventory) === seat &&
      this.folioDrawn(root) && world.zone.id === reply.zone, target.flow);
  }

  /** Once per frame (main.ts): the bar's visibility, seat and cadenced fold. */
  menuBarSync(dt: number, visible: boolean): void {
    this.portalButton.sync(visible, this.uiBlocking());
    this.menuBar.sync(dt, visible);
    const world = this.getWorld();
    this.waystarMotion.sync(world, this.menuBar.root, dt, visible);
    this.acceptInscriptionReply(world, visible);
    this.portalButton.seat();
  }
  /** Is THE FOLIO's Tab walk armed (the hero's book of two+ leaves stands)?
   *  The menu's default bind is Tab; the walk wins while it is armed. */
  folioWalkArmed(): boolean {
    const hero = this.localSeatId();
    return !!hero && this.folio.anyBook(undefined, l => l.owner() === hero);
  }

  /** Once per frame (main.ts): reconcile every book against its leaves' own
   *  open flags — whatever path opened or closed them — and seat the strips. */
  folioSync(): void {
    tooltipSweep(); // THE STALE CARD: a card whose anchor left the screen comes down (ui/tooltip.ts)
    panelLayoutSync(this.layoutRoots());
    this.syncInventoryPages();
    this.folio.sync();
    this.serviceWorkspace.sync();
    this.folioStrip.update();
    if (this.recallOpen) this.syncRecall();
    this.tickPassiveTreePrewarm();
  }

  /** Every root THE PANEL MOVE governs: the static panels + the minted skill-tree panes. */
  layoutRoots(): HTMLElement[] {
    return this.movableRoots;
  }

  /** Esc's dialog step: close the FRONT leaf of the hero's (or the named
   *  seat's) most recently touched book, through that leaf's own close.
   *  True when one closed — the fixed cascades stay as the belt beneath. */
  folioCloseFront(seatId?: string): boolean {
    const id = seatId ?? this.localSeatId();
    if (!id) return false;
    const closed = this.folio.closeFront(l => l.owner() === id);
    if (closed) this.folioStrip.update();
    return closed;
  }

  /** NPC dismissal precedes every player-panel Escape policy. Touching a
   * player ribbon must not change which group Escape dismisses first. */
  closeNpcFront(seatId?: string): boolean {
    const id = seatId ?? this.localSeatId();
    if (!id) return false;
    this.folio.sync();
    const closed = this.folio.closeFront(l => l.owner() === id && l.group === 'npc');
    if (closed) this.folioStrip.update();
    return closed;
  }

  /** Walk the hero's open book one tab (the menu twin of Tab / Shift+Tab). */
  folioCycle(dir: 1 | -1): boolean {
    const id = this.localSeatId();
    if (!id) return false;
    const moved = this.folio.cycle(dir, l => l.owner() === id) !== null;
    if (moved) this.folioStrip.update();
    return moved;
  }

  /** Logical front of a folio book. A compact workspace can show the bag
   * instead while retaining this service's sell/break verbs. */
  folioDrawn(el: HTMLElement): boolean {
    return !el.classList.contains(FOLIO_SHELVED_CLASS);
  }

  // --- THE COUCH LENS (data/couch.ts) ---------------------------------------

  /** Safe local-seat id read: returns undefined on the title screen before a hero enters a run. */
  localSeatId(): string | undefined {
    return this.getWorld()?.localSeat?.id;
  }

  /** Resolve a seat id to a LIVE local seat — a couch guest by id, else the
   *  local hero. The fallback IS the solo path: no id, no guests, no change. */
  couchSeatFor(seatId?: string): Seat {
    const w = this.getWorld();
    return (seatId && w.seats.find(s => s.couch && s.id === seatId)) || w.localSeat;
  }

  /** The seat a panel is currently showing (its opener; local hero when unowned). */
  panelSeat(el: HTMLElement): Seat {
    return this.couchSeatFor(this.panelSeatIds.get(el));
  }

  /** Stamp a panel's owner + dock it to that owner's flank. The local hero
   *  clears the dock — the classic centered layout, byte-identical solo. */
  ownPanel(el: HTMLElement, seat: Seat): void {
    this.panelSeatIds.set(el, seat.id);
    const w = this.getWorld();
    const side = seat.couch?.side ?? (w.couchActive() && seat === w.localSeat ? 'left' : undefined);
    el.classList.toggle('couch-left', side === 'left');
    el.classList.toggle('couch-right', side === 'right');
    if (side) panelMoveReset(el); // THE PANEL MOVE yields to the flank dock
  }

  /** Is a blocking surface up FOR THIS SEAT'S HANDS? Global surfaces (pause,
   *  minigame, the join overlay, dwell dialogs, start menu) gate everyone;
   *  the per-player panels gate only the seat that owns them — one player's
   *  open bag must never flip the other's pad into pointer mode. */
  blockingFor(seatId: string): boolean {
    if (this.couchPanelBlocking?.(seatId)) return true;
    if (this.inventoryPages.isIndependent('passives', seatId)) return true;
    const localId = this.localSeatId();
    // THE MENU BAR's tray is the hero's (its pad pointer wakes on it).
    if (this.menuBar.isTrayOpen() && seatId === localId) return true;
    if (this.panelSurfaces.isBlockingFor(seatId, localId, this.panelSeatIds)) return true;
    const openSkillTrees = this.openSkillTreePanes();
    for (let i = 0; i < openSkillTrees.length; i++) {
      if ((this.panelSeatIds.get(openSkillTrees[i].el) ?? localId) === seatId) return true;
    }
    return false;
  }

  /** Seat-scoped panel census + close (the couch escape cascade): only the
   *  named seat's owned panels count/close — hideAll() stays the full clear. */
  anyPanelOpenFor(seatId: string): boolean {
    if (this.couchPanelBlocking?.(seatId)) return true;
    if (this.inventoryPages.isIndependent('passives', seatId)) return true;
    const localId = this.localSeatId();
    const owned = (el: HTMLElement, open: boolean): boolean =>
      open && (this.panelSeatIds.get(el) ?? localId) === seatId;
    if (owned(this.charSheet, this.charSheetOpen)
      || owned(this.inventory, this.inventoryOpen)
      || owned(this.worldMap, this.mapOpen)) return true;
    const openSkillTrees = this.openSkillTreePanes();
    for (let i = 0; i < openSkillTrees.length; i++) {
      if ((this.panelSeatIds.get(openSkillTrees[i].el) ?? localId) === seatId) return true;
    }
    return false;
  }

  hideAllFor(seatId: string): void {
    if (this.inventoryPages.isIndependent('passives', seatId)) this.closeTree();
    const localId = this.localSeatId();
    const owned = (el: HTMLElement): boolean =>
      (this.panelSeatIds.get(el) ?? localId) === seatId;
    // Hide the parent before closing enrolled pages so every development page keeps its session membership.
    if (this.inventoryOpen && owned(this.inventory)) this.toggleInventory(seatId);
    if (this.charSheetOpen && owned(this.charSheet)) this.toggleCharSheet(seatId);
    if (this.mapOpen && owned(this.worldMap)) this.toggleMap();
    for (const pane of this.openSkillTreePanes()) {
      if (owned(pane.el)) this.closeSkillTree(pane.skillId);
    }
    if (this.treePopup && owned(this.treePopup)) this.closeTreePopup();
    if (this.memorySellPopup && owned(this.memorySellPopup)) this.closeMemorySellPrompt();
    this.panelSurfaces.closeEscDialogsFor(seatId, localId, this.panelSeatIds, false, true);
    this.folio.sync();
  }

  /** Dismiss the topmost ephemeral popup (kit swap list, passive/skill node
   *  choice popup, milestone tree popup, or memory-sale confirm) in `'step'`
   *  Escape mode before touching open station books or main panels. */
  dismissTopPopup(seatId?: string): boolean {
    return this.panelSurfaces.dismissTopPopupFor(seatId, this.localSeatId(), this.panelSeatIds);
  }

  /** Step-mode Escape belt for station/modal dialogs not currently bound in a folio book. */
  escStepFallback(seatId?: string): boolean {
    const localId = this.localSeatId();
    const id = seatId ?? localId;
    if (!id) return false;
    return this.panelSurfaces.closeEscDialogsFor(id, localId, this.panelSeatIds, true) > 0;
  }

  /** THE SWEEP (ui/escapeConfig.ts, 2026-09-11 — her ask): one Esc clears
   *  everything this seat has up — an unkept bag first (THE BAG GOES FIRST
   *  below), every book it owns through its leaves' own close paths (the
   *  calling still declines, the counter still sheds its verbs), the fixed
   *  dialog rows as the belt for anything not enrolled, then the ordinary
   *  panels — sparing the mode's `keep` pages (menu-entry ids) until
   *  nothing else stands, so a kept bag is THE LAST TO GO. Host-global
   *  dialogs belong to the local hero, as in the cascade. True = something
   *  closed (the press is consumed); false = a clear screen, the caller's
   *  cue to pause. */
  escapeSweep(seatId: string, keep: readonly string[]): boolean {
    if (this.dismissFullWindowTree(seatId)) return true;
    const localId = this.localSeatId();
    const mine = (el: HTMLElement): boolean =>
      (this.panelSeatIds.get(el) ?? localId) === seatId;
    let closed = 0;
    // Hide the parent before closing books so every development page keeps
    // its session membership. A keep-inventory sweep dismisses pages first.
    if (this.inventoryOpen && mine(this.inventory) && !keep.includes('inventory')) {
      this.toggleInventory(seatId);
      this.folio.sync();
      closed++;
    }
    for (const v of this.folio.views()) if (v.owner === seatId) closed += this.folio.closeAll(v.key);
    closed += this.panelSurfaces.closeEscDialogsFor(seatId, localId, this.panelSeatIds);
    // The hero pages, keyed by their menu ids (data/menu.ts) so a mode's
    // `keep` list names them the way the tray does.
    const pages: Array<[string, boolean, () => void]> = [
      ['character', this.charSheetOpen && mine(this.charSheet), () => this.toggleCharSheet(seatId)],
      ['map', this.mapOpen && mine(this.worldMap), () => this.toggleMap()],
      ['inventory', this.inventoryOpen && mine(this.inventory), () => this.toggleInventory(seatId)],
    ];
    for (const [id, open, close] of pages) if (open && !keep.includes(id)) { close(); closed++; }
    // THE LAST TO GO: a kept page closes only when it stood alone.
    if (closed === 0) for (const [id, open, close] of pages) if (open && keep.includes(id)) { close(); closed++; }
    this.closeChoicePopup();
    this.closeTreePopup();
    this.closeMemorySellPrompt(); // a stray sale prompt never outlives the sweep
    this.folio.sync();
    this.folioStrip.update();
    return (this.couchPanelEsc?.(seatId) ?? false) || closed > 0;
  }

  /** The couch escape cascade for ONE seat: dismiss its topmost surface —
   *  an owned station dialog first (a close carries semantics), then all of
   *  its ordinary panels. Host-global dialogs (sail, hold, merc, borough,
   *  vocation) belong to the local hero. True = press consumed. */
  escCascadeFor(seatId: string): boolean {
    if (this.dismissFullWindowTree(seatId)) return true;
    if (this.cancelSalvageMode(seatId)) return true;
    const mode = escapeModeOf(this.getSettings().escapeCloses);
    if (mode.id === 'step' && this.dismissTopPopup(seatId)) return true;
    if (this.closeNpcFront(seatId)) return true;
    // THE ESCAPE POLICY (ui/escapeConfig.ts): a sweep mode clears the seat's
    // whole screen in one press; 'step' walks the classic cascade below.
    if (mode.id !== 'step') return this.escapeSweep(seatId, mode.keep);
    // THE FOLIO first: the seat's book closes its FRONT leaf — the one on
    // screen — through that leaf's own close path (the registry belt below
    // handles any dialog not enrolled in a book).
    if (this.folio.closeFront(l => l.owner() === seatId)) { this.folioStrip.update(); return true; }
    if (this.couchPanelEsc?.(seatId)) return true;
    if (this.escStepFallback(seatId)) return true;
    if (this.anyPanelOpenFor(seatId)) { this.hideAllFor(seatId); return true; }
    return false;
  }
  installGearDnd(): void {
    inventoryBagPanel.installGearDnd.call(this);
  }
  requestMemory(root: HTMLElement, selector: string, action: import('../net/intent').MetaAction,
    refresh?: () => void): void {
    artsGrimoirePanel.requestMemory.call(this, root, selector, action, refresh);
  }
  bindMemoryLimit(root: HTMLElement, button: HTMLButtonElement, selector: string,
    read: () => MemoryBlock | undefined): void {
    artsGrimoirePanel.bindMemoryLimit.call(this, root, button, selector, read);
  }
  shortMemoryCost(seat: Seat, cost: AbilityCost, kind: 'cost' | 'up' | 'down' = 'cost'): MemoryBlock | undefined {
    return artsGrimoirePanel.shortMemoryCost.call(this, seat, cost, kind);
  }
  refuseRackLanding(p: DragPayload, cell: string): boolean {
    return artsGrimoirePanel.refuseRackLanding.call(this, p, cell);
  }
  installRackDnd(): void {
    artsGrimoirePanel.installRackDnd.call(this);
  }
  grimoireSkills(): SkillInstance[] {
    return artsGrimoirePanel.grimoireSkills.call(this);
  }

  statTooltipCache = new Map<string, { stamp: string; tip: TooltipContent | null }>();
  attrTooltipCache = new Map<AttributeId, { stamp: string; tip: TooltipContent | null }>();
  classTooltip(): TooltipContent {
    return tooltipBuilders.classTooltip.call(this);
  }
  statTooltip(id: string, extended?: boolean): TooltipContent | null {
    return tooltipBuilders.statTooltip.call(this, id, extended);
  }
  attrTooltip(id: AttributeId): TooltipContent | null {
    return tooltipBuilders.attrTooltip.call(this, id);
  }
  startingAttributesHtml(def: ClassDef): string {
    return tooltipBuilders.startingAttributesHtml.call(this, def);
  }
  skillTooltip(id: string, extended = false, seat = this.panelSeat(this.inventory)): TooltipContent | null {
    return tooltipBuilders.skillTooltip.call(this, id, extended, seat);
  }
  skillThresholdTooltip(id: string, level: number): TooltipContent | null {
    return tooltipBuilders.skillThresholdTooltip.call(this, id, level);
  }
  socketedSupportTooltip(el: HTMLElement, seat: Seat): TooltipContent | null {
    return tooltipBuilders.socketedSupportTooltip.call(this, el, seat);
  }
  bagSocketedSupportTooltip(el: HTMLElement, seat: Seat): TooltipContent | null {
    return tooltipBuilders.bagSocketedSupportTooltip.call(this, el, seat);
  }

  /** The bar may seat a granted or borrowed skill outside the inventory's learned book. */
  hotbarSkillTooltip(actor: Actor, inst: SkillInstance): TooltipContent {
    const extended = this.getSettings().tooltipDetail === 'full' || inspectionGestureHeld();
    const world = this.getWorld();
    const seat = world.seats.find(s => world.seatHero(s) === actor || s.actor === actor);
    const card = this.equippedSkillTooltip(actor, inst, extended, false, seat);
    const issue = world.castAttributeIssue(actor, inst);
    const receipt = actor.skillRefusal;
    const why = issue ? attributeRequirementText(inst.def.requirements, issue.missing)
      : !world.clientActionHook ? world.battleDoctrines.refusal(actor, inst)
      : receipt?.skillId === (inst.hostSkillId ?? inst.def.id) ? receipt.doctrine?.why : undefined;
    if (why) {
      card.description = '<div style="color:#ffad97">' + esc(why) + '</div>' + card.description;
    }
    if (!card.wide && (extended || card.description.length > 260)) card.wide = true;
    return card;
  }

  readonly skillTipCache = new Map<string, TooltipContent>();
  equippedSkillTooltip(actor: Actor, inst: SkillInstance, extended: boolean, inspectable = true, seat?: Seat): TooltipContent {
    return tooltipBuilders.equippedSkillTooltip.call(this, actor, inst, extended, inspectable, seat);
  }
  essCostText(cost: EssenceCost): string {
    return sharedFormatters.essCostText.call(this, cost);
  }
  essCostPlain(cost: EssenceCost): string {
    return sharedFormatters.essCostPlain.call(this, cost);
  }
  essTagText(cost: EssenceCost, ok: boolean): string {
    return sharedFormatters.essTagText.call(this, cost, ok);
  }
  abilityCostText(cost: AbilityCost): string {
    return sharedFormatters.abilityCostText.call(this, cost);
  }
  abilityLevelBtn(attr: string, level: number, atMax: boolean, support = false): string {
    return sharedFormatters.abilityLevelBtn.call(this, attr, level, atMax, support);
  }
  essWallet(seat: Seat = this.getWorld().localSeat): string {
    return sharedFormatters.essWallet.call(this, seat);
  }
  slotLabels(): string[] {
    return sharedFormatters.slotLabels.call(this);
  }

  /** Any ORDINARY panel open? (Dwell dialogs and the pause menu are tracked
   *  apart — the Escape cascade treats each class differently.) */
  anyPanelOpen(ignoreInventory = false): boolean {
    return this.treeFullWindow || this.charSheetOpen || this.mapOpen || (this.inventoryOpen && !ignoreInventory);
  }

  /** ANY blocking DOM surface is up — panels, dwell dialogs, the pause menu,
   *  a minigame, the start menu. The ONE seam device layers ask before
   *  switching habits (the pad flips to menu-pointer mode on this); new
   *  surfaces join here and every input layer follows for free. Dialogue has
   *  its own presentation context; it never relaxes gameplay input gates. */
  uiBlocking(): boolean {
    return this.anyPanelOpen()
      || this.panelSurfaces.isAnyBlocking()
      || this.openSkillTreePanes().length > 0
      || this.menuBar.isTrayOpen();
  }

  /** One enrollment governs service coexistence as well as folio membership.
   * Inventory and all its pages accompany local speech, whether they opened
   * before or after it. Genuine modal decisions still suspend the reader. */
  dialogueContext(): { available: boolean } {
    const local = this.getWorld().localSeat?.id;
    if (!local) return DIALOGUE_UNAVAILABLE;
    if (this.treeFullWindow || this.escapeMenuOpen || this.minigameActive || this.menuBar.isTrayOpen()
      || this.couchJoinOpen || this.muCardOpen || this.storyCardOpen()
      || !this.startMenu.classList.contains('hidden') || this.mapOpen
      || (this.inventoryOpen && this.panelSeat(this.inventory).id !== local)) {
      return DIALOGUE_UNAVAILABLE;
    }
    const epoch = panelMoveEpoch();
    const vw = window.innerWidth, vh = window.innerHeight;
    const rev = this.panelHtmlRev;
    for (const [el, row] of this.folioSurfaces) {
      if (!row.isOpen() || el.hidden || el.classList.contains('hidden') || !this.folioDrawn(el)) continue;
      if (this.panelSeat(el).id === local && (row.kind === 'station' || el.classList.contains('inventory-page'))) continue;
      let cached = this.folioWidthCache.get(el);
      if (!cached || cached.epoch !== epoch || cached.vw !== vw || cached.vh !== vh || cached.rev !== rev) {
        cached = { epoch, vw, vh, rev, positive: el.getBoundingClientRect().width > 0 };
        this.folioWidthCache.set(el, cached);
      }
      if (cached.positive) return DIALOGUE_UNAVAILABLE;
    }
    return DIALOGUE_AVAILABLE;
  }

  /** A crafting minigame overlay is live (Escape and panels hold still). */
  minigameRunning(): boolean { return this.minigameActive; }
  updateHintBar(): void {
    runFlowPanels.updateHintBar.call(this);
  }
  storyCardOpen(): boolean {
    return runFlowPanels.storyCardOpen.call(this);
  }
  showStoryCard(card: SceneCardSpec, onContinue: () => void): void {
    runFlowPanels.showStoryCard.call(this, card, onContinue);
  }
  hideStoryCard(): void {
    runFlowPanels.hideStoryCard.call(this);
  }

  /** THE SWAP LIST — one transient popover, body-mounted (fixed beside its
   *  chip, clamped to the viewport, above every panel), listing every
   *  option the account owns for one seat: the current one marked, each
   *  row a cskill tooltip. A row click picks + re-renders; a click outside,
   *  Escape, a scroll, or any re-render closes it. One at a time. */
  kitPop: { el: HTMLElement; off: () => void } | null = null;
  closeKitPopover(): void {
    runFlowPanels.closeKitPopover.call(this);
  }
  showMuClassCard(classId: string, onPick: (def: ClassDef, modeId?: string, name?: string, kitPicks?: Record<string, string>) => void,
    offered: string | null = null): void {
    runFlowPanels.showMuClassCard.call(this, classId, onPick, offered);
  }
  closeMuClassCard(): void {
    runFlowPanels.closeMuClassCard.call(this);
  }
  resetClassRoster(): void {
    runFlowPanels.resetClassRoster.call(this);
  }

  /** Forget the per-run VIEW state (map zoom/pan/tab/dimension, zone pin, book
   *  tab). Called whenever a NEW World is built (start/resume/co-op join) — a
   *  fresh run must not inherit the last run's 300% map zoom, its quest-journal
   *  tab, or a pin aimed at the old world's zone ids (ids recur across worlds,
   *  so a stale pin can point at a real-but-never-visited zone). */
  resetRunView(): void {
    this.mapBox = { minX: 0, minY: 0, w: 1, h: 1 };
    this.mapBoxDimension = null;
    this.mapZoom = 1;
    this.mapPan = { x: 0, y: 0 };
    this.mapTab = 'map';
    this.mapDimension = 'surface';
    this.hoveredZone = null;
    this.pinnedZone = null;
    this.oceanCache = null;
    this.mapGraphCache = null;
    this.mapMarkersByZone.clear();
    this.mapMarkersSynced = false;
    if (this.chartTimer) { window.clearTimeout(this.chartTimer); this.chartTimer = 0; }
    this.atlasWorld = null;
    this.atlasContext = '';
    this.atlasInputsMemo.clear();
    atlasChartReset();
    this.invalidatePassiveTreeDomCache();
    this.passiveLivePlayFrames = 0;
    this.passiveLastLiveWorldTime = -1;
    this.inventoryRenderOwner = undefined;
    this.panelSeatIds.clear();
    this.craftTargetUid = null;
    this.oracleTargetUid = null;
    this.oracleRelicQuery = '';
    this.relicStashPage = 0;
    this.vendorCommOpen = null;
    this.vendorCommQuery = '';
    this.liftedGraftKey = null;
    this.bountyPendingTake = null;
    this.bountyFingerprint = '';
    this.bountyTornScraps.length = 0;
    this.artsSupportCache = null;
    this.bagLandingMemo = null;
    this.containerPane.reset();
    this.artsEngraving.reset();
    this.liveSummonStampMemo = null;
    this.itemTipCache.clear();
    this.skillTipCache.clear();
    this.statTooltipCache.clear();
    this.attrTooltipCache.clear();
    this.passiveRefundHoverCache = null;
    this.passiveNodeTipCache = { stamp: '', adjacency: null, entries: new Map() };
    this.passiveHoverKeyMemo = null;
    this.memFlash.clear();
    this.recallReveals.clear();
    this.vendorPages.clear();
    for (const pane of this.skillTreePanes.values()) {
      for (const c of pane.el.querySelectorAll('canvas')) { c.width = 0; c.height = 0; }
      pane.el.replaceChildren();
      this.panelHtml.delete(pane.el);
    }
    prewarmAbilityIconStyle();
  }
  showClassSelect(onPick: (def: ClassDef, modeId?: string, name?: string, kitPicks?: Record<string, string>) => void, onBack?: () => void): void {
    runFlowPanels.showClassSelect.call(this, onPick, onBack);
  }
  showAccountScreen(onClose?: () => void, initialTab?: string): void {
    accountVaultPanel.showAccountScreen.call(this, onClose, initialTab);
  }
  unlockTooltip(id: string): TooltipContent | null {
    return accountVaultPanel.unlockTooltip.call(this, id);
  }
  sealedUnlockTooltip(id: string): TooltipContent | null {
    return accountVaultPanel.sealedUnlockTooltip.call(this, id);
  }
  rumorTooltip(index: number): TooltipContent | null {
    return accountVaultPanel.rumorTooltip.call(this, index);
  }
  toggleCharSheet(seatId?: string, mode: InventoryPageRequest = 'toggle'): void {
    charSheetPanel.toggleCharSheet.call(this, seatId, mode);
  }

  charSheetStructKey = '';
  readSkillMechanic: InspectionReader = (key,source,parent) => {
    const tipOrigin = source.id === 'tooltip' ? tooltipSource() : null;
    if (source.closest('#death-screen') || tipOrigin?.closest('#death-screen')) {
      return key.startsWith('skill/') ? skillReferenceCard(key.slice(6), parent) : mechanicTooltip(key);
    }
    const preRun = !!(source.closest('#class-select, #mu-card, #account-screen, .memory-reveal')
      || tipOrigin?.closest('#class-select, #mu-card, #account-screen, .memory-reveal'));
    const world = preRun ? undefined : this.getWorld();
    const seat = world && world.seats.length
      ? this.panelSeat(source.closest<HTMLElement>('.panel') ?? tipOrigin?.closest<HTMLElement>('.panel') ?? source)
      : undefined;
    if (key.startsWith('skill/')) return skillReferenceCard(key.slice(6),parent,world,seat);
    return contextualMechanicCard(key, { world, seat, source, parentKey: parent });
  };
  skillInspector = new SheetSkillInspector(this.charSheet, () => this.refreshLearnedSkill(), this.readSkillMechanic);
  refreshLearnedSkill(): void {
    charSheetPanel.refreshLearnedSkill.call(this);
  }
  refreshCharSheet(): void {
    charSheetPanel.refreshCharSheet.call(this);
  }
  rarityTagHtml(inst: SkillInstance): string {
    return sharedFormatters.rarityTagHtml.call(this, inst);
  }
  pageSealed(id: string, _seat: Seat): boolean {
    return inventoryBagPanel.pageSealed.call(this, id, _seat);
  }
  toggleInventory(seatId?: string): void {
    inventoryBagPanel.toggleInventory.call(this, seatId);
  }
  openInventory(seatId: string, deferSyncToCaller = false): boolean {
    return inventoryBagPanel.openInventory.call(this, seatId, deferSyncToCaller);
  }
  closeInventory(): void {
    inventoryBagPanel.closeInventory.call(this);
  }


  /** Drawn window and registered page bounds for speech-bubble avoidance. */
  obstructionRects(): { x: number; y: number; w: number; h: number }[] {
    const trayUp = this.menuBar.isTrayOpen();
    const fixedMask = (trayUp ? 1 : 0) | this.panelSurfaces.obstructionMask();
    const pages = this.inventoryPages.entries();
    let pageMask = 0;
    for (let i = 0; i < pages.length; i++) {
      const el = pages[i].el;
      if (el && !el.classList.contains('hidden') && !el.classList.contains(FOLIO_SHELVED_CLASS)) {
        pageMask |= (1 << (i & 30));
      }
    }
    const extraCouchRects = this.couchPanelRects?.();
    if (fixedMask === 0 && pageMask === 0 && (!extraCouchRects || extraCouchRects.length === 0)) {
      EMPTY_OBSTRUCTION_RECTS.length = 0;
      return EMPTY_OBSTRUCTION_RECTS;
    }
    const extraSig = extraCouchRects?.length
      ? extraCouchRects.map(r => `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)}`).join(';')
      : '';
    const key = `${panelMoveEpoch()}|${fixedMask}|${pageMask}|${pages.length}|${window.innerWidth}|${window.innerHeight}|${uiScaleNow() || 1}|${this.panelHtmlRev}|${extraSig}`;
    if (key === this.obstrCacheKey) return this.cachedObstructions;
    const out: { x: number; y: number; w: number; h: number }[] = extraCouchRects ? [...extraCouchRects] : [];
    const add = (el: Element | null): void => {
      if (!el || el.classList.contains('hidden') || el.classList.contains(FOLIO_SHELVED_CLASS)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return; // closed panes measure zero
      out.push({ x: r.left, y: r.top, w: r.width, h: r.height });
    };
    if (trayUp) { const tray = this.menuBar.trayRect(); if (tray) out.push(tray); }
    const obstructions = this.panelSurfaces.obstructions;
    for (let i = 0; i < obstructions.length; i++) {
      if (i === 2) {
        for (let p = 0; p < pages.length; p++) add(pages[p].el);
      }
      add(obstructions[i].el());
    }
    if (obstructions.length <= 2) {
      for (let p = 0; p < pages.length; p++) add(pages[p].el);
    }
    this.obstrCacheKey = key;
    this.cachedObstructions = out;
    return out;
  }
  findItem(uid: number, seat: Seat = this.getWorld().localSeat): ItemInstance | undefined {
    return tooltipBuilders.findItem.call(this, uid, seat);
  }

  /** Rich item card — every line derives live from the instance's rolls, so
   *  a data retune re-prices the tooltip the same instant it re-prices play.
   *  Full tooltipDetail includes the ON-SWAP comparison from the first frame.
   *  `salv` (the armed salvage lane, passed by the INVENTORY binder only):
   *  the hover overlay leads with what the hammer would pay — or the wheel,
   *  on the sell lane — or why the tool refuses (locked / worn). The
   *  keeper's-mark line shows in EVERY mode. */
  itemTipCache = new Map<string, { item: ItemInstance; tip: TooltipContent | null }>();
  itemTooltip(uid: number, extended?: boolean, seat: Seat = this.getWorld().localSeat, salv: 'break' | 'sell' | null = null, resolved?: ItemInstance): TooltipContent | null {
    return tooltipBuilders.itemTooltip.call(this, uid, extended, seat, salv, resolved);
  }
  vendorWareTooltip(uid: number, extended: boolean | undefined, wareKey: string | undefined): TooltipContent | null {
    return tooltipBuilders.vendorWareTooltip.call(this, uid, extended, wareKey);
  }
  vendorGemTooltip(key: string, extended = false): TooltipContent | null {
    return tooltipBuilders.vendorGemTooltip.call(this, key, extended);
  }
  gemOverviewTooltip(kind: string | undefined, id: string | undefined, seat: Seat): TooltipContent | null {
    return tooltipBuilders.gemOverviewTooltip.call(this, kind, id, seat);
  }
  gemItemTooltip(item: ItemInstance, seat: Seat, salv: 'break' | 'sell' | null): TooltipContent | null {
    return tooltipBuilders.gemItemTooltip.call(this, item, seat, salv);
  }
  vestigeTooltip(id: string): TooltipContent | null {
    return tooltipBuilders.vestigeTooltip.call(this, id);
  }
  hasActiveMemFlash(): boolean {
    return inventoryBagPanel.hasActiveMemFlash.call(this);
  }
  refreshPassiveTreeLive(): void {
    passiveTreePanel.refreshPassiveTreeLive.call(this);
  }
  refreshInventory(live = false): void {
    inventoryBagPanel.refreshInventory.call(this, live);
  }
  merchantAnswer(selector: string, block: MerchantBlock, current: () => boolean = () => true): void {
    inventoryBagPanel.merchantAnswer.call(this, selector, block, current);
  }
  merchantTile(address: string, block: MerchantBlock): void {
    inventoryBagPanel.merchantTile.call(this, address, block);
  }
  vendorHoldTarget(el: HTMLElement): ItemHoldTarget | null {
    return inventoryBagPanel.vendorHoldTarget.call(this, el);
  }
  beginLockHold(ev: PointerEvent, uid: number, seatId: string | undefined, pad = false): void {
    inventoryBagPanel.beginLockHold.call(this, ev, uid, seatId, pad);
  }
  endLockHold(): void {
    inventoryBagPanel.endLockHold.call(this);
  }
  paintLockHold(): void {
    inventoryBagPanel.paintLockHold.call(this);
  }
  lockGestureText(): string {
    return inventoryBagPanel.lockGestureText.call(this);
  }
  lockHintHtml(): string {
    return inventoryBagPanel.lockHintHtml.call(this);
  }
  refusedInscription(p: DragPayload, el: HTMLElement, landing: 'socket' | 'card' | 'rack' | 'cell',
    skillId?: string, index = -1): boolean {
    return inventoryBagPanel.refusedInscription.call(this, p, el, landing, skillId, index);
  }

  bagLandingMemo: {
    payload: DragPayload;
    stamp: string;
    map: Map<string, BagLanding>;
    grid: { w: number; h: number; cells: (ItemInstance | null)[]; byUid: Map<number, ItemInstance> };
  } | null = null;

  bagLandingState: {
    grid: HTMLElement;
    box: HTMLElement;
    swapEl: HTMLElement | null;
    cell: HTMLElement | null;
    payload: DragPayload | null;
    x: number;
    y: number;
    w: number;
    h: number;
    cls: string;
    swapUid: number | null;
  } | null = null;

  readonly inlayMotion = new InlayMotion();
  withInlay(panel: HTMLElement, apply: () => void): void {
    inventoryBagPanel.withInlay.call(this, panel, apply);
  }
  socketVestige(uid: number, socket: number, vestigeId: string): void {
    inventoryBagPanel.socketVestige.call(this, uid, socket, vestigeId);
  }
  showSalvage(seatId?: string): void {
    craftingStationsPanel.showSalvage.call(this, seatId);
  }
  closeSalvage(): void {
    craftingStationsPanel.closeSalvage.call(this);
  }
  showFont(seatId?: string): void {
    craftingStationsPanel.showFont.call(this, seatId);
  }
  closeFont(): void {
    craftingStationsPanel.closeFont.call(this);
  }
  showRecall(uid: number, seatId?: string): void {
    craftingStationsPanel.showRecall.call(this, uid, seatId);
  }
  closeRecall(): void {
    craftingStationsPanel.closeRecall.call(this);
  }
  syncRecall(): void {
    craftingStationsPanel.syncRecall.call(this);
  }
  refreshRecall(): void {
    craftingStationsPanel.refreshRecall.call(this);
  }
  refreshFont(): void {
    craftingStationsPanel.refreshFont.call(this);
  }

  // ---------------------------------------------- the milestone tree popup ---
  // (skill-mode trees M1 — §7, the Calling precedent): offered by the world's
  // updateTreePips sweep at a DISCIPLINED CALM only, one skill per offer.
  // Chips speak THE ONE SPEND PREDICATE; "Later" dismisses — the drawer's
  // waiting-pip keeps the truth either way. DIAL: Settings.treePrompt
  // (Options → Gameplay → Ability point prompt), OFF by default.

  // --- THE SALE PROMPT (the Memory QoL pass, 2026-09-12) --------------------
  // A STACKED pouch under the armed scrap wheel asks before it sells: the
  // whole stack goes in one blow (one tile, one click), so a stray click must
  // never quietly liquidate a hoard. The popup prints the exact pay
  // (sellMemoryYield — the engine's own number), carries its own "don't ask
  // again" (Settings.confirmMemorySale — the Options row's twin, persisted
  // beside the account), and the sale itself is the ordinary salvageItem
  // intent down the sell lane. A single unit sells on the plain click.

  memorySellPopup: HTMLDivElement | null = null;
  memorySalePromptDue(item: ItemInstance): boolean {
    return inventoryBagPanel.memorySalePromptDue.call(this, item);
  }
  closeMemorySellPrompt(): void {
    inventoryBagPanel.closeMemorySellPrompt.call(this);
  }
  showMemorySellPrompt(uid: number, seatId?: string): void {
    inventoryBagPanel.showMemorySellPrompt.call(this, uid, seatId);
  }

  treePopup: HTMLDivElement | null = null;
  closeTreePopup(): void {
    skillTreePanel.closeTreePopup.call(this);
  }
  showTreePopup(seatId: string, skillId: string): void {
    skillTreePanel.showTreePopup.call(this, seatId, skillId);
  }
  salvageLaneFor(panel: HTMLElement): 'break' | 'sell' | null {
    return craftingStationsPanel.salvageLaneFor.call(this, panel);
  }
  cancelSalvageMode(seatId: string): boolean {
    return craftingStationsPanel.cancelSalvageMode.call(this, seatId);
  }
  salvageCancelHint(): string {
    return craftingStationsPanel.salvageCancelHint.call(this);
  }
  applyBreakChrome(): void {
    craftingStationsPanel.applyBreakChrome.call(this);
  }
  essSumText(costs: (EssenceCost | null)[]): string {
    return sharedFormatters.essSumText.call(this, costs);
  }
  requestFitting(action: Extract<import('../net/intent').MetaAction,
    { t: 'equipItem' | 'unequipItem' | 'dropItem' }>): void {
    craftingStationsPanel.requestFitting.call(this, action);
  }
  showWorkshopBlock(panel: HTMLElement, block: WorkshopBlock): void {
    craftingStationsPanel.showWorkshopBlock.call(this, panel, block);
  }
  playWorkshop(panel: HTMLElement, kind: WorkshopCue['kind']): void {
    craftingStationsPanel.playWorkshop.call(this, panel, kind);
  }
  onCargo(panel: HTMLElement, target: HTMLElement | null, apply: () => void): void {
    craftingStationsPanel.onCargo.call(this, panel, target, apply);
  }
  onSalvage(panel: HTMLElement, target: HTMLElement | null, apply: () => void): void {
    craftingStationsPanel.onSalvage.call(this, panel, target, apply);
  }
  refreshSalvage(): void {
    craftingStationsPanel.refreshSalvage.call(this);
  }

  // -------------------------------------------------------- the bestiary book
  // The Tracker's ledger: one page per eligible kind in the LIVE registry
  // (data/bestiary.ts derives the list — new monsters bind themselves in).
  // A page darkens to '???' until first blood, then reveals in STUDY TIERS
  // as account-lifetime kills accrue; the full threshold MASTERS it.

  /** The open entry's live-portrait animation frame (0 = none running). */
  bestiaryAnim = 0;
  showBestiary(seatId?: string): void {
    townParleyPanels.showBestiary.call(this, seatId);
  }
  closeBestiary(): void {
    townParleyPanels.closeBestiary.call(this);
  }
  monsterGlyph(def: MonsterDef, dark: boolean): string {
    return sharedFormatters.monsterGlyph.call(this, def, dark);
  }
  monsterPortraitHtml(def: MonsterDef, dark: boolean, size: number, live = false): string {
    return sharedFormatters.monsterPortraitHtml.call(this, def, dark, size, live);
  }
  actorPortraitHtml(a: Actor, size: number): string {
    return sharedFormatters.actorPortraitHtml.call(this, a, size);
  }
  classPortraitHtml(cls: ClassDef, size: number): string {
    return sharedFormatters.classPortraitHtml.call(this, cls, size);
  }
  paintPortraitsIn(root: HTMLElement): void {
    sharedFormatters.paintPortraitsIn.call(this, root);
  }
  refreshBestiary(): void {
    townParleyPanels.refreshBestiary.call(this);
  }
  showOracle(seatId?: string): void {
    craftingStationsPanel.showOracle.call(this, seatId);
  }
  closeOracle(): void {
    craftingStationsPanel.closeOracle.call(this);
  }
  refreshOracle(): void {
    craftingStationsPanel.refreshOracle.call(this);
  }
  showVendor(seatId?: string): void {
    craftingStationsPanel.showVendor.call(this, seatId);
  }
  closeVendor(reenterDialogue = true): void {
    craftingStationsPanel.closeVendor.call(this, reenterDialogue);
  }
  showBorough(folkId: number): void {
    townParleyPanels.showBorough.call(this, folkId);
  }
  closeBorough(): void {
    townParleyPanels.closeBorough.call(this);
  }
  paintBoroughReceipt(): void {
    townParleyPanels.paintBoroughReceipt.call(this);
  }
  refreshBorough(): void {
    townParleyPanels.refreshBorough.call(this);
  }
  refreshVendor(): void {
    craftingStationsPanel.refreshVendor.call(this);
  }
  classSkillTooltip(skillId: string): TooltipContent | null {
    return tooltipBuilders.classSkillTooltip.call(this, skillId);
  }
  learnedListHtml(): string {
    return artsGrimoirePanel.learnedListHtml.call(this);
  }
  syncArtsMarquees(container: HTMLElement): void {
    artsGrimoirePanel.syncArtsMarquees.call(this, container);
  }
  syncArtsSupportMask(): void {
    artsGrimoirePanel.syncArtsSupportMask.call(this);
  }
  paintSelectedArt(seat: Seat, replaced = false): void {
    artsGrimoirePanel.paintSelectedArt.call(this, seat, replaced);
  }

  scheduleArtsMarqueeSync = (): void => {
    if (!this.skillsOpen || this.artsMarqueeRaf) return;
    this.artsMarqueeRaf = requestAnimationFrame(() => {
      this.artsMarqueeRaf = 0;
      if (this.skillsOpen) this.syncArtsMarquees(this.buildPanel);
    });
  };
  wireLearnedList(container: HTMLElement, refresh: () => void): void {
    artsGrimoirePanel.wireLearnedList.call(this, container, refresh);
  }
  toggleTree(seatId?: string, mode: InventoryPageRequest = 'toggle'): boolean {
    return passiveTreePanel.toggleTree.call(this, seatId, mode);
  }
  closeTree(): void {
    passiveTreePanel.closeTree.call(this);
  }
  dismissFullWindowTree(seatId?: string): boolean {
    return passiveTreePanel.dismissFullWindowTree.call(this, seatId);
  }

  treeBoxMemo = new Map<string, { minX: number; minY: number; w: number; h: number }>();
  centerTreeOnStart(): void {
    passiveTreePanel.centerTreeOnStart.call(this);
  }

  astrolabeService: string | null = null;
  passiveTreeArtStamp = '';
  passiveSearchTextMemo = new WeakMap<PassiveNode, string>();
  defaultStdNodeMarkupMemo = new WeakMap<PassiveNode, string>();
  passivePrewarmScheduled = false;
  passivePrewarmTimer = 0;
  passivePrewarmNodeCursor = 0;
  passiveDataPrewarmed = false;
  passiveLastLiveWorldTime = -1;
  passiveLivePlayFrames = 0;
  treeViewportInteractive = false;
  staticRealmGraphMemo = new Map<string, {
    stdNodes: PassiveNode[];
    stdClearNodes: { node: PassiveNode; x: number; y: number; radius: number }[];
    stdEdges: { a: PassiveNode; b: PassiveNode; skel: boolean; len: number; key: string; routeKey: string; inactiveHtml: string }[];
    stdEdgesByKey: { a: PassiveNode; b: PassiveNode; skel: boolean; len: number; key: string; routeKey: string; inactiveHtml: string }[];
    allInactiveEdgesHtml: string;
    inactiveEdgeChunks: string[];
    formattedEdgeCursor: number;
    edgeChunkBuf: string;
    edgeChunkCount: number;
    stdClearEdges: (readonly [PassiveNode, PassiveNode])[];
    passiveRoutes: ReturnType<typeof passiveTreeRoutes>;
    skelMap: Map<string, boolean>;
  }>();
  passiveTreeDomCache: {
    key: string;
    artStamp: string;
    vocationsKey: string;
    layered: boolean;
    svg: SVGSVGElement;
    owner: Seat;
    stage?: TreeViewportStage;
    astrolabe?: PassiveAstrolabe;
    rotation: StarRingRotations;
    seams: { baseA: string; baseB: string; route: PassiveRouteView }[];
    firstNodeEl: Element | null;
    nodes: Map<string, { stateKey: string; g: Element | null; circle: SVGCircleElement; node: PassiveNode }>;
    routes: Map<string, PassiveRouteView>;
    vocationEdges: { a: string; b: string; color: string; active: boolean; g: SVGGElement; backings: SVGLineElement[]; faces: SVGLineElement[] }[];
    vocationGates: { vid: string; open: boolean; g: SVGGElement; backings: SVGLineElement[]; faces: SVGLineElement[] }[];
    baseSearchEdges: SVGElement[];
    searchEdges: SVGElement[];
  } | null = null;

  pendingTreePrewarmTimer = 0;
  pendingTreeLockRaf = 0;
  pendingTreePrewarmSvg: SVGSVGElement | null = null;
  pendingTreePrewarmSlices: (AstrolabeMountSlice & { index: boolean })[] = [];
  pendingTreePrewarmCursor = 0;
  pendingTreePrewarmConsume: ((slice: AstrolabeMountSlice & { index: boolean }) => void) | null = null;
  pendingTreePrewarmFinalize: ((immediateLock: boolean) => void) | null = null;
  cancelPendingTreePrewarm(): void {
    passiveTreePanel.cancelPendingTreePrewarm.call(this);
  }
  invalidatePassiveTreeDomCache(): void {
    passiveTreePanel.invalidatePassiveTreeDomCache.call(this);
  }
  isWorldCanvasOccluded(): boolean {
    return passiveTreePanel.isWorldCanvasOccluded.call(this);
  }
  tickPassiveTreePrewarm(): void {
    passiveTreePanel.tickPassiveTreePrewarm.call(this);
  }
  refreshTree(prewarm = false): void {
    passiveTreePanel.refreshTree.call(this, prewarm);
  }
  applyTreeSearch(): void {
    passiveTreePanel.applyTreeSearch.call(this);
  }

  lastTreeFullWindow: boolean | null = null;
  stopTreeResize(): void {
    passiveTreePanel.stopTreeResize.call(this);
  }
  reachNode(svg: SVGSVGElement, selector: string, e: MouseEvent): SVGElement | null {
    return passiveTreePanel.reachNode.call(this, svg, selector, e);
  }

  passiveRefundHoverCache: {
    key: string;
    refundable: Set<string>;
    refusals: Map<string, string | null>;
  } | null = null;
  passiveNodeTipCache: {
    stamp: string;
    adjacency: ReturnType<typeof rotatedPassiveAdjacency> | null;
    entries: Map<string, TooltipContent | null>;
  } = { stamp: '', adjacency: null, entries: new Map() };

  passiveHoverKeyMemo: {
    seatId: string;
    classId: string;
    allocSize: number;
    middle: number;
    outer: number;
    vocCount: number;
    choiceKeys: number;
    choiceTotal: number;
    key: string;
  } | null = null;
  liveSummonStampMemo: {
    world: World;
    time: number;
    hero: World['player'];
    golemMask: number;
    beastStance: string;
  } | null = null;
  closeChoicePopup(): void {
    passiveTreePanel.closeChoicePopup.call(this);
  }

  /** Deal a CHOICE NODE's options in a small popup above the node. Each
   *  option button dispatches the ordinary allocate intent with its optionId;
   *  legality labels come from the SAME rule the engine enforces
   *  (choiceLockReason), so the popup can never promise what the host would
   *  refuse. Multi-pick nodes re-open until their deal is spent. */
  treeSvgOrigin: { left: number; top: number; width: number; height: number } | null = null;
  passiveNodeTooltip(nodeId: string, extended?: boolean): TooltipContent | null {
    return passiveTreePanel.passiveNodeTooltip.call(this, nodeId, extended);
  }
  openSkillTreePanes(): SkillTreePane[] {
    return skillTreePanel.openSkillTreePanes.call(this);
  }
  openSkillTree(skillId: string, seatId?: string): void {
    skillTreePanel.openSkillTree.call(this, skillId, seatId);
  }
  closeSkillTree(skillId?: string): void {
    skillTreePanel.closeSkillTree.call(this, skillId);
  }
  skillTreeLinkHtml(inst: SkillInstance, content: string, classes = ''): string {
    return skillTreePanel.skillTreeLinkHtml.call(this, inst, content, classes);
  }
  empowermentBudgetHtml(inst: SkillInstance): string {
    return skillTreePanel.empowermentBudgetHtml.call(this, inst);
  }
  treeLevelBarHtml(inst: SkillInstance, width = 110): string {
    return skillTreePanel.treeLevelBarHtml.call(this, inst, width);
  }
  skillTreePointTooltip(skillId: string, point: number, seat: Seat, extended?: boolean): TooltipContent | null {
    return skillTreePanel.skillTreePointTooltip.call(this, skillId, point, seat, extended);
  }
  refreshSkillTree(skillId?: string): void {
    skillTreePanel.refreshSkillTree.call(this, skillId);
  }
  toggleMap(seatId?: string): void {
    worldMapPanel.toggleMap.call(this, seatId);
  }
  showCaravan(seatId?: string): void {
    townParleyPanels.showCaravan.call(this, seatId);
  }
  closeCaravan(): void {
    townParleyPanels.closeCaravan.call(this);
  }
  showSail(): void {
    townParleyPanels.showSail.call(this);
  }
  closeSail(): void {
    townParleyPanels.closeSail.call(this);
  }
  refreshSail(): void {
    townParleyPanels.refreshSail.call(this);
  }
  showBounties(seatId?: string, boardId?: string): void {
    bountyBoardPanel.showBounties.call(this, seatId, boardId);
  }
  closeBounties(): void {
    bountyBoardPanel.closeBounties.call(this);
  }
  refreshBounties(): void {
    bountyBoardPanel.refreshBounties.call(this);
  }
  showHold(): void {
    townParleyPanels.showHold.call(this);
  }
  closeHold(): void {
    townParleyPanels.closeHold.call(this);
  }
  refreshHold(): void {
    townParleyPanels.refreshHold.call(this);
  }
  refreshCaravan(): void {
    townParleyPanels.refreshCaravan.call(this);
  }
  showMercMenu(): void {
    townParleyPanels.showMercMenu.call(this);
  }
  closeMercMenu(): void {
    townParleyPanels.closeMercMenu.call(this);
  }
  refreshMercMenu(): void {
    townParleyPanels.refreshMercMenu.call(this);
  }
  showVocationMenu(): void {
    townParleyPanels.showVocationMenu.call(this);
  }
  closeVocationMenu(): void {
    townParleyPanels.closeVocationMenu.call(this);
  }

  vocationTopicsCache = new Map<string, readonly string[]>();
  vocationSignatureTopics(vocationId: string): readonly string[] {
    return passiveTreePanel.vocationSignatureTopics.call(this, vocationId);
  }
  refreshVocationMenu(): void {
    townParleyPanels.refreshVocationMenu.call(this);
  }
  isMapGestureHeld(): boolean {
    return worldMapPanel.isMapGestureHeld.call(this);
  }

  mapGraphCache: {
    world: World;
    key: string;
    edgesAndStubs: string;
    nodes: string;
    cards: string;
    veilClip: string;
    shown: ZoneDef[];
    known: ZoneDef[];
    visibleSet: Set<string>;
  } | null = null;
  mapMarkersByZone = new Map<string, ReturnType<typeof collectMarkers>>();
  mapMarkersSynced = false;
  mapLiveSignature(world: World): string {
    return worldMapPanel.mapLiveSignature.call(this, world);
  }
  syncMapHeroPinAndStatus(world: World): void {
    worldMapPanel.syncMapHeroPinAndStatus.call(this, world);
  }
  refreshMap(): void {
    worldMapPanel.refreshMap.call(this);
  }
  atlasInputs(world: World, dim: string): { preview: AtlasChartInput; base: AtlasChartInput; window: AtlasChartInput | null } | null {
    return worldMapPanel.atlasInputs.call(this, world, dim);
  }
  syncAtlas(svg: SVGSVGElement): void {
    worldMapPanel.syncAtlas.call(this, svg);
  }

  mapBearings: BearingTarget[] = [];
  mapViewBox(): string {
    return worldMapPanel.mapViewBox.call(this);
  }
  showGuestDeath(recap: DeathRecap | undefined, onContinue: () => void, impression?: import('../data/sagaArt').SagaImpression): void {
    runFlowPanels.showGuestDeath.call(this, recap, onContinue, impression);
  }

  deathMintTimer = 0;
  showDeath(reck: RunReckoning, onDone: () => void, revealSec = 0): void {
    runFlowPanels.showDeath.call(this, reck, onDone, revealSec);
  }
  showChronicle(onClose?: () => void): void {
    accountVaultPanel.showChronicle.call(this, onClose);
  }
  showSkillGraftPick(onPick: (skillId: string | null) => void): void {
    accountVaultPanel.showSkillGraftPick.call(this, onPick);
  }
  showEscapeMenu(): void {
    runFlowPanels.showEscapeMenu.call(this);
  }
  hideEscapeMenu(): void {
    runFlowPanels.hideEscapeMenu.call(this);
  }
  disarmRebind(): void {
    runFlowPanels.disarmRebind.call(this);
  }
  renderOptions(root: HTMLElement, onBack: () => void): void {
    runFlowPanels.renderOptions.call(this, root, onBack);
  }
  setContinueSave(save: CharacterSave | null): void {
    runFlowPanels.setContinueSave.call(this, save);
  }
  setStartMenuNotice(notice: string | undefined): void {
    runFlowPanels.setStartMenuNotice.call(this, notice);
  }
  showStartMenu(onStart: (d: ClassDef, modeId?: string) => void,
    onContinue: (s?: CharacterSave | null) => void,
    onCoop?: () => void,
    onRoster?: (e: RosterEntry) => void,
    notice?: string): void {
    runFlowPanels.showStartMenu.call(this, onStart, onContinue, onCoop, onRoster, notice);
  }
  renderStartMenu(): void {
    runFlowPanels.renderStartMenu.call(this);
  }
  async exitGame(): Promise<void> {
    return runFlowPanels.exitGame.call(this);
  }
  showExpeditionSetup(onDone: () => void): void {
    runFlowPanels.showExpeditionSetup.call(this, onDone);
  }

  hideAll(): void {
    this.menuBar.closeTray();
    this.couchPanelHideAll?.();
    this.cancelPendingTreePrewarm();
    if (this.artsMarqueeRaf) { cancelAnimationFrame(this.artsMarqueeRaf); this.artsMarqueeRaf = 0; }
    if (this.deathMintTimer) { window.clearInterval(this.deathMintTimer); this.deathMintTimer = 0; }
    if (this.treeFullWindow) this.closeTree();
    this.vaultPressCleanup?.();
    this.memoryReveal.close();
    this.closeWardrobeView();
    this.closeCodexView();
    this.closeVendor(false);
    this.conversation?.reset(); this.conversationSpeakerId = null;
    this.closeInventory();
    this.closeSkillTree();
    dndCancel(); // also clear gestures on panels outside inventory
    this.closeSalvage();
    this.closeFont();
    this.closeRecall();
    this.closeOracle();
    this.closeBestiary();
    this.closeBorough();
    this.closeBounties();
    this.closeCaravan();
    this.closeSail();
    this.closeHold();
    this.closeMercMenu();
    this.closeChoicePopup();
    this.closeTreePopup();
    this.closeMemorySellPrompt();
    this.hideStoryCard();
    this.mapOpen = false;
    if (this.chartTimer) { window.clearTimeout(this.chartTimer); this.chartTimer = 0; }
    this.vocationOpen = false;
    this.classSelect.classList.add('hidden');
    this.charSheet.classList.add('hidden');
    this.worldMap.classList.add('hidden');
    this.vocationMenu.classList.add('hidden');
    this.deathScreen.classList.add('hidden');
    this.accountScreen.classList.add('hidden');
    this.escapeMenu.classList.add('hidden');
    this.startMenu.classList.add('hidden');
    this.expeditionSetup.classList.add('hidden');
    this.closeMuClassCard(); // the offered contract's chrome + muOffer clear with the card
    this.escapeMenuOpen = false;
    this.escRefresh = null;
    this.storageMotion.stop();
    this.salvageMotion.stop();
    this.workshopMotion.stop();
    this.workshopBlockMotion.stop();
    this.memoryBlockMotion.stop();
    this.merchantMotion.stop();
    this.homecomingMotion.stop();
    this.oathMotion.stop();
    this.branchMotion.stop();
    this.inscriptionMotion.stop();
    this.starBlockMotion.stop();
    this.quayMotion.stop();
    this.pledgeMotion.stop();
    this.cargoMotion.stop();
    this.inlayMotion.stop();
    this.waystarMotion.stop();
    // Every menu-kind timeflow hold dies with its surface — hideAll is the
    // belt under every "all panels clear" path (run start, death, resets).
    this.getWorld().timeflow.releaseKind('menu');
    this.folio.sync(); // every leaf closed — the books dissolve now, not next frame
    this.disarmRebind();
    clearInspection();
    hideTooltip();
  }
}
