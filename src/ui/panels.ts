import { nextEnemyRankStyle } from '../meta/enemyDisplay';
import { BOROUGH_MOMENTS } from '../data/boroughArt';
import { paintBorough } from '../render/vis/borough';
import { chamberGroupHint } from '../render/vis/supportCounters';
import { storageKey } from '../buildProfile';
import { supportEmblemUrl } from '../render/vis/supportEmblems';
import { supportCaption, supportMarks } from '../engine/supportPresentation';
import { SAVE_EXIT_DESTINATIONS, requestAppExit, type SaveExitDestination } from './exitMenu';
import { flushPendingDiskSaves } from '../meta/persistence';
import { hollowWakeBrand, hollowWakeMenuHeader } from './brand';
import type { SceneCardSpec } from '../data/scenes';
import { renderSideScreen, sideScreenContext, captureSideScreenFocus } from './sideScreen';
import { SIDE_SCREENS } from './sideScreenConfig';
import { frontScreenHtml, bindFrontScreen, setFrontEntrance } from './frontScreen';
import { showCrashHistory } from './errorOverlay';
import { newCodexState, renderCodex } from './codex';
import { configureSkillArtwork, skillIconSvg, supportIconFace } from '../render/skillIcons';
import { passiveTreeArtAnchor, passiveTreeArtSvg } from './passiveTreeArt';
import { passiveTreeEdge } from './passiveTreeEdges';
import { passiveTreeRoutes, passiveTreeRouteArt, passiveRouteKey, highlightPassiveRoutes, invalidatePassiveRouteHighlights, refreshPassiveRouteHighlightOverlay, seedPassiveRouteHighlights } from './passiveTreeRoutes';
import { TreeViewportStage, type ViewBoxRect } from './treeViewportStage';
import { passiveTreeNodeRadius } from '../data/passiveTreePresentation';
import { PASSIVE_TREE_ROUTE_CFG, PASSIVE_TREE_VIEW_CFG } from '../data/passiveTreeLayoutConfig';
import { passiveNodeArt } from './passiveNodeArt';
import { resolvePassiveNodeVisual } from './passiveNodeConfig';
import { VOCATION_LAYOUT_CFG } from '../data/vocationLayouts';
import { MemoryReveal } from './memoryReveal';
import { buildFrontScreenBanners, foundationalRepertoireVaultHtml, vaultBannerAltarHtml } from './memoryBannersView';
import { ensureVaultDefaultBanner, selectMemoryBanner } from '../meta/memoryBanners';
import { storedSupportsHtml } from './storedSupports';
import { empowermentPassive, empowermentPoints, empowermentRank, hasEmpowermentPassive, skillInstanceName, treeAbilityNodes, treeInstanceNodeRanks, treePointBudget } from '../engine/skillEmpowerment';
import { skillMergePlan } from '../engine/skillMerge';
import { SKILL_EMPOWERMENT } from '../data/skillEmpowerment';
import { oracleReliquaryHtml, oracleReliquaryResultsHtml } from './reliquary';
import { RELIC_COPY } from './reliquaryPresentation';
import { planRelicStorage } from '../engine/accountReliquary';
import { personalStashHtml, STASH_CELL_PX } from './stash';
import { emptyStash, personalStashEntries, planStashMove } from '../engine/stash';
import { RELIC_STASH, STASH_DEFS } from '../data/stashes';
import { gridBlock } from '../engine/storageBlock';
import { StorageMotion } from './storageMotion';
import { renderWardrobe } from './wardrobe';
import { applyInterfaceStyle, decorateInventoryPanel } from './interfaceStyle';
import { disposalFittingHtml } from './disposalFittings';
import { presentInterfaceView } from './interfacePage';
import { BUILD_PANEL_CFG, buildPanelSeat, buildRibbonSeat } from './buildPanels';
import { InventoryEntrance, openPackFilm } from './inventoryEntrance';
import { BagSearch, bagSearchHtml, bagSearchToggleHtml } from './bagSearch';
import { ArtsEngraving, decorateArtCard } from './artsEngraving';
import { openArtsFilm } from './artsEntrance';
import { openCharacterFilm } from './characterEntrance';
import { openPassiveFilm } from './passiveEntrance';
import { BranchVeil } from './branchVeil';
import { ServiceWorkspace } from './serviceWorkspace';
import { independentPanelSeat } from './panelPlacement';
import { MemoryRecallBatch, MEMORY_RECALL_UI_CFG, requestMemoryRecall } from './memoryRecall';
import { RecallMotion, recallStatus } from './recallMotion';
import { facetMark, memoryWisp, signOf } from '../render/vis/recallArt';
import type { DialogueUI } from './dialogue';
import { DIALOGUE_CFG } from '../data/dialogue';
import { supportCompatibilityHtml } from './supportCompatibility';
import { swapReadinessText } from './swapReadiness';
// ---------------------------------------------------------------------------
// DOM panels: class selection, character sheet, skill book (unlock / level /
// socket support gems), passive tree, death screen.
//
// All panels are generated from the data registries, so new attributes,
// stats, skills, supports, passives, and classes appear here automatically.
// ---------------------------------------------------------------------------

import { clamp, mixHex } from '../core/math';
import { showWaypointBlock } from './waypointBlock';
import { bestiarySubject, portraitDefOf } from '../render/bestiaryPortrait';
import { replenishingDelivery } from '../engine/replenishment';
import { instanceBaseTags } from '../engine/skills';
import { DEV } from '../config';
import {
  ATTRIBUTES, ATTRIBUTE_IDS, STAT_DEFS, attributeRequirementText,
  type AttributeId, type DamageType,
} from '../engine/stats';
import { SHEET_VITALS, sheetTabs } from '../data/sheet';
import { resistValue } from '../engine/damage';
import { chargeLabel } from '../engine/charges';
import {
  crewBoardingOpen, crewSkillsServed, effectiveSkillLevel, essenceTierForLevel, instanceChargeCost, SKILL_LEVEL_BANDS, SKILL_RARITIES, skillMaxLevel,
  socketsWithGrafts, treeNodeRefusal, treeSpentBranch,
  type SkillDef, type SkillInstance, type SkillRarity, type SkillTreeNode, type SupportInstance,
} from '../engine/skills';
import { resolveVein, supportBaseActive, type SupportRolled } from '../engine/supportbase';
import { EQUIP_SLOTS, ITEM_RARITIES, SLOT_BY_ID, slotsForCategory, socketCap, type EquipSlotDef, type ItemInstance } from '../engine/items';
import { bagSkillSupport, findBagGem, freeCellCount, packSkillGemPayload, packSupportGemPayload, skillGemPayloadOf, skillOfGemItem, supportGemPayloadOf, supportOfGemItem } from '../engine/gemitems';
import {
  memoryProvenanceLabel, MEMORY_CFG, MEMORY_KINDS, memoryFacets,
  memoryGroups, memoryKindOf, type MemoryKind, type MemoryRecallResult,
} from '../engine/memories';
import { GEM_DROP_CFG } from '../engine/loot';
import { bagBoard } from '../engine/inventory';
// THE CONTAINER FABRIC (engine/containers.ts): the side boards' face lives in
// ui/containerPane.ts; the panel only seats it, routes its gestures and
// resolves carried pieces through the one lookup (findCarried).
import { ContainerPane } from './containerPane';
import { InventoryPages, type InventoryPage, type InventoryPageRequest } from './inventoryPages';
import { questRewardHtml, questImbueHtml } from './questRewards';
import { containerOriginOf, findCarried, originContainerId } from '../engine/containers';
import { CONTAINER_DEFS } from '../data/containers';
import { BAG_SORT_MODES, type BagSortDir } from '../engine/bagsort';
import { equipmentFaceHtml, itemFaceHtml, supportBadgeHtml } from '../render/itemIcons';
import { iconSvg } from './icons';
import { ARTWORK_CATALOGUES, artworkUrl } from './artworkCatalogues';
import { ABILITY_ICON_VIEW, abilityArtworkImage, abilityArtworkUrl, replaceAbilityPanelHtml, prewarmAbilityIconStyle } from '../render/abilityArtwork';
import { PortalButton } from './portalbutton';
import { ItemHoldController, type ItemHoldTarget } from './itemhold';
import { VESTIGES, VESTIGE_LIST } from '../data/vestiges';
import { InlayMotion } from './inlayMotion';
import { CounterMotion } from './counterMotion';
import { MerchantMotion } from './merchantMotion';
import type { MerchantBlock } from '../engine/merchantBlock';
import { HomecomingMotion } from './homecomingMotion';
import { OathMotion } from './oathMotion';
import { StarBlockMotion } from './starBlockMotion';
import { InscriptionMotion, type InscriptionBlock } from './inscriptionMotion';
import { BranchMotion } from './branchMotion';
import { TRACE_CFG, traceSlipCapFor } from '../engine/trace';
import { ForgeMotion } from './forgeMotion';
import { QuayMotion } from './quayMotion';
import { PledgeMotion } from './pledgeMotion';
import { hydrateAbilityIcons } from '../render/abilityArtwork';
import { SlateMotion } from './slateMotion';
import { CargoMotion } from './cargoMotion';
import { cargoGuard } from '../engine/cargoSignal';
import { SalvageMotion, lastSalvageDetails } from './salvageMotion';
import { WorkshopMotion } from './workshopMotion';
import { FontRiteMotion, riteDetails } from './fontRiteMotion';
import type { WorkshopBlock, WorkshopCue } from '../engine/workshop';
import { WorkshopBlockMotion } from './workshopBlockMotion';
import { mergeBlock, type MemoryBlock } from '../engine/memoryBlock';
import { MemoryBlockMotion } from './memoryBlockMotion';
import { affixLineValue, compareItemMods, describeItem, itemGridSize, itemLevelReq, type ModCompareRow } from '../engine/itemgen';
import { modTriggerReferences } from '../engine/procReference';
import { artName, clearInspection, inspectionLink, InspectableTooltips, type InspectionReader } from './inspectableTooltips';
import { skillReferenceCard } from './skillReferenceCard';
import { contextualMechanicCard, formatLiveSheetStat } from './contextualMechanicCard';
import { inspectedItemModifier, itemModifierText, linkedDescription, mechanicProse, mechanicText, mechanicTooltip, modifierHtml, supportDescription, supportRollHtml, tooltipLinks } from './mechanicReference';
import { configureInspection, inspectionEnabled, inspectionGestureHeld, syncInspectHost } from './inspectionMode';
import { OPTIONS_TABS, labelOptionControls, optionsNavigation, type OptionsTab } from './optionsNavigation';
import { inspectionTopic, modifierTopics, previewMechanics, skillMechanics, skillReferenceKey, skillTreeNodeTopics, statRuleTopics, supportReferenceKey } from '../meta/mechanics';
import { PASSIVE_NODE_DETAILS, type PassiveDetailRow } from '../data/passiveDetails';
import {
  GOLEM_INVOCATIONS, PACK_CONDUCT_STANCES,
  formatGolemInvocationLine, formatPackConductLine, formatStanceDanceLine,
  golemInvocationScale,
} from '../engine/passiveBoonSpec';
import { ITEM_BASES } from '../data/itembases';
import {
  ABILITY_ESSENCE_CFG, ABILITY_ESSENCES, abilityEssenceOfTier, ESSENCES, ESSENCE_IDS,
  ESSENCE_VALUE_LABEL, FONT_CFG, skillLevelAbilityCost,
  type AbilityCost, type EssenceCost, type EssenceId,
} from '../data/essences';
import {
  CRAFT_CFG, craftableAffixesFor, craftedCount, expertiseProgress, expertiseRank,
  salvageItemYield, salvageSkillYield, salvageSupportYield,
  sellItemYield, sellMemoryYield, sellSkillYield, sellSupportYield,
} from '../engine/crafting';
import { SKILLS, SKILL_LIST } from '../data/skills';
import { mimicEntries } from '../engine/mimic';
import {
  BESTIARY_CFG, bestiaryKills, bestiaryList, bestiaryReveals,
  bestiaryThreshold, bestiaryTotals, spectreAttunable,
} from '../data/bestiary';
import { sceneDue } from '../engine/scenes';
import { dndCancel, dndCarried, dndRefreshHover, dndSwallowClick, registerDragSource, registerDropTarget, type DragPayload } from './dnd';
import { isPadPointerId } from './padpointer';
import { applyUiScale, uiScaleNow } from './uiScale';
import { bindFolioKeys, FolioCore, FolioStrip, FOLIO_SHELVED_CLASS, installFolioStyles, type FolioLeafSpec } from './folio';
import type { TownSiteId } from '../data/townBuild';
import type { SuiteStation } from '../data/suites';
import { RENDER_SCALE_CFG } from '../render/renderScale';
import { CAMERA_MODES } from '../render/camera';
import { FACTIONS, MONSTERS, defDensity, type MonsterDef } from '../data/monsters';
import { heftTierOf } from '../engine/mass';
import { DEFENSE_CFG } from '../engine/defense';
import type { Actor } from '../engine/actor';
import { formatPreviewMetric, previewSkill, type PreviewRow, type SkillPreview } from '../engine/skillPreview';
import { SheetSkillInspector } from './sheetSkillDrawer';
import { installUiPressGuard, uiPressHeld } from './uiPressGuard';
import {
  drawPortraitInto, paintPortrait, portraitSubjectOf,
  type PortraitSubject,
} from '../render/vis/portrait';
import { VIS_CFG } from '../render/vis/visConfig';
import { CLASSES, type ClassDef } from '../data/classes';
import { classStartNode, PASSIVE_ADJACENCY, PASSIVE_NODES, STAR_CENTER, vocationGateNodeId, vocationGateOpen, type PassiveNode } from '../data/passives';
import {
  canRotateStarRing, remapCrossSeamEdge, rotatedPassiveAdjacency, starNodeRing, starSocketRings,
  sanitizeRingRotations, type StarRingBand, type StarRingRotations,
} from '../data/passiveRingRotation';
import { AstrolabeLayers, PassiveAstrolabe, astrolabeControls, astrolabeTracks, ringInView, updateAstrolabeControls, type AstrolabeMountSlice } from './passiveAstrolabe';
import { nearestTreeTarget, seedTreeProximityCircles, invalidateTreeProximity } from './treeProximity';
import { CHOICE_GROUPS, PASSIVE_CHOICE_CFG, choiceDealClaimant, choiceDealSpent, choiceGroupOf, choiceLockReason, choiceNodeLocked, choiceOptionOf, choicePickLimit, choiceSearchText, chosenOf, graftSourcesOf, nodeChoiceOpen } from '../data/passiveChoices';
import { passiveRefund, refundablePassiveIds } from '../engine/passiveRefund';
import { MAIN_REALM, PASSIVE_REALMS, openRealms, realmIdOf, realmOf, realmOpen } from '../data/passiveRealms';
import { SUPPORTS, SUPPORT_LIST } from '../data/supports';
import { VOCATIONS, vocationRootId } from '../data/vocations';
import { BIOMES, biomeOf } from '../world/biomes';
import {
  floatKindOn, noticeChannelOn, NOTICE_ANCHORS,
} from '../world/bulletins';
import { DAMAGE_NUMBER_SCOPES } from '../world/damageText';
import { boundaryGateOf } from '../data/boundaryGates';
import { dimensionDef } from '../world/dimensions';
import { collectMarkers } from '../world/mapMarkers';
import { mapBearingsSvg, type BearingTarget } from './mapBearings';
import { zoneInfoFor, type ZoneInfoEntry } from '../world/zoneInfo';
import type { Seat, VendorEntry, VendorHoldRow, World } from '../engine/world';
import { COUCH_CFG } from '../data/couch';
import { HOLD_CLASSES } from '../data/harborholds';
import {
  accountLevelThreshold, featureEnabled, FEATURE, isClassUnlocked, isSkillUnlockedForDrop, isVaultAvailable,
  isSupportUnlockedForDrop, gemDropKey, META_CURRENCY_LABEL, selectableSlotCount,
  sealReckoning, type Account, type RunRecord,
} from '../meta/account';
import {
  allUnlockables, applyUnlock, availableUnlocks, classUnlockFor, INVEST_CFG, investedToward,
  investUnlock, isUnlockOwned, maxSlotCount, remainingCost,
  resurrectUnlockId, sealedUnlocks, settleClassUnlocks, shroudedClassUnlocks, unlockCompleted,
  acknowledgeClassUnlock, classRumorRead, classUnlockProgress,
  VAULT_KIND_LABELS, vaultSeatOf, vaultSectionLabel, vaultSectionsFor, vaultShelfCensus, vaultStripVisible,
  ownedUnlockById,
  type Unlockable,
} from '../meta/unlocks';
// THE MENU BAR (ui/menubar.ts): the HUD's Menu button + tray; its pages are
// data/menu.ts rows (the side-effect import registers them before the bar
// is built) folded by engine/menu.ts; menuVerbs() below is the host table.
import { MenuBar, type CssRect, type MenuVerb } from './menubar';
import { WaystarMotion } from './waystarMotion';
import { MENU_ANCHORS } from './menuConfig';
import { PORTAL_ANCHORS, PORTAL_VISIBILITY } from './portalConfig';
import '../data/menu';
// THE RUNESCRIPT (data/runescript.ts): the shrouded class cards are written
// in the vestiges' runes; THE OPENING CHOOSER (meta/classkit.ts): the class
// card's mastery alternates.
import { encipher } from '../data/runescript';
import { apparitionDefId, MU_CFG, MU_SCENE_ID } from '../data/mu'; // MU_CFG.offer = the offered contract's card words (muOffer)
import { STATUS_DEFS } from '../engine/status'; // the muOffer marker's own ink lights the card header
import { kitChoicesFor, kitRungOf } from '../meta/classkit';
import {
  rebindAction, keyDisplay, resolveBindTokens,
  type ActionId, type PadActionId, type Settings,
} from '../meta/settings';
import { PAD_CFG, padDisplay, AIM_ASSIST_MODES, connectedPadIndices } from '../core/gamepad';
import { wipeRosterSlot, type CharacterSave } from '../meta/character';
import {
  applySaveImport, buildSaveEnvelope, planSaveImport, saveEnvelopeName,
  type SaveImportPlan,
} from '../meta/portage';
import {
  DEFAULT_MODE_ID, modeById, modesSwearableFrom, rosterCapacity, rosterOf, stageOf,
  type RosterEntry,
} from '../meta/modes';
import { bound, defaultEnabledFor } from '../packages/manifest';
import { isConfigured, PACKAGES } from '../packages/registry';
import type { ContentPackage } from '../packages/types';
import { QUEST_CATEGORY_CAPS, QUEST_CATEGORY_COLORS, type QuestCategory } from '../quests/types';
import { objectiveRead, objectiveSeals, type ZoneDef } from '../data/zones';
import { underSpanPolicyOf } from '../data/underspans';
import { zoneKindOf } from '../data/zoneKinds';
import { esc } from './dom';
import { paintSagaDeed } from '../render/vis/saga';
import { fatalEventTitle, mountDeathEpilogue } from './deathRecap';
import type { DeathRecap } from '../engine/deathRecap';
import { panelCloseHtml } from './panelClose';
import { bindTooltips, configureTooltipDetail, installTooltipHints, hideTooltip, tooltipSource, tooltipSweep, TIP_ANCHOR_CLASS, TIP_CFG, type TooltipContent } from './tooltip';
import { prewarmSkillShowcases, skillShowcaseMarkup } from '../showcase/host';
import { runRuneMinigame, runSmithMinigame } from './minigames';
import { VENDORS, VENDOR_CFG, fmtRestock, type VendorDef } from '../data/vendors';
import { BOUNTY_BOARD_CFG, bountyKindLabel } from '../data/bountyboard';
import { oracleRerollCost } from '../data/essences';
import { ITEM_AFFIXES } from '../data/itemaffixes';
import { formatModLine } from '../engine/items';
import { treeGraph, treeLimbOfNode, treeLimbs, treeSealedSet, treeSpentCount, TREE_LAYOUT_CFG, type TreeGraphNode } from '../engine/skilltree'; // THE SKILL-TREE PANE reads the one graph
import { memoryProgressionOpen, memoryUnlockCandidates, memoryUnlockDef } from '../meta/memoryUnlocks';
import { attachPanZoom, clampZoom, PANZOOM_DEFAULTS } from './panzoom';
import { attachPanelMove, configurePanelLayout, panelLayoutRefresh, panelLayoutSync, panelMoved, panelMoveEpoch, panelMoveReset, panelMoveTo, panelSeatOf, persistPanelSeat, resetPanelLayout } from './panelmove'; // THE PANEL MOVE — ribbons drag their panels; THE LAYOUT remembers
import { ATLAS_LAYER_CHIPS, MAP_CFG, MAP_LABEL_MODES } from './mapConfig';
import { ESCAPE_MODES, escapeModeOf } from './escapeConfig';
import { explorationMapBounds, mapViewport, mapZoomLimits, mapZoomLabel } from './mapViewport';
import { atlasChart, atlasChartReset, atlasKeep, atlasRaster, atlasRevision, setAtlasReadyListener, type AtlasChartInput, type AtlasRaster, type AtlasWorkerSpec } from './atlasPaint';
import { AtlasInputCache } from './atlasInputCache';
import { MAP_LENS } from './mapLens';
import { ATLAS_CFG, climateWords, featuresAt, featuresInRect } from '../world/atlas';
import { CLIMATE_CFG, climateAt } from '../world/climate';
import { elevationAt, riverPathsInRect } from '../world/relief';
import { applyCursor } from '../core/cursor';

/** Neutral accent for packages that declare no colour of their own. */
const PKG_FALLBACK_COLOR = '#888';
const DIALOGUE_AVAILABLE: { available: boolean } = Object.freeze({ available: true });
const DIALOGUE_UNAVAILABLE: { available: boolean } = Object.freeze({ available: false });
const EMPTY_OBSTRUCTION_RECTS: { x: number; y: number; w: number; h: number }[] = [];

/** What main.ts hands the death screen: THE RECKONING's appraisal
 *  (world.reckonRunEssence — the carried wallet read tier by tier at the
 *  strict mortal exchange), the run's journey score, and its chronicle
 *  standing (null = a sealed stage's conclusion, off the board). */
export interface RunReckoning {
  rows: { id: EssenceId; count: number; worth: number; value: number }[];
  carried: number;
  mult: number;
  minted: number;
  renown: number;
  standing: { byEssence: number; byRenown: number; of: number } | null;
  /** THE FALL's true ground (a 'fall' conclusion stands the vessel back in
   *  the sanctuary before the epilogue reads the world — this remembers
   *  where it actually died). Absent = read world.zone. */
  zoneName?: string;
}

/** The bottom keybind strip's one switch — retired by default since the
 *  prologue drill + Waking House tutorial took over teaching the binds
 *  (updateHintBar). Flip true to restore the standing crib sheet. */
const HINT_BAR_ENABLED = false;

// (THE MILESTONE POPUP's dial moved to Settings.treePrompt — 2026-09-11,
// OFF by default; the world's disciplined-calm sweep still queues the
// offer, showTreePopup answers only for a player who asked.)

/** THE REACH (both trees): how far (screen px) from a node's centre a hover
 *  still anchors its card AND a click on empty ground still allocates it —
 *  the same radius for both, so you always allocate what the card names.
 *  Sized for a thumb on a pad, not a surgeon's mouse. DIAL. */
const TREE_REACH_PX = 34;

/** ONE PANE PER SKILL (openSkillTree): a minted panel root + its lens. */
interface SkillTreePane {
  skillId: string;
  el: HTMLElement;
  zoom: number;
  pan: { x: number; y: number };
  box: { minX: number; minY: number; w: number; h: number };
}

/** Item-category glyphs — bag tiles and the drag fabric's ghost chip share
 *  one vocabulary (a lifted thing looks like the tile it left). */
/** THE DOLL SEATS — the equipped figure's body arrangement as presentation
 *  DATA, in the bag's own CELL units (fractions welcome): the center spine
 *  runs helmet → chest → belt → legs → boots; the amulet nestles at the
 *  neck's right; the rings sit side by side on the left flank with the
 *  gloves beneath them at mid-chest height; the (future-slated) hands
 *  flank the right — their seats already wait, so enabling the slots in
 *  EQUIP_SLOTS is the WHOLE launch. Any enabled slot missing a seat here
 *  falls to the spare strip under the figure (the never-invisible law):
 *  a new slot ships first and earns its place on the body second. */
const DOLL_SEATS: Record<string, { x: number; y: number; w: number; h: number }> = {
  helmet:   { x: 2.15, y: 0,    w: 2,   h: 2 },
  amulet:   { x: 4.35, y: 1.55, w: 1,   h: 1 },
  chest:    { x: 2.15, y: 2.3,  w: 2,   h: 3 },
  ring1:    { x: 0.05, y: 2.5,  w: 1,   h: 1 },
  ring2:    { x: 1.15, y: 2.5,  w: 1,   h: 1 },
  gloves:   { x: 0.3,  y: 3.75, w: 1.7, h: 1.7 },
  legs:     { x: 4.35, y: 3.6,  w: 1.7, h: 2.2 },
  belt:     { x: 2.15, y: 5.5,  w: 2,   h: 1 },
  boots:    { x: 2.25, y: 6.7,  w: 1.8, h: 1.5 },
  mainhand: { x: 0.15, y: 5.7,  w: 1.8, h: 2.7 },
  offhand:  { x: 4.35, y: 6.05, w: 1.8, h: 2.3 },
};
/** The figure's width derives from the seats shown, exactly like its height
 *  — the doll hugs the bag inside the panel's horizontal seam, and a seat
 *  shifting outward grows the frame instead of birthing a scrollbar. */
const dollColsFor = (slots: readonly EquipSlotDef[]): number =>
  slots.reduce((m, s) => {
    const seat = DOLL_SEATS[s.id];
    return seat ? Math.max(m, seat.x + seat.w) : m;
  }, 0) + 0.05;
/** The figure's height DERIVES from the seats actually shown — compact
 *  today, and the day the hand slots enable, the body simply grows to
 *  hold them (no constant to remember). */
const dollRowsFor = (slots: readonly EquipSlotDef[]): number =>
  slots.reduce((m, s) => {
    const seat = DOLL_SEATS[s.id];
    return seat ? Math.max(m, seat.y + seat.h) : m;
  }, 0) + 0.1;

/** THE UNDERLAY — a faint body behind the seats, its anatomy DERIVED from
 *  the seat data itself (head under the helmet, shoulders through the
 *  chest, arms reaching for the flank seats, hips at the belt, legs down
 *  to the boots): shift a seat and the body follows. Pure presentation —
 *  pointer-events none, painted before the seat buttons so every drop
 *  target and glow stacks above it. */
const dollSilhouetteSvg = (cell: number, cols: number, rows: number): string => {
  const S = DOLL_SEATS;
  const px = (c: number): number => Math.round(c * cell * 10) / 10;
  const cx = px(S.helmet.x + S.helmet.w / 2);
  const headR = px(S.helmet.h * 0.34);
  const headCy = px(S.helmet.y + S.helmet.h * 0.62);
  const shoulderY = px(S.chest.y + 0.35);
  const shoulderHalf = px(S.chest.w * 0.58);
  const waistY = px(S.belt.y + S.belt.h * 0.5);
  const waistHalf = px(S.chest.w * 0.34);
  const wristL = { x: px(S.gloves.x + S.gloves.w * 0.55), y: px(S.gloves.y + S.gloves.h * 0.5) };
  const wristR = { x: px(S.legs.x + S.legs.w * 0.45), y: px(S.legs.y + S.legs.h * 0.35) };
  const footY = px(S.boots.y + S.boots.h * 0.75);
  const hipL = cx - px(S.chest.w * 0.2);
  const hipR = cx + px(S.chest.w * 0.2);
  const limb = Math.round(cell * 0.5);
  const tone = 'rgba(196,186,214,0.07)';
  const edge = 'rgba(196,186,214,0.12)';
  return `<svg width="${Math.ceil(cols * cell)}" height="${Math.ceil(rows * cell)}" viewBox="0 0 ${Math.ceil(cols * cell)} ${Math.ceil(rows * cell)}"
    style="position:absolute;inset:0;pointer-events:none" aria-hidden="true">
    <g fill="${tone}" stroke="${edge}" stroke-width="1.2">
      <circle cx="${cx}" cy="${headCy}" r="${headR}"/>
      <path d="M ${cx - shoulderHalf} ${shoulderY}
               Q ${cx} ${shoulderY - cell * 0.5} ${cx + shoulderHalf} ${shoulderY}
               L ${cx + waistHalf} ${waistY}
               Q ${cx} ${waistY + cell * 0.3} ${cx - waistHalf} ${waistY} Z"/>
    </g>
    <g fill="none" stroke="${tone}" stroke-width="${limb}" stroke-linecap="round">
      <path d="M ${cx - shoulderHalf * 0.85} ${shoulderY + 4} Q ${wristL.x - cell * 0.3} ${(shoulderY + wristL.y) / 2} ${wristL.x} ${wristL.y}"/>
      <path d="M ${cx + shoulderHalf * 0.85} ${shoulderY + 4} Q ${wristR.x + cell * 0.3} ${(shoulderY + wristR.y) / 2} ${wristR.x} ${wristR.y}"/>
      <path d="M ${hipL} ${waistY} L ${cx - px(0.45)} ${footY}"/>
      <path d="M ${hipR} ${waistY} L ${cx + px(0.45)} ${footY}"/>
    </g>
  </svg>`;
};

// --- THE RESIDENCE (skill-items M1): gem-tile look helpers -----------------

/** A gem wrapper tile's border color: the skill's own rarity ladder, or the
 *  support's def color (supports carry no rarity — the def IS the tint). */
const gemTileColorOf = (item: ItemInstance): string => {
  const sp = skillGemPayloadOf(item);
  if (sp) return SKILL_RARITIES[sp.rarity].color;
  const gp = supportGemPayloadOf(item);
  const def = gp ? SUPPORTS[gp.supportId] : null;
  return def?.color ?? '#b8b8b8';
};

/** THE ICON LAW (walk-1): the tile face IS the hotbar icon at 1×1 — the
 *  shared visual face. Supports retain their def color. */
const gemTileFaceHtml = (item: ItemInstance): string => {
  const sp = skillGemPayloadOf(item);
  const gp = supportGemPayloadOf(item);
  const def = sp ? SKILLS[sp.skillId] : gp ? SUPPORTS[gp.supportId] : null;
  const color = def && 'color' in def && def.color ? def.color : '#b8b8b8';
  const face = gp ? supportIconFace(def ?? {id:gp.supportId,name:item.name})
    : SKILLS[sp?.skillId ?? ''] ?? {id:sp?.skillId,name:item.name,color};
  const size = gp ? ABILITY_ICON_VIEW.supportItemSize : 22;
  const lvl = sp?.level ?? gp?.level ?? 1;
  return `<span class="ability-icon-holder" style="display:flex;align-items:center;justify-content:center;
      width:${size}px;height:${size}px;border-radius:3px;background:${color};opacity:0.9;
      color:#0a0a0e;font-weight:bold;font-size:9px;font-family:Verdana">${skillIconSvg(face,size)}</span>
    <span style="position:absolute;bottom:0;left:2px;font-size:8px;line-height:9px;color:#e8dcc8;text-shadow:0 0 2px #000">${lvl}</span>
    ${gp ? supportBadgeHtml() : ''}`;
};

/** The SCRAP-WHEEL cursor (vendor salvage mode): a gear glyph rendered into
 *  an SVG data-URI, crosshair fallback where custom cursors are refused. */
/** The SALVAGE GLYPH DRESS (both cursors below): a yellow-white face over a
 *  dark rim (paint-order puts the rim UNDER the fill), the cursor fabric's
 *  read-anywhere discipline — the old bare black glyph vanished against the
 *  panes it rides. One dial for both. */
const SALVAGE_GLYPH_FILL = '#f4e6b0';
const SALVAGE_GLYPH_RIM = '#2a2010';
const salvageGlyphSvg = (glyph: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><text x="3" y="21" font-size="19" fill="${SALVAGE_GLYPH_FILL}" stroke="${SALVAGE_GLYPH_RIM}" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke">${glyph}</text></svg>`;

const SCRAP_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(salvageGlyphSvg('⚙'))}") 14 14, crosshair`;

/** The BREAKER'S-HAMMER cursor (the bench's BREAK mode, benchBreakMode): the
 *  scrap wheel's bench sibling — while armed it rides the salvage panel AND
 *  the inventory, where clicks break things for essence. Same sovereign
 *  data-URI idiom as SCRAP_CURSOR (never themed), crosshair fallback. */
const BREAK_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(salvageGlyphSvg('⚒'))}") 14 14, crosshair`;

/** THE ARRIVAL CHOICE — one seam, every salvage view (her ruling 2026-09-11:
 *  gear sold by the equip gesture, because the bag stood open beside a
 *  counter whose wheel had armed itself). Two dials:
 *    autoArm — does arriving at the bench OR an open scrap counter ARM its
 *              salvage mode (arm-on-open, as the bench debuted)? OFF: every
 *              view waits for its toggle press (arm-on-toggle), and a click
 *              in the bag equips, moves or reads — never sells or breaks —
 *              until the player flips the wheel or takes up the hammer.
 *    openBag — does arriving open the bag beside the station (the inventory
 *              IS the salvage menu, armed or not)?
 *  One row here settles all surfaces at once. */
const SALVAGE_STATION: { autoArm: boolean; openBag: boolean } = { autoArm: false, openBag: true };

/** Every composed salvage control supplies its mode's lifecycle and repaint. */
interface SalvageModeView {
  open: () => boolean;
  armed: () => boolean;
  setArmed: (on: boolean) => void;
  refresh: () => void;
}

/** THE HELD RIGHT-CLICK (her ruling 2026-09-05 — the skill-items charter's
 *  pitfall 3 answered): button 2 on a bag tile / worn chip is a TAP or a
 *  HOLD, split at one seam. A tap USES the thing when it carries a use verb
 *  (bagUseVerb — a Memory pouch opens THE RECALL; gear and gems have none,
 *  so a tap on them does nothing); a press held past the seam toggles THE
 *  KEEPER'S MARK. Travel past the slop cancels both (a drag, not a hold).
 *  The tile's ring fills over exactly holdMs — drawn == timed. */


/** The bag grid's cell pitch (CSS px inside the zoomed panel) — the tiles,
 *  the cells, the footprint ghost and the landing preview all lay out on it. */
const BAG_CELL_PX = STASH_CELL_PX;

/** THE LANDING LAW's verdict for a gear payload over one bag cell (bagLanding):
 *  the piece's origin (hovered cell − grab cell), its footprint, where it
 *  lifted from, and what landing there would DO — accepts, drop and the
 *  painted preview all read this one record. */
interface BagLanding {
  verdict: 'place' | 'swap' | 'unequip' | 'swapEquip' | 'blocked';
  x: number; y: number; w: number; h: number;
  from: string;
  /** The one piece a swap / swap-equip trades with. */
  with?: ItemInstance;
}

/** Resistance rows display the EFFECTIVE (soft/hard-capped) value, with the
 *  raw overcap alongside when it exceeds the cap (shred insurance). The
 *  sheet's ORGANIZATION — which stats print where, and when — lives in
 *  data/sheet.ts (SHEET_CATS/SHEET_VITALS); this map is only the resist
 *  rows' special double read. */
const SHEET_RES: Record<string, DamageType> = {
  fireRes: 'fire', coldRes: 'cold', lightningRes: 'lightning', chaosRes: 'chaos',
};

/** Delegates to the engine's ONE requirements predicate (World.meetsRequirements
 *  → reqShortfall) — the learn gate, the cast-time gate and this panel speak
 *  the same law, judged against the OPENER seat's build (the couch lens). */
export function meetsRequirements(world: World, def: SkillDef, seat: Seat = world.localSeat): boolean {
  return world.meetsRequirements(def.id, seat);
}

/** THE TIER TELL (the world map's stacked-ground read, refreshMap's node
 *  loop): distills `ZoneDef.tiers` into the node's under-disc glyph — null
 *  on flat ground, and null while the zone is fogged (`revealed` is the
 *  loop's `known || scouted`, the EXACT predicate the biome fill and
 *  zone-kind glyph ride: an unwalked, unsurveyed zone keeps its secret).
 *  `mark` mirrors ZoneTiers.exposure — 'open' (both layers visible in
 *  zone: buttes, summits) wears solid under-rims, 'covered' (only the
 *  active layer draws: sewer ducts, stacked floors) wears dashed ones —
 *  and `floors` counts walkable stories (ground + elevated levels),
 *  clamped to the two under-discs a node can legibly stack. Pure by
 *  construction — pinned by balance/probe_tiers.ts RIG M. */
export function tierMapTell(def: Pick<ZoneDef, 'tiers'>, revealed: boolean):
  { mark: 'open' | 'covered'; floors: number; tint: string } | null {
  const t = def.tiers;
  if (!t || !revealed || t.interior) return null; // a building's storeys are not country
  const floors = 1 + Math.max(1, Math.min(Math.floor(t.levels ?? 1), 2));
  return t.exposure === 'open'
    ? { mark: 'open', floors, tint: '#b8a878' }
    : { mark: 'covered', floors, tint: '#8878c8' };
}

/** THE TIER TINT (the tell's COLOR half — the map's stacked-ground shade):
 *  folds a zone's story stack into its node FILL. Direction rides
 *  `ZoneTiers.kind` (the STRUCTURAL axis — the tell's `mark` rides exposure,
 *  the presentational one): 'over' stacks mix toward the terrace convention's
 *  pale crown — higher = lighter, the exact ascent the ground bake already
 *  draws (world/regions.ts TERRACE_FILL) — and 'under' stacks mix toward the
 *  dark, the tell's own under-disc law. Strength = story count ×
 *  `VIS_CFG.mapTierTint.perStory`, capped at `.max`; the dial at 0 kills the
 *  read whole. Fog-gated by the SAME `revealed` the tell rides, and PURE:
 *  flat ground, fogged ground, a zero dial, and any fill that isn't a
 *  6-digit hex (mixHex's contract) all return the INPUT STRING UNTOUCHED —
 *  byte-zero on storyless zones by construction. Pinned by
 *  balance/probe_tiers.ts RIG M′. */
export function tierMapTint(def: Pick<ZoneDef, 'tiers'>, revealed: boolean, fill: string): string {
  const t = def.tiers;
  if (!t || !revealed || t.interior) return fill; // a building's storeys are not country
  const cfg = VIS_CFG.mapTierTint;
  const stories = Math.max(1, Math.floor(t.levels ?? 1));
  const k = Math.min(cfg.max, stories * cfg.perStory);
  if (k <= 0 || !/^#[0-9a-fA-F]{6}$/.test(fill)) return fill;
  return mixHex(fill, t.kind === 'under' ? cfg.underTo : cfg.overTo, k);
}

interface PassiveRouteView {
  a: string; b: string; active: boolean; skel: boolean;
  g: SVGGElement; backing: SVGPathElement; face: SVGPathElement;
}

export class UI {
  private portalButton: PortalButton;
  private classSelect = document.getElementById('class-select')!;
  private charSheet = document.getElementById('char-sheet')!;
  private inventory = document.getElementById('inventory')!;
  private buildPanel = document.getElementById('skills-panel')!;
  private artsStateByMeta = new WeakMap<Seat['meta'], { expanded: Set<string>; seen: Set<string>; selected?: string }>();
  private artsFlashSkillId: string | null = null;
  private paintedArtId?: string;
  private readonly artsEngraving = new ArtsEngraving(this.buildPanel);
  private hoveredBagSupportUid: number | null = null;
  private lastHoveredBagTileUid: number | null = null;
  private appliedArtsMaskKey = '';
  private artsMarqueeRaf = 0;
  private artsResizeObserver?: ResizeObserver;
  private readonly artHeadlineMemo = new WeakMap<SkillPreview, { lvl: number; html: string }>();
  private readonly bagIndexCache = new WeakMap<Seat['meta'], {
    len: number;
    firstUid: number;
    lastUid: number;
    byUid: Map<number, number>;
  }>();
  private artsSupportCache: {
    world: World;
    stamp: string;
    crewByInst: WeakMap<SkillInstance, ReturnType<World['summonCrewSkills']>>;
    compatHtmlByKey: Map<string, string>;
    bagSlotFitByKey: Map<string, boolean>;
    bagArtFitByKey: Map<string, Map<string, boolean>>;
  } | null = null;

  private fastBagItem(m: Seat['meta'], uid: number): ItemInstance | undefined {
    const items = m.items;
    const len = items.length;
    if (len === 0) return undefined;
    const firstUid = items[0].uid;
    const lastUid = items[len - 1].uid;
    let entry = this.bagIndexCache.get(m);
    if (entry && entry.len === len && entry.firstUid === firstUid && entry.lastUid === lastUid) {
      const idx = entry.byUid.get(uid);
      if (idx === undefined) return undefined;
      if (items[idx]?.uid === uid) return items[idx];
    }
    const byUid = entry?.byUid ?? new Map<number, number>();
    byUid.clear();
    for (let i = 0; i < len; i++) byUid.set(items[i].uid, i);
    this.bagIndexCache.set(m, { len, firstUid, lastUid, byUid });
    const idx = byUid.get(uid);
    return idx !== undefined ? items[idx] : undefined;
  }

  private rollSig(rolled: SupportRolled | undefined): string {
    if (!rolled) return '';
    let out = '';
    for (const k in rolled) out += `${k}=${rolled[k]};`;
    return out;
  }

  private supportCutKey(def: SupportInstance['def'], rolled: SupportRolled | undefined): string {
    const rb = def.rollBase;
    const rbSig = rb
      ? `${rb.forceEnabled ? 1 : 0}:${rb.axes.length}:${rb.axes[0]?.id ?? ''}:${rb.axes[0]?.rows.length ?? 0}`
      : '';
    return `${def.id}|${this.rollSig(rolled)}|${rbSig}`;
  }

  private artsLoadoutStamp(world: World, seat: Seat): string {
    const hero = world.seatHero(seat);
    const m = seat.meta;
    const sockWhy = world.swapRefusal(seat, 'socket') ?? '';
    const unsockWhy = world.swapRefusal(seat, 'unsocket') ?? '';
    const encodeInst = (inst: SkillInstance): string => {
      let s = `${inst.def.id}:${inst.level}:${inst.sockets.length}[`;
      for (let i = 0; i < inst.sockets.length; i++) {
        const g = inst.sockets[i];
        if (i > 0) s += ',';
        if (g) s += `${g.def.id}:${g.level}:${this.rollSig(g.rolled)}`;
      }
      s += `]{${inst.treeNodes?.join(',') ?? ''}}(`;
      if (inst.grafts?.length) {
        for (let i = 0; i < inst.grafts.length; i++) {
          if (i > 0) s += ',';
          s += inst.grafts[i].def.id;
        }
      }
      s += `)<${inst.attunedForm ?? ''}:${inst.summonSchools?.join(',') ?? ''}:${inst.grantedBy ?? ''}>`;
      return s;
    };
    let out = `${seat.id}|${hero.id}:${hero.level}:${hero.sheet.revision}|${sockWhy}|${unsockWhy}|bar:`;
    for (let i = 0; i < hero.skills.length; i++) {
      const inst = hero.skills[i];
      if (i > 0) out += ';';
      if (inst) out += `${i}=${encodeInst(inst)}`;
    }
    out += '|known:';
    for (const inst of m.knownSkills.values()) out += encodeInst(inst) + ';';
    if (seat.grantedInsts?.size) {
      out += '|grant:';
      for (const inst of seat.grantedInsts.values()) out += encodeInst(inst) + ';';
    }
    return out;
  }

  private getArtsSupportCache(world: World, seat: Seat) {
    const stamp = this.artsLoadoutStamp(world, seat);
    if (!this.artsSupportCache || this.artsSupportCache.world !== world || this.artsSupportCache.stamp !== stamp) {
      this.artsSupportCache = {
        world,
        stamp,
        crewByInst: new WeakMap(),
        compatHtmlByKey: new Map(),
        bagSlotFitByKey: new Map(),
        bagArtFitByKey: new Map(),
      };
    }
    return this.artsSupportCache;
  }

  private cachedSummonCrew(world: World, seat: Seat, inst: SkillInstance): ReturnType<World['summonCrewSkills']> {
    const cache = this.getArtsSupportCache(world, seat);
    let crew = cache.crewByInst.get(inst);
    if (!crew) {
      crew = world.summonCrewSkills(inst);
      cache.crewByInst.set(inst, crew);
    }
    return crew;
  }

  private cachedSupportCompatibilityHtml(
    world: World,
    seat: Seat,
    gem: Pick<SupportInstance, 'def' | 'rolled'>,
  ): string {
    const cache = this.getArtsSupportCache(world, seat);
    const key = this.supportCutKey(gem.def, gem.rolled);
    let html = cache.compatHtmlByKey.get(key);
    if (html === undefined) {
      html = supportCompatibilityHtml(gem, world.seatHero(seat).skills, inst => {
        let crew = cache.crewByInst.get(inst);
        if (!crew) {
          crew = world.summonCrewSkills(inst);
          cache.crewByInst.set(inst, crew);
        }
        return crew;
      });
      cache.compatHtmlByKey.set(key, html);
    }
    return html;
  }

  private canBagSupportSocketAt(world: World, seat: Seat, item: ItemInstance, skillId: string, socketIndex: number): boolean {
    const gp = supportGemPayloadOf(item);
    const def = gp ? SUPPORTS[gp.supportId] : undefined;
    if (!gp || !def) return false;
    const cache = this.getArtsSupportCache(world, seat);
    const slotKey = `${this.supportCutKey(def, gp.rolled)}|${skillId}:${socketIndex}`;
    let ok = cache.bagSlotFitByKey.get(slotKey);
    if (ok === undefined) {
      ok = world.canSocketSupportAt(item.uid, skillId, socketIndex, seat);
      cache.bagSlotFitByKey.set(slotKey, ok);
    }
    return ok;
  }

  private getBagSupportArtFits(world: World, seat: Seat, item: ItemInstance): { cutKey: string; fitsById: Map<string, boolean> } | null {
    const gp = supportGemPayloadOf(item);
    const def = gp ? SUPPORTS[gp.supportId] : undefined;
    if (!gp || !def) return null;
    const cache = this.getArtsSupportCache(world, seat);
    const cutKey = this.supportCutKey(def, gp.rolled);
    let fitsById = cache.bagArtFitByKey.get(cutKey);
    if (!fitsById) {
      fitsById = new Map<string, boolean>();
      const m = seat.meta;
      const checkInst = (inst: SkillInstance): void => {
        let any = false;
        let testedEmpty = false;
        for (let idx = 0; idx < inst.sockets.length; idx++) {
          if (inst.sockets[idx] === null) {
            if (testedEmpty) continue;
            testedEmpty = true;
          }
          if (this.canBagSupportSocketAt(world, seat, item, inst.def.id, idx)) {
            any = true;
            break;
          }
        }
        fitsById!.set(inst.def.id, any);
      };
      for (const inst of m.knownSkills.values()) checkInst(inst);
      if (seat.grantedInsts) {
        for (const inst of seat.grantedInsts.values()) checkInst(inst);
      }
      cache.bagArtFitByKey.set(cutKey, fitsById);
    }
    return { cutKey, fitsById };
  }
  private passiveTree = document.getElementById('passive-tree')!;
  private worldMap = document.getElementById('world-map')!;
  private caravanMenu = document.getElementById('caravan-menu')!;
  private salvageMenu = document.getElementById('salvage-menu')!;
  private fontMenu = document.getElementById('font-menu')!;
  private recallMenu = document.getElementById('recall-menu')!;
  private oracleMenu = document.getElementById('oracle-menu')!;
  private bestiaryMenu = document.getElementById('bestiary-menu')!;
  private vendorMenu = document.getElementById('vendor-menu')!;
  private boroughMenu = document.getElementById('borough-menu')!;
  private bountyMenu = document.getElementById('bounty-menu')!;
  /** THE KINSHIP: which board this panel reads (set at the dwell). */
  private bountyBoardId = 'lastlight';
  private sailMenu = document.getElementById('sail-menu')!;
  private holdMenu = document.getElementById('hold-menu')!;
  private vocationMenu = document.getElementById('vocation-menu')!;
  private mercMenu = document.getElementById('merc-menu')!;
  private deathScreen = document.getElementById('death-screen')!;
  private storyCard = document.getElementById('story-card')!;
  /** THE MU CARD (data/mu.ts — the hub between lives): one class's card,
   *  opened by a still linger at an awake apparition. Blocking while up, so
   *  typing a name never also walks the wisp. */
  private muCard = document.getElementById('mu-card')!;
  muCardOpen = false;
  private accountScreen = document.getElementById('account-screen')!;
  private memoryReveal = new MemoryReveal(() => this.getSettings(), () => this.saveSettings());
  private frontBannerPreviewId: string | undefined;
  private vaultBannerExpanded = false;
  private escapeMenu = document.getElementById('escape-menu')!;
  private startMenu = document.getElementById('start-menu')!;
  private expeditionSetup = document.getElementById('expedition-setup')!;

  /** The resumable character save, if any (set after the async boot load). */
  private continueSave: CharacterSave | null = null;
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
  private classRoster: {
    picks: ClassDef[];
    teasers: { def: ClassDef; reason: 'slots' | 'class' }[];
    rumors: string[];
    dealtFor: string;
  } | null = null;
  /** The LIFE-CONTRACT selected on the class screen (meta/modes.ts). Sticky
   *  across menu navigation like the class hand; reset with it each new offer. */
  private pendingModeId: string = DEFAULT_MODE_ID;
  /** THE OFFERED CONTRACT the open Mu card's vessel stands under (the mode
   *  id engine/scenes.ts muOfferOf read off the seated deal), null for an
   *  ordinary waking. Seeds pendingModeId at the fresh open, gates the
   *  card's contract row through modesSwearableFrom, and lights the header. */
  private muOffer: string | null = null;
  /** THE OPENING CHOOSER's picks this offer (classId → base starter →
   *  chosen skill), seeded from the account's remembered picks per class;
   *  reset with the hand each new offer. Resolved against what the account
   *  OWNS at the wake (main.ts startGame → meta/classkit.ts), never here. */
  private pendingKitPicks: Record<string, Record<string, string>> = {};
  /** THE NAME typed on the class screen this offer. null = untouched (falls
   *  back to account.namePref); '' = explicitly Nameless. Survives the mode
   *  picker's re-renders; reset with the hand. */
  private pendingCharName: string | null = null;
  /** Start-menu callbacks, retained so Vault/Keybinds sub-views can return. */
  private startHandlers: {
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
  private startMenuBack: (() => void) | null = null;
  /** CLASS-SELECT BACK: armed when the screen is reached from the start menu
   *  (the New Run press), so its ✕ glyph + Back button can return there —
   *  the old one-way door soft-locked a player into starting a run. Null on
   *  the co-op rejoin offers, whose Back would mean abandoning the session. */
  private classSelectBack: (() => void) | null = null;
  /** The pending rebind keydown-capture listener (armed when a row is clicked,
   *  before a key is pressed). Tracked so it can be torn down on re-render / any
   *  navigation away — a leaked capture would swallow & silently rebind the next
   *  gameplay keystroke. */
  private armedRebind: ((e: KeyboardEvent) => void) | null = null;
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
  private charTab = 'offense';
  /** The Options menu's active tab (the character sheet's book-tab idiom —
   *  the panel long outgrew "Customize Keybinds"). */
  private optionsTab: OptionsTab = 'gameplay';
  /** SAVE PORTAGE (options → Interface, meta/portage.ts): the transient
   *  status line and the validated import awaiting its overwrite confirm.
   *  Session-local by design — an abandoned confirm simply lapses. */
  private savePortNote: string | null = null;
  private savePortPending: SaveImportPlan | null = null;
  private codexState = newCodexState();
  private codexDispose: (() => void) | null = null;

  /** THE VAULT SHELVES (meta/unlocks.ts VAULT_TABS — the store's organization
   *  as data): the active shelf, plus each shelf's remembered scroll — the
   *  store keeps your place per aisle across purchases, flips, and re-opens.
   *  '' = first open this session: land where there is something to buy. */
  private vaultTab = '';
  private vaultScroll: Record<string, number> = {};
  /** THE RUN CHRONICLE's remembered ordering (personal-leaderboard axis). */
  private chronicleSort: 'essence' | 'renown' | 'latest' = 'essence';
  /** THE TREE LENS — the passive tree's live search query (sticky across
   *  refreshes; matches name + description + granted lines, hits glow,
   *  the rest dims). */
  private treeSearch = '';
  private treeRefundMode = false;
  private treeResizeObserver?: ResizeObserver;
  private treeResizeRaf = 0;
  private observedTreeSvg?: SVGSVGElement;
  private treeOpener: HTMLElement | null = null;
  /** Suppresses the trailing synthetic click after a handled pointer press
   *  on an Unlock card (native mice AND the pad pointer both send one) —
   *  the keyboard lane is exactly the clicks arriving with no recent press. */
  private investPointerAt = 0;
  private investPointerDown = false;
  private vaultPressCleanup: (() => void) | null = null;
  /** THE RUMOR FOLD: the rumor wall's open/closed latch (the satchel idiom —
   *  remembered across re-renders, reopens and shelf flips this session). */
  private vaultRumorsOpen = true;
  /** "Show unused": list every seated stat on the active tab, base or not
   *  (generated families still surface only once touched — see sheet.ts). */
  private charShowAll = false;
  inventoryOpen = false;
  private readonly inventoryEntrance = new InventoryEntrance('data-pack-opening', openPackFilm);
  private readonly passiveEntrance = new InventoryEntrance('data-passive-opening', openPassiveFilm);
  private readonly artsEntrance = new InventoryEntrance('data-arts-opening',
    (panel, signal) => openArtsFilm(panel, this.inventory, signal));
  private readonly characterEntrance = new InventoryEntrance('data-character-opening', (panel, lifetime) =>
    openCharacterFilm(panel, PASSIVE_NODES[this.charSheetOwnerSeat().meta.classDef.startNode]?.attributes, lifetime));
  /** Socket materials keep their own dropdown; essence balances stay visible. */
  private vestigeSatchelOpen = false;
  /** All development-page lifecycle and ownership live in this registry. */
  private readonly inventoryPages = new InventoryPages({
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
  private readonly storageMotion = new StorageMotion(
    () => this.getWorld(), panel => this.panelSeat(panel === this.oracleMenu ? panel : this.inventory),
    () => this.inventory, panel => this.folioDrawn(panel));

  private readonly containerPane = new ContainerPane({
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
  private get skillsOpen(): boolean { return this.inventoryPages.isOpen('skills'); }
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
    const drawn = this.folioDrawn(this.charSheet);
    const select = this.charSheet.querySelector<HTMLSelectElement>('[data-sheet-inspect]');
    const drawer = this.charSheet.querySelector<HTMLElement>('[data-skill-drawer]');
    const expanded = !!drawer && !drawer.hidden;
    const body = expanded ? (drawer.querySelector<HTMLSelectElement>('[data-inspect-body]')?.value ?? '') : '';
    return { skill: select?.value ?? '', expanded, body, drawn };
  }
  refreshSocketReadiness(): void {
    if (!this.inventoryOpen || !this.skillsOpen) return;
    const swapReadout = this.buildPanel.querySelector<HTMLElement>('[data-socket-readiness]');
    if (!swapReadout) return;
    const world = this.getWorld();
    const invSeat = this.panelSeat(this.inventory);
    const text = swapReadinessText(world.swapReadiness(invSeat, 'socket'), !world.clientActionHook, this.getSettings().supportReadyHint);
    if (swapReadout.textContent !== text) swapReadout.textContent = text;
    swapReadout.hidden = !text;
  }
  /** Skill-tree roots keep rendering state; inventoryPages owns their lifecycle. */
  private skillTreePanes = new Map<string, SkillTreePane>();
  /** Independently movable windows. Inventory pages inherit the bag's seat. */
  private movableRoots: HTMLElement[] = [];
  /** THE MENU BAR (ui/menubar.ts) — built in the constructor, enrolled in
   *  the movable roots, synced per frame by main.ts (menuBarSync). */
  private menuBar: MenuBar;
  private readonly waystarMotion = new WaystarMotion();
  /** The hero's DRAWN HUD cluster in CSS px (main.ts feeds the renderer's
   *  published rect) — the bar's 'bar' anchor seats beside it. */
  hudCluster?: () => CssRect | null;
  /** THE BOOK MOVES AS ONE (folioLeaf.present): the seat a shelving or
   *  closing front hands to the leaf that takes its place — null seat = the
   *  stylesheet's; cleared on a microtask so only the same synchronous
   *  fronting consumes it. */
  private folioHandoff: { el: HTMLElement; seat: { left: number; top: number } | null } | null = null;
  // (The flap's TUTORIAL GLOW carries no UI state of its own — like the
  //  flask bag tiles', it reads LIVE off World.mireilleGiftLesson each
  //  render: glowing while the lesson pends and the drawer is closed,
  //  quiet the moment the lesson advances or latches LIVED. An early idle
  //  browse can't silence a step that hasn't been walked yet.)
  // (THE RESIDENCE, skill-items M1: the inventory's gem tabs retired — loose
  //  gems are 1×1 bag items on the one gear face; invTab died with them.)
  /** The floating CHOICE-NODE popup (appended to body — it must ride above
   *  the SVG and survive nothing: every refresh/pan/close dismisses it). */
  private choicePopup: HTMLDivElement | null = null;
  private choicePopupDismiss: ((ev: PointerEvent) => void) | null = null;
  /** The passive-tree panel's active REALM TAB (data/passiveRealms.ts). */
  private treeRealm: string = MAIN_REALM;
  /** GRAFT bind flow: the lifted graft key awaiting its carrier skill click. */
  private liftedGraftKey: string | null = null;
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
  private benchBreakMode = SALVAGE_STATION.autoArm;
  /** Station view state: which tab, and the craft tab's chosen piece. */
  private salvageTab: 'salvage' | 'craft' = 'salvage';
  private craftTargetUid: number | null = null;
  oracleOpen = false;
  private oracleTargetUid: number | null = null;
  private oracleRelicQuery = '';
  private relicStashPage = 0;
  /** The Sacrificial Font's recipe screen (skill-mode trees, M1 — §7). */
  fontOpen = false;
  private readonly fontRiteMotion = new FontRiteMotion();
  private fontTab: 'merge' | 'convert' | 'reset' = 'merge';
  /** THE RECALL (skill-items M2/M3, §3b): the Memory pouches' picker. */
  recallOpen = false;
  private recallUid = 0;
  private readonly recallBatch = new MemoryRecallBatch();
  private readonly recallMotion = new RecallMotion();
  private recallWorld: World | null = null;
  private recallOwner: Seat | null = null;
  private recallRefreshAt = 0;
  private recallViewKey = '';
  /** The open pouch's KIND (last seen — outlives the pouch for the spent
   *  panel's header) and, on a Preformed pouch, THE FACET the player has
   *  committed to (a triad's lead attribute id; null until chosen — the
   *  RECALL buttons arm only once it is). */
  private recallKind: MemoryKind = 'rough';
  private recallFacet: string | null = null;
  /** THE REVEAL rows: dropper id → the grant its row last flipped to. */
  private recallReveals = new Map<string, { name: string; color: string; sockets: number; itemUid: number; id: string; kind: string }>();
  /** Found-flash marks: freshly-recalled bag uids → flash-until (ms). */
  private memFlash = new Map<number, number>();
  /** The Tracker's book: which leaf is open, and which page is under the thumb. */
  bestiaryOpen = false;
  private bestiaryPage = 0;
  private bestiarySel: string | null = null;
  vendorOpen = false;
  private vendorPages = new Map<string, number>();
  /** The Borough arming panel: which villager the dwell offered. */
  boroughOpen = false;
  private boroughFolkId = -1;
  /** The scrap wheel (the SELL lane's armed flag): while ON, the BAG is the
   *  sell menu — the ⚙ cursor rides the counter and the (same-seat)
   *  inventory, and clicks there SELL for Coarse Essence (the Breaker's Eye
   *  baseline on the sell lane). Armed on arrival at an open scrap counter
   *  only if SALVAGE_STATION.autoArm says so (OFF: the toggle arms it);
   *  reset on close — never sticky. */
  private scrapMode = false;
  private salvageModes = new Map<HTMLElement, SalvageModeView>();
  /** THE STANDING ORDER picker: which counter's pane is open + its filter. */
  private vendorCommOpen: string | null = null;
  private vendorCommQuery = '';
  /** The vendor screen's live ticker (countdown in place; repaint on restock). */
  private readonly salvageMotion = new SalvageMotion();
  private readonly workshopMotion = new WorkshopMotion();
  private readonly workshopBlockMotion = new WorkshopBlockMotion();
  private readonly memoryBlockMotion = new MemoryBlockMotion();
  private readonly counterMotion = new CounterMotion();
  private readonly merchantMotion = new MerchantMotion();
  private readonly homecomingMotion = new HomecomingMotion();
  private readonly branchVeil = new BranchVeil();
  private readonly oathMotion = new OathMotion();
  private readonly branchMotion = new BranchMotion();
  private readonly inscriptionMotion = new InscriptionMotion();
  private readonly starBlockMotion = new StarBlockMotion();
  private readonly forgeMotion = new ForgeMotion();
  private readonly quayMotion = new QuayMotion();
  private readonly pledgeMotion = new PledgeMotion();
  private readonly slateMotion = new SlateMotion();
  private readonly cargoMotion = new CargoMotion();
  private bountySession = 0;
  private vendorTicker: number | null = null;
  private vendorTickerRestockAt = 0;
  /** A minigame overlay is running — the panels beneath hold still. */
  private minigameActive = false;
  /** THE BOUNTY BOARD's postings panel (docs/design/bounty-board.md M0). */
  bountiesOpen = false;
  /** Its live ticker (countdown in place; repaint when the slate turns). */
  private bountyTicker: number | null = null;
  private bountyFingerprint = '';
  /** THE TEAR-OFF (BOUNTY_BOARD_CFG.counter.closeOnAccept): the posting the
   *  player just reached for. The board closes the moment the world shows
   *  it IN HAND (synchronous on the host; the next snapshot on a client) —
   *  a refused take (hand full, a struck card) never closes anything. */
  private bountyPendingTake: string | null = null;
  /** Tactile Bounty Board layout: normalized [0..1] positions, rotation, and z-order
   *  per `${boardId}:${offerId}`, persisted across refreshes so player-arranged and
   *  tacked (`locked`) postings hold their place on the corkboard. */
  private bountyNotePoses = new Map<string, { nx: number; ny: number; rot: number; z: number }>();
  private bountyPosesLoaded = false;
  private bountyPosesDirty = false;
  private bountyPersistTimer = 0;
  private bountyUnpinnedZ = 40;
  private bountyPinnedZ = 1040;
  private bountyGestureActive = false;
  private bountyBoardResizeObs: ResizeObserver | null = null;
  private bountyResizeRaf = 0;
  private bountyTornScraps: { boardId: string; nx: number; ny: number; rot: number }[] = [];
  sailOpen = false;
  holdOpen = false;
  vocationOpen = false;
  /** World-map zoom (1 = fit-all; >1 = zoomed in) + pan offset (user-units from
   *  the fitted centre). Persist across opens; reset via the map's % button. As
   *  the charted map grows and the fixed-size text shrinks, zoom in to read it. */
  private mapZoom = 1;
  private mapPan = { x: 0, y: 0 };
  /** Which view the world-map panel shows: the map, or the quest journal. */
  private mapTab: 'map' | 'quests' = 'map';
  /** Which DIMENSION the map tab shows (surface / underworld / …) — tabs
   *  appear once a run breaches a second dimension (the PoE Acts pattern). */
  private mapDimension = 'surface';
  /** Sim layers the user has toggled OFF on the map (by overlay id) — so a
   *  drifting weather front or territory tint can be silenced and never
   *  misread as the biome heat map "changing at random". Session-scoped. */
  private mapLayersOff = new Set<string>();
  /** True while the wash-intensity slider is held — the map's auto-refresh
   *  must not rebuild the very element under the pointer mid-drag. */
  private mapWashDragging = false;
  /** The fitted map box (set each refreshMap) so the wheel/drag handlers can
   *  recompute the viewBox without a full re-render. */
  private mapBox = { minX: 0, minY: 0, w: 1, h: 1 };
  private mapBoxDimension: string | null = null;
  /** Cached ocean-wash SVG keyed on the sampled box — the landmass field is
   *  pure per seed, so the O(map-area) sweep only reruns when charting GROWS
   *  the visible box, not on every 0.5s map refresh. */
  private oceanCache: { key: string; svg: string } | null = null;
  /** The painted chart's build-tick timer (0 = none pending). */
  private chartTimer = 0;
  private atlasInputsMemo = new AtlasInputCache<AtlasChartInput>();
  private atlasInteractionUntil = 0;
  private atlasContext = '';
  private atlasWorld: World | null = null;
  /** The last label markup the atlas layer printed (the in-place sync compares). */
  private atlasLabelsHtml = '';
  /** The raster keys the atlas layer shows (base / zoom window). */
  private atlasShown = { base: '', window: '' };
  /** The side box's last text (the in-place sync compares; a rebuild resets it). */
  private asideHtml = '';
  /** The zone the cursor is over (transient) and the zone CLICKED to pin (sticky,
   *  so you can move the cursor away to read a long list). The info box shows the
   *  pinned zone, else the hovered zone, else the zone you stand in. Both reset on
   *  close. They drive ONLY the side box — never a full map re-render. */
  private hoveredZone: string | null = null;
  private pinnedZone: string | null = null;
  /** True while a map drag-pan is in progress. The map auto-refreshes on a 0.5s
   *  timer (main.ts) to keep sim washes/markers live; that rebuild wholesale-swaps
   *  the SVG, which would kill an in-flight drag (closure drag state dies with the
   *  old node) and misfire the click-to-pin guard. This INSTANCE flag survives the
   *  swap so refreshMap can skip it mid-gesture. */
  private mapDragging = false;
  /** Last markup written per live-refreshed panel (setPanelHtml): an UNCHANGED
   *  rebuild is skipped whole — no teardown under the cursor, no tooltip
   *  anchor torn mid-read, no listener re-wiring, no GC churn, twice a second. */
  private panelHtml = new WeakMap<Element, string>();
  private inventoryRenderOwner?: { world: World; seat: Seat; meta: Seat['meta'] };
  /** THE COUCH LENS (data/couch.ts): per-player panels remember which LOCAL
   *  seat opened them — the refresh renders THAT seat's data and the panel
   *  docks to that seat's flank. No entry = the local hero, and solo play
   *  never writes one that matters (panelSeat falls back to the local seat). */
  private panelSeatIds = new Map<HTMLElement, string>();
  /** THE HELD RIGHT-CLICK in flight on a bag tile / worn chip (beginLockHold),
   *  or null. Panel-level, never tile-level: a re-render mid-hold replaces
   *  the tile, and the hold must neither strand nor double-arm. */
  private itemHold = new ItemHoldController(pad => {
    if (pad) { dndCancel(); dndSwallowClick(); }
    hideTooltip();
    if (this.inventoryOpen) this.refreshInventory();
    if (this.salvageOpen) this.refreshSalvage();
    if (this.vendorOpen) this.refreshVendor();
  });
  /** THE BAG SORT's last press: the lit glyph and its direction — pressing
   *  the lit mode again flips it. Panel state, never saved (the bag's cells
   *  are the truth; this only says what the NEXT press will do). */
  private bagSort: { mode: string; dir: BagSortDir } | null = null;
  /** THE FOLIO (ui/folio.ts): dwell dialogs that would overlap bind into ONE
   *  tabbed book — the first opened holds the front, later ones arrive as
   *  shelved tabs on its thumb index. The core keeps no open flag of its own:
   *  every leaf enrolled below reads the panel's own `xOpen` and closes
   *  through the panel's own close path. One dialog up is byte-identical. */
  private readonly folio = new FolioCore(() => performance.now() / 1000);
  private readonly folioStrip = new FolioStrip(this.folio, undefined,
    () => `${panelMoveEpoch()}|${this.invLayoutKey}|${uiScaleNow()}|${window.innerWidth}|${window.innerHeight}`);
  private readonly folioSurfaces = new Map<HTMLElement, { id: string; isOpen: () => boolean; kind: string }>();
  private readonly emptyServices: HTMLElement[] = [];
  private conversation: DialogueUI | null = null;
  private conversationSpeakerId: number | null = null;
  private readonly serviceWorkspace = new ServiceWorkspace({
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
  /** The escape menu's MAIN view re-renderer, live only while the menu is up
   *  (showEscapeMenu sets it, hideEscapeMenu clears it) — the couch census
   *  watcher re-runs it so the join row enables the moment a second
   *  controller first speaks. */
  private escRefresh: (() => void) | null = null;
  /** Re-render the pause menu's MAIN view in place (couch census change).
   *  Subviews are left alone — esc-resume standing in the DOM marks the
   *  main view; options/keybinds replace it and must not be yanked. */
  refreshEscapeCouchRow(): void {
    if (this.escapeMenuOpen && this.escRefresh
      && document.getElementById('esc-resume')) this.escRefresh();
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
  private treeZoom = 1;
  private treePan = { x: 0, y: 0 };
  private treeViewOwner?: string | Seat;
  private treeBox = { minX: 0, minY: 0, w: 1000, h: 1000 };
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
  private saveExitPending = false;

  constructor(
    private getWorld: () => World,
    private getAccount: () => Account,
    private saveAccount: () => void,
    private getSettings: () => Settings,
    private saveSettings: () => void,
    /** True when this client is a NETWORK co-op CLIENT (world is a render shell,
     *  not the authority) — gates host-authoritative controls like End Run. */
    private isCoopClient: () => boolean = () => false,
    /** Tear down a co-op session and return to the menu. */
    private onLeaveCoop: () => void = () => { /* default no-op */ },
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
    bindFolioKeys(this.folio, l => !this.treeFullWindow && l.owner() === this.getWorld().localSeat.id, () => this.folioStrip.update());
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

    // THE CLOSE GLYPH's wire (closeGlyphHtml): ONE delegated click per root,
    // so a rebuilt template keeps its glyph live. Owned panels close for
    // their OWNER — the couch guest's ✕ closes the guest's bag: the toggle
    // with the owner's seat id IS the keyed close, byte for byte.
    const panelClosers: Array<[HTMLElement, () => void]> = [
      [this.inventory, () => this.closeInventory()],
      [this.worldMap, () => this.toggleMap()],
      [this.vendorMenu, () => this.closeVendor()],
      [this.salvageMenu, () => this.closeSalvage()],
      [this.fontMenu, () => this.closeFont()],
      [this.recallMenu, () => this.closeRecall()],
      [this.oracleMenu, () => this.closeOracle()],
      [this.bestiaryMenu, () => this.closeBestiary()],
      [this.boroughMenu, () => this.closeBorough()],
      [this.bountyMenu, () => this.closeBounties()],
      [this.caravanMenu, () => this.closeCaravan()],
      [this.sailMenu, () => this.closeSail()],
      [this.holdMenu, () => this.closeHold()],
      [this.mercMenu, () => this.closeMercMenu()],
      [this.vocationMenu, () => this.closeVocationMenu()],
      [this.escapeMenu, () => this.hideEscapeMenu()],
      // The start menu's glyph is BACK, not close: live only on subscreens
      // (Options, the Immortal roster), which arm startMenuBack; the menu
      // proper has nothing behind it and wears no glyph.
      [this.startMenu, () => this.startMenuBack?.()],
      // Class select likewise: the glyph walks classSelectBack when the
      // screen was reached from the start menu (no glyph renders otherwise).
      [this.classSelect, () => this.classSelectBack?.()],
      // The Mu card's glyph steps away from the vessel — the linger re-arms
      // on the next approach (the Dwell law's step-out).
      [this.muCard, () => this.closeMuClassCard()],
    ];
    for (const [root, close] of panelClosers) {
      root.addEventListener('click', (e) => {
        if (!(e.target instanceof Element) || !e.target.closest('[data-panel-x]')) return;
        e.preventDefault();
        e.stopPropagation(); // the glyph is the whole verb — no row behind it may also fire
        close();
      });
    }

    installUiPressGuard();

    // THE COUCH DOCK styles (data/couch.ts COUCH_CFG.panels): a guest-owned
    // panel claims its opener's flank instead of the centered classic.
    // Injected like the UI-scale sheet — no index.html edit, one source.
    const couchCss = document.createElement('style');
    couchCss.textContent = `
      .panel.couch-left { left: 12px !important; right: auto !important;
        transform: none !important; max-width: ${Math.round(COUCH_CFG.panels.sideWidthFrac * 100)}vw !important; }
      .panel.couch-right { right: 12px !important; left: auto !important;
        transform: none !important; max-width: ${Math.round(COUCH_CFG.panels.sideWidthFrac * 100)}vw !important; }`;
    document.head.appendChild(couchCss);

    // THE COUCH ACTION LATCH: while a DOM interaction inside a guest-owned
    // panel dispatches, world.uiActionSeatId names that guest — so every
    // requestMeta the handler fires routes to the GUEST's seat with zero
    // per-call-site edits. A pointerdown inside an owned panel also stamps
    // the GESTURE, so a drag that ends outside the panel (drop to ground)
    // still resolves as its owner. Cleared on a microtask after each
    // dispatch — the frame loop never sees a stale latch.
    const gestureSeats = new Map<number, string>();
    let lastReleasedSeat: string | null = null;
    const couchOwnerOf = (t: EventTarget | null): string | null => {
      if (!(t instanceof Node)) return null;
      for (const el of [this.charSheet, this.inventory, ...this.inventoryPages.entries().map(p => p.el), this.vendorMenu,
        this.salvageMenu, this.oracleMenu, this.bestiaryMenu, this.caravanMenu, this.recallMenu,
        this.bountyMenu, ...(this.memorySellPopup ? [this.memorySellPopup] : [])]) {
        if (el.contains(t)) {
          const id = this.panelSeatIds.get(el);
          return id && id !== this.getWorld().localSeat.id ? id : null;
        }
      }
      return null;
    };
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
      const seatId = couchOwnerOf(e.target) ?? this.getWorld().localSeat.id;
      if (!this.cancelSalvageMode(seatId)) return;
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
  private invLayoutKey = '';
  private invResizeRev = 0;
  private invHtmlRev = 0;
  private panelHtmlRev = 0;
  private folioWidthCache = new WeakMap<HTMLElement, { epoch: number; vw: number; vh: number; rev: number; positive: boolean }>();
  private fixedObstructionEls: HTMLElement[] | null = null;
  private cachedObstructions: { x: number; y: number; w: number; h: number }[] = [];
  private obstrCacheKey = '';
  private passiveFlapEl: Element | null = null;
  private passiveFlapRev = -1;
  private lastFlapExpanded: boolean | null = null;
  private bagCellsHtmlCache = new Map<string, string>();
  private buildPropCache = new WeakMap<HTMLElement, string>();
  private invMountedDom: {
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

  private setPanelHtml(el: Element, html: string): boolean {
    if (this.panelHtml.get(el) === html && (el.childElementCount > 0 || html === '')) return false;
    this.panelHtml.set(el, html);
    this.panelHtmlRev++;
    if (el === this.inventory) this.invHtmlRev++;
    if (el === this.inventory || el === this.buildPanel || el === this.invMountedDom?.scroll) replaceAbilityPanelHtml(el, html);
    else el.innerHTML = html;
    decorateInventoryPanel(el);
    return true;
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
  private closeGlyphHtml(title = 'Close (Esc)'): string {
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
    const owner = this.couchSeatFor(seatId).id;
    this.inventoryPages.request('skills', owner, mode);
  }

  /** Development pages always follow the inventory edge, including when moved. */
  private syncInventoryPages(): void {
    this.inventoryPages.sync();
    if (this.passiveFlapRev !== this.invHtmlRev) {
      this.passiveFlapEl = this.inventory.querySelector('[data-passiveflap]');
      this.passiveFlapRev = this.invHtmlRev;
      this.lastFlapExpanded = null;
    }
    if (this.passiveFlapEl && this.lastFlapExpanded !== this.treeOpen) {
      this.lastFlapExpanded = this.treeOpen;
      const exp = String(this.treeOpen);
      if (this.passiveFlapEl.getAttribute('aria-expanded') !== exp) this.passiveFlapEl.setAttribute('aria-expanded', exp);
    }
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

  /** One leaf row: the panel root + its own open flag + its own close path.
   *  bay/owner read the couch lens live (a guest's flank is its own bay),
   *  rect is the drawn box (THE MEASURED LAW + the strip's seat), and
   *  present() toggles ONLY the shelved class — the panel's `hidden` stays
   *  the panel's. `extra` carries the per-station reads (engaged/range),
   *  the arrival policy and the front refresh. */
  private folioLeaf(id: string, el: HTMLElement, title: () => string, isOpen: () => boolean,
    close: () => void, extra: Partial<FolioLeafSpec> = {}, pagePresented?: InventoryPage['presented']): FolioLeafSpec {
    this.folioSurfaces.set(el, { id, isOpen, kind: extra.kind ?? 'page' });
    return {
      id, title, isOpen, close,
      group: extra.kind === 'station' ? 'npc' : extra.kind === 'modal' ? 'modal' : 'player',
      present: (front) => {
        this.serviceWorkspace.sync();
        if (el.classList.contains('inventory-page')) {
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
      owner: () => this.panelSeatIds.get(el) ?? this.getWorld().localSeat.id,
      rect: () => {
        if (el.classList.contains('hidden') || el.classList.contains(FOLIO_SHELVED_CLASS)) return null;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
      },
      ...extra,
    };
  }

  private stashFolioSeat(el: HTMLElement, seat: { left: number; top: number } | null): void {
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
  private enrollFolioLeaves(): void {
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

  private wardrobeDispose: (() => void) | null = null;

  private closeWardrobeView(): void {
    this.wardrobeDispose?.();
    this.wardrobeDispose = null;
  }

  private wardrobeView(root: HTMLElement, back: () => void): void {
    this.closeWardrobeView();
    this.closeCodexView();
    this.escRefresh = null;
    const actor = this.getWorld().seats.length ? this.getWorld().player : undefined;
    this.wardrobeDispose = renderWardrobe(root, { account: this.getAccount(), back: () => { this.closeWardrobeView(); back(); }, floatKinds:this.getSettings().floatKinds,
      hud: { get: () => this.getSettings(), save: appearance => {
        const settings = this.getSettings();
        const artworkChanged = settings.skillArtwork !== appearance.skillArtwork;
        Object.assign(settings,appearance);
        applyCursor(settings.cursor); this.saveSettings();
        if (artworkChanged && this.inventoryOpen) this.refreshInventory(true);
        if (artworkChanged && this.vendorOpen) this.refreshVendor();
        if (this.mapOpen) this.refreshMap();
      } },
      interfaceStyle: { get: () => this.getSettings().interfaceStyle, rank: () => this.getSettings().enemyRankStyle, save: (style, rank) => {
        this.getSettings().enemyRankStyle = rank;
        this.getSettings().interfaceStyle = style;
        applyInterfaceStyle(style); this.saveSettings();
      } },
      save: () => { this.saveAccount(); this.onCosmeticsChanged?.(); },
      body: actor && actor.cosmeticKind !== 'wisp' ? { shape: actor.shape, color: actor.color, radius: actor.radius, material: actor.material, look: actor.look, adorn: actor.adorn }
        : { shape: 'circle', radius: 16, color: CLASSES[0].color, look: CLASSES[0].look }, // the account Wardrobe also opens between lives
      skills: [...new Set([...(actor?.skills ?? []).flatMap(s => s ? [s.def.id] : []),
        ...(actor ? this.getWorld().localSeat.meta.knownSkills.keys() : []),
        ...(this.getAccount().cosmetics.applications ?? []).map(binding => binding.skill), ...this.getAccount().unlockedSkills])]
        .flatMap(id => SKILLS[id] ? [{ id, name: SKILLS[id].name }] : []).sort((a, b) => a.name.localeCompare(b.name)), // cosmetic overrides can be prepared between lives
    });
    presentInterfaceView(root, 'wardrobe');
  }

  private closeCodexView(): void {
    this.codexDispose?.(); this.codexDispose = null;
  }

  private codexView(root: HTMLElement, back: () => void, page?: string): void {
    const context = root === this.escapeMenu ? 'world' : sideScreenContext();
    this.closeWardrobeView();
    this.closeCodexView();
    this.escRefresh = null;
    hideTooltip(); dndCancel();
    this.codexDispose = renderCodex(root, { account: () => this.getAccount(),
      ledgerView: () => {
        const w = this.getWorld();
        return w && w.localSeat && !w.gameOver && w.account === this.getAccount() && w.metaProgressionActive()
          ? w.runFoundationalLedger(w.localSeat)
          : undefined;
      },
      state: this.codexState,
      paintPortraits: el => this.paintPortraitsIn(el), page, readMechanic:this.readSkillMechanic,
      shell: { profile: SIDE_SCREENS.codex, context },
      back: () => { this.closeCodexView(); back(); },
    });
    presentInterfaceView(root, 'codex');
  }

  showCodex(page?: string): void {
    // The same pause policy as the menu: timed rites and co-op keep their own clocks.
    this.escapeMenuOpen = true;
    this.menuBar.closeTray();
    if (!this.getWorld().harvestPauseLocked()) this.getWorld().timeflow.holdSurface('menu:escape');
    this.escapeMenu.classList.remove('hidden');
    this.codexView(this.escapeMenu, () => this.hideEscapeMenu(), page);
  }

  showWardrobe(): void {
    this.closeCodexView();
    clearInspection();
    this.escapeMenuOpen = true;
    // Account cosmetics are available even when scene character pages are sealed.
    // A timed harvest still runs: opening appearance must not bypass its pause lock.
    if (!this.getWorld().harvestPauseLocked()) this.getWorld().timeflow.holdSurface('menu:escape');
    this.escapeMenu.classList.remove('hidden');
    this.wardrobeView(this.escapeMenu, () => this.hideEscapeMenu());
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

  /** Open the map panel on a tab — showing that tab already, close it (the
   *  menu's toggle grammar); showing the other, switch. */
  openMapTab(tab: 'map' | 'quests'): void {
    if (this.mapOpen && this.mapTab === tab) { this.toggleMap(); return; }
    this.mapTab = tab;
    if (this.mapOpen) this.refreshMap(); else this.toggleMap();
  }

  showQuestReward(): void {
    this.mapTab = 'quests';
    if (this.mapOpen) this.refreshMap(); else this.toggleMap();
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

  private shopVisitKey(speakerId: number): string {
    return JSON.stringify([this.getWorld().meta.charId, this.getWorld().actors.find(a => a.id === speakerId)?.defId]);
  }
  private shopVisited(speakerId: number): boolean {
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
  private acceptInscriptionReply(world: World, visible: boolean): void {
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
    const hero = this.getWorld().localSeat.id;
    return this.folio.anyBook(undefined, l => l.owner() === hero);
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
  private layoutRoots(): HTMLElement[] {
    return this.movableRoots;
  }

  /** Esc's dialog step: close the FRONT leaf of the hero's (or the named
   *  seat's) most recently touched book, through that leaf's own close.
   *  True when one closed — the fixed cascades stay as the belt beneath. */
  folioCloseFront(seatId?: string): boolean {
    const id = seatId ?? this.getWorld().localSeat.id;
    const closed = this.folio.closeFront(l => l.owner() === id);
    if (closed) this.folioStrip.update();
    return closed;
  }

  /** NPC dismissal precedes every player-panel Escape policy. Touching a
   * player ribbon must not change which group Escape dismisses first. */
  closeNpcFront(seatId: string = this.getWorld().localSeat.id): boolean {
    this.folio.sync();
    const closed = this.folio.closeFront(l => l.owner() === seatId && l.group === 'npc');
    if (closed) this.folioStrip.update();
    return closed;
  }

  /** Walk the hero's open book one tab (the menu twin of Tab / Shift+Tab). */
  folioCycle(dir: 1 | -1): boolean {
    const id = this.getWorld().localSeat.id;
    const moved = this.folio.cycle(dir, l => l.owner() === id) !== null;
    if (moved) this.folioStrip.update();
    return moved;
  }

  /** Logical front of a folio book. A compact workspace can show the bag
   * instead while retaining this service's sell/break verbs. */
  private folioDrawn(el: HTMLElement): boolean {
    return !el.classList.contains(FOLIO_SHELVED_CLASS);
  }

  // --- THE COUCH LENS (data/couch.ts) ---------------------------------------

  /** Resolve a seat id to a LIVE local seat — a couch guest by id, else the
   *  local hero. The fallback IS the solo path: no id, no guests, no change. */
  private couchSeatFor(seatId?: string): Seat {
    const w = this.getWorld();
    return (seatId && w.seats.find(s => s.couch && s.id === seatId)) || w.localSeat;
  }

  /** The seat a panel is currently showing (its opener; local hero when unowned). */
  private panelSeat(el: HTMLElement): Seat {
    return this.couchSeatFor(this.panelSeatIds.get(el));
  }

  /** Stamp a panel's owner + dock it to that owner's flank. The local hero
   *  clears the dock — the classic centered layout, byte-identical solo. */
  private ownPanel(el: HTMLElement, seat: Seat): void {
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
    // THE MENU BAR's tray is the hero's (its pad pointer wakes on it).
    if (this.menuBar.isTrayOpen() && seatId === this.getWorld().localSeat.id) return true;
    if (this.memoryReveal.isOpen || this.escapeMenuOpen || this.minigameActive || this.couchJoinOpen
      || this.caravanOpen || this.mercOpen || this.sailOpen || this.holdOpen
      || this.vocationOpen || this.boroughOpen || this.muCardOpen
      || !this.startMenu.classList.contains('hidden')) return true;
    const owned = (el: HTMLElement, open: boolean): boolean =>
      open && (this.panelSeatIds.get(el) ?? this.getWorld().localSeat.id) === seatId;
    return owned(this.charSheet, this.charSheetOpen)
      || owned(this.inventory, this.inventoryOpen)
      || owned(this.worldMap, this.mapOpen)
      || owned(this.vendorMenu, this.vendorOpen)
      || owned(this.salvageMenu, this.salvageOpen)
      || owned(this.fontMenu, this.fontOpen)
      || owned(this.recallMenu, this.recallOpen)
      || owned(this.oracleMenu, this.oracleOpen)
      || owned(this.bestiaryMenu, this.bestiaryOpen);
  }

  /** Seat-scoped panel census + close (the couch escape cascade): only the
   *  named seat's owned panels count/close — hideAll() stays the full clear. */
  anyPanelOpenFor(seatId: string): boolean {
    if (this.couchPanelBlocking?.(seatId)) return true;
    if (this.inventoryPages.isIndependent('passives', seatId)) return true;
    const owned = (el: HTMLElement, open: boolean): boolean =>
      open && (this.panelSeatIds.get(el) ?? this.getWorld().localSeat.id) === seatId;
    return owned(this.charSheet, this.charSheetOpen)
      || owned(this.inventory, this.inventoryOpen)
      || owned(this.worldMap, this.mapOpen);
  }
  hideAllFor(seatId: string): void {
    if (this.inventoryPages.isIndependent('passives', seatId)) this.closeTree();
    const owned = (el: HTMLElement): boolean =>
      (this.panelSeatIds.get(el) ?? this.getWorld().localSeat.id) === seatId;
    // Hide the parent before closing enrolled pages so every development page keeps its session membership.
    if (this.inventoryOpen && owned(this.inventory)) this.toggleInventory(seatId);
    if (this.charSheetOpen && owned(this.charSheet)) this.toggleCharSheet(seatId);
    if (this.mapOpen && owned(this.worldMap)) this.toggleMap();
    if (this.vendorOpen && owned(this.vendorMenu)) this.closeVendor();
    if (this.salvageOpen && owned(this.salvageMenu)) this.closeSalvage();
    if (this.fontOpen && owned(this.fontMenu)) this.closeFont();
    if (this.recallOpen && owned(this.recallMenu)) this.closeRecall();
    if (this.oracleOpen && owned(this.oracleMenu)) this.closeOracle();
    if (this.bestiaryOpen && owned(this.bestiaryMenu)) this.closeBestiary();
    this.folio.sync();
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
    const w = this.getWorld();
    const mine = (el: HTMLElement): boolean =>
      (this.panelSeatIds.get(el) ?? w.localSeat.id) === seatId;
    const hostOwned = seatId === w.localSeat.id;
    let closed = 0;
    // Hide the parent before closing books so every development page keeps
    // its session membership. A keep-inventory sweep dismisses pages first.
    if (this.inventoryOpen && mine(this.inventory) && !keep.includes('inventory')) {
      this.toggleInventory(seatId);
      this.folio.sync();
      closed++;
    }
    for (const v of this.folio.views()) if (v.owner === seatId) closed += this.folio.closeAll(v.key);
    const belt: Array<[boolean, () => void]> = [
      [this.caravanOpen && mine(this.caravanMenu), () => this.closeCaravan()],
      [this.vendorOpen && mine(this.vendorMenu), () => this.closeVendor()],
      [this.salvageOpen && mine(this.salvageMenu), () => this.closeSalvage()],
      [this.fontOpen && mine(this.fontMenu), () => this.closeFont()],
      [this.recallOpen && mine(this.recallMenu), () => this.closeRecall()],
      [this.oracleOpen && mine(this.oracleMenu), () => this.closeOracle()],
      [this.bestiaryOpen && mine(this.bestiaryMenu), () => this.closeBestiary()],
      [hostOwned && this.sailOpen, () => this.closeSail()],
      [hostOwned && this.holdOpen, () => this.closeHold()],
      [hostOwned && this.bountiesOpen, () => this.closeBounties()],
      [hostOwned && this.mercOpen, () => this.closeMercMenu()],
      [hostOwned && this.boroughOpen, () => this.closeBorough()],
      [hostOwned && this.vocationOpen, () => this.closeVocationMenu()],
    ];
    for (const [open, close] of belt) if (open) { close(); closed++; }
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
   *  its ordinary panels. Host-global dialogs (caravan, sail, hold, merc,
   *  borough, vocation) belong to the local hero. True = press consumed. */
  escCascadeFor(seatId: string): boolean {
    if (this.dismissFullWindowTree(seatId)) return true;
    if (this.cancelSalvageMode(seatId)) return true;
    if (this.closeNpcFront(seatId)) return true;
    // THE ESCAPE POLICY (ui/escapeConfig.ts): a sweep mode clears the seat's
    // whole screen in one press; 'step' walks the classic cascade below.
    const mode = escapeModeOf(this.getSettings().escapeCloses);
    if (mode.id !== 'step') return this.escapeSweep(seatId, mode.keep);
    const w = this.getWorld();
    const mine = (el: HTMLElement): boolean =>
      (this.panelSeatIds.get(el) ?? w.localSeat.id) === seatId;
    const hostOwned = seatId === w.localSeat.id;
    // THE FOLIO first: the seat's book closes its FRONT leaf — the one on
    // screen — through that leaf's own close path (the fixed rows below stay
    // as the belt for anything not enrolled).
    if (this.folio.closeFront(l => l.owner() === seatId)) { this.folioStrip.update(); return true; }
    if (this.couchPanelEsc?.(seatId)) return true;
    // The Caravan dialog is OWNED (showCaravan stamps the seat that lingered):
    // the guest who called the escort dismisses it with their own Ⓑ. Unowned
    // (solo, every hero-opened dialog) `mine` is the hero's — as it always was.
    if (this.caravanOpen && mine(this.caravanMenu)) { this.closeCaravan(); return true; }
    if (this.vendorOpen && mine(this.vendorMenu)) { this.closeVendor(); return true; }
    if (this.salvageOpen && mine(this.salvageMenu)) { this.closeSalvage(); return true; }
    if (this.fontOpen && mine(this.fontMenu)) { this.closeFont(); return true; }
    if (this.recallOpen && mine(this.recallMenu)) { this.closeRecall(); return true; }
    if (this.oracleOpen && mine(this.oracleMenu)) { this.closeOracle(); return true; }
    if (this.bestiaryOpen && mine(this.bestiaryMenu)) { this.closeBestiary(); return true; }
    if (hostOwned && this.sailOpen) { this.closeSail(); return true; }
    if (hostOwned && this.mercOpen) { this.closeMercMenu(); return true; }
    if (hostOwned && this.boroughOpen) { this.closeBorough(); return true; }
    if (hostOwned && this.vocationOpen) { this.closeVocationMenu(); return true; }
    if (this.anyPanelOpenFor(seatId)) { this.hideAllFor(seatId); return true; }
    return false;
  }

  // --- THE GEAR LANES (ui/dnd.ts) --------------------------------------------
  // The whole inventory speaks the ONE drag fabric — the same twin gestures
  // (press-drag / click-lift) the grimoire taught. Sources mint payloads,
  // targets consume them through requestMeta, and the DOM declares every
  // participant with data-drag / data-drop attributes that survive re-renders.
  // No lane keeps private lift state; the fabric IS the carry.

  /** Where a gearItem payload was lifted from: 'bag' or a doll slot id. */
  private payloadOrigin(p: { data?: unknown }): string {
    const d = p.data as { from?: string } | undefined;
    return d?.from ?? 'bag';
  }

  /** The cell of the piece the hand took hold of (a bag lift; 0,0 off the
   *  doll) — THE LANDING LAW's offset: origin = hovered cell − grab. */
  private payloadGrab(p: { data?: unknown }): { x: number; y: number } {
    const d = p.data as { grab?: { x: number; y: number } } | undefined;
    return d?.grab ?? { x: 0, y: 0 };
  }

  /** Resolve a gearItem payload's live item (bag or doll — never stale).
   *  Reads the INVENTORY PANEL's owner — gear gestures lift from that bag. */
  private payloadGear(p: { arg: string }): ItemInstance | undefined {
    const m = this.panelSeat(this.inventory).meta;
    // ONE address space: bag, doll and every side board (findCarried).
    return findCarried(m, Number(p.arg))?.item;
  }

  /** The forgiving vestige landing (whole tile / worn chip): first EMPTY
   *  socket takes it; all full → the pips flash gold and nothing is consumed
   *  (an overwrite is only ever an AIMED pip drop, never guessed). */
  private forgivingInlay(el: HTMLElement, uid: number, vestigeId: string): void {
    const sockets = this.findItem(uid)?.sockets;
    if (!sockets?.length) return;
    const empty = sockets.findIndex(s => s === null);
    if (empty >= 0) { this.socketVestige(uid, empty, vestigeId); return; }
    el.querySelectorAll<HTMLElement>('[data-sock]').forEach(pip => {
      pip.style.textShadow = '0 0 8px #ffd700';
      window.setTimeout(() => { pip.style.textShadow = ''; }, 650);
    });
  }

  private installGearDnd(): void {
    const world = (): World => this.getWorld();
    const gearRefresh = (): void => { this.refreshInventory(); this.refreshCharSheet(); this.refreshOracle(); };
    const relicRefresh = gearRefresh;
    const relicItem = (p: { arg: string }) => {
      const w = world(), seat = this.panelSeat(this.oracleMenu);
      return seat === w.localSeat ? w.account.reliquary.items.find(i => i.uid === Number(p.arg))
        ?? seat.meta.items.find(i => i.uid === Number(p.arg)) : undefined;
    };
    const stashPayload = (kind: string, arg: string, el: HTMLElement, at: { x: number; y: number } | undefined, item: ItemInstance | undefined): DragPayload | null => {
      if (!item || !world().canManageAccountRelics(this.panelSeat(this.oracleMenu))) return null;
      const size = itemGridSize(item), rect = el.getBoundingClientRect();
      const grab = { x: Math.max(0, Math.min(size.w - 1, Math.floor(((at?.x ?? rect.left) - rect.left) / (rect.width / size.w)))),
        y: Math.max(0, Math.min(size.h - 1, Math.floor(((at?.y ?? rect.top) - rect.top) / (rect.height / size.h)))) };
      return { kind, arg, label: item.name, data: { grab }, ghostHtml: this.footprintFaceHtml(item, size),
        ghostOffset: { x: rect.left - (at?.x ?? rect.left), y: rect.top - (at?.y ?? rect.top) }, ghostBare: true };
    };
    registerDragSource({ kind: 'relicTile', clickLift: true,
      payload: (arg, el, at) => stashPayload('relicTile', arg, el, at, relicItem({ arg })) });
    const relicCellPlan = (p: DragPayload, arg: string) => {
      const w = world(), seat = this.panelSeat(this.oracleMenu), item = relicItem(p);
      if (!['relicTile', 'gearItem'].includes(p.kind) || !item || !w.canManageAccountRelics(seat)) return;
      if ((seat.meta.containers.reliquary ?? []).includes(item) && w.reliquaryRefusal(seat)) return;
      const [page, cx, cy] = arg.split(':').map(Number), grab = this.payloadGrab(p);
      const target = { page, x: cx - grab.x, y: cy - grab.y };
      return planRelicStorage(w.account, item, target) ? target : undefined;
    };
    const storageMiss = (p: DragPayload, arg: string, reserve: boolean): boolean => {
      const w = world(), seat = this.panelSeat(this.oracleMenu);
      const def = reserve ? RELIC_STASH : STASH_DEFS[w.seatModeDef(seat).stash ?? ''];
      if (!def || !w.canManageAccountRelics(seat)) return false;
      const item = p.kind === 'relicTile' ? relicItem(p)
        : p.kind === 'personalStashTile' ? seat.meta.stash?.items.find(i => i.uid === Number(p.arg))
        : p.kind === 'gearItem' ? this.payloadGear(p) : undefined;
      if (!item) return false;
      const [cx, cy] = arg.split(':').slice(-2).map(Number), grab = this.payloadGrab(p);
      const kind = !def.accepts(item) ? (reserve ? 'account' : 'private')
        : seat.meta.containers.reliquary?.includes(item) ? w.reliquaryBlock(seat) : undefined;
      const block = kind ? { kind } as const : gridBlock(itemGridSize(item), cx - grab.x, cy - grab.y, def.board);
      const target = reserve ? 'relicCell' : 'personalStashCell';
      this.storageMotion.show(this.oracleMenu, `[data-drop="${target}:${arg}"]`, block);
      return true;
    };
    registerDropTarget({ kind: 'relicCell', accepts: (p, arg) => !!relicCellPlan(p, arg),
      refused: (p, arg) => storageMiss(p, arg, true), drop: (p, arg) => {
      const target = relicCellPlan(p, arg); if (!target) return;
      world().requestMeta({ t: 'relicStashMove', uid: Number(p.arg), ...target }); relicRefresh();
    } });
    registerDragSource({ kind: 'personalStashTile', clickLift: true, payload: (arg, el, at) => {
      const seat = this.panelSeat(this.oracleMenu);
      const item = seat.meta.stash?.items.find(i => i.uid === Number(arg));
      return stashPayload('personalStashTile', arg, el, at, item);
    } });
    // BOUNTY BOARD CLAIM SHELF (Ritual-style): press-and-drag lifts the real
    // footprint ghost onto any bag cell; a plain click takes straight to pack.
    registerDragSource({
      kind: 'bountyReward',
      clickLift: false,
      payload: (arg) => {
        const w = world();
        const r = w.bountyRewards.find(x => x.item.uid === Number(arg));
        if (!r || !w.nearBountyBoard(this.panelSeat(this.bountyMenu), r.boardId)) return null;
        const size = itemGridSize(r.item);
        const half = (BAG_CELL_PX / 2) * uiScaleNow();
        return {
          kind: 'bountyReward', arg, label: r.item.name,
          data: { from: 'bountyBoard', grab: { x: 0, y: 0 } },
          ghostHtml: this.footprintFaceHtml(r.item, size),
          ghostOffset: { x: -half, y: -half },
          ghostBare: true,
        };
      },
    });
    const personalStashPlan = (p: DragPayload, arg: string) => {
      const w = world(), seat = this.panelSeat(this.oracleMenu), def = STASH_DEFS[w.seatModeDef(seat).stash ?? ''];
      if (!def || !w.canManageAccountRelics(seat) || !['gearItem', 'personalStashTile'].includes(p.kind)) return;
      const stash = seat.meta.stash ?? { items: [], layout: emptyStash(def) };
      const item = (p.kind === 'gearItem' ? seat.meta.items : stash.items).find(i => i.uid === Number(p.arg));
      if (!item) return;
      const [cx, cy] = arg.split(':').map(Number), grab = this.payloadGrab(p), target = { page: 0, x: cx - grab.x, y: cy - grab.y };
      return planStashMove(def, personalStashEntries(stash), stash.layout, { key: String(item.uid), item }, target) ? target : undefined;
    };
    registerDropTarget({ kind: 'personalStashCell', accepts: (p, arg) => !!personalStashPlan(p, arg),
      refused: (p, arg) => storageMiss(p, arg, false), drop: (p, arg) => {
      const target = personalStashPlan(p, arg); if (!target) return;
      world().requestMeta({ t: 'personalStash', uid: Number(p.arg), operation: p.kind === 'gearItem' ? 'store' : 'move', x: target.x, y: target.y }); relicRefresh();
    } });

    // SOURCES ----------------------------------------------------------------
    // Bag tiles AND worn doll chips lift the same payload kind; `data.from`
    // remembers the origin so targets can route move vs unequip vs re-slot.
    registerDragSource({
      kind: 'gearItem',
      clickLift: true,
      payload: (arg, el, at) => {
        const item = this.payloadGear({ arg });
        if (!item) return null;
        const m = this.panelSeat(this.inventory).meta;
        // 'bag', a doll slot id, or 'c:<container>' for a piece lifted off a
        // side board (THE CONTAINER FABRIC — one origin word, every target).
        const from = containerOriginOf(m, item.uid);
        // THE FOOTPRINT GHOST (her ask 2026-09-05): the WHOLE piece rides the
        // hand, hanging from the cell it was taken hold of — a bag lift
        // CLONES its own tile (drawn == the tile: gem face, sockets, count,
        // the lock pip, nothing re-painted), a worn chip lifts the piece at
        // its bag size grabbed at its first cell's centre. `grab` is THE
        // LANDING LAW's other half: the origin lands at pointer-cell − grab
        // (bagLanding), so the ghost sits exactly where the piece will.
        const s = itemGridSize(item);
        if (from === 'bag' && el.hasAttribute('data-bag-item')) {
          const rect = el.getBoundingClientRect();
          const px = at ?? { x: rect.left, y: rect.top };
          // Measured, not assumed — honest under the UI-scale zoom.
          const cellW = rect.width / s.w, cellH = rect.height / s.h;
          const grab = {
            x: Math.max(0, Math.min(s.w - 1, Math.floor((px.x - rect.left) / cellW))),
            y: Math.max(0, Math.min(s.h - 1, Math.floor((px.y - rect.top) / cellH))),
          };
          return {
            kind: 'gearItem', arg, label: item.name,
            data: { from, grab, isSkillGem: item.gem?.kind === 'skill' },
            ghostHtml: this.bagTileGhostHtml(el),
            ghostOffset: { x: rect.left - px.x, y: rect.top - px.y },
            ghostBare: true,
          };
        }
        const half = (BAG_CELL_PX / 2) * uiScaleNow();
        return {
          kind: 'gearItem', arg, label: item.name,
          data: { from, grab: { x: 0, y: 0 }, isSkillGem: item.gem?.kind === 'skill' },
          ghostHtml: this.footprintFaceHtml(item, s),
          ghostOffset: { x: -half, y: -half },
          ghostBare: true,
        };
      },
    });
    // Satchel vestige rows (the native-HTML5 drag these rows used to carry is
    // gone — the fabric's pointer gestures serve mouse and pad alike).
    registerDragSource({
      kind: 'vestige',
      clickLift: true,
      payload: (vid) => {
        const v = VESTIGES[vid];
        if (!v || (world().meta.vestiges[vid] ?? 0) <= 0) return null;
        return {
          kind: 'vestige', arg: vid, label: v.name,
          ghostHtml: `<span style="color:${v.color};font-weight:bold">${v.glyph}</span>`
            + `<span style="color:${v.color}">${v.name.split(',')[0]}</span>`,
        };
      },
    });
    // (THE RESIDENCE, M1: the old skillGem/supportGem row sources retired —
    // loose gems are bag tiles now and lift as ordinary gearItem payloads.)

    // TARGETS ----------------------------------------------------------------
    // Bag cells — THE LANDING LAW: the cell under the ghost's GRABBED cell
    // resolves the piece's origin (cell − grab), and ONE resolver
    // (bagLanding) answers accepts, drop and the painted preview alike: a
    // clean fit lands; a bag re-place may swap through ONE blocker that fits
    // the vacated spot (the engine's own swapBlockerFits — drawn == tested);
    // a worn piece lands clean, or trades with the one compatible piece its
    // footprint covers (the swap-equip). The lit cells still teach live —
    // each says "hover here and the piece lands".
    registerDropTarget({
      kind: 'bagCell',
      accepts: (p, arg, committing) => this.bagLanding(p, arg, committing).verdict !== 'blocked',
      refused: (p, arg, el) => {
        if (p.kind === 'rackSeat') return this.refuseRackLanding(p, arg);
        if (p.kind === 'relicTile' || p.kind === 'personalStashTile' ||
            (p.kind === 'gearItem' && originContainerId(this.payloadOrigin(p)) === 'reliquary')) {
          const { x, y, w, h } = this.bagLanding(p, arg, true);
          const gate = p.kind === 'gearItem' && world().reliquaryBlock(this.panelSeat(this.inventory));
          this.storageMotion.show(this.inventory, `[data-drop="bagCell:${arg}"]`,
            gate ? { kind: gate } : gridBlock({ w, h }, x, y, bagBoard()));
          return true;
        }
        if (p.kind !== 'gearItem') return this.refusedInscription(p, el, 'cell');
        const item = this.payloadGear(p);
        if (!item || !SLOT_BY_ID[this.payloadOrigin(p)]) return false;
        const { x, y, w, h } = this.bagLanding(p, arg, true);
        this.showWorkshopBlock(this.inventory, { kind: 'cell', uid: item.uid, x, y, w, h });
        return true;
      },
      drop: (p, arg) => {
        const l = this.bagLanding(p, arg, true);
        const uid = Number(p.arg);
        if (p.kind === 'relicTile') {
          if (l.verdict !== 'blocked') world().requestMeta({ t: 'withdrawRelic', uid, x: l.x, y: l.y });
          relicRefresh(); return;
        }
        if (p.kind === 'personalStashTile') {
          if (l.verdict !== 'blocked') world().requestMeta({ t: 'personalStash', uid, operation: 'take', x: l.x, y: l.y });
          relicRefresh(); return;
        }
        if (p.kind === 'bountyReward') {
          if (l.verdict !== 'blocked') {
            const target = this.bountyMenu.querySelector<HTMLElement>('[data-bounty-take="' + uid + '"]');
            this.onCargo(this.bountyMenu, target, () => {
              world().requestMeta({ t: 'bountyClaimReward', uid, x: l.x, y: l.y });
              if (!world().bountyRewards.some(r => r.item.uid === uid)) this.memFlash.set(uid, Date.now() + 2600);
              this.refreshBounties();
              this.refreshInventory();
            });
          }
          return;
        }
        if (p.kind === 'bagSockGem') {
          const [uid, bagSocket] = p.arg.split(':').map(Number);
          if (l.verdict === 'unequip') {
            world().requestMeta({ t: 'unsocketBagSkill', uid, socket: bagSocket, x: l.x, y: l.y });
          }
          gearRefresh();
          return;
        }
        if (p.kind === 'sockGem') {
          const idx = p.arg.lastIndexOf(':');
          const skillId = idx > 0 ? p.arg.slice(0, idx) : '';
          const socket = idx > 0 ? Number(p.arg.slice(idx + 1)) : -1;
          if (l.verdict === 'unequip') {
            world().requestMeta({ t: 'unsocket', skillId, socket, x: l.x, y: l.y });
          } else if (l.verdict === 'swap' && l.with) {
            world().requestMeta({ t: 'socket', uid: l.with.uid, skillId, socket });
          }
          gearRefresh();
          return;
        }
        if (p.kind === 'rackSeat' || p.kind === 'artCard') {
          const seat = this.panelSeat(this.inventory);
          const hero = world().seatHero(seat);
          const slot = p.kind === 'rackSeat' ? Number(p.arg) : hero.skills.findIndex(s => s?.def.id === p.arg);
          const inst = p.kind === 'rackSeat' ? hero.skills[slot] : seat.meta.knownSkills.get(p.arg);
          if (inst) {
            if (l.verdict === 'unequip') {
              this.requestMemory(this.inventory, `[data-cell="${arg}"]`, { t: 'unlearn', skillId: inst.def.id, x: l.x, y: l.y });
            } else if (l.verdict === 'swap' && l.with) {
              this.requestMemory(this.inventory, this.bagAddress(l.with.uid), slot >= 0 ? { t: 'learn', uid: l.with.uid, slot } : { t: 'learn', uid: l.with.uid });
            }
          }
          gearRefresh();
          return;
        }
        if (l.verdict === 'place' || l.verdict === 'swap') {
          world().requestMeta({ t: 'moveItem', uid, x: l.x, y: l.y });
          this.refreshInventory();
          return;
        }
        if (l.verdict === 'unequip') {
          // THE CONTAINER FABRIC: a piece lifted off a side board lands in
          // the bag through containerTake (the aimed cell, the unequip law).
          const cid = originContainerId(l.from);
          if (cid) world().requestMeta({ t: 'containerTake', container: cid, uid, x: l.x, y: l.y });
          else this.requestFitting({ t: 'unequipItem', slot: l.from, x: l.x, y: l.y });
        }
        else if (l.verdict === 'swapEquip' && l.with) this.requestFitting({ t: 'equipItem', uid: l.with.uid, slot: l.from });
        else return;
        gearRefresh();
      },
    });
    // Occupied tiles: a VESTIGE payload takes the forgiving inlay. Gear
    // payloads never reach a tile — under a gear carry the tiles are
    // pointer-transparent (index.html body.dnd-kind-gearItem), so the cell
    // beneath speaks THE LANDING LAW; a tile that somehow caught one refuses
    // and the ghost's miss face says so — never a silent wrong landing.
    registerDropTarget({
      kind: 'gearTile',
      accepts: (p, arg) => p.kind === 'vestige' && !!this.findItem(Number(arg))?.sockets?.length,
      drop: (p, arg, el) => {
        if (p.kind === 'vestige') this.forgivingInlay(el, Number(arg), p.arg);
      },
    });
    // Doll slots: gear equips (or re-slots, worn→worn); a vestige takes the
    // forgiving inlay on whatever the slot wears. Category gates the light-up;
    // the engine tests the level and identifies the attempted fitting.
    registerDropTarget({
      kind: 'equipSlot',
      accepts: (p, slotId) => {
        const m = world().meta;
        if (p.kind === 'vestige') return !!m.equipped[slotId]?.sockets?.length;
        if (p.kind !== 'gearItem') return false;
        if (this.payloadOrigin(p) === slotId) return false; // its own slot
        const item = this.payloadGear(p);
        const base = item && ITEM_BASES[item.baseId];
        const slot = SLOT_BY_ID[slotId];
        return !!(base && slot?.enabled && slot.accepts.includes(base.category));
      },
      drop: (p, slotId, el) => {
        if (p.kind === 'vestige') {
          const worn = world().meta.equipped[slotId];
          if (worn) this.forgivingInlay(el, worn.uid, p.arg);
          return;
        }
        this.requestFitting({ t: 'equipItem', uid: Number(p.arg), slot: slotId });
        gearRefresh();
      },
    });
    // Socket pips: the PRECISE vestige landing — occupied or not (an aimed,
    // deliberate overwrite, exactly the old drag's pip drop).
    registerDropTarget({
      kind: 'sock',
      accepts: (p) => p.kind === 'vestige',
      drop: (p, arg) => {
        const [uid, sock] = arg.split(':').map(Number);
        this.socketVestige(uid, sock, p.arg);
      },
    });
    // THE WORLD: the game canvas takes gear and gems alike — dragging a thing
    // out of the panel onto the ground drops it at your feet (the oldest ARPG
    // gesture there is). One address space now (M1): everything drops by uid,
    // and a gem wrapper unwraps as it falls (the ground speaks bare gems) —
    // the old index-drift re-resolve hack died with the index.
    registerDropTarget({
      kind: 'ground',
      // (a locked piece refuses the ground — the ghost's miss face says so
      // before the engine's own refusal would)
      accepts: (p) => p.kind === 'gearItem' && !this.payloadGear(p)?.locked,
      refused: p => {
        if (p.kind !== 'gearItem' || !this.payloadGear(p)?.locked) return false;
        this.showWorkshopBlock(this.inventory, { kind: 'lock', uid: Number(p.arg) });
        return true;
      },
      drop: (p) => {
        this.requestFitting({ t: 'dropItem', uid: Number(p.arg) });
        gearRefresh();
      },
    });
    registerDropTarget({
      kind: 'destroyItem',
      accepts: p => p.kind === 'gearItem' && this.payloadOrigin(p) === 'bag'
        && world().canDestroyBagItem(this.panelSeat(this.inventory), Number(p.arg)),
      drop: p => {
        world().requestMeta({ t: 'destroyItem', uid: Number(p.arg) });
        gearRefresh();
      },
    });
    // THE BOROUGH ARMING PANEL: drop a bag piece onto the open panel to gift
    // it to the villager under parley (the same intent the panel's buttons
    // route — one authority, two gestures).
    registerDropTarget({
      kind: 'armFolk',
      accepts: (p) => p.kind === 'gearItem' && !this.payloadGear(p)?.locked, // a locked piece is never gifted
      drop: (p, arg) => {
        world().requestMeta({ t: 'armFolkItem', folkId: Number(arg), uid: Number(p.arg) });
        this.refreshBorough();
        gearRefresh();
      },
    });

    // THE LANDING PREVIEW: while a gear payload is up, the bag grid paints
    // the resolved footprint under the pointer — gold lands clean, amber
    // swaps (the piece it trades with rims amber too), red is refused (the
    // ghost's miss face agrees). The cells beneath speak because the tiles
    // are pointer-transparent for the carry; the fabric's `dndend` clears
    // the paint, so a cancel never strands a painted promise. The pad's
    // glide dispatches the same pointermove, so its ring paints the same.
    document.addEventListener('dndhover', (e) => {
      const p = dndCarried();
      if (!p || (p.kind !== 'gearItem' && p.kind !== 'sockGem' && p.kind !== 'bagSockGem' && p.kind !== 'rackSeat' && p.kind !== 'artCard')) return;
      const cell = (e as CustomEvent<HTMLElement | null>).detail;
      const grid = cell?.hasAttribute('data-cell') && cell.closest<HTMLElement>('[data-bag-grid]');
      if (!cell || !grid) { this.clearBagLanding(); return; }
      // A side board's grid names itself (data-container-grid): its cells
      // paint the CONTAINER landing law; the bag's cells paint the bag's.
      const cid = grid.dataset.containerGrid;
      this.paintBagLanding(grid, cid
        ? this.containerPane.landing(p, cid, cell.dataset.cell!)
        : this.bagLanding(p, cell.dataset.cell!), cell, p);
    }, true);
    document.addEventListener('dndend', () => {
      this.clearBagLanding();
      this.containerPane.clearLandingMemo();
    });
    // THE CONTAINER FABRIC's own targets (a board's cells, its tray).
    this.containerPane.registerDnd();
  }

  /** Route the receipt through the initiating panel. A learned Art's button
   * may be rebuilt, a granted Art has no level button, and a depleted loose
   * Inscription loses its plus sign. Keep the owning slot or tile as anchor. */
  private memoryAnswer(root: HTMLElement, selector: string, block: MemoryBlock): void {
    const world = this.getWorld(), owner = root === this.fontMenu ? root : this.inventory;
    const seat = this.panelSeat(owner);
    const find = () => {
      const el = root.querySelector<HTMLElement>(selector);
      if (block.kind === 'granted' && el?.closest('.arts-power-bar'))
        return el.closest('.arts-card')?.querySelector<HTMLElement>('.arts-art-icon') ?? el;
      return el;
    };
    this.memoryBlockMotion.show(root, find, block,
      () => this.getWorld() === world && this.panelSeat(owner) === seat && this.folioDrawn(root));
  }

  private requestMemory(root: HTMLElement, selector: string, action: import('../net/intent').MetaAction,
    refresh?: () => void): void {
    const world = this.getWorld(), owner = root === this.fontMenu ? root : this.inventory;
    const seat = this.panelSeat(owner), before = world.lastMemoryBlock?.get(seat);
    this.memoryBlockMotion.stop();
    world.requestMeta(action);
    const block = world.lastMemoryBlock?.get(seat);
    refresh?.();
    if (block && block !== before && world === this.getWorld() && seat === this.panelSeat(owner))
      this.memoryAnswer(root, selector, block);
  }

  private bindMemoryLimit(root: HTMLElement, button: HTMLButtonElement, selector: string,
    read: () => MemoryBlock | undefined): void {
    if (!button.disabled) return;
    button.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !button.disabled) return;
      const block = read();
      if (block) this.memoryAnswer(root, selector, block);
    });
  }

  private shortMemoryCost(seat: Seat, cost: AbilityCost, kind: 'cost' | 'up' | 'down' = 'cost'): MemoryBlock | undefined {
    const have = seat.meta.abilityEssences[abilityEssenceOfTier(cost.tier).id] ?? 0;
    return have < cost.count ? { kind, cost, have } : undefined;
  }

  private rackAddress(slot: number): string {
    return `[data-drop="rackSeat:${slot}"]`;
  }

  private bagAddress(uid: number): string {
    return `[data-bag-item][data-item-uid="${uid}"]`;
  }

  private refuseRackLanding(p: DragPayload, cell: string): boolean {
    const world = this.getWorld(), seat = this.panelSeat(this.inventory);
    const inst = world.seatHero(seat).skills[Number(p.arg)];
    if (!inst) return false;
    const kind = inst.grantedBy ? 'granted' : world.unlearnRefusal(inst, seat)?.block ?? 'occupied';
    this.memoryAnswer(this.inventory, `[data-cell="${cell}"]`, { kind });
    return true;
  }

  /** THE RACK's drag fabric (skill-items charter M0 — the Build drawer's
   *  eight-seat rack): seats lift their seated skill and take seat/strip
   *  payloads; the holding strip takes seats back (unseat). Every landing
   *  routes through requestMeta like any gesture — the couch action latch
   *  stamps the owning seat during the drop's dispatch, so a guest's
   *  drawer reorders the GUEST's bar. Reads aim at the HERO body
   *  (seatHero — the bar bindSkill/swapSkillSlots actually edit), so the
   *  rack can never draw one bar and mutate another. */
  private installRackDnd(): void {
    const heroOf = () => this.getWorld().seatHero(this.panelSeat(this.inventory));
    const refresh = (): void => this.refreshInventory();
    const artGhostHtml = (inst: SkillInstance): string =>
      `${skillIconSvg(inst.def, 18)}<span style="color:${esc(inst.def.color)}">${esc(skillInstanceName(inst))} <b>Lv ${inst.level}</b></span>`;
    // A SEATED skill lifts from its seat via press-and-drag; plain left-click
    // navigates to & expands that Art's card below (the unseat ✕ inside is an
    // inner control: its clicks never lift).
    registerDragSource({
      kind: 'rackSeat',
      clickLift: false,
      payload: (arg) => {
        const inst = heroOf().skills[Number(arg)];
        if (!inst) return null;
        return {
          kind: 'rackSeat', arg, label: inst.def.name,
          data: { defId: inst.def.id, grab: { x: 0, y: 0 } },
          ghostHtml: artGhostHtml(inst),
        };
      },
    });
    // Lower collapsible Art cards lift with the exact same press-and-drag
    // contract as top-rack seats so players can hot-swap Arts across cards,
    // into any rack seat, or back into the bag without impeding quick-clicks.
    registerDragSource({
      kind: 'artCard',
      clickLift: false,
      payload: (arg) => {
        const seat = this.panelSeat(this.inventory);
        const inst = seat.meta.knownSkills.get(arg) ?? seat.grantedInsts?.get(arg);
        if (!inst) return null;
        return {
          kind: 'artCard', arg, label: inst.def.name,
          data: { defId: inst.def.id, grab: { x: 0, y: 0 } },
          ghostHtml: artGhostHtml(inst),
        };
      },
    });
    // The bag skill tile a gearItem payload carries, when it is one — the
    // LEARN gesture's freight test (THE RESIDENCE: learn = drag skill tile
    // onto a rack seat or Art card).
    const payloadSkillGem = (pl: { kind: string; arg: string }): ItemInstance | null => {
      if (pl.kind !== 'gearItem') return null;
      const seat = this.panelSeat(this.inventory);
      const item = this.fastBagItem(seat.meta, Number(pl.arg));
      return item?.gem?.kind === 'skill' ? item : null;
    };
    const resolveCarriedArt = (pl: { kind: string; arg: string }): {
      inst: SkillInstance;
      skillId: string;
      slot: number;
      learned: boolean;
    } | null => {
      const seat = this.panelSeat(this.inventory);
      const hero = heroOf();
      if (pl.kind === 'rackSeat') {
        const slot = Number(pl.arg);
        const inst = hero.skills[slot];
        if (!inst) return null;
        return { inst, skillId: inst.def.id, slot, learned: seat.meta.knownSkills.has(inst.def.id) && !inst.grantedBy };
      }
      if (pl.kind === 'artCard') {
        const skillId = pl.arg;
        const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
        if (!inst) return null;
        const slot = hero.skills.findIndex(s => s?.def.id === skillId);
        return { inst, skillId, slot, learned: seat.meta.knownSkills.has(skillId) && !inst.grantedBy };
      }
      if (pl.kind === 'rackGrant') {
        const skillId = pl.arg;
        const inst = seat.grantedInsts?.get(skillId) ?? this.getWorld().seatSkillById(seat, skillId);
        if (!inst) return null;
        const slot = hero.skills.findIndex(s => s?.def.id === skillId);
        if (slot >= 0) return null;
        return { inst, skillId, slot: -1, learned: false };
      }
      return null;
    };
    // Rack seats and lower Art cards share one hot-swap contract: seat↔seat,
    // card↔card, and card↔seat exchange through atomic swapSkillSlots (occupied
    // swaps, empty moves); a bag SKILL tile LEARNS into the seat (an occupied
    // seat is a REPLACE: the engine runs the sitter's full unlearn gates and
    // refuses with its own words). A copy of a KNOWN skill lands like any other
    // tile (THE ONE-COPY LAW: the engine swaps the knownCopy out to the bag and
    // seats the newcomer where it was dropped). Reordering is UNGATED — choosing
    // a seat is play, not surgery.
    // An UNSEATED granted skill (THE LEGEND FABRIC — the Granted strip's chip)
    // lifts as its own payload and binds onto an EMPTY seat (or swaps with a
    // granted sitter): a grant never evicts a learned sitter.
    registerDragSource({
      kind: 'rackGrant',
      clickLift: true,
      payload: (arg) => {
        const row = this.panelSeat(this.inventory).grantedSkills?.find(r => r.def.id === arg);
        if (!row || row.slot >= 0) return null;
        return {
          kind: 'rackGrant', arg, label: row.def.name, data: { defId: row.def.id },
          ghostHtml: `${skillIconSvg(row.def, 18)}<span style="color:${esc(row.def.color)}">◆ ${esc(row.def.name)} <b>L${row.level}</b></span>`,
        };
      },
    });
    const parseSockArg = (arg: string): { skillId: string; socket: number } | null => {
      const idx = arg.lastIndexOf(':');
      if (idx <= 0) return null;
      const socket = Number(arg.slice(idx + 1));
      return Number.isInteger(socket) && socket >= 0 ? { skillId: arg.slice(0, idx), socket } : null;
    };
    const supportDefIdOf = (pl: { kind: string; arg: string }): string | null => {
      const seat = this.panelSeat(this.inventory);
      if (pl.kind === 'gearItem') {
        const item = this.fastBagItem(seat.meta, Number(pl.arg));
        return item?.gem?.kind === 'support' ? item.gem.supportId : null;
      }
      if (pl.kind === 'sockGem') {
        const src = parseSockArg(pl.arg);
        const inst = src ? (seat.meta.knownSkills.get(src.skillId) ?? seat.grantedInsts?.get(src.skillId)) : undefined;
        return src ? (inst?.sockets[src.socket]?.def.id ?? null) : null;
      }
      if (pl.kind === 'bagSockGem') {
        const [uid, bagSocket] = pl.arg.split(':').map(Number);
        const item = this.fastBagItem(seat.meta, uid);
        return (item && bagSkillSupport(item, bagSocket)?.def.id) ?? null;
      }
      return null;
    };
    const canDropSupportAt = (pl: { kind: string; arg: string }, skillId: string, slot: number): boolean => {
      const w = this.getWorld(), seat = this.panelSeat(this.inventory);
      if (pl.kind === 'gearItem') {
        const item = this.fastBagItem(seat.meta, Number(pl.arg));
        return !!item && item.gem?.kind === 'support' && this.canBagSupportSocketAt(w, seat, item, skillId, slot);
      }
      if (pl.kind === 'sockGem') {
        const src = parseSockArg(pl.arg);
        return !!src && w.canMoveSocketSupport(src.skillId, src.socket, skillId, slot, seat);
      }
      if (pl.kind === 'bagSockGem') {
        const [uid, bagSocket] = pl.arg.split(':').map(Number);
        return w.canTransferBagSupport(uid, bagSocket, skillId, slot, seat);
      }
      return false;
    };
    const resolveWholeArtSocket = (pl: { kind: string; arg: string }, skillId: string): number => {
      if (pl.kind === 'sockGem') {
        const src = parseSockArg(pl.arg);
        if (!src || src.skillId === skillId) return -1;
      }
      const seat = this.panelSeat(this.inventory);
      const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
      if (!inst || !inst.sockets.length) return -1;
      const incomingId = supportDefIdOf(pl);
      if (!incomingId) return -1;
      const sameIdx = inst.sockets.findIndex(s => s?.def.id === incomingId);
      if (sameIdx >= 0) return canDropSupportAt(pl, skillId, sameIdx) ? sameIdx : -1;
      for (let i = 0; i < inst.sockets.length; i++) {
        if (inst.sockets[i] === null && canDropSupportAt(pl, skillId, i)) return i;
      }
      let uniqueOccupied = -1;
      for (let i = 0; i < inst.sockets.length; i++) {
        if (inst.sockets[i] !== null && canDropSupportAt(pl, skillId, i)) {
          if (uniqueOccupied >= 0) return -1;
          uniqueOccupied = i;
        }
      }
      return uniqueOccupied;
    };
    const canBindGraftOnArt = (pl: { kind: string; arg: string }, skillId: string): boolean => {
      if (pl.kind !== 'graftChip') return false;
      const m = this.panelSeat(this.inventory).meta;
      return m.knownSkills.has(skillId) && m.grafts[pl.arg] !== skillId;
    };
    // A failed drop still needs a destination for its refusal cue.
    const wholeArtTargetSocket = (skillId: string, payload: DragPayload): number => {
      const seat = this.panelSeat(this.inventory);
      const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
      if (!inst?.sockets.length) return -1;
      const id = supportDefIdOf(payload);
      const same = id ? inst.sockets.findIndex(s => s?.def.id === id) : -1;
      const free = inst.sockets.indexOf(null);
      return same >= 0 ? same : free >= 0 ? free : inst.sockets.length === 1 ? 0 : -1;
    };
    const canDropSupportOnArt = (pl: { kind: string; arg: string }, skillId: string): boolean => {
      if (canBindGraftOnArt(pl, skillId)) return true;
      return resolveWholeArtSocket(pl, skillId) >= 0;
    };
    const dropSupportOnArt = (pl: { kind: string; arg: string }, skillId: string): void => {
      if (pl.kind === 'graftChip') {
        this.liftedGraftKey = null;
        this.getWorld().requestMeta({ t: 'bindGraft', key: pl.arg, skillId });
        return;
      }
      const slot = resolveWholeArtSocket(pl, skillId);
      if (slot < 0) return;
      if (pl.kind === 'gearItem') {
        this.getWorld().requestMeta({ t: 'socket', uid: Number(pl.arg), skillId, socket: slot });
      } else if (pl.kind === 'sockGem') {
        const src = parseSockArg(pl.arg);
        if (src && src.skillId !== skillId) {
          this.getWorld().requestMeta({
            t: 'moveSocket', fromSkillId: src.skillId, fromSocket: src.socket, toSkillId: skillId, toSocket: slot,
          });
        }
      } else if (pl.kind === 'bagSockGem') {
        const [uid, bagSocket] = pl.arg.split(':').map(Number);
        this.getWorld().requestMeta({ t: 'transferBagSupport', uid, bagSocket, skillId, socket: slot });
      }
    };
    // Passive graft chips support BOTH single-click (liftedGraftKey -> ⊕ graft here)
    // AND direct press-and-drag onto any learned Art card, rack seat, or unbind strip.
    registerDragSource({
      kind: 'graftChip',
      clickLift: false,
      payload: (arg) => {
        const m = this.panelSeat(this.inventory).meta;
        const src = graftSourcesOf(m.allocated, m.choices, PASSIVE_NODES).find(s => s.key === arg);
        const sup = src ? SUPPORTS[src.graft.support] : undefined;
        if (!src || !sup) return null;
        this.liftedGraftKey = null;
        return {
          kind: 'graftChip', arg, label: sup.name,
          ghostHtml: `<span style="color:${esc(sup.color ?? '#b8a2e8')}">✦ ${esc(sup.name)}</span>`,
        };
      },
    });
    // Stored-art inscription buttons retain single-click "Remove -> bag", while
    // press-and-drag lifts them directly onto seated Arts, socket chips, or bag cells.
    registerDragSource({
      kind: 'bagSockGem',
      clickLift: false,
      payload: (arg) => {
        const [uid, bagSocket] = arg.split(':').map(Number);
        const w = this.getWorld(), seat = this.panelSeat(this.inventory);
        const item = this.fastBagItem(seat.meta, uid);
        const payload = item && skillGemPayloadOf(item);
        const gem = item && bagSkillSupport(item, bagSocket);
        if (!payload || !gem || w.swapRefusal(seat, 'unsocket', payload.skillId)) return null;
        return {
          kind: 'bagSockGem', arg, label: gem.def.name,
          data: { uid, bagSocket, grab: { x: 0, y: 0 } },
          ghostHtml: `${skillIconSvg(supportIconFace(gem.def), 18)}<span style="color:${esc(gem.def.color)}">${esc(gem.def.name)} <b>L${gem.level}</b></span>`,
        };
      },
    });
    // Socketed inscription chips lift directly (inner +◈ and ✕ buttons remain
    // ordinary click controls) so players can drag inscriptions between arts,
    // reorder slots, swap onto occupied chips, or pull back into the bag.
    registerDragSource({
      kind: 'sockGem',
      clickLift: true,
      payload: (arg) => {
        const parsed = parseSockArg(arg);
        if (!parsed) return null;
        const w = this.getWorld(), seat = this.panelSeat(this.inventory);
        const inst = seat.meta.knownSkills.get(parsed.skillId) ?? seat.grantedInsts?.get(parsed.skillId);
        const gem = inst?.sockets[parsed.socket];
        if (!inst || !gem) return null;
        if (w.swapRefusal(seat, 'unsocket', parsed.skillId)) return null;
        return {
          kind: 'sockGem', arg, label: gem.def.name,
          data: { skillId: parsed.skillId, socket: parsed.socket, grab: { x: 0, y: 0 } },
          ghostHtml: `${skillIconSvg(supportIconFace(gem.def), 18)}<span style="color:${esc(gem.def.color)}">${esc(gem.def.name)} <b>L${gem.level}</b></span>`,
        };
      },
    });
    registerDropTarget({
      kind: 'gemSlot',
      refused: (p, arg, el) => {
        const target = parseSockArg(arg);
        return !!target && this.refusedInscription(p, el, 'socket', target.skillId, target.socket);
      },
      accepts: (pl, arg) => {
        const target = parseSockArg(arg);
        if (!target) return false;
        return canBindGraftOnArt(pl, target.skillId) || canDropSupportAt(pl, target.skillId, target.socket);
      },
      drop: (pl, arg) => {
        const target = parseSockArg(arg);
        if (!target) return;
        if (pl.kind === 'graftChip') {
          this.liftedGraftKey = null;
          this.getWorld().requestMeta({ t: 'bindGraft', key: pl.arg, skillId: target.skillId });
        } else {
          if (pl.kind === 'gearItem') {
            this.getWorld().requestMeta({ t: 'socket', uid: Number(pl.arg), skillId: target.skillId, socket: target.socket });
          } else if (pl.kind === 'sockGem') {
            const src = parseSockArg(pl.arg);
            if (src) {
              this.getWorld().requestMeta({
                t: 'moveSocket', fromSkillId: src.skillId, fromSocket: src.socket,
                toSkillId: target.skillId, toSocket: target.socket,
              });
            }
          } else if (pl.kind === 'bagSockGem') {
            const [uid, bagSocket] = pl.arg.split(':').map(Number);
            this.getWorld().requestMeta({ t: 'transferBagSupport', uid, bagSocket, skillId: target.skillId, socket: target.socket });
          }
        }
        refresh();
      },
    });
    registerDropTarget({
      kind: 'rackSeat',
      refused: (p, arg, el) => {
        const skill = heroOf().skills[Number(arg)]?.def.id;
        return this.refusedInscription(p, el, 'rack', skill, skill ? wholeArtTargetSocket(skill, p) : -1);
      },
      accepts: (pl, arg) => {
        const targetSlot = Number(arg);
        const carriedArt = resolveCarriedArt(pl);
        if (carriedArt) {
          if (carriedArt.slot >= 0) return carriedArt.slot !== targetSlot;
          const sitter = heroOf().skills[targetSlot];
          return !sitter || (!carriedArt.learned && !!sitter.grantedBy);
        }
        if (payloadSkillGem(pl)) return true; // any bag SKILL tile — the engine gates the rest (knownCopy swaps)
        const seated = heroOf().skills[targetSlot];
        return !!seated && canDropSupportOnArt(pl, seated.def.id);
      },
      drop: (pl, arg) => {
        const targetSlot = Number(arg);
        const carriedArt = resolveCarriedArt(pl);
        if (carriedArt) {
          if (carriedArt.slot >= 0) {
            this.getWorld().requestMeta({ t: 'swapSkillSlots', a: carriedArt.slot, b: targetSlot });
          } else {
            this.getWorld().requestMeta({ t: 'bindSkill', slot: targetSlot, skillId: carriedArt.skillId });
          }
        } else if (payloadSkillGem(pl)) {
          this.requestMemory(this.buildPanel, this.rackAddress(targetSlot), { t: 'learn', uid: Number(pl.arg), slot: targetSlot });
        } else {
          const seated = heroOf().skills[targetSlot];
          if (seated) dropSupportOnArt(pl, seated.def.id);
        }
        refresh();
      },
    });
    // The strip under the rack: a seat or learned card dropped here UNLEARNS —
    // and a socketed inscription dropped here unsockets cleanly into the bag.
    registerDropTarget({
      kind: 'rackFree',
      refused: (p, _arg, el) => p.kind === 'sockGem' && this.refusedInscription(p, el, 'cell'),
      accepts: (pl) => {
        const carriedArt = resolveCarriedArt(pl);
        if (carriedArt) return carriedArt.learned;
        if (pl.kind === 'graftChip') {
          return !!this.panelSeat(this.inventory).meta.grafts[pl.arg];
        }
        if (pl.kind === 'sockGem') {
          const src = parseSockArg(pl.arg);
          const seat = this.panelSeat(this.inventory);
          return !!src && !this.getWorld().swapRefusal(seat, 'unsocket', src.skillId);
        }
        if (pl.kind === 'bagSockGem') {
          const [uid, bagSocket] = pl.arg.split(':').map(Number);
          const seat = this.panelSeat(this.inventory);
          const item = seat.meta.items.find(i => i.uid === uid);
          const payload = item && skillGemPayloadOf(item);
          return !!payload && !!bagSkillSupport(item, bagSocket)
            && !this.getWorld().swapRefusal(seat, 'unsocket', payload.skillId);
        }
        return false;
      },
      drop: (pl) => {
        if (pl.kind === 'graftChip') {
          this.liftedGraftKey = null;
          this.getWorld().requestMeta({ t: 'bindGraft', key: pl.arg, skillId: null });
          refresh();
          return;
        }
        if (pl.kind === 'sockGem') {
          const src = parseSockArg(pl.arg);
          if (src) this.getWorld().requestMeta({ t: 'unsocket', skillId: src.skillId, socket: src.socket });
          refresh();
          return;
        }
        if (pl.kind === 'bagSockGem') {
          const [uid, bagSocket] = pl.arg.split(':').map(Number);
          this.getWorld().requestMeta({ t: 'unsocketBagSkill', uid, socket: bagSocket });
          refresh();
          return;
        }
        const carriedArt = resolveCarriedArt(pl);
        if (carriedArt?.learned) this.requestMemory(this.buildPanel, this.rackAddress(heroOf().skills.findIndex(s => s?.def.id === carriedArt.skillId)), { t: 'unlearn', skillId: carriedArt.skillId });
        refresh();
      },
    });
    // UNIFIED ART CARD TARGET: lower detail cards accept another Art (from
    // either the lower section or the top rack) to hot-swap hotbar slots, a
    // bag Art Memory to replace/upgrade in place, or any compatible Inscription
    // / Graft to socket directly onto the Art.
    registerDropTarget({
      kind: 'gemSock',
      refused: (p, id, el) => this.refusedInscription(p, el, 'card', id, wholeArtTargetSocket(id, p)),
      accepts: (pl, skillId) => {
        const carriedArt = resolveCarriedArt(pl);
        if (carriedArt) {
          if (carriedArt.skillId === skillId) return false;
          const hero = heroOf();
          const targetSlot = hero.skills.findIndex(s => s?.def.id === skillId);
          const seat = this.panelSeat(this.inventory);
          const targetInst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
          if (!targetInst) return false;
          if (carriedArt.slot >= 0 && targetSlot >= 0) return true;
          if (carriedArt.slot < 0 && targetSlot >= 0) return !!targetInst.grantedBy;
          if (carriedArt.slot >= 0 && targetSlot < 0) return !carriedArt.learned;
          return false;
        }
        const bagSkill = payloadSkillGem(pl);
        if (bagSkill) {
          const targetSlot = heroOf().skills.findIndex(s => s?.def.id === skillId);
          const seat = this.panelSeat(this.inventory);
          const targetInst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
          if (!targetInst || targetInst.grantedBy) return false;
          return targetSlot >= 0 || (bagSkill.gem?.kind === 'skill' && bagSkill.gem.skillId === skillId);
        }
        return canDropSupportOnArt(pl, skillId);
      },
      drop: (pl, skillId) => {
        const carriedArt = resolveCarriedArt(pl);
        if (carriedArt) {
          if (carriedArt.skillId !== skillId) {
            const targetSlot = heroOf().skills.findIndex(s => s?.def.id === skillId);
            if (carriedArt.slot >= 0 && targetSlot >= 0) {
              this.getWorld().requestMeta({ t: 'swapSkillSlots', a: carriedArt.slot, b: targetSlot });
            } else if (carriedArt.slot < 0 && targetSlot >= 0) {
              this.getWorld().requestMeta({ t: 'bindSkill', slot: targetSlot, skillId: carriedArt.skillId });
            } else if (carriedArt.slot >= 0 && targetSlot < 0 && !carriedArt.learned) {
              this.getWorld().requestMeta({ t: 'bindSkill', slot: carriedArt.slot, skillId });
            }
          }
          refresh();
          return;
        }
        const bagSkill = payloadSkillGem(pl);
        if (bagSkill) {
          const targetSlot = heroOf().skills.findIndex(s => s?.def.id === skillId);
          this.getWorld().requestMeta(targetSlot >= 0
            ? { t: 'learn', uid: bagSkill.uid, slot: targetSlot }
            : { t: 'learn', uid: bagSkill.uid });
          refresh();
          return;
        }
        dropSupportOnArt(pl, skillId);
        refresh();
      },
    });
    registerDropTarget({
      kind: 'artsEmptyLearn',
      accepts: (pl) => !!payloadSkillGem(pl),
      drop: (pl) => {
        if (payloadSkillGem(pl)) {
          this.getWorld().requestMeta({ t: 'learn', uid: Number(pl.arg) });
          refresh();
        }
      },
    });
    this.installArtsMaskListeners();
    document.addEventListener('keydown', e => {
      if (this.inventoryOpen && this.folioDrawn(this.inventory) && !this.choicePopup && !this.armedRebind
        && !this.treeFullWindow && !this.escapeMenuOpen && !this.memoryReveal.isOpen && !this.couchJoinOpen)
        this.invMountedDom?.search.shortcut(e);
    });
  }

  /** The local seat's GRIMOIRE-capable skill instances (delivery.grimoire),
   *  in learned order — the book's binding slots, one per instance. */
  private grimoireSkills(): SkillInstance[] {
    const out: SkillInstance[] = [];
    // The grimoire strip lives on the BESTIARY panel — its owner's book.
    for (const inst of this.panelSeat(this.bestiaryMenu).meta.knownSkills.values()) {
      const d = inst.def.delivery;
      if (d.type === 'summon' && d.grimoire) out.push(inst);
    }
    return out;
  }

  private statTooltipCache = new Map<string, { stamp: string; tip: TooltipContent | null }>();
  private attrTooltipCache = new Map<AttributeId, { stamp: string; tip: TooltipContent | null }>();

  /** Tooltip for the class label in the character sheet. */
  private classTooltip(): TooltipContent {
    const c = this.panelSeat(this.charSheet).meta.classDef;
    return {
      title: esc(c.name), description: esc(c.description),
      meta: `${c.innateText ? `Innate: ${esc(c.innateText)}. ` : ''}A class is only a starting point; you can allocate any attributes and bind any art you qualify for.`,
    };
  }

  /** Sheet stat blurb: registry-homed (STAT_DEFS.desc), value-free by
   *  design — curves retune without staling a word. */
  private statTooltip(id: string, extended?: boolean): TooltipContent | null {
    const world = this.getWorld();
    const seat = this.panelSeat(this.charSheet);
    const hero = world.seatHero(seat);
    const liveVal = formatLiveSheetStat(id, hero.sheet.get(id), hero, true);
    const cacheKey = `${id}:${extended ? 1 : 0}`;
    const def = STAT_DEFS[id];
    const stamp = def ? `${def.label}|${def.base}|${def.min ?? ''}|${def.max ?? ''}|${def.desc ?? ''}|${liveVal}` : '';
    const cached = this.statTooltipCache.get(cacheKey);
    if (cached && cached.stamp === stamp) {
      return cached.tip ? { ...cached.tip } : null;
    }
    const topicKey = 'stat/' + id;
    const entry = inspectionTopic(topicKey);
    if (!entry) {
      if (this.statTooltipCache.size >= 256) this.statTooltipCache.delete(this.statTooltipCache.keys().next().value!);
      this.statTooltipCache.set(cacheKey, { stamp, tip: null });
      return null;
    }
    const matched = new Set<string>();
    const baseText = entry.description;
    const prose = mechanicProse(baseText, entry.related, matched, topicKey);
    const granted = entry.related.find(key => key.startsWith('combo/') || key.startsWith('proc/'));
    const payload = granted && inspectionTopic(granted);
    const detail = payload ? payload.detail ?? payload.description : entry.detail;
    const detailHtml = extended && detail && detail !== baseText
      ? `<div style="border-top:1px dashed #4a4458;margin-top:5px;padding-top:4px;color:#b8b2c4;font-size:11px">${mechanicProse(detail, entry.related, matched, topicKey)}</div>`
      : '';
    const detailHint = !extended && detail && detail !== baseText
      ? ' · <span style="color:#c8a84b">full detail in Options</span>'
      : '';
    const linksHtml = tooltipLinks(entry.related.filter(k => /^(?:proc|combo|rule|charge|status|skill)\//.test(k)), matched);
    const tip: TooltipContent = {
      title: inspectionLink(topicKey, entry.title),
      description: prose + detailHtml,
      meta: `current ${esc(liveVal)} · base ${esc(entry.facts[0].value)}${detailHint}${linksHtml}`,
    };
    if (this.statTooltipCache.size >= 256) this.statTooltipCache.delete(this.statTooltipCache.keys().next().value!);
    this.statTooltipCache.set(cacheKey, { stamp, tip });
    return { ...tip };
  }

  /** Attribute blurb — the per-point grants derive LIVE from the registry's
   *  perPoint modifiers, so what Strength grants is always EXACTLY what
   *  Strength grants, however the balance pass retunes it. */
  private attrTooltip(id: AttributeId): TooltipContent | null {
    const adef = ATTRIBUTES[id];
    const stamp = adef ? `${adef.label}|${adef.description}|${adef.perPoint.length}|${adef.perPoint[0]?.value ?? ''}` : '';
    const cached = this.attrTooltipCache.get(id);
    if (cached && cached.stamp === stamp) {
      return cached.tip ? { ...cached.tip } : null;
    }
    const entry = inspectionTopic('attr/'+id);
    if (!entry) {
      this.attrTooltipCache.set(id, { stamp, tip: null });
      return null;
    }
    const perPoint = entry.facts.map(f => mechanicProse(f.value, entry.related, undefined, entry.key)).join(' · ');
    const tip: TooltipContent = { title:inspectionLink(entry.key,entry.title), description:`Each point: ${perPoint}`, meta:mechanicProse(entry.description, entry.related, undefined, entry.key) };
    this.attrTooltipCache.set(id, { stamp, tip });
    return { ...tip };
  }

  /** Starting spreads use the same live attribute explanations as the sheet. */
  private startingAttributesHtml(def: ClassDef): string {
    const rows = ATTRIBUTE_IDS.filter(id => (def.attributes[id] ?? 0) > 0).map(id =>
      `<span data-tip="attr" data-attr-id="${esc(id)}"
        style="display:inline-block;white-space:nowrap;margin:2px 6px;cursor:var(--cursor-help, help);border-bottom:1px dotted var(--text-dim)">
        ${esc(ATTRIBUTES[id].label)} ${def.attributes[id]}</span>`).join('');
    return rows ? `<div class="cattrs"><div style="margin:5px 0 2px">Starting attributes</div>${rows}</div>` : '';
  }

  /** Tooltip for a learned skill row (full description + key stats). */
  /** THE COMPUTED BLOCK (engine/skillPreview.ts): what this skill does for
   *  THIS build, read off the live sheet through the engine's own resolvers.
   *  The authored line says what the skill IS; these rows say what it does
   *  in your hands, so nobody has to reconcile a static tooltip against a
   *  character sheet. The tooltipDetail preference chooses the detail rows
   *  before the card appears, keeping its text and shape steady. */
  private previewRowsHtml(rows: PreviewRow[], extended: boolean, inspectable = true): string {
    const shown = rows.filter(r => extended || r.group === 'headline');
    if (!shown.length) return '';
    const line = (r: PreviewRow): string => {
      if (!inspectable) {
        return `<div class="tt-preview-row"><span class="tt-preview-label">${esc(r.label)}</span>`
          + `<span class="tt-preview-val">${esc(r.value)}</span>`
          + (r.note ? `<span class="tt-preview-note">${esc(r.note)}</span>` : '')
          + '</div>';
      }
      const terms = previewMechanics(r), topic = terms[0];
      return `
      <div class="tt-preview-row">
        <span class="tt-preview-label">${topic ? inspectionLink(topic,r.label) : esc(r.label)}</span>
        <span class="tt-preview-val">${mechanicText(r.value,terms)}</span>
        ${r.note ? `<span class="tt-preview-note">${mechanicText(r.note,terms)}</span>` : ''}
      </div>`;
    };
    const hasDetail = rows.some(r => r.group === 'detail');
    return `<div class="tt-preview">
      ${shown.map(line).join('')}
      ${!extended && hasDetail
        ? '<div class="tt-preview-foot">Full breakdown available in Options</div>'
        : ''}
    </div>`;
  }

  /** Compact charge-price clause for the meta line, read from the LIVE
   *  resolver — a socketed SPENDER graft (Ravening / Embargo) wins over the
   *  skill's innate cost, so this names the economy the press will actually
   *  pay, which the authored prose can't know. Labels come from the charge
   *  registry, and the gate math mirrors the engine's: `optional` waives the
   *  bank check entirely, a flat amount spends what it says (minimum printed
   *  only when it demands MORE than the spend), amount 0 is a pure gate
   *  (Bloodlust needs its bank but the drain burns it), and 'all' drains
   *  the bank (minimum printed once it gates past the implicit 1). */
  private chargeCostText(inst: SkillInstance): string {
    const cc = instanceChargeCost(inst);
    if (!cc) return '';
    const label = chargeLabel(cc.charge);
    let s: string;
    if (cc.amount === 'all') {
      s = `spends all ${label}`;
      const min = cc.minimum ?? 1;
      if (!cc.optional && min > 1) s += ` (min ${min})`;
    } else if (cc.amount > 0) {
      s = `spends ${cc.amount} ${label}`;
      const min = cc.minimum ?? 0;
      if (!cc.optional && min > cc.amount) s += ` (needs ${min})`;
    } else {
      const min = cc.minimum ?? 0;
      if (cc.optional || min <= 0) return '';
      s = `needs ${min} ${label}`;
    }
    if (cc.optional) s += ' (optional)';
    const riders: string[] = [];
    if (cc.damagePerCharge) riders.push(`+${Math.round(cc.damagePerCharge * 100)}% damage`);
    if (cc.projectilesPerCharge) riders.push(`+${cc.projectilesPerCharge} projectile${cc.projectilesPerCharge > 1 ? 's' : ''}`);
    if (cc.repeatsPerCharge) riders.push(`+${cc.repeatsPerCharge} repeat${cc.repeatsPerCharge > 1 ? 's' : ''}`);
    if (riders.length) s += `, ${riders.join(', ')} per charge`;
    return s;
  }

  private skillTooltip(id: string, extended = false, seat = this.panelSeat(this.inventory)): TooltipContent | null {
    // Learned or GRANTED (THE LEGEND FABRIC): read through seatHero so couch
    // seats and possession inspect the owning hero's live Art + Inscriptions.
    const inst = seat.meta.knownSkills.get(id) ?? seat.grantedInsts?.get(id);
    if (!inst) return null;
    const hero = this.getWorld().seatHero(seat);
    return this.equippedSkillTooltip(hero, inst, extended, true, seat);
  }

  private skillThresholdTooltip(id: string, level: number): TooltipContent | null {
    const threshold = SKILLS[id]?.thresholds?.find(t => t.level === level);
    return threshold ? {title:esc(threshold.label),description:threshold.mods.map(modifierHtml).join('<br>'),meta:'Art level '+level} : null;
  }

  private socketedSupportTooltip(el: HTMLElement, seat: Seat): TooltipContent | null {
    const id = el.dataset.skillId!, socket = Number(el.dataset.socket);
    const skill = seat.meta.knownSkills.get(id) ?? seat.grantedInsts?.get(id);
    const gem = skill?.sockets[socket];
    if (!gem) return null;
    const crew = esc(el.dataset.crew ?? '');
    const refusal = this.getWorld().swapRefusal(seat, 'unsocket', id);
    const action = refusal ? `Inscription changes unavailable: ${esc(refusal)}` : 'Drag to move or swap · right-click to remove';
    return {
      title: esc(gem.def.name) + ' · Lv ' + gem.level,
      description: supportDescription(gem.def) + supportRollHtml(gem.def, gem.rolled),
      meta: [inspectionLink(supportReferenceKey(gem.def.id), 'Inscription reference'), crew, action].filter(Boolean).join(' · '),
    };
  }

  private bagSocketedSupportTooltip(el: HTMLElement, seat: Seat): TooltipContent | null {
    const uid = Number(el.dataset.itemUid), socket = Number(el.dataset.socket);
    const item = seat.meta.items.find(i => i.uid === uid);
    const gem = item ? bagSkillSupport(item, socket) : null;
    return gem ? {
      title: esc(gem.def.name) + ' · Lv ' + gem.level,
      description: supportDescription(gem.def) + supportRollHtml(gem.def, gem.rolled),
      meta: inspectionLink(supportReferenceKey(gem.def.id), 'Inscription reference') + ' · ' + (item ? `Inscribed in ${esc(item.name)} · click, right-click, or drag to move` : 'Inscribed in stored art'),
    } : null;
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

  private inscriptionCapacityLabel(filledSockets: number, totalSockets: number, graftCount = 0): string {
    const parts: string[] = [];
    if (totalSockets > 0) parts.push(`${filledSockets}/${totalSockets} slot${totalSockets === 1 ? '' : 's'}`);
    if (graftCount > 0) parts.push(`${totalSockets > 0 ? '+' : ''}${graftCount} graft${graftCount === 1 ? '' : 's'}`);
    return parts.join(' · ');
  }

  /** Consolidated Linked Inscriptions block shared across the Hotbar, Arts
   *  rack seats, and Arts rows so hovering an Art compiles all supporting
   *  inscriptions, levels, rolled cuts, live counters, and effects in one spot. */
  private linkedInscriptionsHtml(actor: Actor, inst: SkillInstance, inspectable: boolean, seat?: Seat): { html: string; hasRows: boolean } {
    const world = this.getWorld();
    const marks = supportMarks(world, actor, inst);
    const dormantWorn = (seat?.wornGrafts ?? []).filter(r => r.skillId === inst.def.id && r.state !== 'live');
    const filledSockets = inst.sockets.reduce((n, s) => n + (s ? 1 : 0), 0);
    const totalSockets = inst.sockets.length;
    if (!marks.length && !dormantWorn.length) {
      return { html: '', hasRows: false };
    }
    const gems = socketsWithGrafts(inst).filter((g): g is SupportInstance => !!g);
    const isSummon = inst.def.delivery.type === 'summon';
    const crew = isSummon ? (seat ? this.cachedSummonCrew(world, seat, inst) : world.summonCrewSkills(inst)) : undefined;
    const boardingOpen = crew ? crewBoardingOpen(inst) : false;
    let graftCount = 0;
    let linesHtml = '';
    for (let i = 0; i < marks.length; i++) {
      const mark = marks[i];
      if (mark.graft) graftCount++;
      const gem = gems[i]?.def.id === mark.id ? gems[i] : gems.find(g => g.def.id === mark.id);
      const def = SUPPORTS[mark.id] ?? gem?.def;
      const level = gem?.level;
      const served = def && crew && crewSkillsServed(def, inst, crew);
      const crewDetail = served && (boardingOpen
        ? 'Rides companion arts · ' + (served === 'unknowable' ? 'Depends on the raised creature' : served.map(skill => skill.name).join(', '))
        : 'Companion link dormant · Requires Resonance');
      const cap = supportCaption(mark), sep = cap.indexOf(' · ');
      const detail = sep >= 0 ? cap.slice(sep + 3) : '';
      const chamber = mark.useBank && mark.counter === 'chamber' ? chamberGroupHint(actor.skillChargeCap(inst)) : '';
      let text = mark.serving || !crewDetail ? detail : '';
      if (!mark.serving && supportBaseActive(def?.rollBase)) {
        const veinText = Object.values(resolveVein(def.rollBase, gem?.rolled)).map(r => r.line).join(' · ');
        if (veinText) text = text ? `${text} · ${veinText}` : veinText;
      }
      if (chamber) text = text ? `${text} · ${chamber}` : chamber;
      if (crewDetail) text = text ? `${text} · ${crewDetail}` : crewDetail;
      const descHtml = def
        ? (inspectable ? supportDescription(def) : esc(def.description))
        : '';
      const emblem = supportEmblemUrl(mark);
      const headName = inspectable && def ? inspectionLink(supportReferenceKey(def.id), mark.name) : esc(mark.name);
      linesHtml += '<div class="hotbar-support-detail" style="--ins-col:' + esc(mark.color) + '">'
        + '<span class="hotbar-grant-art">' + skillIconSvg(supportIconFace(mark), 26)
        + (emblem ? '<img alt="" width="15" height="15" src="' + emblem + '">' : '') + '</span>'
        + '<span><span class="tt-ins-head"><b>' + headName + '</b>'
        + (level !== undefined ? '<span class="tt-ins-lv">Lv ' + level + '</span>' : '')
        + (mark.graft ? '<span class="tt-ins-tag">Graft</span>' : '') + '</span>'
        + (descHtml ? '<span class="tt-ins-desc">' + descHtml + '</span>' : '')
        + (text ? '<span class="tt-ins-meta">' + esc(text) + '</span>' : '')
        + '</span></div>';
    }
    for (const r of dormantWorn) {
      const reason = r.state === 'duplicate'
        ? 'Dormant · already inscribed on this art'
        : 'Dormant · does not fit this art yet';
      const descHtml = inspectable ? supportDescription(r.def) : esc(r.def.description);
      const dormantName = inspectable ? inspectionLink(supportReferenceKey(r.def.id), r.def.name) : esc(r.def.name);
      linesHtml += '<div class="hotbar-support-detail is-dormant" style="--ins-col:#564d68">'
        + '<span class="hotbar-grant-art">' + skillIconSvg(supportIconFace(r.def), 26) + '</span>'
        + '<span><span class="tt-ins-head"><b>' + dormantName + '</b>'
        + '<span class="tt-ins-lv">Lv ' + r.level + '</span>'
        + '<span class="tt-ins-tag">Worn · dormant</span></span>'
        + '<span class="tt-ins-desc">' + descHtml + '</span>'
        + '<span class="tt-ins-meta">' + esc(reason) + '</span>'
        + '</span></div>';
    }
    const capLabel = this.inscriptionCapacityLabel(filledSockets, totalSockets, graftCount);
    return {
      html: '<div class="tt-inscriptions"><div class="tt-inscriptions-head"><span>Linked inscriptions</span>'
        + (capLabel ? '<span class="tt-inscriptions-cap">' + esc(capLabel) + '</span>' : '')
        + '</div>' + linesHtml + '</div>',
      hasRows: true,
    };
  }

  /** Matching consolidated Linked Inscriptions block for unequipped Art Memories
   *  in the bag or vendor shelf when they carry socketed inscriptions. */
  private staticInscriptionsHtml(
    sockets: readonly ({ def?: SupportInstance['def']; supportId?: string; level: number; rolled?: SupportRolled } | null)[],
    inspectable = true,
  ): string {
    const filled = sockets.filter((s): s is NonNullable<typeof s> => !!s);
    if (!filled.length) return '';
    let linesHtml = '';
    for (const s of filled) {
      const def = s.def ?? (s.supportId ? SUPPORTS[s.supportId] : undefined);
      const name = def?.name ?? s.supportId ?? 'Inscription';
      const col = def?.color ?? '#b8a2e8';
      const face = supportIconFace(def ?? { id: s.supportId ?? 'support', name });
      const descHtml = def
        ? (inspectable ? supportDescription(def) + supportRollHtml(def, s.rolled) : esc(def.description))
        : '';
      const staticName = inspectable && def ? inspectionLink(supportReferenceKey(def.id), name) : esc(name);
      linesHtml += '<div class="hotbar-support-detail" style="--ins-col:' + esc(col) + '">'
        + '<span class="hotbar-grant-art">' + skillIconSvg(face, 26) + '</span>'
        + '<span><span class="tt-ins-head"><b>' + staticName + '</b>'
        + '<span class="tt-ins-lv">Lv ' + s.level + '</span></span>'
        + (descHtml ? '<span class="tt-ins-desc">' + descHtml + '</span>' : '')
        + '</span></div>';
    }
    const capLabel = this.inscriptionCapacityLabel(filled.length, sockets.length, 0);
    return '<div class="tt-inscriptions" style="margin-top:6px;padding-top:5px;border-top:1px solid #3a3448">'
      + '<div class="tt-inscriptions-head"><span>Linked inscriptions</span>'
      + (capLabel ? '<span class="tt-inscriptions-cap">' + esc(capLabel) + '</span>' : '')
      + '</div>' + linesHtml + '</div>';
  }

  private readonly skillTipCache = new Map<string, TooltipContent>();

  private equippedSkillTooltip(actor: Actor, inst: SkillInstance, extended: boolean, inspectable = true, seat?: Seat): TooltipContent {
    const d = inst.def;
    let sockSig = '';
    for (let i = 0; i < inst.sockets.length; i++) {
      const s = inst.sockets[i];
      sockSig += s ? `${s.def.id}@${s.level}:${s.rolled ? JSON.stringify(s.rolled) : ''},` : ',';
    }
    let graftSig = '';
    if (seat?.wornGrafts?.length) {
      for (let i = 0; i < seat.wornGrafts.length; i++) {
        const g = seat.wornGrafts[i];
        if (g.skillId === d.id) graftSig += `${g.def.id}@${g.level}:${g.state},`;
      }
    }
    const cacheKey = `${inspectable ? 1 : 0}|${seat?.id ?? ''}|${actor.id}|${d.id}|${inst.level}|${inst.rarity ?? ''}|${empowermentRank(inst)}|${extended ? 1 : 0}|${actor.level}:${actor.sheet.revision}|${inst.grantedBy ?? ''}|${inst.attunedForm ?? ''}|${sockSig}|${graftSig}|${inst.treeNodes?.join(',') ?? ''}`;
    if (cacheKey) {
      const hit = this.skillTipCache.get(cacheKey);
      if (hit) return hit;
    }
    const preview = previewSkill(actor, inst);
    const charge = this.chargeCostText(inst);
    // The tooltip's FIRST LINE names the picked branch (skill-mode trees,
    // §7 — at-a-glance identity beside the bar pip).
    const branch = treeSpentBranch(inst);
    const granted = inst.grantedBy ? ` · granted by ${esc(inst.grantedBy)}` : '';
    const linked = this.linkedInscriptionsHtml(actor, inst, inspectable, seat);
    const openSlotsNote = !linked.hasRows && inst.sockets.length > 0
      ? ` · 0/${inst.sockets.length} inscription${inst.sockets.length === 1 ? '' : 's'}` : '';
    let descBody: string;
    if (inspectable) {
      const allMechs = skillMechanics(d, inst);
      const matchedDesc = new Set<string>();
      const proseHtml = mechanicProse(d.description, allMechs, matchedDesc, skillReferenceKey(d.id));
      const shownRowTopics = new Set(preview.rows.filter(r => extended || r.group === 'headline').flatMap(previewMechanics));
      const extraPayloads = allMechs.filter(k =>
        !matchedDesc.has(k) && !shownRowTopics.has(k) && /^(?:skill|rule|status|charge)\//.test(k));
      descBody = proseHtml + (extraPayloads.length ? `<div class="tt-meta">${tooltipLinks(extraPayloads)}</div>` : '');
    } else {
      descBody = esc(d.description);
    }
    const built: TooltipContent = {
      title: `${inspectable ? inspectionLink(skillReferenceKey(d.id),skillInstanceName(inst)) : artName(d.id,skillInstanceName(inst))} — Lv ${inst.level}${branch ? ` · ${esc(branch.name)}` : ''}`,
      description: descBody
        + this.previewRowsHtml(preview.rows, extended, inspectable),
      meta: instanceBaseTags(inst).map(esc).join(' · ') + (charge ? ` · ${esc(charge)}` : '') + granted
        + (empowermentRank(inst) ? ` · ${empowermentPoints(inst)} empowerment passive-only points` : '')
        + openSlotsNote + linked.html,
      wide: linked.hasRows || (extended && preview.hasDetail),
    };
    if (cacheKey) {
      if (this.skillTipCache.size >= 128) {
        this.skillTipCache.delete(this.skillTipCache.keys().next().value!);
      }
      this.skillTipCache.set(cacheKey, built);
    }
    return built;
  }

  /** '4◆' cost chip for an essence price, colored + titled by the essence. */
  private essCostText(cost: EssenceCost): string {
    const e = ESSENCES[cost.essence];
    return `<span style="color:${e.color}" title="${e.label}">${cost.count}${e.glyph}</span>`;
  }

  /** The same cost in plain words for a native hint ("12 Mortal Essence"). */
  private essCostPlain(cost: EssenceCost): string {
    return `${cost.count} ${ESSENCES[cost.essence].label}`;
  }

  /** THE PRICE TAG's ink (VENDOR_CFG.glass.priceTag): the count in gold —
   *  red when the seat cannot pay — and the glyph in the essence's own
   *  color; no nested hint, the tag speaks once through its own title. */
  private essTagText(cost: EssenceCost, ok: boolean): string {
    const e = ESSENCES[cost.essence];
    return `<span style="color:${ok ? '#e8c87a' : '#d05050'}">${cost.count}</span><span style="color:${e.color}">${e.glyph}</span>`;
  }

  /** 'N◈' cost chip for an Ability-Essence price, colored + titled by tier. */
  private abilityCostText(cost: AbilityCost): string {
    const d = abilityEssenceOfTier(cost.tier);
    return `<span style="color:${d.color}" title="${d.label}">${cost.count}${d.glyph}</span>`;
  }

  /** The Level Up button — Ability Essences, the ONE pay lane (skills and
   *  supports share the banded curve; supports at the supportMul).
   *  Affordability reads the INVENTORY panel's owner (the drawer's home). */
  private abilityLevelBtn(attr: string, level: number, atMax: boolean, support = false): string {
    if (support) return '';
    const cost = skillLevelAbilityCost(level + 1);
    const afford = this.getWorld().canAffordAbilityEssence(this.panelSeat(this.inventory), cost);
    const d = abilityEssenceOfTier(cost.tier);
    return `<button ${attr} ${!afford || atMax ? 'disabled' : ''}
      title="Level up by spending ${cost.count}× ${d.label}">
      Level Up (${this.abilityCostText(cost)})</button>`;
  }


  /** The seat's essence wallet as colored chips (sheet + station headers).
   *  Seat-explicit: the stations pass their panel's owner (couch lens). */
  private essWallet(seat: Seat = this.getWorld().localSeat): string {
    const m = seat.meta;
    return ESSENCE_IDS.map(id => {
      const e = ESSENCES[id];
      return `<span style="color:${e.color};margin-right:10px" title="${e.label}">${e.glyph} ${m.essences[id] ?? 0}</span>`;
    }).join('');
  }

  /** Bar-slot labels from the LIVE binds: the pad map (RT/LT/Ⓐ…) while the
   *  controller is active, else the keybinds (slots 0/1 fixed to mouse) — so
   *  the Build drawer's bind buttons always name the button the player will
   *  actually press, on whichever device is in their hands. */
  private slotLabels(): string[] {
    const s = this.getSettings();
    if (this.getPadActive?.()) {
      const pb = s.padBinds;
      return [pb.skillSlot0, pb.skillSlot1, pb.skillSlot2, pb.skillSlot3,
        pb.skillSlot4, pb.skillSlot5, pb.skillSlot6, pb.skillSlot7].map(padDisplay);
    }
    const kb = s.keybinds;
    return ['LMB', 'RMB', kb.skillSlot2, kb.skillSlot3, kb.skillSlot4,
      kb.skillSlot5, kb.skillSlot6, kb.skillSlot7].map(keyDisplay);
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
    return this.memoryReveal.isOpen || this.anyPanelOpen() || this.escapeMenuOpen || this.minigameActive || this.menuBar.isTrayOpen()
      || this.couchJoinOpen || this.muCardOpen
      || this.caravanOpen || this.mercOpen || this.salvageOpen
      || this.oracleOpen || this.vendorOpen || this.sailOpen || this.holdOpen || this.vocationOpen
      || this.bestiaryOpen || this.boroughOpen
      || !this.startMenu.classList.contains('hidden');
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

  /** Rewrite the bottom hint strip from the LIVE binds — every key it names is
   *  rebindable, so the static index.html text goes stale after any remap.
   *  Called at construction and from the keybind view after each change. */
  updateHintBar(): void {
    const el = document.getElementById('hint-bar');
    if (!el) return;
    // RETIRED BY DEFAULT (the visual-clutter law): the prologue's drill and
    // the Waking House teach the binds now — the standing strip is off. The
    // machinery stays whole behind this one lever for anyone who wants the
    // crib sheet back (a future Settings row can expose it).
    if (!HINT_BAR_ENABLED) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const kb = this.getSettings().keybinds;
    const k = (a: ActionId): string => esc(keyDisplay(kb[a]));
    const move = (['moveUp', 'moveLeft', 'moveDown', 'moveRight'] as const).map(k).join('');
    const slots = (['skillSlot2', 'skillSlot3', 'skillSlot4', 'skillSlot5', 'skillSlot6', 'skillSlot7'] as const).map(k).join('/');
    el.innerHTML = `[${move}] move &nbsp; [LMB/RMB/${slots}] arts &nbsp; [${k('panelChar')}] character &nbsp; `
      + `[${k('panelInv')}] inventory &nbsp; `
      + (this.getSettings().gearPickup === 'key' ? `[${k('pickup')}] pick up &nbsp; ` : '')
      + `[${k('panelTree')}] passive tree &nbsp; [${k('panelMap')}] world map &nbsp; [Esc] menu`;
  }

  // ----------------------------------------------------------- story card
  // THE SCENE FABRIC's narration surface (engine/scenes.ts): a full-screen
  // card over the director's black — title, prose, one continue. The DOM
  // shows what the engine holds pending (World.scene.card); the continue
  // ACKS back through the callback (sceneCardAck), so headless probes walk
  // the same stages with no DOM at all.

  storyCardOpen(): boolean { return !this.storyCard.classList.contains('hidden'); }

  showStoryCard(card: SceneCardSpec, onContinue: () => void): void {
    this.storyCard.innerHTML = `
      ${card.brandPresentation ? `<h1 class="hw-brand-heading">${hollowWakeBrand(card.brandPresentation)}</h1>` : `<h1>${esc(card.title)}</h1>`}
      ${card.lines.map(l => `<p>${esc(l)}</p>`).join('')}
      <button id="story-continue">${esc(card.button ?? 'Continue')}</button>`;
    this.storyCard.classList.remove('hidden');
    const btn = document.getElementById('story-continue') as HTMLButtonElement | null;
    if (btn) {
      btn.onclick = () => { this.hideStoryCard(); onContinue(); };
      btn.focus(); // Enter/Space continue for free
    }
  }

  hideStoryCard(): void {
    this.storyCard.classList.add('hidden');
    this.storyCard.innerHTML = '';
  }

  // ------------------------------------------------------------ the Mu card
  // THE MU CARD (data/mu.ts): ONE class's card, opened by a still linger at
  // an awake apparition in the hub between lives. Naming front and center,
  // the life-contract row when a second mode is unlocked, one Wake button.
  // Confirming resolves the name exactly like the class screen (typed name
  // becomes the sticky preference) and hands the pick to the shell — which
  // tears the provisional Mu world down and starts the run proper.

  /** THE OPENING CHOOSER's picks for a class this offer — seeded once from
   *  the account's remembered picks (meta/classkit.ts rememberKitPicks). */
  private kitPicksFor(c: ClassDef): Record<string, string> {
    return (this.pendingKitPicks[c.id] ??= { ...(this.getAccount().kitPicks[c.id] ?? {}) });
  }

  /** THE OPENING CHOOSER (meta/classkit.ts kitChoicesFor): the class's
   *  starting bar as chips — one chip per seat, always the CHOSEN opening.
   *  A seat whose MASTERY alternates the account owns wears a swap badge
   *  (⇄) and opens THE SWAP LIST on click (openKitPopover — every option
   *  for that seat, the current one marked; her Risk-of-Rain read: one
   *  symbol, one list, no inline clutter, any number of alternatives);
   *  owned Master grants read as ✦ chips beside them. A class with no rung
   *  owned renders exactly its base-bar chips: the chooser is silent until
   *  there is a choice. Every chip keeps the cskill tooltip. */
  private kitRowHtml(c: ClassDef): string {
    const { slots, grants } = kitChoicesFor(this.getAccount(), c);
    const picks = this.kitPicksFor(c);
    const chip = (sid: string, swap?: { base: string }, grant = false): string => {
      const d = SKILLS[sid];
      if (!d) return '';
      const rung = kitRungOf(c, sid);
      return `<span class="kit-chip${grant ? ' grant' : ''}${swap ? ' swap' : ''}" data-tip="cskill" data-skill-id="${sid}"
        ${swap ? `data-kit-slot="${swap.base}"` : ''}
        style="border-color:${d.color};color:${d.color}">${d.name}${rung ? `<small> · ${rung.label}</small>` : ''}${swap ? '<b class="kit-badge">⇄</b>' : ''}</span>`;
    };
    const rows = slots.map(s => {
      const want = picks[s.base];
      const picked = want && s.options.includes(want) ? want : s.base;
      return chip(picked, s.options.length > 1 ? { base: s.base } : undefined);
    });
    const gifts = grants.map(g => chip(g.skill, undefined, true));
    const html = [...rows, ...gifts].join('');
    return html ? `<div class="kit-row">${html}</div>` : '';
  }

  /** Wire a card's swappable chips: a click opens the seat's swap list
   *  (never bubbling into the card's own pick); a pick in the list
   *  re-renders through `rerender`. */
  private bindKitChips(root: HTMLElement, c: ClassDef, rerender: () => void): void {
    root.querySelectorAll<HTMLElement>('[data-kit-slot]').forEach(el => {
      el.addEventListener('click', e => {
        e.stopPropagation();
        this.openKitPopover(el, c, el.dataset.kitSlot!, rerender);
      });
    });
  }

  /** THE SWAP LIST — one transient popover, body-mounted (fixed beside its
   *  chip, clamped to the viewport, above every panel), listing every
   *  option the account owns for one seat: the current one marked, each
   *  row a cskill tooltip. A row click picks + re-renders; a click outside,
   *  Escape, a scroll, or any re-render closes it. One at a time. */
  private kitPop: { el: HTMLElement; off: () => void } | null = null;
  private openKitPopover(anchor: HTMLElement, c: ClassDef, base: string, rerender: () => void): void {
    this.closeKitPopover();
    const slot = kitChoicesFor(this.getAccount(), c).slots.find(s => s.base === base);
    if (!slot || slot.options.length < 2) return;
    hideTooltip(); // The opening chip yields its card to the hovered picker row.
    const picks = this.kitPicksFor(c);
    const want = picks[base];
    const picked = want && slot.options.includes(want) ? want : base;
    const baseDef = SKILLS[base];
    const pop = document.createElement('div');
    pop.className = 'kit-pop';
    pop.innerHTML = `<div class="kit-head">Opening · ${esc(baseDef?.name ?? base)}'s seat</div>`
      + slot.options.map(sid => {
        const d = SKILLS[sid];
        if (!d) return '';
        const rung = kitRungOf(c, sid);
        const on = sid === picked;
        return `<div class="kit-opt${on ? ' on' : ''}" data-kit-pick="${sid}" data-tip="cskill" data-skill-id="${sid}">
          <span style="color:${d.color}">${d.name}</span>
          <small>${rung ? esc(rung.label) : 'base'}${on ? ' · chosen' : ''}</small></div>`;
      }).join('');
    document.body.appendChild(pop);
    // Seat it under the chip, kept on screen.
    const r = anchor.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    const x = Math.max(6, Math.min(window.innerWidth - pw - 6, r.left));
    const y = r.bottom + 4 + ph > window.innerHeight - 6 ? Math.max(6, r.top - ph - 4) : r.bottom + 4;
    pop.style.left = `${Math.round(x)}px`;
    pop.style.top = `${Math.round(y)}px`;
    bindTooltips(pop, (el) => el.dataset.tip === 'cskill' ? this.classSkillTooltip(el.dataset.skillId!) : null,
      { placement: 'besidePicker' });
    pop.querySelectorAll<HTMLElement>('[data-kit-pick]').forEach(row => {
      row.addEventListener('click', e => {
        e.stopPropagation();
        picks[base] = row.dataset.kitPick!;
        this.closeKitPopover();
        rerender();
      });
    });
    const onDown = (e: MouseEvent): void => { if (!pop.contains(e.target as Node)) this.closeKitPopover(); };
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { e.stopPropagation(); this.closeKitPopover(); } };
    const onScroll = (e: Event): void => { if (e.target !== document.getElementById('tooltip')) this.closeKitPopover(); };
    // Deferred so the opening click itself never counts as "outside".
    window.setTimeout(() => {
      document.addEventListener('mousedown', onDown, true);
      document.addEventListener('keydown', onKey, true);
      document.addEventListener('scroll', onScroll, true);
    }, 0);
    this.kitPop = {
      el: pop,
      off: () => {
        document.removeEventListener('mousedown', onDown, true);
        document.removeEventListener('keydown', onKey, true);
        document.removeEventListener('scroll', onScroll, true);
      },
    };
  }

  private closeKitPopover(): void {
    if (!this.kitPop) return;
    this.kitPop.off();
    this.kitPop.el.remove();
    this.kitPop = null;
    hideTooltip();
  }

  /** THE MU CARD's door (main.ts polls the class request beside it): one
   *  vessel's card. `offered` = THE OFFERED CONTRACT the waking rolled onto
   *  this vessel (engine/scenes.ts muOfferOf — the mode id whose marker
   *  status the body wears), null for an ordinary mortal waking. A fresh
   *  open PRE-SWEARS the offered contract; re-renders (a mode click, a kit
   *  chip) go through renderMuClassCard and keep the player's standing pick. */
  showMuClassCard(classId: string, onPick: (def: ClassDef, modeId?: string, name?: string, kitPicks?: Record<string, string>) => void,
    offered: string | null = null): void {
    if (!isClassUnlocked(this.getAccount(), classId)) return;
    this.muOffer = offered;
    if (offered) this.pendingModeId = offered;
    this.renderMuClassCard(classId, onPick);
  }

  private renderMuClassCard(classId: string, onPick: (def: ClassDef, modeId?: string, name?: string, kitPicks?: Record<string, string>) => void): void {
    const def = CLASSES.find(c => c.id === classId);
    if (!def) return;
    const acc = this.getAccount();
    this.muCardOpen = true;
    this.closeKitPopover(); // a re-render seats fresh chips; a stale list must not float
    // THE OPENING CHOOSER: the chosen opening per seat, a swap badge where
    // the account owns alternates (meta/classkit.ts) — the card's one new choice.
    const chips = this.kitRowHtml(def);
    // The life-contract row (meta/modes.ts) through THE ONE PREDICATE
    // (modesSwearableFrom): what THIS vessel may be sworn into given what
    // the waking offered it — an `only` contract lists solely on the vessel
    // carrying its offer (the deliberation law: met, never picked), a
    // no-release offer is the whole row. Rendered only once two contracts
    // stand; the same full-roster refusal as ever.
    const modes = modesSwearableFrom(acc, this.muOffer);
    if (!modes.some(md => md.id === this.pendingModeId)) {
      this.pendingModeId = modes.some(md => md.id === DEFAULT_MODE_ID)
        ? DEFAULT_MODE_ID : (modes[0]?.id ?? DEFAULT_MODE_ID);
    }
    const picked = modeById(this.pendingModeId);
    // THE OFFERED CONTRACT's header (MU_CFG.offer): the contract NAMED where
    // the vessel's ember already showed it — lit in the marker status's own
    // ink while the offer stands selected, dimmed to its declined line once
    // stepped back to a mortal waking; the card's chrome wears the same ink.
    const offerMode = this.muOffer ? modeById(this.muOffer) : null;
    const sworn = !!offerMode && this.pendingModeId === offerMode.id;
    const offerCol = offerMode ? (STATUS_DEFS[offerMode.muOffer?.status ?? '']?.color ?? offerMode.color) : '';
    const fillMode = (s: string): string => s.replace('{mode}', (sworn ? offerMode! : picked).name);
    const offerHead = offerMode
      ? `<div id="mu-offer" style="margin-bottom:8px">
          <div style="font-size:12px;letter-spacing:3px;font-weight:bold;color:${sworn ? offerCol : 'var(--text-dim)'};${sworn ? `text-shadow:0 0 12px ${offerCol}99;` : ''}">${esc(fillMode(sworn ? MU_CFG.offer.sworn : MU_CFG.offer.declined))}</div>
          ${sworn ? `<div style="font-size:10px;color:var(--text-dim);margin-top:2px">${esc(MU_CFG.offer.swornSub)}</div>` : ''}
        </div>`
      : '';
    this.muCard.style.borderColor = sworn ? offerCol : '';
    this.muCard.style.boxShadow = sworn ? `0 0 32px ${offerCol}55` : '';
    const pickedFull = picked.save === 'roster'
      && rosterOf(acc, picked.id).length >= rosterCapacity(acc, picked);
    const modeRow = modes.length > 1
      ? `<div id="mu-mode-row" style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:8px 0 2px 0">
          ${modes.map(md => {
    const roster = md.save === 'roster';
    const cap = roster ? rosterCapacity(acc, md) : 0;
    const used = roster ? rosterOf(acc, md.id).length : 0;
    const full = roster && used >= cap;
    const sel = this.pendingModeId === md.id;
    return `<div class="mode-card" data-mode="${md.id}" data-full="${full}"
      style="flex:0 1 220px;text-align:left;cursor:var(--cursor-point, pointer);padding:6px 9px;
        border-radius:8px;background:rgba(255,255,255,0.02);border:1px solid ${sel ? md.color : 'var(--panel-border)'};
        ${sel ? `box-shadow:0 0 10px ${md.color}44;` : ''}${full ? 'opacity:.45;' : ''}">
      <div style="font-weight:bold;font-size:11px;color:${md.color}">${sel ? '◈ ' : ''}${md.name}
        ${roster ? `<span style="float:right;font-size:9px;color:var(--text-dim)">${used}/${cap}</span>` : ''}</div>
    </div>`;
  }).join('')}</div>`
      : '';
    const nameValue = this.pendingCharName ?? acc.namePref ?? '';
    this.muCard.innerHTML = `
      ${this.closeGlyphHtml('Step away')}
      ${offerHead}
      <div class="cname" style="color:${def.color};font-size:22px;letter-spacing:1px">${def.name}</div>
      <div class="cdesc" style="margin:6px 0 8px 0">${def.description}</div>
      ${this.startingAttributesHtml(def)}
      ${chips ? `<div style="margin-top:4px">${chips}</div>` : ''}
      ${def.innateText ? `<div class="cskills" style="margin-top:4px">Innate: ${def.innateText}</div>` : ''}
      <div id="name-row" style="display:flex;gap:6px;justify-content:center;align-items:center;margin:14px 0 4px 0">
        <span style="font-size:12px;color:var(--inv-text,var(--text))">⚜ Name</span>
        <input id="mu-char-name" type="text" maxlength="24" spellcheck="false"
          placeholder="named for its class" value="${esc(nameValue)}"
          style="width:200px;padding:5px 9px;font-size:13px;background:var(--panel-bg);color:var(--text);
            border:1px solid var(--panel-border);border-radius:8px;outline:none;text-align:center">
        <button id="mu-name-clear" title="Forget the name; characters go back to being named for their class"
          style="font-size:11px;padding:5px 10px">Nameless</button>
      </div>
      ${modeRow}
      ${pickedFull ? '<div style="font-size:10px;color:var(--gold);margin-top:4px">🔒 No free vessel for this contract — release one from the main menu, or unlock more in the Vault.</div>' : ''}
      <div class="esc-btns" style="margin-top:12px">
        <button id="mu-wake" ${pickedFull ? 'disabled' : ''}>Wake</button>
      </div>`;
    this.muCard.classList.remove('hidden');
    const nameInput = this.muCard.querySelector<HTMLInputElement>('#mu-char-name');
    nameInput?.addEventListener('input', () => { this.pendingCharName = nameInput.value; });
    this.muCard.querySelector<HTMLElement>('#mu-name-clear')?.addEventListener('click', () => {
      this.pendingCharName = '';
      if (nameInput) nameInput.value = '';
      const a = this.getAccount();
      if (a.namePref !== null) { a.namePref = null; this.saveAccount(); }
    });
    this.muCard.querySelectorAll<HTMLElement>('.mode-card').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.full !== 'true') this.pendingModeId = el.dataset.mode!;
        this.renderMuClassCard(classId, onPick); // re-render keeps the typed name + the offer
      });
    });
    // THE OPENING CHOOSER's chips re-render the card the same way.
    this.bindKitChips(this.muCard, def, () => this.renderMuClassCard(classId, onPick));
    const confirm = (): void => {
      // Belt to the disabled button: a full roster mode can't be sworn into.
      const md = modeById(this.pendingModeId);
      if (md.save === 'roster' && rosterOf(acc, md.id).length >= rosterCapacity(acc, md)) return;
      // Resolve THE NAME at the moment of waking — the class screen's law:
      // what the player sees in the field is what persists.
      const typed = (nameInput?.value ?? '').trim();
      const a = this.getAccount();
      if ((a.namePref ?? '') !== typed) {
        a.namePref = typed || null;
        this.saveAccount();
      }
      this.closeMuClassCard();
      onPick(def, this.pendingModeId, typed || undefined, this.kitPicksFor(def));
    };
    document.getElementById('mu-wake')?.addEventListener('click', confirm);
    nameInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !pickedFull) confirm();
    });
    // Naming front and center: the field takes the pen the moment the card
    // opens (movement is blocked while the card is up, so keys are safe).
    nameInput?.focus();
    nameInput?.select();
  }

  closeMuClassCard(): void {
    this.closeKitPopover();
    this.muCardOpen = false;
    this.muOffer = null; // the offer belongs to the vessel; the next open re-reads it
    this.muCard.style.borderColor = '';
    this.muCard.style.boxShadow = '';
    this.muCard.classList.add('hidden');
    this.muCard.innerHTML = '';
  }

  // ---------------------------------------------------------- class select

  /** Clear the cached class roster so the NEXT class select deals a fresh roll.
   *  Called when a run ends (death) — NOT on menu navigation. */
  resetClassRoster(): void {
    this.classRoster = null;
    this.pendingKitPicks = {};
    this.pendingModeId = DEFAULT_MODE_ID;
    this.pendingCharName = null;   // back to the sticky account preference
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
    if (this.chartTimer) { window.clearTimeout(this.chartTimer); this.chartTimer = 0; }
    this.atlasWorld = null;
    this.atlasContext = '';
    this.atlasInputsMemo.clear();
    atlasChartReset();
    this.invalidatePassiveTreeDomCache();
    this.passiveLivePlayFrames = 0;
    this.passiveLastLiveWorldTime = -1;
    this.inventoryRenderOwner = undefined;
    this.containerPane.reset();
    this.artsEngraving.reset();
    this.liveSummonStampMemo = null;
    this.itemTipCache.clear();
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
    // Whatever is in the name field RIGHT NOW survives every route back here
    // (mode picks, Vault detours, weight edits): the old input still exists
    // until the innerHTML rebuild below, so capture it first — belt to the
    // per-keystroke listener's suspenders.
    const liveName = this.classSelect.querySelector<HTMLInputElement>('#char-name');
    if (liveName) this.pendingCharName = liveName.value;
    this.hideAll();
    this.closeKitPopover();
    // THE WAY BACK (armed from the start menu's New Run; absent on co-op
    // rejoin offers): without it this screen was a one-way door — a player
    // who meant to resume a vessel or visit the Vault was soft-locked into
    // starting a run.
    this.classSelectBack = onBack ?? null;
    const acc = this.getAccount();
    const TEASER_COUNT = 4;
    const selectable = selectableSlotCount(acc);
    // THE POOL: the hand is dealt ONLY from account-unlocked classes (starters
    // + purchased Class bundles). Class Slots set the HAND SIZE; Class unlocks
    // deepen the pool the hand is dealt from.
    const pool = CLASSES.filter(c => isClassUnlocked(acc, c.id));
    // THE SHROUDED WALL (meta/unlocks.ts): every locked class is EARNED,
    // never bought — the rumor cards below whisper their hints (the name
    // stays the world's secret; the Vault's cards carry the objectives).
    // "If you don't know what you're looking for, find it first."
    const shrouded = shroudedClassUnlocks(acc);
    // Roguelike roll: shuffle the pool, surface the hand plus a few locked
    // TEASERS. Rolled ONCE per new-run offer + CACHED, so menu navigation
    // (Vault / Event Weights / Back) keeps the same offer; only a death
    // (resetClassRoster) deals a fresh hand — OR a mid-offer Vault purchase
    // that changes the deal inputs (a Class Slot widens the hand, a Class
    // bundle deepens the pool — and may REVEAL chained kin), which re-deals
    // so the purchase shows.
    const dealtFor = `${selectable}|${pool.map(c => c.id).join(',')}|${shrouded.length}`;
    if (this.classRoster && this.classRoster.dealtFor !== dealtFor) {
      this.classRoster = null;
    }
    if (!this.classRoster) {
      const shuffle = <T,>(arr: T[]): T[] => {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
      };
      const shuffled = shuffle([...pool]);
      const picks = shuffled.slice(0, Math.min(selectable, shuffled.length));
      // Teasers: pool classes beyond the hand (more Class Slots surface
      // those — and the moot law keeps the next slot tier purchasable
      // exactly whenever such a teaser exists), each naming its remedy.
      // Leftover teaser slots deal RUMORS from the shrouded wall (hint
      // lines off the earned-but-unclaimed Vault entries — never a name).
      // At the ladder's TOP (maxSlotCount, data-derived) there is no wider
      // hand to sell, so beyond-hand pool classes stop teasing — they simply
      // wait for the next deal. Never a dead lock, even at the cap.
      const slotsRemedy = selectable < maxSlotCount();
      const teasers = (slotsRemedy
        ? shuffled.slice(picks.length).map(def => ({ def, reason: 'slots' as const })) : [])
        .slice(0, TEASER_COUNT);
      const rumors = shuffle([...shrouded])
        .slice(0, Math.max(0, TEASER_COUNT - teasers.length))
        .map(u => classRumorRead(acc, u).body);
      this.classRoster = { picks, teasers, rumors, dealtFor };
    }
    const { picks, teasers, rumors } = this.classRoster;

    // Starting-skill chips — hover for the full name + description (the bar
    // read straight from ClassDef, so a re-barred class shows its truth).
    const skillChips = (c: ClassDef): string => {
      const chips = c.bar.filter((s): s is string => !!s).map(sid => {
        const d = SKILLS[sid];
        return d ? `<span data-tip="cskill" data-skill-id="${sid}"
          style="display:inline-block;padding:1px 7px;margin:1px 3px 1px 0;border:1px solid ${d.color};
          border-radius:8px;font-size:9px;color:${d.color};cursor:var(--cursor-help, help)">${d.name}</span>` : '';
      }).join('');
      return chips ? `<div style="margin-top:3px">${chips}</div>` : '';
    };
    // A teaser card names its exact remedy: more Class Slots (hand size) or
    // the specific Class bundle in the Vault (pool depth) — never a dead lock.
    const lockNote = (t: { def: ClassDef; reason: 'slots' | 'class' }): string => {
      if (!isVaultAvailable(acc)) return '🔒 A calling for another waking.';
      if (t.reason === 'slots') return '🔒 Unlock more Class Slots in the Vault';
      const u = classUnlockFor(t.def.id);
      return u ? `🔒 Earned, never bought: its card hangs shrouded in the Vault`
        : '🔒 Unlocked in the Vault';
    };
    // Deal teasers share the Vault's progress-based prose, never raw deed hints.
    const rumorCard = (hint: string): string => `
      <div class="class-card locked" data-locked="true" style="opacity:.45">
        <div class="cname runescript" style="letter-spacing:3px">${encipher('unclaimed')}</div>
        <div class="cdesc runescript" style="font-style:italic">${esc(hint)}</div>
        <div class="class-lock">🔒 An undiscovered calling.${isVaultAvailable(acc) ? ' Visit the Vault.' : ''}</div>
      </div>`;
    // A dealt card wears THE OPENING CHOOSER (the chosen opening per seat,
    // a swap badge where alternates are owned); a teaser keeps the plain
    // base chips.
    const classCard = (c: ClassDef, note?: string): string => `
      <div class="class-card ${note ? 'locked' : ''}" data-id="${c.id}" data-locked="${!!note}"
        ${note ? 'style="opacity:.5"' : ''}>
        <div class="cname" style="color:${c.color}">${c.name}</div>
        <div class="cdesc">${c.description}</div>
        ${this.startingAttributesHtml(c)}
        ${note ? skillChips(c) : this.kitRowHtml(c)}
        ${c.innateText ? `<div class="cskills">Innate: ${c.innateText}</div>` : ''}
        ${note ? `<div class="class-lock">${note}</div>` : ''}
      </div>`;

    // THE LIFE-CONTRACT row (meta/modes.ts): rendered only once a second mode
    // is unlocked, dealt straight from the registry — a new mode is one data
    // entry there, zero edits here. Roster modes show their vessel occupancy
    // and grey out when full (click → the Vault, where more slots are sold).
    // THE ONE PREDICATE (modesSwearableFrom): this legacy screen offers no
    // vessel, so an `only` contract (the Immortal covenant — met in Mu,
    // never picked off a list) is structurally absent here.
    const modes = modesSwearableFrom(acc, null);
    if (!modes.some(md => md.id === this.pendingModeId)) this.pendingModeId = DEFAULT_MODE_ID;
    const modeCard = (md: (typeof modes)[number]): string => {
      const roster = md.save === 'roster';
      const cap = roster ? rosterCapacity(acc, md) : 0;
      const used = roster ? rosterOf(acc, md.id).length : 0;
      const full = roster && used >= cap;
      const sel = this.pendingModeId === md.id;
      return `
        <div class="mode-card" data-mode="${md.id}" data-full="${full}"
          style="flex:1 1 260px;max-width:420px;text-align:left;cursor:var(--cursor-point, pointer);padding:8px 10px;
            border-radius:8px;background:rgba(255,255,255,0.02);border:1px solid ${sel ? md.color : 'var(--panel-border)'};
            ${sel ? `box-shadow:0 0 10px ${md.color}44;` : ''}${full ? 'opacity:.45;' : ''}">
          <div style="font-weight:bold;color:${md.color}">${sel ? '◈ ' : ''}${md.name}
            ${roster ? `<span style="float:right;font-size:10px;color:var(--text-dim)">${used}/${cap} vessel${cap === 1 ? '' : 's'}</span>` : ''}</div>
          <div style="font-size:10px;color:var(--text-dim);margin-top:2px">${md.blurb}</div>
          ${full ? '<div style="font-size:10px;color:var(--gold);margin-top:3px">🔒 No free vessel: unlock more in the Vault, or release one from the main menu’s Immortal Vessels.</div>' : ''}
        </div>`;
    };
    const modeRow = modes.length > 1
      ? `<div id="mode-row" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:6px 0 10px 0">
          ${modes.map(modeCard).join('')}</div>`
      : '';

    // THE NAME ROW (Naming/Nemesis): typed name > sticky account preference >
    // named-for-its-class. The world's memory follows whatever ends up chosen.
    const nameValue = this.pendingCharName ?? acc.namePref ?? '';
    this.classSelect.innerHTML = `
      ${onBack ? this.closeGlyphHtml('Back') : ''}
      <h1 class="hw-brand-heading">${hollowWakeBrand('panel')}</h1>
      <div id="name-row" style="display:flex;gap:6px;justify-content:center;align-items:center;margin:2px 0 8px 0">
        <span style="font-size:12px;color:var(--inv-text,var(--text))">⚜ Name</span>
        <input id="char-name" type="text" maxlength="24" spellcheck="false"
          placeholder="named for its class" value="${esc(nameValue)}"
          style="width:220px;padding:5px 9px;font-size:13px;background:var(--panel-bg);color:var(--text);
            border:1px solid var(--panel-border);border-radius:8px;outline:none;text-align:center">
        <button id="name-clear" title="Forget the name; characters go back to being named for their class"
          style="font-size:11px;padding:5px 10px">Nameless</button>
      </div>
      <div style="font-size:12px;color:var(--gold);margin-bottom:4px">
        Account Level ${acc.level} &nbsp;·&nbsp; ${acc.credits} ${META_CURRENCY_LABEL} &nbsp;·&nbsp;
        hand of ${picks.length} &nbsp;·&nbsp; ${pool.length} of ${CLASSES.length} classes earned${shrouded.length
          ? ` &nbsp;·&nbsp; ${shrouded.length} shrouded` : ''} &nbsp;(re-deals each new run)</div>
      <div class="subtitle">
        A random hand is dealt each run from the classes your account has earned.
        ${isVaultAvailable(acc) ? "Class Slots widen the hand; classes are EARNED through deeds — the Vault's shrouded cards carry each one's objectives — and deepen the pool;" : 'Classes are earned through deeds and deepen the pool;'} Mastery rungs open a class's
        alternate openings; every class you realize opens its Vocation.
        Classes are only starting points; the tree and every art stay open to any build.
        Pick a class to begin; tune the world mix under Event Weights first if you like.
      </div>
      ${modeRow}
      <div class="class-grid">${picks.map(c => classCard(c)).join('')}${teasers.map(t => classCard(t.def, lockNote(t))).join('')}${rumors.map(rumorCard).join('')}</div>
      <div class="acct-btns">
        <button id="event-weights-btn">⚙ Event Weights</button>
        ${isVaultAvailable(acc) ? '<button id="account-btn">Vault (Unlocks)</button>' : ''}
      </div>${onBack ? '<footer class="interface-footer"><button id="class-back" data-front-back>Back</button></footer>' : ''}`;
    this.classSelect.classList.remove('hidden');

    // THE NAME ROW handlers: keystrokes track into pendingCharName (so the
    // mode picker's re-renders keep the text); Nameless clears the text AND
    // the sticky account preference — back to class-named until typed anew.
    const nameInput = this.classSelect.querySelector<HTMLInputElement>('#char-name');
    nameInput?.addEventListener('input', () => { this.pendingCharName = nameInput.value; });
    this.classSelect.querySelector<HTMLElement>('#name-clear')?.addEventListener('click', () => {
      this.pendingCharName = '';
      if (nameInput) nameInput.value = '';
      const a = this.getAccount();
      if (a.namePref !== null) { a.namePref = null; this.saveAccount(); }
    });

    // A mode card selects the life-contract (a full roster mode routes to the
    // Vault instead — its remedy is sold there). Re-render keeps the same hand.
    this.classSelect.querySelectorAll<HTMLElement>('.mode-card').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.full === 'true') {
          this.showAccountScreen(() => this.showClassSelect(onPick, onBack));
          return;
        }
        this.pendingModeId = el.dataset.mode!;
        this.showClassSelect(onPick, onBack);
      });
    });
    // THE OPENING CHOOSER's chips on each dealt card: a pick re-renders the
    // screen (the hand is cached, so the deal holds) and never bubbles into
    // the card's own pick below.
    this.classSelect.querySelectorAll<HTMLElement>('.class-card[data-id]').forEach(card => {
      const c = CLASSES.find(x => x.id === card.dataset.id);
      if (c) this.bindKitChips(card, c, () => this.showClassSelect(onPick, onBack));
    });
    this.classSelect.querySelectorAll<HTMLElement>('.class-card').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.locked === 'true') {
          this.showAccountScreen(() => this.showClassSelect(onPick, onBack));
          return;
        }
        // A full roster mode can't be sworn into — the card click above routes
        // to the Vault, and the pick below re-checks as the belt to that brace.
        const md = modeById(this.pendingModeId);
        if (md.save === 'roster' && rosterOf(acc, md.id).length >= rosterCapacity(acc, md)) {
          this.showAccountScreen(() => this.showClassSelect(onPick, onBack));
          return;
        }
        // Resolve THE NAME at the moment of picking: a typed name is used and
        // becomes the sticky preference; an emptied field means nameless (the
        // preference clears — what the player sees is what persists).
        const typed = (this.classSelect.querySelector<HTMLInputElement>('#char-name')?.value ?? '').trim();
        const a = this.getAccount();
        if ((a.namePref ?? '') !== typed) {
          a.namePref = typed || null;
          this.saveAccount();
        }
        this.classSelect.classList.add('hidden');
        const picked = CLASSES.find(c => c.id === el.dataset.id!)!;
        onPick(picked, this.pendingModeId, typed || undefined, this.kitPicksFor(picked));
      });
    });
    document.getElementById('account-btn')?.addEventListener('click',
      () => this.showAccountScreen(() => this.showClassSelect(onPick, onBack)));
    document.getElementById('event-weights-btn')!.addEventListener('click',
      () => this.showExpeditionSetup(() => this.showClassSelect(onPick, onBack)));
    document.getElementById('class-back')?.addEventListener('click', () => onBack!());
  }

  /** The account / unlock store: spend credits on classes, gem pools, town
   *  features. `onClose` (if given) re-opens the screen we came from.
   *  Organized as SHELVES (VAULT_TABS + vaultShelfCensus, meta/unlocks.ts —
   *  organization as data, the character sheet's idiom): the ribbon strip and
   *  Back footer stay PUT; only the shelf floor scrolls between them. THE
   *  MYSTERY & RIBBON LAWS: the Vault is always separated into its individual
   *  ribbons, and any ribbon with nothing in it stays hidden so future systems
   *  are never spoiled early. */
  showAccountScreen(onClose?: () => void, initialTab?: string): void {
    const acc = this.getAccount();
    // Guard the shared entry point before changing screens or stamping the
    // Bounty Board lesson. Hidden buttons alone cannot protect other callers.
    if (!isVaultAvailable(acc)) return;
    const sideContext = sideScreenContext();
    this.hideAll(); // close whatever opened it (start menu / class select / …) so it never overlaps
    // THE RECKONING VISIT: a Vault opened while ANY Mortal Essence stands is
    // the run's closing prompt — the seal law arms (leaving requires the
    // confirm, and sealing lets every unassigned point go: Mortal Essence
    // never crosses between runs). A Vault opened empty is plain browsing.
    const creditsAtOpen = acc.credits;
    let reckoningSealed = false;
    if (settleClassUnlocks(acc).length) this.saveAccount();
    const prevBannerId = acc.memoryBannerId;
    ensureVaultDefaultBanner(acc);
    if (acc.memoryBannerId !== prevBannerId) this.saveAccount();
    // THE DEATH LESSON (docs/design/bounty-first-writ.md §2 — the Mireille
    // laws on the account screen): live exactly while the board stands
    // unowned — ownership IS the graduation, no completion key. The full
    // talk shows for ONE visit (the prompted-once stamp, captured at open
    // so tab flips inside the visit keep it); afterwards the row's glow
    // carries the teaching alone, until the claim closes it for good.
    const boardLessonTalk = !featureEnabled(acc, FEATURE.BOUNTY_BOARD)
      && !acc.ledger.bounty_lesson_prompted;
    if (boardLessonTalk) {
      acc.ledger.bounty_lesson_prompted = 1;
      this.saveAccount();
    }
    if (settleClassUnlocks(acc).length) this.saveAccount();
    this.vaultTab = initialTab ?? (boardLessonTalk ? vaultSeatOf('feature').id : '');
    // What THIS visit poured, for the seal prompt's honest summary.
    const visitLog = new Map<string, { label: string; put: number; done: boolean }>();
    const logPour = (u: Unlockable, put: number): void => {
      if (put <= 0) return;
      const row = visitLog.get(u.id) ?? { label: u.label, put: 0, done: false };
      row.put += put;
      // The service kinds are never "owned" — completion is the state
      // change (armed charge, cleared fallen stamp): unlockCompleted.
      row.done = unlockCompleted(acc, u);
      visitLog.set(u.id, row);
    };
    // The store keeps your place PER AISLE: capture the outgoing scroll before
    // anything replaces the body (shelf flips, fold flips and completed unlocks
    // alike — the bought card is usually mid-list; snapping loses the spot).
    const saveShelfScroll = (): void => {
      const b = this.accountScreen.querySelector<HTMLElement>('.vault-body');
      if (b) this.vaultScroll[this.vaultTab || '_empty'] = b.scrollTop;
    };
    const buyVerb = (u: Unlockable): string => u.kind === 'resurrect' ? 'Resurrect' : 'Unlock';
    const investTitle = (u: Unlockable, free: boolean): string =>
      free ? 'Click to Claim' : `Hold to Invest · Click to ${buyVerb(u)}`;
    const investButtonLabel = (u: Unlockable): string => {
      const inv = investedToward(acc, u), rem = remainingCost(acc, u);
      return rem <= 0 ? 'Claim · free' : inv > 0 ? `${buyVerb(u)} · ${rem} more` : `${buyVerb(u)} · ${u.cost}`;
    };
    const describeRibbon = (c: ReturnType<typeof vaultShelfCensus>[number]) => {
      const t = c.tab;
      const stockN = c.stock.length, rumorN = c.rumors.length, sealedN = c.sealed.length;
      const canBuy = c.stock.filter(u => acc.credits >= remainingCost(acc, u)).length;
      const shown = stockN + c.pending.length;
      const urgent = canBuy > 0 || c.pending.length > 0;
      const detail = `: ${stockN} available${c.pending.length ? `; ${c.pending.length} ready to unlock` : ''}${canBuy ? `, ${canBuy} affordable now` : ''}${sealedN ? `; ${sealedN} sealed` : ''}${rumorN ? `; ${rumorN} shrouded` : ''}`;
      return { title: t.blurb + detail, shown, urgent };
    };
    const reckoning = creditsAtOpen > 0;
    const vaultEssenceHint = (): string => acc.credits > 0
      ? `Unspent ${META_CURRENCY_LABEL} fades when you depart — invest it before sealing.`
      : reckoning
        ? `All ${META_CURRENCY_LABEL} from this reckoning has been assigned.`
        : `Earn ${META_CURRENCY_LABEL} during runs to invest in permanent unlocks.`;
    const syncVaultEssence = (): void => {
      const cred = document.getElementById('vault-cred');
      if (cred) cred.textContent = String(acc.credits);
      const pill = document.getElementById('vault-essence');
      if (pill) {
        pill.classList.toggle('is-live', acc.credits > 0);
        const hint = vaultEssenceHint();
        if (pill.hasAttribute('data-ui-hint')) pill.setAttribute('data-ui-hint', hint);
        else pill.setAttribute('title', hint);
        const note = pill.querySelector<HTMLElement>('.vault-essence-note');
        if (note) note.textContent = acc.credits > 0 ? '· unspent fades' : '· all assigned';
      }
    };
    let cachedCensus: ReturnType<typeof vaultShelfCensus> | null = null;
    let cachedAvailById = new Map<string, Unlockable>();
    let cachedAllById: Map<string, Unlockable> | null = null;
    const getAllById = (): Map<string, Unlockable> =>
      (cachedAllById ??= new Map(allUnlockables(acc).map(u => [u.id, u] as const)));
    // Sync partial hold-to-invest progress directly onto existing DOM nodes so
    // releasing a held button or emptying the essence pool never replaces the
    // card, drops hover tooltips, or disturbs smooth bar transitions.
    const syncLiveInvestment = (): void => {
      syncVaultEssence();
      const freshCensus = cachedCensus ?? (cachedCensus = vaultShelfCensus(acc));
      for (const c of freshCensus) {
        if (c.tab.owned || !c.visible) continue;
        const tabBtn = this.accountScreen.querySelector<HTMLButtonElement>(`[data-vtab="${CSS.escape(c.tab.id)}"]`);
        if (!tabBtn) continue;
        const info = describeRibbon(c);
        tabBtn.title = info.title;
        const badge = tabBtn.querySelector<HTMLElement>('.cnt');
        if (badge && info.shown > 0) {
          badge.textContent = String(info.shown);
          badge.classList.toggle('now', info.urgent);
        }
      }
      this.accountScreen.querySelectorAll<HTMLButtonElement>('[data-invest]').forEach(button => {
        const u = cachedAvailById.get(button.dataset.invest ?? '');
        if (!u) return;
        const inv = investedToward(acc, u), rem = remainingCost(acc, u);
        const free = rem <= 0;
        const canPour = acc.credits > 0 && rem > 0;
        button.disabled = !(canPour || free);
        button.title = investTitle(u, free);
        button.textContent = investButtonLabel(u);
        const bar = button.parentElement?.querySelector<HTMLElement>('.uinvest i');
        if (bar && u.cost > 0) bar.style.width = `${Math.min(100, Math.round((inv / u.cost) * 100))}%`;
      });
    };
    const render = (): void => {
      this.vaultPressCleanup?.();
      const sideFocus = captureSideScreenFocus(this.accountScreen);
      // Record earned rewards without acknowledging them on the player's behalf.
      if (settleClassUnlocks(acc).length) this.saveAccount();
      const innerPrevBannerId = acc.memoryBannerId;
      ensureVaultDefaultBanner(acc);
      if (acc.memoryBannerId !== innerPrevBannerId) this.saveAccount();
      // THE CENSUS (vaultShelfCensus): every shelf's stock/owned/rumors/sealed
      // and its mystery-law verdict in one read the strip, faces and floor share.
      const live = this.getWorld();
      if (live.account === acc && live.localSeat && !live.clientActionHook) {
        live.recalcPlayer(); live.markMetaDirty(live.localSeat);
      }
      const census = vaultShelfCensus(acc);
      cachedCensus = census;
      cachedAllById = null;
      cachedAvailById = new Map<string, Unlockable>();
      for (const c of census) {
        if (!c.tab.owned) {
          for (const u of c.stock) cachedAvailById.set(u.id, u);
        }
      }
      const visible = census.filter(c => !c.tab.owned && c.visible); // Owned lives in the Codex.
      const strip = vaultStripVisible(acc, census);

      // COMPACT BY DESIGN: name and price — the description lives in the
      // hover-intent tooltip (the accountScreen bind), so a shelf reads as a
      // shelf, never a wall of text. THE FACE LAW: a card never prints its
      // own classification; the section it hangs under says that (the kind
      // header of kindSections below, the tab face of a single-kind shelf,
      // the Sealed / Shrouded headers; Owned lives in the Codex), and the hover
      // story's meta line keeps the kind + the level requirement for
      // whoever asks. availableUnlocks() already excludes
      // owned + un-gated entries. THE INVESTMENT LANE: every card wears its
      // poured-progress bar (persistent across runs) and a HOLD-to-pour
      // button — partial progress is always real, so nothing on the shelf
      // is ever out of reach, only further away. The bar is rendered even
      // at zero so a live pour can fill it without a re-render (the hold
      // must never lose its button mid-press).
      // THE DEATH LESSON's glow: while the board stands unowned, its row
      // wears the tutorial pulse (the gift-flask class — one lesson look).
      const lessonGlowId = !featureEnabled(acc, FEATURE.BOUNTY_BOARD) ? 'feat_bounty_board' : '';
      const cardHtml = (u: Unlockable): string => {
        const inv = investedToward(acc, u);
        const rem = remainingCost(acc, u);
        // A FREE row (the zero-cost first door) is claimed by the same
        // click law — the button must stand enabled at an empty purse.
        const free = rem <= 0;
        const canPour = acc.credits > 0 && rem > 0;
        const pct = u.cost > 0 ? Math.min(100, Math.round((inv / u.cost) * 100)) : 0;
        const memoryDef = u.kind === 'memory' ? memoryUnlockDef(u.payload.memoryUnlockId) : undefined;
        const memoryReceipt = memoryDef ? acc.memoryReceipts[u.id] : undefined;
        const memoryName = memoryReceipt ? (memoryReceipt.kind === 'skill' ? SKILLS[memoryReceipt.id] : SUPPORTS[memoryReceipt.id])?.name ?? memoryReceipt.id : '';
        return `
            <div class="unlock-card${u.id === lessonGlowId ? ' tut-glow' : ''}" data-tip="unlock" data-unlock-id="${u.id}">
              <div class="uname">${u.label}</div>
              ${memoryDef ? `<div style="font-size:11px;color:var(--text-dim)">${memoryUnlockCandidates(acc, memoryDef).length} eligible · one new result per purchase</div>` : ''}
              ${memoryReceipt ? `<div data-memory-result="${u.id}" style="font-size:12px;color:var(--gold)">Last ${memoryReceipt.tier === 'discovery' ? 'discovered' : 'awakened'}: ${esc(memoryName)}</div>` : ''}
              <div class="uinvest"><i style="width:${pct}%"></i></div>
              <button data-invest="${u.id}" ${(canPour || free) ? '' : 'disabled'} title="${esc(investTitle(u, free))}">${investButtonLabel(u)}</button>
            </div>`;
      };
      // Pending classes show the deeds that earned their free activation.
      // The Codex keeps these same deed rows after activation.
      const earnedRowsHtml = (u: Unlockable): string => {
        if (u.kind !== 'class' || !(u.reqAnyOf?.length)) return '';
        const read = classUnlockProgress(acc, u);
        return `<div class="uobjs">${read.rows.map(r =>
          `<div class="uobj${r.met ? ' met' : ''}" title="${esc(r.label)}"><span>${r.met ? '✓' : '·'} ${esc(r.label)}</span><i style="width:${Math.round(r.frac * 100)}%"></i></div>`).join('')}</div>`;
      };
      const pendingCardHtml = (u: Unlockable): string => `
            <div class="unlock-card" data-tip="unlock" data-unlock-id="${u.id}">
              <div class="uname">${esc(u.label)}</div>
              <div class="ushroud-body" style="font-size:12px;line-height:1.5">${esc(u.description)}</div>
              ${earnedRowsHtml(u)}
              <button data-class-unlock="${u.id}">Unlock</button>
            </div>`;
      // A sealed card wears the name and the price openly (the chain is
      // walked — this IS the next link) with the lock on the button; the
      // avenues that open it live in the hover story, met roads checked.
      const sealedCardHtml = (u: Unlockable): string => `
            <div class="unlock-card usealed" style="opacity:.7" data-tip="sealedunlock" data-unlock-id="${u.id}">
              <div class="uname">${u.label}</div>
              <button disabled>🔒 ${u.cost}</button>
            </div>`;
      const grid = (rows: string): string => `<div class="unlock-grid">${rows}</div>`;
      const subHead = (label: string): string => `<h3 class="vault-sub">${esc(label)}</h3>`;
      // THE SECTION LAW (the face law's other half): classification is
      // printed ONCE, as a kind header over the cards that share it — in
      // shelf order (vaultKindOrder), empty kinds silent. Multi-kind shelves
      // group under these headers; single-kind shelves skip them because the
      // ribbon face already names their kind. Owned lives in the Codex.
      const kindSections = (rows: Unlockable[], card: (u: Unlockable) => string): string =>
        vaultSectionsFor(rows)
          .map(s => subHead(s.label) + grid(s.rows.map(card).join('')))
          .join('');
      // The SEALED rack — beneath the buyable stock, above the rumor wall:
      // the next links of walked chains, roads printed on hover.
      const sealedRack = (rows: Unlockable[]): string => rows.length
        ? subHead('Sealed: earn the road, then buy') + grid(rows.map(sealedCardHtml).join('')) : '';
      // Discovery prose and each objective use the same safe read as hover.
      // The actual name is absent until earned; pending cards remain above
      // this fold until the player acknowledges them.
      // The whole wall COLLAPSES to its one header line on a click (the
      // satchel idiom — vaultRumorsOpen), count kept on the face so a
      // closed fold still says how many wait. Hover-addressed by INDEX, not
      // id: the catalog id spells the class name, and the DOM keeps the
      // world's secrets too (index space = the ONE shrouded list, which the
      // census hands over whole).
      const shroudCard = (u: Unlockable, i: number): string => {
        if (u.kind !== 'class') return '';
        const read = classRumorRead(acc, u);
        const rows = read.rows.map(r =>
          `<div class="uobj${r.revealed ? '' : ' runescript'}${r.met ? ' met' : ''}"><span>${r.met ? '✓' : '·'} ${esc(r.label)}</span><i style="width:${Math.round(r.frac * 100)}%"></i></div>`).join('');
        return `
            <div class="unlock-card ushroud" data-tip="rumor" data-rumor-i="${i}">
              <div class="uname runescript" style="letter-spacing:2px">${esc(read.title)}</div>
              <div class="ushroud-body runescript">${esc(read.body)}</div>
              <div class="uobjs">${rows}</div>
              <button disabled>Undiscovered</button>
            </div>`;
      };
      const rumorSection = (rows: Unlockable[]): string => {
        if (!rows.length) return '';
        const open = this.vaultRumorsOpen;
        return `<h3 class="vault-sub vault-fold" data-fold="rumors" title="${open
            ? 'Hide undiscovered classes' : 'Show undiscovered classes'}"><span class="arr">${open ? '▾' : '▸'}</span>Undiscovered classes (${rows.length})</h3>`
          + (open ? grid(rows.map(shroudCard).join('')) : '');
      };

      let tabStrip = '', body = '';
      const pendingSection = (rows: Unlockable[]): string => rows.length
        ? subHead(`Ready to unlock (${rows.length})`)
          + `<div class="unlock-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">${rows.map(pendingCardHtml).join('')}</div>` : '';
      if (!strip) {
        this.vaultTab = '';
        body = `<div class="vault-empty">Nothing for sale right now; earn ${META_CURRENCY_LABEL} and milestones by playing.</div>`;
      } else {
        // Keep the active shelf during this visit if it still stands; otherwise
        // open directly onto the first visible ribbon (Memories on normal visits).
        if (!visible.some(c => c.tab.id === this.vaultTab)) {
          this.vaultTab = visible[0].tab.id;
        }
        const row = visible.find(c => c.tab.id === this.vaultTab)!;
        const tab = row.tab;

        // THE RIBBON STRIP — VISIBLE ribbons only (the mystery law: empty
        // ribbons are hidden so unseen categories are never spoiled). Each face
        // wears its label plus a quiet stock count — gold whenever any entry on
        // that ribbon is ready to claim or affordable now.
        tabStrip = `<nav class="book-tabs vault-tabs" aria-label="Vault shelves">${visible.map(c => {
          const t = c.tab;
          const info = describeRibbon(c);
          return `<button class="book-tab${t.id === this.vaultTab ? ' active' : ''}"
            data-vtab="${t.id}" ${t.id === this.vaultTab ? 'aria-current="page"' : ''} title="${esc(info.title)}">${t.label}${info.shown > 0
              ? `<span class="cnt${info.urgent ? ' now' : ''}">${info.shown}</span>` : ''}</button>`;
        }).join('')}</nav>`;

        // The active shelf's floor. Multi-kind shelves group under kind
        // headers (kindSections — the section law); single-kind shelves
        // skip them, the face already says it.
        { // The buying floor; claimed entries are browsed in the Codex.
          const isMemoryShelf = tab.id === vaultSeatOf('memory').id;
          const discoveryInStock = isMemoryShelf ? row.stock.find(u => u.id === 'memory_discovery') : undefined;
          const discoveryDef = isMemoryShelf ? memoryUnlockDef('memory_discovery') : undefined;
          const repertoireStrip = isMemoryShelf ? foundationalRepertoireVaultHtml(acc) : '';
          let bannerAltar = '';
          if (isMemoryShelf && discoveryDef && (discoveryInStock || row.memoryHistory)) {
            const discU = discoveryInStock ?? getAllById().get('memory_discovery')!;
            const inv = investedToward(acc, discU), rem = remainingCost(acc, discU);
            const free = rem <= 0;
            const canPour = acc.credits > 0 && rem > 0;
            const pct = discU.cost > 0 ? Math.min(100, Math.round((inv / discU.cost) * 100)) : 0;
            bannerAltar = vaultBannerAltarHtml({
              account: acc,
              discoveryDef,
              discoveryAvailable: !!discoveryInStock,
              investedPct: pct,
              canPourOrFree: canPour || free,
              investButtonTitle: investTitle(discU, free),
              investButtonText: investButtonLabel(discU),
              expanded: this.vaultBannerExpanded,
            });
          }
          const rows = bannerAltar ? row.stock.filter(u => u.id !== 'memory_discovery') : row.stock;
          const sealedRows = row.sealed;
          if (!repertoireStrip && !bannerAltar && rows.length === 0 && sealedRows.length === 0 && row.pending.length === 0 && row.rumors.length === 0) {
            body = `<div class="vault-empty">${esc(tab.emptyNote
              ?? `Nothing here right now; earn more ${META_CURRENCY_LABEL} and milestones by playing.`)}</div>`;
          } else if ((tab.kinds?.length ?? 0) > 1) {
            body = repertoireStrip + bannerAltar + kindSections(rows, cardHtml);
          } else {
            body = repertoireStrip + bannerAltar + (rows.length ? grid(rows.map(cardHtml).join('')) : '');
          }
          body = pendingSection(row.pending) + body;
          body += sealedRack(sealedRows);
          body += rumorSection(row.rumors);
        }
      }

      const hasMemoryShelf = visible.some(c => c.tab.id === vaultSeatOf('memory').id);
      const vaultHeading = `<header class="vault-head vault-header-bar">
        <h1>${reckoning ? 'The Reckoning' : 'The Vault'}</h1>
        <div class="vault-essence${acc.credits > 0 ? ' is-live' : ''}" id="vault-essence" title="${esc(vaultEssenceHint())}">
          <span class="vault-essence-gem" aria-hidden="true">◆</span>
          <b id="vault-cred">${acc.credits}</b>
          <span class="vault-essence-label">${META_CURRENCY_LABEL}</span>
          ${reckoning ? `<span class="vault-essence-note">${acc.credits > 0 ? '· unspent fades' : '· all assigned'}</span>` : ''}
        </div>
      </header>`;
      const markup = `
        ${vaultHeading}
        ${tabStrip}
        <div class="vault-body">
          ${boardLessonTalk && !featureEnabled(acc, FEATURE.BOUNTY_BOARD) ? `<div class="vault-lesson">Every run ends here: what you carried home became ${META_CURRENCY_LABEL}, and ${META_CURRENCY_LABEL} buys the town's standing services, which persist run after run.<br>The <b>Bounty Board</b> asks nothing. Claim it free, and Lastlight raises a posting board whose work pays the very essence this Vault spends.</div>` : ''}
          ${body}
        </div>
        <div class="vault-foot acct-btns">${hasMemoryShelf ? '<div class="vault-foot-memory" data-memory-foot></div>' : ''}<button id="acct-codex">Codex · Owned</button><button id="acct-wardrobe">Wardrobe</button><button id="acct-close" data-front-back>${reckoning ? 'Seal &amp; Continue' : 'Back'}</button></div>`;
      renderSideScreen(this.accountScreen, SIDE_SCREENS.vault, sideContext, markup, sideFocus);
      this.accountScreen.querySelector('#acct-codex')!.addEventListener('click', () => {
        saveShelfScroll(); this.codexView(this.accountScreen, render, 'owned');
      });
      this.accountScreen.querySelectorAll<HTMLElement>('[data-open-foundations]').forEach(btn => {
        btn.addEventListener('click', () => {
          saveShelfScroll(); this.codexView(this.accountScreen, render, 'foundations');
        });
      });
      const availMemoryDefs: NonNullable<ReturnType<typeof memoryUnlockDef>>[] = [];
      for (const u of cachedAvailById.values()) {
        if (u.kind === 'memory') {
          const def = memoryUnlockDef(u.payload.memoryUnlockId);
          if (def) availMemoryDefs.push(def);
        }
      }
      this.memoryReveal.bindVault(this.accountScreen, acc, availMemoryDefs, {
        onSelectBanner: () => { this.vaultBannerExpanded = false; saveShelfScroll(); this.saveAccount(); render(); },
        onToggleExpand: () => { saveShelfScroll(); this.vaultBannerExpanded = !this.vaultBannerExpanded; render(); },
      });
      this.accountScreen.querySelector('#acct-wardrobe')!.addEventListener('click', () => {
        saveShelfScroll();
        if (sideContext === 'entrance') setFrontEntrance(false);
        this.wardrobeView(this.accountScreen, render);
      });
      const bodyEl = this.accountScreen.querySelector<HTMLElement>('.vault-body');
      if (bodyEl) bodyEl.scrollTop = this.vaultScroll[this.vaultTab || '_empty'] ?? 0;
      this.accountScreen.querySelectorAll<HTMLElement>('[data-vtab]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (btn.dataset.vtab === this.vaultTab) return;
          saveShelfScroll();
          this.vaultTab = btn.dataset.vtab!;
          render();
        });
      });
      this.accountScreen.querySelectorAll<HTMLButtonElement>('[data-class-unlock]').forEach(btn => {
        btn.addEventListener('click', () => {
          const u = getAllById().get(btn.dataset.classUnlock ?? '');
          if (!u || !acknowledgeClassUnlock(acc, u)) return;
          saveShelfScroll();
          this.saveAccount();
          render();
          this.vaultToast(`${u.label} unlocked`);
        });
      });
      // The rumor fold's latch — preserved across shelf flips.
      this.accountScreen.querySelectorAll<HTMLElement>('[data-fold]').forEach(h => {
        h.addEventListener('click', () => {
          saveShelfScroll();
          this.vaultRumorsOpen = !this.vaultRumorsOpen;
          render();
        });
      });
      // THE CLICK/HOLD SEAM (INVEST_CFG.holdDelayMs): a press released
      // inside the window is a CLICK — the outright unlock when the pool
      // covers the remainder (the typical intent: "Unlock" means unlock);
      // held past it, the press becomes THE POUR — the quiet investing
      // fallback that compounds while held and also serves when the pool
      // falls short. Ticks and partial-pour releases sync button faces,
      // progress bars, header register and ribbon badges IN PLACE without
      // rebuilding cards; completed unlocks refresh `.side-content` inside
      // the standing `.side-pane` so the Vault never fades out and back in.
      this.accountScreen.querySelectorAll<HTMLButtonElement>('[data-invest]').forEach(btn => {
        const id = btn.dataset.invest!;
        const memorySequence = acc.memoryReceipts[id]?.sequence ?? 0;
        let memoryRevealPool: ReturnType<typeof memoryUnlockCandidates> = [];
        let memoryPoolPrimed = false;
        const isVaultInteractive = (): boolean =>
          btn.isConnected && !this.accountScreen.classList.contains('hidden') && !this.memoryReveal.isOpen;
        const findU = (): Unlockable | undefined => {
          if (!isVaultInteractive() || (acc.memoryReceipts[id]?.sequence ?? 0) !== memorySequence) return undefined;
          const u = cachedAvailById.get(id);
          if (!u) return undefined;
          if (!memoryPoolPrimed) {
            memoryPoolPrimed = true;
            const def = u.kind === 'memory' ? memoryUnlockDef(u.payload.memoryUnlockId) : undefined;
            memoryRevealPool = def ? memoryUnlockCandidates(acc, def) : [];
          }
          return u;
        };
        const updateFaces = (u: Unlockable): void => {
          btn.textContent = investButtonLabel(u);
          const bar = btn.parentElement?.querySelector<HTMLElement>('.uinvest i');
          if (bar && u.cost > 0) bar.style.width = `${Math.min(100, Math.round((investedToward(acc, u) / u.cost) * 100))}%`;
          syncVaultEssence();
        };
        const doneToast = (u: Unlockable): string => u.kind === 'memory'
          ? (() => {
            const r = acc.memoryReceipts[u.id];
            const name = r ? (r.kind === 'skill' ? SKILLS[r.id] : SUPPORTS[r.id])?.name ?? r.id : u.label;
            return `${r?.tier === 'secondary' ? 'Awakened' : 'Discovered'}: ${name}`;
          })()
          : u.kind === 'graft'
          ? `⚔ ${u.label}: a charge awaits your next run's start`
          : u.kind === 'resurrect'
            ? `✦ ${u.label} RISEN: the vessel wakes in Lastlight`
            : `✦ ${u.label} UNLOCKED`;
        // "This pour finished": ownership for the permanent kinds, the state
        // change for the service kinds (unlockCompleted — the one predicate).
        const completed = (u: Unlockable): boolean => unlockCompleted(acc, u, memorySequence);
        const memoryRevealDone = (u: Unlockable): void => {
          const receipt = u.kind === 'memory' ? acc.memoryReceipts[u.id] : undefined;
          if (receipt && this.memoryReveal.celebrate(this.accountScreen, receipt, memoryRevealPool, u.id, {
            offer: () => {
              const next = availableUnlocks(acc).find(x => x.id === u.id);
              const cost = remainingCost(acc, next ?? u);
              const totalCost = (next ?? u).cost;
              const invested = next ? investedToward(acc, next) : 0;
              return {
                cost,
                totalCost,
                invested,
                available: Math.max(0, Math.floor(acc.credits)),
                currency: META_CURRENCY_LABEL,
                eligible: !!next,
                unavailable: !next ? 'No eligible Memories available.' : undefined,
              };
            },
            purchase: () => {
              // Re-resolve eligibility and price for every deliberate repeat.
              // The ordinary investment authority grants before theater reads it.
              const next = availableUnlocks(acc).find(x => x.id === u.id);
              if (!next || next.kind !== 'memory') return undefined;
              const def = memoryUnlockDef(next.payload.memoryUnlockId);
              if (!def) return undefined;
              const pool = memoryUnlockCandidates(acc, def), cost = remainingCost(acc, next);
              if (!applyUnlock(acc, next)) return undefined;
              logPour(next, cost); saveShelfScroll(); this.saveAccount(); render();
              return { receipt: { ...acc.memoryReceipts[next.id]! }, pool };
            },
            invest: (amount: number, syncSave: boolean) => {
              const next = availableUnlocks(acc).find(x => x.id === u.id);
              if (!next || next.kind !== 'memory') {
                if (syncSave) this.saveAccount();
                return { poured: 0 };
              }
              const def = memoryUnlockDef(next.payload.memoryUnlockId);
              const prevSeq = acc.memoryReceipts[next.id]?.sequence ?? 0;
              const willComplete = amount > 0 && investedToward(acc, next) + amount >= next.cost;
              const pool = def && willComplete ? memoryUnlockCandidates(acc, def) : [];
              const poured = amount > 0 ? investUnlock(acc, next, amount) : 0;
              if (poured > 0) logPour(next, poured);
              if ((acc.memoryReceipts[next.id]?.sequence ?? 0) !== prevSeq) {
                saveShelfScroll(); this.saveAccount(); render();
                return { poured, awarded: { receipt: { ...acc.memoryReceipts[next.id]! }, pool } };
              }
              if (poured > 0) {
                cachedCensus = null;
                syncLiveInvestment();
              }
              if (syncSave) this.saveAccount();
              return { poured };
            },
          }, acc)) return;
          this.vaultToast(doneToast(u));
        };
        const unlockOutright = (u: Unlockable): boolean => {
          const remBefore = remainingCost(acc, u);
          if (!applyUnlock(acc, u)) return false;
          logPour(u, remBefore);
          saveShelfScroll();
          this.saveAccount();
          render();
          memoryRevealDone(u);
          return true;
        };
        btn.addEventListener('pointerdown', e => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          e.preventDefault();
          if (this.vaultPressCleanup) return; // one press at a time
          const u = findU();
          if (!u) return;
          const pointerId = e.pointerId;
          this.investPointerAt = performance.now();
          this.investPointerDown = true;
          try { btn.setPointerCapture(pointerId); } catch { /* capture is best-effort */ }
          let poured = 0;
          let held = false;
          let holdTimer = 0;
          let pourTimer = 0;
          let settled = false;
          const stopTimers = (): void => {
            if (holdTimer) { window.clearTimeout(holdTimer); holdTimer = 0; }
            if (pourTimer) { window.clearInterval(pourTimer); pourTimer = 0; }
          };
          const finishPress = (): void => {
            stopTimers();
            window.removeEventListener('pointerup', onPointerEnd, true);
            window.removeEventListener('pointercancel', onPointerEnd, true);
            window.removeEventListener('blur', onBlur);
            this.investPointerDown = false;
            this.investPointerAt = performance.now();
            if (this.vaultPressCleanup === abortPress) this.vaultPressCleanup = null;
          };
          const settle = (didPour: boolean, done?: Unlockable): void => {
            if (settled) return;
            settled = true;
            stopTimers();
            if (!didPour && !done) return; // funded Memory overflow can complete without a new payment
            this.saveAccount();
            if (done) {
              saveShelfScroll();
              render();
              memoryRevealDone(done);
            } else {
              syncLiveInvestment();
            }
          };
          const abortPress = (): void => {
            const wasPouring = held && !settled && poured > 0;
            finishPress();
            if (wasPouring) { settled = true; this.saveAccount(); }
          };
          const beginPour = (): void => {
            holdTimer = 0;
            if (!isVaultInteractive()) { finishPress(); return; }
            held = true;
            let rate = INVEST_CFG.baseRate;
            let frac = INVEST_CFG.tapAmount; // the pour opens immediately with the smallest step
            let last = performance.now();
            const stepPour = (dt: number): boolean => {
              if (!isVaultInteractive()) { settle(poured > 0); return true; }
              if (dt > 0) {
                rate = Math.min(INVEST_CFG.maxRate, rate * Math.pow(INVEST_CFG.accel, dt));
                frac += rate * dt;
              }
              const whole = Math.floor(frac);
              if (whole < 1) return false;
              frac -= whole;
              const put = investUnlock(acc, u, whole);
              poured += put;
              logPour(u, put);
              if (completed(u)) { settle(poured > 0, u); return true; }
              if (put < whole || acc.credits <= 0) { settle(poured > 0); return true; } // pool ran dry
              updateFaces(u);
              return false;
            };
            if (stepPour(0)) return;
            pourTimer = window.setInterval(() => {
              const now = performance.now();
              const dt = (now - last) / 1000;
              last = now;
              stepPour(dt);
            }, INVEST_CFG.tickMs);
          };
          const onPointerEnd = (event: PointerEvent): void => {
            if (event.pointerId !== pointerId) return;
            const wasHeld = held;
            finishPress();
            if (!wasHeld) {
              // A cancelled pointer is not a purchase (including pad retirement).
              if (event.type === 'pointercancel' || !isVaultInteractive()) return;
              // THE CLICK: unlock outright when the pool covers it; short,
              // point at the hold lane instead of quietly draining.
              if (!unlockOutright(u)) {
                this.vaultToast(`${remainingCost(acc, u) - acc.credits} short: hold to invest what you carry`);
              }
              return;
            }
            settle(poured > 0);
          };
          const onBlur = (): void => {
            const wasHeld = held;
            finishPress();
            if (wasHeld) settle(poured > 0);
          };
          this.vaultPressCleanup = abortPress;
          holdTimer = window.setTimeout(beginPour, INVEST_CFG.holdDelayMs);
          window.addEventListener('pointerup', onPointerEnd, true);
          window.addEventListener('pointercancel', onPointerEnd, true);
          window.addEventListener('blur', onBlur);
        });
        // KEYBOARD activation (Enter/Space): the same click law — outright
        // when covered — and, holdless by nature, the covered-short press
        // invests EVERYTHING carried (the pour's own terminal state,
        // reached in one deliberate step). Pointer-originated clicks —
        // native mice AND the pad pointer's synthetic trailer — arrive
        // right after a press this driver already handled, and the stamp
        // suppresses them (the old `detail` heuristic misread the pad's
        // detail-0 clicks as keyboard).
        btn.addEventListener('click', () => {
          if (this.investPointerDown || performance.now() - this.investPointerAt < 500) return;
          const u = findU();
          if (!u) return;
          if (unlockOutright(u)) return;
          const put = investUnlock(acc, u, Math.min(acc.credits, remainingCost(acc, u)));
          logPour(u, put);
          if (put > 0) {
            this.saveAccount();
            syncLiveInvestment();
            this.vaultToast(`+${put} invested toward ${u.label}`);
          }
        });
      });
      document.getElementById('acct-close')!.addEventListener('click', () => {
        // THE SEAL LAW: a reckoning visit (opened holding essence) never
        // just closes — the player confirms their allocation, and sealing
        // lets whatever stands unassigned go. A browsing visit closes free.
        if (!reckoning || reckoningSealed) {
          this.accountScreen.classList.add('hidden');
          if (onClose) onClose();
          return;
        }
        const spent = [...visitLog.values()];
        const spentHtml = spent.length
          ? `<div class="seal-list">${spent.map(r =>
              `<div>${r.done ? '✦' : '·'} ${esc(r.label)}: ${r.done ? 'UNLOCKED' : `+${r.put} invested`}</div>`).join('')}</div>`
          : `<div class="seal-list" style="color:var(--text-dim)">Nothing assigned this reckoning.</div>`;
        const loose = acc.credits;
        const modal = document.createElement('div');
        modal.className = 'seal-modal';
        modal.innerHTML = `
          <div class="seal-box">
            <h2>Seal the Reckoning?</h2>
            ${spentHtml}
            ${loose > 0
              ? `<div class="seal-warn"><b>${loose}</b> ${META_CURRENCY_LABEL} remains unassigned
                 and will fade when you depart. Invest it now, or let it pass.</div>`
              : `<div class="seal-ok">Every point assigned. The next run starts clean.</div>`}
            <div class="acct-btns">
              <button id="seal-back" data-front-back>Keep Assigning</button>
              <button id="seal-go" class="danger">${loose > 0 ? 'Let It Pass &amp; Seal' : 'Seal &amp; Continue'}</button>
            </div>
          </div>`;
        this.accountScreen.appendChild(modal);
        modal.querySelector<HTMLElement>('#seal-back')!.addEventListener('click', () => modal.remove());
        modal.querySelector<HTMLElement>('#seal-go')!.addEventListener('click', () => {
          reckoningSealed = true;
          sealReckoning(acc);
          this.saveAccount();
          modal.remove();
          this.accountScreen.classList.add('hidden');
          if (onClose) onClose();
        });
      });
    };
    render();
    this.accountScreen.classList.remove('hidden');
  }

  /** A transient banner over the Vault (an unlock completing mid-pour) —
   *  self-removing; purely celebratory. */
  private vaultToast(msg: string): void {
    const t = document.createElement('div');
    t.className = 'vault-toast';
    t.textContent = msg;
    this.accountScreen.appendChild(t);
    window.setTimeout(() => t.remove(), 2400);
  }

  /** THE VAULT CARD's hover story: the full description the compact card no
   *  longer prints, rebuilt from the live catalog by id (never cached DOM
   *  copy). Serves Available and Owned alike — the meta line carries the
   *  price or the ✓. */
  private unlockTooltip(id: string): TooltipContent | null {
    const acc = this.getAccount();
    // Account pass: the dynamic Fallen-shelf entries live only there.
    const u = allUnlockables(acc).find(x => x.id === id);
    if (!u) return null;
    const owned = isUnlockOwned(acc, u);
    const inv = investedToward(acc, u);
    const req = u.reqLevel ? ` · req account level ${u.reqLevel}` : '';
    const price = u.kind === 'class' && acc.pendingClassUnlocks.has(u.payload.classId) ? 'Ready to unlock'
      : owned ? '✓ owned'
      : inv > 0 ? `${inv}/${u.cost} ${META_CURRENCY_LABEL} invested · ${remainingCost(acc, u)} to go`
      : `${u.cost} ${META_CURRENCY_LABEL}`;
    return {
      title: esc(u.label),
      description: `${esc(u.description)}${this.classRoadsHtml(u)}`,
      meta: `${esc(vaultSectionLabel(u))}${req} · ${esc(price)}`,
      wide: true,
    };
  }

  /** THE ROADS of a class card, spoken plain (the owned card's hover story,
   *  2026-09-11): the hint and every deed that claims the class, met ones
   *  checked with their count — the rumor tooltip's read without the
   *  runes, because a claimed class has no secret left to keep. Empty for
   *  every other kind. */
  private classRoadsHtml(u: Unlockable): string {
    if (u.kind !== 'class' || !(u.reqAnyOf?.length)) return '';
    const acc = this.getAccount();
    const read = classUnlockProgress(acc, u);
    const line = (r: { label: string; frac: number; met: boolean }): string =>
      `<div style="color:${r.met ? 'var(--good, #7fd88f)' : 'var(--text-dim)'}">${r.met ? '✓' : '·'} ${esc(r.label)}${r.met ? '' : ` <span style="opacity:.7">(${Math.round(r.frac * 100)}%)</span>`}</div>`;
    return `${u.payload.hint ? `<div style="margin-top:6px"><i>“${esc(u.payload.hint)}”</i></div>` : ''}`
      + `<div style="margin-top:6px"><b>${read.rows.length > 1 ? 'Complete any one deed:' : 'Discovery deed:'}</b>${read.rows.map(line).join('')}</div>`;
  }

  /** A SEALED card's hover story: the description plus THE ROADS — every
   *  avenue that could open it, met ones checked (gatework, sealedGateLines;
   *  the any-of group prefaced so "one of these" reads at a glance). */
  private sealedUnlockTooltip(id: string): TooltipContent | null {
    const acc = this.getAccount();
    const s = sealedUnlocks(acc).find(x => x.u.id === id);
    if (!s) return null;
    const anyOf = s.lines.filter(l => l.anyOf);
    const allOf = s.lines.filter(l => !l.anyOf);
    const line = (l: { label: string; met: boolean }): string =>
      `<div style="color:${l.met ? 'var(--good, #7fd88f)' : 'var(--text-dim)'}">${l.met ? '✓' : '·'} ${esc(l.label)}</div>`;
    const roads =
      (anyOf.length ? `<div style="margin-top:6px"><b>Opens by ANY of:</b>${anyOf.map(line).join('')}</div>` : '')
      + (allOf.length ? `<div style="margin-top:6px"><b>Also needs:</b>${allOf.map(line).join('')}</div>` : '');
    return {
      title: `🔒 ${esc(s.u.label)}`,
      description: `${esc(s.u.description)}${roads}`,
      meta: `${esc(vaultSectionLabel(s.u))} · sealed · ${s.u.cost} ${META_CURRENCY_LABEL} when open`,
      wide: true,
    };
  }

  /** A shrouded card's hover story shares the card's disclosure rules.
   *  Indexed off the live shrouded list so the DOM never carries the name. */
  private rumorTooltip(index: number): TooltipContent | null {
    const acc = this.getAccount();
    const u = shroudedClassUnlocks(acc)[index];
    if (!u || u.kind !== 'class') return null;
    const read = classRumorRead(acc, u);
    const line = (r: { label: string; frac: number; met: boolean; revealed: boolean }): string => r.revealed
      ? `<div style="color:${r.met ? 'var(--good, #7fd88f)' : 'var(--text-dim)'}">${r.met ? '✓' : '·'} ${esc(r.label)}${r.met ? '' : ` <span style="opacity:.7">(${Math.round(r.frac * 100)}%)</span>`}</div>`
      : `<div class="runescript">· ${esc(r.label)}</div>`;
    return {
      title: `<span class="runescript">${esc(read.title)}</span>`,
      description: `<div class="runescript">${esc(read.body)}</div>`
        + (read.detail ? `<div style="margin-top:6px">${esc(read.detail)}</div>` : '')
        + `<div style="margin-top:6px"><b>${read.rows.length > 1 ? 'Complete any one deed:' : 'Discovery deed:'}</b>${read.rows.map(line).join('')}</div>`,
      meta: `${VAULT_KIND_LABELS.class} · undiscovered`,
      wide: true,
    };
  }

  // --------------------------------------------------------- character sheet

  toggleCharSheet(seatId?: string, mode: InventoryPageRequest = 'toggle'): void {
    const seat = this.couchSeatFor(seatId);
    if (!this.charSheetOpen && this.pageSealed('character', seat)) return;
    this.inventoryPages.request('character', seat.id, mode);
  }

  private charSheetStructKey = '';
  private readSkillMechanic: InspectionReader = (key,source,parent) => {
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
  private skillInspector = new SheetSkillInspector(this.charSheet, () => this.refreshLearnedSkill(), this.readSkillMechanic);

  /** Refresh this card independently of the surrounding sheet on a committed choice or live tick. */
  refreshLearnedSkill(): void {
    if (!this.charSheetOpen || !this.folioDrawn(this.charSheet)) return;
    this.skillInspector.update(this.getWorld(), this.panelSeat(this.charSheet));
  }

  refreshCharSheet(): void {
    if (!this.charSheetOpen || !this.folioDrawn(this.charSheet)) return;
    // A press is in flight inside this panel — rebuilding now would swallow
    // its click (THE PRESS GUARD). Clicks fire after release, so every
    // deliberate refresh (tab flips, toggles) still lands; the timer catches
    // up within half a second.
    if (uiPressHeld(this.charSheet)) return;
    const world = this.getWorld();
    const seat = this.panelSeat(this.charSheet);
    const p = seat.actor;
    const m = seat.meta;

    const attrRows = ATTRIBUTE_IDS.map(id => {
      const total = m.attrs[id] ?? 0;
      const bonus = total - (m.baseAttrs[id] ?? 0);
      return `
      <div class="attr-row" data-tip="attr" data-attr-id="${id}" style="cursor:var(--cursor-help, help)">
        <span class="sheet-attr-total">${inspectionLink('attr/'+id, ATTRIBUTES[id].label)}<span class="val">${total}</span></span>
        ${bonus > 0 ? `<small class="sheet-tree-bonus">(+${bonus} tree)</small>` : ''}
      </div>`;
    }).join('');

    const statValHtml = (id: string): string => {
      const def = STAT_DEFS[id];
      if (!def) return '';
      const resType = SHEET_RES[id];
      const raw = p.sheet.get(id);
      const v = resType ? resistValue(p, resType) : raw;
      let text = def.percent ? `${Math.round(v * 100)}%`
        : def.base === 1 ? `${Math.round(v * 100)}%`     // multiplier-style stats
        : (Math.round(v * 10) / 10).toString();
      if (resType && raw > v + 0.0001) {
        text += ` <span style="color:#8a8678;font-size:10px">(${Math.round(raw * 100)}% raw)</span>`;
      }
      return text;
    };

    // ONE row renderer — the vitals band and every tab row alike (resist
    // rows keep their effective-vs-raw double read wherever they print).
    const statRowHtml = (id: string): string => {
      const def = STAT_DEFS[id];
      if (!def) return '';
      return `<div class="stat-row" data-tip="stat" data-stat-id="${id}" style="cursor:var(--cursor-help, help)"><span>${inspectionLink('stat/'+id,def.label)}</span><span class="val">${statValHtml(id)}</span></div>`;
    };

    // THE STATISTICS TABS (data/sheet.ts — the sheet's organization as
    // data): attributes and the vitals band stay above, always; below, one
    // tab per category. Core rows anchor a tab; the rest surface only as
    // the build touches them, so the sheet reads as the build being played
    // instead of a wall of untouched dials. Generated families and any
    // unseated stat fold in live — nothing invested is ever invisible.
    const tabModels = sheetTabs(id => p.sheet.get(id), this.charShowAll, p.sheet.candidateNonRestingStatIds());
    if (!tabModels.some(t => t.cat === this.charTab)) this.charTab = tabModels[0]?.cat ?? 'offense';
    const active = tabModels.find(t => t.cat === this.charTab);
    // Tab faces stay BARE — the invested count rides the hover title instead
    // of an always-on badge (the clutter-free doctrine: the label is the
    // read, the number is detail for whoever asks).
    const tabStrip = `<div class="book-tabs stat-tabs">${tabModels.map(t =>
      `<button class="book-tab${t.cat === this.charTab ? ' active' : ''}${t.rows.length === 0 ? ' bare' : ''}"
        data-stattab="${t.cat}" title="${esc(t.def.blurb)}${t.invested > 0
          ? `: ${t.invested} invested stat${t.invested === 1 ? '' : 's'} live here` : ''}">${t.def.label}</button>`).join('')}</div>`;
    const tabNotes = !active ? ''
      : (active.rows.length === 0
        ? `<div style="color:#8a8678;font-size:10px;padding:4px 0 2px">Nothing invested here yet;
            gear, passives and Memories that touch these stats will appear as rows.</div>` : '')
      + (!this.charShowAll && active.hidden > 0
        ? `<div style="color:#6a6478;font-size:9px;margin-top:5px">${active.hidden} untouched
            stat${active.hidden === 1 ? '' : 's'} not shown; “show unused” lists the whole shelf.</div>` : '');

    // The vocation TITLE rides the class name once granted — "Warrior, Warbringer".
    const vocTitle = m.vocations
      .map(vid => VOCATIONS[vid])
      .filter((v): v is NonNullable<typeof v> => !!v)
      .map(v => `, <span style="color:${v.color}">${v.name}</span>`)
      .join('');
    const vocPts = m.vocations.length
      ? ` · <span style="color:#e8c860">${m.vocationPoints} vocation</span>` : '';
    // The ANCHORED header: class identity + the (deliberately tiny) starter
    // safety net stay visible however far the sheet scrolls. Negative margins
    // eat the panel padding so the sticky band hugs the panel's top edge.
    // THE STAMPED OPENING (PlayerMeta.opening): the strip names the kit this
    // hero actually WOKE with — a chosen alternate, a Master's gift — never
    // ClassDef.bar, so the ↺ re-kindle offers exactly what reacquireSkill grants.
    const starterChips = m.opening.filter((s): s is string => !!s).map(sid => {
      const def = SKILLS[sid];
      if (!def) return '';
      const carried = m.knownSkills.has(sid) || !!findBagGem(m.items, 'skill', sid);
      return `<span class="sheet-starter" style="color:${carried ? 'var(--inv-muted)' : def.color}"
        title="${def.name}${carried ? ' — carried' : ' — LOST: ↺ re-kindles a granted copy (worthless to salvage or the font)'}">
        ${inspectionLink(skillReferenceKey(sid),def.name)}${carried ? '' : ` <button data-reacquire="${sid}" style="font-size:9px;padding:0 4px" title="re-kindle (granted)">↺</button>`}</span>`;
    }).join('');

    const nextStructKey = `${seat.id}|${m.classDef.id}|${vocTitle}|${p.level}|${starterChips}|${m.passivePoints}|${vocPts}|${attrRows}|${this.charShowAll ? 1 : 0}|${this.charTab}|${tabStrip}|${tabNotes}|${active ? active.rows.join(',') : ''}`;
    let overview = this.charSheet.querySelector<HTMLElement>('[data-sheet-overview]');
    let breakdown = this.charSheet.querySelector<HTMLElement>('[data-sheet-breakdown]');
    if (!overview || !breakdown) {
      this.charSheet.innerHTML = '<div data-frame-content><div data-sheet-overview></div><div data-sheet-skill-slot></div><div data-sheet-breakdown></div></div>';
      overview = this.charSheet.querySelector<HTMLElement>('[data-sheet-overview]')!;
      breakdown = this.charSheet.querySelector<HTMLElement>('[data-sheet-breakdown]')!;
      this.charSheetStructKey = '';
    }
    if (this.charSheetStructKey === nextStructKey) {
      this.skillInspector.update(world, seat);
      for (const row of this.charSheet.querySelectorAll<HTMLElement>('.stat-row[data-stat-id]')) {
        const id = row.dataset.statId!;
        const valEl = row.querySelector<HTMLElement>('.val');
        if (!valEl) continue;
        const nextVal = statValHtml(id);
        if (valEl.innerHTML !== nextVal) {
          valEl.innerHTML = nextVal;
          this.panelHtml.delete(overview.contains(row) ? overview : breakdown);
        }
      }
      return;
    }

    const vitalRows = SHEET_VITALS.map(statRowHtml).join('');
    const statRows = active ? active.rows.map(statRowHtml).join('') : '';
    // Same-scroll restore (the golden rule — a re-render must never yank
    // the sheet mid-read; gear swaps and tab flips land where you were).
    const prevScroll = this.charSheet.scrollTop;
    const classArt = ARTWORK_CATALOGUES.class?.[m.classDef.id];
    const portrait = classArt && artworkUrl(classArt.src);
    const overviewHtml = `
      <div class="sheet-heading">
        ${portrait ? `<img class="sheet-class-art" src="${esc(portrait)}" alt="" draggable="false">` : ''}
        ${this.closeGlyphHtml()}<h2><span data-tip="class">${m.classDef.name}</span>${vocTitle} <small>Level ${p.level}</small></h2>
        <div class="sheet-starters">Starting arts · ${starterChips}</div>
      </div>
      <h3 class="folio-section-title">Attributes</h3>
      <div class="sheet-attributes">${attrRows}</div>
      <div class="sheet-point-note"><b>${m.passivePoints} passive</b>${vocPts} points available · Allocate in Passives</div>
      <h3 class="folio-section-title sheet-stat-heading">Statistics
        <label style="font-weight:normal;font-size:10px;color:#8a8678;cursor:var(--cursor-point, pointer)"
          title="List every stat this tab organizes, invested or not; generated families still surface only once touched">
          <input type="checkbox" data-statshowall${this.charShowAll ? ' checked' : ''}
            style="width:10px;height:10px;margin:0 3px 0 0;vertical-align:-1px;accent-color:var(--gold)">show unused</label></h3>
      <div class="sheet-vitals">${vitalRows}</div>`;
    const breakdownHtml = `
      ${tabStrip}
      <div class="sheet-tab-description">${esc(active?.def.blurb ?? '')}</div>
      <div class="sheet-stat-list">${statRows}</div>${tabNotes}
      <div style="margin-top:8px;color:#8a8678;font-size:10px">
        Tag-scaled stats (damage, speed) shown without art context; each art
        applies its own tags, level, and inscriptions on use.
      </div>`;
    this.charSheetStructKey = nextStructKey;
    const overviewChanged = this.setPanelHtml(overview, overviewHtml);
    const breakdownChanged = this.setPanelHtml(breakdown, breakdownHtml);
    this.skillInspector.update(world, seat);
    if (!overviewChanged && !breakdownChanged) return;
    decorateInventoryPanel(this.charSheet);
    this.charSheet.scrollTop = prevScroll;
    if (overviewChanged) overview.querySelectorAll<HTMLButtonElement>('button[data-reacquire]').forEach(btn =>
      btn.addEventListener('click', () => {
        const contact = btn.getBoundingClientRect(), prior = world.lastRekindle?.get(seat);
        world.requestMeta({ t: 'reacquireSkill', skillId: btn.dataset.reacquire! });
        this.refreshCharSheet();
        const cue = world.lastRekindle?.get(seat);
        if (cue && cue !== prior) this.homecomingMotion.rekindle(cue, this.charSheet, contact, () =>
          this.charSheetOpen && this.folioDrawn(this.charSheet) && this.getWorld() === world &&
          this.panelSeat(this.charSheet) === seat && world.lastRekindle.get(seat) === cue);
      }));
    if (breakdownChanged) breakdown.querySelectorAll<HTMLButtonElement>('button[data-stattab]').forEach(btn =>
      btn.addEventListener('click', () => {
        this.charTab = btn.dataset.stattab!;
        this.refreshCharSheet();
      }));
    if (overviewChanged) overview.querySelector<HTMLInputElement>('input[data-statshowall]')?.addEventListener('change', e => {
      this.charShowAll = (e.target as HTMLInputElement).checked;
      this.refreshCharSheet();
    });
  }

  // --------------------------------------------------------------- inventory

  /** Rarity chip for a gem instance (the book + the inventory tabs share it). */
  private rarityTagHtml(inst: SkillInstance): string {
    const r = SKILL_RARITIES[inst.rarity ?? 'common'];
    return `<span style="color:${r.color};font-size:10px;font-weight:bold">${r.label}</span>`;
  }

  /** Seals govern opening only. A visible page can always be closed. */
  private pageSealed(id: string, _seat: Seat): boolean {
    return this.menuBar.showSeal(id);
  }

  toggleInventory(seatId?: string): void {
    const seat = this.couchSeatFor(seatId);
    if (this.inventoryPages.isIndependent('passives', seat.id)) {
      if (this.openInventory(seat.id)) this.closeTree();
      return;
    }
    if (this.inventoryOpen && this.panelSeat(this.inventory) === seat) this.closeInventory();
    else this.openInventory(seat.id);
  }

  /** Every page request and the inventory toggle enter through this gate. */
  private openInventory(seatId: string, deferSyncToCaller = false): boolean {
    const seat = this.couchSeatFor(seatId);
    if (this.pageSealed('inventory', seat)) return false;
    if (this.inventoryOpen && this.panelSeat(this.inventory) === seat) return true;
    if (this.inventoryOpen) this.closeInventory(); // release the old owner's folio before reusing roots
    this.ownPanel(this.inventory, seat);
    this.inventoryOpen = true;
    this.inventory.classList.remove('hidden');
    this.inventoryEntrance.open(this.inventory);
    if (seat.meta.items.some(i => i.gem?.kind === 'skill')) {
      prewarmSkillShowcases();
    }
    if (!deferSyncToCaller) {
      this.inventoryPages.sync();
      this.folio.sync();
      this.refreshInventory();
      if (this.treeOpen) this.refreshTree();
      this.refreshCharSheet();
      this.folioStrip.update();
    }
    return true;
  }

  /** Parent close suspends the complete workspace; it never detaches pages. */
  private closeInventory(): void {
    if (!this.inventoryOpen) return;
    this.inventoryOpen = false;
    this.invMountedDom?.search.reset();
    this.invMountedDom?.search.collapse();
    this.inventoryEntrance.close();
    this.inventory.classList.add('hidden');
    this.endLockHold();
    dndCancel(); hideTooltip();
    this.syncInventoryPages();
    this.folio.sync();
    this.folioStrip.update();
  }


  /** Drawn window and registered page bounds for speech-bubble avoidance. */
  obstructionRects(): { x: number; y: number; w: number; h: number }[] {
    const fixed = this.fixedObstructionEls ??= [
      this.charSheet, this.inventory,
      this.worldMap, this.vendorMenu, this.salvageMenu, this.fontMenu,
      this.recallMenu, this.oracleMenu, this.bestiaryMenu, this.boroughMenu,
      this.bountyMenu, this.caravanMenu, this.sailMenu, this.holdMenu, this.mercMenu,
      this.vocationMenu, this.escapeMenu,
    ];
    const trayUp = this.menuBar.isTrayOpen();
    let fixedMask = trayUp ? 1 : 0;
    for (let i = 0; i < fixed.length; i++) {
      const el = fixed[i];
      if (el && !el.classList.contains('hidden') && !el.classList.contains(FOLIO_SHELVED_CLASS)) {
        fixedMask |= (1 << (i + 1));
      }
    }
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
      if (!el || el.classList.contains('hidden')) return;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return; // closed panes measure zero
      out.push({ x: r.left, y: r.top, w: r.width, h: r.height });
    };
    if (trayUp) { const tray = this.menuBar.trayRect(); if (tray) out.push(tray); }
    for (let i = 0; i < fixed.length; i++) {
      if (i === 2) {
        for (let p = 0; p < pages.length; p++) add(pages[p].el);
      }
      add(fixed[i]);
    }
    if (fixed.length <= 2) {
      for (let p = 0; p < pages.length; p++) add(pages[p].el);
    }
    this.obstrCacheKey = key;
    this.cachedObstructions = out;
    return out;
  }

  /** An item anywhere on a LOCAL seat — bag or doll (tooltips serve both).
   *  Seat-explicit for the couch lens; item uids are globally unique, so a
   *  wrong-seat miss is a null, never a mistaken identity. */
  private findItem(uid: number, seat: Seat = this.getWorld().localSeat): ItemInstance | undefined {
    const m = seat.meta;
    // ONE address space: bag, doll and every side board (findCarried) …
    const carried = findCarried(m, uid);
    if (carried) return carried.item;
    // The counters' shelves: shelf gear (Memory pouches included) carries
    // the same rich tooltip (and the on-swap comparison against what you
    // wear) BEFORE you buy it — every counter's stock, one law.
    const w = this.getWorld();
    const stocks = [w.vendorStock, w.chandlerStock, w.descentStock];
    for (let s = 0; s < stocks.length; s++) {
      const arr = stocks[s];
      for (let i = 0; i < arr.length; i++) {
        const e = arr[i];
        if (e.kind === 'item' && e.item.uid === uid) return e.item;
      }
    }
    return undefined;
  }

  /** The candidate slots an UNWORN item could swap into that hold something
   *  today — the comparison targets. Worn items (and empty targets) compare
   *  against nothing: the plain card already reads as the whole story. */
  private compareTargets(item: ItemInstance, seat: Seat = this.getWorld().localSeat): { label: string; worn: ItemInstance }[] {
    const m = seat.meta;
    if (Object.values(m.equipped).some(i => i?.uid === item.uid)) return [];
    const base = ITEM_BASES[item.baseId];
    if (!base) return [];
    return slotsForCategory(base.category)
      .filter(s => m.equipped[s.id])
      .map(s => ({ label: s.label, worn: m.equipped[s.id]! }));
  }

  /** EXTENDED-HOVER comparison block: the hovered piece vs whatever fills
   *  each slot it could take (both rings, when both are worn). Rows derive
   *  from compareItemMods — the stat sheet's own folding — never from
   *  re-parsing tooltip text. */
  private compareHtml(item: ItemInstance, seat: Seat = this.getWorld().localSeat): string | null {
    const targets = this.compareTargets(item, seat);
    if (!targets.length) return null;
    const row = (r: ModCompareRow): string => {
      switch (r.kind) {
        case 'gain': return `<div style="color:#7ec8a0;font-size:10px">+ ${r.text}</div>`;
        case 'loss': return `<div style="color:#d05050;font-size:10px">− ${r.text}</div>`;
        case 'same': return `<div style="color:#7a7688;font-size:10px">= ${r.text}</div>`;
        case 'delta': {
          const up = (r.delta ?? 0) > 0;
          return `<div style="color:${up ? '#a8d8b8' : '#d8a8a8'};font-size:10px">${r.text}
            <span style="color:${up ? '#7ec8a0' : '#d05050'};font-size:9px;font-weight:bold">${esc(r.deltaText ?? '')}</span></div>`;
        }
      }
    };
    const sections = targets.map(t => {
      const rows = compareItemMods(item, t.worn, itemModifierText);
      return `<div style="color:#9a94a8;font-size:10px;margin-top:4px">vs ${esc(t.label)}:
          <span style="color:${ITEM_RARITIES[t.worn.rarity].color}">${esc(t.worn.name)}</span></div>
        ${rows.map(row).join('') || '<div style="color:#7a7688;font-size:10px">grants exactly the same lines</div>'}`;
    }).join('');
    return `<div style="border-top:1px dashed #4a4458;margin-top:6px;padding-top:3px">
      <div style="color:#c8a84b;font-size:9px;letter-spacing:1.2px">ON SWAP
        <span style="color:#6a6478;letter-spacing:0"> · green gained · red lost · = unchanged</span></div>
      ${sections}</div>`;
  }

  /** Rich item card — every line derives live from the instance's rolls, so
   *  a data retune re-prices the tooltip the same instant it re-prices play.
   *  Full tooltipDetail includes the ON-SWAP comparison from the first frame.
   *  `salv` (the armed salvage lane, passed by the INVENTORY binder only):
   *  the hover overlay leads with what the hammer would pay — or the wheel,
   *  on the sell lane — or why the tool refuses (locked / worn). The
   *  keeper's-mark line shows in EVERY mode. */
  private itemTipCache = new Map<string, { item: ItemInstance; tip: TooltipContent | null }>();

  private itemTooltip(uid: number, extended?: boolean, seat: Seat = this.getWorld().localSeat, salv: 'break' | 'sell' | null = null, resolved?: ItemInstance): TooltipContent | null {
    const item = resolved
      ?? this.fastBagItem(seat.meta, uid)
      ?? this.findItem(uid, seat)
      ?? this.getWorld().bountyRewards.find(r => r.item.uid === uid)?.item
      ?? this.getWorld().bountyReceipt?.items.find(r => r.uid === uid)?.item
      ?? (seat === this.getWorld().localSeat && !this.getWorld().clientActionHook
        ? this.getWorld().account.reliquary.items.find(i => i.uid === uid) ?? seat.meta.stash?.items.find(i => i.uid === uid) : undefined);
    if (!item) return null;
    const world = this.getWorld();
    const hero = world.seatHero(seat);
    const st = this.getSettings();
    const inBag = seat.meta.items.includes(item);
    const isWorn = !inBag && Object.values(seat.meta.equipped).includes(item);
    const seatNote = !item.gem && !item.mem ? this.containerPane.tooltipNote(item) : null;
    const wornSig = !item.gem && !item.mem && extended
      ? Object.entries(seat.meta.equipped).map(([k, v]) => `${k}:${v?.uid ?? 0}`).join(',')
      : '';
    const gemSig = item.gem
      ? (item.gem.kind === 'support'
        ? `sup:${SUPPORTS[item.gem.supportId] ? this.supportCutKey(SUPPORTS[item.gem.supportId], item.gem.rolled) : item.gem.supportId}:${item.gem.level}:${this.artsLoadoutStamp(world, seat)}`
        : `s:${item.gem.skillId}:${item.gem.level}:${item.gem.rarity}:${empowermentRank(item.gem)}:${item.gem.sockets.map(s => s ? `${s.supportId}@${s.level}` : '').join(',')}`)
      : item.mem
        ? `m:${item.mem.length}`
        : `e:${item.rarity}:${item.craftedSockets ?? 0}:${item.sockets?.join(',') ?? ''}:${item.affixes.length}:${seatNote?.text ?? ''}:${wornSig}`;
    const attrsSig = ATTRIBUTE_IDS.map(a => seat.meta.attrs[a] ?? 0).join(':');
    const cacheKey = `${seat.id}|${item.uid}|${item.locked ? 1 : 0}|${inBag ? 1 : isWorn ? 2 : 0}|${salv ?? ''}|${extended ? 1 : 0}|${hero.level}:${hero.sheet.revision}|${attrsSig}|${this.lockGestureText()}|${st.tooltipDetail}|${gemSig}`;
    const cached = this.itemTipCache.get(cacheKey);
    if (cached && cached.item === item) return cached.tip;
    const tip = this.buildItemTooltipUncached(item, extended, seat, salv);
    if (this.itemTipCache.size >= 192) {
      this.itemTipCache.delete(this.itemTipCache.keys().next().value!);
    }
    this.itemTipCache.set(cacheKey, { item, tip });
    return tip;
  }

  private buildItemTooltipUncached(item: ItemInstance, extended: boolean | undefined, seat: Seat, salv: 'break' | 'sell' | null): TooltipContent | null {
    // THE RESIDENCE (M1): a gem wrapper's card speaks the gem, not the steel.
    if (item.gem) return this.gemItemTooltip(item, seat, salv);
    // THE STONE (M2): the pouch's card speaks the composition.
    if (item.mem) return this.memTooltip(item, salv);
    const d = describeItem(item, inspectedItemModifier, true);
    const lines: string[] = [`<div style="color:#9a94a8;font-size:10px">${esc(d.baseLine)}</div>`];
    // THE CONTAINER FABRIC: a piece some side board takes says where it
    // stands and whether it speaks (seated = live; in the pack = silent).
    const seatNote = this.containerPane.tooltipNote(item);
    if (seatNote) lines.push(`<div style="color:${esc(seatNote.color)};font-size:10px">${esc(seatNote.text)}</div>`);
    if (item.questId) {
      const prompt = this.getWorld().questDefOf(item.questId)?.turnIn?.prompt;
      lines.unshift(`<div style="color:#e8c87a">${esc(prompt ?? 'Return this item to its quest giver.')}</div>`);
      // Even with the salvage tool armed, quest items are never for sale.
      salv = null;
    }
    if (item.locked) {
      lines.unshift(`<div style="color:#c8a84b">🔒 Locked — it stays: no salvage, no drop, no sort (${esc(this.lockGestureText())} to unlock)</div>`);
    } else if (salv && item.relicKey && !this.getWorld().canRetireRelics(seat)) {
      lines.unshift('<div>Account Relics can be sold or salvaged in your own hosted journey.</div>');
    } else if (salv) {
      const breakLine = this.fastBagItem(seat.meta, item.uid) !== undefined
        ? `<div style="color:#e8c87a;font-weight:bold">${salv === 'sell'
          ? `⚙ Click to sell for ${this.essCostText(sellItemYield(item))}`
          : `⚒ Click to break into ${this.essCostText(salvageItemYield(item))}`}</div>`
        : Object.values(seat.meta.equipped).some(i => i?.uid === item.uid)
          ? `<div style="color:#8a8678">${salv === 'sell'
            ? '⚙ Worn — take it off before the wheel can touch it'
            : '⚒ Worn — take it off before the hammer can touch it'}</div>`
          : ''; // a counter's ware — neither tool has a claim on it
      if (breakLine) lines.unshift(breakLine);
    }
    // Item-own defenses; locally-augmented values tint affix-blue (the same
    // "modified" language PoE speaks — base-white vs touched-blue).
    for (const s of d.defense) lines.push(`<div class="tt-mod-row" style="color:${s.augmented ? '#8fa3e8' : '#e0d8c8'}">${s.text}</div>`);
    for (const s of d.implicit) lines.push(`<div class="tt-mod-row" style="color:#b8a8e0">${s}</div>`);
    for (const a of d.affix) {
      const isExalt = a.tag.startsWith('EXALT');
      const isSealed = a.tag.startsWith('SEALED');
      const isExq = !isExalt && a.tag.startsWith('EX');
      const isCraft = a.tag.startsWith('CRAFT');
      const lineCol = isExalt ? '#f2c67d' : isSealed ? '#c8b89a' : isCraft ? '#b8d4e8' : '#8fa3e8';
      const tagCol = isExalt ? '#e69cff' : isSealed ? '#b89c6f' : isExq ? '#7ab4ff' : isCraft ? '#d4b475' : '#5a5668';
      const tagRule = isExalt ? 'rule/exaltedAffix'
        : isSealed ? 'rule/sealedAffix'
        : isExq ? 'rule/exquisiteAffix'
        : isCraft ? 'rule/craftedAffix' : '';
      const tagHtml = tagRule ? inspectionLink(tagRule, a.tag) : esc(a.tag);
      lines.push(`<div class="tt-mod-row" style="color:${lineCol}">${a.text}
        <span style="color:${tagCol};font-size:9px;font-weight:bold">${tagHtml}</span></div>`);
    }
    for (const s of d.unique) lines.push(`<div class="tt-mod-row" style="color:#e8a878">${s}</div>`);
    if (d.sockets) {
      for (const s of d.sockets) {
        lines.push(`<div><span style="color:${esc(s.color)}">${esc(s.glyph)}</span>
          <span style="color:#9a94a8;font-size:10px">${s.line}</span></div>`);
      }
    }
    if (d.epitaph) {
      lines.push(`<div style="color:#ffd700;font-weight:bold;margin-top:4px;letter-spacing:1px">✦ ${esc(d.epitaph.name)}</div>`);
      for (const s of d.epitaph.lines) lines.push(`<div style="color:#ffe9a8">${s}</div>`);
      if (d.epitaph.flavor) lines.push(`<div style="color:#8a7a5a;font-style:italic">${esc(d.epitaph.flavor)}</div>`);
    }
    if (d.flavor) lines.push(`<div style="color:#8a7a5a;font-style:italic;margin-top:4px">${esc(d.flavor)}</div>`);
    // Full tooltipDetail includes the comparison immediately; the compact
    // card points to the preference without promising a timed expansion.
    let compareHint = '';
    if (extended) {
      const cmp = this.compareHtml(item, seat);
      if (cmp) lines.push(cmp);
    } else if (this.compareTargets(item, seat).length) {
      compareHint = ' · <span style="color:#c8a84b">full comparison in Options</span>';
    }
    // THE LEVEL LINE (her ask 2026-09-05): the requirement wears the attribute
    // requirements' own two colours — green met, RED unmet with the hero's
    // level beside it — so a refused equip explains itself before the press
    // (the engine's equipItem gate reads the same itemLevelReq).
    const req = itemLevelReq(item);
    const heroLevel = this.getWorld().seatHero(seat).level;
    const reqHtml = heroLevel >= req
      ? `<span style="color:#6fc06f">Requires Level ${req}</span>`
      : `<span style="color:#d05050">Requires Level ${req} — you are ${heroLevel}</span>`;
    return {
      title: `<span style="color:${esc(d.color)}">${d.epitaph ? `${esc(d.epitaph.name)}: ` : ''}${esc(d.title)}</span>`,
      description: lines.join(''),
      meta: `${reqHtml} · ${esc(ITEM_RARITIES[item.rarity].label)}${compareHint}`,
    };
  }

  /** THE POUCH CARD (skill-items M2/M3, §3b): precision only — kind, total,
   *  the composition's top groups, newest marked; the gesture hints. Serves
   *  both pouch kinds off MEMORY_KINDS (the Preformed card names its facet
   *  law — skills only, the choice interposes at the recall). */
  private memTooltip(item: ItemInstance, salv: 'break' | 'sell' | null = null): TooltipContent | null {
    const units = item.mem!;
    const kind = memoryKindOf(item) ?? 'rough';
    const k = MEMORY_KINDS[kind];
    const groups = memoryGroups(units);
    const dropperName = (d: string): string =>
      memoryProvenanceLabel(d, MONSTERS[d]?.name);
    const lines: string[] = [];
    if (item.locked) {
      lines.push(`<div style="color:#c8a84b">🔒 Locked — it stays: no salvage, no drop, no sort (${this.lockGestureText()} to unlock)</div>`);
    }
    lines.push(`<div data-memory-purpose style="color:#d8cce8;font-size:11px;line-height:1.5;margin:4px 0">${esc(k.recallDescription)}</div>`);
    lines.push(`<div style="color:#9a94a8;font-size:10px">${esc(k.rewardLabel)} · <span style="color:${k.color}">×${units.length} held</span></div>`);
    const top = groups.slice(0, MEMORY_CFG.tooltipGroups);
    for (const g of top) {
      // THE PROMISE reads on the card: a pinned group names the gem it is
      // sealed to (the boss's specific spoil, arriving as a stone).
      const pinDef = g.pin ? (g.pin.k === 'skill' ? SKILLS[g.pin.id] : SUPPORTS[g.pin.id]) : undefined;
      const pinNote = g.pin
        ? ` <span style="color:${pinDef?.color ?? '#c8a84b'}">— ${MEMORY_CFG.strings.pinned} ${esc(pinDef?.name ?? g.pin.id)}</span>`
        : '';
      lines.push(`<div style="color:#c8bce0;font-size:10px">×${g.count} — ${esc(dropperName(g.d))}${pinNote}</div>`);
    }
    if (groups.length > top.length) {
      const rest = groups.length - top.length;
      lines.push(`<div style="color:#5a5668;font-size:10px">…and ${rest} other ${rest === 1 ? 'kind' : 'kinds'}</div>`);
    }
    lines.push(`<div style="color:#8a8678;font-size:10px">newest: ${esc(dropperName(units[units.length - 1].d))}</div>`);
    // THE COUNTER'S BUY-BACK: under the armed wheel the card prices the
    // WHOLE stack (the engine's own sellMemoryYield) and says whether the
    // sale prompt stands between the click and the sale; the bench's hammer
    // says plainly that it has no use for potential.
    if (!item.locked && salv === 'sell') {
      const pay = sellMemoryYield(kind, units.length);
      lines.unshift(`<div style="color:#e8c87a;font-weight:bold">⚙ Click to sell the whole stack (×${units.length}) for ${this.essCostText(pay)}${this.memorySalePromptDue(item) ? ' — a prompt confirms first' : ''}</div>`);
    } else if (!item.locked && salv === 'break') {
      lines.unshift('<div style="color:#8a8678">⚒ The bench has no use for memories — recall them, or sell the stack at a scrap counter</div>');
    }
    lines.push(`<div style="color:#c8a84b;font-size:10px;margin-top:3px">right-click (or double-click) opens the Recall · ${esc(this.lockGestureText())} locks it · shift-click drops the stack whole</div>`);
    return {
      title: `<span style="color:${esc(k.color)}">${esc(k.name)}</span>`,
      description: lines.join(''),
      meta: `×${units.length} · each unit sealed at its drop`,
    };
  }

  private resolveVendorWare(key: string): { vendor: VendorDef; entry: VendorEntry } | null {
    const colon = key.indexOf(':');
    if (colon < 0) return null;
    const vid = key.slice(0, colon);
    const v = VENDORS.find(x => x.id === vid);
    if (!v) return null;
    const e = v.stock(this.getWorld())[Number(key.slice(colon + 1))];
    return e ? { vendor: v, entry: e } : null;
  }

  /** THE COUNTER FOOTER (2026-09-11, her report — gear and pouches spoke no
   *  cost, only the gem card did): the tail EVERY ware's card ends on, gem
   *  card and item card alike — the reserve state, the entry lock, then
   *  "click to buy — price" (red-noted when the seat at the counter cannot
   *  pay). One helper, so a price reads the same words on every tile of
   *  the glass. Keyed "<vendorId>:<stockIdx>", resolved off the LIVE stock. */
  private vendorWareFooter(key: string): string[] {
    const found = this.resolveVendorWare(key);
    if (!found) return [];
    const { vendor: v, entry: e } = found;
    const world = this.getWorld();
    const price = v.priceOf(world, e);
    const seat = this.panelSeat(this.vendorMenu);
    const priceHtml = (price.essences ?? []).map(c => this.essCostText(c)).join(' + ');
    const afford = (price.essences ?? []).every(c => world.canAffordEssence(seat, c));
    const heldRow = v.holds?.locks ? world.vendorEntryHold(world.vendorHoldKey(v), e) : undefined;
    const entryLock = v.entryLock?.(world, e) ?? null;
    const lines: string[] = [];
    if (heldRow) {
      lines.push(`<div style="color:#7fe0d8;font-size:10px">${heldRow.commission ? "the standing order's find — reserved for you" : 'reserved — rides every restock until bought or released'}</div>`);
    }
    if (entryLock) lines.push(`<div style="color:#8a8678;font-size:10px">🔒 ${esc(entryLock)}</div>`);
    lines.push(`<div style="color:#e8c87a;font-size:10px;margin-top:3px">click to buy — ${priceHtml}${afford ? '' : '<span style="color:#d05050"> · not enough essence</span>'}</div>`);
    return lines;
  }

  /** THE COUNTER'S ITEM CARD: the ordinary item card (the steel, or the
   *  pouch's composition) ending on THE COUNTER FOOTER when the tile names
   *  its ware (data-vware); a card for anything else is the plain card. */
  private vendorWareTooltip(uid: number, extended: boolean | undefined, wareKey: string | undefined): TooltipContent | null {
    const resolved = wareKey ? this.resolveVendorWare(wareKey) : null;
    const stockItem = resolved?.entry.kind === 'item' && resolved.entry.item.uid === uid ? resolved.entry.item : undefined;
    const tip = this.itemTooltip(uid, extended, this.panelSeat(this.vendorMenu), null, stockItem);
    if (!tip || !wareKey) return tip;
    return { ...tip, description: tip.description + this.vendorWareFooter(wareKey).join('') };
  }

  /** THE COUNTER GEM CARD (skill-items M3 — the one shelf's 1×1 gem tiles):
   *  the LIVE stock entry's card, resolved by "<vendorId>:<idx>" at hover
   *  time — kind label per walk-1, rarity/level/tags, the price, and the
   *  reserve/lock state. The glass tile is too small to speak; this card
   *  is its voice (the old gem-tab list rows retired with the fold). */
  private vendorGemTooltip(key: string, extended = false): TooltipContent | null {
    const found = this.resolveVendorWare(key);
    if (!found || found.entry.kind === 'item') return null;
    const e = found.entry;
    const world = this.getWorld();
    const buyer = this.panelSeat(this.vendorMenu);
    const overview = this.gemOverviewTooltip(e.kind, e.kind === 'skill' ? e.inst.def.id : e.gem.def.id, buyer);
    if (!overview) return null;
    const lines: string[] = [];
    let wide = false;
    if (e.kind === 'skill') {
      const r = SKILL_RARITIES[e.inst.rarity ?? 'common'];
      lines.push(`<div style="color:#9a94a8;font-size:10px">Art Memory · <span style="color:${esc(r.color)}">${esc(r.label)}</span> · Lv ${e.inst.level} · ${e.inst.sockets.length} inscription slot${e.inst.sockets.length === 1 ? '' : 's'}</div>`);
      lines.push(overview.description);
      const preview = previewSkill(buyer.actor, e.inst);
      lines.push(this.previewRowsHtml(preview.rows, extended));
      const socketedHtml = this.staticInscriptionsHtml(e.inst.sockets, true);
      if (socketedHtml) lines.push(socketedHtml);
      wide = !!socketedHtml || (extended && preview.hasDetail);
      // THE BUYER'S READ (2026-09-11, her ask): the attribute gates the
      // counter glass kept quiet — judged against the seat AT the counter
      // (the couch lens), in the bag card's own colours, with the engine's
      // one shortfall line when the build falls short. A player knows
      // whether the gem will cast BEFORE the essence changes hands.
      const issue = world.attributeIssue(e.inst.def.id, buyer);
      if (issue) {
        const why = attributeRequirementText(e.inst.def.requirements, issue.missing);
        lines.push(`<div style="color:#ffad97;font-size:11px">${esc(why)} You can still buy this Art and learn it later.</div>`);
      }
    } else {
      lines.push(`<div style="color:#9a94a8;font-size:10px">Inscription Memory · Lv ${e.gem.level}</div>`);
      lines.push(overview.description);
      lines.push(supportRollHtml(e.gem.def,e.gem.rolled));
      lines.push(this.cachedSupportCompatibilityHtml(world, buyer, e.gem));
    }
    lines.push(...this.vendorWareFooter(key));
    const name = e.kind === 'skill' ? skillInstanceName(e.inst) : e.gem.def.name;
    const col = e.kind === 'skill' ? SKILL_RARITIES[e.inst.rarity ?? 'common'].color : e.gem.def.color;
    return {
      title: `<span style="color:${esc(col)}">${esc(name)}</span>`,
      description: lines.join(''),
      meta: e.kind === 'skill'
        ? inspectionLink(skillReferenceKey(e.inst.def.id), 'Art reference')
        : inspectionLink(supportReferenceKey(e.gem.def.id), 'Inscription reference'),
      wide,
    };
  }

  /** Definition-level card shared by shelf gems and commission choices. Reads
   *  the catalog directly: browsing never requires owning/learning the gem,
   *  and an unfilled order never pretends to have a rolled level or sockets. */
  private gemOverviewTooltip(kind: string | undefined, id: string | undefined, seat: Seat): TooltipContent | null {
    if (!id) return null;
    const skill = kind === 'skill' ? SKILLS[id] : undefined;
    const def = skill ?? (kind === 'support' ? SUPPORTS[id] : undefined);
    if (!def) return null;
    return {
      title: `<span style="color:${esc(def.color)}">${esc(def.name)}</span>`,
      description: `<div>${skill ? linkedDescription(skill.description,skillMechanics(skill)) : supportDescription(SUPPORTS[id])}</div>` + (skill
        ? `<div style="color:#8a8678;font-size:10px">${skill.tags.map(esc).join(' · ')}</div>${this.requirementsLine(skill, seat)}` : ''),
      meta: skill ? inspectionLink(skillReferenceKey(skill.id), 'Art Memory') : inspectionLink(supportReferenceKey(def.id), 'Inscription Memory'),
    };
  }

  /** "Requires: STR 10, INT 8" — each attribute gate coloured by whether
   *  THIS seat's build clears it (green met, red short; 'none' when the
   *  skill asks nothing). The ONE requirements line the bag card and the
   *  counter glass share, so a gem reads the same before and after it is
   *  bought. The verdict itself is the engine's (World.reqShortfall); this
   *  only colours the gates. */
  private requirementsLine(def: SkillDef, seat: Seat): string {
    const m = seat.meta;
    const reqText = def.requirements
      ? Object.entries(def.requirements).map(([a, n]) => {
          const met = (m.attrs[a as AttributeId] ?? 0) >= (n ?? 0);
          return `<span style="color:${met ? '#6fc06f' : '#d05050'}">${inspectionLink('attr/'+a,ATTRIBUTES[a as AttributeId].short)} ${n}</span>`;
        }).join(', ')
      : 'none';
    return `<div style="color:#9a94a8;font-size:10px">Requires: ${reqText}</div>`;
  }

  /** THE MEMORY CARD (skill-items M1): the gem wrapper's tooltip — kind
   *  label per walk-1 ("Skill Memory"/"Support Memory"), the gem's own
   *  rarity/level/sockets/requirements, the armed salvage lane's price, and
   *  the gesture hints. Every line derives live from the payload + defs. */
  private gemItemTooltip(item: ItemInstance, seat: Seat, salv: 'break' | 'sell' | null): TooltipContent | null {
    const world = this.getWorld();
    const m = seat.meta;
    const lines: string[] = [];
    const inBag = this.fastBagItem(m, item.uid) !== undefined;
    if (item.locked) {
      lines.push(`<div style="color:#c8a84b">🔒 Locked — it stays: no salvage, no drop, no sort (${this.lockGestureText()} to unlock)</div>`);
    }
    const sp = skillGemPayloadOf(item);
    if (sp) {
      const def = SKILLS[sp.skillId];
      if (!def) return null;
      const r = SKILL_RARITIES[sp.rarity];
      if (!item.locked && salv && inBag) {
        const inst = skillOfGemItem(item);
        const y = inst ? (salv === 'sell' ? sellSkillYield(inst) : salvageSkillYield(inst)) : null;
        lines.unshift(`<div style="color:#e8c87a;font-weight:bold">${salv === 'sell' ? '⚙' : '⚒'} ${y
          ? `Click to ${salv === 'sell' ? 'sell for' : 'break into'} ${this.essCostText(y)}`
          : `the granted spark ${salv === 'sell' ? 'sells for' : 'breaks into'} NOTHING — a click still deletes it`}</div>`);
      }
      // THE SKILL SHOWCASE (src/showcase/host.ts), seated here for now: this gem
      // as it would cast, at its own level with its own supports.
      lines.push(skillShowcaseMarkup({ skillId: sp.skillId, level: sp.level,
        supports: sp.sockets.flatMap(s => s ? [{ id: s.supportId, level: s.level }] : []) }, { width: 258 }));
      lines.push(`<div style="color:#9a94a8;font-size:10px">Art Memory · <span style="color:${esc(r.color)};font-weight:bold">${esc(r.label)}</span> · ${sp.sockets.length} inscription slot${sp.sockets.length === 1 ? '' : 's'}${sp.granted ? ' · <span style="color:#8a8678">granted</span>' : ''}</div>`);
      lines.push(`<div style="color:#8a8678;font-size:10px">${def.tags.map(esc).join(' · ')}</div>`);
      lines.push(`<div>${linkedDescription(def.description,skillMechanics(def))}</div>`);
      if (empowermentRank(sp)) lines.push(`<div style="color:#e8b878">${empowermentPoints(sp)} passive-only point${empowermentPoints(sp) === 1 ? '' : 's'} from empowerment${hasEmpowermentPassive(def) ? '' : ' · banked until this art has a passive slot'}</div>`);
      const socketedHtml = this.staticInscriptionsHtml(sp.sockets, true);
      if (socketedHtml) lines.push(socketedHtml);
      lines.push(this.requirementsLine(def, seat));
      if (inBag && !salv) {
        // THE ONE-COPY LAW: a copy of a known skill reads the same gesture
        // as any other tile — the drop swaps the knownCopy out to the bag
        // (shown by the seat lighting and the landing, never told here).
        lines.push('<div style="color:#c8a84b;font-size:10px;margin-top:3px">drag onto a rack seat (ARTS flap) to learn · right-click or double-click = first free seat</div>');
      }
      return {
        title: `<span style="color:${esc(r.color)}">${esc(skillInstanceName({ def, ...sp }))}</span> <span style="color:#ffd700;font-size:11px">Lv ${sp.level}</span>`,
        description: lines.join(''),
        meta: `${inspectionLink(skillReferenceKey(def.id), 'Art Memory')} · ${esc(r.label)}`,
        wide: !!socketedHtml,
      };
    }
    const gp = supportGemPayloadOf(item);
    if (!gp) return null;
    const def = SUPPORTS[gp.supportId];
    if (!def) return null;
    if (!item.locked && salv && inBag) {
      const gem = supportOfGemItem(item);
      const y = gem ? (salv === 'sell' ? sellSupportYield(gem) : salvageSupportYield(gem)) : null;
      if (y) {
        lines.unshift(`<div style="color:#e8c87a;font-weight:bold">${salv === 'sell' ? '⚙' : '⚒'} Click to ${salv === 'sell' ? 'sell for' : 'break into'} ${this.essCostText(y)}</div>`);
      }
    }
    lines.push('<div style="color:#9a94a8;font-size:10px">Inscription Memory</div>');
    lines.push(`<div>${supportDescription(def)}</div>`);
    // THE CUT (the support base): the chase item must READ in the bag —
    // the rolled block is the gem's whole identity, shown before any
    // socket choice is made. Blob-less copies read the canonical cut.
    if (supportBaseActive(def.rollBase)) {
      lines.push(supportRollHtml(def,gp.rolled));
      lines.push('<div style="color:#9a94a8;font-size:10px">Cut once at the vein — fixed forever. Read it before you choose its art.</div>');
    }
    lines.push(this.cachedSupportCompatibilityHtml(world, seat, { def, rolled: gp.rolled }));
    if (inBag && !salv) {
      lines.push('<div style="color:#c8a84b;font-size:10px;margin-top:3px">drag onto an art in the ARTS flap to inscribe it</div>');
    }
    return {
      title: `<span style="color:${esc(def.color)}">${esc(def.name)}</span> <span style="color:#ffd700;font-size:11px">Lv ${gp.level}</span>`,
      description: lines.join(''),
      meta: inspectionLink(supportReferenceKey(def.id), 'Inscription Memory'),
    };
  }

  /** Vestige card — the per-category grant table derives LIVE from the def,
   *  so every copy reads identically and retunes never stale. */
  private vestigeTooltip(id: string): TooltipContent | null {
    const v = VESTIGES[id];
    if (!v) return null;
    const rows = Object.entries(v.effects).map(([cat, lines]) =>
      `<div><span style="color:#9a94a8;font-size:10px;text-transform:capitalize">${esc(cat === 'default' ? 'elsewhere' : cat)}:</span>
        ${(lines ?? []).map(modifierHtml).join(' · ')}</div>`).join('');
    return {
      title: `<span style="color:${esc(v.color)}">${esc(v.glyph)} ${esc(v.name)}</span>`,
      description: rows,
      meta: 'Drag onto a socket: consumed on inlay; overwriting destroys the old vestige. Exact sequences on WHITE gear awaken Epitaphs.',
    };
  }

  hasActiveMemFlash(): boolean {
    return this.memFlash.size > 0;
  }

  refreshPassiveTreeLive(): void {
    if (!this.treeOpen) return;
    if (uiPressHeld(this.passiveTree)) return;
    const w = this.getWorld(), seat = this.panelSeat(this.passiveTree);
    const service = this.treeRealm === MAIN_REALM && !DEV.passiveTreeEditor && w.starAstrolabeUnlocked(seat)
      ? w.starAstrolabeRefusal(seat) ?? '' : null;
    if (service !== this.astrolabeService || this.passiveTreeArtStamp !== JSON.stringify(this.passiveTreeArtContext())) {
      this.refreshTree();
    }
  }

  /** Automatic reads share the live-panel cadence. Compare each surface's
   *  markup separately, and defer while a press could lose its click target.
   *  Explicit actions retain their immediate refresh (including skill trees). */
  refreshInventory(live = false): void {
    if (!live) this.refreshSkillTree();
    if (!this.inventoryOpen && !this.treeFullWindow) return;
    if (live && [this.inventory, ...this.inventoryPages.entries().map(p => p.el)]
      .some(el => uiPressHeld(el))) return;
    // A grant can arrive while this page is open. Refresh identities and their
    // nodes only when they change, after the existing held-press guard.
    if (live && this.treeOpen) {
      this.refreshPassiveTreeLive();
    }
    if (!this.inventoryOpen) return;
    // Explicit refreshes and click-lift carries still ride the drag fabric:
    // its data attributes survive rebuilds and re-earn marks on the next beat.
    const world = this.getWorld();
    const invSeat = this.panelSeat(this.inventory);
    const m = invSeat.meta;
    const CELL = BAG_CELL_PX;
    // THE BAG BOARD: the grid draws the board the engine places on (base +
    // the account's expansions — engine/inventory.ts bagBoard, one read).
    const board = bagBoard();
    const W = board.w;
    const H = board.h;
    // THE SALVAGE BASELINE: while a salvage host is armed for THIS panel's
    // seat — the bench's hammer (break) or a counter's scrap wheel (sell) —
    // bag tiles trade their lift for the lane's click, gem rows become its
    // surfaces, and the mode's cursor marks the whole face. The doll keeps
    // its full gestures — unequipping mid-salvage is the intended flow.
    const salv = this.salvageLaneFor(this.inventory);
    const breaking = salv !== null;
    const lessonSkills = world.mireilleGiftLesson() === 'learn' ? world.mireilleLessonSkills() : [];
    const memoryRecallLesson = !breaking && world.memoryRecallLesson(invSeat);
    // THE REVEAL's found-flash (skill-items M2): a freshly-recalled gem's
    // tile announces itself for a beat; stale marks prune themselves here.
    const nowMs = this.memFlash.size > 0 ? Date.now() : 0;
    if (nowMs > 0) {
      for (const [uid, until] of this.memFlash) {
        if (nowMs > until) this.memFlash.delete(uid);
      }
    }
    const flashOf = (uid: number): string => {
      const until = this.memFlash.get(uid);
      if (!until) return '';
      if (nowMs > until) { this.memFlash.delete(uid); return ''; }
      return ' memflash';
    };

    if (this.inventoryRenderOwner?.world !== world || this.inventoryRenderOwner.seat !== invSeat || this.inventoryRenderOwner.meta !== m) {
      this.inventoryRenderOwner = { world, seat: invSeat, meta: m };
      this.invMountedDom = null;
      this.panelHtml.delete(this.inventory);
      this.panelHtml.delete(this.buildPanel);
    }

    const bsState = this.bagSort;
    const lockGesture = this.lockGestureText();
    const abilityEssStamp = ABILITY_ESSENCES.map(d => m.abilityEssences[d.id] ?? 0).join(',');
    const dollSlots = EQUIP_SLOTS.filter(s => s.enabled);
    const seatedSlots = dollSlots.filter(s => DOLL_SEATS[s.id]);
    const dollRows = dollRowsFor(seatedSlots);
    const frameMin = Math.ceil(dollRows * 34) + 48;
    const couchLeft = this.inventory.classList.contains('couch-left');

    // Fast O(N) state fingerprint for the equipment doll + bag grid so tab switches,
    // Art card interactions, and unchanged 500ms live polls skip 250KB HTML generation
    // and leave all ~3,000 bag DOM nodes & listeners completely untouched.
    const stampParts: string[] = [
      `${W}x${H}:${CELL}:${salv ?? ''}:${bsState?.mode ?? ''}:${bsState?.dir ?? ''}:${lockGesture}:${lessonSkills.join(',')}:${memoryRecallLesson ? 1 : 0}:${abilityEssStamp}`,
    ];
    for (let si = 0; si < dollSlots.length; si++) {
      const s = dollSlots[si];
      const worn = m.equipped[s.id];
      stampParts.push(worn
        ? `${s.id}=${worn.uid}.${worn.baseId}.${worn.rarity}.${worn.locked ? 1 : 0}.${worn.name}.${worn.sockets?.join('/') ?? ''}`
        : s.id);
    }
    const itemFlashes = new Array<string>(m.items.length);
    for (let ii = 0; ii < m.items.length; ii++) {
      const i = m.items[ii];
      const fl = flashOf(i.uid);
      itemFlashes[ii] = fl;
      const g = i.gem;
      const gemPart = g
        ? (g.kind === 'skill' ? `s.${g.skillId}.${g.level}.${g.rarity}` : `p.${g.supportId}.${g.level}`)
        : '';
      stampParts.push(`${i.uid}:${i.baseId}:${i.x ?? ''},${i.y ?? ''}:${i.rarity}:${i.locked ? 1 : 0}:${fl}:${i.mem?.length ?? ''}:${i.sockets?.join('/') ?? ''}:${gemPart}`);
    }
    const nextBodyStamp = stampParts.join('|');

    if (!this.invMountedDom || !this.invMountedDom.scroll.isConnected || this.inventory.firstElementChild !== this.invMountedDom.ribbons) {
      const shellHtml = `<div class="build-ribbons ${couchLeft ? 'build-ribbons-right' : ''}" style="--build-rail:${BUILD_PANEL_CFG.railWidth}px"></div>`
        + `${this.closeGlyphHtml()}<h2 class="inventory-header">`
        + `<span>${iconSvg('bag','folio-heading-icon')} Inventory</span><span class="inventory-wallet"></span>${bagSearchToggleHtml}</h2>`
        + `<div class="bag-frame" style="--bag-frame-min:${frameMin}px">`
        + `${bagSearchHtml}<div class="inv-scroll"></div><footer class="bag-footer"></footer></div>`;
      replaceAbilityPanelHtml(this.inventory, shellHtml);
      decorateInventoryPanel(this.inventory);
      this.panelHtml.set(this.inventory, shellHtml);
      this.panelHtmlRev++;
      this.invHtmlRev++;
      const frame = this.inventory.querySelector<HTMLElement>('.bag-frame')!;
      this.invMountedDom = {
        ribbons: this.inventory.querySelector<HTMLElement>('.build-ribbons')!,
        wallet: this.inventory.querySelector<HTMLElement>('.inventory-wallet')!,
        frame, search: new BagSearch(frame, this.inventory.querySelector<HTMLButtonElement>('.bag-find-toggle')!),
        scroll: this.inventory.querySelector<HTMLElement>('.inv-scroll')!,
        footer: this.inventory.querySelector<HTMLElement>('.bag-footer')!,
        couchLeft,
        frameMin,
        bodyStamp: '',
      };
    }
    const dom = this.invMountedDom;
    let inventoryChanged = false;

    if (dom.couchLeft !== couchLeft) {
      dom.couchLeft = couchLeft;
      dom.ribbons.classList.toggle('build-ribbons-right', couchLeft);
    }
    if (dom.frameMin !== frameMin) {
      dom.frameMin = frameMin;
      dom.frame.style.setProperty('--bag-frame-min', `${frameMin}px`);
    }

    // Both wallets read the inventory owner's data and their existing catalogs.
    // Currency needs no click; socket materials retain their lift/drag controls.
    const essenceChips = ESSENCE_IDS.filter(id => (m.essences[id] ?? 0) > 0).map(id => {
      const e = ESSENCES[id], n = m.essences[id];
      return `<span class="build-essence" data-inventory-essence="${id}" style="color:${e.color}"
        title="${esc(e.label)}: ${n}" aria-label="${esc(e.label)}: ${n}">${e.glyph} ${n}</span>`;
    }).join('');
    const ownedVestiges = VESTIGE_LIST.filter(v => (m.vestiges[v.id] ?? 0) > 0);
    const vestigeSatchel = ownedVestiges.length ? `<span class="inventory-vestiges">
      <button data-vestige-satchel aria-expanded="${this.vestigeSatchelOpen}" aria-controls="inventory-vestige-menu"
        title="Vestiges: socket materials">🎒 ${this.vestigeSatchelOpen ? '▾' : '▸'}</button>
      ${this.vestigeSatchelOpen ? `<span id="inventory-vestige-menu" class="inventory-vestige-menu">
        ${ownedVestiges.map(v => `<span data-drag="vestige:${v.id}" data-tip="vestige" data-vestige-id="${v.id}"
          style="display:block;color:${v.color};margin:2px 0;cursor:var(--cursor-grab, grab)">${v.glyph} ${m.vestiges[v.id]}
          <span style="color:#6a6478;font-size:9px">${esc(v.name.split(',')[0])}</span></span>`).join('')}
        <span style="display:block;color:#5a5668;font-size:8px;margin-top:3px">drag (or click to lift) a vestige,
          then a socket ◇ (a socketed item takes it in its first empty slot)</span>
      </span>` : ''}
    </span>` : '';
    if (this.setPanelHtml(dom.wallet, `${essenceChips}${vestigeSatchel}`)) {
      this.wireInventoryWallet(dom.wallet);
    }

    const flapGlow = (world.mireilleGiftLesson() !== null
      || world.hasSkillTreeFirstOpenGlow(invSeat)) && !this.skillsOpen;
    const ribbonsInnerHtml = `
        <button data-characterflap class="build-ribbon" aria-expanded="${this.charSheetOpen}" aria-controls="char-sheet" title="Open your character sheet">
          <span class="build-ribbon-label">${iconSvg('sheet','folio-ribbon-icon')} <span class="build-ribbon-name">CHARACTER</span></span>
        </button>
        <button data-passiveflap class="build-ribbon" aria-expanded="${this.treeOpen}" aria-controls="passive-tree" title="Open your passive tree">
          <span class="build-ribbon-label">${iconSvg('tree','folio-ribbon-icon')} <span class="build-ribbon-name">PASSIVES</span></span>
        </button>
        <button data-buildflap class="build-ribbon ${flapGlow ? 'tut-glow' : ''}"
          aria-expanded="${this.skillsOpen}" aria-controls="${this.buildPanel.id}" title="Manage your learned arts and Memory Essences">
          <span class="build-ribbon-label">${iconSvg('book','folio-ribbon-icon')} <span class="build-ribbon-name">ARTS</span></span>
        </button>
        ${this.containerPane.ribbonsHtml()}`;
    if (this.setPanelHtml(dom.ribbons, ribbonsInnerHtml)) {
      decorateInventoryPanel(this.inventory);
      this.passiveFlapEl = dom.ribbons.querySelector('[data-passiveflap]');
      this.passiveFlapRev = this.invHtmlRev;
      this.lastFlapExpanded = null;
      this.wireInventoryRibbons(dom.ribbons);
    }

    const bagFooterInner = `${disposalFittingHtml()}
        <div class="bag-footer-hint">${salv === 'break'
              ? `⚒ <b style="color:#e8c87a">BREAKING</b>: click a piece to break it for essence · ${this.salvageCancelHint()}`
              : salv === 'sell'
              ? `⚙ <b style="color:#e8c87a">SELLING</b>: click a piece to sell it · ${this.salvageCancelHint()}`
              : this.lockHintHtml()}</div>`;
    this.setPanelHtml(dom.footer, bagFooterInner);

    if (dom.bodyStamp !== nextBodyStamp) {
      dom.bodyStamp = nextBodyStamp;
      this.bagLandingMemo = null;
      this.bagIndexCache.delete(m);
      const expectedFrameStyle = `--bag-frame-min:${frameMin}px`;
      if (dom.frame.getAttribute('style') !== expectedFrameStyle) dom.frame.setAttribute('style', expectedFrameStyle);
      if (dom.scroll.hasAttribute('style')) dom.scroll.removeAttribute('style');
      const lockPipHtml = `<span style="position:absolute;top:0;right:1px;font-size:9px;line-height:10px;text-shadow:0 0 3px #000"
          title="Locked: it stays — no salvage, no drop, no sort (${esc(lockGesture)} to unlock)">🔒</span>`;
      const lockPip = (locked: boolean | undefined): string => locked ? lockPipHtml : '';
      const dollSeatHtml = (slot: EquipSlotDef, seat: { x: number; y: number; w: number; h: number }): string => {
        const worn = m.equipped[slot.id];
        const border = worn ? ITEM_RARITIES[worn.rarity].color : '#3a3644';
        const small = Math.min(seat.w, seat.h) < 1.5;
        const pips = worn?.sockets?.length ? `<span style="position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:11px;line-height:12px">${worn.sockets.map((vid, si) => {
          const v = vid ? VESTIGES[vid] : null;
          return `<span data-sock="${worn.uid}:${si}" data-drop="sock:${worn.uid}:${si}" title="${esc(v ? v.name : 'Empty socket: drop a vestige here')}"
            style="color:${v?.color ?? '#5a5668'};padding:0 2px;cursor:var(--cursor-copy, copy)">${v?.glyph ?? '◇'}</span>`;
        }).join('')}</span>` : '';
        const wornGlyph = worn ? itemFaceHtml(worn.baseId) : '';
        const face = worn
          ? `<span style="font-size:${small ? 14 : 21}px;line-height:1">${wornGlyph}</span>${lockPip(worn.locked)}${pips}`
          : `<span class="inv-ghost" style="font-size:${small ? 14 : 22}px;line-height:1">${equipmentFaceHtml(slot.accepts[0])}</span>
             ${small ? '' : `<span class="inv-empty-label" style="position:absolute;bottom:2px;left:0;right:0;font-size:7px;letter-spacing:0.5px;text-align:center">${slot.label.toUpperCase()}</span>`}`;
        return `<button data-doll="${slot.id}" data-drop="equipSlot:${slot.id}"
          ${worn ? `data-drag="gearItem:${worn.uid}" data-lock-uid="${worn.uid}" tabindex="0" data-tip="item" data-item-uid="${worn.uid}"` : `title="${esc(slot.label)}"`}
          style="position:absolute;left:${seat.x * CELL}px;top:${seat.y * CELL}px;
          width:${seat.w * CELL - 2}px;height:${seat.h * CELL - 2}px;box-sizing:border-box;padding:0;
          display:flex;align-items:center;justify-content:center;
          background:var(--inv-equip-fill,${worn ? '#221e2c' : '#171420'});border:${worn ? 2 : 1}px solid ${worn ? border : 'var(--inv-empty-edge,#3a3644)'};border-radius:4px;cursor:var(--cursor-point, pointer);
          ${worn?.rarity === 'unique' ? `box-shadow:0 0 10px ${border};` : ''}">${face}</button>`;
      };
      const spareSlots = dollSlots.filter(s => !DOLL_SEATS[s.id]);
      const dollCols = dollColsFor(seatedSlots);
      const dollW = Math.ceil(dollCols * CELL);
      const figure = `<div class="equipment-figure" style="position:relative;width:${dollW}px;height:${Math.ceil(dollRows * CELL)}px">
        ${dollSilhouetteSvg(CELL, dollCols, dollRows)}
        ${seatedSlots.map(s => dollSeatHtml(s, DOLL_SEATS[s.id])).join('')}</div>`;
      const spare = spareSlots.map(slot => {
        const worn = m.equipped[slot.id];
        const border = worn ? ITEM_RARITIES[worn.rarity].color : '#3a3644';
        const label = worn
          ? `<span style="color:${ITEM_RARITIES[worn.rarity].color}">${worn.name}</span>`
          : `<span style="color:#5a5668">${slot.label}</span>`;
        return `<button data-doll="${slot.id}" data-drop="equipSlot:${slot.id}"
          ${worn ? `data-drag="gearItem:${worn.uid}" data-lock-uid="${worn.uid}" tabindex="0" data-tip="item" data-item-uid="${worn.uid}"` : ''}
          style="display:block;width:${dollW}px;margin:3px 0;padding:6px 8px;text-align:left;font-size:10px;
          background:var(--inv-equip-fill,#1a1722);border:1px solid ${worn ? border : 'var(--inv-empty-edge,#3a3644)'};border-radius:4px;cursor:var(--cursor-point, pointer)">${worn?.locked ? '🔒 ' : ''}${label}</button>`;
      }).join('');
      const doll = figure + spare;
      const cellsCacheKey = `${W}x${H}:${CELL}`;
      let cells = this.bagCellsHtmlCache.get(cellsCacheKey);
      if (cells === undefined) {
        cells = '';
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            cells += `<div data-cell="${x}:${y}" data-drop="bagCell:${x}:${y}" style="position:absolute;left:${x * CELL}px;top:${y * CELL}px;
              width:${CELL - 2}px;height:${CELL - 2}px;background:var(--inv-cell-fill,#16131d);border:1px solid var(--inv-cell-edge,#2a2634)"></div>`;
          }
        }
        this.bagCellsHtmlCache.set(cellsCacheKey, cells);
      }
      const pipRow = (i: ItemInstance): string => {
        if (!i.sockets?.length) return '';
        return `<div style="position:absolute;bottom:0;left:0;right:0;text-align:center;font-size:12px;line-height:13px">
          ${i.sockets.map((vid, si) => {
            const v = vid ? VESTIGES[vid] : null;
            return `<span data-sock="${i.uid}:${si}" data-drop="sock:${i.uid}:${si}" title="${esc(v ? v.name : 'Empty socket: drop a vestige here')}"
              style="color:${v?.color ?? '#5a5668'};padding:0 2px;cursor:var(--cursor-copy, copy)">${v?.glyph ?? '◇'}</span>`;
          }).join('')}
        </div>`;
      };
      const tiles = m.items.map((i, idx) => {
        if (i.x === undefined || i.y === undefined) return '';
        const s = itemGridSize(i);
        const verb = breaking
          ? `data-salv-uid="${i.uid}"`
          : `data-drag="gearItem:${i.uid}"`;
        if (i.mem) {
          const mk = MEMORY_KINDS[memoryKindOf(i) ?? 'rough'];
          return `<div class="bag-item-tile${memoryRecallLesson ? ' tut-glow' : ''}" tabindex="0" data-tip="item" data-item-uid="${i.uid}" data-bag-item="1" data-lock-uid="${i.uid}"
            ${breaking ? (salv === 'sell' && !i.locked ? `data-salv-uid="${i.uid}"` : '') : `data-drag="gearItem:${i.uid}"`} data-drop="gearTile:${i.uid}"
            style="position:absolute;left:${i.x * CELL}px;top:${i.y * CELL}px;
            width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#1c1626);
            border:2px solid ${mk.color};border-radius:3px;cursor:var(--cursor-point, pointer);box-sizing:border-box;
            display:flex;align-items:center;justify-content:center">
            <span style="width:22px;height:22px;border-radius:4px;background:${mk.color}22;border:1px solid ${mk.color};
              display:flex;align-items:center;justify-content:center;font-size:11px;color:${mk.color}">${mk.glyph}</span>
            <span style="position:absolute;bottom:-1px;right:0;font-size:9px;line-height:10px;padding:0 2px;
              background:#241d2e;border:1px solid ${mk.color};border-radius:3px;color:#e8e0f8">${i.mem.length}</span>
            ${lockPip(i.locked)}</div>`;
        }
        if (i.gem) {
          const color = gemTileColorOf(i);
          const sp = skillGemPayloadOf(i);
          const gp = supportGemPayloadOf(i);
          const teach = !!sp && lessonSkills.includes(sp.skillId);
          const gd = gp ? SUPPORTS[gp.supportId] : null;
          void gd;
          const lvlBtn = '';
          return `<div tabindex="0" data-tip="item" data-item-uid="${i.uid}" data-bag-item="1" data-lock-uid="${i.uid}"
            ${verb} data-drop="gearTile:${i.uid}" ${sp ? `data-gem-skill="${i.uid}"` : ''}
            class="bag-item-tile ability-item ${teach ? 'tut-glow' : ''}${itemFlashes[idx]}"
            style="--ability-rarity:${color};position:absolute;left:${i.x * CELL}px;top:${i.y * CELL}px;
            width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#1c1626);
            border:2px solid ${color};border-radius:3px;cursor:${breaking ? 'inherit' : 'var(--cursor-point, pointer)'};box-sizing:border-box;
            display:flex;align-items:center;justify-content:center;
            ${sp?.rarity === 'legendary' ? `box-shadow:0 0 10px ${color};` : ''}">${gemTileFaceHtml(i)}${lockPip(i.locked)}${lvlBtn}</div>`;
        }
        const r = ITEM_RARITIES[i.rarity];
        return `<div class="bag-item-tile" tabindex="0" data-tip="item" data-item-uid="${i.uid}" data-bag-item="1" data-lock-uid="${i.uid}"
          ${verb} data-drop="gearTile:${i.uid}"
          style="position:absolute;left:${i.x * CELL}px;top:${i.y * CELL}px;
          width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#221e2c);
          border:2px solid ${r.color};border-radius:3px;cursor:${breaking ? 'inherit' : 'var(--cursor-point, pointer)'};box-sizing:border-box;
          display:flex;align-items:center;justify-content:center;font-size:${Math.min(s.w, s.h) > 1 ? 16 : 12}px;
          ${i.rarity === 'unique' ? `box-shadow:0 0 10px ${r.color};` : ''}">${itemFaceHtml(i.baseId)}${lockPip(i.locked)}${pipRow(i)}</div>`;
      }).join('');
      const sortStrip = `
            <div style="display:flex;gap:3px;align-items:center;margin-left:auto">
              <span style="font-size:9px;color:#8a8678;letter-spacing:1px;text-transform:uppercase;margin-right:3px">sort</span>
              ${BAG_SORT_MODES.map(s => {
                const on = bsState?.mode === s.id;
                const dir = on ? bsState!.dir : 'desc';
                return `<button data-bag-sort="${esc(s.id)}" title="${esc(s.label)}"
                  style="position:relative;width:22px;height:20px;padding:0;font-size:12px;line-height:18px;
                  background:${on ? 'var(--inv-tab-active)' : 'var(--inv-control-fill)'};border:1px solid ${on ? 'var(--gold)' : 'var(--inv-line)'};border-radius:4px;
                  color:${on ? 'var(--gold)' : 'var(--inv-muted)'};cursor:var(--cursor-point, pointer)">${s.icon}${on
                    ? `<span style="position:absolute;right:0;bottom:-3px;font-size:7px;line-height:8px;color:var(--gold)">${dir === 'desc' ? '▼' : '▲'}</span>`
                    : ''}</button>`;
              }).join('')}
            </div>`;
      const gearBody = `
        <div class="bag-gear-row" style="display:flex;gap:10px;align-items:flex-start">
          <div data-pack-layer="equipment">
            <h3 class="folio-section-title">Equipped</h3>
            ${doll}
          </div>
          <div data-pack-layer="bag">
            <div style="display:flex;align-items:center;gap:8px;width:${W * CELL}px">
              <h3 class="folio-section-title">Bag <small>${m.items.length} item${m.items.length === 1 ? '' : 's'}</small></h3>
              ${sortStrip}
            </div>
            <div data-bag-grid="1" style="position:relative;width:${W * CELL}px;height:${H * CELL}px">${cells}${tiles}</div>
          </div>
        </div>`;
      const prevScroll = dom.scroll.scrollTop;
      if (this.setPanelHtml(dom.scroll, gearBody)) {
        this.invHtmlRev++;
        dom.scroll.scrollTop = prevScroll;
        this.wireInventoryBody(dom.scroll);
        inventoryChanged = true;
      }
    }

    dom.search.sync(m.items, inventoryChanged);
    const skillsDrawn = this.skillsOpen && this.folioDrawn(this.buildPanel);
    let buildChanged = false;
    if (skillsDrawn) {
      const walletChips = ABILITY_ESSENCES.map(d =>
        `<span class="build-essence" style="color:${d.color}" title="${d.label}: ${m.abilityEssences[d.id] ?? 0}">${d.glyph} ${m.abilityEssences[d.id] ?? 0}</span>`).join('');
      const drawer = `
        ${this.closeGlyphHtml()}<h2 class="inventory-header arts-header">
          <span>${iconSvg('book', 'folio-heading-icon')} Arts</span><span class="inventory-wallet build-wallet-header">${walletChips}</span>
        </h2>
        ${this.learnedListHtml()}`;
      const prevBuildScroll = this.buildPanel.querySelector<HTMLElement>('.build-scroll')?.scrollTop ?? 0;
      buildChanged = this.setPanelHtml(this.buildPanel, drawer);
      if (buildChanged) {
        const buildEl = this.buildPanel.querySelector<HTMLElement>('.build-scroll');
        if (buildEl) buildEl.scrollTop = prevBuildScroll;
      }
    }
    const containersChanged = this.containerPane.renderAll(live);
    // Update the clock text independently: changing tenths must not replace a
    // dragged skill, its event handlers, scroll position or focused control.
    this.refreshSocketReadiness();
    this.syncInventoryPages();
    if (skillsDrawn) {
      this.artsEngraving.drawArts(invSeat, buildChanged);
      this.paintSelectedArt(invSeat, buildChanged);
    }
    if (buildChanged && this.skillsOpen) {
      this.wireLearnedList(this.buildPanel, () => this.refreshInventory());
      this.scheduleArtsMarqueeSync();
    }
    if (this.skillsOpen) this.syncArtsSupportMask();
    this.paintLockHold(); // a re-render mid-hold resumes the ring where the clock stands
    if (buildChanged) this.paintPortraitsIn(this.buildPanel); // the build flap's Spectre chip
    this.applyBreakChrome();
    if (inventoryChanged || buildChanged || containersChanged) dndRefreshHover();
    if (inventoryChanged) this.playWorkshop(this.inventory, 'fit');
  }

  private wireInventoryWallet(root: ParentNode): void {
    root.querySelector<HTMLButtonElement>('[data-vestige-satchel]')?.addEventListener('click', () => {
      this.vestigeSatchelOpen = !this.vestigeSatchelOpen;
      this.refreshInventory();
    });
  }

  private wireInventoryRibbons(root: HTMLElement): void {
    this.containerPane.wireRibbons(root);
    root.querySelector<HTMLButtonElement>('[data-buildflap]')?.addEventListener('click', () => this.toggleBuildPanel(this.panelSeat(this.inventory).id, 'toggle-page'));
    root.querySelector<HTMLButtonElement>('[data-characterflap]')?.addEventListener('click', () => this.toggleCharSheet(this.panelSeat(this.inventory).id, 'toggle-page'));
    root.querySelector<HTMLButtonElement>('[data-passiveflap]')?.addEventListener('click', () => {
      this.toggleTree(this.panelSeat(this.inventory).id, 'toggle-page');
    });
  }

  /** Re-attach bag/doll click handlers on `.inv-scroll` only when bag/doll markup changes. */
  private wireInventoryBody(root: ParentNode): void {
    const world = this.getWorld();
    const q = <T extends HTMLElement>(sel: string): T[] => [...root.querySelectorAll<T>(sel)];
    // THE BAG SORT: one press = one re-pack through the intent (the couch
    // latch stamps the owner during this dispatch, so a guest sorts the
    // GUEST's bag); a carry in flight rides along — it lifts by uid.
    q<HTMLButtonElement>('button[data-bag-sort]').forEach(btn => btn.addEventListener('click', () => {
      const mode = btn.dataset.bagSort!;
      const dir: BagSortDir = this.bagSort?.mode === mode ? (this.bagSort.dir === 'desc' ? 'asc' : 'desc') : 'desc';
      this.bagSort = { mode, dir };
      world.requestMeta({ t: 'sortBag', mode, dir });
      hideTooltip();
      this.refreshInventory();
    }));
    const salv = this.salvageLaneFor(this.inventory);
    const seatMeta = () => this.panelSeat(this.inventory).meta;
    // THE KEEPER'S MARK, HELD (her ruling 2026-09-05): button 2 on anything
    // carried — bag tiles (gear AND gem wrappers), worn chips; hammer up or
    // down — is TWO verbs on one button, split by time (LOCK_HOLD_CFG):
    //   · a TAP (released inside the seam, over the tile it pressed) USES
    //     the thing when it carries a use verb — bagUseVerb: a Memory pouch
    //     opens THE RECALL; gear and gems have none, so a tap does nothing;
    //   · a HOLD past the seam toggles the salvage lock — the tile's ring
    //     fills as the seam nears (drawn == timed, the clock IS the tell),
    //     and the release after a fired hold is inert, so the lock never
    //     doubles as a use.
    // ONE uid address space (M1). The dnd fabric's own button-2 (cancel a
    // carry) runs first at document capture and stops propagation, so a
    // carry-cancel never starts a hold; dndCarried() is the belt to that
    // suspender.
    // THE PAD'S LANE: the pad pointer speaks button 0 (Ⓐ — or whatever
    // confirm is bound to; the ring's events are what we see, never the
    // binding). Its press on a tile ARMS the same hold; the tap stays the
    // fabric's click-lift, so the pad's hold only ever LOCKS — and a fired
    // hold cancels the fabric's arming + eats the trailing click, so it can
    // never double as a lift. (The pad has no second button here, so a
    // pouch's Recall still has no pad door — named, not solved.)
    q<HTMLElement>('[data-lock-uid]').forEach(el => el.addEventListener('pointerdown', ev => {
      const pad = ev.button === 0 && isPadPointerId(ev.pointerId);
      if ((ev.button !== 2 && !pad) || dndCarried()) return;
      const uid = Number(el.dataset.lockUid);
      const it = findCarried(seatMeta(), uid)?.item; // bag, doll, or a side board
      if (!it) return;
      if (!pad) { ev.preventDefault(); ev.stopPropagation(); }
      this.beginLockHold(ev, uid, this.panelSeatIds.get(this.inventory), pad);
    }));

    // THE LOOSE LEVEL-UP: a support wrapper's corner + feeds the same
    // Ability-Essence lane the drawer serves socketed gems (inner control —
    // the fabric never lifts through it).
    q<HTMLButtonElement>('button[data-gemlvl-inv]').forEach(btn => btn.addEventListener('click', () => {
      const uid = Number(btn.dataset.gemlvlInv);
      this.requestMemory(this.inventory, this.bagAddress(uid), { t: 'levelSupportInv', uid }, () => this.refreshInventory());
    }));

    // THE HAMMER'S BITE (or the wheel's): while a lane is armed, a plain
    // click on a bag tile salvages it down that lane (the lift verb stood
    // down with data-drag; a carried doll piece's landing click is the
    // fabric's, never this).
    if (salv) {
      // Pouches outside the sell lane have no salvage verb. Keep them
      // protected locally and explain that protection at the tile.
      q<HTMLElement>('[data-salv-uid], [data-bag-item]').forEach(el => el.addEventListener('click', e => {
        if (inspectionGestureHeld() || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || dndCarried()) return;
        const uid = Number(el.dataset.salvUid ?? el.dataset.itemUid);
        const item = this.fastBagItem(seatMeta(), uid);
        if (!item) return;
        if (item.locked || (item.mem && salv === 'break')) {
          this.onCargo(this.inventory, el, () => {
            world.lastCargo.set(this.panelSeat(this.inventory), cargoGuard(item, item.locked ? 'lock' : 'protect', salv));
          });
          return;
        }
        if (!el.dataset.salvUid) return;
        // THE SALE PROMPT: a STACKED pouch under the wheel asks first (the
        // whole stack sells in one blow); the prompt dispatches the intent.
        if (item.mem && salv === 'sell' && this.memorySalePromptDue(item)) {
          this.showMemorySellPrompt(uid, this.panelSeatIds.get(this.inventory));
          return;
        }
        this.onSalvage(this.inventory, el, () => {
          world.requestMeta({ t: 'salvageItem', uid, lane: salv });
          hideTooltip();
          this.refreshInventory();
          this.refreshSalvage();
          this.refreshVendor();
        });
      }));
    }

    // CLICK VERBS on gear (the fast paths beside the drag):
    //  · double-click a bag tile = its USE (bagUseVerb: equip (auto slot) /
    //    learn / open the Recall) — its mirror, double-click a worn chip =
    //    unequip (first fit). One symmetry, zero aiming — and the right-TAP
    //    reads the same table, so the two can never disagree.
    //  · shift-click either = drop to the ground (the drag-to-world twin).
    q<HTMLElement>('[data-bag-item]').forEach(el => {
      const uid = Number(el.dataset.itemUid);
      el.addEventListener('click', (e) => {
        if (!e.shiftKey) return; // plain clicks belong to the fabric's lift
        if (this.fastBagItem(seatMeta(), uid)?.locked) return this.showWorkshopBlock(this.inventory, { kind: 'lock', uid });
        this.requestFitting({ t: 'dropItem', uid });
        this.refreshInventory();
      });
      el.addEventListener('dblclick', () => {
        if (salv) return; // one verb under an armed lane — the click salvaged it
        const item = this.fastBagItem(seatMeta(), uid);
        // ONE USE TABLE (bagUseVerb): equip / learn / open the Recall — the
        // right-TAP's twin, so the two gestures can never disagree on what a
        // use does (the seat carries through: the couch lens).
        const use = item && this.bagUseVerb(item, this.panelSeatIds.get(this.inventory));
        if (use) use.run();
      });
    });
    q<HTMLElement>('[data-doll]').forEach(el => {
      const slot = el.dataset.doll!;
      el.addEventListener('click', (e) => {
        if (!e.shiftKey) return; // plain click = the fabric's lift (or a drop)
        const worn = seatMeta().equipped[slot];
        if (!worn) return;
        if (worn.locked) return this.showWorkshopBlock(this.inventory, { kind: 'lock', uid: worn.uid });
        this.requestFitting({ t: 'dropItem', uid: worn.uid });
        this.refreshInventory();
        this.refreshCharSheet();
      });
      el.addEventListener('dblclick', () => {
        // ONE USE TABLE: a worn chip's use is the unequip (first fit) — the
        // right-TAP's twin, read off the bag panel's own seat.
        const worn = this.panelSeat(this.inventory).meta.equipped[slot];
        const use = worn && this.bagUseVerb(worn, this.panelSeatIds.get(this.inventory));
        if (use) use.run();
      });
    });
  }

  // --- THE HELD RIGHT-CLICK (LOCK_HOLD_CFG) ---------------------------------

  /** THE USE VERB: what a right-TAP on a carried thing does, or null when it
   *  has no use. ONE table — the next usable kind joins here, and the hold
   *  gesture, the double-click and the tooltip words all read it. Today: a
   *  Memory pouch opens THE RECALL (the double-click's twin — the two
   *  gestures may never disagree, so both resolve through this). */
  private bagUseVerb(item: ItemInstance, seatId: string | undefined): { label: string; run: () => void } | null {
    const seat = this.couchSeatFor(seatId);
    const both = (): void => { this.refreshInventory(); this.refreshCharSheet(); };
    if (item.mem) return { label: 'open the Recall', run: () => this.showRecall(item.uid, seatId) };
    if (item.writ) return null; // redeemed at the Forge face by tracing — never from the bag
    if (item.gem) {
      // THE RESIDENCE: a skill wrapper LEARNS into the first free seat (the
      // gear equip's exact mirror); supports have no slotless verb — drag
      // them to a socket.
      if (item.gem.kind !== 'skill') return null;
      return { label: 'learn', run: () => this.requestMemory(this.inventory, this.bagAddress(item.uid), { t: 'learn', uid: item.uid }, both) };
    }
    // THE CONTAINER FABRIC: a piece some side board takes SEATS from the bag
    // (first open fit) and UNSEATS from its board by the same tap
    // (ui/containerPane.ts useVerb); ordinary gear falls through below.
    const seatVerb = this.containerPane.useVerb(item, seatId);
    if (seatVerb) return seatVerb;
    // GEAR (her ask 2026-09-05): a bag piece EQUIPS (auto slot); a worn piece
    // UNEQUIPS (first fit) — the double-click's one symmetry, now the tap's.
    const wornSlot = Object.keys(seat.meta.equipped).find(s => seat.meta.equipped[s]?.uid === item.uid);
    if (wornSlot) return { label: 'unequip', run: () => { this.requestFitting({ t: 'unequipItem', slot: wornSlot }); both(); } };
    return { label: 'equip', run: () => { this.requestFitting({ t: 'equipItem', uid: item.uid }); both(); } };
  }

  /** A carried thing by uid — bag OR doll — off the bag panel's own seat. */
  private carriedByUid(uid: number): ItemInstance | undefined {
    const m = this.panelSeat(this.inventory).meta;
    return findCarried(m, uid)?.item; // bag, doll, or a side board — one address space
  }

  /** Arm the held right-click on a tile: the TIMER is the lock, the release
   *  before it is the use. State lives on the panel (not the tile) so a
   *  re-render mid-hold — a pickup, a counter beat — neither strands nor
   *  double-arms it; release listens on the WINDOW (the press-guard idiom:
   *  captures retarget, replaced tiles vanish, but every release path still
   *  runs through here). */
  private lockTarget(uid: number, seatId: string | undefined): ItemHoldTarget {
    return {
      element: () => this.inventory.querySelector<HTMLElement>('[data-lock-uid="' + uid + '"]')
        ?? this.containerPane.tileElement(uid), // a seated piece's tile lives in its drawer
      toggle: () => {
        const it = this.carriedByUid(uid); if (!it) return;
        const world = this.getWorld(), previous = world.uiActionSeatId;
        world.uiActionSeatId = seatId ?? null;
        try { world.requestMeta({ t: 'salvageLock', uid, on: !it.locked }); }
        finally { world.uiActionSeatId = previous; }
      },
      tap: () => { const it = this.carriedByUid(uid); if (it) this.bagUseVerb(it, seatId)?.run(); },
    };
  }
  /** Keep the cue on the attempted item across ordinary timer repaints.
   * Selling the item or restocking the shelf must not mark its successor. */
  private merchantAnswer(selector: string, block: MerchantBlock, current: () => boolean = () => true): void {
    const world = this.getWorld(), seat = this.panelSeat(this.vendorMenu);
    this.counterMotion.stop();
    this.merchantMotion.show(this.vendorMenu, () => this.vendorMenu.querySelector<HTMLElement>(selector), block,
      () => this.vendorOpen && this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&
        this.folioDrawn(this.vendorMenu) && current());
  }

  private merchantTile(address: string, block: MerchantBlock): void {
    const [id, idx] = address.split(':'), vendor = VENDORS.find(v => v.id === id), world = this.getWorld();
    const index = Number(idx), entry = vendor?.stock(world)[index];
    if (!vendor || !entry) return;
    const selector = `[data-vware="${address}"],[data-vgem="${address}"]`;
    const row = this.vendorMenu.querySelector<HTMLElement>(selector);
    this.merchantAnswer(row?.matches('.skill-entry') ? `button[data-vbuy="${address}"]` : selector,
      block, () => vendor.stock(world)[index] === entry);
  }

  private vendorHoldTarget(el: HTMLElement): ItemHoldTarget | null {
    const address = el.dataset.vhold ?? el.dataset.vholdLimit!;
    const [vid, idx] = address.split(':');
    const vendor = VENDORS.find(v => v.id === vid), world = this.getWorld();
    const entry = vendor?.stock(world)[Number(idx)];
    if (!vendor || !entry) return null;
    const seatId = this.panelSeatIds.get(this.vendorMenu);
    // Semantic identity survives network rehydration. Any changed shelf or
    // restock cancels, so a shifted slot never acts on another ware.
    const shelfKey = (): string => JSON.stringify([world.vendorRestockAt,
      vendor.stock(world).map(e => e.kind === 'item' ? e.item
        : e.kind === 'skill' ? packSkillGemPayload(e.inst) : packSupportGemPayload(e.gem))]);
    const key = shelfKey();
    return {
      element: () => shelfKey() === key
        ? this.vendorMenu.querySelector<HTMLElement>(`[data-vhold="${address}"],[data-vhold-limit="${address}"]`) : null,
      toggle: () => {
        if (shelfKey() !== key) return;
        const index = Number(idx), current = vendor.stock(world)[index]; if (!current) return;
        const previous = world.uiActionSeatId; world.uiActionSeatId = seatId ?? null;
        const seat = this.panelSeat(this.vendorMenu), prior = world.lastMerchantBlock.get(seat);
        this.merchantMotion.stop();
        try {
          if (el.dataset.vholdLimit) {
            const cap = world.clientActionHook ? world.netVendorCap ?? 0 : world.vendorLockCap();
            const used = world.vendorHolds[world.vendorHoldKey(vendor)]?.locks.filter(r => !r.commission).length ?? 0;
            if (used >= cap) this.merchantTile(address, cap > 0 ? { kind: 'reserve', have: used, need: cap } : { kind: 'ledger' });
            return;
          }
          world.requestMeta({ t: 'vendorLock', vendor: vid, index,
            on: !world.vendorEntryHold(world.vendorHoldKey(vendor), current) });
          const block = world.lastMerchantBlock.get(seat);
          if (block && block !== prior) this.merchantTile(address, block);
        } finally { world.uiActionSeatId = previous; }
      },
    };
  }
  private beginLockHold(ev: PointerEvent, uid: number, seatId: string | undefined, pad = false): void {
    this.itemHold.begin(this.lockTarget(uid, seatId), ev.clientX, ev.clientY, pad, ev.pointerId);
  }
  private endLockHold(): void { this.itemHold.end(); }
  private paintLockHold(): void { this.itemHold.paint(); }

  /** THE LOCK GESTURE, spoken once (2026-09-11, her ask: the bag, the
   *  bench, the counter and every tooltip name it the same way, and never
   *  stale). Mouse uses held right-click; controller pointer uses held Ⓐ. */
  lockGestureText(): string {
    const alts: string[] = [];
    if (connectedPadIndices().length > 0) alts.push(`hold ${padDisplay(PAD_CFG.pointer.confirm)}`);
    return `hold right-click${alts.length ? ` / ${alts.join(' / ')}` : ''}`;
  }

  /** "hold right-click: lock 🔒" — the bag's wording, worn by the bench
   *  and the counter too (a reserve IS a lock on the shelf's slot). */
  lockHintHtml(): string {
    return `<b>${esc(this.lockGestureText())}</b>: lock 🔒`;
  }

  // --- THE LANDING LAW + THE FOOTPRINT GHOST (installGearDnd) ---------------

  /** Explain a rejected Inscription at the destination. All acceptance and
   * mutation rules stay with the existing drop handlers and World. */
  private refusedInscription(p: DragPayload, el: HTMLElement, landing: 'socket' | 'card' | 'rack' | 'cell',
    skillId?: string, index = -1): boolean {
    const world = this.getWorld(), seat = this.panelSeat(this.inventory), m = seat.meta;
    const skill = (id: string) => m.knownSkills.get(id) ?? seat.grantedInsts?.get(id);
    const [id, socket] = p.arg.split(':');
    const source = p.kind === 'sockGem' ? skill(id) : undefined;
    const item = p.kind === 'gearItem' || p.kind === 'bagSockGem' ? m.items.find(i => i.uid === Number(id)) : undefined;
    const gem = source ? source.sockets[Number(socket)] : !item ? null
      : p.kind === 'bagSockGem' ? bagSkillSupport(item, Number(socket)) : supportOfGemItem(item);
    if (!gem || (landing === 'cell' && p.kind === 'gearItem')) return false;
    const dest = skillId ? skill(skillId) : undefined;
    if (source && source === dest && (landing !== 'socket' || Number(socket) === index)) return false;
    const gate = world.swapReadiness(seat, landing === 'cell' ? 'unsocket' : 'socket', skillId);
    let block: InscriptionBlock;
    if (landing !== 'cell' && !dest) block = 'unbound';
    else if (dest && (index < 0 || index >= dest.sockets.length)) block = 'capacity';
    else if (dest && dest !== source && dest.sockets.some((s,i) => i !== index && s?.def.id === gem.def.id)) block = 'duplicate';
    else if (dest && dest !== source && !world.canSocketFitAt(dest, index, gem)) block = 'fit';
    else if (gate.reason) block = gate.remaining === undefined ? 'foe' : 'hot';
    else if (!freeCellCount(m.items)) block = 'full';
    else block = landing === 'cell' ? 'occupied' : 'fit';
    const root = this.inventory.contains(el) ? this.inventory : this.buildPanel;
    // A whole-card drop addresses its first free well. Use the same
    // destination even if the card is folded down to a row of miniatures.
    const anchor = landing === 'card' ? el.querySelectorAll<HTMLElement>('[data-drop^="gemSlot:"]')[Math.max(0,index)] ?? el : el;
    this.inscriptionMotion.show(root, anchor, block, () => anchor.isConnected && this.folioDrawn(root)
      && this.getWorld() === world && this.panelSeat(this.inventory) === seat);
    return true;
  }

  private bagLandingMemo: {
    payload: DragPayload;
    stamp: string;
    map: Map<string, BagLanding>;
    grid: { w: number; h: number; cells: (ItemInstance | null)[]; byUid: Map<number, ItemInstance> };
  } | null = null;

  private buildBagOccupancyGrid(bag: readonly ItemInstance[], board: { w: number; h: number }) {
    const w = board.w, h = board.h;
    const cells = new Array<ItemInstance | null>(w * h).fill(null);
    const byUid = new Map<number, ItemInstance>();
    for (let i = 0; i < bag.length; i++) {
      const it = bag[i];
      byUid.set(it.uid, it);
      if (it.x === undefined || it.y === undefined) continue;
      const sz = itemGridSize(it);
      const x0 = Math.max(0, it.x), y0 = Math.max(0, it.y);
      const x1 = Math.min(w, it.x + sz.w), y1 = Math.min(h, it.y + sz.h);
      for (let cy = y0; cy < y1; cy++) {
        const row = cy * w;
        for (let cx = x0; cx < x1; cx++) cells[row + cx] = it;
      }
    }
    return { w, h, cells, byUid };
  }

  /** THE LANDING LAW's one resolver: a gear payload over bag cell `cx:cy`
   *  lands its origin at (cell − grab), and the verdict is the engine's own —
   *  'place' (clean fit), 'swap' (one blocker that fits the vacated spot:
   *  swapBlockerFits, exactly moveBagItem's test), 'unequip' (a worn piece
   *  landing clean), 'swapEquip' (a worn piece over exactly one piece the
   *  vacated slot accepts — it wears that one, the engine returns this one
   *  to the bag), or 'blocked'. accepts, drop and the preview all read THIS. */
  private bagLanding(p: DragPayload, cellArg: string, fresh = false): BagLanding {
    const w = this.getWorld(), seat = this.panelSeat(this.inventory), m = seat.meta;
    const board = bagBoard();
    if (!fresh) {
      const stamp = `${seat.id}:${board.w}x${board.h}:${m.items.length}:${w.lastCombatAt}:${m.relicEnabled !== false ? 1 : 0}`;
      if (!this.bagLandingMemo || this.bagLandingMemo.payload !== p || this.bagLandingMemo.stamp !== stamp) {
        this.bagLandingMemo = {
          payload: p,
          stamp,
          map: new Map(),
          grid: this.buildBagOccupancyGrid(m.items, board),
        };
      }
      const hit = this.bagLandingMemo.map.get(cellArg);
      if (hit) return hit;
      const computed = this.computeBagLanding(p, cellArg, this.bagLandingMemo.grid);
      this.bagLandingMemo.map.set(cellArg, computed);
      return computed;
    }
    return this.computeBagLanding(p, cellArg, this.buildBagOccupancyGrid(m.items, board));
  }

  private computeBagLanding(
    p: DragPayload,
    cellArg: string,
    grid: { w: number; h: number; cells: (ItemInstance | null)[]; byUid: Map<number, ItemInstance> },
  ): BagLanding {
    const colon = cellArg.indexOf(':');
    const cx = Number(cellArg.slice(0, colon)), cy = Number(cellArg.slice(colon + 1));
    const grab = this.payloadGrab(p);
    const x = cx - grab.x, y = cy - grab.y;
    const from = this.payloadOrigin(p);
    const scanFootprint = (fw: number, fh: number, ignoreUid = -1): { inBounds: boolean; count: number; single: ItemInstance | null } => {
      if (x < 0 || y < 0 || x + fw > grid.w || y + fh > grid.h) {
        return { inBounds: false, count: 0, single: null };
      }
      let single: ItemInstance | null = null;
      let count = 0;
      for (let dy = 0; dy < fh; dy++) {
        const row = (y + dy) * grid.w;
        for (let dx = 0; dx < fw; dx++) {
          const hit = grid.cells[row + x + dx];
          if (!hit || hit.uid === ignoreUid || hit === single) continue;
          count++;
          if (count > 1) return { inBounds: true, count: 2, single: null };
          single = hit;
        }
      }
      return { inBounds: true, count, single };
    };
    const swapFitsInGrid = (moving: ItemInstance, mw: number, mh: number, other: ItemInstance): boolean => {
      if (moving.x === undefined || moving.y === undefined) return false;
      const ox = moving.x, oy = moving.y;
      const os = itemGridSize(other);
      if (ox < 0 || oy < 0 || ox + os.w > grid.w || oy + os.h > grid.h) return false;
      if (ox < x + mw && x < ox + os.w && oy < y + mh && y < oy + os.h) return false;
      for (let dy = 0; dy < os.h; dy++) {
        const row = (oy + dy) * grid.w;
        for (let dx = 0; dx < os.w; dx++) {
          const hit = grid.cells[row + ox + dx];
          if (hit && hit.uid !== moving.uid && hit.uid !== other.uid) return false;
        }
      }
      return true;
    };
    if (p.kind === 'relicTile') {
      const w = this.getWorld(), seat = this.panelSeat(this.inventory), item = w.account.reliquary.items.find(i => i.uid === Number(p.arg));
      const size = item ? itemGridSize(item) : { w: 1, h: 1 };
      const scan = item ? scanFootprint(size.w, size.h, item.uid) : { inBounds: false, count: 1, single: null };
      return { verdict: item && w.canManageAccountRelics(seat) && scan.inBounds && scan.count === 0 ? 'unequip' : 'blocked', x, y, ...size, from: 'relicStash' };
    }
    if (p.kind === 'personalStashTile') {
      const seat = this.panelSeat(this.inventory), item = seat.meta.stash?.items.find(i => i.uid === Number(p.arg));
      const size = item ? itemGridSize(item) : { w: 1, h: 1 };
      const scan = item ? scanFootprint(size.w, size.h, item.uid) : { inBounds: false, count: 1, single: null };
      return { verdict: item && this.getWorld().canManageAccountRelics(seat) && scan.inBounds && scan.count === 0 ? 'unequip' : 'blocked', x, y, ...size, from: 'personalStash' };
    }
    if (p.kind === 'bountyReward') {
      const w = this.getWorld(), seat = this.panelSeat(this.inventory);
      const r = w.bountyRewards.find(entry => entry.item.uid === Number(p.arg));
      const size = r ? itemGridSize(r.item) : { w: 1, h: 1 };
      const scan = r ? scanFootprint(size.w, size.h, r.item.uid) : { inBounds: false, count: 1, single: null };
      return {
        verdict: r && w.nearBountyBoard(seat, r.boardId) && scan.inBounds && scan.count === 0 ? 'unequip' : 'blocked',
        x, y, ...size, from: 'bountyBoard',
      };
    }
    if (p.kind === 'bagSockGem') {
      const [uid, bagSocket] = p.arg.split(':').map(Number);
      const w = this.getWorld(), seat = this.panelSeat(this.inventory);
      const item = grid.byUid.get(uid);
      const payload = item && skillGemPayloadOf(item);
      const gem = item && bagSkillSupport(item, bagSocket);
      if (!payload || !gem || w.swapRefusal(seat, 'unsocket', payload.skillId)) {
        return { verdict: 'blocked', x, y, w: 1, h: 1, from: 'bagSockGem' };
      }
      const scan = scanFootprint(1, 1);
      return { verdict: scan.inBounds && scan.count === 0 ? 'unequip' : 'blocked', x, y, w: 1, h: 1, from: 'bagSockGem' };
    }
    if (p.kind === 'sockGem') {
      const idx = p.arg.lastIndexOf(':');
      const skillId = idx > 0 ? p.arg.slice(0, idx) : '';
      const socket = idx > 0 ? Number(p.arg.slice(idx + 1)) : -1;
      const w = this.getWorld(), seat = this.panelSeat(this.inventory);
      const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
      const gem = inst?.sockets[socket];
      if (!gem || w.swapRefusal(seat, 'unsocket', skillId)) {
        return { verdict: 'blocked', x, y, w: 1, h: 1, from: 'sockGem' };
      }
      const scan = scanFootprint(1, 1);
      if (!scan.inBounds) return { verdict: 'blocked', x, y, w: 1, h: 1, from: 'sockGem' };
      if (scan.count === 0) return { verdict: 'unequip', x, y, w: 1, h: 1, from: 'sockGem' };
      if (scan.count === 1 && scan.single?.gem?.kind === 'support' && this.canBagSupportSocketAt(w, seat, scan.single, skillId, socket)) {
        return { verdict: 'swap', x, y, w: 1, h: 1, from: 'sockGem', with: scan.single };
      }
      return { verdict: 'blocked', x, y, w: 1, h: 1, from: 'sockGem' };
    }
    if (p.kind === 'rackSeat' || p.kind === 'artCard') {
      const w = this.getWorld(), seat = this.panelSeat(this.inventory);
      const hero = w.seatHero(seat);
      const slot = p.kind === 'rackSeat' ? Number(p.arg) : hero.skills.findIndex(s => s?.def.id === p.arg);
      const inst = p.kind === 'rackSeat' ? hero.skills[slot] : seat.meta.knownSkills.get(p.arg);
      if (!inst || inst.grantedBy || !seat.meta.knownSkills.has(inst.def.id) || w.unlearnRefusal(inst, seat)) {
        return { verdict: 'blocked', x, y, w: 1, h: 1, from: p.kind };
      }
      const scan = scanFootprint(1, 1);
      if (!scan.inBounds) return { verdict: 'blocked', x, y, w: 1, h: 1, from: p.kind };
      if (scan.count === 0) return { verdict: 'unequip', x, y, w: 1, h: 1, from: p.kind };
      if (scan.count === 1 && scan.single?.gem?.kind === 'skill' && (slot >= 0 || scan.single.gem.skillId === inst.def.id)) {
        return { verdict: 'swap', x, y, w: 1, h: 1, from: p.kind, with: scan.single };
      }
      return { verdict: 'blocked', x, y, w: 1, h: 1, from: p.kind };
    }
    const item = p.kind === 'gearItem' ? (grid.byUid.get(Number(p.arg)) ?? this.payloadGear(p)) : undefined;
    if (!item) return { verdict: 'blocked', x, y, w: 1, h: 1, from };
    const s = itemGridSize(item);
    const base: BagLanding = { verdict: 'blocked', x, y, w: s.w, h: s.h, from };
    if (originContainerId(from) === 'reliquary' && this.getWorld().reliquaryRefusal(this.panelSeat(this.inventory))) return base;
    const scan = scanFootprint(s.w, s.h, item.uid);
    if (!scan.inBounds) return base;
    if (scan.count === 0) return { ...base, verdict: from === 'bag' ? 'place' : 'unequip' };
    if (from === 'bag') {
      return scan.count === 1 && scan.single && swapFitsInGrid(item, s.w, s.h, scan.single)
        ? { ...base, verdict: 'swap', with: scan.single }
        : base;
    }
    const tileBase = scan.count === 1 && scan.single ? ITEM_BASES[scan.single.baseId] : undefined;
    const slot = SLOT_BY_ID[from];
    return tileBase && slot?.accepts.includes(tileBase.category) ? { ...base, verdict: 'swapEquip', with: scan.single! } : base;
  }

  private bagLandingState: {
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

  /** Paint the resolved footprint into the bag grid (one box, re-seated per
   *  cell), and rim the piece a swap trades with. */
  private paintBagLanding(grid: HTMLElement, l: BagLanding, cell: HTMLElement | null = null, payload: DragPayload | null = null): void {
    const CELL = BAG_CELL_PX;
    const prev = this.bagLandingState;
    const tone = l.verdict === 'blocked' ? 'blocked' : l.verdict === 'swap' || l.verdict === 'swapEquip' ? 'swap' : 'place';
    const cls = `bag-landing ${tone}`;
    const swapUid = l.with?.uid ?? null;
    if (
      prev &&
      prev.grid === grid &&
      prev.box.isConnected &&
      !prev.box.hidden &&
      prev.x === l.x &&
      prev.y === l.y &&
      prev.w === l.w &&
      prev.h === l.h &&
      prev.cls === cls &&
      prev.swapUid === swapUid &&
      (swapUid === null || prev.swapEl?.isConnected)
    ) {
      prev.cell = cell;
      prev.payload = payload;
      return;
    }
    if (prev && (prev.grid !== grid || !prev.box.isConnected)) {
      if (prev.box.isConnected) {
        prev.box.hidden = true;
        prev.box.className = 'bag-landing';
      }
      prev.swapEl?.classList.remove('bag-swap-with');
    }
    let box = prev && prev.grid === grid && prev.box.isConnected
      ? prev.box
      : grid.querySelector<HTMLElement>(':scope > .bag-landing');
    if (!box) { box = document.createElement('div'); grid.appendChild(box); }
    box.hidden = false;
    if (box.className !== cls) box.className = cls;
    box.style.left = `${l.x * CELL}px`;
    box.style.top = `${l.y * CELL}px`;
    box.style.width = `${l.w * CELL - 2}px`;
    box.style.height = `${l.h * CELL - 2}px`;
    const nextSwap = swapUid !== null
      ? (prev && prev.grid === grid && prev.swapUid === swapUid && prev.swapEl?.isConnected
        ? prev.swapEl
        : grid.querySelector<HTMLElement>(`[data-bag-item][data-item-uid="${swapUid}"]`))
      : null;
    if (prev?.swapEl && prev.swapEl !== nextSwap) prev.swapEl.classList.remove('bag-swap-with');
    if (nextSwap && nextSwap !== prev?.swapEl) nextSwap.classList.add('bag-swap-with');
    this.bagLandingState = {
      grid, box, swapEl: nextSwap, cell, payload,
      x: l.x, y: l.y, w: l.w, h: l.h, cls, swapUid,
    };
  }

  private clearBagLanding(): void {
    this.bagLandingMemo = null;
    const st = this.bagLandingState;
    if (!st) return;
    if (st.box.isConnected) {
      st.box.hidden = true;
      st.box.className = 'bag-landing';
    }
    st.swapEl?.classList.remove('bag-swap-with');
    this.bagLandingState = null;
  }

  /** A bag tile's own face as the ghost: the tile CLONED (pixel-identical —
   *  gem initials, sockets, the lock pip, the count badge), shorn of every
   *  data-* hook, title and state class, and re-seated at 0,0 so nothing in
   *  the ghost is a drop target, a drag source or a tooltip anchor. */
  private bagTileGhostHtml(el: HTMLElement): string {
    const c = el.cloneNode(true) as HTMLElement;
    for (const n of [c, ...c.querySelectorAll<HTMLElement>('*')]) {
      for (const a of [...n.attributes]) {
        if (a.name.startsWith('data-') || a.name === 'id' || a.name === 'title') n.removeAttribute(a.name);
      }
      n.classList.remove('bag-item-tile', 'stash-item-tile', 'dnd-src', 'lock-hold', 'lock-hold-fired', 'tut-glow', 'memflash', 'bag-swap-with');
    }
    c.style.position = 'relative';
    c.style.left = '0px';
    c.style.top = '0px';
    c.style.cursor = '';
    return c.outerHTML;
  }

  /** A worn piece's footprint face (no tile to clone): its bag-size box in
   *  its rarity's border with its shared item face — the plain tile's look. */
  private footprintFaceHtml(item: ItemInstance, s: { w: number; h: number }): string {
    const CELL = BAG_CELL_PX;
    if (item.mem) {
      const mk = MEMORY_KINDS[memoryKindOf(item) ?? 'rough'];
      return `<div style="width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#1c1626);border:2px solid ${mk.color};
        border-radius:3px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:${mk.color};font-size:12px">
        ${memoryWisp(mk.color,20,mk.facets)}</div>`;
    }
    if (item.gem) {
      const color = gemTileColorOf(item);
      return `<div class="ability-item" style="--ability-rarity:${color};width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#1c1626);border:2px solid ${color};
        border-radius:3px;box-sizing:border-box;display:flex;align-items:center;justify-content:center">${gemTileFaceHtml(item)}</div>`;
    }
    const color = ITEM_RARITIES[item.rarity].color;
    return `<div style="width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,#221e2c);border:2px solid ${color};
      border-radius:3px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;
      font-size:${Math.min(s.w, s.h) > 1 ? 16 : 12}px;${item.rarity === 'unique' ? `box-shadow:0 0 10px ${color};` : ''}">
      ${itemFaceHtml(item.baseId)}</div>`;
  }

  private readonly inlayMotion = new InlayMotion();

  /** Capture the opener and the prior receipt across a synchronous action.
   * A rejected request never replays the last successful engraving. */
  private withInlay(panel: HTMLElement, apply: () => void): void {
    const world = this.getWorld(), seat = this.panelSeat(panel);
    const prior = world.lastInlay.get(seat);
    apply();
    const cue = world.lastInlay.get(seat);
    if (cue && cue !== prior) {
      this.inlayMotion.show(cue, panel, () =>
        world === this.getWorld() && seat === this.panelSeat(panel) ? seat.meta : undefined);
    }
  }

  /** The one socketVestige request path — native drag drops and click-to-lift
   *  inlays both land here, so the two gestures can never diverge. */
  private socketVestige(uid: number, socket: number, vestigeId: string): void {
    this.withInlay(this.inventory, () => {
      this.getWorld().requestMeta({ t: 'socketVestige', uid, socket, vestigeId });
      this.refreshInventory();
      this.refreshCharSheet();
    });
  }


  // ---------------------------------------------------------- salvage station

  showSalvage(seatId?: string): void {
    this.ownPanel(this.salvageMenu, this.couchSeatFor(seatId));
    this.salvageOpen = true;
    // THE BREAKER'S EYE: arriving at the bench opens the bag beside it — the
    // inventory IS the salvage menu (click things to break them once the
    // hammer is up; the station panel holds the sweeps and the craft bench)
    // — and ARMS the hammer only by THE ARRIVAL CHOICE (SALVAGE_STATION).
    // Never steal a bag another couch seat is browsing — the seat-match gate
    // (salvageLaneFor) keeps the hammer off a borrowed panel anyway.
    if (SALVAGE_STATION.autoArm) this.benchBreakMode = true;
    if (SALVAGE_STATION.openBag && !this.inventoryOpen) this.openInventory(this.panelSeat(this.salvageMenu).id);
    this.salvageMenu.classList.remove('hidden');
    this.refreshSalvage();
    this.refreshInventory(); // re-render the bag with benchBreakMode's verbs armed
    this.folio.adopt('salvage');
  }

  closeSalvage(): void {
    this.salvageOpen = false;
    this.salvageMenu.classList.add('hidden');
    this.craftTargetUid = null;
    // Next bench visit re-arms fresh — or waits for the toggle, by THE
    // ARRIVAL CHOICE.
    this.benchBreakMode = SALVAGE_STATION.autoArm;
    this.applyBreakChrome();
    if (this.inventoryOpen) this.refreshInventory(); // shed the break verbs
    hideTooltip();
  }

  // ------------------------------------------------- the Sacrificial Font ---
  // THE FONT SCREEN (skill-mode trees M1 — docs/design/skill-modes.md §5/§7,
  // the M-ECON UI debt paid): the station's dedicated panel. Three recipe
  // tabs — MERGE (triples fuse up a rarity), CONVERT (essence tiers up/down),
  // RESET (the tree-respec ritual) — every row a DETERMINISTIC PREVIEW LINE
  // of exactly what the recipe will do, refusals in the standing words (the
  // keeper's mark, the field discipline). The engine recipes are the gates
  // (fontMergeSkill / fontConvertEssence / fontResetTree); this panel only
  // speaks them. The drawer's inline affordances stand — this screen is the
  // station's own face on the same intents.

  showFont(seatId?: string): void {
    this.ownPanel(this.fontMenu, this.couchSeatFor(seatId));
    this.fontOpen = true;
    this.fontMenu.classList.remove('hidden');
    this.refreshFont();
    this.folio.adopt('font');
  }

  closeFont(): void {
    this.fontRiteMotion.stop();
    this.fontOpen = false;
    this.fontMenu.classList.add('hidden');
    hideTooltip();
  }

  // --- THE RECALL (skill-items M2/M3, docs/design/skill-items.md §3b) -------
  // The pouches' picker: rows grouped by dropper (portrait + name + ×count),
  // THE LEAN CHIPS restating the exact derived weights the cut will roll
  // (drawn == rolled — the view and the roller share World.memoryLeanOf),
  // one press = one unit (FIFO within the group), the reveal as an event.
  // A PREFORMED pouch interposes THE FACET choice (three triad cards, each
  // naming its triad's three attributes — the cards double as attribute
  // teaching, walk-2 ruled) before the RECALL buttons arm.

  showRecall(uid: number, seatId?: string): void {
    this.recallBatch.stop();
    this.recallMotion.reset();
    this.recallWorld = this.getWorld();
    this.recallOwner = this.couchSeatFor(seatId);
    this.recallRefreshAt = 0;
    hideTooltip(); // Retire the pouch card before opening its recall choice.
    this.ownPanel(this.recallMenu, this.couchSeatFor(seatId));
    this.recallOpen = true;
    this.recallUid = uid;
    this.recallFacet = null;
    this.recallReveals.clear();
    this.recallMenu.classList.remove('hidden');
    this.refreshRecall();
    this.folio.adopt('recall');
  }

  closeRecall(): void {
    this.recallBatch.stop();
    this.recallMotion.reset();
    this.recallWorld = null;
    this.recallOwner = null;
    this.recallOpen = false;
    this.recallMenu.classList.add('hidden');
    hideTooltip();
  }

  /** Reconcile a visible recall with live bag space and the surrounding panels. */
  private syncRecall(): void {
    if (!this.recallOpen) return;
    const world = this.getWorld(), seat = this.panelSeat(this.recallMenu);
    if (world !== this.recallWorld || seat !== this.recallOwner || !world.seats.includes(seat) || seat.actor.dead) {
      this.closeRecall(); return;
    }
    const now = performance.now(), wasActive = this.recallBatch.active, wasPaused = this.recallBatch.paused;
    const got = !this.escapeMenuOpen && !this.minigameActive && this.folioDrawn(this.recallMenu)
      ? this.recallBatch.tick(world, seat, this.recallUid, now) : null;
    if (got) this.rememberRecall(got.group, got.result);
    let changed = !!got || wasActive !== this.recallBatch.active || wasPaused !== this.recallBatch.paused;
    if (now >= this.recallRefreshAt) {
      this.recallRefreshAt = now + MEMORY_RECALL_UI_CFG.refreshMs;
      const view = world.memoryRecallView(seat, this.recallUid);
      changed ||= this.recallViewKey !== JSON.stringify(view && [view.total, view.refusal, view.groups.map(g => [g.key, g.count])]);
    }
    if (changed) this.refreshRecall();
    if (got && this.inventoryOpen && this.panelSeat(this.inventory) === seat) this.refreshInventory();
    if (this.folioDrawn(this.recallMenu)) this.recallMotion.frame(now);
    this.placeRecall();
  }

  private placeRecall(): void {
    if (!this.recallOpen || !this.folioDrawn(this.recallMenu) || panelMoved(this.recallMenu)) return;
    const c = MEMORY_RECALL_UI_CFG, scale = uiScaleNow(), edge = c.edge * scale;
    const bottom = Math.max(edge, Math.min(window.innerHeight - edge,
      (this.hudCluster?.()?.y ?? window.innerHeight) - edge));
    const visible = (el: HTMLElement) => !el.classList.contains('hidden') && this.folioDrawn(el);
    const neighbors = [this.inventory, ...this.inventoryPages.entries().map(p => p.el),
      ...document.querySelectorAll<HTMLElement>('.build-ribbons, .folio-strip')]
      .filter(visible).map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
    const width = c.width * scale;
    const seat = independentPanelSeat({ left: edge, right: Math.max(edge, window.innerWidth - edge), top: edge, bottom },
      neighbors, { left: (window.innerWidth - width) / 2, top: window.innerHeight * c.topFraction, width },
      c.minWidth * scale, c.gap * scale);
    this.recallMenu.dataset.recallLayout = '1';
    for (const [key, value] of Object.entries(seat)) this.recallMenu.style.setProperty('--recall-' + key, (value / scale) + 'px');
  }

  private rememberRecall(group: string, got: MemoryRecallResult): void {
    this.recallReveals.set(group, {
      name: got.name, itemUid: got.itemUid, id: got.id, kind: got.kind,
      color: got.kind === 'skill' ? SKILL_RARITIES[got.rarity ?? 'common'].color : (SUPPORTS[got.id]?.color ?? '#b8b8b8'),
      sockets: got.kind === 'skill' ? SKILL_RARITIES[got.rarity ?? 'common'].sockets : 0,
    });
    const reveal = this.recallReveals.get(group)!;
    this.recallMotion.receive(group, this.recallFacet, {
      face: got.kind === 'support' ? supportIconFace(reveal) : SKILLS[got.id] ?? reveal,
      color: reveal.color, sockets: reveal.sockets,
    });
    this.memFlash.set(got.itemUid, Date.now() + 1700);
  }

  refreshRecall(): void {
    if (!this.recallOpen) return;
    const world = this.getWorld();
    const seat = this.panelSeat(this.recallMenu);
    const view = world.memoryRecallView(seat, this.recallUid);
    // The pouch left the bag — the panel follows it out, UNLESS reveals
    // still owe their showing (the pouch SPENT itself: the last grants
    // stand until the player closes the panel).
    if (!view && this.recallReveals.size === 0) { this.closeRecall(); return; }
    if (view) this.recallKind = view.kind;
    const mk = MEMORY_KINDS[this.recallKind];
    const groups = view?.groups ?? [];
    const total = view?.total ?? 0;
    this.recallViewKey = JSON.stringify(view && [view.total, view.refusal, view.groups.map(g => [g.key, g.count])]);
    const refusal = view?.refusal ?? null;
    // THE FACET (M3, §4 lane 2 — walk-2 ruled): a Preformed pouch arms its
    // RECALL buttons only once a triad is committed. The three cards derive
    // LIVE from the attribute registry (memoryFacets — the exact fold the
    // trued cut rolls) and TEACH: each names its triad's three attributes.
    const needsFacet = mk.facets;
    if (needsFacet && this.recallFacet && !memoryFacets().some(f => f.id === this.recallFacet)) this.recallFacet = null;
    const facetChosen = !needsFacet || this.recallFacet !== null;
    const facetStrip = needsFacet ? `
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px">
        ${memoryFacets().map(f => {
          const sel = this.recallFacet === f.id;
          const tone = signOf(f.id).color;
          return `<button data-mem-facet="${f.id}" aria-pressed="${sel}" ${!view || this.recallBatch.active ? 'disabled' : ''}
            style="position:relative;overflow:hidden;flex:1 1 94px;min-width:0;overflow-wrap:anywhere;text-align:left;padding:4px 6px;
            background:${sel ? tone + '1c' : '#1c1824'};border:1px solid ${sel ? tone : '#3a3644'};
            border-radius:4px;cursor:var(--cursor-point, pointer)">
            ${sel ? '<canvas aria-hidden="true" width="320" height="120" class="recall-trace"></canvas>' : ''}
            <span style="display:flex;gap:4px;align-items:center;font-size:11px;font-weight:bold;color:${sel ? tone : '#d8d0c0'}">${facetMark(f.id)} ${f.label}</span>
            <div style="font-size:9px;color:#9a94a8">${f.attrs.map(a => a.label).join(' · ')}</div>
          </button>`;
        }).join('')}
      </div>
      ` : '';
    const chipStyle = 'display:inline-flex;align-items:center;gap:3px;padding:1px 5px;margin:1px 2px;'
      + 'background:#241d2e;border:1px solid #4a3a5a;border-radius:8px;font-size:9px';
    const revealHtml = (reveal: { name: string; color: string; sockets: number; itemUid: number; id: string; kind: string }): string =>
      `<div data-recall-result style="margin-top:2px;font-size:10px;color:${reveal.color}">
        <span class="ability-icon-holder" style="display:inline-flex;width:14px;height:14px;border-radius:2px;background:${reveal.color}33;border:1px solid ${reveal.color};
          align-items:center;justify-content:center;font-size:6px;vertical-align:middle">${skillIconSvg(reveal.kind === 'support' ? supportIconFace(reveal) : SKILLS[reveal.id] ?? {id:reveal.id,name:reveal.name,color:reveal.color},14)}</span>
        ${reveal.kind === 'support' && SUPPORTS[reveal.id] ? inspectionLink(supportReferenceKey(reveal.id), reveal.name) : SKILLS[reveal.id] ? inspectionLink(skillReferenceKey(reveal.id), reveal.name) : esc(reveal.name)}${reveal.sockets ? ` <span style="color:#9a94a8">${'◆'.repeat(reveal.sockets)}</span>` : ''}
        ${seat.meta.items.some(i=>i.uid===reveal.itemUid && i.gem) ? `<button data-mem-find="${reveal.itemUid}" style="margin-left:6px;padding:3px 7px;font-size:10px">View in bag</button>` : ''}</div>`;
    const portraitOf = (def: MonsterDef | undefined, key: string): string =>
      `<span data-recall-source="${esc(key)}">
        ${def ? this.monsterPortraitHtml(def, false, 42) : memoryWisp(mk.color, 36)}
        <canvas data-recall-echo width="192" height="192" aria-hidden="true"></canvas>
      </span>`;
    const rows = groups.map(g => {
      const def = MONSTERS[g.d];
      const reveal = this.recallReveals.get(g.key);
      // THE LEAN CHIPS — the row's honest odds face (§3b): the kit skills
      // as their own icon chips × the kit mult; a kit that teaches nothing
      // shows its gemBias tag chips at the standing ×2.5; neither → the
      // wide pool, plain. The engine derived these from the same fold the
      // cut rolls.
      const chips = g.rung === 'pinned' && g.pin
        // THE PROMISE's row: the sealed gem IS the odds face — one chip, the
        // grant itself (and its pinned grade where the spoil named one).
        ? `<span style="${chipStyle}" title="${esc(g.pin.name)} — ${MEMORY_CFG.strings.pinned} this very memory">
            <span class="ability-icon-holder" style="width:12px;height:12px;border-radius:2px;background:${g.pin.color}33;border:1px solid ${g.pin.color};
              display:inline-flex;align-items:center;justify-content:center;font-size:6px;color:${g.pin.color}">${skillIconSvg(g.pin.kind === 'support' ? supportIconFace(g.pin) : SKILLS[g.pin.id] ?? g.pin,12)}</span>
            <span style="color:${g.pin.rarity ? SKILL_RARITIES[g.pin.rarity].color : '#c8bce0'}">${g.pin.kind === 'support' && SUPPORTS[g.pin.id] ? inspectionLink(supportReferenceKey(g.pin.id), g.pin.name) : SKILLS[g.pin.id] ? inspectionLink(skillReferenceKey(g.pin.id), g.pin.name) : esc(g.pin.name)}${g.pin.rarity ? ` · ${SKILL_RARITIES[g.pin.rarity].label}` : ''}</span></span>`
        : needsFacet
        ? `<span style="color:#5a5668;font-size:9px">the committed facet decides</span>`
        : g.rung === 'kit'
          ? g.kit.map(c => `<span style="${chipStyle}" title="${c.name} — ×${c.mult} lean">
              <span class="ability-icon-holder" style="width:12px;height:12px;border-radius:2px;background:${c.color}33;border:1px solid ${c.color};
                display:inline-flex;align-items:center;justify-content:center;font-size:6px;color:${c.color}">${skillIconSvg(SKILLS[c.id] ?? c,12)}</span>
              <span style="color:#c8bce0">×${c.mult}</span></span>`).join('')
          : g.rung === 'bias'
            ? g.tags.map(t => `<span style="${chipStyle}" title="tag lean — ×${GEM_DROP_CFG.biasMult}">
                <span style="color:#b8a2e8">#${t}</span><span style="color:#c8bce0">×${GEM_DROP_CFG.biasMult}</span></span>`).join('')
            : `<span style="color:#5a5668;font-size:9px">the wide pool</span>`;
      // THE REVEAL (§3b): the row flips to the granted skill — icon, name,
      // rarity color, socket pips — until the next press re-arms it.
      const revealLine = reveal ? revealHtml(reveal) : '';
      const canRecall = !refusal && facetChosen && !this.recallBatch.active;
      return `<div class="recall-row" style="order:${this.recallMotion.order(g.key)}">
        ${portraitOf(def, g.key)}
        <div style="flex:1;min-width:0">
          <div style="font-size:11px;color:#e0d8c8">${esc(g.name)} <span style="color:#9a94a8">×${g.count}</span></div>
          <div>${chips}</div>${revealLine}
        </div>
        <button data-mem-recall="${esc(g.key)}" ${canRecall ? '' : 'disabled'}
          ${refusal || !facetChosen ? `title="${esc(refusal ?? MEMORY_CFG.strings.noFacet)}"` : ''}
          style="padding:4px 10px;font-size:10px;background:${canRecall ? '#2a2138' : '#1a1722'};
          border:1px solid ${canRecall ? mk.color : '#3a3644'};border-radius:4px;
          color:${canRecall ? '#e8e0f8' : '#5a5668'};cursor:var(--cursor-point, pointer)">${view?.gate
            ? '<span style="opacity:0">RECALL</span><canvas class="recall-trace" data-recall-block aria-hidden="true" width="200" height="80"></canvas>'
            : 'RECALL'}</button>
      </div>`;
    }).join('');
    // A SPENT group keeps its reveal row (portrait + the grant, no button):
    // the last unit's answer must outlive the group it emptied, or the
    // reveal event eats itself.
    const spent = [...this.recallReveals.entries()]
      .filter(([key]) => !groups.some(g => g.key === key))
      .map(([key, reveal]) => {
        // A reveal is keyed by GROUP KEY; the dropper id is its head (a
        // pinned promise's key carries the gem after the bar).
        const d = key.split('|')[0];
        const def = MONSTERS[d];
        return `<div class="recall-row" style="order:${this.recallMotion.order(key)}">
          ${portraitOf(def, key)}
          <div style="flex:1;min-width:0">
            <div style="font-size:11px;color:#8a8678">${esc(memoryProvenanceLabel(d, def?.name))} <span style="color:#5a5668">— spent</span></div>
            ${revealHtml(reveal)}
          </div>
        </div>`;
      }).join('');
    // Keep the header and batch control mounted while results change, so a
    // pointer-down/up or keyboard focus cannot be lost to the next reveal.
    if (!this.recallMenu.querySelector('[data-memory-body]')) {
      this.recallMenu.innerHTML = `${this.closeGlyphHtml()}
        <h2 class="recall-title"><span data-memory-title></span></h2>
        <div class="recall-toolbar"><button data-mem-all type="button" style="min-width:5.5em">Open all</button>
          ${recallStatus}</div>
        <div data-memory-body></div>`;
      this.recallMenu.querySelector('[data-mem-all]')!.addEventListener('click', () => {
        if (this.recallBatch.active) {
          this.recallBatch.stop();
          this.recallMotion.cancel();
        }
        else this.recallBatch.start(this.getWorld(), this.panelSeat(this.recallMenu), this.recallUid, this.recallFacet ?? undefined);
        this.refreshRecall();
      });
    }
    const title = this.recallMenu.querySelector<HTMLElement>('[data-memory-title]')!;
    title.style.color = mk.color;
    title.textContent = mk.name.replace(/Memory$/, 'Memories') + ' · ' + total + ' held';
    const all = this.recallMenu.querySelector<HTMLButtonElement>('[data-mem-all]')!;
    all.textContent = this.recallBatch.active ? 'Stop' : 'Open all';
    all.disabled = !this.recallBatch.active && (!total || !facetChosen);
    all.title = this.recallBatch.active ? 'Stop opening this pouch.'
      : 'Open every Memory in this pouch. Pauses when the bag is full and resumes when space is available.';
    const body = this.recallMenu.querySelector<HTMLElement>('[data-memory-body]')!;
    body.innerHTML = `
      <div data-memory-purpose style="font-size:11px;line-height:1.5;color:#c8bce0;margin-bottom:6px">${esc(mk.recallDescription)}</div>
      ${facetStrip}
      <div style="display:flex;flex-direction:column">${rows}${spent}</div>`;
    this.recallMenu.querySelectorAll<HTMLElement>('[data-mem-find]').forEach(el => {
      el.addEventListener('click', () => {
        const owner=this.panelSeat(this.recallMenu), uid=Number(el.dataset.memFind);
        if (!owner.meta.items.some(i=>i.uid===uid && i.gem) || !this.openInventory(owner.id)) return;
        this.closeRecall();
        this.memFlash.set(uid,Date.now()+1700); this.refreshInventory();
      });
    });
    this.recallMenu.querySelectorAll<HTMLElement>('[data-mem-facet]').forEach(el => {
      el.addEventListener('click', () => {
        this.recallBatch.stop();
        this.recallMotion.choose(el.dataset.memFacet!);
        this.recallFacet = el.dataset.memFacet!;
        this.refreshRecall();
      });
    });
    this.recallMenu.querySelectorAll<HTMLElement>('[data-mem-recall]').forEach(el => {
      el.addEventListener('click', () => {
        const dropper = el.dataset.memRecall!;
        const got = requestMemoryRecall(this.getWorld(), this.panelSeat(this.recallMenu), this.recallUid,
          dropper, needsFacet ? this.recallFacet ?? undefined : undefined);
        if (got) this.rememberRecall(dropper, got);
        this.refreshRecall();
        if (this.inventoryOpen) this.refreshInventory();
      });
    });
    this.paintPortraitsIn(this.recallMenu);
    this.recallMotion.sync(this.recallMenu, view, this.recallFacet, needsFacet, this.recallBatch.active);
    this.placeRecall();
  }

  refreshFont(): void {
    if (!this.fontOpen) return;
    const world = this.getWorld();
    const seat = this.panelSeat(this.fontMenu);
    const m = seat.meta;
    // Walking away closes the screen (the station panels' proximity law).
    if (!world.nearFont(seat)) { this.closeFont(); return; }

    const treesOpen = [...m.knownSkills.values()].some(inst => inst.def.tree && !world.memorySecondaryRefusal(inst.def.id));
    if (this.fontTab === 'reset' && !treesOpen) this.fontTab = 'merge';

    const lastRite = world.lastFont?.get(seat);
    const detail = lastRite ? esc(riteDetails(lastRite)) : '';
    const tabBtn = (id: typeof this.fontTab, label: string): string =>
      `<button class="book-tab ${this.fontTab === id ? 'active' : ''}" data-fonttab="${id}">${label}</button>`;
    const wallet = ABILITY_ESSENCES.map(d =>
      `<span style="color:${d.color};margin-right:8px" title="${d.label}">${d.glyph} ${m.abilityEssences[d.id] ?? 0}</span>`).join('');

    let body = '';
    if (this.fontTab === 'merge') {
      const groups = new Map<string, { def: SkillDef; rarity: SkillRarity }>();
      for (const item of m.items) {
        const p = skillGemPayloadOf(item), def = p && SKILLS[p.skillId];
        if (p && def) groups.set(p.skillId + ':' + p.rarity, { def, rarity: p.rarity });
      }
      const rows = [...groups.values()]
        .filter(g => g.rarity === 'legendary' ? SKILL_EMPOWERMENT.enabled : FONT_CFG.merge[g.rarity] !== undefined)
        .sort((a, b) => a.def.name.localeCompare(b.def.name))
        .map(g => {
          const plan = skillMergePlan(m.items, g.def.id, g.rarity);
          const result = plan.result;
          const ready = !plan.refusal && !!result;
          const preview = result
            ? plan.need + '× ' + g.def.name + ' (' + SKILL_RARITIES[g.rarity].label + ') → ' + skillInstanceName(result)
              + ' (' + SKILL_RARITIES[result.rarity!].label + '), level ' + result.level
            : plan.available + '/' + plan.need + ' carried — ' + plan.refusal;
          const barred = plan.barred ? ' · ' + plan.barred + ' locked or granted' : '';
          const reward = result && empowermentRank(result)
            ? '<div style="color:#e8b878;font-size:10px">' + empowermentPoints(result) + ' passive-only point' + (empowermentPoints(result) === 1 ? '' : 's') + ' from empowerment'
              + (hasEmpowermentPassive(result.def) ? '' : ' · banked until this art has a passive slot') + '</div>' : '';
          return '<div class="skill-entry" style="border-left:3px solid ' + SKILL_RARITIES[g.rarity].color + '">'
            + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">'
            + '<span style="font-size:11px">' + esc(preview + barred) + '</span>'
            + '<button data-fontmerge="' + g.def.id + ':' + g.rarity + '" ' + (ready ? '' : 'disabled') + '>'
            + (g.rarity === 'legendary' ? 'Empower' : 'Reforge') + '</button></div>' + reward
            + '<div style="font-size:9px;color:#8a8678">' + (g.rarity === 'legendary'
              ? 'Keeps the highest-rank copy’s tree, inscriptions and attunement. Donor inscriptions return to your bag; overflow drops at your feet.'
              : 'Keeps the highest input level. Inscriptions return to your bag; overflow drops at your feet.') + '</div></div>';
        }).join('');
      body = rows || '<div style="color:#8a8678;font-size:11px">Carry matching Art Memories to reforge them. Matching legendary copies can be empowered.</div>';
    } else if (this.fontTab === 'convert') {
      body = ABILITY_ESSENCES.slice(0, -1).map((lo, i) => {
        const hi = ABILITY_ESSENCES[i + 1];
        const canUp = (m.abilityEssences[lo.id] ?? 0) >= FONT_CFG.convertUp;
        const canDown = (m.abilityEssences[hi.id] ?? 0) >= 1;
        return `<div class="skill-entry" style="border-left:3px solid ${hi.color}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span style="font-size:11px">${FONT_CFG.convertUp}× <span style="color:${lo.color}">${lo.glyph} ${lo.label}</span>
              → 1× <span style="color:${hi.color}">${hi.glyph} ${hi.label}</span></span>
            <button data-fontconv="${lo.tier}:up" ${canUp ? '' : 'disabled'}>Refine</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:2px">
            <span style="font-size:11px">1× <span style="color:${hi.color}">${hi.glyph} ${hi.label}</span>
              → ${FONT_CFG.convertDown}× <span style="color:${lo.color}">${lo.glyph} ${lo.label}</span></span>
            <button data-fontconv="${hi.tier}:down" ${canDown ? '' : 'disabled'}>Break down</button>
          </div>
        </div>`;
      }).join('')
        + `<div style="font-size:9px;color:#6a6478;margin-top:4px">Deliberately lossy both ways — conversion never beats farming at depth.</div>`;
    } else {
      const why = world.swapRefusal(seat, 'socket');
      const rows = [...m.knownSkills.values()]
        .filter(inst => inst.treeNodes?.length && !world.memorySecondaryRefusal(inst.def.id))
        .map(inst => {
          const cost: AbilityCost = { tier: essenceTierForLevel(inst.level), count: FONT_CFG.reset.count };
          const dd = abilityEssenceOfTier(cost.tier);
          const afford = world.canAffordAbilityEssence(seat, cost);
          const branch = treeSpentBranch(inst);
          const n = inst.treeNodes!.length;
          const preview = `${skillInstanceName(inst)} — ${branch ? `the ${branch.name} path, ` : ''}${n} spent point${n === 1 ? '' : 's'} refunded for ${cost.count}× ${dd.label}`;
          const refusal = why ?? (afford ? null : `the ritual asks ${cost.count}× ${dd.label}`);
          return `<div class="skill-entry" style="border-left:3px solid ${inst.def.color}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span style="font-size:11px">${preview}</span>
              <button data-fontreset="${inst.def.id}" ${refusal ? `disabled title="${esc(refusal)}"` : ''}>
                ↺ Unmake (${this.abilityCostText(cost)})</button>
            </div>
            ${refusal ? `<div style="font-size:9px;color:#8a8678">${refusal}</div>` : ''}
          </div>`;
        }).join('');
      body = rows || `<div style="color:#8a8678;font-size:11px">No spent Ability points to unmake.
        The ritual refunds an art's WHOLE tree (never node-wise), priced in its current band.</div>`;
    }

    this.fontMenu.innerHTML = `
      ${this.closeGlyphHtml()}<h2 style="color:#b06bd4" ${detail ? `title="${detail}" aria-description="${detail}"` : ''}>Sacrificial Font</h2>
      <div style="font-size:11px;color:#8a8678;margin-bottom:6px">
        Memories merged, essences broken, choices unmade. &nbsp;${wallet}</div>
      <div class="book-tabs" style="margin-bottom:8px">
        ${tabBtn('merge', 'Merge')}${tabBtn('convert', 'Convert')}${treesOpen ? tabBtn('reset', 'Reset') : ''}
      </div>
      ${body}
      <div class="bind-btns panel-foot">
        ${FONT_CFG.passiveRespec.enabled ? `<button data-fontpassives ${world.passiveRefundRefusal(seat) ? 'disabled' : ''}>Refund passives</button>` : ''}
        <button data-fontclose>Leave the font</button></div>`;

    const q = <T extends HTMLElement>(sel: string): T[] => [...this.fontMenu.querySelectorAll<T>(sel)];
    const perform = (btn: HTMLButtonElement, selector: string, action: import('../net/intent').MetaAction): void => {
      const prior = world.lastFont?.get(seat), contact = btn.getBoundingClientRect();
      const tab = this.fontTab;
      this.requestMemory(this.fontMenu, selector, action, () => {
        this.refreshFont();
        if (this.inventoryOpen) this.refreshInventory();
      });
      const cue = world.lastFont?.get(seat);
      if (!cue || cue === prior || !this.fontOpen) return;
      this.fontRiteMotion.show(cue, this.fontMenu, contact, () =>
        this.fontOpen && this.fontTab === tab && this.getWorld() === world &&
        this.panelSeat(this.fontMenu) === seat && this.folioDrawn(this.fontMenu) &&
        world.lastFont.get(seat) === cue);
    };
    q<HTMLButtonElement>('button[data-fonttab]').forEach(btn => btn.addEventListener('click', () => {
      this.fontRiteMotion.stop();
      this.fontTab = btn.dataset.fonttab as typeof this.fontTab;
      this.refreshFont();
    }));
    q<HTMLButtonElement>('button[data-fontmerge]').forEach(btn => {
      const [skillId, grade] = btn.dataset.fontmerge!.split(':'), rarity = grade as SkillRarity;
      const selector = `[data-fontmerge="${CSS.escape(btn.dataset.fontmerge!)}"]`;
      this.bindMemoryLimit(this.fontMenu, btn, selector, () => {
        const plan = skillMergePlan(m.items, skillId, rarity);
        if (plan.refusal) return mergeBlock(plan, m.items, skillId, rarity);
      });
      btn.addEventListener('click', () => perform(btn, selector, { t: 'fontMerge', skillId, rarity }));
    });
    q<HTMLButtonElement>('button[data-fontconv]').forEach(btn => {
      const [raw, direction] = btn.dataset.fontconv!.split(':'), tier = Number(raw), dir = direction as 'up' | 'down';
      const selector = `[data-fontconv="${tier}:${dir}"]`;
      this.bindMemoryLimit(this.fontMenu, btn, selector, () => this.shortMemoryCost(seat,
        { tier, count: dir === 'up' ? FONT_CFG.convertUp : 1 }, dir));
      btn.addEventListener('click', () => perform(btn, selector, { t: 'fontConvert', tier, dir }));
    });
    q<HTMLButtonElement>('button[data-fontreset]').forEach(btn => {
      const skillId = btn.dataset.fontreset!, selector = `[data-fontreset="${CSS.escape(skillId)}"]`;
      this.bindMemoryLimit(this.fontMenu, btn, selector, () => {
        const block = world.swapReadiness(seat, 'socket').block;
        if (block) return { kind: block };
        const inst = m.knownSkills.get(skillId);
        if (inst) return this.shortMemoryCost(seat, { tier: essenceTierForLevel(inst.level), count: FONT_CFG.reset.count });
      });
      btn.addEventListener('click', () => perform(btn, selector, { t: 'fontReset', skillId }));
    });
    this.fontMenu.querySelector<HTMLButtonElement>('[data-fontclose]')?.addEventListener('click', () => this.closeFont());
    this.fontMenu.querySelector<HTMLButtonElement>('[data-fontpassives]')?.addEventListener('click', () => {
      this.closeFont();
      if (!this.toggleTree(seat.id, 'show')) return;
      this.treeRefundMode = true;
      this.refreshTree();
      if (!this.treeFullWindow) this.folio.front('passives');
      this.folioStrip.update();
    });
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

  private memorySellPopup: HTMLDivElement | null = null;

  /** Does THIS pouch's sale want the prompt? From MEMORY_CFG.sell.confirmFrom
   *  units up, while the setting stands ON. */
  private memorySalePromptDue(item: ItemInstance): boolean {
    return !!item.mem && item.mem.length >= MEMORY_CFG.sell.confirmFrom && this.getSettings().confirmMemorySale;
  }

  closeMemorySellPrompt(): void {
    if (this.memorySellPopup) this.panelSeatIds.delete(this.memorySellPopup);
    this.memorySellPopup?.remove();
    this.memorySellPopup = null;
  }

  showMemorySellPrompt(uid: number, seatId?: string): void {
    this.closeMemorySellPrompt();
    const world = this.getWorld();
    const seat = this.couchSeatFor(seatId);
    const item = seat.meta.items.find(i => i.uid === uid);
    if (!item?.mem) return;
    const kind = memoryKindOf(item) ?? 'rough';
    const mk = MEMORY_KINDS[kind];
    const count = item.mem.length;
    const pay = sellMemoryYield(kind, count);
    const pop = document.createElement('div');
    pop.className = 'panel';
    pop.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);'
      + 'width:340px;max-width:92vw;z-index:60;font-size:12px';
    pop.innerHTML = `
      ${this.closeGlyphHtml('Keep them')}<h2 style="color:${mk.color}">Sell the whole stack?</h2>
      <div style="font-size:11px;color:#a8a494;margin-bottom:6px">
        <b style="color:${mk.color}">${esc(mk.name)} ×${count}</b> — every memory in the stack sells at once
        for <b style="color:#e8c87a">${this.essCostText(pay)}</b>. Recalled instead, each could become an art or inscription.</div>
      <label style="display:flex;align-items:center;gap:6px;font-size:11px;color:#8a8678;margin:6px 0 8px;cursor:var(--cursor-point, pointer)">
        <input type="checkbox" data-memsell-quiet> Don't ask again (Options → Gameplay → Confirm Memory Sales)</label>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button data-memsell-go>⚙ Sell ×${count}</button>
        <button data-memsell-keep>Keep them</button>
      </div>`;
    document.body.appendChild(pop);
    this.memorySellPopup = pop;
    this.panelSeatIds.set(pop, seat.id);
    const quiet = pop.querySelector<HTMLInputElement>('[data-memsell-quiet]');
    // The checkbox is a preference, not a verdict: ticked, it stands the
    // prompt down whichever button follows (the Options row shows it OFF).
    const applyQuiet = (): void => {
      if (!quiet?.checked) return;
      this.getSettings().confirmMemorySale = false;
      this.saveSettings();
    };
    pop.querySelector<HTMLButtonElement>('[data-memsell-go]')?.addEventListener('click', () => {
      applyQuiet();
      this.closeMemorySellPrompt();
      this.onSalvage(this.inventory, this.inventory.querySelector<HTMLElement>('[data-salv-uid="'+uid+'"]'), () => {
        world.requestMeta({ t: 'salvageItem', uid, lane: 'sell' });
        hideTooltip();
        this.refreshInventory();
        this.refreshSalvage();
        this.refreshVendor();
      });
    });
    const keep = (): void => { applyQuiet(); this.closeMemorySellPrompt(); };
    pop.querySelector<HTMLButtonElement>('[data-memsell-keep]')?.addEventListener('click', keep);
    pop.querySelector<HTMLButtonElement>('[data-panel-x]')?.addEventListener('click', keep);
  }

  private treePopup: HTMLDivElement | null = null;

  closeTreePopup(): void {
    this.treePopup?.remove();
    this.treePopup = null;
  }

  showTreePopup(seatId: string, skillId: string): void {
    // OPT-IN since 2026-09-11 (her law — show, don't tell): the shown tells
    // stand regardless (the slot's blooming pip, the drawer's pip, the Menu
    // button's roll-up); the chooser opens only for a player who asked.
    if (!this.getSettings().treePrompt || this.treePopup) return;
    const world = this.getWorld();
    const seat = this.couchSeatFor(seatId);
    const inst = seat.meta.knownSkills.get(skillId);
    const tree = inst?.def.tree;
    if (!inst || !tree || world.memorySecondaryRefusal(skillId)) return;
    const spent = inst.treeNodes ?? [];
    const free = treePointBudget(inst).free;
    if (!free) return;
    const chip = (node: SkillTreeNode, branchName?: string): string => {
      if (treeSpentCount(spent, node.id) >= treeInstanceNodeRanks(inst, node.id) || treeNodeRefusal(inst, node.id) !== null) return '';
      return `<button data-poppick="${node.id}" class="gem-chip"
        style="display:block;width:100%;margin:4px 0;padding:8px 10px;text-align:left;border-color:${inst.def.color}"
        title="${esc(node.description ?? node.name)}">
        ${branchName ? `<span style="color:#8a8678">${esc(branchName)} · </span>` : ''}<b>${esc(node.name)}</b>
        ${node.description ? `<div style="font-size:10px;color:#a8a494">${esc(node.description)}</div>` : ''}
      </button>`;
    };
    const graph = treeGraph(inst.def)!;
    const chips = graph.order.map(id => {
      const gn = graph.nodes.get(id)!;
      const limb = treeLimbOfNode(inst.def, id);
      return chip(gn.node, limb ? limb.name : gn.links.length ? undefined : 'lock-free');
    }).join('');
    if (!chips) return; // nothing spendable right now (sealed under the lock)
    const pop = document.createElement('div');
    pop.className = 'panel';
    pop.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);'
      + 'width:360px;max-width:92vw;z-index:60;font-size:12px';
    pop.innerHTML = `
      ${this.closeGlyphHtml('Later')}<h2 style="color:#d8b86a">An Ability Point Awakens</h2>
      <div style="font-size:11px;color:#a8a494;margin-bottom:6px">
        <b style="color:${inst.def.color}">${skillInstanceName(inst)}</b> has grown into a choice
        (${spent.length}/${treePointBudget(inst).total} points placed).
        ${treeSpentBranch(inst) || treeLimbs(inst.def).length < 2 ? '' : 'The first point into a limb SEALS its rivals.'}</div>
      ${chips}
      <div style="margin-top:8px;display:flex;gap:8px;justify-content:flex-end">
        <button data-popopen title="Open the whole tree — spend from there">⟡ Open the tree</button>
        <button data-poplater>Later (the drawer keeps the pip)</button>
      </div>`;
    document.body.appendChild(pop);
    this.treePopup = pop;
    pop.querySelectorAll<HTMLButtonElement>('button[data-poppick]').forEach(btn =>
      btn.addEventListener('click', () => {
        const nodeId = btn.dataset.poppick!;
        const current = seat.meta.knownSkills.get(skillId);
        if (!current || this.getWorld() !== world || this.treePopup !== pop) return;
        const block = world.treePickBlock(seat, current, nodeId);
        if (block && treeSpentCount(current.treeNodes, nodeId) < treeInstanceNodeRanks(current, nodeId)) {
          this.branchMotion.show(pop, () => btn, current, nodeId, block,
            () => this.treePopup === pop && this.getWorld() === world && seat.meta.knownSkills.get(skillId) === current);
          return;
        }
        this.branchMotion.stop();
        const prior = world.lastOath?.get(seat);
        world.requestMeta({ t: 'pickTreeNode', skillId, nodeId });
        const cue = world.lastOath?.get(seat);
        // The chooser closes on commit. A slotted Art can carry the
        // result itself. A benched one uses the original contact point.
        if (cue?.kind === 'tree' && cue !== prior) {
          if (seat.actor.skills.some(inst => inst?.def.id === skillId)) cue.hotbarAt = world.time;
          else this.oathMotion.show(cue, document.body, btn.getBoundingClientRect(),
            () => this.getWorld() === world && world.lastOath.get(seat) === cue && !this.treePopup);
        }
        this.closeTreePopup();
        if (this.inventoryOpen) this.refreshInventory();
      }));
    pop.querySelector<HTMLButtonElement>('[data-poplater]')?.addEventListener('click', () => this.closeTreePopup());
    pop.querySelector<HTMLButtonElement>('[data-popopen]')?.addEventListener('click', () => {
      this.closeTreePopup();
      this.openSkillTree(skillId, seatId);
    });
    pop.querySelector<HTMLButtonElement>('[data-panel-x]')?.addEventListener('click', () => this.closeTreePopup()); // the close glyph (closeGlyphHtml) = Later
  }

  /** Is the breaker's hammer up? (Salvage panel open on its salvage tab,
   *  mode armed.) The INVENTORY half additionally demands both panels
   *  belong to the same couch seat — see salvageLaneFor. */
  private breakArmed(): boolean {
    return this.salvageOpen && this.salvageTab === 'salvage' && this.benchBreakMode && this.folioDrawn(this.salvageMenu);
  }

  /** Which salvage lane is ARMED over this panel, if any: 'break' under the
   *  bench's hammer, 'sell' under a counter's scrap wheel. Both hosts obey
   *  the couch lens rule — the host and the bag must belong to the SAME
   *  seat (seat B's browsing must never break under seat A's hammer) — and
   *  the bench wins a same-seat tie: its lane studies, the wheel only pays. */
  private salvageLaneFor(panel: HTMLElement): 'break' | 'sell' | null {
    if (this.breakArmed() && this.panelSeat(this.salvageMenu) === this.panelSeat(panel)) return 'break';
    if (this.vendorOpen && this.scrapMode && this.folioDrawn(this.vendorMenu) && this.panelSeat(this.vendorMenu) === this.panelSeat(panel)) return 'sell';
    return null;
  }

  /** Cancel the seat's armed inventory verbs, including shelved siblings, so
   *  switching folio tabs cannot silently re-arm a destructive mode. No intent
   *  is sent and no panels close; each mode still re-arms through its toggle. */
  cancelSalvageMode(seatId: string): boolean {
    const armed = [...this.salvageModes].filter(([root, view]) =>
      view.open() && view.armed() && this.panelSeat(root).id === seatId);
    if (!armed.length) return false;
    for (const [, view] of armed) view.setArmed(false);
    if (this.memorySellPopup && this.panelSeat(this.memorySellPopup).id === seatId) this.closeMemorySellPrompt();
    this.endLockHold();
    dndCancel();
    hideTooltip();
    for (const [, view] of armed) view.refresh();
    this.refreshInventory();
    this.applyBreakChrome();
    return true;
  }

  private salvageCancelHint(): string {
    return `Right-click, Esc or ${esc(padDisplay(PAD_CFG.pointer.cancel))} to stop selling/breaking`;
  }

  /** One seam for the salvage-mode cursor dress: the ⚒ rides the bench and
   *  the ⚙ a counter's armed wheel, each spilling onto the (same-seat)
   *  inventory while armed — and every face comes back clean the moment
   *  its mode stands down. */
  private applyBreakChrome(): void {
    this.salvageMenu.style.cursor = this.breakArmed() ? BREAK_CURSOR : '';
    this.vendorMenu.style.cursor = this.vendorOpen && this.scrapMode ? SCRAP_CURSOR : '';
    const lane = this.salvageLaneFor(this.inventory);
    this.inventory.style.cursor = lane === 'break' ? BREAK_CURSOR : lane === 'sell' ? SCRAP_CURSOR : '';
  }

  /** Fold many essence yields into per-tier chips ("12▪ 4◆") — the sweep
   *  buttons' price preview. The lists fed here mirror salvageBulk's own
   *  filters, so the label IS the payout. */
  private essSumText(costs: (EssenceCost | null)[]): string {
    const sum: Partial<Record<EssenceId, number>> = {};
    for (const c of costs) if (c) sum[c.essence] = (sum[c.essence] ?? 0) + c.count;
    return ESSENCE_IDS.filter(id => (sum[id] ?? 0) > 0)
      .map(id => `<span style="color:${ESSENCES[id].color}" title="${ESSENCES[id].label}">${sum[id]}${ESSENCES[id].glyph}</span>`)
      .join(' ');
  }

  /** THE BREAKER'S EYE, portable — the one salvage control cluster every
   *  salvage-capable view composes (the bench's salvage face, a counter's
   *  scrap section): the arm toggle, the lane's teaching line, and THE
   *  SWEEPS, with the keeper's-lock read woven through. The LANE keeps each
   *  view honest — the bench BREAKS (typed essence + study), a counter
   *  SELLS (coarse, no study) — same controls, same laws, never a verb the
   *  host would refuse (World.salvageLane gates break to the bench, sell to
   *  an open scrap counter). Eligible sets mirror the host's salvageBulk
   *  filters exactly: locks skipped, granted sparks out, worn gear
   *  structurally out of reach. */
  private salvageClusterHtml(seat: Seat, lane: 'break' | 'sell', armed: boolean): string {
    const m = seat.meta;
    const sell = lane === 'sell';
    const itemY = sell ? sellItemYield : salvageItemYield;
    const skillY = sell ? sellSkillYield : salvageSkillYield;
    const supY = sell ? sellSupportYield : salvageSupportYield;
    const verb = sell ? 'Sell' : 'Break';
    // THE ONE BAG (M1): gear tiles and gem wrappers share m.items — the
    // sweeps split them exactly as the host's salvageBulk filters do.
    const gemItems = m.items.filter(i => i.gem);
    const gearItems = m.items.filter(i => !i.gem && !i.mem && !i.questId && (!i.relicKey || this.getWorld().canRetireRelics(seat)));
    const gearAll = gearItems.filter(i => !i.locked);
    const gearLocked = gearItems.length - gearAll.length;
    const skillRows = gemItems.flatMap(i => {
      const p = skillGemPayloadOf(i);
      return p ? [{ item: i, p }] : [];
    });
    const skillAll = skillRows.filter(r => !r.item.locked && !r.p.granted);
    const skillLocked = skillRows.filter(r => r.item.locked).length;
    const supRows = gemItems.filter(i => i.gem?.kind === 'support');
    const supAll = supRows.filter(i => !i.locked);
    const supLocked = supRows.length - supAll.length;
    const bulkBtn = (
      cat: 'item' | 'skill' | 'support', label: string,
      yields: (EssenceCost | null)[], rarity?: string, color?: string,
    ): string => {
      const n = yields.length;
      const pay = n ? this.essSumText(yields) : '';
      return `<button data-bulk="${cat}${rarity ? `:${rarity}` : ''}" ${n ? '' : 'disabled'}
        ${color ? `style="border-color:${color};color:${color}"` : ''}
        title="${n ? `${verb} ${n} — locked things are skipped` : 'Nothing eligible'}">
        ${label} (${n})${pay ? ` → ${pay}` : ''}</button>`;
    };
    const keptNote = (n: number): string =>
      n > 0 ? ` <span style="color:#8a8678;font-weight:normal;font-size:10px">· ${n} 🔒 kept aside</span>` : '';
    const toggle = sell
      ? `⚙ ${armed ? 'Scrap wheel ON — click things in your bag to sell them' : 'Flip the scrap wheel (click-to-sell in the bag)'}`
      : `⚒ ${armed ? 'Hammer in hand — click things in your bag to break them' : 'Take up the hammer (click-to-break in the bag)'}`;
    const teaches = sell
      ? `Selling pays Coarse Essence by quality and teaches nothing — the bench's hammer studies, the counter's wheel only pays.
          Worn gear never sells — unequip it first.`
      : `Breaking pays Essence by quality and STUDIES each affix (expertise, on the account, survives death).
          Worn gear never breaks — unequip it first.`;
    const tool = sell ? 'the wheel' : 'the hammer';
    const last = this.getWorld().lastSalvage?.get(seat);
    const details = last?.lane === lane ? esc(lastSalvageDetails(last)) : '';
    return `<div class="bind-btns" style="margin-bottom:6px">
          <button data-breaker ${details ? `title="${details}" aria-description="${details}"` : ''} class="${armed ? 'bound' : ''}">
            ${toggle}</button>
        </div>
        <div class="desc" style="color:#8a8678;font-size:10px;margin-bottom:6px">
          ${armed ? `<div>${this.salvageCancelHint()}.</div>` : ''}
          ${teaches} ${armed ? 'With the mode off, ' : ''}<b>${this.lockGestureText()}</b> on anything carried locks 🔒 it:
          locked things refuse ${tool}, and every sweep below skips them. Granted sparks sit out of sweeps.
        </div>
        <h3>Gear${keptNote(gearLocked)}</h3>
        <div class="bind-btns">
          ${bulkBtn('item', `${verb} all`, gearAll.map(itemY))}
          ${(['common', 'magic', 'rare', 'unique'] as const).map(r => bulkBtn(
            'item', ITEM_RARITIES[r].label, gearAll.filter(i => i.rarity === r).map(itemY),
            r, ITEM_RARITIES[r].color)).join('')}
        </div>
        <h3>Art Memories${keptNote(skillLocked)}</h3>
        <div class="bind-btns">
          ${bulkBtn('skill', `${verb} all`, skillAll.flatMap(r => { const inst = skillOfGemItem(r.item); return inst ? [skillY(inst)] : []; }))}
          ${(['common', 'magic', 'rare', 'legendary'] as const).map(r => bulkBtn(
            'skill', SKILL_RARITIES[r].label,
            skillAll.filter(row => row.p.rarity === r).flatMap(row => { const inst = skillOfGemItem(row.item); return inst ? [skillY(inst)] : []; }),
            r, SKILL_RARITIES[r].color)).join('')}
        </div>
        <h3>Inscription Memories${keptNote(supLocked)}</h3>
        <div class="bind-btns">
          ${bulkBtn('support', `${verb} all`, supAll.flatMap(i => { const g = supportOfGemItem(i); return g ? [supY(g)] : []; }))}
        </div>`;
  }

  /** Wire a composed salvage cluster (the toggle + THE SWEEPS) inside its
   *  hosting view. The host stays sovereign — it owns the armed flag and
   *  its own repaint — and the bag repaints alongside because both verbs
   *  move it. Arming (re)opens the bag beside the counter: the inventory
   *  IS the salvage menu, whichever roof it stands under. */
  private bindSalvageCluster(root: HTMLElement, lane: 'break' | 'sell', view: SalvageModeView): void {
    this.salvageModes.set(root, view);
    const world = this.getWorld();
    root.querySelector<HTMLButtonElement>('button[data-breaker]')?.addEventListener('click', () => {
      view.setArmed(!view.armed());
      if (view.armed() && !this.inventoryOpen) {
        this.toggleInventory(this.panelSeat(root).id);
      }
      view.refresh();
      this.refreshInventory();
    });
    // THE SWEEPS: one blow per category, optionally narrowed to a rarity.
    // The host re-filters (locks, granted, lane) — these buttons only ask.
    [...root.querySelectorAll<HTMLButtonElement>('button[data-bulk]')].forEach(btn => btn.addEventListener('click', () => {
      const [cat, rarity] = btn.dataset.bulk!.split(':') as [
        'item' | 'skill' | 'support',
        ('common' | 'magic' | 'rare' | 'unique' | 'legendary') | undefined,
      ];
      this.onSalvage(root, btn, () => {
        world.requestMeta({ t: 'salvageBulk', cat, rarity, lane });
        view.refresh();
        this.refreshInventory(); // the sweep emptied bag tiles — repaint them
      });
    }));
  }

  /** Resolve against the panel after repaint. Only a new response from this
   * particular request can play, even when the same button is pressed twice. */
  private attemptWorkshop(panel: HTMLElement, apply: () => void): void {
    const world = this.getWorld(), seat = this.panelSeat(panel);
    const prior = world.lastWorkshopBlock?.get(seat);
    this.workshopBlockMotion.stop();
    apply();
    const next = world.lastWorkshopBlock?.get(seat);
    if (next && next !== prior && this.getWorld() === world && this.panelSeat(panel) === seat)
      this.showWorkshopBlock(panel, next);
  }

  private requestFitting(action: Extract<import('../net/intent').MetaAction,
    { t: 'equipItem' | 'unequipItem' | 'dropItem' }>): void {
    this.attemptWorkshop(this.inventory, () => this.getWorld().requestMeta(action));
  }

  private showWorkshopBlock(panel: HTMLElement, block: WorkshopBlock): void {
    const world = this.getWorld(), seat = this.panelSeat(panel);
    this.workshopBlockMotion.show(panel, block, () => this.getWorld() === world &&
      this.panelSeat(panel) === seat && this.folioDrawn(panel));
  }

  /** A disabled button must remain disabled. Only the primary press gets
   * feedback. Hover, focus and the click after a successful craft do nothing. */
  private bindWorkshopLimit(panel: HTMLElement, button: HTMLButtonElement, block: WorkshopBlock): void {
    if (!button.disabled) return;
    button.addEventListener('pointerdown', e => {
      if (e.button === 0 && button.disabled) this.showWorkshopBlock(panel, block);
    });
  }

  private playWorkshop(panel: HTMLElement, kind: WorkshopCue['kind']): void {
    const world = this.getWorld(), seat = this.panelSeat(panel);
    const cue = world.lastWorkshop?.get(seat);
    if (!cue || cue.kind !== kind) return;
    this.workshopMotion.show(cue, panel, () =>
      this.getWorld() === world && world.lastWorkshop.get(seat) === cue &&
      this.panelSeat(panel) === seat && this.folioDrawn(panel));
  }

  private onCargo(panel: HTMLElement, target: HTMLElement | null, apply: () => void): void {
    const world = this.getWorld(), seat = this.panelSeat(panel);
    const prior = world.lastCargo?.get(seat), board = this.bountyBoardId;
    const contact = target?.getBoundingClientRect();
    apply();
    const cue = world.lastCargo?.get(seat);
    if (!contact || !cue || prior === cue) return;
    const bag = panel === this.inventory;
    if (bag) this.salvageMotion.stop();
    else this.slateMotion.stop();
    this.cargoMotion.show(cue, panel, contact, () =>
      this.getWorld() === world && this.panelSeat(panel) === seat && this.folioDrawn(panel)
      && world.lastCargo.get(seat) === cue && (bag
        ? this.inventoryOpen && (!cue.lane || this.salvageLaneFor(panel) === cue.lane)
        : this.bountiesOpen && this.bountyBoardId === board), bag);
  }

  private onSalvage(panel: HTMLElement, target: HTMLElement | null, apply: () => void): void {
    const world = this.getWorld(), seat = this.panelSeat(panel);
    const prior = world.lastSalvage?.get(seat);
    const contact = target?.getBoundingClientRect();
    this.cargoMotion.stop();
    this.onCargo(panel, target, apply);
    const cue = world.lastSalvage?.get(seat);
    if (!contact || !cue || prior === cue) return;
    this.salvageMotion.show(cue, panel, contact, () =>
      this.getWorld() === world && this.panelSeat(panel) === seat && this.folioDrawn(panel)
      && world.lastSalvage.get(seat) === cue);
  }

  refreshSalvage(): void {
    if (!this.salvageOpen) return;
    const world = this.getWorld();
    const seat = this.panelSeat(this.salvageMenu);
    const m = seat.meta;
    const acc = this.getAccount();

    const tabs = `<div class="bind-btns" style="margin-bottom:8px">
      <button data-stab="salvage" class="${this.salvageTab === 'salvage' ? 'bound' : ''}">Salvage</button>
      <button data-stab="craft" class="${this.salvageTab === 'craft' ? 'bound' : ''}">Craft</button>
    </div>`;
    let body: string;

    if (this.salvageTab === 'salvage') {
      // THE BREAKER'S EYE — the bag IS the menu. This face composes the
      // shared cluster (the hammer toggle + THE SWEEPS, salvageClusterHtml)
      // on the BREAK lane; individual breaking happens by clicking things
      // in the inventory beside it (the break cursor marks it).
      body = `<div style="margin-bottom:6px">${this.essWallet(seat)}</div>
        ${this.salvageClusterHtml(seat, 'break', this.benchBreakMode)}`;
    } else {
      const targets = [...m.items, ...Object.values(m.equipped).filter((x): x is ItemInstance => !!x)];
      const targetRows = targets.map(i =>
        `<button data-ctar="${i.uid}" class="${this.craftTargetUid === i.uid ? 'bound' : ''}"
          data-tip="item" data-item-uid="${i.uid}"
          style="color:${ITEM_RARITIES[i.rarity].color}">${i.name}${m.equipped && Object.values(m.equipped).some(w => w?.uid === i.uid) ? ' (worn)' : ''}</button>`,
      ).join(' ') || '<span style="color:#8a8678;font-size:11px">Nothing carried or worn.</span>';
      const target = targets.find(i => i.uid === this.craftTargetUid);
      let chisel = '';
      let affixRows = '<div style="color:#8a8678;font-size:11px">Pick a piece above.</div>';
      if (target) {
        // CHISEL: +1 socket, sharing the crafted-slot budget with affixes.
        const cap = socketCap(ITEM_BASES[target.baseId]?.category ?? 'ring');
        const have = target.sockets?.length ?? 0;
        const chiselable = cap > 0 && have < cap && craftedCount(target) < world.craftSlots();
        const affordChisel = world.canAffordEssence(seat, CRAFT_CFG.socketCost);
        chisel = cap > 0 ? `
          <div class="bind-btns" style="margin:4px 0 8px">
            <button data-chisel="${target.uid}" ${chiselable && affordChisel ? '' : 'disabled'}>
              ⛏ Chisel a socket (${this.essCostText(CRAFT_CFG.socketCost)}) — ${have}/${cap}
              ${!chiselable && have >= cap ? ' · at cap' : !chiselable ? ' · no craft slot' : !affordChisel ? ' · not enough' : ''}</button>
          </div>` : '';
        const slotsLeft = world.craftSlots() - craftedCount(target);
        if (slotsLeft <= 0) {
          affixRows = '<div data-craft-limit style="color:#bfaa86;font-size:11px"><span>This piece holds no more craft.</span></div>';
        } else {
          const options = craftableAffixesFor(target, acc.craftLore, acc);
          affixRows = options.map(o => {
            const cost = CRAFT_CFG.cost(o.rank);
            const afford = world.canAffordEssence(seat, cost);
            return `<div class="skill-entry">
              <div class="name">${o.def.names[o.def.names.length - 1]}
                <span style="color:#c8a84b;font-size:10px">expertise rank ${o.rank}</span></div>
              <div class="bind-btns"><button data-craft="${target.uid}:${o.def.id}" ${afford ? '' : 'disabled'}>
                Craft (${this.essCostText(cost)})${afford ? '' : ' — not enough'}</button></div>
            </div>`;
          }).join('') || '<div style="color:#8a8678;font-size:11px">No studied affix fits this piece yet; salvage more of what you want to learn.</div>';
        }
      }
      const loreRows = Object.entries(acc.craftLore)
        .sort((a, b) => (b[1].rank - a[1].rank) || (b[1].progress - a[1].progress))
        .slice(0, 24).map(([fam]) => {
          const [have, need] = expertiseProgress(acc.craftLore, fam);
          const rank = expertiseRank(acc.craftLore, fam);
          return `<div class="stat-row"><span>${fam}</span>
            <span class="val">${rank > 0 ? `rank ${rank}` : 'unstudied'}${need > 0 ? ` · ${have}/${need}` : ' · MAX'}</span></div>`;
        }).join('') || '<div style="color:#8a8678;font-size:11px">Salvage affixed gear to begin studying.</div>';
      body = `<div style="margin-bottom:6px">${this.essWallet(seat)}</div>
        <div class="desc" style="color:#8a8678;font-size:10px;margin-bottom:6px">
          One crafted line per piece${world.craftSlots() > 1 ? ` (yours: ${world.craftSlots()})` : ''}; expertise raises the roll CEILING; the roll itself stays wild.
        </div>
        <h3>Piece</h3><div class="bind-btns">${targetRows}</div>
        <h3>Craft onto it</h3>${chisel}${affixRows}
        <h3>Expertise <span style="color:#8a8678;font-weight:normal;font-size:10px">— only salvaged lines at or ABOVE your next tier teach you anything</span></h3>${loreRows}`;
    }

    this.salvageMenu.innerHTML = `${this.closeGlyphHtml()}<h2>Salvage Station</h2>${tabs}${body}
      <div class="bind-btns panel-foot"><button data-salv-close>Step away</button></div>`;

    const q = <T extends HTMLElement>(sel: string): T[] => [...this.salvageMenu.querySelectorAll<T>(sel)];
    q<HTMLButtonElement>('button[data-stab]').forEach(btn => btn.addEventListener('click', () => {
      this.salvageTab = btn.dataset.stab as 'salvage' | 'craft';
      this.refreshSalvage();
    }));
    // THE BREAKER'S HAMMER toggle + THE SWEEPS: the shared cluster's verbs,
    // bound on the BREAK lane (bindSalvageCluster).
    this.bindSalvageCluster(this.salvageMenu, 'break', {
      open: () => this.salvageOpen,
      armed: () => this.benchBreakMode,
      setArmed: on => { this.benchBreakMode = on; },
      refresh: () => this.refreshSalvage(),
    });
    q<HTMLButtonElement>('button[data-ctar]').forEach(btn => btn.addEventListener('click', () => {
      this.craftTargetUid = Number(btn.dataset.ctar);
      this.refreshSalvage();
    }));
    for (const btn of q<HTMLButtonElement>('button[data-chisel]:disabled,button[data-craft]:disabled')) {
      const [raw, affix] = (btn.dataset.craft ?? btn.dataset.chisel!).split(':');
      const uid = Number(raw), item = findCarried(seat.meta, uid)?.item;
      if (!item) continue;
      const cap = socketCap(ITEM_BASES[item.baseId]?.category ?? 'ring');
      const cost = affix ? CRAFT_CFG.cost(expertiseRank(acc.craftLore, ITEM_AFFIXES[affix].family)) : CRAFT_CFG.socketCost;
      this.bindWorkshopLimit(this.salvageMenu, btn, !affix && (item.sockets?.length ?? 0) >= cap
        ? { kind: 'sockets', uid, cap }
        : craftedCount(item) >= world.craftSlots() ? { kind: 'budget', uid, cap: world.craftSlots() }
        : { kind: 'funds', uid, cost, affix });
    }
    q<HTMLButtonElement>('button[data-chisel]').forEach(btn => btn.addEventListener('click', () => {
      this.attemptWorkshop(this.salvageMenu, () => this.withInlay(this.salvageMenu, () => {
        world.requestMeta({ t: 'craftSocket', uid: Number(btn.dataset.chisel) });
        this.refreshSalvage();
        this.refreshInventory();
      }));
    }));
    q<HTMLButtonElement>('button[data-craft]').forEach(btn => btn.addEventListener('click', () => {
      // THE SMITHING MINIGAME: the strike-timing bar decides how far the
      // roll lifts toward the unlocked ceiling — skill, not magic-find.
      if (this.minigameActive) return;
      const [uid, affixId] = btn.dataset.craft!.split(':');
      this.minigameActive = true;
      runSmithMinigame(({ score }) => {
        this.minigameActive = false;
        this.attemptWorkshop(this.salvageMenu, () => {
          world.requestMeta({ t: 'craftAffix', uid: Number(uid), affixId, score });
          this.refreshSalvage();
          this.refreshCharSheet(); // a worn-piece craft moves live stats
          this.playWorkshop(this.salvageMenu, 'smith');
        });
      });
    }));
    this.salvageMenu.querySelector<HTMLButtonElement>('[data-salv-close]')?.addEventListener('click', () => this.closeSalvage());
    this.applyBreakChrome();
  }

  // -------------------------------------------------------- the bestiary book
  // The Tracker's ledger: one page per eligible kind in the LIVE registry
  // (data/bestiary.ts derives the list — new monsters bind themselves in).
  // A page darkens to '???' until first blood, then reveals in STUDY TIERS
  // as account-lifetime kills accrue; the full threshold MASTERS it.

  /** The open entry's live-portrait animation frame (0 = none running). */
  private bestiaryAnim = 0;

  showBestiary(seatId?: string): void {
    this.ownPanel(this.bestiaryMenu, this.couchSeatFor(seatId));
    this.bestiaryOpen = true;
    this.bestiaryMenu.classList.remove('hidden');
    this.refreshBestiary();
    this.folio.adopt('bestiary');
  }

  closeBestiary(): void {
    this.bestiaryOpen = false;
    this.bestiaryMenu.classList.add('hidden');
    cancelAnimationFrame(this.bestiaryAnim);
    this.bestiaryAnim = 0;
    dndCancel(); // never strand a lifted page on a closed book
    hideTooltip();
  }

  /** The flat SVG shape-glyph — now the FALLBACK read (undiscovered pages
   *  when BESTIARY_CFG.portrait.undiscovered = 'glyph', and any body the
   *  portrait fabric cannot paint). The real seats draw the portrait fabric. */
  private monsterGlyph(def: MonsterDef, dark: boolean): string {
    const c = dark ? '#3a384c' : def.color;
    const pts: Record<string, string> = {
      diamond: '11,1 21,11 11,21 1,11',
      triangle: '11,2 21,20 1,20',
      square: '3,3 19,3 19,19 3,19',
      kite: '11,1 19,13 11,21 3,13',
      trapezoid: '5,4 17,4 21,19 1,19',
      pentagon: '11,1 21,9 17,20 5,20 1,9',
      hexagon: '6,2 16,2 21,11 16,20 6,20 1,11',
      star: '11,1 13,8 21,8 15,13 17,21 11,16 5,21 7,13 1,8 9,8',
    };
    const body = def.shape === 'oval'
      ? `<ellipse cx="11" cy="11" rx="10" ry="7" fill="${c}"/>`
      : pts[def.shape]
        ? `<polygon points="${pts[def.shape]}" fill="${c}"/>`
        : `<circle cx="11" cy="11" r="9" fill="${c}"/>`;
    return `<svg width="22" height="22" viewBox="0 0 22 22" style="flex:0 0 22px">${body}</svg>`;
  }



  /** A LIVE ACTOR's portrait subject — worn exactly as it stands (collar
   *  tack and all), with its def's dials/worm/parts layered on when the
   *  registry resolves the defId. The companion-roster seat. */
  private portraitSubjectOfActor(a: Actor): PortraitSubject {
    const def = a.defId ? MONSTERS[a.defId] : undefined;
    return portraitSubjectOf({
      id: a.look === def?.look ? def?.id : undefined,
      shape: a.shape, radius: a.radius, color: a.color,
      material: a.material, adorn: a.adorn, look: a.look,
      demonHorns: !!FACTIONS[a.faction ?? '']?.nubHorns,
      portrait: def?.portrait, worm: def?.worm, parts: def?.parts,
      extraParts: a.extraParts,
    }, {
      resolvePart: id => {
        const p = MONSTERS[id];
        return p ? portraitDefOf(p) : undefined;
      },
    });
  }

  /** The canvas a paint pass fills — every portrait seat mints through here
   *  (attr picks the resolver: data-bport = monster def, data-bactor = live
   *  actor, data-bclass = class look). */
  private portraitCanvasHtml(attr: string, size: number, live = false): string {
    const px = Math.round(size * VIS_CFG.portrait.oversample);
    return `<canvas class="b-port${live ? ' b-port-live' : ''}" ${attr} data-bpsize="${size}"
      width="${px}" height="${px}"
      style="width:${size}px;height:${size}px;flex:0 0 ${size}px;vertical-align:middle"></canvas>`;
  }

  /** A kind's portrait tile as row HTML. Dark pages show the true dark
   *  silhouette (or the legacy glyph, by config). */
  private monsterPortraitHtml(def: MonsterDef, dark: boolean, size: number, live = false): string {
    if (dark && BESTIARY_CFG.portrait.undiscovered === 'glyph') return this.monsterGlyph(def, true);
    return this.portraitCanvasHtml(
      `data-bport="${def.id}" data-bpmode="${dark ? 'silhouette' : 'full'}"`, size, live);
  }

  /** A live actor's portrait as row HTML (resolved by the paint pass). */
  private actorPortraitHtml(a: Actor, size: number): string {
    return this.portraitCanvasHtml(`data-bactor="${a.id}"`, size);
  }

  /** A class's hero-look portrait as row HTML (the mercenary roster seat). */
  private classPortraitHtml(cls: ClassDef, size: number): string {
    return this.portraitCanvasHtml(`data-bclass="${cls.id}"`, size);
  }

  /** Fill every portrait canvas a freshly-built panel declared — ONE pass
   *  any refresher may call on its root. A look the fabric cannot paint
   *  leaves its tile blank rather than breaking the panel (the painters
   *  themselves no-op unknown kinds, so this is belt). */
  private paintPortraitsIn(root: HTMLElement): void {
    for (const cv of root.querySelectorAll<HTMLCanvasElement>('canvas.b-port')) {
      try {
        let subject: PortraitSubject | null = null;
        if (cv.dataset.bport) {
          const def = MONSTERS[cv.dataset.bport];
          if (def) subject = bestiarySubject(def);
        } else if (cv.dataset.bactor) {
          const a = this.getWorld().actors.find(x => x.id === Number(cv.dataset.bactor));
          if (a) subject = this.portraitSubjectOfActor(a);
        } else if (cv.dataset.bclass) {
          const cls = CLASSES.find(c => c.id === cv.dataset.bclass);
          if (cls) {
            subject = portraitSubjectOf({
              id: apparitionDefId(cls.id), shape: 'circle', radius: VIS_CFG.portrait.seats.classRadius,
              color: cls.color, look: cls.look,
            });
          }
        }
        if (!subject) continue;
        paintPortrait(cv, subject, {
          size: Number(cv.dataset.bpsize) || BESTIARY_CFG.portrait.row,
          mode: cv.dataset.bpmode === 'silhouette' ? 'silhouette' : 'full',
        });
      } catch { /* a broken look must never break a panel */ }
    }
  }

  /** The open entry's portrait LIVES: wisps play, the body breathes — the
   *  same pure-clock pose math the world draws, on the book's own rAF. One
   *  small canvas, only while the book is open with a selection. */
  private animateBestiaryDetail(): void {
    cancelAnimationFrame(this.bestiaryAnim);
    this.bestiaryAnim = 0;
    if (!BESTIARY_CFG.portrait.animate || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const cv = this.bestiaryMenu.querySelector<HTMLCanvasElement>('canvas.b-port-live');
    if (!cv) return;
    const def = MONSTERS[cv.dataset.bport ?? ''];
    if (!def) return;
    const subject = bestiarySubject(def);
    const tick = (): void => {
      if (!this.bestiaryOpen || !cv.isConnected) { this.bestiaryAnim = 0; return; }
      try {
        drawPortraitInto(cv, subject, performance.now() / 1000);
      } catch { this.bestiaryAnim = 0; return; }
      this.bestiaryAnim = requestAnimationFrame(tick);
    };
    this.bestiaryAnim = requestAnimationFrame(tick);
  }

  refreshBestiary(): void {
    if (!this.bestiaryOpen) return;
    const acc = this.getAccount();
    const list = bestiaryList();
    const per = BESTIARY_CFG.pageSize;
    const pages = Math.max(1, Math.ceil(list.length / per));
    this.bestiaryPage = Math.min(Math.max(0, this.bestiaryPage), pages - 1);
    const totals = bestiaryTotals(acc);
    const leaf = list.slice(this.bestiaryPage * per, (this.bestiaryPage + 1) * per);

    // Pages LIFT when they can LAND: a mastered, attunable page is a drag
    // source (press-drag or click-lift — the fabric's twin gestures) only
    // while a grimoire skill offers a slot to receive it.
    const liftable = this.grimoireSkills().length > 0;
    const rows = leaf.map(def => {
      const kills = bestiaryKills(acc, def.id);
      const need = bestiaryThreshold(def);
      const dark = kills <= 0;
      const done = kills >= need;
      const sel = this.bestiarySel === def.id ? ' sel' : '';
      const pct = Math.min(100, (kills / need) * 100);
      const canLift = liftable && done && spectreAttunable(acc, def);
      return `<div class="b-row${dark ? ' dark' : sel}${canLift ? ' attunable' : ''}" data-bst="${dark ? '' : def.id}"${
        canLift ? ` data-drag="bestiaryForm:${def.id}"` : ''}>
        ${this.monsterPortraitHtml(def, dark, BESTIARY_CFG.portrait.row)}
        <div style="flex:1;min-width:0">
          <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${dark ? '???' : def.name}${def.boss ? ' <span style="color:#e64db4;font-size:9px">BOSS</span>' : ''}
            ${done ? ' <span style="color:#e8c860;font-size:9px">★</span>' : ''}
          </div>
          <div class="b-bar"><i class="${done ? 'done' : ''}" style="width:${pct}%"></i></div>
        </div>
      </div>`;
    }).join('');

    // The open leaf's DETAIL: what the study tier has revealed so far.
    let detail = '<div style="color:#8a8678;font-size:11px;margin-top:6px">Open an entry; knowledge fills in as your line hunts.</div>';
    const def = list.find(d => d.id === this.bestiarySel);
    if (def) {
      const kills = bestiaryKills(acc, def.id);
      const need = bestiaryThreshold(def);
      const reveals = (g: string): boolean => bestiaryReveals(acc, def, g);
      const done = kills >= need;
      const line = (label: string, val: string): string =>
        `<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#8a8678">${label}</span><span>${val}</span></div>`;
      const hidden = (label: string): string =>
        `<div style="display:flex;justify-content:space-between;gap:12px;color:#55536a"><span>${label}</span><span>· · ·</span></div>`;
      const b = def.base;
      let body = line('Studied', `${kills} / ${need} kills${done ? ' — <span style="color:#e8c860">MASTERED</span>' : ''}`);
      body += line('Allegiance', def.faction ?? 'none') + line('Worth', `${def.xp} xp`);
      body += reveals('vitals')
        ? line('Life', String(b.life ?? '—')) + line('Pace', String(b.moveSpeed ?? '—'))
        : hidden('Vitals');
      if (reveals('arts')) {
        const arts = def.skills.map(s => SKILLS[s]?.name ?? s).join(', ') || 'tooth and claw';
        body += line('Accuracy', String(b.accuracy ?? '—')) + line('Arts', arts);
      } else body += hidden('Arts');
      if (reveals('hide')) {
        body += line('Armor', String(b.armor ?? 0)) + line('Evasion', String(b.evasion ?? 0));
        // HEFT (the mass fabric): the def's resolved resting weight — the
        // same derivation the spawn fold uses (radius × material density ×
        // heft, unless base.weight pins it) — read out as a tier word.
        // "Can I shove this?" answered before the first attempt.
        const defWeight = b.weight ?? (
          Math.pow(def.radius / DEFENSE_CFG.weight.refRadius, DEFENSE_CFG.weight.radiusPow)
          * defDensity(def) * (def.heft ?? 1));
        body += line('Heft', heftTierOf(defWeight));
        const quirks = (def.mods ?? [])
          .map(m => STAT_DEFS[m.stat]?.label ?? m.stat).join(', ');
        if (quirks) body += line('Quirks', quirks);
      } else body += hidden('Hide & quirks');
      if (done) {
        body += `<div style="margin-top:6px;color:${spectreAttunable(acc, def) ? '#a8d8a0' : '#8a8678'};font-size:10px">
          ${spectreAttunable(acc, def)
            ? (this.grimoireSkills().length
              ? '★ Mastered: drag this page (or click to lift it) onto a Spectre slot above to attune.'
              : '★ Mastered: a Spectre art, once learned, binds this form here at the book.')
            : '★ Mastered: too mighty a form for spectral binding.'}</div>`;
      }
      // The STUDY PORTRAIT: the creature itself, large and alive, beside its
      // revealed page — the intimate read the tiers were building toward.
      detail = `<div style="border:1px solid #3a3a52;border-radius:4px;padding:8px;margin-top:8px;background:rgba(20,20,30,0.5)">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
          ${this.monsterPortraitHtml(def, false, BESTIARY_CFG.portrait.detail, true)}
          <div style="flex:1;min-width:0"><b style="font-size:14px">${def.name}</b>${
            def.boss ? ' <span style="color:#e64db4;font-size:10px">BOSS</span>' : ''}
            <div style="color:#8a8678;font-size:10px;margin-top:2px">as it walks the world, drawn from the hunt itself</div>
          </div></div>
        ${body}</div>`;
    }

    // The RELEASE counter: bonded companions present themselves at the fire
    // (the only place a bond may be undone — the whistle never unbinds).
    // Couch: the fire shows the OPENER's bonds (the seat that dwelt here).
    const world = this.getWorld();
    const bestiarySeat = this.panelSeat(this.bestiaryMenu);
    const companions = world.actors.filter(a => a.companion && !a.dead && a.owner === world.seatHero(bestiarySeat));
    const release = companions.length ? `
      <div style="border-top:1px solid #2a2a3a;margin-top:8px;padding-top:6px">
        <div style="color:#a8c87a;font-size:11px;margin-bottom:4px">Bonded companions</div>
        ${companions.map(c => `<div class="bind-btns" style="margin:2px 0;display:flex;align-items:center;gap:7px">
          ${this.actorPortraitHtml(c, BESTIARY_CFG.portrait.companion)}
          <span style="font-size:11px;flex:1;min-width:0">${c.name}${c.downed ? ' <span style="color:#e8a860">(down)</span>' : ''} — Lv ${c.level}</span>
          <button data-untame="${c.id}">Release to the wild</button></div>`).join('')}
      </div>` : '';

    // THE GRIMOIRE STRIP — the binding site itself. One slot per learned
    // grimoire-summon INSTANCE (two Spectre gems, two slots, two forms);
    // a mastered page dropped here attunes THAT copy, the ✕ releases it.
    // Only rendered when a slot exists — the book stays a pure ledger for
    // everyone else. The engine gate (attuneAtBook) lives in World, not
    // here; the strip is merely where the targets are.
    const grimSkills = this.grimoireSkills();
    const grim = grimSkills.length ? `
      <div style="border:1px solid #4a3a5a;border-radius:4px;padding:6px 8px;margin-bottom:6px;background:rgba(30,24,40,0.45)">
        <div style="color:#c8a8ff;font-size:10px;margin-bottom:3px">
          SPECTRE GRIMOIRE: forms bind here, at the open book. In the field you fight with what you carried out.
        </div>
        ${grimSkills.map(inst => {
          const form = inst.attunedForm ? MONSTERS[inst.attunedForm] : undefined;
          return `<span class="spec-slot" data-drop="spectreSlot:${inst.def.id}">
            <span style="color:${inst.def.color};font-size:10px">${skillInstanceName(inst)} Lv ${inst.level}</span>
            ${form
              ? `${this.monsterPortraitHtml(form, false, BESTIARY_CFG.portrait.grimoire)} <span style="color:#a8d8a0">${form.name}</span>
                 <button data-slot-release="${inst.def.id}" title="Release the attunement (back to corpse-reading)">✕</button>`
              : '<span class="empty">drag a mastered ★ form here</span>'}
          </span>`;
        }).join('')}
      </div>` : '';

    this.bestiaryMenu.innerHTML = `
      ${this.closeGlyphHtml()}<h2 style="margin-bottom:2px">The Tracker's Bestiary</h2>
      <div style="color:#8a8678;font-size:10px;margin-bottom:6px">
        ${totals.sighted} of ${totals.pages} kinds sighted · ${totals.mastered} mastered; knowledge is the account's, and outlives you.
      </div>
      ${grim}
      <div class="b-grid">${rows}</div>
      <div class="bind-btns" style="display:flex;justify-content:space-between;align-items:center">
        <button data-bpage="-1" ${this.bestiaryPage <= 0 ? 'disabled' : ''}>◀ Prev</button>
        <span style="color:#8a8678;font-size:10px">leaf ${this.bestiaryPage + 1} / ${pages}</span>
        <button data-bpage="1" ${this.bestiaryPage >= pages - 1 ? 'disabled' : ''}>Next ▶</button>
      </div>
      ${detail}
      ${release}
      <div class="bind-btns panel-foot"><button data-bst-close>Close the book</button></div>`;

    const q = <T extends HTMLElement>(sel: string): T[] => [...this.bestiaryMenu.querySelectorAll<T>(sel)];
    q<HTMLElement>('[data-bst]').forEach(el => el.addEventListener('click', () => {
      if (!el.dataset.bst) return; // a dark page holds its secrets
      this.bestiarySel = el.dataset.bst;
      this.refreshBestiary();
    }));
    q<HTMLButtonElement>('button[data-bpage]').forEach(btn => btn.addEventListener('click', () => {
      this.bestiaryPage += Number(btn.dataset.bpage);
      this.refreshBestiary();
    }));
    q<HTMLButtonElement>('button[data-untame]').forEach(btn => btn.addEventListener('click', () => {
      world.requestMeta({ t: 'untameCompanion', actorId: Number(btn.dataset.untame) });
      this.refreshBestiary();
    }));
    // Release an attuned form (the slot's ✕) — same intent lane as the drop,
    // formId '' releases; the engine's binding-site gate rules here too.
    q<HTMLButtonElement>('button[data-slot-release]').forEach(btn => btn.addEventListener('click', () => {
      world.requestMeta({ t: 'attuneSpectre', skillId: btn.dataset.slotRelease!, formId: '' });
      this.refreshBestiary();
      if (this.inventoryOpen) this.refreshInventory();
    }));
    this.bestiaryMenu.querySelector<HTMLButtonElement>('[data-bst-close]')?.addEventListener('click', () => this.closeBestiary());

    // The HTML above declared its portrait canvases — fill them from the
    // fabric's tile cache, then set the open entry's portrait breathing.
    this.paintPortraitsIn(this.bestiaryMenu);
    this.animateBestiaryDetail();
  }

  // ------------------------------------------------------------ oracle stone

  showOracle(seatId?: string): void {
    this.ownPanel(this.oracleMenu, this.couchSeatFor(seatId));
    if (!this.inventoryOpen) this.openInventory(this.panelSeat(this.oracleMenu).id);
    this.oracleOpen = true;
    this.oracleMenu.classList.remove('hidden');
    this.refreshOracle();
    this.folio.adopt('oracle');
  }

  closeOracle(): void {
    dndCancel();
    this.oracleOpen = false;
    this.oracleMenu.classList.add('hidden');
    this.oracleTargetUid = null;
    hideTooltip();
  }

  refreshOracle(): void {
    if (!this.oracleOpen) return;
    const world = this.getWorld();
    const seat = this.panelSeat(this.oracleMenu);
    const m = seat.meta;
    const targets = [...m.items, ...Object.values(m.equipped).filter((x): x is ItemInstance => !!x)]
      .filter(i => i.affixes.some(a => !a.crafted));
    const targetRows = targets.map(i =>
      `<button data-otar="${i.uid}" class="${this.oracleTargetUid === i.uid ? 'bound' : ''}"
        data-tip="item" data-item-uid="${i.uid}"
        style="color:${ITEM_RARITIES[i.rarity].color}">${i.name}</button>`,
    ).join(' ') || '<span style="color:#8a8678;font-size:11px">Nothing you carry bears a natural affix.</span>';
    const target = targets.find(i => i.uid === this.oracleTargetUid);
    let affixRows = '<div style="color:#8a8678;font-size:11px">Lay a piece on the stone (pick one above).</div>';
    if (target) {
      const cost = oracleRerollCost(target.rarity);
      const afford = world.canAffordEssence(seat, cost);
      affixRows = target.affixes.map((a, idx) => {
        const def = ITEM_AFFIXES[a.id];
        const tierDef = def?.tiers[a.tier];
        if (!def || !tierDef) return '';
        const line = def.lines.map((ln, i) =>
          formatModLine(ln, affixLineValue(a, tierDef, ln, i)),
        ).join(' · ');
        const state = a.crafted ? '<span style="color:#8a8678">bench-work: the stone will not touch it</span>'
          : a.exalted ? '<span style="color:#e69cff">✦ exalted crown: beyond the stone’s reach</span>'
          : a.sealed ? '<span style="color:#b89c6f">◈ sealed weave: bound in the seventh slot</span>'
          : a.locked ? '<span style="color:#8a8678">🔒 sealed: the stone has spoken</span>'
          : `<button data-commune="${target.uid}:${idx}" ${afford ? '' : 'disabled'}>
              Commune (${this.essCostText(cost)})${afford ? '' : ' — not enough'}</button>`;
        return `<div class="skill-entry" data-oracle-line="${target.uid}:${idx}">
          <div class="name" style="font-size:11px">${line}</div>
          <div class="bind-btns">${state}</div>
        </div>`;
      }).join('');
      affixRows += `<div style="color:#8a8678;font-size:10px;margin-top:4px">
        A communed line rerolls within what this item could legally carry, then SEALS forever. Trace well.</div>`;
    }
    const relicDetails = [...this.oracleMenu.querySelectorAll<HTMLDetailsElement>('details[data-relic-details][open]')].map(el => el.dataset.relicDetails);
    const oracleScroll = this.oracleMenu.scrollTop;
    this.oracleMenu.innerHTML = `
      ${this.closeGlyphHtml()}<h2>The Oracle Stone</h2>
      <div class="desc" style="color:#8a8678;font-size:10px;margin-bottom:6px">
        ${this.essWallet()}</div>
      ${oracleReliquaryHtml(world, seat, this.oracleRelicQuery, this.relicStashPage)}
      ${personalStashHtml(world, seat)}
      <h3>Commune with equipment</h3><div class="bind-btns">${targetRows}</div>
      <h3>Lines</h3>${affixRows}
      <div class="bind-btns" style="margin-top:8px"><button data-oracle-close>Step back</button></div>`;

    for (const detail of this.oracleMenu.querySelectorAll<HTMLDetailsElement>('details[data-relic-details]')) detail.open = relicDetails.includes(detail.dataset.relicDetails);
    this.oracleMenu.scrollTop = oracleScroll;

    const q = <T extends HTMLElement>(sel: string): T[] => [...this.oracleMenu.querySelectorAll<T>(sel)];
    const refreshStorage = (): void => { this.refreshOracle(); this.refreshInventory(); this.refreshCharSheet(); };
    const wireRelicResults = (scope: ParentNode): void => {
      scope.querySelectorAll<HTMLButtonElement>('[data-relic-page]').forEach(btn => btn.addEventListener('click', () => {
        this.relicStashPage = Number(btn.dataset.relicPage); this.refreshOracle();
      }));
      scope.querySelectorAll<HTMLElement>('[data-stash-tile]').forEach(tile => tile.addEventListener('contextmenu', ev => {
        ev.preventDefault(); if (dndCarried()) return;
        const uid = Number(tile.dataset.itemUid), equipped = seat.meta.containers.reliquary?.some(i => i.uid === uid);
        this.storageMotion.request(this.oracleMenu, `[data-stash-tile][data-item-uid="${uid}"]`,
          tile.dataset.drag?.startsWith('personalStashTile:') ? { t: 'personalStash', uid, operation: 'take' }
            : { t: 'oracleRelic', uid, operation: equipped ? 'unseat' : 'withdraw' }, refreshStorage);
      }));
      scope.querySelectorAll<HTMLButtonElement>('[data-relic-release]').forEach(btn => btn.addEventListener('click', () => {
        // A deliberate second press, kept inline so the game never opens a native modal.
        if (!btn.dataset.confirmRelease) { btn.dataset.confirmRelease = 'yes'; btn.textContent = RELIC_COPY.releaseConfirm; return; }
        world.requestMeta({ t: 'oracleRelic', uid: Number(btn.dataset.relicRelease), operation: 'release' });
        this.refreshOracle();
      }));
      scope.querySelectorAll<HTMLButtonElement>('button[data-relic-operation]').forEach(btn => btn.addEventListener('click', () => {
        const uid = Number(btn.dataset.relicUid), operation = btn.dataset.relicOperation as 'store' | 'equip' | 'unseat' | 'withdraw';
        this.storageMotion.request(this.oracleMenu, `[data-relic-operation="${operation}"][data-relic-uid="${uid}"]`,
          { t: 'oracleRelic', uid, operation }, refreshStorage);
      }));
    };
    for (const operation of ['store', 'take'] as const) q<HTMLButtonElement>(`[data-personal-stash-${operation}]`).forEach(btn => btn.addEventListener('click', () => {
      const uid = Number(btn.getAttribute(`data-personal-stash-${operation}`));
      const parent = btn.closest('details') ? 'details[data-relic-details="locker"] ' : '';
      this.storageMotion.request(this.oracleMenu, `${parent}[data-personal-stash-${operation}="${uid}"]`,
        { t: 'personalStash', uid, operation }, () => { this.refreshOracle(); this.refreshInventory(); });
    }));
    wireRelicResults(this.oracleMenu);
    const search = this.oracleMenu.querySelector<HTMLInputElement>('[data-relic-search]');
    search?.addEventListener('input', () => {
      this.oracleRelicQuery = search.value;
      const resultsEl = this.oracleMenu.querySelector<HTMLElement>('[data-relic-results]');
      if (!resultsEl) { this.refreshOracle(); return; }
      const openDetails = [...resultsEl.querySelectorAll<HTMLDetailsElement>('details[data-relic-details][open]')].map(el => el.dataset.relicDetails);
      const tpl = document.createElement('template');
      tpl.innerHTML = oracleReliquaryResultsHtml(world, seat, this.oracleRelicQuery, this.relicStashPage);
      const nextResults = tpl.content.firstElementChild as HTMLElement;
      for (const detail of nextResults.querySelectorAll<HTMLDetailsElement>('details[data-relic-details]')) {
        detail.open = openDetails.includes(detail.dataset.relicDetails);
      }
      resultsEl.replaceWith(nextResults);
      wireRelicResults(nextResults);
      if (document.activeElement !== search) search.focus({ preventScroll: true });
    });
    this.oracleMenu.querySelector('[data-oracle-attune]')?.addEventListener('click', () => {
      world.requestMeta({ t: 'oracleAttune' }); this.refreshOracle();
    });
    q<HTMLButtonElement>('button[data-otar]').forEach(btn => btn.addEventListener('click', () => {
      this.oracleTargetUid = Number(btn.dataset.otar);
      this.refreshOracle();
    }));
    if (target) q<HTMLButtonElement>('button[data-commune]:disabled').forEach(btn => {
      this.bindWorkshopLimit(this.oracleMenu, btn, { kind: 'funds', uid: target.uid,
        index: Number(btn.dataset.commune!.split(':')[1]), cost: oracleRerollCost(target.rarity) });
    });
    q<HTMLButtonElement>('button[data-commune]').forEach(btn => btn.addEventListener('click', () => {
      // THE COMMUNION MINIGAME: trace the runes; precision + haste = score.
      if (this.minigameActive) return;
      const [uid, idx] = btn.dataset.commune!.split(':');
      this.minigameActive = true;
      runRuneMinigame(({ score }) => {
        this.minigameActive = false;
        this.attemptWorkshop(this.oracleMenu, () => {
          world.requestMeta({ t: 'rerollAffix', uid: Number(uid), affix: Number(idx), score });
          this.refreshOracle();
          this.refreshCharSheet();
          this.playWorkshop(this.oracleMenu, 'oracle');
        });
      });
    }));
    this.oracleMenu.querySelector<HTMLButtonElement>('[data-oracle-close]')?.addEventListener('click', () => this.closeOracle());
  }

  // ---------------------------------------------------------- vendor screen

  showVendor(seatId?: string): void {
    this.ownPanel(this.vendorMenu, this.couchSeatFor(seatId));
    const world = this.getWorld();
    if (this.panelSeat(this.vendorMenu) === world.localSeat) {
      const speaker = world.actors.find(a => this.conversationShopAvailable(a.id));
      if (speaker && !this.shopVisited(speaker.id)) {
        this.getSettings().npcShopVisits = [...this.getSettings().npcShopVisits, this.shopVisitKey(speaker.id)];
        this.saveSettings();
      }
    }
    this.vendorOpen = true;
    this.vendorTickerRestockAt = world.vendorRestockAt;
    // THE BREAKER'S EYE, abroad (the salvage baseline): arriving at a
    // counter whose scrap gate is open opens the bag beside it — the
    // inventory IS the sell menu — and ARMS the wheel only by THE ARRIVAL
    // CHOICE (SALVAGE_STATION, the one seam the bench reads too; the
    // host's own nearScrapVendor read keeps both honest).
    const scrapHere = this.getWorld().nearScrapVendor(this.panelSeat(this.vendorMenu));
    if (SALVAGE_STATION.autoArm && scrapHere) this.scrapMode = true;
    if (SALVAGE_STATION.openBag && scrapHere && !this.inventoryOpen) this.openInventory(this.panelSeat(this.vendorMenu).id);
    this.vendorMenu.classList.remove('hidden');
    this.refreshVendor();
    this.refreshInventory(); // re-render the bag with the wheel's verbs armed
    // THE LIVE COUNTER: tick the restock countdown IN PLACE (no rebuild —
    // hovers, tooltips and the order-search box all survive); when a restock
    // actually lands the shelves changed, so THAT repaints whole (the search
    // box's focus is preserved through the rebuild).
    if (this.vendorTicker === null) {
      this.vendorTicker = window.setInterval(() => {
        if (!this.vendorOpen) return;
        const world = this.getWorld();
        if (world.vendorRestockAt !== this.vendorTickerRestockAt) { this.refreshVendor(); return; }
        // A cooling writ can become available while the counter stays open.
        for (const bar of this.vendorMenu.querySelectorAll<HTMLProgressElement>('[data-forge-cooling]')) {
          const uid = Number(bar.dataset.forgeCooling);
          const w = world.forgeWrits(this.panelSeat(this.vendorMenu)).find(row => row.uid === uid);
          if (!w) continue;
          bar.value = bar.max - w.restSec;
          if (w.restSec > 0) continue;
          const button = this.vendorMenu.querySelector<HTMLButtonElement>(`[data-forge-begin="${uid}"]`);
          const base = this.vendorMenu.querySelector<HTMLSelectElement>(`[data-forge-base="${uid}"]`);
          if (button && base?.value) button.disabled = false;
          bar.remove();
        }
        for (const el of this.vendorMenu.querySelectorAll<HTMLElement>('[data-vheadline]')) {
          const v = VENDORS.find(x => x.id === el.dataset.vheadline);
          if (v?.headline) el.textContent = `· ${v.headline(world)}`;
        }
      }, 500);
    }
    this.folio.adopt('vendor');
  }

  closeVendor(): void {
    this.forgeMotion.stop();
    this.counterMotion.stop();
    if (this.vendorOpen && this.panelSeat(this.vendorMenu) === this.getWorld().localSeat) this.conversation?.armReentry();
    this.vendorOpen = false;
    this.scrapMode = false;
    this.vendorCommOpen = null;
    this.vendorCommQuery = '';
    if (this.vendorTicker !== null) { window.clearInterval(this.vendorTicker); this.vendorTicker = null; }
    this.applyBreakChrome(); // sheds the ⚙ from counter AND bag together
    this.vendorMenu.classList.add('hidden');
    if (this.inventoryOpen) this.refreshInventory(); // shed the sell verbs
    hideTooltip();
  }

  // --- THE BOROUGH ARMING PANEL (packages/defs/borough.ts) -------------------
  // Opened by the arming dwell (world.boroughArmRequested → main.ts). One
  // villager per parley; gifts and essence route through requestMeta like
  // every meta mutation (host-authoritative, co-op-replicated).

  showBorough(folkId: number): void {
    this.boroughFolkId = folkId;
    this.boroughOpen = true;
    this.boroughMenu.classList.remove('hidden');
    this.refreshBorough();
    this.folio.adopt('borough');
  }

  closeBorough(): void {
    this.boroughOpen = false;
    this.boroughFolkId = -1;
    this.boroughMenu.classList.add('hidden');
    delete this.boroughMenu.dataset.drop;
    hideTooltip();
  }

  /** The station can cover the actors. Replay their actual handoff in the open panel. */
  paintBoroughReceipt(): void {
    const canvas = this.boroughMenu.querySelector<HTMLCanvasElement>('canvas[data-borough-receipt]');
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const flashes = this.getWorld().flashes;
    for (let i = flashes.length-1; i >= 0; i--) {
      const f = flashes[i];
      if (f.boroughCue?.recipient !== this.boroughFolkId || !f.fx) continue;
      const art = BOROUGH_MOMENTS[f.fx.slice(6) as keyof typeof BOROUGH_MOMENTS];
      if (!art) continue;
      ctx.save(); ctx.translate(58,36); ctx.scale(2,2);
      paintBorough(ctx, { ...f, radius: 5, pos: { x: 7, y: 11 }, boroughCue: { ...f.boroughCue, dx: -15, dy: 0 } },
        1 - f.life/f.maxLife, art.motion);
      ctx.restore();
      break;
    }
  }

  refreshBorough(): void {
    if (!this.boroughOpen) return;
    const world = this.getWorld();
    const v = world.boroughArmView(this.boroughFolkId);
    if (!v) { this.closeBorough(); return; } // the folk fell or the stand resolved — parley over
    const m = world.localSeat.meta;
    const stage = v.stage === 'muster'
      ? `the horde comes: <b>${Math.ceil(v.timer)}s</b> to prepare`
      : v.stage === 'assault'
        ? `<b style="color:#d85a4a">UNDER ASSAULT</b> — ${Math.ceil(v.timer)}s of fury left`
        : '<b style="color:#d85a4a">drive off the stragglers!</b>';
    const lifePct = Math.round(100 * v.folk.life / Math.max(1, v.folk.maxLife()));
    const gearRows = m.items.map(i => {
      const reason = i.locked ? 'Locked' : i.relicKey ? 'Bound relic' : v.gifts >= v.maxGifts ? 'Pack full' : '';
      return `<button data-bgive="${i.uid}" data-tip="item" data-item-uid="${i.uid}" ${reason ? 'disabled' : ''}
        style="color:${ITEM_RARITIES[i.rarity].color}">${i.name}${reason ? ' · ' + reason : ''}</button>`;
    }).join(' ')
      || '<span style="color:#8a8678;font-size:11px">Your bag is empty.</span>';
    const essRows = ESSENCE_IDS.map(id => {
      const pkg = v.arming.essence[id];
      if (!pkg) return '';
      const have = m.essences[id] ?? 0;
      const stacks = v.stacks[id] ?? 0;
      const capped = stacks >= pkg.maxStacks;
      const e = ESSENCES[id];
      return `<div style="display:flex;align-items:center;gap:8px;margin:2px 0">
        <span style="color:${e.color};min-width:150px">${e.glyph} ${e.label}</span>
        <span style="font-size:11px;color:#b8b4a4;flex:1">${pkg.label}
          <span style="color:#8a8678">(${stacks}/${pkg.maxStacks})</span></span>
        <button data-bess="${id}" ${capped || have < pkg.cost ? 'disabled' : ''}>
          ${capped ? 'sated' : `${pkg.cost} ${e.glyph} (have ${have})`}</button>
      </div>`;
    }).join('');
    // The whole panel is a drop target: drag a bag piece onto it to gift it.
    this.boroughMenu.dataset.drop = `armFolk:${v.folk.id}`;
    this.boroughMenu.innerHTML = `
      ${this.closeGlyphHtml()}<h3 style="color:#e8c87a;position:relative;padding-right:58px">⌂ Arm ${v.folk.name}
        <canvas data-borough-receipt width="116" height="64" aria-hidden="true" style="position:absolute;right:0;top:50%;transform:translateY(-50%);width:58px;height:32px;pointer-events:none"></canvas></h3>
      <div style="font-size:12px;color:#b8b4a4;margin-bottom:6px">
        ${stage} &nbsp;·&nbsp; folk standing: <b>${v.folkAlive}/${v.folkTotal}</b>
        &nbsp;·&nbsp; ${v.folk.name}: ${lifePct}% &nbsp;·&nbsp; gifts ${v.gifts}/${v.maxGifts}
      </div>
      <div style="font-size:11px;color:#8a8678;margin-bottom:4px">
        Gift a piece of gear (drag it onto this panel, or click below); its lines become theirs, for good.</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;max-height:130px;overflow-y:auto">${gearRows}</div>
      <div style="margin-top:8px;font-size:11px;color:#8a8678">…or pour essence into their blood (coarse and above):</div>
      ${essRows}
      <div class="bind-btns" style="margin-top:8px"><button data-borough-close>Step back</button></div>`;
    const q = <T extends HTMLElement>(sel: string): T[] => [...this.boroughMenu.querySelectorAll<T>(sel)];
    const refresh = (): void => { this.refreshBorough(); this.refreshInventory(); };
    q<HTMLButtonElement>('button[data-bgive]').forEach(btn => btn.addEventListener('click', () => {
      world.requestMeta({ t: 'armFolkItem', folkId: this.boroughFolkId, uid: Number(btn.dataset.bgive) });
      refresh();
    }));
    q<HTMLButtonElement>('button[data-bess]').forEach(btn => btn.addEventListener('click', () => {
      world.requestMeta({ t: 'armFolkEssence', folkId: this.boroughFolkId, essence: btn.dataset.bess! });
      refresh();
    }));
    q<HTMLButtonElement>('button[data-borough-close]').forEach(btn =>
      btn.addEventListener('click', () => this.closeBorough()));
  }

  /** THE STANDING ORDER's picker: one row per gem the DROP INDEX has SEEN
   *  (unlocked for drops + at least one genuine mint on the ledger).
   *  Eligible rows (count ≥ need, rollable here) commission; the rest show
   *  their progress — the bestiary's fill-bar doctrine on the gem shelf. */
  private commissionPickerHtml(world: World, v: VendorDef): string {
    const need = VENDOR_CFG.commission.need;
    const acc = world.account;
    const query = this.vendorCommQuery.trim().toLowerCase();
    interface PickRow {
      kind: 'skill' | 'support'; id: string; name: string; color: string;
      count: number; odds: number;
    }
    const odds = world.commissionOddsTable();
    const rows: PickRow[] = [];
    for (const s of SKILL_LIST) {
      if (s.noDrop || !isSkillUnlockedForDrop(acc, s.id)) continue;
      const count = acc.ledger[gemDropKey(s.id)] ?? 0;
      if (!count && !world.commissionReady('skill', s.id)) continue;
      if (query && !s.name.toLowerCase().includes(query)) continue;
      rows.push({ kind: 'skill', id: s.id, name: s.name, color: s.color,
        count, odds: odds.skill.get(s.id) ?? 0 });
    }
    for (const d of SUPPORT_LIST) {
      if (!isSupportUnlockedForDrop(acc, d.id)) continue;
      const count = acc.ledger[gemDropKey(d.id)] ?? 0;
      if (!count) continue;
      if (query && !d.name.toLowerCase().includes(query)) continue;
      rows.push({ kind: 'support', id: d.id, name: d.name, color: d.color,
        count, odds: odds.support.get(d.id) ?? 0 });
    }
    rows.sort((a, b) =>
      Number(world.commissionReady(b.kind, b.id)) - Number(world.commissionReady(a.kind, a.id))
      || b.count - a.count || a.name.localeCompare(b.name));
    const CAP = 40;
    const shown = rows.slice(0, CAP);
    const oddsText = (p: number): string => p < 0.01 ? '<1%' : `~${Math.round(p * 100)}%`;
    const line = (r: PickRow): string => {
      const eligible = world.commissionReady(r.kind, r.id);
      const ready = eligible && r.odds > 0;
      const why = !eligible ? (r.kind === 'skill' ? world.memorySecondaryRefusal(r.id, 'commission') ?? `${r.count}/${need} found` : `${r.count}/${need} found`)
        : r.odds <= 0 ? 'not rollable here yet'
        : `${oddsText(r.odds)} each restock`;
      return `<div data-tip="gem-overview" data-gem-kind="${r.kind}" data-gem-id="${esc(r.id)}"
        style="display:flex;align-items:center;gap:6px;margin:1px 0;${ready ? '' : 'opacity:0.55'}">
        <span style="color:${r.color};flex:1">${esc(r.name)}</span>
        <span style="font-size:10px;color:#8a8678">${r.kind === 'skill' ? 'art' : 'inscription'} · ${why}</span>
        <button data-vcomm-pick="${v.id}:${r.kind}:${r.id}" ${ready ? '' : 'disabled'}>Commission</button>
      </div>`;
    };
    return `
      <div style="margin-top:6px;border:1px dashed ${v.accent}55;border-radius:4px;padding:6px">
        <div style="display:flex;gap:6px;align-items:center;margin-bottom:4px">
          <input data-vcomm-search type="text" placeholder="Search the drop index…" value="${esc(this.vendorCommQuery)}"
            style="flex:1;background:var(--inv-surface,#141210);border:1px solid var(--inv-edge,#3a352c);color:var(--inv-text,#d8d4c8);padding:3px 6px;font:inherit;font-size:11px">
          <button data-vcomm-close>Close</button>
        </div>
        <div style="max-height:180px;overflow-y:auto">
          ${shown.map(line).join('') || `<div style="color:#8a8678;font-size:11px">The index knows nothing by that name; Memories are indexed as they actually DROP (${need} finds name one).</div>`}
        </div>
        ${rows.length > CAP ? `<div style="color:#8a8678;font-size:10px;margin-top:3px">…${rows.length - CAP} more; refine the search.</div>` : ''}
      </div>`;
  }

  refreshVendor(): void {
    if (!this.vendorOpen) return;
    const world = this.getWorld();
    const seat = this.panelSeat(this.vendorMenu);
    const near = VENDORS.filter(v => v.near(world, seat));
    // The order-search box must survive the rebuild (the ticker, a buy, a
    // keystroke all repaint) — capture focus + caret, restore after.
    const prevSearch = this.vendorMenu.querySelector<HTMLInputElement>('input[data-vcomm-search]');
    const searchFocused = !!prevSearch && document.activeElement === prevSearch;
    const caret = searchFocused ? prevSearch.selectionStart : null;
    const turned = this.vendorTickerRestockAt !== world.vendorRestockAt;
    this.vendorTickerRestockAt = world.vendorRestockAt;
    const isClient = !!world.clientActionHook;

    const sections = near.map(v => {
      // THE PATRON'S HOLD, drawn: the hold key + capacity (a NET client draws
      // against the HOST's ledger, mirrored off the snapshot).
      const holdKey = world.vendorHoldKey(v);
      const canLock = !!v.holds?.locks;
      const lockCap = isClient ? (world.netVendorCap ?? 0) : world.vendorLockCap();
      const hold = world.vendorHolds[holdKey];
      const lockedCount = hold?.locks.filter(r => !r.commission).length ?? 0;
      const stock = v.stock(world);

      // THE TRADE GATE — the engine's own predicate (a NET client reads the
      // snapshot mirror: the keeper's market, the keeper's law; absent
      // fields on an older host read as open). The gem case's FACE seal
      // retired with the one-shelf fold (skill-items M3): what stands in
      // the stock is honestly buyable — FEATURE.VENDOR_GEMS gates the
      // true-gem share at the stock builder now.
      const tradeRefusal = isClient
        ? (world.netVendorTradeOpen === false ? (isVaultAvailable(this.getAccount()) ? VENDOR_CFG.trade.hint : 'This counter cannot trade with you yet.') : null)
        : world.vendorTradeRefusal(v);

      // --- shared per-entry pieces (indices are STOCK indices — the buy and
      // lock intents speak the one array both faces draw from) --------------
      // Essence is the ONE counter currency (the delver's old echo lane is
      // gone). THE ENTRY LOCK lane (VendorDef.entryLock — the delver's depth
      // locks) disables per entry through the same predicate the engine
      // refuses with.
      const priceBits = (e: VendorEntry): { afford: boolean; priceHtml: string; pricePlain: string; tagHtml: string } => {
        const price = v.priceOf(world, e);
        const afford = (price.essences ?? []).every(c => world.canAffordEssence(seat, c));
        const priceHtml = (price.essences ?? []).map(c => this.essCostText(c)).join(' + ');
        const pricePlain = (price.essences ?? []).map(c => this.essCostPlain(c)).join(' + ');
        const tagHtml = (price.essences ?? []).map(c => this.essTagText(c, afford)).join('+');
        return { afford, priceHtml, pricePlain, tagHtml };
      };
      const entryLockOf = (e: VendorEntry): string | null => v.entryLock?.(world, e) ?? null;
      const lockTitleFor = (heldRow: VendorHoldRow | undefined, atCap: boolean): string => heldRow
        ? (heldRow.commission
          ? 'Release the standing order\'s find (the watch resumes; the slot re-rolls next restock)'
          : 'Release this reserve: the slot re-rolls on the next restock')
        : atCap ? `The reserve ledger holds ${lockCap}; release one first`
        : 'Reserve this slot: it will not re-roll until bought or released';

      // --- THE COUNTER GLASS — the ONE face (skill-items M3, §6): the
      // whole shelf packs into the grid through the bag's own cell law —
      // gear by footprint, Memory pouches and gem finds as 1×1 tiles, side
      // by side. Hover for the full story; click the glass to buy, the
      // held right-click reserves. (The gems tab, its seal, and the list rows
      // retired with the fold.)
      const waresGrid = ((): string => {
        const CELL = 34;
        const pack = world.vendorGridPack(stock, v.grid);
        const b = pack.board;
        const page = Math.min(this.vendorPages.get(v.id) ?? 0, pack.pages - 1);
        this.vendorPages.set(v.id, page);
        const vendorPageNav = pack.pages > 1 ? `<div class="bind-btns" style="margin:4px 0">
          <button data-vpage="${v.id}:${page - 1}" ${page === 0 ? 'disabled' : ''}>Previous</button>
          <span>Page ${page + 1} / ${pack.pages}</span>
          <button data-vpage="${v.id}:${page + 1}" ${page + 1 >= pack.pages ? 'disabled' : ''}>Next</button></div>` : '';
        let cells = '';
        for (let y = 0; y < b.h; y++) {
          for (let x = 0; x < b.w; x++) {
            cells += `<div style="position:absolute;left:${x * CELL}px;top:${y * CELL}px;
              width:${CELL - 2}px;height:${CELL - 2}px;background:var(--inv-cell-fill,#16131d);border:1px solid var(--inv-cell-edge,#2a2634)"></div>`;
          }
        }
        let tiles = '';
        let overflowRows = '';
        stock.forEach((e, idx) => {
          const cell = e.kind === 'item' ? pack.cells.get(e.item.uid) : pack.gemCells.get(idx);
          if (cell ? cell.page !== page : page !== 0) return;
          const { afford, priceHtml, pricePlain, tagHtml } = priceBits(e);
          // THE PRICE ON THE GLASS (VENDOR_CFG.glass.priceTag, 2026-09-11 —
          // her report: gear and pouches spoke no cost, "I'm not sure whether
          // I can go shopping"): every ware wears its price as a corner tag —
          // the count in gold (red when this seat cannot pay), the essence
          // glyph in its own ink — so the shelf reads at a glance, no hover.
          // Top-left: the lock pip keeps the top-right, the badges the foot.
          const priceTag = VENDOR_CFG.glass.priceTag === 'always' && tagHtml
            ? `<span data-vprice title="${esc(pricePlain)}${afford ? '' : ' — not enough essence'}"
                style="position:absolute;top:-1px;left:-1px;z-index:2;font-size:8px;line-height:1;padding:1px 2px;white-space:nowrap;
                background:#141019cc;border:1px solid ${afford ? '#3a3644' : '#7a2e2e'};border-radius:3px 0 3px 0">${tagHtml}</span>`
            : '';
          const entryLock = entryLockOf(e);
          const heldRow = canLock ? world.vendorEntryHold(holdKey, e) : undefined;
          const atCap = !heldRow && lockedCount >= lockCap;
          const canBuy = afford && !tradeRefusal && !entryLock;
          const holdAttr = !canLock ? '' : atCap ? `data-vhold-limit="${v.id}:${idx}"` : `data-vhold="${v.id}:${idx}"`;
          // THE QUIET GLASS (2026-09-11, her ask): only a HELD ware wears the
          // lock pip — an open padlock on every tile was noise. The gesture
          // still lands on any tile (holdAttr); the foot line names it.
          const lockPip = canLock && heldRow
            ? `<span title="${esc(lockTitleFor(heldRow, atCap))}"
                style="position:absolute;top:-1px;right:-1px;z-index:2;font-size:9px;line-height:1;padding:1px 2px;
                background:#141019cc;border:1px solid ${heldRow ? v.accent : '#3a3644'};border-radius:0 3px 0 3px;cursor:var(--cursor-point, pointer)">${heldRow ? '🔒' : '🔓'}</span>`
            : '';
          // THE BUYER'S MARK (2026-09-11): a skill this seat's build cannot
          // cast yet wears its first short gate on the glass, red — the
          // hover story carries the whole requirements line. Reserve and
          // lock marks keep precedence (they say whether it can be bought at
          // all; this only says whether it will cast).
          const missing = e.kind === 'skill' ? world.attributeIssue(e.inst.def.id, seat)?.missing[0] : undefined;
          const short = missing && e.kind === 'skill' ? ATTRIBUTES[missing].short + ' ' + e.inst.def.requirements?.[missing] : undefined;
          const badge = heldRow
            ? `<div style="position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:8px;color:${heldRow.commission ? '#7fe0d8' : v.accent}">${heldRow.commission ? 'ORDER' : 'RESERVED'}</div>`
            : entryLock
              ? `<div style="position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:8px;color:#8a8678">🔒${e.depthReq ? ` D${e.depthReq}` : ''}</div>`
              : short
                ? `<div style="position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:8px;color:#d05050;white-space:nowrap;overflow:hidden">${esc(short)}</div>`
                : '';
          if (e.kind !== 'item') {
            // A GEM find: a 1×1 tile wearing the gem's own color + initials
            // (THE ICON LAW's counter face); the rich card rides the vgem
            // tooltip lane off the LIVE stock entry.
            const name = e.kind === 'skill' ? skillInstanceName(e.inst) : e.gem.def.name;
            const col = e.kind === 'skill' ? SKILL_RARITIES[e.inst.rarity ?? 'common'].color : e.gem.def.color;
            const abilitySize = e.kind === 'support' ? ABILITY_ICON_VIEW.supportItemSize : 22;
            const at = pack.gemCells.get(idx);
            if (!at) {
              overflowRows += `
                <div ${holdAttr} class="skill-entry" style="position:relative;border-left:3px solid ${col}" data-tip="vgem" data-vgem="${v.id}:${idx}">
                  <div class="name" style="color:${col}">${name}</div>
                  <div class="bind-btns"><button data-vbuy="${v.id}:${idx}" ${canBuy ? '' : 'disabled'}>Buy (${priceHtml})</button></div>
                </div>`;
              return;
            }
            tiles += `<div class="ability-item" ${holdAttr} data-tip="vgem" data-vgem="${v.id}:${idx}" ${canBuy ? `data-vbuy="${v.id}:${idx}"` : ''}
              style="--ability-rarity:${col};position:absolute;left:${at.x * CELL}px;top:${at.y * CELL}px;
              width:${CELL - 2}px;height:${CELL - 2}px;background:var(--inv-item-fill,#1c1626);
              border:2px solid ${heldRow ? v.accent : col};border-radius:3px;cursor:${canBuy ? 'var(--cursor-point, pointer)' : 'var(--cursor-default, default)'};box-sizing:border-box;
              display:flex;align-items:center;justify-content:center;
              ${e.kind === 'skill' && e.inst.rarity === 'legendary' ? `box-shadow:0 0 10px ${col};` : ''}${canBuy ? '' : 'opacity:0.55;'}">
              <span class="ability-icon-holder" style="width:${abilitySize}px;height:${abilitySize}px;border-radius:4px;background:${col}33;border:1px solid ${col};
                display:flex;align-items:center;justify-content:center;font-size:8px;color:${col}">${skillIconSvg(e.kind === 'skill' ? e.inst.def : supportIconFace(e.gem.def),abilitySize)}</span>
              ${e.kind === 'support' ? supportBadgeHtml() : ''}${priceTag}${lockPip}${badge}</div>`;
            return;
          }
          const i = e.item;
          const at = pack.cells.get(i.uid);
          if (!at) {
            // The glass genuinely overflowed (the probe should have caught
            // content outgrowing it) — list the piece honestly below.
            overflowRows += `
              <div ${holdAttr} class="skill-entry" style="position:relative;border-left:3px solid ${ITEM_RARITIES[i.rarity].color}" data-tip="item" data-item-uid="${i.uid}" data-vware="${v.id}:${idx}">
                <div class="name" style="color:${ITEM_RARITIES[i.rarity].color}">${i.name} <span style="color:#9a94a8;font-size:10px">ilvl ${i.ilvl}</span></div>
                <div class="bind-btns"><button data-vbuy="${v.id}:${idx}" ${canBuy ? '' : 'disabled'}>Buy (${priceHtml})</button></div>
              </div>`;
            return;
          }
          const s = itemGridSize(i);
          const r = ITEM_RARITIES[i.rarity];
          // A MEMORY POUCH stack wears its kind's own face (color, glyph,
          // the unit-count badge) — the bag tile's counter twin.
          const mkind = memoryKindOf(i);
          const mk = mkind ? MEMORY_KINDS[mkind] : null;
          const face = mk
            ? `<span style="width:22px;height:22px;border-radius:4px;background:${mk.color}22;border:1px solid ${mk.color};
                display:flex;align-items:center;justify-content:center;font-size:11px;color:${mk.color}">${memoryWisp(mk.color,20,mk.facets)}</span>
              <span style="position:absolute;bottom:1px;right:1px;font-size:9px;line-height:10px;padding:0 2px;
                background:#241d2e;border:1px solid ${mk.color};border-radius:3px;color:#e8e0f8">${i.mem!.length}</span>`
            : itemFaceHtml(i.baseId);
          tiles += `<div ${holdAttr} data-tip="item" data-item-uid="${i.uid}" data-vware="${v.id}:${idx}" ${canBuy ? `data-vbuy="${v.id}:${idx}"` : ''}
            title="${entryLock ? esc(entryLock) : tradeRefusal ? esc(tradeRefusal) : afford ? `Buy: ${esc(i.name)} — ${esc(pricePlain)}` : `Not enough essence — ${esc(pricePlain)}`}"
            style="position:absolute;left:${at.x * CELL}px;top:${at.y * CELL}px;
            width:${s.w * CELL - 2}px;height:${s.h * CELL - 2}px;background:var(--inv-item-fill,${mk ? '#1c1626' : '#221e2c'});
            border:2px solid ${heldRow ? v.accent : (mk ? mk.color : r.color)};border-radius:3px;cursor:${canBuy ? 'var(--cursor-point, pointer)' : 'var(--cursor-default, default)'};box-sizing:border-box;
            display:flex;align-items:center;justify-content:center;font-size:${Math.min(s.w, s.h) > 1 ? 16 : 12}px;
            ${i.rarity === 'unique' ? `box-shadow:0 0 10px ${r.color};` : ''}${canBuy ? '' : 'opacity:0.55;'}">${face}${priceTag}${lockPip}${badge}</div>`;
        });
        const empty = stock.length === 0
          ? '<div style="color:#8a8678;font-size:11px;margin-top:4px">The shelf stands empty; come back after the restock.</div>' : '';
        return `${vendorPageNav}
          <div style="position:relative;width:${b.w * CELL}px;height:${b.h * CELL}px;margin-top:2px">${cells}${tiles}</div>
          ${overflowRows}${empty}
          <div style="margin-top:4px;color:#8a8678;font-size:10px">hover a ware for its full story · click it to buy${canLock && lockCap > 0 ? ` · ${this.lockHintHtml()}` : ''}</div>`;
      })();

      // THE STANDING ORDER strip (feature-gated; the Vault sells discovery,
      // so an un-bought rung shows nothing). A NET client's panel stays
      // quiet here — the order reads the KEEPER's account (host-side).
      const commStrip = ((): string => {
        if (!v.holds?.commission || isClient) return '';
        if (!featureEnabled(world.account, FEATURE.VENDOR_COMMISSION) || !memoryProgressionOpen(world.account)) return '';
        const c = hold?.commission;
        const found = hold?.locks.find(r => r.commission);
        const cDef = c ? (c.kind === 'skill' ? SKILLS[c.id] : SUPPORTS[c.id]) : undefined;
        const cName = c ? (cDef?.name ?? c.id) : null;
        const status = !c ? '<span style="color:#8a8678">none placed</span>'
          : found ? `<b style="color:${cDef?.color ?? '#7fe0d8'}">${esc(cName!)}</b>: <span style="color:#7fe0d8">found; it waits reserved on the shelf</span>`
          : `<b style="color:${cDef?.color ?? '#d8d4c8'}">${esc(cName!)}</b>: the counter watches (${((): string => {
            const p = world.commissionOdds(c);
            return p < 0.01 ? '<1%' : `~${Math.round(p * 100)}%`;
          })()} each restock)`;
        return `
          <div style="margin-top:8px;border-top:1px dashed ${v.accent}55;padding-top:6px;font-size:11px">
            ✒ Standing order: ${c ? `<span data-tip="gem-overview" data-gem-kind="${c.kind}" data-gem-id="${esc(c.id)}">${status}</span>` : status}
            ${c ? `<button data-vcomm-cancel="${v.id}" style="margin-left:6px">Withdraw</button>` : ''}
            <button data-vcomm-open="${v.id}" style="margin-left:6px">${c ? 'Change…' : 'Place an order…'}</button>
            ${this.vendorCommOpen === v.id ? this.commissionPickerHtml(world, v) : ''}
          </div>`;
      })();

      // The SELL lane: counters whose scrap gate is OPEN carry the full
      // salvage cluster on the SELL lane — the Breaker's Eye abroad (the
      // wheel arms like the bench's hammer, the bag is the sell menu, THE
      // SWEEPS sell by category, the keeper's locks refuse throughout). A
      // gated-shut counter explains itself (salvageLocked) — the Vault
      // sells the key.
      const scrap = v.salvage?.(world) ? `
        <div style="margin-top:8px;border-top:1px dashed ${v.accent}55;padding-top:6px">
          ${this.salvageClusterHtml(seat, 'sell', this.scrapMode)}
        </div>` : (v.salvage && v.salvageLocked ? `
        <div style="margin-top:8px;border-top:1px dashed ${v.accent}55;padding-top:6px;color:#8a8678;font-size:11px">
          🔒 ${isVaultAvailable(this.getAccount()) ? v.salvageLocked : 'This service is not available yet.'}</div>` : '');

      const reserveBadge = canLock && lockCap > 0
        ? ` <span style="opacity:0.8;font-size:10px;font-weight:normal">· 🔒 ${lockedCount}/${lockCap} reserved</span>`
        : '';
      // THE TRADE GATE strip: above the shelf — the whole counter explains
      // its shut till once.
      const tradeStrip = tradeRefusal
        ? `<div style="margin:4px 0;padding:5px 7px;border:1px dashed #8a6a3a88;border-radius:4px;color:#c8a86a;font-size:11px">🔒 ${esc(tradeRefusal)}</div>`
        : '';
      // THE ABILITY-ESSENCE SELL LANE (ABILITY_ESSENCE_CFG.vendor): tier
      // chips priced in tints, sell-direction only. Availability by wares
      // rung (deep counters waive) through the engine's OWN refusal
      // predicate — the panel and the buy handler can never disagree.
      const essStrip = !world.vendorMemoryServicesOpen(v) ? '' : `<div style="margin:2px 0 6px;font-size:10px;color:#8a8678">
        Memory Essence:
        ${ABILITY_ESSENCES.map(d => {
          const price = ABILITY_ESSENCE_CFG.vendor.prices[d.tier - 1];
          if (!price) return '';
          const why = world.abilityEssTierRefusal(v, d.tier);
          const afford = world.canAffordEssence(seat, price);
          return `<button data-vabuy="${v.id}:${d.tier}" ${tradeRefusal || why || !afford ? 'disabled' : ''}
            title="${why ? esc(why) : `1× ${d.label} for ${price.count}× ${ESSENCES[price.essence].label}`}">
            <span style="color:${d.color}">${d.glyph}${d.label.split(' ').pop()}</span> (${this.essCostText(price)})${why ? ' 🔒' : ''}</button>`;
        }).join('')}
      </div>`;
      // THE ONE FACE (M3): the packed glass, THE STANDING ORDER strip
      // re-homed beneath it (the gems tab it lived in retired), the scrap
      // wheel last.
      const body = `${waresGrid}${commStrip}${scrap}`;
      return `
        <div style="border:1px solid ${v.accent}44;border-radius:4px;padding:8px;margin-bottom:10px;background:${v.bg}">
          <div style="color:${v.accent};font-weight:bold;font-size:12px;margin-bottom:4px">
            ${v.label}${v.headline ? ` <span data-vheadline="${v.id}" style="opacity:0.7;font-size:10px;font-weight:normal">· ${v.headline(world)}</span>` : ''}${reserveBadge}</div>
          ${tradeStrip}
          ${essStrip}
          ${body}
        </div>`;
    }).join('') || '<div style="color:#8a8678;font-size:11px">No counter at hand; find a vendor and linger.</div>';


    // THE FORGE (the steady hand — docs/design/steady-hand.md T1): with a
    // smith's writ in the bag, Brandt's counter grows the bench: pick the
    // exact base within the writ's category (walk card 2a) and trace it.
    // The device truth for card 5's one multiply is the same pad read the
    // prompts speak (getPadActive).
    const writs = world.forgeWrits(seat);
    const traceBind = resolveBindTokens('{bind:skillSlot0}', this.getSettings(), this.getPadActive?.() ?? false);
    const cxName = (c: number): string => ['low', 'medium', 'high'][c - 1] ?? 'low';
    const forgeHtml = writs.length ? `<h3 style="margin:10px 0 4px 0">The Forge — trace the piece</h3>`
      + writs.map(w => {
        const bases = world.forgeBases(w.uid, seat);
        const resting = w.restSec > 0;
        const cap = traceSlipCapFor(w.complexity);
        return `<div class="skill-entry">
          <div class="name">Smith's Writ — a ${cxName(w.complexity)}-complexity ${esc(w.category)} piece</div>
          <div class="desc">Hold ${esc(traceBind)} to follow the line. Esc returns the writ. ${cap ? `More than ${cap} slips ruins the piece and leaves the writ to cool.` : 'Slips reduce accuracy. A steadier hand improves the roll.'}</div>
          ${resting ? `<progress data-forge-cooling="${w.uid}" aria-label="Writ cooling" max="${TRACE_CFG.failCooldownSec}" value="${TRACE_CFG.failCooldownSec-w.restSec}" style="width:100%;accent-color:#87ccde"></progress>` : ''}
          <div class="bind-btns"><select data-forge-base="${w.uid}">${bases.map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</select>
          <button data-forge-begin="${w.uid}"${resting || !bases.length ? ' disabled' : ''}>Trace it</button></div>
        </div>`;
      }).join('') : '';

    this.vendorMenu.innerHTML = `
      ${this.closeGlyphHtml()}<h2>Vendors</h2>
      <div style="margin-bottom:6px">${this.essWallet()}</div>
      ${sections}
      ${forgeHtml}
      <div class="bind-btns panel-foot"><button data-vendor-close>Step away</button></div>`;

    const q = <T extends HTMLElement>(sel: string): T[] => [...this.vendorMenu.querySelectorAll<T>(sel)];
    // A new clock alone can mean a zone change. Show the actual shelf
    // turn only while its counter is open and its receipt is recent.
    if (turned) for (const label of q<HTMLElement>('[data-vheadline]')) {
      const cue = world.lastRestock?.get(label.dataset.vheadline!);
      if (!cue || world.time < cue.at || world.time - cue.at > 1) continue;
      this.homecomingMotion.restock(cue, this.vendorMenu, label, () =>
        this.vendorOpen && this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&
        world.lastRestock.get(cue.key) === cue && this.folioDrawn(this.vendorMenu));
      break;
    }
    for (const btn of q<HTMLButtonElement>('[data-vpage]')) {
      btn.onclick = () => {
        const [id, page] = btn.dataset.vpage!.split(':');
        this.vendorPages.set(id, Math.max(0, Number(page)));
        this.refreshVendor();
      };
    }
    for (const btn of [...this.vendorMenu.querySelectorAll<HTMLButtonElement>('button[data-forge-begin]')]) {
      btn.addEventListener('click', () => {
        const uid = Number(btn.dataset.forgeBegin);
        const sel = this.vendorMenu.querySelector<HTMLSelectElement>(`select[data-forge-base="${uid}"]`);
        if (!sel?.value) return;
        const previous = world.forgeBlocks.get(seat);
        let contact = btn.getBoundingClientRect();
        world.requestMeta({ t: 'forgeBegin', writUid: uid, baseId: sel.value, pad: this.getPadActive?.() ?? false });
        const refusal = world.forgeBlocks.get(seat);
        if (!refusal || refusal === previous) { this.closeVendor(); return; }
        // The counter stays open so the player can see which writ was refused.
        if (refusal.kind === 'rest') {
          this.refreshVendor();
          const locked = this.vendorMenu.querySelector<HTMLButtonElement>(`[data-forge-begin="${uid}"]`);
          if (locked) contact = locked.getBoundingClientRect();
        }
        this.forgeMotion.show(refusal, this.vendorMenu, contact, () => this.vendorOpen &&
          this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&
          this.folioDrawn(this.vendorMenu) && world.forgeBlocks.get(seat) === refusal);
      });
    }

    const refresh = (): void => { this.refreshVendor(); this.refreshInventory(); };
    // Only an accepted action creates a fresh buyer-specific receipt.
    const exchange = (button: HTMLElement, action: () => void): void => {
      const contact = button.getBoundingClientRect();
      const last = world.lastCounterSale.get(seat), prior = world.lastMerchantBlock.get(seat);
      this.merchantMotion.stop();
      action();
      const block = world.lastMerchantBlock.get(seat);
      if (block && block !== prior) {
        // Losing access can remove this entire control on the next refresh.
        if (block.kind !== 'service' && block.kind !== 'awakening') refresh();
        const { vbuy, vabuy, vcommPick } = button.dataset;
        if (vbuy) this.merchantTile(vbuy, block);
        else if (vabuy) this.merchantAnswer(`[data-vabuy="${vabuy}"]`, block);
        else if (vcommPick) this.merchantAnswer(`[data-vcomm-pick="${CSS.escape(vcommPick)}"]`, block);
        return;
      }
      refresh();
      const cue = world.lastCounterSale.get(seat);
      if (!cue || cue === last) return;
      const owner = near.find(v => v.id === cue.vendor);
      if (owner) this.counterMotion.show(cue, owner, this.vendorMenu, contact, () =>
        this.vendorOpen && this.getWorld() === world && this.panelSeat(this.vendorMenu) === seat &&
        this.folioDrawn(this.vendorMenu) && world.lastCounterSale.get(seat) === cue);
    };
    // Disabled controls still answer a deliberate press, without issuing a
    // purchase. The engine checks the same gates again on an active click.
    const closed = (v: VendorDef): boolean => world.clientActionHook
      ? world.netVendorTradeOpen === false : !!world.vendorTradeRefusal(v);
    q<HTMLElement>('[data-vware],[data-vgem]').forEach(tile => {
      const address = tile.dataset.vware ?? tile.dataset.vgem!;
      const [vid, idx] = address.split(':'), vendor = near.find(v => v.id === vid);
      const entry = vendor?.stock(world)[Number(idx)];
      if (!entry || !vendor) return;
      const button = tile.querySelector<HTMLButtonElement>('button[data-vbuy]');
      if (tile.dataset.vbuy || (button && !button.disabled)) return;
      const respond = (): void => {
        if (vendor.stock(world)[Number(idx)] !== entry) return;
        const short = vendor.priceOf(world, entry).essences?.find(c => !world.canAffordEssence(seat, c));
        const block = closed(vendor) ? world.merchantTradeBlock()
          : vendor.entryLock?.(world, entry) ? world.merchantDepthBlock(entry)
          : short ? world.merchantPaymentBlock(seat, short) : undefined;
        if (block) this.merchantTile(address, block);
      };
      if (button) button.addEventListener('pointerdown', ev => { if (ev.button === 0) respond(); });
      else tile.addEventListener('click', respond);
    });
    q<HTMLButtonElement>('button[data-vabuy]:disabled').forEach(btn => btn.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      const [vid, raw] = btn.dataset.vabuy!.split(':'), tier = Number(raw), v = near.find(x => x.id === vid);
      if (!v) return;
      const price = ABILITY_ESSENCE_CFG.vendor.prices[tier - 1];
      const block = closed(v) ? world.merchantTradeBlock()
        : world.abilityEssTierRefusal(v, tier) ? world.merchantTierBlock(v, tier)
        : price && !world.canAffordEssence(seat, price) ? world.merchantPaymentBlock(seat, price) : undefined;
      if (block) this.merchantAnswer(`[data-vabuy="${btn.dataset.vabuy}"]`, block);
    }));
    q<HTMLButtonElement>('button[data-vcomm-pick]:disabled').forEach(btn => btn.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      const [, kind, ...rest] = btn.dataset.vcommPick!.split(':');
      const block = world.merchantOrderBlock(kind as 'skill' | 'support', rest.join(':'));
      if (block) this.merchantAnswer(`[data-vcomm-pick="${CSS.escape(btn.dataset.vcommPick!)}"]`, block);
    }));
    // Buy rides list buttons AND the glass's tiles alike — one attribute,
    // one handler (the selector is deliberately element-agnostic).
    q<HTMLElement>('[data-vbuy]').forEach(btn => btn.addEventListener('click', () => {
      const [vid, idx] = btn.dataset.vbuy!.split(':');
      const vendor = VENDORS.find(v => v.id === vid);
      if (!vendor) return;
      // buyT IS the intent literal — pass it through (a new counter's intent
      // needs no dispatch edit here, only its union arm + world handler).
      exchange(btn, () => world.requestMeta({ t: vendor.buyT, index: Number(idx) }));
    }));
    // The Ability Essence sell lane — one unit per click, tier by counter.
    q<HTMLButtonElement>('button[data-vabuy]').forEach(btn => btn.addEventListener('click', () => {
      const [vid, tier] = btn.dataset.vabuy!.split(':');
      exchange(btn, () => world.requestMeta({ t: 'buyAbilityEss', vendor: vid, tier: Number(tier) }));
    }));
    // THE PATRON'S HOLD: the toggle reads the row's CURRENT held state and
    // asks for the flip — the world validates capacity/nearness (host-side
    // in co-op; the client's optimistic repaint self-heals off the snapshot).
    // The shared hold consumes controller clicks after firing.
    q<HTMLElement>('[data-vhold],[data-vhold-limit]').forEach(el => el.addEventListener('pointerdown', ev => {
      const pad = ev.button === 0 && isPadPointerId(ev.pointerId);
      if ((ev.button !== 2 && !pad) || dndCarried()) return;
      const target = this.vendorHoldTarget(el); if (!target) return;
      if (!pad) { ev.preventDefault(); ev.stopPropagation(); }
      this.itemHold.begin(target, ev.clientX, ev.clientY, pad, ev.pointerId);
    }));
    this.paintLockHold();
    q<HTMLButtonElement>('button[data-vcomm-open]').forEach(btn => btn.addEventListener('click', () => {
      this.vendorCommOpen = btn.dataset.vcommOpen!;
      this.vendorCommQuery = '';
      this.refreshVendor();
    }));
    q<HTMLButtonElement>('button[data-vcomm-close]').forEach(btn => btn.addEventListener('click', () => {
      this.vendorCommOpen = null;
      this.refreshVendor();
    }));
    q<HTMLButtonElement>('button[data-vcomm-cancel]').forEach(btn => btn.addEventListener('click', () => {
      world.requestMeta({ t: 'vendorCommission', vendor: btn.dataset.vcommCancel!, gem: null });
      refresh();
    }));
    q<HTMLButtonElement>('button[data-vcomm-pick]').forEach(btn => btn.addEventListener('click', () => {
      const [vid, kind, ...rest] = btn.dataset.vcommPick!.split(':');
      exchange(btn, () => {
        const prior = world.lastMerchantBlock.get(seat);
        world.requestMeta({
          t: 'vendorCommission', vendor: vid,
          gem: { kind: kind as 'skill' | 'support', id: rest.join(':') },
        });
        if (world.lastMerchantBlock.get(seat) === prior) this.vendorCommOpen = null;
      });
    }));
    const search = this.vendorMenu.querySelector<HTMLInputElement>('input[data-vcomm-search]');
    search?.addEventListener('input', () => {
      this.vendorCommQuery = search.value;
      this.refreshVendor();
    });
    if (searchFocused && search) {
      search.focus();
      if (caret !== null) search.setSelectionRange(caret, caret);
    }
    // THE BREAKER'S EYE, abroad: the shared cluster's verbs, bound on the
    // SELL lane (bindSalvageCluster — the wheel toggle + the sell sweeps).
    this.bindSalvageCluster(this.vendorMenu, 'sell', {
      open: () => this.vendorOpen,
      armed: () => this.scrapMode,
      setArmed: on => { this.scrapMode = on; },
      refresh: () => this.refreshVendor(),
    });
    this.vendorMenu.querySelector<HTMLButtonElement>('[data-vendor-close]')?.addEventListener('click', () => this.closeVendor());
    this.applyBreakChrome(); // the ⚙ rides the counter + the bag while the wheel is armed
  }

  /** Class-select starting-skill chip tooltip (name + quick description + inspectable effects). */
  private classSkillTooltip(skillId: string): TooltipContent | null {
    const def = SKILLS[skillId];
    if (!def) return null;
    const costParts: string[] = [];
    if (def.manaCost > 0) costParts.push(`${def.manaCost} mana`);
    if (def.lifeCost) costParts.push(`${def.lifeCost} life`);
    if (def.useTime > 0) costParts.push(`${def.useTime}s cast`);
    if (def.cooldown > 0) costParts.push(`${def.cooldown}s cooldown`);
    const statsLine = costParts.length ? `<div style="color:#b8b0c8;font-size:10px;margin-top:4px">${esc(costParts.join(' · '))}</div>` : '';
    return {
      title: esc(def.name),
      description: linkedDescription(def.description, skillMechanics(def)) + statsLine,
      meta: [inspectionLink(skillReferenceKey(def.id), 'Art reference'), ...def.tags.map(esc)].join(' · '),
    };
  }

  // -------------------------------------------------------------- skill book

  /** The LEARNED-SKILLS list — the skill book's body AND the gear tab's
   *  Build flap render this same full-management view (one build, two
   *  vantages; every button works in both). */
  private buildArtCardContext(seat: Seat) {
    const world = this.getWorld();
    const p = seat.actor;
    const m = seat.meta;
    const graftSources = graftSourcesOf(m.allocated, m.choices, PASSIVE_NODES);
    const wornRows = seat.wornGrafts ?? [];
    const bar = world.seatHero(seat).skills;
    const labels = this.slotLabels();
    const unsocketWhy = world.swapRefusal(seat, 'unsocket');
    const socketWhy = world.swapRefusal(seat, 'socket');
    const barOrder = new Map(bar.flatMap((inst, slot) => inst ? [[inst.def.id, slot] as const] : []));
    const wornBySkill = new Map<string, typeof wornRows>();
    for (const r of wornRows) {
      if (!r.skillId) continue;
      let arr = wornBySkill.get(r.skillId);
      if (!arr) { arr = []; wornBySkill.set(r.skillId, arr); }
      arr.push(r);
    }
    return { world, seat, p, m, graftSources, wornRows, bar, labels, unsocketWhy, socketWhy, barOrder, wornBySkill };
  }

  private renderSingleArtCardHtml(
    inst: SkillInstance,
    isExpanded: boolean,
    ctx: ReturnType<UI['buildArtCardContext']>,
  ): string {
    const { world, seat, p, m, graftSources, labels, unsocketWhy, socketWhy, barOrder, wornBySkill } = ctx;
    const chevronDown = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
    const chevronUp = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>`;
    const def = inst.def;
    const maxLv = skillMaxLevel(def);
    let crew: ReturnType<typeof world.summonCrewSkills> | undefined;
    const getCrew = () => crew ??= this.cachedSummonCrew(world, seat, inst);
    const doorOpen = crewBoardingOpen(inst);
    const boardsCrew = (s: SupportInstance | null): boolean =>
      !!s && crewSkillsServed(s.def, inst, getCrew()) !== null;
    const crewMark = (s: SupportInstance | null): string => !boardsCrew(s) ? ''
      : doorOpen ? ' ⤳' : ' <span style="opacity:0.55">⤳✕</span>';
    const crewTip = (s: SupportInstance | null): string => !boardsCrew(s) ? ''
      : doorOpen
        ? ' — boards the crew: forwarded to the minions’ own arts; its costs bill your cast.'
        : ' — DORMANT: would board the crew, but the door is closed. Inscribe Resonance to open it (no effect, no cost until then).';
    const seatIdx = barOrder.get(def.id) ?? -1;
    const keyPill = seatIdx >= 0
      ? `<span class="arts-key-pill"
          title="${esc(`Seated on ${labels[seatIdx]} — drag this art onto any seat or art to reorder${inst.grantedBy ? '' : ', or into your bag / right-click to unlearn'}`)}">${labels[seatIdx]}</span>`
      : `<span class="arts-key-pill is-unseated"
          title="${esc(inst.grantedBy ? 'Granted art (not on bar) — drag onto an empty seat above to bind' : 'Learned but not on the bar — drag onto a seat to bind, or right-click to unlearn')}">—</span>`;
    const dispName = esc(skillInstanceName(inst));
    const eff = effectiveSkillLevel(inst);
    const toggleBtn = `<button type="button" class="arts-chevron-btn" data-arts-toggle="${def.id}"
      aria-expanded="${isExpanded}" title="${isExpanded ? 'Collapse' : 'Expand'} ${dispName}">${isExpanded ? chevronUp : chevronDown}</button>`;
    const flashCls = this.artsFlashSkillId === def.id ? ' is-flash' : '';

    if (!isExpanded) {
      const miniSockets = inst.sockets.map((s, i) => s
        ? `<span class="gem-chip arts-mini-sup" style="--sup-col:${esc(s.def.color)};border-color:${esc(s.def.color)}"
            data-drag="sockGem:${def.id}:${i}" data-drop="gemSlot:${def.id}:${i}"
            data-tip="socketed-support" data-skill-id="${def.id}" data-socket="${i}" data-crew="${esc(crewTip(s).replace(/^ — /, ''))}">
            ${skillIconSvg(supportIconFace(s.def), 20)}</span>`
        : `<span class="gem-chip empty support-slot arts-mini-empty" data-drop="gemSlot:${def.id}:${i}" aria-label="Empty inscription slot"
            title="${esc(socketWhy ?? 'Inscribe an inscription here by dragging an Inscription Memory onto this art.')}">
            <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 12 12 22 2 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span>`
      ).join('');
      return `
        <div class="skill-entry arts-card is-collapsed${flashCls}" data-tip="skill" data-skill-id="${def.id}" data-drag="artCard:${def.id}" data-drop="gemSock:${def.id}" style="--art-col:${esc(def.color)}">
          <span class="arts-spine-inlay" aria-hidden="true"></span>
          ${toggleBtn}
          <div class="arts-collapsed-row" data-arts-row-expand="${def.id}">
            ${keyPill}
            <span class="ability-icon-holder arts-art-icon" style="width:26px;height:26px">${skillIconSvg(def, 26)}</span>
            <div class="arts-collapsed-mid">
              <div class="arts-collapsed-line1">
                <div class="name arts-collapsed-name">
                  <span class="arts-name-ellipsis">${this.skillTreeLinkHtml(inst, dispName)}</span>
                  <span class="arts-name-glider" aria-hidden="true">${dispName}</span>
                </div>
                <span class="arts-lv-inline">Lv ${inst.level}${eff > inst.level ? ` <span style="color:#8ad0ff">(+${eff - inst.level})</span>` : ''}</span>
                ${this.rarityTagHtml(inst)}
              </div>
              <div class="tags">${instanceBaseTags(inst).join(' · ')}</div>
            </div>
            <div class="sockets arts-collapsed-sockets">${miniSockets}</div>
          </div>
        </div>`;
    }

    const sockets = inst.sockets.map((s, i) => s ? `
      <span class="gem-chip arts-sup-capsule" style="--sup-col:${esc(s.def.color)};border-color:${esc(s.def.color)}"
        data-drag="sockGem:${def.id}:${i}" data-drop="gemSlot:${def.id}:${i}"
        data-tip="socketed-support" data-skill-id="${def.id}" data-socket="${i}" data-crew="${esc(crewTip(s).replace(/^ — /, ''))}">
        <span class="arts-sup-icon">${skillIconSvg(supportIconFace(s.def), 21)}</span>
        <span class="arts-sup-label">${esc(s.def.name)}${crewMark(s)}${s.level > 1 ? ` <b>L${s.level}</b>` : ''}</span>
        <span class="arts-sup-actions"><button data-unsocket="${def.id}:${i}" ${unsocketWhy ? `aria-disabled="true" style="opacity:.62;cursor:not-allowed" title="${esc(unsocketWhy)}"` : `title="Remove ${esc(s.def.name)} to bag"`}>✕</button></span>
      </span>` : `<span class="gem-chip empty support-slot arts-sup-empty" data-drop="gemSlot:${def.id}:${i}" aria-label="Empty inscription slot"
        title="${esc(socketWhy ?? 'Inscribe an inscription here by dragging an Inscription Memory onto this art.')}">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2 22 12 12 22 2 12Z M12 6.5 17.5 12 12 17.5 6.5 12Z"
            fill="none" stroke="currentColor" stroke-width="1.35"/>
        </svg></span>`).join('');
    const nextThresh = def.thresholds?.find(t => eff < t.level);
    const reached = def.thresholds?.filter(t => eff >= t.level) ?? [];
    let grimoire = '';
    if (def.delivery.type === 'summon' && def.delivery.grimoire) {
      const form = inst.attunedForm ? MONSTERS[inst.attunedForm] : undefined;
      const chip = form
        ? `<span class="gem-chip" style="border-color:#a8d8a0" title="This copy summons ${form.name} outright, no corpse read. Rebind or release at the Tracker's book.">
            ${this.monsterPortraitHtml(form, false, VIS_CFG.portrait.seats.spectreChip)} ${form.name}</span>`
        : `<span style="color:#8a8678">unattuned: reads corpses</span>`;
      grimoire = `<div style="margin-top:2px;font-size:10px">
        <span style="color:#a8d8a0">Grimoire:</span> ${chip}
        <span style="color:#6a6478">— binds at the Tracker's book</span></div>`;
    }
    let mimicRow = '';
    if (def.mimic) {
      const sel = p.mimicSel;
      const chips = mimicEntries(p, world.time).map(e => {
        const art = SKILLS[e.sid]; const src = MONSTERS[e.src];
        if (!art || !src) return '';
        return `<button class="gem-chip" data-mimicsel="${e.sid}"
          style="border-color:${e.sid === sel ? art.color : '#4a4458'}"
          title="${art.name}, learned from the ${src.name}. Click to take this form (shift-press the slot cycles).">
          ${this.monsterPortraitHtml(src, false, VIS_CFG.portrait.seats.spectreChip)} ${art.name}${e.sid === sel ? ' ◈' : ''}</button>`;
      }).join('');
      mimicRow = `<div style="margin-top:2px;font-size:10px">
        <span style="color:#c8a0e8">Repertoire:</span>
        ${chips || `<span style="color:#8a8678">no arts captured: take a studied kind's blow</span>`}
      </div>`;
    }
    let modeRow = empowermentRank(inst) && !hasEmpowermentPassive(def)
      ? `<div style="font-size:10px">${this.empowermentBudgetHtml(inst)}<span style="color:#8a8678"> · banked until this art has a passive slot</span></div>` : '';
    if (def.tree && !world.memorySecondaryRefusal(def.id)) {
      const tree = def.tree;
      const open = inst.level >= tree.level;
      const spent = inst.treeNodes ?? [];
      const budget = treePointBudget(inst).total;
      const free = Math.max(0, budget - spent.length);
      const committed = treeSpentBranch(inst);
      const pip = free > 0
        ? `<span title="${free} tree point${free === 1 ? '' : 's'} waiting" style="color:#ffd700">◉ ${free}</span>`
        : '';
      const firstOpenGlow = world.skillTreeFirstOpenGlow(seat, def.id);
      modeRow = this.skillTreeLinkHtml(inst, `
          <span>Tree:</span>
          ${committed ? `<span style="color:${def.color}">${committed.name}</span>` : open ? '<span style="color:#8a8678">unchosen</span>' : ''}
          <span style="margin-left:auto;color:#8a8678">${spent.length}/${budget} pt${budget === 1 ? '' : 's'} ${pip}</span>
          ${this.treeLevelBarHtml(inst)}${this.empowermentBudgetHtml(inst)}
        `, `tree-summary${free > 0 ? ' tree-summary-ready' : ''}${firstOpenGlow ? ' tut-glow' : ''}`);
    }
    const wornHere = wornBySkill.get(def.id) ?? [];
    const graftRow = (inst.grafts?.length || wornHere.some(r => r.state !== 'live') || this.liftedGraftKey) ? `
      <div class="grafts" style="margin-top:2px">
        ${(inst.grafts ?? []).map(g => {
          const src = graftSources.find(s => m.grafts[s.key] === def.id && SUPPORTS[s.graft.support] === g.def);
          const worn = src ? undefined : wornHere.find(r => r.state === 'live' && r.def === g.def);
          return `<span class="gem-chip graft-chip ${src && this.liftedGraftKey === src.key ? 'lifted' : ''}"${src ? ` data-graft-lift="${src.key}" data-drag="graftChip:${src.key}"` : ''} style="border-color:${g.def.color ?? '#b8a2e8'}"
            title="${g.def.description} — grafted by ${src ? `${src.name} (drag onto another art or click to rebind)` : worn ? `your worn gear (Art Slot ${worn.slot + 1})` : 'a passive power'}; no inscription slot spent.">
            ✦ ${g.def.name} <b>L${g.level}</b>${src ? `<button data-graft-unbind="${src.key}">✕</button>` : ''}</span>`;
        }).join('')}
        ${wornHere.filter(r => r.state !== 'live').map(r => `<span class="gem-chip graft-chip" style="border-color:#4a4458;opacity:0.62"
          title="${r.def.description}
Worn inscription (Art Slot ${r.slot + 1}), DORMANT: ${r.state === 'duplicate'
            ? 'this Memory is already inscribed here; the worn copy yields.'
            : 'it does not fit this art; an inscription granting the mechanism would wake it, or seat a fitting art here.'}">
          ✦ ${r.def.name} <b>L${r.level}</b> — dormant</span>`).join('')}
        ${this.liftedGraftKey ? `<button class="graft-land" data-graft-bind="${def.id}">⊕ graft here</button>` : ''}
      </div>` : '';

    return `
      <div class="skill-entry arts-card is-expanded${flashCls}" data-tip="skill" data-skill-id="${def.id}" data-drag="artCard:${def.id}" data-drop="gemSock:${def.id}" style="--art-col:${esc(def.color)}">
        <span class="arts-spine-inlay" aria-hidden="true"></span>
        ${toggleBtn}
        <div class="arts-expanded-grid">
          <div class="arts-col-main">
            <div class="arts-expanded-head" data-arts-head-collapse="${def.id}">
              ${keyPill}
              <span class="ability-icon-holder arts-art-icon" style="width:36px;height:36px">${skillIconSvg(def, 36)}</span>
              <div class="arts-expanded-meta">
                <div class="name arts-expanded-name">${this.skillTreeLinkHtml(inst, dispName)}</div>
                <div class="arts-expanded-sub">
                  <span style="color:#ffd700;font-weight:600">Lv ${inst.level}${eff > inst.level ? ` <span style="color:#8ad0ff">(+${eff - inst.level} → ${eff})</span>` : inst.level >= maxLv ? ' (max)' : ''}</span>
                  ${this.rarityTagHtml(inst)}
                  ${reached.map(t => `<span style="font-size:9px;padding:1px 5px;border-radius:7px;background:#2a2438;color:#c8a8ff"
                    data-tip="skill-threshold" data-skill-id="${def.id}" data-threshold="${t.level}">${esc(t.label)}</span>`).join('')}
                  ${nextThresh ? `<span style="font-size:9px;color:#8a8498"
                    data-tip="skill-threshold" data-skill-id="${def.id}" data-threshold="${nextThresh.level}">Next Lv ${nextThresh.level}: ${esc(nextThresh.label)}</span>` : ''}
                  ${replenishingDelivery(inst) ? `<span style="color:#8a8678;font-size:10px">${replenishingDelivery(inst)?.replenish?.toggle ? (inst.replenishmentPaused ? 'Toggle · paused' : 'Toggle · replenishing') : 'Passive · replenishes while seated'}</span>` : ''}
                </div>
                <div class="tags">${instanceBaseTags(inst).join(' · ')}</div>
              </div>
            </div>
            <div class="arts-power-bar">
              <span class="arts-metric">${this.artHeadlineMetricHtml(p, inst)}</span>
              <div class="bind-btns">
                ${inst.grantedBy
                  ? `<span style="font-size:10px;color:#e8a860" title="Its level is the gear's to give; there is no Memory to unlearn — take the piece off instead.">◆ granted by ${esc(inst.grantedBy)}</span>`
                  : this.abilityLevelBtn(`data-levelup="${def.id}"`, inst.level, inst.level >= maxLv)}
              </div>
            </div>
            ${modeRow}
            ${graftRow}
            ${grimoire}
            ${mimicRow}
          </div>
          <div class="arts-col-ins">
            <div class="arts-ins-header">Inscriptions</div>
            <div class="sockets arts-conduit-wrap">
              ${inst.sockets.length > 1 ? '<span class="arts-conduit-line" aria-hidden="true"></span>' : ''}
              ${sockets}
            </div>
          </div>
        </div>
      </div>`;
  }

  private learnedListHtml(): string {
    const seat = this.panelSeat(this.inventory);
    const ctx = this.buildArtCardContext(seat);
    const { world, m, graftSources, wornRows, bar, labels, unsocketWhy, socketWhy, barOrder } = ctx;
    // THE GRAFT BANK (data/passiveChoices.ts GraftSpec): every bindable
    // power the tree has granted — bound chips name their carrier, unbound
    // ones lift on click and land on the next skill row clicked. Same
    // requestMeta routing as every other build mutation.
    const bankChips = graftSources.map(s => {
      const sup = SUPPORTS[s.graft.support];
      if (!sup) return '';
      const boundTo = m.grafts[s.key];
      const carrier = boundTo ? m.knownSkills.get(boundTo)?.def : undefined;
      const lifted = this.liftedGraftKey === s.key;
      return `<span class="gem-chip graft-chip ${lifted ? 'lifted' : ''}" data-graft-lift="${s.key}" data-drag="graftChip:${s.key}"
        style="border-color:${sup.color ?? '#b8a2e8'}" title="${s.name}: ${sup.name} — ${sup.description}
${carrier ? `Bound to ${carrier.name}. Drag onto another art or click to rebind.` : 'Unbound. Drag onto an art (or click, then click an art) to graft it on; no inscription slot spent.'}">
        ✦ ${sup.name}${carrier ? ` → ${carrier.name}` : ' — unbound'}
        ${boundTo ? `<button data-graft-unbind="${s.key}">✕</button>` : ''}
      </span>`;
    }).join('');
    // THE WORN LEDGER (engine/world.ts WornGraftRow — recalcSeat's own
    // verdicts, one derivation one spelling): every slot-bound support the
    // seat's gear/passives grant, incl. dormant copies and empty seats, so
    // the whole hand is legible in one place. Read-only chips — the "bind"
    // gesture is the bar itself.
    const wornChips = wornRows.map(r => {
      const live = r.state === 'live';
      const word = live ? 'live on the art seated there'
        : r.state === 'duplicate' ? 'DORMANT: that inscription is already inscribed there; the worn copy yields'
          : r.state === 'unfit' ? 'DORMANT: it does not fit the art seated there (an inscription granting the mechanism would wake it)'
            : `EMPTY SEAT: bind an art to Art Slot ${r.slot + 1} and it rides`;
      return `<span class="gem-chip graft-chip" style="border-color:${live ? (r.def.color ?? '#b8a2e8') : '#4a4458'}${live ? '' : ';opacity:0.62'}"
        title="${r.def.description}
Worn inscription: your gear grants this to Art Slot ${r.slot + 1}; no inscription slot spent. ${word}.">
        ✦ ${r.def.name} <b>L${r.level}</b> → Slot ${r.slot + 1}${live ? '' : ' — dormant'}</span>`;
    }).join('');
    // THE GRANTED LEDGER (engine/world.ts GrantedSkillRow — THE LEGEND
    // FABRIC): every skill the seat's gear/passives GRANT, with its level,
    // its source and whether it sits on the bar. A seated grant is a
    // read-only chip (the rack tile carries the skill); an UNSEATED one is
    // a drag source — drop it on an empty rack seat to bind it (the rack
    // triggers remain usable without a bar seat; manual casts need a seat).
    const grantRows = seat.grantedSkills ?? [];
    const grantChips = grantRows.map(r => {
      const beneficiary = seat.meta.knownSkills.get(r.def.id);
      const boosted = !!beneficiary && world.seatHero(seat).skills.includes(beneficiary);
      const seated = r.slot >= 0 || boosted;
      return `<span class="gem-chip graft-chip"${seated ? '' : ` data-drag="rackGrant:${r.def.id}"`}
        style="border-color:${r.def.color}${seated ? '' : ';opacity:0.78;cursor:var(--cursor-point, pointer)'}"
        title="${r.def.description}
${boosted ? `+${r.level} levels to your equipped art from ${r.source}; its inscriptions and tree remain yours.` : `Granted by ${r.source} at Level ${r.level}. Triggers require no bar slot. Drag onto an empty seat for manual use; the granted copy’s inscriptions live on the item.`}">
        ◆ ${r.def.name} <b>${boosted ? '+' : 'L'}${r.level}</b> ← ${r.source}${boosted ? ' — equipped art bonus' : seated ? '' : ' — optional art'}</span>`;
    }).join('');
    const graftBank = (graftSources.length || wornRows.length || grantRows.length) ? `
      <div class="graft-bank">
        ${graftSources.length ? `<span style="color:#b8a2e8;font-size:10px">Grafts${this.liftedGraftKey ? ' (click an art to bind)' : ''}:</span>
        ${bankChips}` : ''}
        ${wornRows.length ? `<span style="color:#b8a2e8;font-size:10px">Worn:</span> ${wornChips}` : ''}
        ${grantRows.length ? `<span style="color:#e8a860;font-size:10px">Granted:</span> ${grantChips}` : ''}
      </div>` : '';
    const lessonSkills = world.mireilleGiftLesson() !== null ? world.mireilleLessonSkills() : [];
    const seatTiles = labels.map((label, slot) => {
      const seated = bar[slot] ?? null;
      if (!seated) {
        const teachSeat = lessonSkills.length > 0;
        return `<div data-drop="rackSeat:${slot}" class="arts-rack-empty ${teachSeat ? 'tut-glow' : ''}"
          title="Empty seat ${label} — drag an art here to bind it">
          <span style="font-size:9px;color:#8a8678">${label}</span>
          <span style="font-size:12px;color:#3f3950;line-height:1">◇</span>
        </div>`;
      }
      const sd = seated.def;
      const socketPips = seated.sockets.map(s => s
        ? `<i class="rack-pip is-filled" style="--pip-col:${esc(s.def.color)}"></i>`
        : '<i class="rack-pip"></i>').join('');
      const graftPips = (seated.grafts ?? []).map(g =>
        `<i class="rack-pip is-graft" style="--pip-col:${esc(g.def.color ?? '#b8a2e8')}"></i>`).join('');
      const rackPips = (socketPips || graftPips)
        ? `<span class="rack-pips" aria-hidden="true">${socketPips}${graftPips}</span>` : '';
      return `<div data-drag="rackSeat:${slot}" data-drop="rackSeat:${slot}" data-rack-jump="${sd.id}"
        data-tip="skill" data-skill-id="${sd.id}" class="arts-rack-seat"
        style="--unlearn-size:${BUILD_PANEL_CFG.unlearnSize}px;--art-col:${esc(sd.color)}">
        <div class="arts-rack-top">
          <span class="arts-rack-key">${label}</span>
          ${seated.grantedBy
            ? `<span title="Granted by ${esc(seated.grantedBy)} — take the piece off to unseat it; there is no Memory to unlearn"
                style="font-size:9px;color:#e8a860;padding:0 1px;line-height:1">◆</span>`
            : `<button data-rackunbind="${slot}" class="rack-unlearn" aria-label="Unlearn ${esc(skillInstanceName(seated))}"
              title="Unlearn ${esc(skillInstanceName(seated))}"
              style="--unlearn-size:${BUILD_PANEL_CFG.unlearnSize}px">✕</button>`}
        </div>
        <div class="arts-rack-body">
          <span class="ability-icon-holder arts-rack-icon">${skillIconSvg(sd, 18)}</span>
          <span style="min-width:0;flex:1 1 auto">
            <span class="rack-skill-name">${esc(skillInstanceName(seated))}</span>
            <span class="rack-skill-sub"><span>Lv ${seated.level}</span>${rackPips}</span>
          </span>
        </div>
      </div>`;
    });
    const rackHtml = `<div class="arts-rack-grid">${seatTiles.join('')}</div>`;
    const wielded = [...m.knownSkills.values(), ...(seat.grantedInsts?.values() ?? [])]
      .sort((a, b) => (barOrder.get(a.def.id) ?? bar.length) - (barOrder.get(b.def.id) ?? bar.length));
    const expandedSet = this.artsExpandedForSeat(seat, wielded, bar);
    const rows = wielded.map(inst => this.renderSingleArtCardHtml(inst, expandedSet.has(inst.def.id), ctx)).join('');
    const storedHtml = storedSupportsHtml(m.items, unsocketWhy);
    return `<div class="build-rack">${rackHtml}</div><div class="build-scroll">${socketWhy
      ? `<div data-socket-readiness data-socket-refusal role="status" style="color:#e4b58b;font-size:11px;line-height:1.5;padding:8px">Inscription changes unavailable: ${esc(socketWhy)}.</div>` : `<div data-socket-readiness role="status" ${this.getSettings().supportReadyHint ? '' : 'hidden'} style="color:#a9bc9d;font-size:11px;line-height:1.5;padding:8px">${esc(swapReadinessText({ reason: null }, !world.clientActionHook, this.getSettings().supportReadyHint))}</div>`}${graftBank}${storedHtml}${rows
      || '<div data-drop="artsEmptyLearn" style="color:#8a8678;font-size:11px;padding:6px 2px">Nothing seated. Drag an Art Memory from your pack onto one of the eight seats above to learn it.</div>'}</div>`;
  }

  private artsExpandedForSeat(seat: Seat, wielded: readonly SkillInstance[], bar: readonly (SkillInstance | null)[]): Set<string> {
    const m = seat.meta;
    let st = this.artsStateByMeta.get(m);
    const ids = wielded.map(i => i.def.id);
    const idSet = new Set(ids);
    const seedDefaults = (expanded: Set<string>): void => {
      if (ids.length <= 3) {
        for (const id of ids) expanded.add(id);
      } else {
        for (const slot of [0, 1]) {
          const s = bar[slot];
          if (s) expanded.add(s.def.id);
        }
        for (const id of ids) {
          if (expanded.size >= 2) break;
          expanded.add(id);
        }
      }
    };
    if (!st) {
      const expanded = new Set<string>();
      seedDefaults(expanded);
      st = { expanded, seen: new Set(ids) };
      this.artsStateByMeta.set(m, st);
      return st.expanded;
    }
    const prevSeenCount = st.seen.size;
    if (st.selected && !idSet.has(st.selected)) delete st.selected;
    for (const id of [...st.expanded]) if (!idSet.has(id)) st.expanded.delete(id);
    for (const id of [...st.seen]) if (!idSet.has(id)) st.seen.delete(id);
    const newlyAdded = ids.filter(id => !st!.seen.has(id));
    for (const id of newlyAdded) st.seen.add(id);
    if (newlyAdded.length === 1 && prevSeenCount > 0) {
      st.expanded.add(newlyAdded[0]);
    } else if (newlyAdded.length > 1 && st.expanded.size === 0) {
      seedDefaults(st.expanded);
    }
    return st.expanded;
  }

  private artHeadlineMetricHtml(hero: Actor, inst: SkillInstance): string {
    const preview = previewSkill(hero, inst);
    const eff = effectiveSkillLevel(inst);
    const cached = this.artHeadlineMemo.get(preview);
    if (cached && cached.lvl === eff) return cached.html;
    let html: string;
    if (preview.estimatedHitDps !== undefined) {
      html = `Est. hit DPS <strong>≈ ${esc(formatPreviewMetric(preview.estimatedHitDps))}</strong>`;
    } else {
      const rows = preview.rows;
      const priority = ['minionCap', 'guardArtAbsorb', 'guardArtCapacity', 'guardSurge_protection', 'absorb', 'invocation_release', 'replenish', 'trigger'];
      const feature = priority.map(k => rows.find(r => r.key === k)).find(Boolean)
        ?? rows.find(r => r.key.startsWith('buff_'))
        ?? rows.find(r => r.key === 'damage');
      if (feature && !/\d+\s*mana\b|\d+(?:\.\d+)?s\s*cd\b/i.test(feature.value)) {
        html = `${esc(feature.label)} <strong>${esc(feature.value)}</strong>`;
      } else {
        html = `Effective level <strong>Lv ${eff}</strong>`;
      }
    }
    this.artHeadlineMemo.set(preview, { lvl: eff, html });
    return html;
  }

  private toggleArtCard(skillId: string): void {
    const seat = this.panelSeat(this.inventory);
    const m = seat.meta;
    const st = this.artsStateByMeta.get(m);
    if (!st) return;
    const scrollEl = this.buildPanel.querySelector<HTMLElement>('.build-scroll');
    const cardBefore = this.buildPanel.querySelector<HTMLElement>(`.arts-card[data-skill-id="${CSS.escape(skillId)}"]`);
    const needScrollPin = !!scrollEl && scrollEl.scrollTop > 0;
    const offsetBefore = needScrollPin && cardBefore
      ? cardBefore.getBoundingClientRect().top - scrollEl!.getBoundingClientRect().top
      : null;
    const nextExpanded = !st.expanded.has(skillId);
    if (nextExpanded) st.expanded.add(skillId);
    else st.expanded.delete(skillId);

    const inst = m.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
    if (inst && cardBefore && cardBefore.isConnected && this.skillsOpen && this.folioDrawn(this.buildPanel)) {
      const cardHtml = this.renderSingleArtCardHtml(inst, nextExpanded, this.buildArtCardContext(seat));
      const tmp = document.createElement('div');
      const marker = document.createComment('');
      cardBefore.before(marker);
      tmp.appendChild(cardBefore);
      replaceAbilityPanelHtml(tmp, cardHtml);
      const newCard = tmp.firstElementChild as HTMLElement | null;
      if (newCard) {
        marker.replaceWith(newCard);
        this.panelHtml.delete(this.buildPanel);
        this.panelHtmlRev++;
        decorateArtCard(newCard, inst.def.name);
        this.paintSelectedArt(seat, true);
        this.artsEngraving.restoreLive();
        this.wireLearnedList(newCard, () => this.refreshInventory());
        this.paintPortraitsIn(newCard);
        this.syncArtsSupportMask();
        dndRefreshHover();
        if (scrollEl && offsetBefore !== null && scrollEl.isConnected) {
          const offsetAfter = newCard.getBoundingClientRect().top - scrollEl.getBoundingClientRect().top;
          if (Math.abs(offsetAfter - offsetBefore) > 0.5) {
            scrollEl.scrollTop += (offsetAfter - offsetBefore);
          }
        }
        if (!nextExpanded) this.scheduleArtsMarqueeSync();
        return;
      }
      marker.remove();
    }

    this.refreshInventory();
    if (offsetBefore !== null) {
      const nextScroll = this.buildPanel.querySelector<HTMLElement>('.build-scroll');
      const cardAfter = this.buildPanel.querySelector<HTMLElement>(`.arts-card[data-skill-id="${CSS.escape(skillId)}"]`);
      if (nextScroll && cardAfter) {
        const offsetAfter = cardAfter.getBoundingClientRect().top - nextScroll.getBoundingClientRect().top;
        nextScroll.scrollTop += (offsetAfter - offsetBefore);
      }
    }
  }

  private syncArtsMarquees(container: HTMLElement): void {
    const slots = container.querySelectorAll<HTMLElement>('.arts-collapsed-name');
    if (!slots.length) return;
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      for (const slot of slots) {
        if (slot.classList.contains('is-gliding')) {
          slot.classList.remove('is-gliding');
          slot.style.removeProperty('--marquee-shift');
          slot.style.removeProperty('--marquee-dur');
        }
      }
      return;
    }
    // Strict read pass first so setting custom properties / classes never interleaves forced reflows.
    const updates: { slot: HTMLElement; over: number }[] = [];
    for (const slot of slots) {
      const glider = slot.querySelector<HTMLElement>('.arts-name-glider');
      updates.push({ slot, over: glider ? glider.scrollWidth - slot.clientWidth : 0 });
    }
    for (let i = 0; i < updates.length; i++) {
      const { slot, over } = updates[i];
      if (over > 2) {
        const shift = `-${Math.ceil(over + 8)}px`;
        const dur = `${Math.max(4.5, Math.ceil(over + 8) / 24 + 2.4).toFixed(2)}s`;
        if (slot.style.getPropertyValue('--marquee-shift') !== shift) slot.style.setProperty('--marquee-shift', shift);
        if (slot.style.getPropertyValue('--marquee-dur') !== dur) slot.style.setProperty('--marquee-dur', dur);
        slot.classList.add('is-gliding');
      } else if (slot.classList.contains('is-gliding')) {
        slot.classList.remove('is-gliding');
        slot.style.removeProperty('--marquee-shift');
        slot.style.removeProperty('--marquee-dur');
      }
    }
  }

  private syncArtsSupportMask(): void {
    const panel = this.buildPanel;
    if (!this.skillsOpen || panel.classList.contains('hidden')) {
      this.appliedArtsMaskKey = '';
      if (panel.hasAttribute('data-sup-mask') || panel.hasAttribute('data-art-carry')) {
        panel.removeAttribute('data-sup-mask');
        panel.removeAttribute('data-art-carry');
        for (const el of panel.querySelectorAll<HTMLElement>('.is-art-src, .is-sup-masked, .is-sup-fit, .is-sup-fit-slot')) {
          el.classList.remove('is-art-src', 'is-sup-masked', 'is-sup-fit', 'is-sup-fit-slot');
          el.style.removeProperty('--sup-mask-col');
        }
      }
      return;
    }
    const w = this.getWorld();
    const seat = this.panelSeat(this.inventory);
    const m = seat.meta;
    const carried = dndCarried();
    let isArtCarry = false;
    let carriedArtId = '';
    if (carried) {
      if (carried.kind === 'rackSeat') {
        isArtCarry = true;
        carriedArtId = w.seatHero(seat).skills[Number(carried.arg)]?.def.id ?? '';
      } else if (carried.kind === 'artCard' || carried.kind === 'rackGrant') {
        isArtCarry = true;
        carriedArtId = carried.arg;
      } else if (carried.kind === 'gearItem') {
        const item = this.fastBagItem(m, Number(carried.arg));
        if (item?.gem?.kind === 'skill') isArtCarry = true;
      }
    }

    let testFit: ((inst: SkillInstance) => boolean) | null = null;
    let cachedFitsById: Map<string, boolean> | null = null;
    let fitSourceKey = 'none';
    let maskColor = '';

    if (carried) {
      if (carried.kind === 'gearItem') {
        const item = this.fastBagItem(m, Number(carried.arg));
        const sup = item?.gem?.kind === 'support' ? SUPPORTS[item.gem.supportId] : undefined;
        if (item && sup) {
          maskColor = sup.color;
          const hit = this.getBagSupportArtFits(w, seat, item);
          if (hit) {
            cachedFitsById = hit.fitsById;
            fitSourceKey = `bagSup:${hit.cutKey}`;
          }
        }
      } else if (carried.kind === 'sockGem') {
        const idx = carried.arg.lastIndexOf(':');
        const fromSkill = idx > 0 ? carried.arg.slice(0, idx) : '';
        const fromSock = idx > 0 ? Number(carried.arg.slice(idx + 1)) : -1;
        const srcInst = m.knownSkills.get(fromSkill) ?? seat.grantedInsts?.get(fromSkill);
        const gem = srcInst?.sockets[fromSock];
        if (gem) {
          maskColor = gem.def.color;
          fitSourceKey = `sockGem:${carried.arg}`;
          testFit = inst => fromSkill === inst.def.id
            || inst.sockets.some((_, sIdx) => w.canMoveSocketSupport(fromSkill, fromSock, inst.def.id, sIdx, seat));
        }
      } else if (carried.kind === 'bagSockGem') {
        const [uid, bagSock] = carried.arg.split(':').map(Number);
        const item = this.fastBagItem(m, uid);
        const gem = item && bagSkillSupport(item, bagSock);
        if (gem) {
          maskColor = gem.def.color;
          fitSourceKey = `bagSockGem:${carried.arg}:${this.supportCutKey(gem.def, gem.rolled)}`;
          testFit = inst => inst.sockets.some((_, sIdx) => w.canTransferBagSupport(uid, bagSock, inst.def.id, sIdx, seat));
        }
      } else if (carried.kind === 'graftChip') {
        const src = graftSourcesOf(m.allocated, m.choices, PASSIVE_NODES).find(s => s.key === carried.arg);
        const sup = src ? SUPPORTS[src.graft.support] : undefined;
        if (sup) {
          maskColor = sup.color ?? '#b8a2e8';
          fitSourceKey = `graft:${carried.arg}:${m.grafts[carried.arg] ?? ''}`;
          testFit = inst => m.knownSkills.has(inst.def.id) && m.grafts[carried.arg] !== inst.def.id;
        }
      }
    } else if (this.hoveredBagSupportUid !== null) {
      const item = this.fastBagItem(m, this.hoveredBagSupportUid);
      const sup = item?.gem?.kind === 'support' ? SUPPORTS[item.gem.supportId] : undefined;
      if (item && sup) {
        maskColor = sup.color;
        const hit = this.getBagSupportArtFits(w, seat, item);
        if (hit) {
          cachedFitsById = hit.fitsById;
          fitSourceKey = `bagSup:${hit.cutKey}`;
        }
      }
    }

    const cacheStamp = (cachedFitsById || testFit) ? this.getArtsSupportCache(w, seat).stamp : '';
    const nextAppliedKey = `${this.panelHtmlRev}|${isArtCarry ? 1 : 0}:${carriedArtId}|${fitSourceKey}|${maskColor}|${cacheStamp}`;
    if (this.appliedArtsMaskKey === nextAppliedKey) return;
    this.appliedArtsMaskKey = nextAppliedKey;

    const hadArtCarry = panel.hasAttribute('data-art-carry');
    if (isArtCarry !== hadArtCarry) panel.toggleAttribute('data-art-carry', isArtCarry);
    if (isArtCarry || hadArtCarry) {
      for (const el of panel.querySelectorAll<HTMLElement>('.arts-rack-seat[data-skill-id], .arts-card[data-skill-id]')) {
        el.classList.toggle('is-art-src', !!carriedArtId && el.dataset.skillId === carriedArtId);
      }
    }

    if (!cachedFitsById && !testFit) {
      if (!panel.hasAttribute('data-sup-mask')) return;
      panel.removeAttribute('data-sup-mask');
      for (const el of panel.querySelectorAll<HTMLElement>('.is-sup-masked, .is-sup-fit, .is-sup-fit-slot')) {
        el.classList.remove('is-sup-masked', 'is-sup-fit', 'is-sup-fit-slot');
        el.style.removeProperty('--sup-mask-col');
      }
      return;
    }

    if (!panel.hasAttribute('data-sup-mask')) panel.setAttribute('data-sup-mask', '1');
    let fitsById = cachedFitsById;
    if (!fitsById) {
      fitsById = new Map<string, boolean>();
      for (const inst of m.knownSkills.values()) fitsById.set(inst.def.id, testFit!(inst));
      if (seat.grantedInsts) {
        for (const inst of seat.grantedInsts.values()) fitsById.set(inst.def.id, testFit!(inst));
      }
    }
    for (const el of panel.querySelectorAll<HTMLElement>('.arts-rack-empty')) {
      el.classList.add('is-sup-masked');
    }
    for (const el of panel.querySelectorAll<HTMLElement>('.arts-rack-seat[data-skill-id], .arts-card[data-skill-id]')) {
      const fits = !!fitsById.get(el.dataset.skillId!);
      el.classList.toggle('is-sup-fit', fits);
      el.classList.toggle('is-sup-masked', !fits);
      if (el.classList.contains('arts-card')) {
        if (fits) el.style.setProperty('--sup-mask-col', maskColor);
        else el.style.removeProperty('--sup-mask-col');
        for (const slotEl of el.querySelectorAll<HTMLElement>('.arts-sup-empty')) {
          slotEl.classList.toggle('is-sup-fit-slot', fits);
          if (fits) slotEl.style.setProperty('--sup-mask-col', maskColor);
          else slotEl.style.removeProperty('--sup-mask-col');
        }
      }
    }
  }

  // More than one Art can be expanded. Only the last one chosen by this
  // seat keeps its light, on both the rack and the complete entry.
  private paintSelectedArt(seat: Seat, replaced = false): void {
    const id = this.artsStateByMeta.get(seat.meta)?.selected;
    // Two co-op seats can have identical cached markup but different choices.
    if (!replaced && id === this.paintedArtId) return;
    this.paintedArtId = id;
    for (const el of this.buildPanel.querySelectorAll<HTMLElement>('.arts-card, .arts-rack-seat')) {
      el.classList.toggle('is-art-selected', !!id && el.dataset.skillId === id);
    }
  }

  private installArtsMaskListeners(): void {
    // Capture before a chevron or rack jump replaces its own target.
    this.buildPanel.addEventListener('click', e => {
      if (dndCarried() || !(e.target instanceof Element) || e.target.closest('[data-rackunbind]')) return;
      const id = e.target.closest<HTMLElement>('.arts-card, .arts-rack-seat')?.dataset.skillId;
      if (!id) return;
      const seat = this.panelSeat(this.inventory);
      const state = this.artsStateByMeta.get(seat.meta);
      if (!state || state.selected === id) return;
      state.selected = id;
      this.paintSelectedArt(seat);
    }, true);
    document.addEventListener('dndstart', () => this.syncArtsSupportMask());
    document.addEventListener('dndend', () => this.syncArtsSupportMask());
    this.inventory.addEventListener('mouseover', (e) => {
      if (dndCarried()) return;
      const tile = (e.target as Element | null)?.closest<HTMLElement>('.bag-item-tile[data-item-uid]');
      const uid = tile ? Number(tile.dataset.itemUid) : null;
      if (uid === this.lastHoveredBagTileUid) return;
      this.lastHoveredBagTileUid = uid;
      const m = this.panelSeat(this.inventory).meta;
      const item = uid !== null ? this.fastBagItem(m, uid) : undefined;
      const next = item?.gem?.kind === 'support' ? item.uid : null;
      if (next !== this.hoveredBagSupportUid) {
        this.hoveredBagSupportUid = next;
        this.syncArtsSupportMask();
      }
    });
    this.inventory.addEventListener('mouseleave', () => {
      this.lastHoveredBagTileUid = null;
      if (this.hoveredBagSupportUid !== null) {
        this.hoveredBagSupportUid = null;
        this.syncArtsSupportMask();
      }
    });
    window.addEventListener('resize', this.scheduleArtsMarqueeSync);
    if (typeof ResizeObserver === 'function') {
      this.artsResizeObserver = new ResizeObserver(this.scheduleArtsMarqueeSync);
      this.artsResizeObserver.observe(this.buildPanel);
    }
  }

  private scheduleArtsMarqueeSync = (): void => {
    if (!this.skillsOpen || this.artsMarqueeRaf) return;
    this.artsMarqueeRaf = requestAnimationFrame(() => {
      this.artsMarqueeRaf = 0;
      if (this.skillsOpen) this.syncArtsMarquees(this.buildPanel);
    });
  };

  /** Wire the learned-list buttons in whichever container rendered it. */
  private wireLearnedList(container: HTMLElement, refresh: () => void): void {
    const world = this.getWorld();
    const q = <T extends HTMLElement>(sel: string): T[] => {
      const out = [...container.querySelectorAll<T>(sel)];
      if (container.matches(sel)) out.unshift(container as unknown as T);
      return out;
    };
    // Top-rack explicit ✕ unlearn button:
    q<HTMLButtonElement>('button[data-rackunbind]').forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const hero = this.getWorld().seatHero(this.panelSeat(this.inventory));
      const inst = hero.skills[Number(btn.dataset.rackunbind)];
      if (inst) this.requestMemory(this.buildPanel, this.rackAddress(Number(btn.dataset.rackunbind)),
        { t: 'unlearn', skillId: inst.def.id }, refresh);
    }));
    // Top-rack left-click -> navigate to & expand that Art card; right-click -> unlearn!
    q<HTMLElement>('.arts-rack-seat[data-rack-jump]').forEach(seatEl => {
      seatEl.addEventListener('click', (e) => {
        if (dndCarried() || (e.target as Element | null)?.closest('button')) return;
        const skillId = seatEl.dataset.rackJump!;
        const seat = this.panelSeat(this.inventory);
        const st = this.artsStateByMeta.get(seat.meta);
        if (st) st.expanded.add(skillId);
        this.artsFlashSkillId = skillId;
        refresh();
        const card = container.querySelector<HTMLElement>(`.arts-card[data-skill-id="${CSS.escape(skillId)}"]`);
        card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setTimeout(() => {
          if (this.artsFlashSkillId === skillId) {
            this.artsFlashSkillId = null;
            container.querySelector(`.arts-card[data-skill-id="${CSS.escape(skillId)}"]`)?.classList.remove('is-flash');
          }
        }, 680);
      });
      seatEl.addEventListener('contextmenu', (e) => {
        if (dndCarried()) return;
        const skillId = seatEl.dataset.rackJump!;
        const seat = this.panelSeat(this.inventory);
        const selector = `[data-rack-jump="${CSS.escape(skillId)}"]`;
        if (!seat.meta.knownSkills.has(skillId)) {
          if (seat.grantedInsts?.has(skillId)) {
            e.preventDefault();
            hideTooltip();
            this.memoryAnswer(this.buildPanel, selector, { kind: 'granted' });
          }
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        hideTooltip();
        this.requestMemory(this.buildPanel, selector, { t: 'unlearn', skillId }, refresh);
      });
    });
    // Lower Art card right-click -> unlearn back to inventory (identical to top rack),
    // while keeping sockets, conduit wells, grafts, and utility buttons protected.
    q<HTMLElement>('.arts-card[data-skill-id]').forEach(card => card.addEventListener('contextmenu', (e) => {
      if (dndCarried()) return;
      const target = e.target as Element | null;
      if (target?.closest('[data-tip="socketed-support"], .support-slot, .arts-col-ins, .arts-collapsed-sockets, .graft-chip, button:not(.skill-tree-link), .tree-summary')) {
        e.preventDefault();
        return;
      }
      const skillId = card.dataset.skillId!;
      const seat = this.panelSeat(this.inventory);
      if (!seat.meta.knownSkills.has(skillId) && !seat.grantedInsts?.has(skillId)) return;
      e.preventDefault();
      hideTooltip();
      world.requestMeta({ t: 'unlearn', skillId });
      refresh();
    }));
    // Inscribed inscription right-click (collapsed medallion OR expanded capsule) -> unsocket to bag:
    q<HTMLElement>('[data-tip="socketed-support"]').forEach(chip => chip.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (dndCarried()) return;
      const skillId = chip.dataset.skillId;
      const socket = Number(chip.dataset.socket);
      if (!skillId || !Number.isInteger(socket) || socket < 0) return;
      hideTooltip();
      world.requestMeta({ t: 'unsocket', skillId, socket });
      refresh();
    }));
    // Passive/worn graft chips right-click -> unbind movable graft (never unlearn parent Art):
    q<HTMLElement>('.graft-chip').forEach(chip => chip.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (dndCarried()) return;
      const key = chip.dataset.graftLift;
      if (!key) return;
      const seat = this.panelSeat(this.inventory);
      if (!seat.meta.grafts[key]) return;
      hideTooltip();
      if (this.liftedGraftKey === key) this.liftedGraftKey = null;
      world.requestMeta({ t: 'bindGraft', key, skillId: null });
      refresh();
    }));
    // Pinned card collapse/expand chevron [⌄]/[⌃] (preserves exact viewing position):
    q<HTMLButtonElement>('button[data-arts-toggle]').forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleArtCard(btn.dataset.artsToggle!);
    }));
    // Clicking a collapsed card row (outside inner buttons/sockets) expands it cleanly:
    q<HTMLElement>('[data-arts-row-expand]').forEach(row => row.addEventListener('click', (e) => {
      if (dndCarried()) return;
      const inner = (e.target as Element | null)?.closest('button, [data-tip="socketed-support"], .support-slot');
      if (inner && row.contains(inner)) return;
      this.toggleArtCard(row.dataset.artsRowExpand!);
    }));
    // Symmetric quick-click on an expanded card's header (outside tree-link/threshold chips) collapses it:
    q<HTMLElement>('[data-arts-head-collapse]').forEach(head => head.addEventListener('click', (e) => {
      if (dndCarried()) return;
      const inner = (e.target as Element | null)?.closest('button, [data-tip="skill-threshold"]');
      if (inner && head.contains(inner)) return;
      this.toggleArtCard(head.dataset.artsHeadCollapse!);
    }));
    // Mimic repertoire chips: pick the form this press wears.
    q<HTMLButtonElement>('button[data-mimicsel]').forEach(btn => btn.addEventListener('click', () => {
      world.requestMeta({ t: 'mimicSelect', sid: btn.dataset.mimicsel! });
      refresh();
    }));
    // Skill-mode tree chips: spend/replace the pick (host-authoritative
    // via the pickTreeNode intent — the engine gate speaks the refusals).
    q<HTMLButtonElement>('button[data-modepick]').forEach(btn => btn.addEventListener('click', () => {
      const [skillId, nodeId] = btn.dataset.modepick!.split(':');
      const seat = this.panelSeat(container), prior = world.lastOath?.get(seat);
      const current = seat.meta.knownSkills.get(skillId);
      const block = current && world.treePickBlock(seat, current, nodeId);
      if (block && current && treeSpentCount(current.treeNodes, nodeId) < treeInstanceNodeRanks(current, nodeId)) {
        this.branchMotion.show(container, () => btn, current, nodeId, block,
          () => this.getWorld() === world && this.panelSeat(container) === seat && this.folioDrawn(container));
        return;
      }
      this.branchMotion.stop();
      const contact = btn.getBoundingClientRect();
      world.requestMeta({ t: 'pickTreeNode', skillId, nodeId });
      refresh();
      const cue = world.lastOath?.get(seat);
      if (cue?.kind === 'tree' && cue !== prior) this.oathMotion.show(cue, container, contact,
        () => this.getWorld() === world && world.lastOath.get(seat) === cue && this.folioDrawn(container));
    }));
    const owner = this.panelSeat(this.inventory);
    q<HTMLButtonElement>('button[data-levelup]').forEach(btn => {
      const skillId = btn.dataset.levelup!, id = CSS.escape(skillId);
      const selector = `.arts-card[data-skill-id="${id}"] .arts-power-bar .bind-btns`;
      this.bindMemoryLimit(this.buildPanel, btn, selector, () => {
        const inst = owner.meta.knownSkills.get(skillId);
        if (!inst) return;
        if (inst.level >= skillMaxLevel(inst.def)) return { kind: 'max' };
        return this.shortMemoryCost(owner, skillLevelAbilityCost(inst.level + 1));
      });
      btn.addEventListener('click', () => this.requestMemory(this.buildPanel, selector, { t: 'levelSkill', skillId }, refresh));
    });
    // Tree surfaces follow the Skills page's owner. Native buttons also keep
    // keyboard activation and data-drag-pass press-drag passthrough.
    q<HTMLButtonElement>('button[data-treeopen]').forEach(btn => btn.addEventListener('click', () => {
      const seatId = this.panelSeatIds.get(container) ?? this.panelSeatIds.get(this.buildPanel) ?? this.panelSeatIds.get(this.inventory);
      this.openSkillTree(btn.dataset.treeopen!, seatId);
    }));
    // Re-read at contact. A new attacker or a full pack can invalidate an
    // already-open card. No rejected click queues a change on another seat.
    q<HTMLButtonElement>('button[data-unsocket],button[data-unsocket-bag]').forEach(btn => btn.addEventListener('click', () => {
      const seat = this.panelSeat(this.inventory);
      const stored = btn.dataset.unsocketBag !== undefined;
      const [id, index] = (btn.dataset.unsocketBag ?? btn.dataset.unsocket!).split(':');
      const socket = Number(index);
      const gate = world.swapReadiness(seat, 'unsocket', stored ? undefined : id);
      const reason = gate.reason ? (gate.remaining !== undefined ? 'hot' : 'foe')
        : freeCellCount(seat.meta.items) < 1 ? 'full' : undefined;
      if (reason) {
        // Refresh a stale field warning before anchoring. Otherwise the
        // next readiness refresh replaces the pressed control mid-recoil.
        const attr = stored ? 'data-unsocket-bag' : 'data-unsocket';
        const selector = `button[${attr}="${CSS.escape(id + ':' + index)}"]`;
        if (gate.reason && !btn.hasAttribute('aria-disabled')) refresh();
        const target = this.buildPanel.querySelector<HTMLButtonElement>(selector);
        if (target) this.inscriptionMotion.show(this.buildPanel, target, reason, () =>
          this.getWorld() === world && target.isConnected && this.folioDrawn(this.buildPanel) && this.panelSeat(this.inventory) === seat);
        return;
      }
      this.inscriptionMotion.stop();
      if (stored) hideTooltip();
      if (stored) world.requestMeta({ t: 'unsocketBagSkill', uid: Number(id), socket });
      else world.requestMeta({ t: 'unsocket', skillId: id, socket });
      refresh();
    }));
    q<HTMLButtonElement>('button[data-unsocket-bag]').forEach(btn => btn.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      if (!dndCarried()) btn.click();
    }));
    q<HTMLElement>('[data-graft-lift]').forEach(chip => chip.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-graft-unbind]')) return;
      const key = chip.dataset.graftLift!;
      this.liftedGraftKey = this.liftedGraftKey === key ? null : key;
      refresh();
    }));
    q<HTMLButtonElement>('button[data-graft-bind]').forEach(btn => btn.addEventListener('click', () => {
      if (!this.liftedGraftKey) return;
      world.requestMeta({ t: 'bindGraft', key: this.liftedGraftKey, skillId: btn.dataset.graftBind! });
      this.liftedGraftKey = null;
      refresh();
    }));
    q<HTMLButtonElement>('button[data-graft-unbind]').forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      world.requestMeta({ t: 'bindGraft', key: btn.dataset.graftUnbind!, skillId: null });
      this.liftedGraftKey = null;
      refresh();
    }));
  }

  // ------------------------------------------------------------ passive tree

  toggleTree(seatId?: string, mode: InventoryPageRequest = 'toggle'): boolean {
    const seat = this.couchSeatFor(seatId);
    if (this.inventoryPages.isIndependent('passives', seat.id)) {
      if (mode === 'show') return true;
      this.closeTree();
      return false;
    }
    if (this.pageSealed('passives', seat)) return false;
    const front = this.inventoryPages.isOpen('passives') && this.panelSeat(this.passiveTree) === seat
      && this.folio.bookFor('passives')?.front === 'passives';
    if (!front && !DEV.passiveTreeEditor && this.getSettings().passiveTreeFullWindow) {
      return this.maximizeTree(seat.id);
    }
    return this.inventoryPages.request('passives', seat.id, mode);
  }

  private maximizeTree(owner: string): boolean {
    const opener = document.activeElement;
    if (!this.inventoryPages.openIndependent('passives', owner)) return false;
    this.treeOpener = opener instanceof HTMLElement && !this.passiveTree.contains(opener) ? opener : null;
    this.closeTreePopup();
    this.focusTreeWindowButton();
    return true;
  }

  private focusTreeWindowButton(): void {
    this.passiveTree.querySelector<HTMLButtonElement>('[data-tree-window]')?.focus({ preventScroll: true });
  }

  closeTree(): void {
    const fullWindow = this.treeFullWindow;
    const opener = this.treeOpener;
    this.inventoryPages.close('passives');
    if (fullWindow) {
      const target = opener?.isConnected && opener !== document.body && opener.getClientRects().length
        ? opener : this.inventory.querySelector<HTMLElement>('[data-passiveflap]');
      if (target?.getClientRects().length) target.focus({ preventScroll: true });
    }
  }

  dismissFullWindowTree(seatId = this.getWorld().localSeat.id): boolean {
    if (!this.inventoryPages.isIndependent('passives', seatId)) return false;
    if (this.choicePopup) this.closeChoicePopup();
    else this.closeTree();
    return true;
  }

  private treeBoxMemo = new Map<string, { minX: number; minY: number; w: number; h: number }>();

  /** Fit box over the ACTIVE REALM's nodes (+padding) — the zoom/pan
   *  reference frame. Each realm tab auto-fits its own constellation. */
  private computeTreeBox(): void {
    const seat = this.panelSeat(this.passiveTree);
    const circular = !DEV.passiveTreeEditor && this.treeRealm === MAIN_REALM &&
      !!(this.getWorld().starAstrolabeUnlocked(seat) || seat.meta.ringRotations?.middle || seat.meta.ringRotations?.outer);
    const memoKey = !DEV.passiveTreeEditor ? `${this.treeRealm}|${circular ? 1 : 0}` : '';
    if (memoKey) {
      const hit = this.treeBoxMemo.get(memoKey);
      if (hit) { this.treeBox = { ...hit }; return; }
    }
    const allNodes: PassiveNode[] = [];
    for (const k in PASSIVE_NODES) {
      const n = PASSIVE_NODES[k];
      if (realmIdOf(n) === this.treeRealm) allNodes.push(n);
    }
    if (!allNodes.length) { this.treeBox = { minX: 0, minY: 0, w: 1000, h: 1000 }; }
    else {
      const PAD = 45;
      if (circular) {
        let maxR = 0;
        for (let i = 0; i < allNodes.length; i++) {
          const d = Math.hypot(allNodes[i].x - STAR_CENTER.x, allNodes[i].y - STAR_CENTER.y);
          if (d > maxR) maxR = d;
        }
        const r = maxR + PAD;
        this.treeBox = { minX: STAR_CENTER.x - r, minY: STAR_CENTER.y - r, w: 2 * r, h: 2 * r };
        if (memoKey) this.treeBoxMemo.set(memoKey, { ...this.treeBox });
        return;
      }
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < allNodes.length; i++) {
        const p = allNodes[i];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      let bMinX = minX - PAD, bMaxX = maxX + PAD;
      const bMinY = minY - PAD, bMaxY = maxY + PAD;
      const rawW = bMaxX - bMinX, rawH = bMaxY - bMinY;
      // The main star is circular; keep its fitted box at least 1:1 wide so
      // width:100%/height:auto never stretches the opening view past shorter screens.
      if (this.treeRealm === MAIN_REALM && rawW < rawH) {
        const padX = (rawH - rawW) / 2;
        bMinX -= padX; bMaxX += padX;
      }
      this.treeBox = { minX: bMinX, minY: bMinY, w: bMaxX - bMinX, h: rawH };
    }
    // EDITOR: keep the whole authoring space reachable, not just the fitted
    // nodes — the main star unions with the raw 6000×6000 canvas (the editor's
    // old fixed viewBox), realm constellations pad outward so new nodes have
    // empty room to grow into. Pan clamps then honour the expanded box.
    if (DEV.passiveTreeEditor) {
      let { minX, minY } = this.treeBox;
      let maxX = minX + this.treeBox.w, maxY = minY + this.treeBox.h;
      if (this.treeRealm === MAIN_REALM) {
        minX = Math.min(minX, 0); minY = Math.min(minY, 0);
        maxX = Math.max(maxX, 6000); maxY = Math.max(maxY, 6000);
      } else {
        const GROW = 300;
        minX -= GROW; minY -= GROW; maxX += GROW; maxY += GROW;
      }
      this.treeBox = { minX, minY, w: maxX - minX, h: maxY - minY };
    } else if (memoKey) {
      this.treeBoxMemo.set(memoKey, { ...this.treeBox });
    }
  }

  /** DEFAULT VIEW: passiveTreeArtAnchor centres the hub/class region at a readable
   *  zoom (a ~1200-unit window), instead of the whole 6000-unit expanse —
   *  the tree can grow without the first impression shrinking. Zoom out /
   *  reset to survey everything; pan clamps keep the window on the tree. */
  private centerTreeOnStart(): void {
    this.computeTreeBox();
    // The EDITOR opens surveying the whole authoring canvas (its old fixed
    // viewBox framing) — zoom/pan navigate in from there.
    if (DEV.passiveTreeEditor) { this.treeZoom = 1; this.treePan = { x: 0, y: 0 }; return; }
    // Realm tabs open FIT-TO-CONSTELLATION (small stars read whole); only
    // the main star frames its central portrait and nearby starts at a readable zoom.
    if (this.treeRealm !== MAIN_REALM) { this.treeZoom = 1; this.treePan = { x: 0, y: 0 }; return; }
    const start = PASSIVE_NODES[classStartNode(this.panelSeat(this.passiveTree).meta.classDef.id)];
    if (!start) return;
    const focus = passiveTreeArtAnchor(start);
    const b = this.treeBox;
    const VIEW = PASSIVE_TREE_VIEW_CFG.openingSpan;
    this.treeZoom = clamp(Math.max(b.w, b.h) / VIEW, 1, 8);
    this.treePan = {
      x: focus.x - (b.minX + b.w / 2),
      y: focus.y - (b.minY + b.h / 2),
    };
  }

  private astrolabeService: string | null = null;
  private passiveTreeArtStamp = '';
  private passiveSearchTextMemo = new WeakMap<PassiveNode, string>();
  private defaultStdNodeMarkupMemo = new WeakMap<PassiveNode, string>();
  private passivePrewarmScheduled = false;
  private passivePrewarmNodeCursor = 0;
  private passiveDataPrewarmed = false;
  private passiveLastLiveWorldTime = -1;
  private passiveLivePlayFrames = 0;
  private treeViewportInteractive = false;
  private staticRealmGraphMemo = new Map<string, {
    stdNodes: PassiveNode[];
    stdClearNodes: { node: PassiveNode; x: number; y: number; radius: number }[];
    stdEdges: { a: PassiveNode; b: PassiveNode; skel: boolean; len: number; key: string; routeKey: string; inactiveHtml: string }[];
    stdEdgesByKey: { a: PassiveNode; b: PassiveNode; skel: boolean; len: number; key: string; routeKey: string; inactiveHtml: string }[];
    allInactiveEdgesHtml: string;
    stdClearEdges: (readonly [PassiveNode, PassiveNode])[];
    passiveRoutes: ReturnType<typeof passiveTreeRoutes>;
    skelMap: Map<string, boolean>;
  }>();
  private passiveTreeDomCache: {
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

  private pendingTreePrewarmTimer = 0;
  private pendingTreeLockRaf = 0;
  private pendingTreePrewarmSvg: SVGSVGElement | null = null;
  private pendingTreePrewarmSlices: (AstrolabeMountSlice & { index: boolean })[] = [];
  private pendingTreePrewarmCursor = 0;
  private pendingTreePrewarmConsume: ((slice: AstrolabeMountSlice & { index: boolean }) => void) | null = null;
  private pendingTreePrewarmFinalize: ((immediateLock: boolean) => void) | null = null;

  private cancelPendingTreePrewarm(): void {
    if (this.pendingTreePrewarmTimer) {
      clearTimeout(this.pendingTreePrewarmTimer);
      this.pendingTreePrewarmTimer = 0;
    }
    if (this.pendingTreeLockRaf) {
      cancelAnimationFrame(this.pendingTreeLockRaf);
      this.pendingTreeLockRaf = 0;
    }
    this.pendingTreePrewarmSvg = null;
    this.pendingTreePrewarmSlices.length = 0;
    this.pendingTreePrewarmCursor = 0;
    this.pendingTreePrewarmConsume = null;
    this.pendingTreePrewarmFinalize = null;
  }

  private flushPendingTreePrewarmBatches(): void {
    if (this.pendingTreePrewarmTimer) {
      clearTimeout(this.pendingTreePrewarmTimer);
      this.pendingTreePrewarmTimer = 0;
    }
    if (this.pendingTreeLockRaf) {
      cancelAnimationFrame(this.pendingTreeLockRaf);
      this.pendingTreeLockRaf = 0;
    }
    const svg = this.pendingTreePrewarmSvg;
    const consume = this.pendingTreePrewarmConsume;
    const finalize = this.pendingTreePrewarmFinalize;
    if (svg && svg.isConnected && consume) {
      const slices = this.pendingTreePrewarmSlices;
      for (let i = this.pendingTreePrewarmCursor; i < slices.length; i++) {
        consume(slices[i]);
      }
      this.cancelPendingTreePrewarm();
      finalize?.(true);
      return;
    }
    this.cancelPendingTreePrewarm();
  }

  invalidatePassiveTreeDomCache(): void {
    this.cancelPendingTreePrewarm();
    this.passiveTreeDomCache?.stage?.destroy();
    this.passiveTreeDomCache?.astrolabe?.destroy();
    this.passiveTreeDomCache = null;
    this.treeViewOwner = undefined;
    this.passiveTree.classList.remove('tree-warm');
    this.passiveTree.replaceChildren();
    this.panelHtml.delete(this.passiveTree);
  }

  /** True when an opaque full-window DOM page covers 100% of the viewport so
   *  Canvas2D world rendering behind it is completely invisible. */
  isWorldCanvasOccluded(): boolean {
    return !DEV.passiveTreeEditor && this.treeOpen && this.treeFullWindow
      && !this.passiveTree.classList.contains('hidden')
      && !this.passiveTree.classList.contains(FOLIO_SHELVED_CLASS);
  }

  private tickPassiveTreePrewarm(): void {
    if (DEV.passiveTreeEditor || !this.startMenu.classList.contains('hidden') || !this.accountScreen.classList.contains('hidden') || this.escapeMenuOpen) {
      this.passiveLivePlayFrames = 0;
      return;
    }
    const world = this.getWorld();
    if (!world.seats.length) return;
    if (!this.passiveDataPrewarmed && !this.passivePrewarmScheduled) {
      this.schedulePassiveDataSlice();
    }
    if (this.passiveTreeDomCache || this.treeOpen || this.uiBlocking()) {
      this.passiveLivePlayFrames = 0;
      return;
    }
    if (world.time !== this.passiveLastLiveWorldTime) {
      this.passiveLastLiveWorldTime = world.time;
      this.passiveLivePlayFrames++;
      if (this.passiveLivePlayFrames >= 20 && this.passiveDataPrewarmed && !this.passivePrewarmScheduled) {
        this.passivePrewarmScheduled = true;
        const schedule = typeof requestIdleCallback === 'function'
          ? (cb: () => void) => requestIdleCallback(cb, { timeout: 250 })
          : (cb: () => void) => setTimeout(cb, 16);
        schedule(() => {
          this.passivePrewarmScheduled = false;
          if (DEV.passiveTreeEditor || this.passiveTreeDomCache || this.treeOpen || !this.startMenu.classList.contains('hidden') || this.escapeMenuOpen || this.uiBlocking()) return;
          if (!this.getWorld().seats.length) return;
          this.refreshTree(true);
        });
      }
    }
  }

  private schedulePassiveDataSlice(): void {
    this.passivePrewarmScheduled = true;
    const schedule = typeof requestIdleCallback === 'function'
      ? (cb: () => void) => requestIdleCallback(cb, { timeout: 120 })
      : (cb: () => void) => setTimeout(cb, 16);
    schedule(() => {
      this.passivePrewarmScheduled = false;
      if (DEV.passiveTreeEditor || this.passiveDataPrewarmed || this.escapeMenuOpen) return;
      const g = this.getStaticRealmGraph(MAIN_REALM);
      const end = Math.min(g.stdNodes.length, this.passivePrewarmNodeCursor + 800);
      for (let i = this.passivePrewarmNodeCursor; i < end; i++) {
        this.getDefaultStdNodeMarkup(g.stdNodes[i]);
      }
      this.passivePrewarmNodeCursor = end;
      if (end >= g.stdNodes.length) {
        this.passiveDataPrewarmed = true;
      } else {
        this.schedulePassiveDataSlice();
      }
    });
  }

  private getDefaultStdNodeMarkup(node: PassiveNode): string {
    let html = this.defaultStdNodeMarkupMemo.get(node);
    if (html !== undefined) return html;
    const fill = node.kind === 'keystone' ? '#5a2a3a'
      : node.kind === 'notable' ? '#3a3a5a'
      : node.kind === 'attr' ? '#2a4a3a'
      : node.kind === 'choice' ? '#33244a'
      : '#26262e';
    const stroke = '#4a4a5e';
    const radius = passiveTreeNodeRadius(node);
    const passiveNodeVisual = resolvePassiveNodeVisual({
      id: node.id, kind: node.kind, node,
      group: undefined, localId: node.id,
    });
    const hitCircle = `<circle cx="${node.x}" cy="${node.y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${node.kind === 'keystone' || node.kind === 'notable' || node.kind === 'vocation' || node.kind === 'choice' ? 2.5 : 1.5}"${node.choice ? ' stroke-dasharray="4 3"' : ''} data-node="${node.id}" data-tip="pnode" class="tree-node${passiveNodeVisual ? ' passive-node-hit' : ''}"/>`;
    html = passiveNodeVisual
      ? `<g class="passive-node-visual">${hitCircle}${passiveNodeArt(node.x, node.y, radius, passiveNodeVisual, { allocated: false, available: false, locked: false, choice: !!node.choice, refund: false, keystone: node.kind === 'keystone' })}</g>`
      : hitCircle;
    this.defaultStdNodeMarkupMemo.set(node, html);
    return html;
  }

  private passiveTreeArtContext() {
    const { classDef, vocations } = this.panelSeat(this.passiveTree).meta;
    return { subjects: { class: [classDef.id], vocation: vocations }, variant: classDef.id, color: classDef.color };
  }

  private getStaticRealmGraph(realm: string) {
    let g = this.staticRealmGraphMemo.get(realm);
    if (g) return g;
    const isSkelNode = (n: PassiveNode): boolean => n.kind === 'start' || n.kind === 'attr' || n.id.startsWith('node_');
    const stdNodes = Object.values(PASSIVE_NODES).filter(n => realmIdOf(n) === realm && !n.vocation);
    const stdClearNodes = stdNodes.map(n => ({ node: n, x: n.x, y: n.y, radius: passiveTreeNodeRadius(n) }));
    const drawn = new Set<string>();
    const baseRouteEdges: [string, string][] = [];
    const stdEdges: { a: PassiveNode; b: PassiveNode; skel: boolean; len: number; key: string; routeKey: string; inactiveHtml: string }[] = [];
    for (let i = 0; i < stdNodes.length; i++) {
      const node = stdNodes[i];
      for (const other of PASSIVE_ADJACENCY[node.id] ?? []) {
        const b = PASSIVE_NODES[other];
        if (!b || b.vocation !== undefined || realmIdOf(b) !== realm) continue;
        const key = node.id < other ? `${node.id}|${other}` : `${other}|${node.id}`;
        if (drawn.has(key)) continue;
        drawn.add(key);
        baseRouteEdges.push(node.id < other ? [node.id, other] : [other, node.id]);
        stdEdges.push({
          a: node, b,
          skel: isSkelNode(node) && isSkelNode(b),
          len: Math.hypot(b.x - node.x, b.y - node.y),
          key,
          routeKey: passiveRouteKey(node.id, other),
          inactiveHtml: '',
        });
      }
    }
    const stdEdgesByKey = [...stdEdges].sort((u, v) => u.key.localeCompare(v.key));
    stdEdges.sort((u, v) => {
      const tu = u.skel ? 1 : 0, tv = v.skel ? 1 : 0;
      if (tu !== tv) return tu - tv;
      return tu === 0 ? (v.len - u.len) || u.key.localeCompare(v.key) : u.key.localeCompare(v.key);
    });
    const passiveRoutes = passiveTreeRoutes(stdNodes, baseRouteEdges);
    let allInactiveEdgesHtml = '';
    for (let i = 0; i < stdEdges.length; i++) {
      const e = stdEdges[i];
      const route = passiveRoutes.get(e.routeKey);
      e.inactiveHtml = route ? passiveTreeRouteArt(route, false, e.skel)
        : `<line x1="${e.a.x}" y1="${e.a.y}" x2="${e.b.x}" y2="${e.b.y}" data-a="${e.a.id}" data-b="${e.b.id}" stroke="${PASSIVE_TREE_ROUTE_CFG.inactive}" stroke-width="1.5"/>`;
      allInactiveEdgesHtml += e.inactiveHtml;
    }
    const skelMap = new Map(stdEdges.map(e => [e.routeKey, e.skel]));
    const stdClearEdges = stdEdges.map(e => [e.a, e.b] as const);
    g = { stdNodes, stdClearNodes, stdEdges, stdEdgesByKey, allInactiveEdgesHtml, stdClearEdges, passiveRoutes, skelMap };
    this.staticRealmGraphMemo.set(realm, g);
    return g;
  }

  private renderPassiveNodeMarkup(
    node: PassiveNode,
    m: Seat['meta'],
    adjacency: Record<string, string[]>,
    refundMode: boolean,
    refundableSet: Set<string> | null,
    nodeStateKeys: Map<string, string>,
  ): string {
    const allocated = m.allocated.has(node.id);
    const voc = node.vocation !== undefined ? VOCATIONS[node.vocation] : undefined;
    const gateOpen = node.vocation === undefined || vocationGateOpen(m.allocated, node.vocation);
    const dealClaimed = node.choice ? choiceDealClaimant(node, m.choices, PASSIVE_NODES) : null;
    const dealSpent = dealClaimed !== null && choiceGroupOf(node)?.deal === 'first';
    const clusterLocked = dealClaimed !== null && choiceGroupOf(node)?.deal === 'sole';
    const available = refundMode ? (allocated && !!refundableSet?.has(node.id)) : this.nodeAllocatable(node, m, adjacency);
    const refundActive = refundMode && (allocated || available || !!voc);
    const stateKey = `${allocated ? 1 : 0}${available ? 1 : 0}${gateOpen ? 1 : 0}${dealSpent ? 1 : 0}${clusterLocked ? 1 : 0}${refundActive ? 1 : 0}`;
    nodeStateKeys.set(node.id, stateKey);
    if (!DEV.passiveTreeEditor && voc === undefined && stateKey === '001000') {
      return this.getDefaultStdNodeMarkup(node);
    }
    const fill = refundMode && available ? '#9963bd'
      : allocated ? (voc?.color ?? (node.kind === 'choice' ? '#8a68c8' : '#c8a84b'))
      : node.kind === 'keystone' ? '#5a2a3a'
      : node.kind === 'notable' ? '#3a3a5a'
      : node.kind === 'attr' ? '#2a4a3a'
      : node.kind === 'vocation' ? '#241f33'
      : node.kind === 'choice' ? '#33244a'
      : '#26262e';
    const stroke = refundMode ? (available ? '#cf92f0' : '#4a4a5e')
      : node.kind === 'vocation' ? (voc?.color ?? '#ffe9a0')
      : allocated ? (available ? '#e6d8ff' : '#ffe9a0')
      : available ? (node.kind === 'choice' ? '#cbb8f0' : '#d8d4c8')
      : voc && !gateOpen ? VOCATION_LAYOUT_CFG.lockedStroke
      : voc ? VOCATION_LAYOUT_CFG.inactiveStroke : '#4a4a5e';
    const radius = passiveTreeNodeRadius(node);
    const passiveNodeVisual = !DEV.passiveTreeEditor ? resolvePassiveNodeVisual({
      id: node.id, kind: node.kind, node,
      group: node.vocation ? 'vocation:' + node.vocation : undefined,
      localId: node.vocation ? node.id.slice(('voc_' + node.vocation + '_').length) : node.id,
    }) : undefined;
    const hitCircle = `<circle cx="${node.x}" cy="${node.y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${node.kind === 'keystone' || node.kind === 'notable' || node.kind === 'vocation' || node.kind === 'choice' ? 2.5 : 1.5}"${node.choice && !dealSpent ? ' stroke-dasharray="4 3"' : ''}${clusterLocked ? ' opacity="0.45"' : ''} data-node="${node.id}" data-tip="pnode" class="tree-node${passiveNodeVisual ? ' passive-node-hit' : ''}${available ? ' available' : ''}${allocated ? ' allocated' : ''}"/>`;
    if (passiveNodeVisual) {
      return `<g class="passive-node-visual"${clusterLocked ? ' opacity="0.45"' : ''}>${hitCircle}${passiveNodeArt(node.x, node.y, radius, passiveNodeVisual,
        { allocated, available, locked: !gateOpen, choice: !!node.choice && !dealSpent, refund: refundMode && available, keystone: node.kind === 'keystone' })}</g>`;
    }
    return (voc ? `<circle cx="${node.x}" cy="${node.y}" r="${radius + VOCATION_LAYOUT_CFG.nodeBacking}" fill="${VOCATION_LAYOUT_CFG.backing}" pointer-events="none" aria-hidden="true"/>` : '') + hitCircle;
  }

  private buildVocationConstellationHtml(
    realm: string,
    m: Seat['meta'],
    adjacency: Record<string, string[]>,
    refundMode: boolean,
    refundableSet: Set<string> | null,
    nodeStateKeys: Map<string, string>,
  ): { vocEdgesHtml: string; vocGatesHtml: string; vocNodesHtml: string } {
    if (!m.vocations.length) return { vocEdgesHtml: '', vocGatesHtml: '', vocNodesHtml: '' };
    const vocSet = new Set(m.vocations);
    const visibleVocNode = (n: PassiveNode | undefined): n is PassiveNode =>
      !!n && realmIdOf(n) === realm && (n.vocation === undefined || vocSet.has(n.vocation));
    const vocNodes: PassiveNode[] = [];
    for (const k in PASSIVE_NODES) {
      const n = PASSIVE_NODES[k];
      if (n.vocation !== undefined && vocSet.has(n.vocation) && realmIdOf(n) === realm) vocNodes.push(n);
    }
    if (!vocNodes.length) return { vocEdgesHtml: '', vocGatesHtml: '', vocNodesHtml: '' };

    let vocEdgesHtml = '';
    const drawnVocEdges = new Set<string>();
    const vocClearEdges: (readonly [PassiveNode, PassiveNode])[] = [];
    for (let i = 0; i < vocNodes.length; i++) {
      const node = vocNodes[i];
      const voc = VOCATIONS[node.vocation!];
      if (!voc) continue;
      for (const other of PASSIVE_ADJACENCY[node.id] ?? []) {
        const b = PASSIVE_NODES[other];
        if (!visibleVocNode(b)) continue;
        const key = node.id < other ? `${node.id}|${other}` : `${other}|${node.id}`;
        if (drawnVocEdges.has(key)) continue;
        drawnVocEdges.add(key);
        vocClearEdges.push([node, b]);
        const active = m.allocated.has(node.id) && m.allocated.has(other);
        vocEdgesHtml += passiveTreeEdge({ ...node, radius: passiveTreeNodeRadius(node) }, { ...b, radius: passiveTreeNodeRadius(b) }, {
          from: node.id, to: other, color: active ? voc.color : PASSIVE_TREE_ROUTE_CFG.inactive,
          width: active ? 3 : 1.5, gap: VOCATION_LAYOUT_CFG.edgeEndGap, backing: VOCATION_LAYOUT_CFG.backing,
        });
      }
    }

    let vocGatesHtml = '';
    const staticGraph = !DEV.passiveTreeEditor ? this.getStaticRealmGraph(realm) : null;
    const vocClearNodes = vocNodes.map(n => ({ node: n, x: n.x, y: n.y, radius: passiveTreeNodeRadius(n) }));
    const allClearEdges = staticGraph ? [...staticGraph.stdClearEdges, ...vocClearEdges] : null;
    for (const vid of m.vocations) {
      const gate = vocationGateNodeId(vid);
      const root = PASSIVE_NODES[vocationRootId(vid)];
      const gateNode = gate ? PASSIVE_NODES[gate] : undefined;
      const voc = VOCATIONS[vid];
      if (!root || !gateNode || !voc || !visibleVocNode(root) || !visibleVocNode(gateNode)) continue;
      const open = vocationGateOpen(m.allocated, vid);
      const clearNodes = staticGraph
        ? [...staticGraph.stdClearNodes, ...vocClearNodes].filter(c => c.node !== root && c.node !== gateNode)
        : Object.values(PASSIVE_NODES).filter(n => visibleVocNode(n) && n !== root && n !== gateNode)
            .map(n => ({ x: n.x, y: n.y, radius: passiveTreeNodeRadius(n) }));
      const clearEdges = allClearEdges ?? (() => {
        const seen = new Set<string>();
        const out: (readonly [PassiveNode, PassiveNode])[] = [];
        for (const n of Object.values(PASSIVE_NODES)) {
          if (!visibleVocNode(n)) continue;
          for (const oid of PASSIVE_ADJACENCY[n.id] ?? []) {
            const b = PASSIVE_NODES[oid];
            if (!visibleVocNode(b)) continue;
            const k = n.id < oid ? `${n.id}|${oid}` : `${oid}|${n.id}`;
            if (seen.has(k)) continue;
            seen.add(k);
            out.push([n, b]);
          }
        }
        return out;
      })();
      vocGatesHtml += passiveTreeEdge({ ...root, radius: passiveTreeNodeRadius(root) }, { ...gateNode, radius: passiveTreeNodeRadius(gateNode) }, {
        color: voc.color, width: open ? 1.5 : 2.5, dash: '6 7', opacity: open ? 0.4 : 0.8, gate: vid,
        gap: VOCATION_LAYOUT_CFG.edgeEndGap, backing: VOCATION_LAYOUT_CFG.backing,
        clear: { gap: VOCATION_LAYOUT_CFG.edgeClearance, nodes: clearNodes, edges: clearEdges },
      });
    }

    let vocNodesHtml = '';
    for (let i = 0; i < vocNodes.length; i++) {
      vocNodesHtml += this.renderPassiveNodeMarkup(vocNodes[i], m, adjacency, refundMode, refundableSet, nodeStateKeys);
    }
    return { vocEdgesHtml, vocGatesHtml, vocNodesHtml };
  }

  private indexVocationElements(
    svg: SVGSVGElement,
    m: Seat['meta'],
    nodeStateKeys: Map<string, string>,
    nodeMap: Map<string, { stateKey: string; g: Element | null; circle: SVGCircleElement; node: PassiveNode }>,
  ) {
    const splitLinePairs = (g: SVGGElement) => {
      const backings: SVGLineElement[] = [];
      const faces: SVGLineElement[] = [];
      let idx = 0;
      for (let el = g.firstElementChild; el; el = el.nextElementSibling) {
        if (el.tagName === 'line') {
          if ((idx++ & 1) === 0) backings.push(el as SVGLineElement);
          else faces.push(el as SVGLineElement);
        }
      }
      return { backings, faces };
    };
    const vocationEdges: NonNullable<typeof this.passiveTreeDomCache>['vocationEdges'] = [];
    const edgeHost = svg.querySelector<SVGGElement>(':scope > [data-vocation-edges]');
    if (edgeHost) {
      for (let el = edgeHost.firstElementChild; el; el = el.nextElementSibling) {
        if (!(el instanceof SVGGElement)) continue;
        const a = el.dataset.a ?? '', b = el.dataset.b ?? '';
        if (!a || !b) continue;
        const vocId = PASSIVE_NODES[a]?.vocation ?? PASSIVE_NODES[b]?.vocation;
        const color = (vocId ? VOCATIONS[vocId]?.color : undefined) ?? '#ffe9a0';
        const { backings, faces } = splitLinePairs(el);
        vocationEdges.push({ a, b, color, active: m.allocated.has(a) && m.allocated.has(b), g: el, backings, faces });
      }
    }
    const vocationGates: NonNullable<typeof this.passiveTreeDomCache>['vocationGates'] = [];
    const gateHost = svg.querySelector<SVGGElement>(':scope > [data-vocation-gates]');
    if (gateHost) {
      for (let el = gateHost.firstElementChild; el; el = el.nextElementSibling) {
        if (!(el instanceof SVGGElement)) continue;
        const vid = el.dataset.vocationGate;
        if (!vid) continue;
        const { backings, faces } = splitLinePairs(el);
        vocationGates.push({ vid, open: vocationGateOpen(m.allocated, vid), g: el, backings, faces });
      }
    }
    const nodeHost = svg.querySelector<SVGGElement>(':scope > [data-vocation-nodes]');
    if (nodeHost) {
      for (const circle of nodeHost.querySelectorAll<SVGCircleElement>('.tree-node')) {
        const nid = circle.dataset.node;
        const node = nid ? PASSIVE_NODES[nid] : undefined;
        if (!nid || !node) continue;
        nodeMap.set(nid, {
          stateKey: nodeStateKeys.get(nid) ?? '',
          g: circle.parentElement?.classList.contains('passive-node-visual') ? circle.parentElement : null,
          circle,
          node,
        });
      }
    }
    return { vocationEdges, vocationGates };
  }

  private syncAstrolabeRoutes(cache: NonNullable<typeof this.passiveTreeDomCache>, rot: StarRingRotations): void {
    const sockets = starSocketRings();
    for (const { baseA, baseB, route } of cache.seams) {
      const edge = remapCrossSeamEdge(baseA, baseB, rot, sockets);
      route.g.dataset.a = route.a = edge.a;
      route.g.dataset.b = route.b = edge.b;
    }
    cache.rotation = rot;
    if (this.treeSearch.trim()) cache.astrolabe?.ink.invalidate();
    invalidatePassiveRouteHighlights(cache.svg);
  }

  private patchPassiveRouteStates(cache: NonNullable<typeof this.passiveTreeDomCache>, allocated: Set<string>): void {
    for (const r of cache.routes.values()) {
      const active = allocated.has(r.a) && allocated.has(r.b);
      if (active === r.active) continue;
      r.active = active;
      cache.astrolabe?.ink.invalidate(r.g);
      const w = active ? PASSIVE_TREE_ROUTE_CFG.activeWidth : r.skel ? PASSIVE_TREE_ROUTE_CFG.skeletonWidth : PASSIVE_TREE_ROUTE_CFG.width;
      r.face.setAttribute('stroke', active ? PASSIVE_TREE_ROUTE_CFG.active : PASSIVE_TREE_ROUTE_CFG.inactive);
      r.face.setAttribute('stroke-width', String(w));
      r.backing.setAttribute('stroke-width', String(w + PASSIVE_TREE_ROUTE_CFG.bridgeClearance * 2));
      const inkGroup = r.g.closest('[data-star-ink]');
      if (active && inkGroup) inkGroup.append(r.g);
      else if (active && r.g.parentNode !== cache.svg) r.g.parentElement?.append(r.g);
      else if (active && cache.firstNodeEl?.parentNode === cache.svg) cache.firstNodeEl.before(r.g);
    }
    for (let i = 0; i < cache.vocationEdges.length; i++) {
      const ve = cache.vocationEdges[i];
      const active = allocated.has(ve.a) && allocated.has(ve.b);
      if (active === ve.active) continue;
      ve.active = active;
      const stroke = active ? ve.color : PASSIVE_TREE_ROUTE_CFG.inactive;
      const faceW = active ? '3' : '1.5';
      const backW = active ? '6' : '4.5';
      for (const b of ve.backings) b.setAttribute('stroke-width', backW);
      for (const f of ve.faces) {
        f.setAttribute('stroke', stroke);
        f.setAttribute('stroke-width', faceW);
      }
    }
    for (let i = 0; i < cache.vocationGates.length; i++) {
      const vg = cache.vocationGates[i];
      const open = vocationGateOpen(allocated, vg.vid);
      if (open === vg.open) continue;
      vg.open = open;
      vg.g.setAttribute('opacity', open ? '0.4' : '0.8');
      const faceW = open ? '1.5' : '2.5';
      const backW = open ? '4.5' : '5.5';
      for (const b of vg.backings) b.setAttribute('stroke-width', backW);
      for (const f of vg.faces) f.setAttribute('stroke-width', faceW);
    }
  }

  /** Keep the lookup of the outgoing SVG outside the new controls' listener scope. */
  private rotatedTreeRevealFrom(seat: Seat, ringRot: StarRingRotations): string | null {
    const cache = this.passiveTreeDomCache;
    if (cache?.owner !== seat || !cache.astrolabe?.visible || !cache.svg.isConnected) return null;
    const outside = (['middle', 'outer'] as const).some(band =>
      cache.rotation[band] !== ringRot[band] && !ringInView(cache.svg.viewBox.baseVal, band));
    return outside ? cache.svg.getAttribute('viewBox') : null;
  }

  refreshTree(prewarm = false): void {
    // A refresh rebuilds the SVG under the popup's feet — never orphan it.
    this.closeChoicePopup();
    if (!prewarm) this.flushPendingTreePrewarmBatches();
    if (!prewarm && (!this.treeOpen || (!this.treeFullWindow && !this.folioDrawn(this.passiveTree)))) return;
    const world = this.getWorld();
    const seat = this.panelSeat(this.passiveTree);
    const m = seat.meta;

    const passiveTreeArtContext = this.passiveTreeArtContext();
    this.passiveTreeArtStamp = JSON.stringify(passiveTreeArtContext);

    // Inventory retains pages by controller seat. A new character can reuse
    // that seat while the camera still points at the previous character's branch.
    const viewOwner = m.charId || seat;
    const newCharacter = this.treeViewOwner !== viewOwner;
    if (newCharacter) {
      this.treeViewOwner = viewOwner;
      this.treeRealm = MAIN_REALM;
      this.treeRefundMode = false;
    }
    const refundWhy = world.passiveRefundRefusal(seat);
    if (refundWhy || DEV.passiveTreeEditor) this.treeRefundMode = false;
    const refundMode = this.treeRefundMode;
    // REALM TABS (data/passiveRealms.ts): resolve the open set, snap the
    // active tab back to the star if its realm closed, seed root crests.
    const realms = openRealms(world.ledger);
    if (!realms.some(r => r.id === this.treeRealm)) this.treeRealm = MAIN_REALM;
    const activeRealm = PASSIVE_REALMS[this.treeRealm];
    const mainStar = !DEV.passiveTreeEditor && this.treeRealm === MAIN_REALM;
    const ringRot = sanitizeRingRotations(mainStar ? m.ringRotations : undefined);
    const adjacency = rotatedPassiveAdjacency(ringRot);
    const astrolabeOpen = mainStar && world.starAstrolabeUnlocked(seat);
    const astrolabeWhy = astrolabeOpen ? world.starAstrolabeRefusal(seat) : null;
    this.astrolabeService = astrolabeOpen ? astrolabeWhy ?? '' : null;
    const layered = astrolabeOpen || !!(ringRot.middle || ringRot.outer);
    const updateRingButtons = () => updateAstrolabeControls(this.passiveTree, ringRot,
      (band, delta) => astrolabeWhy ?? canRotateStarRing(m, band, delta).refusal);
    world.ensureOpenRealmRoots(this.panelSeat(this.passiveTree));

    // Fit the view to the NODE BOUNDS (not a fixed viewBox) so the tree stays
    // extensible — adding nodes anywhere just grows the fitted box; zoom/pan navigate.
    if (newCharacter) this.centerTreeOnStart();
    else this.computeTreeBox();

    const cache = this.passiveTreeDomCache;
    const revealFrom = mainStar ? this.rotatedTreeRevealFrom(seat, ringRot) : null;
    if (revealFrom) {
      this.treeZoom = 1;
      this.treePan = { x: 0, y: 0 };
    }
    const viewBoxRect = this.treeViewBoxRect();
    const viewBox = this.formatTreeViewBox(viewBoxRect);
    const zPct = Math.round(this.treeZoom * 100);
    const vocChips = this.treeRealm !== MAIN_REALM ? '' : m.vocations.map(vid => {
      const voc = VOCATIONS[vid];
      if (!voc) return '';
      const open = vocationGateOpen(m.allocated, vid);
      const gateName = PASSIVE_NODES[vocationGateNodeId(vid) ?? '']?.name;
      return `<span style="color:${voc.color}">${m.vocationPoints} vocation (${voc.name})</span>`
        + (open ? '' : ` <span style="color:#8a8678;font-size:11px">— locked: allocate ${gateName ?? 'its class start'}</span>`);
    }).join(' · ');
    const currency = activeRealm?.currency ?? 'passive';
    const poolChip = currency === 'passive'
      ? ''
      : `<span style="color:${activeRealm?.color ?? '#ffd700'}">${m.realmPoints[currency] ?? 0} ${currency}</span>`;
    const passivePoints = m.passivePoints > 0
      ? ` <span class="passive-points" title="Passive points available to allocate">· ${m.passivePoints} point${m.passivePoints === 1 ? '' : 's'}</span>` : '';
    const realmChip = activeRealm && this.treeRealm !== MAIN_REALM
      ? `<b style="color:${activeRealm.color ?? '#c8a84b'}">${activeRealm.label}</b>` : '';
    const treeChips = [realmChip, poolChip, vocChips].filter(Boolean).join(' · ');
    const statusText = DEV.passiveTreeEditor
      ? 'EDITOR · scroll to zoom · drag empty space to pan'
      : refundMode ? 'Refund mode · click a lit node · choices refund together · keep every path connected'
      : `${m.allocated.size} allocated · click to allocate · scroll to zoom, drag to pan`;

    // INCREMENTAL IN-PLACE PATCH: when the same realm/class SVG is already
    // mounted (including Vocation grants, gate openings, Vocation & regular
    // node clicks, refunds, and zoom/pan refreshes), patch only the changed
    // nodes/routes/vocation constellation + portrait in place instead of
    // tearing down and re-parsing 3,160 nodes & 4,685 SVG routes.
    const structKey = JSON.stringify([
      this.treeRealm,
      m.classDef.id,
      realms.map(r => r.id),
      currency,
      !!DEV.passiveTreeEditor,
      layered,
      astrolabeOpen,
    ]);
    const vocationsKey = m.vocations.join(',');
    if (!DEV.passiveTreeEditor && cache?.owner === seat && cache.key === structKey && cache.svg.isConnected && this.passiveTree.contains(cache.svg)) {
      this.passiveHoverKeyMemo = null;
      this.treeViewportInteractive = false;
      const fullChanged = this.lastTreeFullWindow !== this.treeFullWindow;
      this.lastTreeFullWindow = this.treeFullWindow;
      if (cache.svg !== this.observedTreeSvg || fullChanged) {
        cache.stage?.invalidateViewportSize();
      }
      const committedBox = this.syncTreeWindowControls(cache.svg);
      let syncedBox = committedBox;
      if (!syncedBox) {
        const syncedRect = this.treeViewBoxRect();
        syncedBox = this.formatTreeViewBox(syncedRect);
        if (cache.stage) cache.stage.commitViewBox(syncedRect, syncedBox);
        else if (cache.svg.getAttribute('viewBox') !== syncedBox) cache.svg.setAttribute('viewBox', syncedBox);
      }
      const points = this.passiveTree.querySelector<HTMLElement>('[data-tree-heading-points]')!;
      if (points.innerHTML !== passivePoints) points.innerHTML = passivePoints;
      const chipsEl = this.passiveTree.querySelector<HTMLElement>('[data-tree-chips]');
      if (chipsEl) {
        if (chipsEl.innerHTML !== treeChips) chipsEl.innerHTML = treeChips;
        const nextDisp = treeChips ? '' : 'none';
        if (chipsEl.style.display !== nextDisp) chipsEl.style.display = nextDisp;
      }
      const refBtn = this.passiveTree.querySelector<HTMLButtonElement>('[data-passive-refund-mode]');
      if (refBtn) {
        const nextDisabled = !!refundWhy;
        const nextHint = refundWhy ?? 'Return a whole node and its choices to their original point pool.';
        const nextLabel = refundMode ? 'Finish refunding' : 'Refund at Font';
        const nextPressed = String(refundMode);
        if (refBtn.disabled !== nextDisabled) refBtn.disabled = nextDisabled;
        if (refBtn.dataset.uiHint !== nextHint) refBtn.dataset.uiHint = nextHint;
        if (refBtn.getAttribute('aria-label') !== nextLabel) refBtn.setAttribute('aria-label', nextLabel);
        if (refBtn.getAttribute('aria-pressed') !== nextPressed) refBtn.setAttribute('aria-pressed', nextPressed);
        if (refBtn.textContent !== nextLabel) refBtn.textContent = nextLabel;
      }
      const zoomLbl = this.passiveTree.querySelector<HTMLElement>('[data-tz="reset"]');
      const nextZoomTxt = `${zPct}%`;
      if (zoomLbl && zoomLbl.textContent !== nextZoomTxt) zoomLbl.textContent = nextZoomTxt;
      const statusEl = this.passiveTree.querySelector<HTMLElement>('[data-tree-status]');
      if (statusEl && statusEl.textContent !== statusText) statusEl.textContent = statusText;

      const parserSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const refundableSet = refundMode ? this.getPassiveRefundCache(seat, m, ringRot, adjacency).refundable : null;

      if (cache.artStamp !== this.passiveTreeArtStamp) {
        cache.artStamp = this.passiveTreeArtStamp;
        cache.stage?.invalidateOverview();
        const nextArtHtml = passiveTreeArtSvg(passiveTreeArtContext, PASSIVE_NODES[classStartNode(m.classDef.id)], this.treeRealm, false);
        const oldArt = cache.svg.querySelector(':scope > .passive-tree-art');
        parserSvg.innerHTML = nextArtHtml;
        const freshArt = parserSvg.firstElementChild;
        if (oldArt && freshArt) oldArt.replaceWith(freshArt);
        else if (oldArt) oldArt.remove();
        else if (freshArt) cache.svg.prepend(freshArt);
      }

      if (cache.vocationsKey !== vocationsKey) {
        cache.vocationsKey = vocationsKey;
        cache.stage?.invalidateOverview();
        for (const [nid, entry] of cache.nodes) {
          if (entry.node.vocation !== undefined) cache.nodes.delete(nid);
        }
        const vocStateKeys = new Map<string, string>();
        const { vocEdgesHtml, vocGatesHtml, vocNodesHtml } = this.buildVocationConstellationHtml(
          this.treeRealm, m, adjacency, refundMode, refundableSet, vocStateKeys,
        );
        const edgeHost = cache.svg.querySelector<SVGGElement>(':scope > [data-vocation-edges]');
        const gateHost = cache.svg.querySelector<SVGGElement>(':scope > [data-vocation-gates]');
        const nodeHost = cache.svg.querySelector<SVGGElement>(':scope > [data-vocation-nodes]');
        if (edgeHost) edgeHost.innerHTML = vocEdgesHtml;
        if (gateHost) gateHost.innerHTML = vocGatesHtml;
        if (nodeHost) nodeHost.innerHTML = vocNodesHtml;
        const { vocationEdges, vocationGates } = this.indexVocationElements(cache.svg, m, vocStateKeys, cache.nodes);
        cache.vocationEdges = vocationEdges;
        cache.vocationGates = vocationGates;
        cache.searchEdges = vocationEdges.length
          ? [...cache.baseSearchEdges, ...vocationEdges.map(e => e.g)]
          : cache.baseSearchEdges;
        const nodeById = new Map<string, Element>();
        const circles: SVGCircleElement[] = [];
        for (const [nid, entry] of cache.nodes) {
          nodeById.set(nid, entry.circle);
          circles.push(entry.circle);
        }
        seedPassiveRouteHighlights(cache.svg, cache.searchEdges, nodeById);
        seedTreeProximityCircles(cache.svg, '.tree-node', circles, cache.layered);
      }

      const turned = cache.rotation.middle !== ringRot.middle || cache.rotation.outer !== ringRot.outer;
      if (turned) {
        hideTooltip();
        this.syncAstrolabeRoutes(cache, ringRot);
        cache.stage?.invalidateOverview();
      }
      this.patchPassiveRouteStates(cache, m.allocated);

      // Patch only nodes whose allocation / availability / deal / refund state changed
      let anyNodePatched = false;
      for (const entry of cache.nodes.values()) {
        const node = entry.node;
        const allocated = m.allocated.has(node.id);
        const voc = node.vocation !== undefined ? VOCATIONS[node.vocation] : undefined;
        const gateOpen = node.vocation === undefined || vocationGateOpen(m.allocated, node.vocation);
        const dealClaimed = node.choice ? choiceDealClaimant(node, m.choices, PASSIVE_NODES) : null;
        const dealSpent = dealClaimed !== null && choiceGroupOf(node)?.deal === 'first';
        const clusterLocked = dealClaimed !== null && choiceGroupOf(node)?.deal === 'sole';
        const available = refundMode ? (allocated && !!refundableSet?.has(node.id)) : this.nodeAllocatable(node, m, adjacency);
        const refundActive = refundMode && (allocated || available || !!voc);
        const nextKey = `${allocated ? 1 : 0}${available ? 1 : 0}${gateOpen ? 1 : 0}${dealSpent ? 1 : 0}${clusterLocked ? 1 : 0}${refundActive ? 1 : 0}`;
        if (nextKey === entry.stateKey) continue;
        entry.stateKey = nextKey;
        anyNodePatched = true;
        cache.astrolabe?.ink.invalidate(entry.circle);

        const fill = refundMode && available ? '#9963bd'
          : allocated ? (voc?.color ?? (node.kind === 'choice' ? '#8a68c8' : '#c8a84b'))
          : node.kind === 'keystone' ? '#5a2a3a'
          : node.kind === 'notable' ? '#3a3a5a'
          : node.kind === 'attr' ? '#2a4a3a'
          : node.kind === 'vocation' ? '#241f33'
          : node.kind === 'choice' ? '#33244a'
          : '#26262e';
        const stroke = refundMode ? (available ? '#cf92f0' : '#4a4a5e')
          : node.kind === 'vocation' ? (voc?.color ?? '#ffe9a0')
          : allocated ? (available ? '#e6d8ff' : '#ffe9a0')
          : available ? (node.kind === 'choice' ? '#cbb8f0' : '#d8d4c8')
          : voc && !gateOpen ? VOCATION_LAYOUT_CFG.lockedStroke
          : voc ? VOCATION_LAYOUT_CFG.inactiveStroke : '#4a4a5e';

        entry.circle.setAttribute('fill', fill);
        entry.circle.setAttribute('stroke', stroke);
        if (node.choice && !dealSpent) entry.circle.setAttribute('stroke-dasharray', '4 3');
        else entry.circle.removeAttribute('stroke-dasharray');
        if (clusterLocked) entry.circle.setAttribute('opacity', '0.45');
        else entry.circle.removeAttribute('opacity');
        entry.circle.classList.toggle('available', available);
        entry.circle.classList.toggle('allocated', allocated);

        if (entry.g) {
          if (clusterLocked) entry.g.setAttribute('opacity', '0.45');
          else entry.g.removeAttribute('opacity');
          const visual = resolvePassiveNodeVisual({
            id: node.id, kind: node.kind, node,
            group: node.vocation ? 'vocation:' + node.vocation : undefined,
            localId: node.vocation ? node.id.slice(('voc_' + node.vocation + '_').length) : node.id,
          });
          if (visual) {
            parserSvg.innerHTML = passiveNodeArt(node.x, node.y, passiveTreeNodeRadius(node), visual, {
              allocated, available, locked: !gateOpen, choice: !!node.choice && !dealSpent, refund: refundMode && available, keystone: node.kind === 'keystone',
            });
            const oldArt = entry.g.querySelector('.passive-node-art');
            const nextArt = parserSvg.firstElementChild;
            if (oldArt && nextArt) oldArt.replaceWith(nextArt);
          }
        }
      }
      if (anyNodePatched) cache.stage?.invalidateOverview();
      if (astrolabeOpen) updateRingButtons();
      this.applyTreeSearch();
      refreshPassiveRouteHighlightOverlay(this.passiveTree);
      if (revealFrom) cache.astrolabe?.reveal(revealFrom, syncedBox);
      cache.astrolabe?.sync(ringRot);
      if (astrolabeOpen && !astrolabeWhy) cache.astrolabe?.ink.warm();
      if (!prewarm) this.artsEngraving.drawPassives(seat);
      return;
    }

    // Release any reference to an outgoing SVG before replacing innerHTML so GC can collect it immediately.
    this.cancelPendingTreePrewarm();
    cache?.stage?.destroy();
    cache?.astrolabe?.destroy();
    this.passiveTreeDomCache = null;
    this.treeViewportInteractive = false;

    const edgeLayers = new AstrolabeLayers(layered), nodeLayers = new AstrolabeLayers(layered);
    const nodeStateKeys = new Map<string, string>();
    const refundableSet = refundMode ? this.getPassiveRefundCache(seat, m, ringRot, adjacency).refundable : null;
    let skelMap: Map<string, boolean>;

    if (!DEV.passiveTreeEditor) {
      const staticGraph = this.getStaticRealmGraph(this.treeRealm);
      skelMap = staticGraph.skelMap;
      const emitStdEdge = (e: typeof staticGraph.stdEdges[number], active: boolean) => {
        const route = staticGraph.passiveRoutes.get(e.routeKey);
        const markup = !active ? e.inactiveHtml : (route ? passiveTreeRouteArt(route, true, e.skel)
          : `<line x1="${e.a.x}" y1="${e.a.y}" x2="${e.b.x}" y2="${e.b.y}"
            data-a="${e.a.id}" data-b="${e.b.id}"
            stroke="${PASSIVE_TREE_ROUTE_CFG.active}" stroke-width="3"/>`);
        const ra = layered ? starNodeRing(e.a) : 0, rb = layered ? starNodeRing(e.b) : 0;
        edgeLayers.add(markup, Math.min(ra, rb), ra !== rb, mainStar ? (e.a.x + e.b.x) * 0.5 : undefined, mainStar ? (e.a.y + e.b.y) * 0.5 : undefined);
      };
      // Z-order: inactive cluster/bridge web -> inactive skeleton -> active allocated paths on top.
      if (!layered && m.allocated.size <= 1) {
        edgeLayers.add(staticGraph.allInactiveEdgesHtml, 0, false, undefined, undefined);
      } else {
        for (let i = 0; i < staticGraph.stdEdges.length; i++) {
          const e = staticGraph.stdEdges[i];
          if (!(m.allocated.has(e.a.id) && m.allocated.has(e.b.id))) emitStdEdge(e, false);
        }
        if (m.allocated.size > 1) {
          for (let i = 0; i < staticGraph.stdEdgesByKey.length; i++) {
            const e = staticGraph.stdEdgesByKey[i];
            if (m.allocated.has(e.a.id) && m.allocated.has(e.b.id)) emitStdEdge(e, true);
          }
        }
      }
      for (let i = 0; i < staticGraph.stdNodes.length; i++) {
        const node = staticGraph.stdNodes[i];
        const circles = this.renderPassiveNodeMarkup(node, m, adjacency, refundMode, refundableSet, nodeStateKeys);
        nodeLayers.add(circles, layered ? starNodeRing(node) : 0, false, mainStar ? node.x : undefined, mainStar ? node.y : undefined);
      }
    } else {
      const visibleNode = (n: PassiveNode): boolean =>
        realmIdOf(n) === this.treeRealm && n.vocation === undefined;
      const drawnEdges = new Set<string>();
      const isSkelNode = (n: PassiveNode): boolean => n.kind === 'start' || n.kind === 'attr' || n.id.startsWith('node_');
      const stdEdges: { a: PassiveNode; b: PassiveNode; active: boolean; skel: boolean; len: number; key: string }[] = [];
      for (const node of Object.values(PASSIVE_NODES)) {
        if (!visibleNode(node)) continue;
        for (const other of PASSIVE_ADJACENCY[node.id] ?? []) {
          const b = PASSIVE_NODES[other];
          if (!b || !visibleNode(b)) continue;
          const key = node.id < other ? `${node.id}|${other}` : `${other}|${node.id}`;
          if (drawnEdges.has(key)) continue;
          drawnEdges.add(key);
          stdEdges.push({ a: node, b, active: m.allocated.has(node.id) && m.allocated.has(other), skel: isSkelNode(node) && isSkelNode(b), len: Math.hypot(b.x - node.x, b.y - node.y), key });
        }
      }
      stdEdges.sort((u, v) => {
        const tu = u.active ? 2 : u.skel ? 1 : 0, tv = v.active ? 2 : v.skel ? 1 : 0;
        if (tu !== tv) return tu - tv;
        return tu === 0 ? (v.len - u.len) || u.key.localeCompare(v.key) : u.key.localeCompare(v.key);
      });
      skelMap = new Map(stdEdges.map(e => [passiveRouteKey(e.a.id, e.b.id), e.skel]));
      for (const { a, b, active } of stdEdges) {
        const markup = `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
          data-a="${a.id}" data-b="${b.id}"
          stroke="${active ? PASSIVE_TREE_ROUTE_CFG.active : PASSIVE_TREE_ROUTE_CFG.inactive}" stroke-width="${active ? 3 : 1.5}"/>`;
        edgeLayers.add(markup, 0, false, undefined, undefined);
      }
      for (const node of Object.values(PASSIVE_NODES)) {
        if (!visibleNode(node)) continue;
        const circles = this.renderPassiveNodeMarkup(node, m, adjacency, refundMode, refundableSet, nodeStateKeys);
        nodeLayers.add(circles, 0, false, undefined, undefined);
      }
    }

    const { vocEdgesHtml, vocGatesHtml, vocNodesHtml } = this.buildVocationConstellationHtml(
      this.treeRealm, m, adjacency, refundMode, refundableSet, nodeStateKeys,
    );
    const tracksHtml = astrolabeOpen ? astrolabeTracks() : '';
    const slicePrewarm = prewarm && !DEV.passiveTreeEditor && typeof requestAnimationFrame === 'function';
    const inlineSvgBody = slicePrewarm
      ? ''
      : `${tracksHtml}<g data-vocation-edges>${vocEdgesHtml}</g>${edgeLayers.html()}<g data-vocation-gates>${vocGatesHtml}</g>${nodeLayers.html()}<g data-vocation-nodes>${vocNodesHtml}</g>`;

    const realmTabs = realms.length > 1 ? `<div class="realm-tabs">${realms.map(r => `
      <button class="realm-tab ${r.id === this.treeRealm ? 'active' : ''}" data-realm="${r.id}"
        style="--realm-color:${r.color ?? '#c8a84b'}" title="${esc(r.blurb ?? '')}">${esc(r.label)}</button>`).join('')}</div>` : '';
    this.passiveTree.innerHTML = `
      ${this.closeGlyphHtml()}<h2>✧ Passive Tree<span data-tree-heading-points>${passivePoints}</span></h2>
      <div class="tree-tools">
        ${DEV.passiveTreeEditor ? '' : `<div class="tree-window-controls" role="group" aria-label="Tree window">
          <label><input type="checkbox" data-tree-window-default>Open full screen by default</label>
          <button type="button" data-tree-window aria-controls="tree-svg"></button>
        </div>`}
        <div class="build-tree-tools">
          ${realmTabs}
          <span data-tree-chips${treeChips ? '' : ' style="display:none"'}>${treeChips}</span>
          ${!DEV.passiveTreeEditor && FONT_CFG.passiveRespec.enabled ? `<button data-passive-refund-mode aria-pressed="${refundMode}"
            ${refundWhy ? 'disabled' : ''} title="${esc(refundWhy ?? 'Return a whole node and its choices to their original point pool.')}"
            style="color:#cf92f0">${refundMode ? 'Finish refunding' : 'Refund at Font'}</button>` : ''}
          ${astrolabeOpen ? astrolabeControls() : ''}
          <input id="tree-search" class="tree-search" type="text" placeholder="search nodes…"
            value="${esc(this.treeSearch)}" title="Matches node names, descriptions, and granted lines — hits glow, the rest dims.">
          <span id="tree-search-n" class="tree-search-n"></span>
          <span class="tree-zoom-grp">
            <button class="tree-zoom" data-tz="out" title="zoom out">−</button>
            <button class="tree-zoom" data-tz="reset" title="reset zoom">${zPct}%</button>
            <button class="tree-zoom" data-tz="in" title="zoom in">＋</button>
          </span>
          <span data-tree-status>${statusText}</span>
        </div>
      </div>
      <div class="tree-viewport" style="aspect-ratio:${this.treeBox.w} / ${this.treeBox.h}"><canvas class="tree-panzoom-backdrop" aria-hidden="true"></canvas><svg viewBox="${viewBox}" id="tree-svg" style="cursor:var(--cursor-grab, grab);touch-action:none;--passive-hover-brightness:${PASSIVE_TREE_ROUTE_CFG.hoverBrightness};--passive-hover-duration:${PASSIVE_TREE_ROUTE_CFG.hoverDurationMs}ms">${passiveTreeArtSvg(passiveTreeArtContext, PASSIVE_NODES[classStartNode(m.classDef.id)], this.treeRealm, !!DEV.passiveTreeEditor)}${inlineSvgBody}</svg><svg viewBox="${viewBox}" id="tree-hover-svg" class="tree-hover-overlay" style="--passive-hover-brightness:${PASSIVE_TREE_ROUTE_CFG.hoverBrightness};--passive-hover-duration:${PASSIVE_TREE_ROUTE_CFG.hoverDurationMs}ms" aria-hidden="true"></svg><div class="tree-pan-shield" aria-hidden="true"></div></div>`;
    decorateInventoryPanel(this.passiveTree);
    this.passiveTree.querySelector('[data-tree-window]')?.addEventListener('click', () => {
      const owner = this.panelSeat(this.passiveTree).id;
      if (this.treeFullWindow) {
        if (this.inventoryPages.request('passives', owner, 'show')) {
          this.treeOpener = null;
          this.focusTreeWindowButton();
        }
      } else this.maximizeTree(owner);
    });
    this.passiveTree.querySelector<HTMLInputElement>('[data-tree-window-default]')?.addEventListener('change', e => {
      this.getSettings().passiveTreeFullWindow = (e.currentTarget as HTMLInputElement).checked;
      this.saveSettings();
    });
    if (astrolabeOpen) updateRingButtons();

    // THE TREE LENS: typing filters LIVE via class toggles on the standing
    // circles (never a re-render — the input keeps its focus); a refresh
    // re-applies the sticky query to the fresh SVG below.
    const searchEl = this.passiveTree.querySelector<HTMLInputElement>('#tree-search');
    searchEl?.addEventListener('input', () => {
      this.treeSearch = searchEl.value;
      this.applyTreeSearch();
      this.passiveTreeDomCache?.stage?.invalidateOverview();
      const astrolabe = this.passiveTreeDomCache?.astrolabe;
      astrolabe?.ink.invalidate();
      if (astrolabe?.moving) astrolabe.ink.show();
    });

    // Disabled buttons don't dispatch click. Answer pointer contact without
    // enabling the control, submitting a turn, or rotating the live topology.
    const refundButton = this.passiveTree.querySelector<HTMLButtonElement>('[data-passive-refund-mode]');
    const currentTree = () => this.treeOpen && this.getWorld() === world && this.panelSeat(this.passiveTree) === seat;
    refundButton?.addEventListener('pointerdown', e => {
      if (e.button === 0 && refundButton.disabled)
        this.starBlockMotion.show(this.passiveTree, refundButton, world.starServiceBlock(seat, false) ?? 'sealed', currentTree);
    });
    refundButton?.addEventListener('click', () => {
      const blocked = world.starServiceBlock(seat, false);
      if (blocked) {
        this.starBlockMotion.show(this.passiveTree, refundButton, blocked, currentTree);
        return;
      }
      this.starBlockMotion.stop();
      this.treeRefundMode = !this.treeRefundMode;
      this.refreshTree();
    });
    this.passiveTree.querySelectorAll<HTMLButtonElement>('.tree-ring-btn').forEach(btn => {
      const band = btn.dataset.ringBand as StarRingBand;
      const delta = Number(btn.dataset.ringDelta) as -1 | 1;
      const show = (kind: import('../engine/passiveRefund').StarBlock) =>
        this.starBlockMotion.show(this.passiveTree, btn, kind, currentTree, { band, delta });
      const reason = () => world.starServiceBlock(seat, true)
        ?? (canRotateStarRing(seat.meta, band, delta).refusal ? 'strand' : undefined);
      btn.addEventListener('pointerdown', e => {
        if (e.button === 0 && btn.disabled) show(reason() ?? 'sealed');
      });
      btn.addEventListener('click', () => {
        this.starBlockMotion.stop();
        const old = world.lastStarBlock.get(seat);
        world.requestMeta({ t: 'rotateStarRing', band, delta });
        if (!world.clientActionHook) this.refreshTree();
        const reply = world.lastStarBlock.get(seat);
        const kind = world.clientActionHook ? reason() : reply !== old ? reply?.kind : undefined;
        if (kind) show(kind);
      });
    });

    // In EDITOR mode, clicks SELECT nodes (the editor wires that up) — skip the
    // play-mode allocate handler so the two don't fight over the same click.
    // Realm tab clicks re-aim the whole panel at that constellation.
    this.passiveTree.querySelectorAll<HTMLButtonElement>('.realm-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.realm === this.treeRealm) return;
        this.treeRealm = btn.dataset.realm ?? MAIN_REALM;
        this.centerTreeOnStart();
        this.refreshTree();
      });
    });
    const svg = this.passiveTree.querySelector<SVGSVGElement>('#tree-svg');
    if (!DEV.passiveTreeEditor && svg) {
      this.passiveTree.classList.add('tree-warm');
      svg.addEventListener('click', (e) => {
        const el = (e.target as Element).closest?.<SVGCircleElement>('.tree-node');
        if (!el) return;
        if (!el.classList.contains(this.treeRefundMode ? 'allocated' : 'available')) return;
        this.activateTreeNode(el);
      });
      // Single-pass top-level sibling indexing: visits only the ~7,850 route &
      // node groups without descending into the ~43,500 inner .passive-node-art
      // paths, and simultaneously pre-seeds route highlights + proximity buckets.
      const routeMap = new Map<string, PassiveRouteView>();
      const baseSearchEdges: SVGElement[] = [];
      const seams: { baseA: string; baseB: string; route: PassiveRouteView }[] = [];
      const nodeMap = new Map<string, { stateKey: string; g: Element | null; circle: SVGCircleElement; node: PassiveNode }>();
      let firstNodeEl: Element | null = null;

      const indexGroupChildren = (host: Element, inSeam: boolean, topLevelOfSvg: boolean): void => {
        for (let el = host.firstElementChild; el; el = el.nextElementSibling) {
          if (el.classList.contains('passive-tree-route')) {
            const g = el as SVGGElement;
            const a = g.dataset.a ?? '', b = g.dataset.b ?? '';
            const backing = g.firstElementChild as SVGPathElement | null;
            const face = backing?.nextElementSibling as SVGPathElement | null;
            if (!a || !b || !backing || !face) continue;
            const key = passiveRouteKey(a, b);
            const entry = { a, b, active: m.allocated.has(a) && m.allocated.has(b), skel: !!skelMap.get(key), g, backing, face };
            routeMap.set(key, entry);
            baseSearchEdges.push(g);
            if (inSeam) seams.push({ baseA: a, baseB: b, route: entry });
          } else if (el.classList.contains('passive-node-visual')) {
            if (!firstNodeEl && topLevelOfSvg) firstNodeEl = el;
            const circle = el.firstElementChild as SVGCircleElement | null;
            const nid = circle?.dataset.node;
            const node = nid ? PASSIVE_NODES[nid] : undefined;
            if (!circle || !nid || !node || node.vocation !== undefined) continue;
            nodeMap.set(nid, { stateKey: nodeStateKeys.get(nid) ?? '', g: el, circle, node });
          } else if (el.classList.contains('tree-node')) {
            if (!firstNodeEl && topLevelOfSvg) firstNodeEl = el;
            const circle = el as SVGCircleElement;
            const nid = circle.dataset.node;
            const node = nid ? PASSIVE_NODES[nid] : undefined;
            if (!nid || !node || node.vocation !== undefined) continue;
            nodeMap.set(nid, { stateKey: nodeStateKeys.get(nid) ?? '', g: null, circle, node });
          } else if (el.tagName === 'line' && el.hasAttribute('data-a') && el.hasAttribute('data-b')) {
            baseSearchEdges.push(el as SVGElement);
          } else if (topLevelOfSvg && el.hasAttribute('data-vocation-nodes') && !firstNodeEl) {
            firstNodeEl = el;
          } else if (
            el.tagName === 'g' &&
            !el.classList.contains('passive-tree-art') &&
            !el.hasAttribute('data-vocation-edges') &&
            !el.hasAttribute('data-vocation-gates') &&
            !el.hasAttribute('data-vocation-nodes') &&
            !el.hasAttribute('data-star-track')
          ) {
            indexGroupChildren(el, inSeam || el.hasAttribute('data-star-seam'), false);
          }
        }
      };

      const finalizeMountedSvg = (_immediateLock: boolean): void => {
        if (!firstNodeEl) {
          firstNodeEl = svg.querySelector(':scope > [data-vocation-gates]')?.nextElementSibling ?? null;
        }
        const { vocationEdges, vocationGates } = this.indexVocationElements(svg, m, nodeStateKeys, nodeMap);
        const searchEdges = vocationEdges.length ? [...baseSearchEdges, ...vocationEdges.map(e => e.g)] : baseSearchEdges;
        const highlightNodeById = new Map<string, Element>();
        const allCircles: SVGCircleElement[] = [];
        for (const [nid, entry] of nodeMap) {
          highlightNodeById.set(nid, entry.circle);
          allCircles.push(entry.circle);
        }
        seedPassiveRouteHighlights(svg, searchEdges, highlightNodeById);
        seedTreeProximityCircles(svg, '.tree-node', allCircles, layered);

        const viewportEl = svg.parentElement as HTMLElement | null;
        const backdropEl = viewportEl?.querySelector<HTMLCanvasElement>(':scope > .tree-panzoom-backdrop') ?? null;
        const stage = viewportEl ? new TreeViewportStage(viewportEl, svg, backdropEl, viewBoxRect) : undefined;

        this.passiveTreeDomCache = {
          key: structKey,
          artStamp: this.passiveTreeArtStamp,
          vocationsKey,
          layered,
          svg,
          owner: seat, rotation: ringRot, seams,
          stage,
          astrolabe: layered ? new PassiveAstrolabe(svg, ringRot) : undefined,
          firstNodeEl,
          nodes: nodeMap,
          routes: routeMap,
          vocationEdges,
          vocationGates,
          baseSearchEdges,
          searchEdges,
        };
        this.applyTreeSearch();
        if (astrolabeOpen && !astrolabeWhy) {
          this.passiveTreeDomCache.astrolabe?.ink.warm();
        }
        if (ringRot.middle || ringRot.outer) {
          this.syncAstrolabeRoutes(this.passiveTreeDomCache, ringRot);
          this.patchPassiveRouteStates(this.passiveTreeDomCache, m.allocated);
          this.applyTreeSearch();
        }
      };

      if (slicePrewarm) {
        const stagingSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const directStaging = (): Element => stagingSvg;
        const slices: (AstrolabeMountSlice & { index: boolean })[] = [];
        if (tracksHtml) slices.push({ ensureParent: directStaging, html: tracksHtml, inSeam: false, index: false });
        slices.push({ ensureParent: directStaging, html: `<g data-vocation-edges>${vocEdgesHtml}</g>`, inSeam: false, index: false });
        for (const s of edgeLayers.mountPlan(stagingSvg)) slices.push({ ...s, index: true });
        slices.push({ ensureParent: directStaging, html: `<g data-vocation-gates>${vocGatesHtml}</g>`, inSeam: false, index: false });
        for (const s of nodeLayers.mountPlan(stagingSvg)) slices.push({ ...s, index: true });
        slices.push({ ensureParent: directStaging, html: `<g data-vocation-nodes>${vocNodesHtml}</g>`, inSeam: false, index: false });

        const parserWrap = document.createElement('div');
        const consume = (slice: AstrolabeMountSlice & { index: boolean }): void => {
          const targetParent = slice.ensureParent();
          if (!slice.html) return;
          parserWrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${slice.html}</svg>`;
          const parsedSvg = parserWrap.firstElementChild as SVGSVGElement | null;
          if (!parsedSvg) return;
          if (slice.index) indexGroupChildren(parsedSvg, slice.inSeam, targetParent === stagingSvg);
          const frag = document.createDocumentFragment();
          frag.append(...parsedSvg.childNodes);
          targetParent.appendChild(frag);
        };

        this.pendingTreePrewarmSvg = svg;
        this.pendingTreePrewarmSlices = slices;
        this.pendingTreePrewarmCursor = 0;
        this.pendingTreePrewarmConsume = consume;
        this.pendingTreePrewarmFinalize = (immediateLock: boolean) => {
          const frag = document.createDocumentFragment();
          frag.append(...stagingSvg.childNodes);
          svg.appendChild(frag);
          finalizeMountedSvg(immediateLock);
        };

        const stepPrewarm = (): void => {
          this.pendingTreePrewarmTimer = 0;
          if (this.pendingTreePrewarmSvg !== svg || !svg.isConnected) {
            this.cancelPendingTreePrewarm();
            return;
          }
          if (this.pendingTreePrewarmCursor < this.pendingTreePrewarmSlices.length) {
            const t0 = performance.now();
            while (this.pendingTreePrewarmCursor < this.pendingTreePrewarmSlices.length) {
              consume(this.pendingTreePrewarmSlices[this.pendingTreePrewarmCursor++]);
              if (performance.now() - t0 >= 4.0) break;
            }
            this.pendingTreePrewarmTimer = window.setTimeout(stepPrewarm, 8);
            return;
          }
          const finalize = this.pendingTreePrewarmFinalize;
          this.cancelPendingTreePrewarm();
          finalize?.(false);
        };
        this.pendingTreePrewarmTimer = window.setTimeout(stepPrewarm, 8);
      } else {
        indexGroupChildren(svg, false, true);
        finalizeMountedSvg(true);
      }
    } else {
      this.passiveTree.classList.remove('tree-warm');
      this.passiveTreeDomCache = null;
      if (svg) invalidateTreeProximity(svg);
      this.applyTreeSearch();
    }
    // Wheel-zoom + drag-pan + zoom buttons — BOTH modes. In editor mode the
    // pan and the editor's node-drag are disjoint by construction: pans
    // ignore '.tree-node' targets, node-drags start only on them.
    this.wireTreeControls();
    if (!prewarm && !DEV.passiveTreeEditor) this.artsEngraving.drawPassives(seat);
    // Let the DEV passive-tree editor re-attach its handlers to the new SVG.
    this.onTreeRender?.();
  }

  private activateTreeNode(el: SVGCircleElement): void {
    if (this.passiveTreeDomCache?.astrolabe?.moving) return;
    const world = this.getWorld();
    const m = this.panelSeat(this.passiveTree).meta;
    const node = PASSIVE_NODES[el.dataset.node!];
    if (this.treeRefundMode) {
      const seat = this.panelSeat(this.passiveTree), id = el.dataset.node!;
      const old = world.lastStarBlock.get(seat);
      this.starBlockMotion.stop();
      world.requestMeta({ t: 'refundPassive', nodeId: id });
      this.refreshTree();
      this.refreshCharSheet();
      hideTooltip();
      const reply = world.lastStarBlock.get(seat);
      const resolve = (key: string) => this.passiveTree.querySelector<SVGCircleElement>(`.tree-node[data-node="${CSS.escape(key)}"]`);
      const target = reply && reply !== old && resolve(id);
      if (target && reply) this.starBlockMotion.show(this.passiveTree, target, reply.kind,
        () => this.treeOpen && this.getWorld() === world && this.panelSeat(this.passiveTree) === seat,
        undefined, reply.dependent ? resolve(reply.dependent) : null);
      return;
    }
    if (node?.choice && !choiceDealSpent(node, m.choices, PASSIVE_NODES)) { this.openChoicePopup(node, el); return; }
    world.requestMeta({ t: 'allocate', nodeId: el.dataset.node! });
    this.refreshTree();
    this.refreshCharSheet();
  }

  /** Everything a passive node SAYS, lowercased for THE TREE LENS: its name,
   *  its description, every granted line (the tooltip's own formatter), its
   *  attribute grants, and its kind — so "fire", "totem", "keystone" or
   *  "strength" all find their nodes. */
  private passiveNodeSearchText(node: PassiveNode): string {
    const cached = this.passiveSearchTextMemo.get(node);
    if (cached !== undefined) return cached;
    const parts: string[] = [node.name, node.description ?? '', node.kind];
    const clusterCap = node.id.match(/^(?:prep_)?(.+)_(?:entry|a|b|junction)$/)?.[1];
    if (clusterCap && PASSIVE_NODES[clusterCap]) parts.push(PASSIVE_NODES[clusterCap].name);
    if (node.graft) parts.push(node.graft.support, SUPPORTS[node.graft.support]?.description ?? '');
    for (const mo of node.mods ?? []) parts.push(formatModLine(mo, mo.value));
    const detailRows = PASSIVE_NODE_DETAILS[node.id];
    if (detailRows) {
      for (const r of detailRows) parts.push(r.label, r.value);
    }
    for (const k of Object.keys(node.attributes ?? {})) parts.push(k);
    for (const k of Object.keys(node.attributesPct ?? {})) parts.push(k);
    if (node.choice) parts.push('choice', choiceSearchText(node, id => {
      const support = SUPPORTS[id];
      return support ? `${support.name} ${support.description}` : '';
    }));
    const out = parts.join(' ').toLowerCase();
    this.passiveSearchTextMemo.set(node, out);
    return out;
  }

  /** Apply THE TREE LENS to the standing SVG: hits glow (`search-hit`), the
   *  rest dims under the svg-level `tree-searching` class, and the count
   *  chip speaks. Pure class toggles — cheap enough for every keystroke. */
  private applyTreeSearch(): void {
    const svg = this.passiveTree.querySelector<SVGSVGElement>('#tree-svg');
    if (!svg) return;
    const q = this.treeSearch.trim().toLowerCase();
    const wasSearching = svg.classList.contains('tree-searching');
    if (q.length === 0 && !wasSearching) {
      const n = this.passiveTree.querySelector<HTMLElement>('#tree-search-n');
      if (n) n.textContent = '';
      return;
    }
    svg.classList.toggle('tree-searching', q.length > 0);
    let hits = 0;
    const searchRouteIds = new Set<string>();
    const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
    if (cache) {
      for (const entry of cache.nodes.values()) {
        const hit = q.length > 0 && this.passiveNodeSearchText(entry.node).includes(q);
        if (entry.circle.classList.contains('search-hit') !== hit) entry.circle.classList.toggle('search-hit', hit);
        if (hit) { hits++; searchRouteIds.add(entry.node.id); }
      }
      for (const el of cache.searchEdges) {
        const nextOpacity = q && !searchRouteIds.has(el.dataset.a!) && !searchRouteIds.has(el.dataset.b!) ? '0.1' : '';
        if (el.style.opacity !== nextOpacity) el.style.opacity = nextOpacity;
      }
    } else {
      const roots: ParentNode[] = [svg];
      for (const root of roots) root.querySelectorAll<SVGCircleElement>('.tree-node').forEach(el => {
        const node = PASSIVE_NODES[el.dataset.node ?? ''];
        const hit = q.length > 0 && !!node && this.passiveNodeSearchText(node).includes(q);
        el.classList.toggle('search-hit', hit);
        if (hit) { hits++; searchRouteIds.add(node.id); }
      });
      for (const root of roots) root.querySelectorAll<SVGElement>('.passive-tree-route,.vocation-tree-edge[data-a],:scope > line[data-a][data-b]').forEach(el => {
        el.style.opacity = q && !searchRouteIds.has(el.dataset.a!) && !searchRouteIds.has(el.dataset.b!) ? '0.1' : '';
      });
    }
    const n = this.passiveTree.querySelector<HTMLElement>('#tree-search-n');
    if (n) n.textContent = q ? `${hits} hit${hits === 1 ? '' : 's'}` : '';
  }

  private lastTreeFullWindow: boolean | null = null;

  private stopTreeResize(): void {
    if (this.treeResizeRaf) {
      cancelAnimationFrame(this.treeResizeRaf);
      this.treeResizeRaf = 0;
    }
    this.treeResizeObserver?.disconnect();
    this.observedTreeSvg = undefined;
  }

  private syncTreeWindowControls(svg: SVGSVGElement): string | null {
    const full = this.treeFullWindow;
    this.lastTreeFullWindow = full;
    const button = this.passiveTree.querySelector<HTMLButtonElement>('[data-tree-window]');
    if (button) {
      const nextText = full ? 'Restore' : 'Maximize';
      const nextLabel = full ? 'Restore docked passive tree' : 'Maximize passive tree';
      const nextHint = full ? 'Return the tree to Inventory' : 'Use the entire game window';
      if (button.textContent !== nextText) button.textContent = nextText;
      if (button.getAttribute('aria-label') !== nextLabel) button.setAttribute('aria-label', nextLabel);
      if (button.dataset.uiHint !== nextHint) button.dataset.uiHint = nextHint;
      if (button.hasAttribute('title')) button.removeAttribute('title');
    }
    const preference = this.passiveTree.querySelector<HTMLInputElement>('[data-tree-window-default]');
    const nextChecked = this.getSettings().passiveTreeFullWindow;
    if (preference && preference.checked !== nextChecked) preference.checked = nextChecked;
    if (this.treeOpen && svg !== this.observedTreeSvg) {
      this.stopTreeResize();
      this.observedTreeSvg = svg;
      this.treeResizeObserver ??= new ResizeObserver(() => {
        if (this.treeResizeRaf) return;
        this.treeResizeRaf = requestAnimationFrame(() => {
          this.treeResizeRaf = 0;
          const current = this.observedTreeSvg;
          if (!current || !this.treeOpen || (!this.treeFullWindow && !this.folioDrawn(this.passiveTree))) return;
          const cache = this.passiveTreeDomCache?.svg === current ? this.passiveTreeDomCache : null;
          cache?.stage?.invalidateViewportSize();
          const rect = this.treeViewBoxRect();
          const box = this.formatTreeViewBox(rect);
          if (box !== current.getAttribute('viewBox') || current.style.transform !== '') {
            if (cache?.stage) cache.stage.commitViewBox(rect, box);
            else {
              current.setAttribute('viewBox', box);
              current.parentElement?.querySelector(':scope > #tree-hover-svg')?.setAttribute('viewBox', box);
            }
            this.closeChoicePopup();
            hideTooltip();
          }
        });
      });
      // SVG resize observations follow the artwork's bounds. The HTML viewport
      // changes with the window, UI scale and wrapped toolbar.
      this.treeResizeObserver.observe(svg.parentElement!);
      const rect = this.treeViewBoxRect();
      const box = this.formatTreeViewBox(rect);
      const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
      if (cache?.stage) cache.stage.commitViewBox(rect, box);
      else {
        svg.setAttribute('viewBox', box);
        svg.parentElement?.querySelector(':scope > #tree-hover-svg')?.setAttribute('viewBox', box);
      }
      return box;
    }
    return null;
  }

  /** Expand the available field of view on the long axis, at a uniform scale. */
  private treeViewportBox(): { w: number; h: number } {
    const b = this.treeBox;
    if (!this.treeOpen) return b;
    const stage = this.passiveTreeDomCache?.stage;
    const size = stage
      ? stage.captureViewportSize()
      : (this.passiveTree.querySelector('.tree-viewport') ?? this.passiveTree.querySelector('#tree-svg'))?.getBoundingClientRect();
    if (!size?.width || !size.height) return b;
    const units = Math.max(b.w / size.width, b.h / size.height);
    return { w: size.width * units, h: size.height * units };
  }

  private treeViewBoxRect(): ViewBoxRect {
    const b = this.treeBox;
    // Deeper than the map — the tree is dense; deeper still for the EDITOR,
    // whose box spans the whole 6000-unit authoring canvas.
    const z = clamp(this.treeZoom, 1, DEV.passiveTreeEditor ? 16 : 8);
    this.treeZoom = z;
    const viewport = this.treeViewportBox();
    const vw = viewport.w / z, vh = viewport.h / z;
    // Both presentations permit the same camera centers when switching or resizing.
    const maxPanX = (b.w - b.w / z) / 2, maxPanY = (b.h - b.h / z) / 2;
    const px = clamp(this.treePan.x, -maxPanX, maxPanX);
    const py = clamp(this.treePan.y, -maxPanY, maxPanY);
    this.treePan.x = px; this.treePan.y = py;
    const cx = b.minX + b.w / 2 + px, cy = b.minY + b.h / 2 + py;
    return { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh };
  }

  private formatTreeViewBox(r: ViewBoxRect): string {
    return `${r.x.toFixed(1)} ${r.y.toFixed(1)} ${r.w.toFixed(1)} ${r.h.toFixed(1)}`;
  }

  /** THE REACH (both trees): resolve a click on EMPTY tree ground to the node
   *  it meant — the node the hover card is anchored to (TIP_ANCHOR_CLASS:
   *  drawn == allocated, the card and the click agree by construction),
   *  else the nearest node within TREE_REACH_PX. A direct hit on a node
   *  answers null: its own click handler already ran. The caller decides
   *  what a non-allocatable resolve does (nothing — its card already says
   *  why). Sized so a thumb on the pad, or a mouse a few pixels off a
   *  small circle, still lands the allocation. */
  private reachNode(svg: SVGSVGElement, selector: string, e: MouseEvent): SVGElement | null {
    if ((e.target as Element).closest?.(selector)) return null;
    const anchored = svg.querySelector<SVGElement>(`${selector}.${TIP_ANCHOR_CLASS}`);
    if (anchored) return anchored;
    return nearestTreeTarget(svg, selector, e, TREE_REACH_PX);
  }

  /** Wire the tree's zoom buttons + wheel-zoom + drag-pan onto the freshly rendered
   *  SVG (listeners live on the re-created SVG, GC'd each refresh — no leak).
   *  wireTreeControls lets play-mode nodes join the shared click/pan gesture;
   *  only editor nodes keep their own position-drag behavior. Gesture rules
   *  live in attachPanZoom. Mirrors wireMapControls.
   *  THE REACH rides the helper's real-click hook: a click on empty ground within
   *  reach of an allocatable node allocates it (never in the editor — its clicks
   *  select). */
  private wireTreeControls(): void {
    const svg = this.passiveTree.querySelector<SVGSVGElement>('#tree-svg');
    if (!svg) return;
    this.syncTreeWindowControls(svg);
    const lbl = this.passiveTree.querySelector<HTMLElement>('[data-tz="reset"]');
    const panShield = svg.parentElement?.querySelector<HTMLElement>(':scope > .tree-pan-shield') ?? null;
    const apply = (): void => {
      this.passiveTreeDomCache?.astrolabe?.endReveal();
      this.closeChoicePopup(); // pan/zoom slides the node out from under it
      const rect = this.treeViewBoxRect();
      const boxStr = this.formatTreeViewBox(rect);
      const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
      if (this.treeViewportInteractive && !DEV.passiveTreeEditor && cache?.stage && !cache.astrolabe?.moving) {
        const seat = this.panelSeat(this.passiveTree);
        const staticGraph = this.staticRealmGraphMemo.get(this.treeRealm) ?? null;
        cache.stage.applyInteractive(rect, boxStr, {
          realm: this.treeRealm,
          treeBox: this.treeBox,
          source: staticGraph,
          nodes: cache.nodes,
          seams: cache.seams,
          vocationEdges: cache.vocationEdges,
          allocated: seat.meta.allocated,
          vocations: seat.meta.vocations,
          rotation: cache.rotation,
          astrolabeOpen: !!cache.astrolabe,
          refundMode: this.treeRefundMode,
          searchQuery: this.treeSearch,
        });
      } else if (cache?.stage) {
        cache.stage.commitViewBox(rect, boxStr);
      } else {
        svg.setAttribute('viewBox', boxStr);
        svg.parentElement?.querySelector(':scope > #tree-hover-svg')?.setAttribute('viewBox', boxStr);
      }
      const nextZoomTxt = `${Math.round(this.treeZoom * 100)}%`;
      if (lbl && lbl.textContent !== nextZoomTxt) lbl.textContent = nextZoomTxt;
    };
    this.passiveTree.querySelectorAll<HTMLButtonElement>('.tree-zoom').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tz = btn.dataset.tz;
        if (tz === 'in') this.treeZoom = clampZoom(this.treeZoom * PANZOOM_DEFAULTS.buttonFactor);
        else if (tz === 'out') this.treeZoom = clampZoom(this.treeZoom / PANZOOM_DEFAULTS.buttonFactor);
        else { this.treeZoom = 1; this.treePan = { x: 0, y: 0 }; }
        apply();
      });
    });
    attachPanZoom(svg, {
      getZoom: () => this.treeZoom,
      setZoom: (z) => { this.treeZoom = z; },
      panBy: (dx, dy) => { this.treePan.x += dx; this.treePan.y += dy; },
      box: () => this.treeViewportBox(),
      apply,
      ignore: DEV.passiveTreeEditor ? '.tree-node' : undefined,
      preserveCursor: true,
      onPanDrag: DEV.passiveTreeEditor ? undefined : (active) => {
        if (panShield) panShield.style.pointerEvents = active ? 'auto' : 'none';
      },
      onPanPause: DEV.passiveTreeEditor ? undefined : () => {
        const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
        if (!cache?.stage || cache.astrolabe?.moving) return;
        const rect = this.treeViewBoxRect();
        cache.stage.settleViewBox(rect, this.formatTreeViewBox(rect));
      },
      viewportSize: DEV.passiveTreeEditor ? undefined : () => {
        const stage = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache.stage : undefined;
        if (stage) return stage.captureViewportSize();
        const r = (svg.parentElement ?? svg).getBoundingClientRect();
        return { width: r.width, height: r.height };
      },
      onViewportGesture: DEV.passiveTreeEditor ? undefined : (active) => {
        this.treeViewportInteractive = active;
        const cache = this.passiveTreeDomCache?.svg === svg ? this.passiveTreeDomCache : null;
        if (active) {
          hideTooltip();
          cache?.stage?.invalidateViewportSize();
          cache?.stage?.captureViewportSize();
        } else if (cache?.stage) {
          const rect = this.treeViewBoxRect();
          cache.stage.settleViewBox(rect, this.formatTreeViewBox(rect));
        }
      },
      onClick: DEV.passiveTreeEditor ? undefined : (e) => {
        if (this.passiveTreeDomCache?.astrolabe?.moving) return;
        const el = this.reachNode(svg, '.tree-node', e);
        if (el?.classList.contains('available')) {
          this.activateTreeNode(el as SVGCircleElement);
        }
      },
    });
  }

  /** The ONE allocation-availability rule, shared by the tree render and the
   *  node tooltip: unallocated, adjacent to an allocated node, and payable
   *  from the right pool (vocation nodes also need their gate open).
   *  CHOICE NODES stay "available" while picks remain open — clicking deals
   *  the popup again; world.allocateNode holds the same line. */
  private nodeAllocatable(node: PassiveNode, m: World['meta'],
    adjacency = rotatedPassiveAdjacency(DEV.passiveTreeEditor ? undefined : m.ringRotations)): boolean {
    // Realm gates mirror world.allocateNode: the constellation must be open,
    // 'free' realms skip pathing, and the realm's own currency pays.
    const realm = realmOf(node);
    if (!realmOpen(realm, this.getWorld().ledger)) return false;
    const already = m.allocated.has(node.id);
    // THE DEAL LAW: a 'sole' cluster claimed at a sibling locks this node out
    // entirely; a 'first' deal spent elsewhere degrades it to plain pathing
    // (allocatable once, deals nothing — the shortcut lane).
    if (node.choice && choiceNodeLocked(node, m.choices, PASSIVE_NODES)) return false;
    const dealSpent = node.choice !== undefined && choiceDealSpent(node, m.choices, PASSIVE_NODES);
    if (already && !(node.choice && !dealSpent && nodeChoiceOpen(node, m.choices))) return false;
    if (!already && realm?.adjacency !== 'free'
      && !(adjacency[node.id] ?? []).some(n => m.allocated.has(n))) return false;
    const cost = node.choice && !dealSpent ? PASSIVE_CHOICE_CFG.pickCost : 1;
    if (node.vocation !== undefined) {
      return m.vocationPoints >= cost && vocationGateOpen(m.allocated, node.vocation);
    }
    const currency = realm?.currency ?? 'passive';
    return currency === 'passive' ? m.passivePoints >= cost : (m.realmPoints[currency] ?? 0) >= cost;
  }

  private passiveRefundHoverCache: {
    key: string;
    refundable: Set<string>;
    refusals: Map<string, string | null>;
  } | null = null;
  private passiveNodeTipCache: {
    stamp: string;
    adjacency: ReturnType<typeof rotatedPassiveAdjacency> | null;
    entries: Map<string, TooltipContent | null>;
  } = { stamp: '', adjacency: null, entries: new Map() };

  private passiveHoverKeyMemo: {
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
  private liveSummonStampMemo: {
    world: World;
    time: number;
    hero: World['player'];
    golemMask: number;
    beastStance: string;
  } | null = null;

  private passiveHoverStateKey(seat: Seat, m: World['meta'], ringRot: StarRingRotations): string {
    let choiceKeys = 0, choiceTotal = 0;
    for (const k in m.choices) {
      const arr = m.choices[k];
      if (arr?.length) { choiceKeys++; choiceTotal += arr.length; }
    }
    const memo = this.passiveHoverKeyMemo;
    if (memo
      && memo.seatId === seat.id
      && memo.classId === m.classDef.id
      && memo.allocSize === m.allocated.size
      && memo.middle === ringRot.middle
      && memo.outer === ringRot.outer
      && memo.vocCount === m.vocations.length
      && memo.choiceKeys === choiceKeys
      && memo.choiceTotal === choiceTotal) {
      return memo.key;
    }
    let allocSig = '';
    for (const id of m.allocated) allocSig += id + ',';
    let choiceSig = '';
    for (const k in m.choices) {
      const arr = m.choices[k];
      if (arr?.length) choiceSig += `${k}:${arr.join('+')};`;
    }
    const key = `${seat.id}|${m.classDef.id}|${m.allocated.size}|${ringRot.middle}:${ringRot.outer}|${m.vocations.join(',')}|${allocSig}|${choiceSig}`;
    this.passiveHoverKeyMemo = {
      seatId: seat.id,
      classId: m.classDef.id,
      allocSize: m.allocated.size,
      middle: ringRot.middle,
      outer: ringRot.outer,
      vocCount: m.vocations.length,
      choiceKeys,
      choiceTotal,
      key,
    };
    return key;
  }

  private liveSummonBranchStamp(nodeId: string, world: World, hero: World['player'], seat: Seat): string {
    let memo = this.liveSummonStampMemo;
    if (!memo || memo.world !== world || memo.time !== world.time || memo.hero !== hero) {
      let golemMask = 0;
      let beastStance = '';
      for (let i = 0; i < world.actors.length; i++) {
        const a = world.actors[i];
        if (a.dead || a.owner !== hero) continue;
        if (a.defId?.endsWith('_golem')) {
          for (let g = 0; g < GOLEM_INVOCATIONS.length; g++) {
            if (GOLEM_INVOCATIONS[g].monsterId === a.defId) golemMask |= (1 << g);
          }
        } else if (!beastStance && a.companion) {
          beastStance = a.standingOrder?.kind ?? 'stance:defensive';
        }
      }
      memo = this.liveSummonStampMemo = { world, time: world.time, hero, golemMask, beastStance };
    }
    if (nodeId === 'spec_golem_renewal') {
      let ownedMask = 0;
      for (let g = 0; g < GOLEM_INVOCATIONS.length; g++) {
        const sid = GOLEM_INVOCATIONS[g].skillId;
        if (seat.meta.knownSkills.has(sid) || hero.skills.some(s => s?.def.id === sid)) ownedMask |= (1 << g);
      }
      return `g:${ownedMask}:${memo.golemMask}`;
    }
    return `b:${memo.beastStance}`;
  }

  private getPassiveRefundCache(
    seat: Seat,
    m: World['meta'],
    ringRot: StarRingRotations,
    adjacency: Record<string, string[]>,
  ): { key: string; refundable: Set<string>; refusals: Map<string, string | null> } {
    const key = this.passiveHoverStateKey(seat, m, ringRot);
    if (this.passiveRefundHoverCache && this.passiveRefundHoverCache.key === key) {
      return this.passiveRefundHoverCache;
    }
    const entry = {
      key,
      refundable: refundablePassiveIds(m, adjacency),
      refusals: new Map<string, string | null>(),
    };
    this.passiveRefundHoverCache = entry;
    return entry;
  }

  /** Dismiss the choice popup (idempotent). Every path that could slide the
   *  node out from under it — refresh, pan/zoom, panel close — calls this. */
  private closeChoicePopup(): void {
    if (this.choicePopupDismiss) {
      window.removeEventListener('pointerdown', this.choicePopupDismiss, true);
      this.choicePopupDismiss = null;
    }
    if (this.choicePopup) {
      clearInspection(this.choicePopup);
      this.choicePopup.remove();
      this.choicePopup = null;
    }
  }

  /** Deal a CHOICE NODE's options in a small popup above the node. Each
   *  option button dispatches the ordinary allocate intent with its optionId;
   *  legality labels come from the SAME rule the engine enforces
   *  (choiceLockReason), so the popup can never promise what the host would
   *  refuse. Multi-pick nodes re-open until their deal is spent. */
  private treeSvgOrigin: { left: number; top: number; width: number; height: number } | null = null;

  private openChoicePopup(node: PassiveNode, el: SVGCircleElement): void {
    const world = this.getWorld();
    const m = this.panelSeat(this.passiveTree).meta;
    // Compute the node's screen anchor before mutating the DOM so opening a
    // popup never forces synchronous SVG layout over 48k passive tree elements.
    let anchorX = 0, anchorTop = 0, haveAnchor = false;
    const svg = el.ownerSVGElement;
    const rotated = !!(m.ringRotations?.middle || m.ringRotations?.outer);
    if (svg && !rotated) {
      let sr = this.treeSvgOrigin;
      if (!sr || !sr.width) {
        const r = svg.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) sr = this.treeSvgOrigin = { left: r.left, top: r.top, width: r.width, height: r.height };
      }
      const vb = (svg.getAttribute('viewBox') ?? '').trim().split(/[ ,]+/).map(Number);
      if (sr && sr.width > 0 && sr.height > 0 && vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
        const scale = Math.min(sr.width / vb[2], sr.height / vb[3]);
        const ox = sr.left + (sr.width - vb[2] * scale) * 0.5;
        const oy = sr.top + (sr.height - vb[3] * scale) * 0.5;
        const nr = passiveTreeNodeRadius(node) * scale;
        anchorX = ox + (node.x - vb[0]) * scale;
        anchorTop = oy + (node.y - vb[1]) * scale - nr;
        haveAnchor = true;
      }
    }
    if (!haveAnchor) {
      const r = el.getBoundingClientRect();
      anchorX = r.left + r.width / 2;
      anchorTop = r.top;
    }
    this.closeChoicePopup();
    const group = choiceGroupOf(node);
    if (!group) return;
    const chosen = chosenOf(m.choices, node.id);
    const limit = choicePickLimit(node);
    const pool = node.vocation !== undefined ? m.vocationPoints : m.passivePoints;
    const canPay = pool >= PASSIVE_CHOICE_CFG.pickCost;

    // Choice grants retain their own names; graft mechanics come from the
    // real support at presentation time, without a data-registry import cycle.
    const choiceDescriptions = new Map(group.options.map(o => {
      const support = o.graft ? SUPPORTS[o.graft.support] : undefined;
      return [o.id, o.description + (support ? ` ${support.name}: ${support.description}` : o.graft ? ' Inscription unavailable.' : '')];
    }));
    const choiceAttributeBenefits = new Map(group.options.map(o => [o.id,
      Object.entries(o.attributes ?? {}).flatMap(([id, amount]) =>
        ATTRIBUTES[id as AttributeId]?.perPoint.map(mo => formatModLine(mo, mo.value * amount)) ?? []).join(' · '),
    ]));

    const pop = document.createElement('div');
    pop.className = 'choice-popup';
    pop.innerHTML = `
      <div class="choice-head">${esc(group.name)}
        <span class="choice-count">${chosen.length}/${limit} chosen${group.unique === 'character' ? ' · once per character' : ''}${
          group.deal === 'sole' ? ' · claims its whole cluster, sibling nodes lock'
          : group.deal === 'first' ? ' · only the first node deals, siblings become plain paths' : ''}</span>
        <input class="tree-search choice-search" type="search" placeholder="Search choices…" aria-label="Search passive choices" autocomplete="off">
        <span class="choice-search-count" aria-live="polite">${group.options.length} choices · refundable together at the Font</span></div>
      ${group.options.map(o => {
        const taken = chosen.includes(o.id);
        const why = taken ? null : choiceLockReason(node, o.id, m.choices, PASSIVE_NODES);
        const locked = taken || why !== null || !canPay;
        const note = taken ? '✓ chosen' : why !== null ? `✕ ${why}` : !canPay ? 'no points' : '';
        return `<button class="choice-opt${taken ? ' chosen' : ''}${locked ? ' locked' : ''}"
          data-tip="choice-opt" data-choice-group="${esc(group.id)}" data-opt="${esc(o.id)}" ${locked ? 'disabled' : ''}>
          <span class="opt-name">${esc(o.name)}</span>
          <span class="opt-desc">${esc(choiceDescriptions.get(o.id) ?? '')}</span>
          ${choiceAttributeBenefits.get(o.id) ? `<span class="opt-desc">${esc(choiceAttributeBenefits.get(o.id)!)}</span>` : ''}
          ${note ? `<span class="opt-note">${esc(note)}</span>` : ''}
        </button>`;
      }).join('')}`;
    bindTooltips(pop, (tipEl) => tipEl.dataset.tip === 'choice-opt'
      ? this.choiceOptionTooltip(group.id, tipEl.dataset.opt!) : null,
      { placement: 'besidePicker', extend: true });
    const choiceSearch = pop.querySelector<HTMLInputElement>('.choice-search')!;
    const choiceSearchCount = pop.querySelector<HTMLElement>('.choice-search-count')!;
    const choiceSearchRows = [...pop.querySelectorAll<HTMLButtonElement>('.choice-opt')].map(btn => {
      const option = group.options.find(o => o.id === btn.dataset.opt)!;
      return { btn, text: `${option.name} ${choiceDescriptions.get(option.id)}`.toLowerCase() };
    });
    choiceSearch.addEventListener('input', () => {
      const query = choiceSearch.value.trim().toLowerCase();
      let visible = 0;
      for (const row of choiceSearchRows) {
        row.btn.hidden = !row.text.includes(query);
        if (!row.btn.hidden) visible++;
      }
      choiceSearchCount.textContent = visible ? `${visible} of ${group.options.length} choices · refundable together at the Font` : 'No matching choices';
    });
    document.body.appendChild(pop);
    syncInspectHost(pop);
    // Fixed-position above the node's screen rect, clamped to the viewport.
    // Measured via rects, not offsetWidth: the popup rides the UI-scale dial
    // ('scale' mode — ui/uiScale.ts) and offset* is blind to transforms; the
    // rect is the box the player actually sees.
    const pRect = pop.getBoundingClientRect();
    const pw = pRect.width, ph = pRect.height;
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - pw - 8, anchorX - pw / 2))}px`;
    pop.style.top = `${Math.max(8, anchorTop - ph - 10)}px`;

    pop.querySelectorAll<HTMLButtonElement>('.choice-opt:not(.locked)').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        world.requestMeta({ t: 'allocate', nodeId: node.id, optionId: btn.dataset.opt! });
        const willRemain = chosenOf(m.choices, node.id).length < limit;
        this.refreshTree();       // closes this popup + repaints allocation
        this.refreshCharSheet();
        // Multi-pick deals re-open on the freshly rendered circle so a
        // litany's three verses are three clicks, not three hunts.
        if (willRemain && nodeChoiceOpen(node, m.choices) && this.nodeAllocatable(node, m)) {
          const el2 = this.passiveTree.querySelector<SVGCircleElement>(`.tree-node[data-node="${node.id}"]`);
          if (el2) this.openChoicePopup(node, el2);
        }
      });
    });
    // Outside pointerdown dismisses (capture phase; armed next tick so the
    // opening click itself doesn't). Persistent until closed — a first click
    // INSIDE the popup must not disarm it.
    const dismiss = (ev: PointerEvent): void => {
      if (this.choicePopup === pop && !pop.contains(ev.target as Node)) this.closeChoicePopup();
    };
    setTimeout(() => {
      if (this.choicePopup !== pop) return; // already superseded/closed
      window.addEventListener('pointerdown', dismiss, true);
      this.choicePopupDismiss = dismiss;
    }, 0);
    this.choicePopup = pop;
  }

  private choiceOptionTooltip(groupId: string, optId: string): TooltipContent | null {
    const group = CHOICE_GROUPS[groupId];
    const opt = group?.options.find(o => o.id === optId);
    if (!group || !opt) return null;
    const topics = [
      ...modifierTopics(opt.mods ?? []),
      ...(opt.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
      ...Object.keys(opt.attributes ?? {}).map(a => 'attr/' + a),
      ...Object.keys(opt.attributesPct ?? {}).map(a => 'attr/' + a),
    ];
    const parts: string[] = [linkedDescription(opt.description, topics)];
    if (opt.attributes && Object.keys(opt.attributes).length) {
      parts.push(Object.entries(opt.attributes).map(([a, v]) =>
        `+${v} ${inspectionLink('attr/' + a, ATTRIBUTES[a as AttributeId].label)}`).join(', '));
    }
    if (opt.attributesPct && Object.keys(opt.attributesPct).length) {
      parts.push(Object.entries(opt.attributesPct).map(([a, v]) =>
        `${Math.round(v * 100)}% increased ${inspectionLink('attr/' + a, ATTRIBUTES[a as AttributeId].label)}`).join(', '));
    }
    if (opt.graft) {
      const s = SUPPORTS[opt.graft.support];
      if (s) parts.push(`<strong>${inspectionLink(supportReferenceKey(s.id), s.name)}</strong>: ${supportDescription(s)}`);
    }
    return {
      title: esc(opt.name),
      description: parts.filter(Boolean).join('<br>'),
      meta: esc(group.name),
    };
  }

  /** Structured Alt-inspection / Full-detail rows for multi-branch and formula-dense passive nodes. */
  private renderPassiveNodeDetails(node: PassiveNode, seat: ReturnType<UI['panelSeat']>, extended: boolean): string {
    const baseRows = PASSIVE_NODE_DETAILS[node.id];
    if (!baseRows?.length) return '';
    const inspecting = inspectionEnabled();
    if (!extended && !inspecting) {
      const st = this.getSettings();
      const inspectKey = st.keybinds.inspectTooltips;
      return inspectKey && !st.inspectionAlways
        ? `<div class="tt-alt-hint">Hold ${esc(keyDisplay(inspectKey))} for breakdown</div>`
        : '';
    }
    let rowsHtml = '';
    if (node.id === 'spec_golem_renewal') {
      const world = this.getWorld();
      const hero = world.seatHero(seat);
      const ownedSet = new Set<string>();
      for (const g of GOLEM_INVOCATIONS) {
        if (seat.meta.knownSkills.has(g.skillId) || hero.skills.some(s => s?.def.id === g.skillId)) {
          ownedSet.add(g.monsterId);
        }
      }
      const activeDistinct = new Set<string>();
      for (const a of world.actors) {
        if (!a.dead && a.owner === hero && a.defId?.endsWith('_golem')) activeDistinct.add(a.defId);
      }
      const gpb = Math.max(1, hero.sheet.get('golemPrimordialBond'));
      const gcs = hero.sheet.get('golemConcordatScale');
      const distinct = Math.max(1, activeDistinct.size || ownedSet.size);
      const scale = golemInvocationScale(gpb, gcs, distinct);
      const aoeScale = hero.sheet.get('aoeRadius');
      const anyOwned = ownedSet.size > 0;
      const ordered = anyOwned
        ? [...GOLEM_INVOCATIONS.filter(g => ownedSet.has(g.monsterId)), ...GOLEM_INVOCATIONS.filter(g => !ownedSet.has(g.monsterId))]
        : GOLEM_INVOCATIONS;
      rowsHtml = ordered.map(g => {
        const owned = ownedSet.has(g.monsterId);
        const cls = anyOwned ? (owned ? ' class="tt-branch-active"' : ' class="tt-branch-muted"') : '';
        const prefix = owned ? '◈ ' : '';
        const val = formatGolemInvocationLine(g.monsterId, hero.level, scale, aoeScale);
        return `<div${cls}><dt>${prefix}${inspectionLink(g.ruleKey, g.shortLabel)}</dt><dd>${esc(val)}</dd></div>`;
      }).join('');
    } else if (node.id === 'spec_beast_conduct') {
      const world = this.getWorld();
      const hero = world.seatHero(seat);
      const comp = world.actors.find(a => !a.dead && a.companion && a.owner === hero);
      const activeStance = comp ? (comp.standingOrder?.kind ?? 'stance:defensive') : null;
      const bsm = Math.max(1, hero.sheet.get('beastStanceMastery'));
      const ordered = activeStance
        ? [...PACK_CONDUCT_STANCES.filter(s => s.stance === activeStance), ...PACK_CONDUCT_STANCES.filter(s => s.stance !== activeStance)]
        : PACK_CONDUCT_STANCES;
      rowsHtml = ordered.map(s => {
        const isAct = activeStance === s.stance;
        const cls = activeStance ? (isAct ? ' class="tt-branch-active"' : ' class="tt-branch-muted"') : '';
        const prefix = isAct ? '◈ ' : '';
        return `<div${cls}><dt>${prefix}${inspectionLink('rule/packConduct', s.label)}</dt><dd>${esc(formatPackConductLine(s.stance, bsm))}</dd></div>`;
      }).join('');
    } else if (node.id === 'cl_melee_c') {
      const hero = this.getWorld().seatHero(seat);
      const sdm = Math.max(1, hero.sheet.get('stanceDanceMelee'));
      rowsHtml = `<div><dt>${inspectionLink('rule/stanceDance', 'Cleaving Stance')}</dt><dd>${esc(formatStanceDanceLine(true, sdm))}</dd></div>`
        + `<div><dt>${inspectionLink('rule/stanceDance', 'Thrusting Stance')}</dt><dd>${esc(formatStanceDanceLine(false, sdm))}</dd></div>`;
    } else {
      const parentTopics = [
        ...modifierTopics(node.mods ?? []),
        ...(node.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
      ];
      rowsHtml = (baseRows as readonly PassiveDetailRow[]).map(r =>
        `<div><dt>${r.topic ? inspectionLink(r.topic, r.label) : esc(r.label)}</dt><dd>${mechanicProse(r.value, [...(r.topic ? [r.topic] : []), ...parentTopics])}</dd></div>`,
      ).join('');
    }
    if (extended) {
      return `<div class="tt-passive-detail"><dl class="tt-passive-rows">${rowsHtml}</dl></div>`;
    }
    const st = this.getSettings();
    const inspectKey = st.keybinds.inspectTooltips;
    const hint = inspectKey && !st.inspectionAlways
      ? `<div class="tt-alt-hint">Hold ${esc(keyDisplay(inspectKey))} for breakdown</div>`
      : '';
    return `${hint}<div class="tt-alt-detail"><dl class="tt-passive-rows">${rowsHtml}</dl></div>`;
  }

  /** Tooltip for a passive-tree node — the same shared styled box every panel
   *  uses, built from LIVE allocation state on each hover. (The old inline
   *  SVG <title> was slow to appear, unstylable, and never showed for the
   *  pad pointer, which the browser's native tooltip can't see.) */
  private passiveNodeTooltip(nodeId: string, extended?: boolean): TooltipContent | null {
    const node = PASSIVE_NODES[nodeId];
    if (!node) return null;
    const world = this.getWorld();
    const seat = this.panelSeat(this.passiveTree);
    const m = seat.meta;
    const hero = world.seatHero(seat);
    const mainStar = !DEV.passiveTreeEditor && this.treeRealm === MAIN_REALM;
    const ringRot = sanitizeRingRotations(mainStar ? m.ringRotations : undefined);
    const isAllocated = m.allocated.has(node.id);
    const worldRefusal = isAllocated ? world.passiveRefundRefusal(seat) : null;
    let cacheEntryKey = '';
    if (!DEV.passiveTreeEditor) {
      let realmPtsSig = '';
      for (const rk in m.realmPoints) realmPtsSig += `${rk}=${m.realmPoints[rk]};`;
      const stateStamp = `${this.passiveHoverStateKey(seat, m, ringRot)}|${this.treeRealm}|${this.treeRefundMode ? 1 : 0}|${m.passivePoints}|${m.vocationPoints}|${hero.level}:${hero.sheet.revision}:${m.knownSkills.size}|${realmPtsSig}`;
      if (this.passiveNodeTipCache.stamp !== stateStamp) {
        this.passiveNodeTipCache.stamp = stateStamp;
        this.passiveNodeTipCache.adjacency = rotatedPassiveAdjacency(ringRot);
        this.passiveNodeTipCache.entries.clear();
      }
      const rOpen = realmOpen(realmOf(node), world.ledger) ? 1 : 0;
      const st = this.getSettings();
      const liveBranchStamp = (nodeId === 'spec_golem_renewal' || nodeId === 'spec_beast_conduct')
        ? this.liveSummonBranchStamp(nodeId, world, hero, seat)
        : '';
      cacheEntryKey = `${nodeId}|${extended ? 1 : 0}|${rOpen}|${st.keybinds.inspectTooltips}:${st.inspectionAlways ? 1 : 0}|${worldRefusal ?? ''}|${liveBranchStamp}`;
      if (this.passiveNodeTipCache.entries.has(cacheEntryKey)) {
        const cached = this.passiveNodeTipCache.entries.get(cacheEntryKey)!;
        const needsAltUpgrade = !extended
          && inspectionEnabled()
          && !!PASSIVE_NODE_DETAILS[nodeId]?.length
          && !!cached
          && !cached.description.includes('tt-alt-detail');
        if (!needsAltUpgrade) return cached;
      }
    }
    const adjacency = (!DEV.passiveTreeEditor && this.passiveNodeTipCache.adjacency)
      ? this.passiveNodeTipCache.adjacency
      : rotatedPassiveAdjacency(ringRot);
    const KIND_LABELS: Record<PassiveNode['kind'], string> = {
      start: 'class start', small: 'passive', notable: 'notable',
      keystone: 'keystone', attr: 'attribute', vocation: 'vocation',
      choice: 'choice node',
    };
    const attrLines: string[] = [];
    if (node.attributes) {
      attrLines.push(Object.entries(node.attributes).map(([a, v]) =>
        `+${v} ${inspectionLink('attr/'+a,ATTRIBUTES[a as AttributeId].label)}`).join(', '));
    }
    if (node.attributesPct) {
      attrLines.push(Object.entries(node.attributesPct).map(([a, v]) =>
        `${Math.round(v * 100)}% increased ${inspectionLink('attr/'+a,ATTRIBUTES[a as AttributeId].label)}`).join(', '));
    }
    const attrText = attrLines.join('<br>');
    // CHOICE NODES: the deal (group, pick count, uniqueness, deal law) + what
    // this character has already picked here, each with its granted line.
    let choiceText = '';
    const group = choiceGroupOf(node);
    const dealClaimant = node.choice ? choiceDealClaimant(node, m.choices, PASSIVE_NODES) : null;
    const dealSpent = dealClaimant !== null && group?.deal === 'first';
    if (node.choice && group) {
      const limit = choicePickLimit(node);
      const chosen = chosenOf(m.choices, node.id);
      choiceText = `<span style="color:#b8a2e8">${esc(group.name)}</span>`
        + `: pick ${limit} of ${group.options.length}`
        + (group.unique === 'character' ? ' (each option once per character)' : '')
        + (group.deal === 'sole' ? ' — only one node in this cluster can be allocated'
          : group.deal === 'first' ? ' — only the first node allocated grants a choice; additional nodes act as pathing nodes'
          : '');
      if (dealClaimant !== null) {
        const cName = PASSIVE_NODES[dealClaimant]?.name ?? dealClaimant;
        choiceText += group.deal === 'sole'
          ? `<br><span style="color:#e88a8a">cluster claimed at ${esc(cName)}; this node can no longer be taken</span>`
          : `<br><span style="color:#8a8678">deal spent at ${esc(cName)}: allocates as a plain path (no grant)</span>`;
      }
      for (const oid of chosen) {
        const opt = choiceOptionOf(node, oid);
        if (opt) {
          const optTopics = [
            ...modifierTopics(opt.mods ?? []),
            ...(opt.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
            ...Object.keys(opt.attributes ?? {}).map(a => 'attr/' + a),
            ...Object.keys(opt.attributesPct ?? {}).map(a => 'attr/' + a),
          ];
          const optGraft = opt.graft ? SUPPORTS[opt.graft.support] : undefined;
          const optGraftHtml = optGraft ? ` · ${inspectionLink(supportReferenceKey(optGraft.id), optGraft.name)}: ${supportDescription(optGraft)}` : '';
          choiceText += `<br><span style="color:#e6d8ff">✓ ${esc(opt.name)}</span>: ${linkedDescription(opt.description, optTopics)}${optGraftHtml}`;
        }
      }
    }
    const openPicks = node.choice && group && !dealSpent
      ? ` — ${chosenOf(m.choices, node.id).length}/${choicePickLimit(node)} picked`
      : '';
    let meta = isAllocated
      ? `${KIND_LABELS[node.kind]} — allocated${openPicks}${!this.treeRefundMode && this.nodeAllocatable(node, m, adjacency) ? ' — click to choose' : ''}`
      : this.nodeAllocatable(node, m, adjacency) ? `${KIND_LABELS[node.kind]} — click to ${node.choice && !dealSpent ? 'choose' : 'allocate'}`
      : KIND_LABELS[node.kind];
    if (node.vocation !== undefined) {
      const voc = VOCATIONS[node.vocation];
      const gateName = PASSIVE_NODES[vocationGateNodeId(node.vocation) ?? '']?.name;
      meta += `<br><span style="color:${esc(voc?.color ?? 'var(--gold)')}">${esc(voc?.name ?? String(node.vocation))}</span>`
        + ` vocation — spends vocation points`
        + (vocationGateOpen(m.allocated, node.vocation) ? ''
          : ` — Locked until ${esc(gateName ?? 'its class start node')} is allocated`);
    }
    const graftSupport = node.graft ? SUPPORTS[node.graft.support] : undefined;
    const graftText = graftSupport
      ? `Inscribes ${inspectionLink(supportReferenceKey(graftSupport.id), graftSupport.name)}: ${supportDescription(graftSupport)}`
      : '';
    const detailHtml = this.renderPassiveNodeDetails(node, seat, !!extended);
    const triggerRefs = node.mods ? modTriggerReferences(node.mods) : [];
    const triggerText = extended && triggerRefs.length
      ? `<div style="border-top:1px dashed #4a4458;margin-top:5px;padding-top:4px;font-size:11px;color:#c9c1b1">${triggerRefs.map(r => `<div><strong>${inspectionLink(r.key,r.name)}</strong> — ${esc(r.text)}</div>`).join('')}</div>`
      : '';
    if (isAllocated) {
      let why = worldRefusal;
      let points = 0;
      let currency = 'passive';
      if (why === null) {
        const refundRingRot = mainStar ? ringRot : sanitizeRingRotations(DEV.passiveTreeEditor ? undefined : m.ringRotations);
        const refundAdj = mainStar ? adjacency : rotatedPassiveAdjacency(refundRingRot);
        const cache = this.getPassiveRefundCache(seat, m, refundRingRot, refundAdj);
        if (cache.refundable.has(nodeId)) {
          const picks = chosenOf(m.choices, nodeId).length;
          points = picks ? picks * PASSIVE_CHOICE_CFG.pickCost : 1;
          currency = node.vocation ? 'vocation' : realmOf(node)?.currency ?? 'passive';
        } else {
          if (!cache.refusals.has(nodeId)) {
            cache.refusals.set(nodeId, passiveRefund(m, nodeId, refundAdj).refusal);
          }
          why = cache.refusals.get(nodeId) ?? null;
        }
      }
      meta += `<br><span style="color:#cf92f0">${esc(why ?? `${this.treeRefundMode ? 'Click to refund' : 'Font refund'}: ${points} ${currency} point${points === 1 ? '' : 's'}${chosenOf(m.choices, nodeId).length ? ' (all choices)' : ''}`)}</span>`;
    }
    const choicePoolTopics = node.choice && group
      ? [...new Set(group.options.flatMap(o => [
        ...Object.keys(o.attributes ?? {}).map(a => 'attr/' + a),
        ...Object.keys(o.attributesPct ?? {}).map(a => 'attr/' + a),
        ...modifierTopics(o.mods ?? []),
        ...(o.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
      ]))].slice(0, 6)
      : [];
    const vocRootTopics = node.vocation !== undefined && !node.mods?.length && !node.choice && !node.graft
      ? this.vocationSignatureTopics(node.vocation)
      : [];
    const nodeTopics = [
      ...modifierTopics(node.mods ?? []),
      ...(node.mods ?? []).flatMap(mo => statRuleTopics(mo.stat)),
      ...choicePoolTopics,
      ...vocRootTopics,
    ];
    const linked = new Set(extended ? triggerRefs.map(r => r.key) : []);
    if (!extended) nodeTopics.push(...triggerRefs.map(r => r.key));
    const baseDescription = node.description ? linkedDescription(node.description, nodeTopics, linked) : tooltipLinks(nodeTopics, linked);
    const bodyHtml = [baseDescription, attrText, choiceText, graftText].filter(Boolean).join('<br>');
    const result: TooltipContent = {
      title: esc(node.name),
      description: bodyHtml + detailHtml + triggerText,
      meta,
      ...(extended && detailHtml ? { wide: true } : {}),
    };
    if (cacheEntryKey) {
      if (this.passiveNodeTipCache.entries.size >= 512) {
        this.passiveNodeTipCache.entries.delete(this.passiveNodeTipCache.entries.keys().next().value!);
      }
      this.passiveNodeTipCache.entries.set(cacheEntryKey, result);
    }
    return result;
  }

  // ------------------------------------------------------ the skill tree panes
  /** One registered inventory page per learned skill. Rendering uses the shared
   * graph layout, pan/zoom, tooltips and host-authoritative pickTreeNode intent.
   * Lifecycle and ownership: docs/ui/inventory-pages.md. */
  private skillTreePaneFor(skillId: string): SkillTreePane {
    const standing = this.skillTreePanes.get(skillId);
    if (standing) return standing;
    const el = document.createElement('div');
    el.id = `skill-tree-${skillId}`;
    el.className = 'panel skill-tree hidden';
    document.body.appendChild(el);
    const pane: SkillTreePane = {
      skillId, el, zoom: 1, pan: { x: 0, y: 0 },
      box: { minX: -280, minY: -210, w: 560, h: 420 },
    };
    this.skillTreePanes.set(skillId, pane);
    bindTooltips(el,
      (t, ext) => t.dataset.tip === 'stnode' ? this.skillTreeNodeTooltip(skillId, t.dataset.node!, this.panelSeat(el), ext)
        : t.dataset.tip === 'tree-point' ? this.skillTreePointTooltip(skillId, Number(t.dataset.point), this.panelSeat(el), ext) : null,
      { proximity: { selector: '.st-node', radiusPx: TREE_REACH_PX, hysteresis: 0.35 }, extend: true });
    this.inventoryPages.register({ id: `skilltree:${skillId}`, el,
      title: () => {
        const empowermentInst = this.panelSeat(el).meta.knownSkills.get(skillId);
        return empowermentInst ? skillInstanceName(empowermentInst) : SKILLS[skillId]?.name ?? 'Art Tree';
      }, width: BUILD_PANEL_CFG.passivesWidth,
      available: owner => !!this.couchSeatFor(owner).meta.knownSkills.get(skillId)?.def.tree
        && !this.getWorld().memorySecondaryRefusal(skillId),
      enter: (_owner, fresh) => { if (fresh) { pane.zoom = 1; pane.pan = { x: 0, y: 0 }; } },
      presented: visible => { if (!visible) { this.artsEngraving.hideTree(el); this.branchVeil.hide(el); } },
      refresh: () => { hideTooltip(); this.refreshSkillTree(skillId); } });
    return pane;
  }

  private openSkillTreePanes(): SkillTreePane[] {
    return [...this.skillTreePanes.values()].filter(p => this.inventoryPages.isOpen(`skilltree:${p.skillId}`));
  }

  /** Open a skill's pane (a treeless or unknown skill is a no-op). Already
   *  open and shelved behind a book-mate → it comes forward. */
  openSkillTree(skillId: string, seatId?: string): void {
    const seat = this.couchSeatFor(seatId);
    const inst = seat.meta.knownSkills.get(skillId);
    if (!inst?.def.tree || this.getWorld().memorySecondaryRefusal(skillId)) return;
    if (this.getWorld().clearSkillTreeFirstOpenGlow(skillId)) {
      this.refreshInventory();
    }
    this.skillTreePaneFor(skillId);
    this.inventoryPages.request(`skilltree:${skillId}`, seat.id, 'show');
  }

  /** Dismiss one skill-tree page, or all currently visible skill-tree pages. */
  closeSkillTree(skillId?: string): void {
    this.closeChoicePopup();
    const panes = skillId ? [this.skillTreePanes.get(skillId)].filter((p): p is SkillTreePane => !!p) : this.openSkillTreePanes();
    for (const pane of panes) {
      this.inventoryPages.close(`skilltree:${pane.skillId}`);
    }
  }

  /** Present existing content as a tree link only when its tree is accessible. */
  private skillTreeLinkHtml(inst: SkillInstance, content: string, classes = ''): string {
    if (!inst.def.tree || inst.level < inst.def.tree.level || this.getWorld().memorySecondaryRefusal(inst.def.id)) {
      return `<span class="${classes}">${content}</span>`;
    }
    return `<button type="button" class="skill-tree-link ${classes}" data-drag-pass data-treeopen="${inst.def.id}"
      aria-label="${esc(`Open ${skillInstanceName(inst)} art tree`)}">${content}</button>`;
  }

  private empowermentBudgetHtml(inst: SkillInstance): string {
    const b = treePointBudget(inst);
    return empowermentRank(inst) ? '<span style="color:#e8b878">Ability: ' + b.abilityFree + ' free · '
      + 'Empowerment: ' + b.passiveFree + '/' + b.passive + ' free (passive only)</span>' : '';
  }

  /** One hoverable segment per earned point, in allocation order. Partial
   *  fill shows level progress; the number below each tick is its unlock. */
  private treeLevelBarHtml(inst: SkillInstance, width = 110): string {
    const segments = SKILL_LEVEL_BANDS.map((level, point) => {
      const start = SKILL_LEVEL_BANDS[point - 1] ?? 0;
      const fill = Math.max(0, Math.min(100, (inst.level - start) / (level - start) * 100));
      const allocated = !!treeAbilityNodes(inst)[point];
      return `<span class="tree-point${allocated ? ' allocated' : inst.level >= level ? ' earned' : ''}"
        data-tip="tree-point" data-skill-id="${inst.def.id}" data-point="${point}">
        <span class="tree-point-track"><span style="width:${fill}%;background:${inst.def.color}"></span></span>
        <span class="tree-point-level">${level}</span>
      </span>`;
    }).join('');
    return `<span class="tree-points" style="width:${width}px;grid-template-columns:repeat(${SKILL_LEVEL_BANDS.length},1fr)">${segments}</span>`;
  }

  private skillTreePointTooltip(skillId: string, point: number, seat: Seat, extended?: boolean): TooltipContent | null {
    const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
    const level = SKILL_LEVEL_BANDS[point];
    if (!inst || level === undefined) return null;
    const nodeId = treeAbilityNodes(inst)[point];
    if (nodeId) {
      const tip = this.skillTreeNodeTooltip(skillId, nodeId, seat, extended);
      if (!tip) return null;
      const rank = treeSpentCount(inst.treeNodes, nodeId); // includes empowerment-funded ranks
      const ranks = treeInstanceNodeRanks(inst, nodeId);
      return { ...tip, meta: `Point ${point + 1} · unlocked at Lv ${level} · allocated${ranks > 1 ? ` · rank ${rank}/${ranks}` : ''}` };
    }
    return {
      title: `${skillInstanceName(inst)} · Tree point ${point + 1}`,
      description: this.getWorld().memorySecondaryRefusal(skillId)
        ?? (inst.level >= level ? 'An Ability point is ready. Open the tree to choose an upgrade.'
          : `Unlocks at art level ${level}.`),
      meta: inst.level >= level ? `Unlocked at Lv ${level} · unallocated` : `Current art level: ${inst.level}`,
    };
  }

  /** Re-render one skill's pane, or every open pane (the drawer's beat). */
  refreshSkillTree(skillId?: string): void {
    this.closeChoicePopup();
    const panes = this.openSkillTreePanes().filter(p => !skillId || p.skillId === skillId);
    for (const pane of panes) this.renderSkillTreePane(pane);
    if (panes.length) this.folioStrip.invalidate();
  }

  private renderSkillTreePane(pane: SkillTreePane): void {
    const world = this.getWorld();
    const seat = this.panelSeat(pane.el);
    const inst = seat.meta.knownSkills.get(pane.skillId);
    const graph = inst ? treeGraph(inst.def) : undefined;
    if (!inst || !graph || world.memorySecondaryRefusal(pane.skillId)) { this.closeSkillTree(pane.skillId); return; }
    const def = inst.def;
    const tree = def.tree!;
    const open = inst.level >= tree.level;
    const spent = inst.treeNodes ?? [];
    const budget = treePointBudget(inst).total;
    const free = Math.max(0, budget - spent.length);
    const discipline = world.memorySecondaryRefusal(def.id) ?? world.swapRefusal(seat, 'socket');
    const committed = treeSpentBranch(inst);
    const sealed = treeSealedSet(def, spent);
    const limbs = treeLimbs(def);
    const R = TREE_LAYOUT_CFG.radius;
    pane.box = graph.box;

    // Node state through THE ONE SPEND PREDICATE (+ the field discipline).
    type NodeState = 'spent' | 'open' | 'sealed' | 'locked';
    const stateOf = (id: string): { state: NodeState; have: number; ranks: number } => {
      const have = treeSpentCount(spent, id);
      const ranks = treeInstanceNodeRanks(inst, id);
      if (have >= ranks) return { state: 'spent', have, ranks: ranks };
      const why = treeNodeRefusal(inst, id) ?? discipline;
      if (why === null) return { state: 'open', have, ranks: ranks };
      return { state: sealed.has(id) ? 'sealed' : 'locked', have, ranks: ranks };
    };

    // EDGES: every link (cross-links included); a root child hangs on a
    // spoke from the root, which is always walked.
    let edges = '';
    for (const id of graph.order) {
      const gn = graph.nodes.get(id)!;
      const to = stateOf(id);
      const ends: (TreeGraphNode | null)[] = gn.links.length
        ? gn.links.map(l => graph.nodes.get(l) ?? null).filter(n => n !== null)
        : [null];
      for (const from of ends) {
        const fromWalked = from ? treeSpentCount(spent, from.id) > 0 : true;
        const lit = fromWalked && to.have > 0;
        const reach = fromWalked && to.state === 'open';
        const stroke = lit ? def.color : reach ? '#8a7a5a' : to.state === 'sealed' ? '#2e2a36' : '#3a3a52';
        edges += `<line class="st-edge" x1="${from ? from.x : 0}" y1="${from ? from.y : 0}" x2="${gn.x}" y2="${gn.y}"
          stroke="${stroke}" stroke-width="${lit ? 3 : 1.5}"${to.state === 'sealed' ? ' stroke-dasharray="4 4"' : ''}/>`;
      }
    }
    // THE ROOT: the skill itself — always walked, dim below the milestone.
    let circles = `<g class="skill-tree-seal" aria-hidden="true" pointer-events="none" stroke="${def.color}" opacity="${open ? 1 : 0.55}">
      <circle r="${R.root + 7}" fill="none" stroke-dasharray="3 5"/>
      <circle r="${R.root}" fill="var(--inv-surface)" stroke-width="3"/>
      <path d="M0 -11 8 0 0 11 -8 0z" fill="${def.color}" stroke="none"/><circle r="3" fill="var(--inv-surface)" stroke="none"/>
      </g><text class="st-label" x="0" y="${R.root + 24}" text-anchor="middle" fill="var(--inv-title)">${esc(skillInstanceName(inst))}</text>`;
    for (const id of graph.order) {
      const gn = graph.nodes.get(id)!;
      const st = stateOf(id);
      const r = R[gn.kind];
      const fill = st.have > 0 ? def.color
        : st.state === 'open' ? '#2a2438'
        : st.state === 'sealed' ? '#1a171f'
        : '#221f2a';
      const stroke = st.state === 'spent' ? '#ffe9a0'
        : st.have > 0 ? '#e6d8ff'
        : st.state === 'open' ? '#d8b86a'
        : st.state === 'sealed' ? '#3a3444'
        : '#4a4a5e';
      const cls = `st-node${st.state === 'open' ? ' available' : ''}${st.have > 0 ? ' allocated' : ''}${st.state === 'sealed' ? ' sealed' : ''}`;
      circles += `<circle class="${cls}" cx="${gn.x}" cy="${gn.y}" r="${r}" fill="${fill}" stroke="${stroke}"
        stroke-width="${gn.kind === 'minor' ? 1.5 : 2.5}"${st.state === 'sealed' ? ' opacity="0.55"' : ''}
        data-node="${id}" data-tip="stnode"/>`;
      if (st.state === 'sealed') {
        // One lock at the actual exclusion. The paper carries its descendants.
        if (spent.some(key => graph.nodes.get(key)?.excludes.has(id))) {
          circles += `<g transform="translate(${gn.x} ${gn.y}) scale(${r / 14})" pointer-events="none" aria-hidden="true">
            <path d="M-5 0V-4a5 5 0 0 1 10 0V0" fill="none" stroke="var(--inv-light)" stroke-width="2.7"/>
            <path d="M-7 -2H7V6L0 9L-7 6Z" fill="var(--inv-light)"/>
            <path d="M0 1V5" stroke="var(--inv-surface)" stroke-width="3" stroke-linecap="round"/>
          </g>`;
        }
      } else if (st.ranks > 1) {
        circles += `<text x="${gn.x}" y="${gn.y + 3}" text-anchor="middle" font-size="8" font-weight="bold"
          fill="${st.have > 0 ? '#0a0a0e' : '#8a8678'}" style="pointer-events:none">${st.have}/${st.ranks}</text>`;
      }
      const labelFill = st.have > 0 ? 'var(--inv-text)' : st.state === 'open' ? '#e8dcc0' : 'var(--inv-muted)';
      // At the rim, read inward so the fitted chart includes the entire name.
      const reach = TREE_LAYOUT_CFG.pad + r + 1;
      const anchor = gn.x <= graph.box.minX + reach ? 'start' : gn.x >= graph.box.minX + graph.box.w - reach ? 'end' : 'middle';
      circles += `<text class="st-label" x="${gn.x}" y="${gn.y + r + 18}" text-anchor="${anchor}" fill="${labelFill}">${esc(gn.node.name)}</text>`;
    }

    const pip = free > 0 && !discipline
      ? `<span style="color:#ffd700" title="${free} tree point${free === 1 ? '' : 's'} waiting — click a lit node">◉ ${free} waiting</span>`
      : '';
    // Reserve the same route line before and after the pick. Shorter names
    // must not pull the entire tree out from under the pointer.
    const status = committed
      ? `<span style="color:${def.color}" title="${esc(committed.description ?? committed.name)}">${esc(committed.name)}</span>`
      : open
        ? `<span style="color:#8a8678">no path chosen${limbs.length > 1 ? ' — the first point into a limb seals its rivals' : ''}</span>`
        : `<span style="color:#6a6478">the path opens at Lv ${tree.level}</span>`;
    const zPct = Math.round(pane.zoom * 100);
    const html = `
      ${this.closeGlyphHtml()}<h2 style="color:${def.color}"><span class="ability-icon-holder tree-skill-icon">${skillIconSvg(def,22)}</span> ${esc(skillInstanceName(inst))}
        <span class="tree-page-kind">Art tree</span>
        <span style="float:right;color:#8a8678;font-size:11px;font-weight:normal;text-transform:none;letter-spacing:0">
          <span class="tree-zoom-grp">
            <button class="tree-zoom" data-stz="out" title="zoom out">−</button>
            <button class="tree-zoom" data-stz="reset" title="reset zoom">${zPct}%</button>
            <button class="tree-zoom" data-stz="in" title="zoom in">＋</button>
          </span></span></h2>
      <div class="tree-point-ledger">
        <span>Lv ${inst.level}</span>${this.treeLevelBarHtml(inst, 140)}
        <span style="color:#8a8678">${spent.length}/${budget} pt${budget === 1 ? '' : 's'}</span>${pip}${this.empowermentBudgetHtml(inst)}
        ${open && limbs.length > 1 ? `<span style="flex-basis:100%">${status}</span>` : status}
      </div>
      <svg viewBox="${this.skillTreeViewBox(pane)}" class="st-svg">${edges}${circles}</svg>
      <div class="tree-navigation-hint">
        ${discipline ? esc(discipline) : open ? 'click a lit node to spend a point · scroll to zoom, drag to pan' : `no points yet — the tree opens at level ${tree.level}`}
      </div>`;

    const rebuilt = this.setPanelHtml(pane.el, html);
    const visible = this.folioDrawn(pane.el);
    this.branchVeil.sync(pane.el, seat.meta, graph, sealed, spent, visible);
    if (visible) this.artsEngraving.drawTree(pane.el, seat, inst);
    if (!rebuilt) return;
    // Clicks: a lit node spends through the ordinary intent; the drawer
    // (when open) re-renders and cascades back into every open pane.
    const stCircles = pane.el.querySelectorAll<SVGCircleElement>('.st-node');
    const stSvg = pane.el.querySelector<SVGSVGElement>('.st-svg');
    if (stSvg) seedTreeProximityCircles(stSvg, '.st-node', stCircles, false);
    stCircles.forEach(el => {
      el.addEventListener('click', () => {
        // Identical markup can be reused when the pane changes owners.
        // Resolve the skill and action permissions for the player clicking now.
        const currentWorld = this.getWorld(), owner = this.panelSeat(pane.el);
        const current = owner.meta.knownSkills.get(pane.skillId);
        // Both explicit nodes and older branch definitions are drawn
        // from this resolved graph. Resolve the click the same way.
        const node = current && treeGraph(current.def)?.nodes.get(el.dataset.node!)?.node;
        if (!current || !node) return;
        const choices = node.over?.summon?.arts;
        const have = treeSpentCount(current.treeNodes, node.id);
        const editable = have > 0 && (choices?.balanceSchools || node.choiceActions?.length);
        const spend = el.classList.contains('available');
        const follow = () => pane.el.querySelector<SVGCircleElement>('.st-node[data-node="' + CSS.escape(node.id) + '"]');
        // A spent node can still own a chooser. Never turn an edit into
        // another purchase, or play a refusal over an ordinary capped node.
        if (!spend && editable) {
          if (currentWorld.memorySecondaryRefusal(pane.skillId) || currentWorld.swapRefusal(owner, 'socket')) return;
        } else {
          if (have >= treeInstanceNodeRanks(current, node.id)) return;
          const block = currentWorld.treePickBlock(owner, current, node.id);
          if (block) {
            if (spend && block.reason !== 'dormant') this.refreshSkillTree(pane.skillId);
            if (block.reason === 'fork' || block.reason === 'sealed') this.branchVeil.close(pane.el, node.id);
            this.branchMotion.show(pane.el, follow, current, node.id, block, () =>
              this.getWorld() === currentWorld && this.panelSeat(pane.el) === owner && this.folioDrawn(pane.el) &&
              owner.meta.knownSkills.get(pane.skillId) === current);
            return;
          }
          if (!spend) { this.refreshSkillTree(pane.skillId); return; }
        }
        this.branchMotion.stop();
        const prior = currentWorld.lastOath?.get(owner);
        if (el.classList.contains('available')) currentWorld.requestMeta({ t: 'pickTreeNode', skillId: pane.skillId, nodeId: node.id });
        if (this.inventoryOpen) this.refreshInventory(); else this.refreshSkillTree(pane.skillId);
        const cue = currentWorld.lastOath?.get(owner);
        if (cue?.kind === 'tree' && cue !== prior && cue.skill === pane.skillId && cue.node === node.id) {
          const circle = follow();
          if (circle) this.oathMotion.show(cue, pane.el, circle.getBoundingClientRect(), () =>
            this.getWorld() === currentWorld && this.panelSeat(pane.el) === owner && this.folioDrawn(pane.el) &&
            currentWorld.lastOath.get(owner) === cue, follow);
        }
        if (choices?.balanceSchools && choices.schools?.length || node.choiceActions?.length) {
          const anchor = pane.el.querySelector<SVGCircleElement>('[data-node="' + node.id + '"]');
          if (anchor) this.openSkillNodeChoicePopup(current, node, anchor, pane);
        }
      });
    });
    this.wireSkillTreeControls(pane);
  }

  /** Allocated-node choices and actions share the passive tree's anchored picker. */
  private openSkillNodeChoicePopup(inst: SkillInstance, node: import('../engine/skills').SkillTreeNode, el: SVGCircleElement, pane: SkillTreePane): void {
    this.closeChoicePopup();
    if (!inst.treeNodes?.includes(node.id)) return;
    const spec = node.over?.summon?.arts, schools = spec?.balanceSchools ? spec.schools ?? [] : [];
    const selected = new Set(inst.summonSchools?.length ? inst.summonSchools : schools.map(s => s.id));
    const actions = node.choiceActions ?? [], seat = this.panelSeat(pane.el);
    // The popup is outside the panel DOM; carry its owner's action context explicitly.
    const send = (action: import('../net/intent').MetaAction): void => {
      const world = this.getWorld(), previous = world.uiActionSeatId;
      world.uiActionSeatId = seat.id;
      try { world.requestMeta(action); } finally { world.uiActionSeatId = previous; }
    };
    const frameActive = seat.actor.summonToggles.has(inst.def.id) || !!seat.actor.remoteFrames?.[inst.def.id];
    const pop = document.createElement('div'); pop.className = 'choice-popup'; pop.setAttribute('role', 'dialog');
    const label = spec?.choicesLabel ?? node.name;
    pop.setAttribute('aria-label', label);
    pop.innerHTML = '<div class="choice-head">' + esc(label) + (schools.length ? '<span class="choice-count">Choose one or more. Each change immediately dismisses this art’s current minions.</span>' : '') + '</div>'
      + schools.map(s => '<button class="choice-opt" data-st-school="' + s.id + '"><span class="opt-name">' + esc(s.name) + '</span></button>').join('')
      + actions.map(a => '<button class="choice-opt" data-st-action="' + a.action + '"' + (a.action === 'dismissFrame' && !frameActive ? ' disabled' : '') + '><span class="opt-name">' + esc(a.label) + '</span><span class="opt-desc">' + esc(a.description ?? '') + '</span></button>').join('')
      + '<button class="choice-opt" data-school-close>Close</button>';
    pop.querySelectorAll<HTMLButtonElement>('[data-st-school]').forEach(b => {
      const id = b.dataset.stSchool!, on = selected.has(id);
      b.setAttribute('aria-pressed', String(on)); b.classList.toggle('chosen', on);
      b.disabled = on && selected.size === 1;
      if (b.disabled) b.title = 'Keep at least one element selected.';
      b.addEventListener('click', () => {
        const next = new Set(selected); if (next.has(id)) next.delete(id); else next.add(id);
        if (!next.size) return;
        send({ t: 'setSummonSchools', skillId: inst.def.id, schools: [...next] });
        if (this.inventoryOpen) this.refreshInventory(); else this.refreshSkillTree(pane.skillId);
        // Re-read the applied choice after validation; keep multi-selection convenient.
        const current = this.panelSeat(pane.el).meta.knownSkills.get(inst.def.id);
        const anchor = pane.el.querySelector<SVGCircleElement>('[data-node="' + node.id + '"]');
        if (current && anchor) {
          this.openSkillNodeChoicePopup(current, node, anchor, pane);
          this.choicePopup?.querySelector<HTMLButtonElement>('[data-st-school="' + id + '"]:not(:disabled)')?.focus();
        }
      });
    });
    pop.querySelectorAll<HTMLButtonElement>('[data-st-action]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.stAction === 'dismissFrame') send({ t: 'dismissFrame', skillId: inst.def.id });
      this.closeChoicePopup();
      if (this.inventoryOpen) this.refreshInventory(); else this.refreshSkillTree(pane.skillId);
    }));
    pop.querySelector('[data-school-close]')!.addEventListener('click', () => this.closeChoicePopup());
    pop.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.closeChoicePopup(); } });
    document.body.appendChild(pop);
    syncInspectHost(pop);
    const r = el.getBoundingClientRect(), p = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(window.innerWidth - p.width - 8, r.left + r.width / 2 - p.width / 2)) + 'px';
    pop.style.top = Math.max(8, Math.min(window.innerHeight - p.height - 8, r.top - p.height - 10)) + 'px';
    this.choicePopup = pop;
    const dismiss = (event: PointerEvent) => { if (this.choicePopup === pop && !pop.contains(event.target as Node)) this.closeChoicePopup(); };
    setTimeout(() => { if (this.choicePopup === pop) { window.addEventListener('pointerdown', dismiss, true); this.choicePopupDismiss = dismiss; } }, 0);
    pop.querySelector<HTMLButtonElement>('.choice-opt:not(:disabled)')?.focus();
  }

  /** A pane's viewBox from its graph's fitted box + its live zoom/pan,
   *  pan-clamped so the window can't slide off the tree (mirrors
   *  treeViewBox; shallower zoom — the trees are small). */
  private skillTreeViewBox(pane: SkillTreePane): string {
    const b = pane.box;
    const z = clamp(pane.zoom, 1, 4);
    pane.zoom = z;
    const vw = b.w / z, vh = b.h / z;
    const maxPanX = Math.max(0, (b.w - vw) / 2), maxPanY = Math.max(0, (b.h - vh) / 2);
    const px = clamp(pane.pan.x, -maxPanX, maxPanX);
    const py = clamp(pane.pan.y, -maxPanY, maxPanY);
    pane.pan.x = px; pane.pan.y = py;
    const cx = b.minX + b.w / 2 + px, cy = b.minY + b.h / 2 + py;
    return `${(cx - vw / 2).toFixed(1)} ${(cy - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
  }

  /** Zoom buttons + wheel-zoom + drag-pan on a pane's freshly rendered SVG
   *  (mirrors wireTreeControls; gesture rules live in attachPanZoom). THE
   *  REACH rides the helper's real-click hook. */
  private wireSkillTreeControls(pane: SkillTreePane): void {
    const svg = pane.el.querySelector<SVGSVGElement>('.st-svg');
    if (!svg) return;
    const apply = (): void => {
      this.closeChoicePopup();
      svg.setAttribute('viewBox', this.skillTreeViewBox(pane));
      const lbl = pane.el.querySelector<HTMLElement>('[data-stz="reset"]');
      if (lbl) lbl.textContent = `${Math.round(pane.zoom * 100)}%`;
    };
    pane.el.querySelectorAll<HTMLButtonElement>('.tree-zoom').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tz = btn.dataset.stz;
        if (tz === 'in') pane.zoom = clampZoom(pane.zoom * PANZOOM_DEFAULTS.buttonFactor);
        else if (tz === 'out') pane.zoom = clampZoom(pane.zoom / PANZOOM_DEFAULTS.buttonFactor);
        else { pane.zoom = 1; pane.pan = { x: 0, y: 0 }; }
        apply();
      });
    });
    attachPanZoom(svg, {
      getZoom: () => pane.zoom,
      setZoom: (z) => { pane.zoom = z; },
      panBy: (dx, dy) => { pane.pan.x += dx; pane.pan.y += dy; },
      box: () => pane.box,
      apply,
      preserveCursor: true,
      onClick: (e) => {
        // THE REACH: the same leeway the passive tree gives.
        const el = this.reachNode(svg, '.st-node', e);
        el?.dispatchEvent(new MouseEvent('click', { bubbles: false }));
      },
    });
  }

  /** Tooltip for a skill-tree node — the shared styled box, built from LIVE
   *  state on each hover: the payload in words (overrides, mods, graft),
   *  the node's standing through THE ONE SPEND PREDICATE, what it seals. */
  private skillTreeNodeTooltip(skillId: string, nodeId: string, owner?: Seat, extended?: boolean): TooltipContent | null {
    const pane = this.skillTreePanes.get(skillId);
    const seat = owner ?? (pane ? this.panelSeat(pane.el) : undefined);
    if (!seat) return null;
    const inst = seat.meta.knownSkills.get(skillId) ?? seat.grantedInsts?.get(skillId);
    const graph = inst ? treeGraph(inst.def) : undefined;
    const gn = graph?.nodes.get(nodeId);
    if (!inst || !graph || !gn) return null;
    const node = gn.node;
    const ranks = treeInstanceNodeRanks(inst, nodeId);
    const have = treeSpentCount(inst.treeNodes, nodeId);
    const lines: string[] = [];
    const over = node.over;
    const printedMods = [
      ...(node.mods ?? []),
      ...(over?.aura?.selfMods ?? []),
      ...(over?.aura?.allyMods ?? []),
      ...(over?.aura?.enemyMods ?? []),
      ...(node.buffs ?? []).flatMap(b => b.mods ?? []),
    ];
    const printedModTopics = new Set(modifierTopics(printedMods));
    const nodeTopics = skillTreeNodeTopics(inst.def, inst, node);
    if (empowermentPassive(inst.def, nodeId)) lines.push('Accepts passive-only empowerment points; each adds rank capacity.');
    const matchedInDesc = new Set<string>();
    if (node.description) lines.push(mechanicProse(node.description, nodeTopics, matchedInDesc));
    const extraNodeTopics = nodeTopics.filter(k => !matchedInDesc.has(k) && !printedModTopics.has(k));
    const summonTree = over?.summon;
    if (have && summonTree?.arts?.balanceSchools) {
      const selected = summonTree.arts.schools?.filter(s => !inst.summonSchools?.length || inst.summonSchools.includes(s.id));
      if (selected?.length) lines.push('Selected: ' + selected.map(s => esc(s.name)).join(', ') + '. Click to change.');
    }
    if (have && node.choiceActions?.length) lines.push('Click for ' + node.choiceActions.map(a => esc(a.label)).join(', ') + '.');
    if (summonTree?.count !== undefined) lines.push(`${summonTree.count} summoned per birth`);
    if (summonTree?.maxActive !== undefined) lines.push(`base active cap ${summonTree.maxActive}`);
    if (summonTree?.duration !== undefined) lines.push(summonTree.duration ? `base lifespan ${summonTree.duration}s` : 'no lifespan limit');
    if (summonTree?.replenish) lines.push(`replenishes every ${summonTree.replenish.interval}s; ${summonTree.replenish.toggle ? 'toggle future births on/off; existing bodies remain' : 'replaces casting'}`);
    const pct = (v: number): string => `${Math.round(v * 100)}%`;
    if (over?.arcDeg !== undefined) lines.push(`arc ${over.arcDeg}°`);
    if (over?.spreadDeg !== undefined) lines.push(`spread ${over.spreadDeg}°`);
    if (over?.channel?.ramp) lines.push(`held damage ramps +${pct(over.channel.ramp.per)}/s to +${pct(over.channel.ramp.max)}`);
    if (over?.channel?.rampMove) lines.push(`held stride frees +${pct(over.channel.rampMove.per)}/s to +${pct(over.channel.rampMove.max)}`);
    for (const mo of node.mods ?? []) lines.push(modifierHtml(mo));
    // TreeAuraPatch affects recipients inside the field, not the casting stat sheet.
    for (const mo of over?.aura?.selfMods ?? []) lines.push('While your aura is active: ' + modifierHtml(mo));
    for (const mo of over?.aura?.allyMods ?? []) lines.push('Allies in aura: ' + modifierHtml(mo));
    for (const mo of over?.aura?.enemyMods ?? []) lines.push('Enemies in aura: ' + modifierHtml(mo));
    for (const patch of node.buffs ?? []) {
      for (const mo of patch.mods ?? []) lines.push('While blessed: ' + modifierHtml(mo));
    }
    if (node.graft) {
      const s = SUPPORTS[node.graft.support];
      lines.push(`inscribes ${s ? inspectionLink(supportReferenceKey(s.id), s.name) : esc(node.graft.support)} L${node.graft.level ?? 1} — slot-free`);
      if (s) lines.push(supportDescription(s));
    }
    const triggerMods = [...(node.mods ?? []), ...(node.graft ? SUPPORTS[node.graft.support]?.mods ?? [] : [])];
    const triggerRefs = modTriggerReferences(triggerMods);
    const triggerKeys = triggerRefs.map(r => r.key);
    if (extended && triggerRefs.length) {
      for (const r of triggerRefs) lines.push(`<span style="color:#c9c1b1"><strong>${inspectionLink(r.key,r.name)}</strong> — ${esc(r.text)}</span>`);
    }
    const remainingTopics = extended ? extraNodeTopics.filter(k => !triggerKeys.includes(k))
      : [...extraNodeTopics, ...triggerKeys.filter(k => !printedModTopics.has(k) && !matchedInDesc.has(k))];
    if (remainingTopics.length) lines.push(`<div class="tt-meta tt-inspect-only">${tooltipLinks(remainingTopics)}</div>`);
    if (ranks > 1) lines.push(`<span style="color:#8a8678">${ranks} ranks — each point applies the payload again</span>`);
    const limb = treeLimbOfNode(inst.def, nodeId);
    const isLimbRoot = limb ? graph.limbRoots.get(limb.id) === nodeId : false;
    const kindLabel = gn.kind === 'keystone' ? 'capstone'
      : gn.kind === 'major' ? (isLimbRoot ? 'identity' : 'major')
      : 'node';
    let meta: string;
    if (have >= ranks) {
      meta = ranks > 1 ? `walked — ${have}/${ranks} ranks` : 'walked';
    } else {
      const why = this.getWorld().memorySecondaryRefusal(skillId) ?? treeNodeRefusal(inst, nodeId) ?? this.getWorld().swapRefusal(seat, 'socket');
      meta = why ? esc(why)
        : have > 0 ? `${have}/${ranks} ranks — click to deepen`
        : ranks > 1 ? `click to spend a point (${ranks} ranks)` : 'click to spend a point';
    }
    if (gn.excludes.size) {
      meta += `<br><span style="color:#a08a6a">seals: ${[...gn.excludes].map(e => esc(graph.nodes.get(e)?.node.name ?? e)).join(', ')}</span>`;
    }
    if (gn.links.length > 1) {
      meta += `<br><span style="color:#8a8678">after any of: ${gn.links.map(l => esc(graph.nodes.get(l)?.node.name ?? l)).join(', ')}</span>`;
    }
    return {
      title: `${esc(node.name)}${limb && limb.name !== node.name ? ` · ${esc(limb.name)}` : ''}`,
      description: lines.join('<br>'),
      meta: `${kindLabel} — ${meta}`,
    };
  }

  // -------------------------------------------------------------- world map

  toggleMap(seatId = this.getWorld().localSeat.id): void {
    // The map's page id follows the tab it would open on (the journal is
    // its own menu row) — THE PANEL SEAL reads the same ids the tray does.
    if (!this.mapOpen && this.pageSealed(this.mapTab === 'quests' ? 'journal' : 'map', this.getWorld().localSeat)) return;
    if (this.inventoryPages.isIndependent('passives', seatId)) {
      this.closeTree();
      if (this.mapOpen) return;
    }
    this.mapOpen = !this.mapOpen;
    this.worldMap.classList.toggle('hidden', !this.mapOpen);
    // The hover/pin selection is per-viewing — start each open on the current zone.
    this.hoveredZone = null;
    this.pinnedZone = null;
    // Open on the dimension you STAND IN (standing in hell, see hell) — tabs
    // still flip freely once open; only the opening snaps.
    if (this.mapOpen) this.mapDimension = this.getWorld().zone.dimension ?? 'surface';
    if (this.mapOpen) this.refreshMap();
  }

  // ------------------------------------------------------------- caravan menu

  /** Open the Caravan band-travel menu (called from main.ts on the dwell callback).
   *  Seat-owned like the station panels: the seat that lingered owns the dialog, so
   *  it docks to that seat's flank and THE ACTION LATCH routes its band pick to that
   *  seat's `caravanTo`. No id (solo, and every pre-couch call site) = the hero's. */
  showCaravan(seatId?: string): void {
    // No hideAll() swap: a dialog already up keeps the screen and this one
    // binds beside it as a tab (THE FOLIO, ui/folio.ts).
    this.ownPanel(this.caravanMenu, this.couchSeatFor(seatId));
    this.caravanOpen = true;
    this.caravanMenu.classList.remove('hidden');
    this.refreshCaravan();
    this.folio.adopt('caravan');
  }

  closeCaravan(): void {
    this.caravanOpen = false;
    this.caravanMenu.classList.add('hidden');
    // Re-arm is automatic: the Caravan dwell is a consumed latch — it won't re-fire
    // until the player moves away and breaks the dwell.
  }

  /** The SAIL menu (a port's dock dwell): discovered ports + chart-a-course. */
  showSail(): void {
    // No hideAll() swap: a dialog already up keeps the screen and this one
    // binds beside it as a tab (THE FOLIO, ui/folio.ts).
    this.sailOpen = true;
    this.sailMenu.classList.remove('hidden');
    this.refreshSail();
    this.folio.adopt('sail');
  }

  closeSail(): void {
    this.sailOpen = false;
    this.sailMenu.classList.add('hidden');
  }

  refreshSail(): void {
    if (!this.sailOpen) return;
    const world = this.getWorld();
    const ports = world.sailMenuPorts();
    // Grouped by WATER (the sea fabric): this sea's harbors first under its
    // own name, farther shores after — the harbor thinks in seas now.
    let lastSea: string | null | undefined;
    const rows = ports.length
      ? ports.map(p => {
        const head = p.seaName !== lastSea
          ? `<h3 style="margin:10px 0 2px 0">${esc(p.seaName ?? 'far waters')}</h3>` : '';
        lastSea = p.seaName;
        const tier = p.tier === 'haven' ? ' <span class="tags">· haven</span>' : '';
        // The harborhold's standing rides the row (the def is the truth):
        // sailing to a besieged or burned port lands at the pier as ever —
        // the tag just tells you what waits past the breakers.
        const hz = world.zoneMap[p.id]?.harborhold;
        const holdTag = hz?.state === 'besieged' ? ' <span class="tags" style="color:#e85050">· besieged</span>'
          : hz?.state === 'fallen' ? ' <span class="tags" style="color:#e8a050">· burned</span>' : '';
        return `${head}<div class="skill-entry">
          <div class="name">${esc(p.name)}${tier}${holdTag}${p.sailed ? ' <span class="tags">· route charted</span>' : ''}</div>
          <div class="desc">A harbor of level ${p.level}.</div>
          <div class="bind-btns"><button data-sail-port="${esc(p.id)}">Sail</button></div>
        </div>`;
      }).join('')
      : `<div class="skill-entry"><div class="desc">No other harbors known on any water; set out and sight one.</div></div>`;
    // THE HEARSAY (world.harborHearsay — the omen fabric's far rumors): each
    // row is sailor's talk about something seated out in unknown country,
    // with a CHART for sale that surveys the seat onto the map. Reading is
    // free; knowing where costs.
    const hearsay = world.harborHearsay();
    const hearsayRows = hearsay.length
      ? `<h3 style="margin:12px 0 4px 0">Hearsay at the dock</h3>` + hearsay.map(h => `<div class="skill-entry">
          <div class="desc" style="font-style:italic">“${esc(h.line)}”</div>
          ${h.canChart ? `<div class="bind-btns"><button data-sail-hearsay="${esc(h.id)}"${world.mortalValueOf() < h.price ? ` aria-disabled="true" style="opacity:.62" title="Essence carried ${world.mortalValueOf()} / ${h.price}"` : ''}>Buy chart · ${h.price}</button></div>` : ''}
        </div>`).join('')
      : '';
    const hereSea = world.seaNameOf(world.zone);
    const hereTier = world.zone.portTier === 'haven' ? 'the haven of ' : '';
    this.sailMenu.innerHTML = `${this.closeGlyphHtml()}<h2>The Harbor${hereSea ? ` — ${esc(hereTier + hereSea)}` : ''}</h2>`
      + `<div class="desc" style="margin:-4px 0 10px 0;font-style:italic">"Every water keeps its harbors, friend, and its harbors keep its secrets."</div>`
      + rows
      + `<div class="skill-entry"><div class="name">Chart a course</div>`
      + `<div class="desc">Sail blind for the far shore of this water.</div>`
      + `<div class="bind-btns"><button data-sail-chart>Set sail</button></div></div>`
      + hearsayRows
      + `<div class="bind-btns panel-foot"><button data-sail-close>Close</button></div>`;
    this.sailMenu.querySelectorAll<HTMLButtonElement>('button[data-sail-port],button[data-sail-chart],button[data-sail-hearsay]').forEach(btn => {
      btn.addEventListener('click', () => {
        const { sailHearsay, sailPort } = btn.dataset;
        const prior = world.lastQuay?.get(world.localSeat), contact = btn.getBoundingClientRect();
        if (sailHearsay) {
          // A visibly unavailable chart may explain its price but never
          // silently spend a newly replenished wallet on this press.
          if (btn.getAttribute('aria-disabled') === 'true') {
            if (!world.previewChartShortfall(sailHearsay)) { this.refreshSail(); return; }
          } else world.requestMeta({ t: 'harborChart', omen: sailHearsay });
        }
        else if (sailPort) world.sailTo(sailPort);
        else world.chartCourse();
        const cue = world.lastQuay?.get(world.localSeat);
        // The harbor is a station. A failed crossing leaves the chart
        // visible, so the pointer toward the actual pier has a home.
        if (!sailHearsay && (!cue || cue === prior)) { this.closeSail(); return; }
        if (sailHearsay && cue?.kind === 'short' && cue !== prior) {
          btn.setAttribute('aria-disabled', 'true');
          btn.style.opacity = '.62';
          btn.title = 'Essence carried ' + cue.carried + ' / ' + cue.price;
          this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)
            && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue, btn);
          return;
        }
        if (sailHearsay) this.refreshSail();
        if (cue && cue !== prior) {
          // Keep the original contact even when the paid rumor disappears.
          this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)
            && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue);
        }
      });
    });
    this.sailMenu.querySelector<HTMLButtonElement>('button[data-sail-close]')?.addEventListener('click', () => this.closeSail());
  }

  // ------------------------------------------------------- the bounty board

  /** Open THE BOUNTY BOARD's postings panel (the board's dwell asked —
   *  docs/design/bounty-board.md M0). Couch-routed like every station. */
  showBounties(seatId?: string, boardId?: string): void {
    const world = this.getWorld(), seat = this.couchSeatFor(seatId);
    const board = boardId ?? world.bountyDwellBoardId;
    // A dwell queued before a pause or a zone change must not open a remote board.
    if (!world.nearBountyBoard(seat, board)) return;
    if (this.bountiesOpen && (this.panelSeat(this.bountyMenu).id !== seat.id || this.bountyBoardId !== board)) {
      this.closeBounties();
      this.folio.sync(); // release the old owner's book before rebinding
    }
    // Join the active book quietly, including drawers docked beside inventory.
    this.ownPanel(this.bountyMenu, seat);
    this.bountiesOpen = true;
    this.bountyBoardId = board;
    this.bountyPendingTake = null; // a fresh open owes no earlier reach
    this.bountyMenu.classList.remove('hidden');
    this.refreshBounties();
    // The live ticker: countdown in place; full repaint when the slate or a
    // hand's state turns (the vendor counter's ticker idiom).
    if (this.bountyTicker === null) {
      this.bountyTicker = window.setInterval(() => {
        if (!this.bountiesOpen || this.bountyGestureActive || this.bountyMenu.classList.contains(FOLIO_SHELVED_CLASS) || document.hidden) return;
        const v = this.getWorld().bountyBoardView(this.bountyBoardId);
        const fp = this.bountyViewFingerprint(v); // bounty approach locks and reward/level copy can change without new ids
        if (fp !== this.bountyFingerprint) { this.refreshBounties(); return; }
        const el = this.bountyMenu.querySelector<HTMLElement>('[data-bounty-countdown]');
        if (el) el.textContent = fmtRestock(v.countdown);
      }, 500);
    }
    this.folio.adopt('bounties');
    // A dwell can turn work in before its counter is visible.
    const cue = world.lastSlate?.get(seat);
    if (cue?.receipt && cue.receipt === world.bountyReceipt && cue.boardId === board && world.time - cue.receipt.at < 2) {
      this.slateMotion.show(cue, this.bountyMenu, null, () =>
        this.bountiesOpen && this.bountyBoardId === board && this.folioDrawn(this.bountyMenu)
        && this.getWorld() === world && this.panelSeat(this.bountyMenu) === seat
        && world.bountyReceipt === cue.receipt && world.lastSlate.get(seat) === cue);
    }
  }

  private bountyViewFingerprint(v: ReturnType<World['bountyBoardView']>): string {
    const r = v.receipt ? {
      at: v.receipt.at, boardId: v.receipt.boardId, title: v.receipt.title, failed: v.receipt.failed,
      passivePoints: v.receipt.passivePoints, xp: v.receipt.xp, essence: v.receipt.essence,
      items: v.receipt.items.map(i => [i.uid, i.delivery]),
    } : null;
    const rw = v.rewards.map(x => [x.uid, x.group?.id ?? '', x.group?.remaining ?? 0]);
    return JSON.stringify([v.offers, v.hands, rw, r]);
  }

  closeBounties(): void {
    this.slateMotion.stop();
    this.bountySession++;
    this.bountiesOpen = false;
    this.bountyPendingTake = null;
    this.bountyGestureActive = false;
    this.flushBountyPoses();
    if (this.bountyBoardResizeObs) {
      this.bountyBoardResizeObs.disconnect();
      this.bountyBoardResizeObs = null;
    }
    this.bountyMenu.classList.add('hidden');
    if (this.bountyTicker !== null) { window.clearInterval(this.bountyTicker); this.bountyTicker = null; }
  }

  private ensureBountyPosesLoaded(): void {
    if (this.bountyPosesLoaded) return;
    this.bountyPosesLoaded = true;
    try {
      const raw = window.localStorage?.getItem(storageKey('hollow_wake_bounty_poses_v1'));
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, { nx: number; ny: number; rot: number; z: number }>;
      if (!parsed || typeof parsed !== 'object') return;
      for (const [k, v] of Object.entries(parsed)) {
        if (v && Number.isFinite(v.nx) && Number.isFinite(v.ny) && Number.isFinite(v.rot) && Number.isFinite(v.z)) {
          this.bountyNotePoses.set(k, {
            nx: Math.max(0, Math.min(1, v.nx)),
            ny: Math.max(0, Math.min(1, v.ny)),
            rot: Math.max(-25, Math.min(25, v.rot)),
            z: Math.floor(v.z),
          });
          if (v.z >= 1000) this.bountyPinnedZ = Math.max(this.bountyPinnedZ, Math.floor(v.z) + 1);
          else this.bountyUnpinnedZ = Math.max(this.bountyUnpinnedZ, Math.floor(v.z) + 1);
        }
      }
    } catch { /* ignore storage quota or private mode */ }
  }

  private flushBountyPoses(): void {
    if (this.bountyPersistTimer) {
      window.clearTimeout(this.bountyPersistTimer);
      this.bountyPersistTimer = 0;
    }
    if (!this.bountyPosesDirty) return;
    this.bountyPosesDirty = false;
    try {
      const entries = [...this.bountyNotePoses.entries()].slice(-64);
      if (this.bountyNotePoses.size > 64) {
        this.bountyNotePoses = new Map(entries);
      }
      window.localStorage?.setItem(storageKey('hollow_wake_bounty_poses_v1'), JSON.stringify(Object.fromEntries(entries)));
    } catch { /* ignore storage errors */ }
  }

  private persistBountyPoses(debounced = false): void {
    this.bountyPosesDirty = true;
    if (!debounced) {
      this.flushBountyPoses();
      return;
    }
    if (this.bountyPersistTimer) return;
    this.bountyPersistTimer = window.setTimeout(() => {
      this.bountyPersistTimer = 0;
      this.flushBountyPoses();
    }, 200);
  }

  private hashBountyPoseSeed(str: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  private ensureOfferPose(
    boardId: string,
    offer: ReturnType<World['bountyBoardView']>['offers'][number],
    idx: number,
    pinnedPoses: readonly { nx: number; ny: number }[],
    existingUnpinned: readonly { nx: number; ny: number }[],
  ): { nx: number; ny: number; rot: number; z: number } {
    this.ensureBountyPosesLoaded();
    const key = `${boardId}:${offer.id}`;
    const existing = this.bountyNotePoses.get(key);
    if (existing) {
      if (offer.locked && existing.z < 1000) {
        existing.z = ++this.bountyPinnedZ;
        this.bountyPosesDirty = true;
      } else if (!offer.locked && existing.z >= 1000) {
        existing.z = ++this.bountyUnpinnedZ;
        if (this.bountyUnpinnedZ >= 980) this.bountyUnpinnedZ = 100;
        this.bountyPosesDirty = true;
      }
      return existing;
    }

    // Seeded pseudo-random stream per posting id for organic, haphazard scatter.
    let s = this.hashBountyPoseSeed(`${this.getWorld().manifest.seed}:${key}`);
    const next01 = (): number => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 0x100000000;
    };

    // Loose messy anchor regions across all quadrants so notes cluster and overlap
    // organically across the whole timber board rather than forming a sterile grid.
    const messyAnchors: readonly [number, number][] = [
      [0.05, 0.07],
      [0.93, 0.11],
      [0.45, 0.30],
      [0.12, 0.86],
      [0.90, 0.82],
      [0.58, 0.64],
      [0.25, 0.48],
    ];
    const [baseX, baseY] = messyAnchors[(idx + (s % 2)) % messyAnchors.length];
    let bestNx = Math.max(0.02, Math.min(0.98, baseX + (next01() - 0.5) * 0.22));
    let bestNy = Math.max(0.02, Math.min(0.98, baseY + (next01() - 0.5) * 0.24));

    if (pinnedPoses.length > 0 && !offer.locked) {
      // Sample candidate positions so newly arriving postings settle into open space
      // away from tacked postings while also spreading across distinct quadrants.
      let bestScore = -Infinity;
      for (let c = 0; c < 12; c++) {
        const cx = c === 0 ? bestNx : 0.03 + next01() * 0.94;
        const cy = c === 0 ? bestNy : 0.03 + next01() * 0.94;
        let minPinDist = Infinity;
        for (const p of pinnedPoses) {
          const dx = cx - p.nx, dy = cy - p.ny;
          minPinDist = Math.min(minPinDist, Math.hypot(dx * 1.1, dy));
        }
        let crowdPenalty = 0;
        for (const u of existingUnpinned) {
          const d = Math.hypot(cx - u.nx, cy - u.ny);
          if (d < 0.42) crowdPenalty += (0.42 - d) * 1.15;
        }
        const score = Math.min(0.62, minPinDist) - crowdPenalty;
        if (score > bestScore) {
          bestScore = score;
          bestNx = cx;
          bestNy = cy;
        }
      }
    }

    // ~62% of postings land noticeably ajar (±3.2°..±8.8°), ~38% land nearly straight (±0.4°..±2.4°).
    const crooked = next01() < 0.62;
    const mag = crooked ? 3.2 + next01() * 5.6 : 0.4 + next01() * 2.0;
    const sign = next01() < 0.5 ? -1 : 1;
    const rot = Math.round(mag * sign * 10) / 10;
    let z: number;
    if (offer.locked) {
      z = ++this.bountyPinnedZ;
    } else {
      z = ++this.bountyUnpinnedZ;
      if (this.bountyUnpinnedZ >= 980) this.bountyUnpinnedZ = 100;
    }
    const pose = { nx: bestNx, ny: bestNy, rot, z };
    this.bountyNotePoses.set(key, pose);
    this.bountyPosesDirty = true;
    return pose;
  }

  private positionBountyScrap(scrap: HTMLElement, bw: number, bh: number): void {
    const padX = 10, padY = 8;
    const nx = Number(scrap.dataset.nx ?? 0.5);
    const ny = Number(scrap.dataset.ny ?? 0.2);
    const rot = Number(scrap.dataset.rot ?? 0);
    const sx = padX + nx * Math.max(0, bw - 204 - padX * 2) + 80;
    const sy = padY + ny * Math.max(0, bh - 185 - padY * 2) + 2;
    scrap.style.left = `${Math.round(sx)}px`;
    scrap.style.top = `${Math.round(sy)}px`;
    scrap.style.transform = `rotate(${rot}deg)`;
  }

  private layoutBountyBoardNotes(): void {
    const board = this.bountyMenu.querySelector<HTMLElement>('.bounty-corkboard');
    if (!board) return;
    // Strict read pass first so writing note/scrap styles never interleaves forced reflows.
    const bw = board.clientWidth || 640;
    const bh = board.clientHeight || 438;
    const padX = 10, padY = 8;
    const scraps = board.querySelectorAll<HTMLElement>('.bounty-torn-scrap');
    const notes = board.querySelectorAll<HTMLElement>('.bounty-note');
    const noteMetrics: {
      note: HTMLElement;
      pose: { nx: number; ny: number; rot: number; z: number };
      nw: number;
      nh: number;
    }[] = [];
    for (let i = 0; i < notes.length; i++) {
      const note = notes[i];
      const id = note.dataset.bountyNoteId;
      if (!id) continue;
      const pose = this.bountyNotePoses.get(`${this.bountyBoardId}:${id}`);
      if (!pose) continue;
      noteMetrics.push({
        note,
        pose,
        nw: note.offsetWidth || 204,
        nh: note.offsetHeight || 184,
      });
    }
    for (let i = 0; i < scraps.length; i++) {
      this.positionBountyScrap(scraps[i], bw, bh);
    }
    for (let i = 0; i < noteMetrics.length; i++) {
      const { note, pose, nw, nh } = noteMetrics[i];
      const rangeX = Math.max(0, bw - nw - padX * 2);
      const rangeY = Math.max(0, bh - nh - padY * 2);
      note.style.left = `${Math.round(padX + pose.nx * rangeX)}px`;
      note.style.top = `${Math.round(padY + pose.ny * rangeY)}px`;
      note.style.zIndex = String(pose.z);
      note.style.setProperty('--note-rot', `${pose.rot}deg`);
    }
  }

  refreshBounties(): void {
    if (!this.bountiesOpen) return;
    const world = this.getWorld();
    const v = world.bountyBoardView(this.bountyBoardId);
    this.bountyFingerprint = this.bountyViewFingerprint(v); // bounty live-copy parity with the ticker
    // THE TEAR-OFF (BOUNTY_BOARD_CFG.counter.closeOnAccept): the reached-for
    // posting now rides IN HAND — the writ is off the slate, the board
    // closes, the reader turns for the road. A take the world refused
    // (hand full, a struck card) leaves the board open on the repainted
    // slate; a card that simply vanished (struck) drops the pending mark.
    if (this.bountyPendingTake !== null) {
      const id = this.bountyPendingTake;
      if (v.hands.some(h => h.id === id)) {
        this.bountyPendingTake = null;
        if (BOUNTY_BOARD_CFG.counter.closeOnAccept) { this.closeBounties(); return; }
      } else if (!v.offers.some(o => o.id === id)) {
        this.bountyPendingTake = null;
      }
    }
    const accent = BOUNTY_BOARD_CFG.accent;
    const cap = QUEST_CATEGORY_CAPS.bounty ?? 1;
    const handFull = v.hands.length >= cap;
    // THE BOARD LESSON (docs/design/bounty-first-writ.md §3 — the board
    // speaks for itself, card 4): live reads only, never latches.
    const lessonTake = world.bountyLessonLive();
    const lessonReturn = !lessonTake && v.hands.length > 0
      && (world.ledger.bounties_accepted ?? 0) + (world.account.ledger.bounties_accepted ?? 0) === 1;

    // JUST SETTLED BANNER (the Receipt): confirms what auto-turn-in just paid
    // (Essence / XP granted immediately + note when rolled items posted below).
    let receiptHtml = '';
    if (v.receipt) {
      const r = v.receipt;
      if (r.failed) {
        receiptHtml = `<div class="bounty-receipt is-failed">
          <div class="bounty-payout-head">
            <div>
              <div class="bounty-payout-kicker">Writ Returned</div>
              <div class="bounty-payout-title">${esc(r.title)}</div>
            </div>
            <button class="bounty-payout-dismiss" data-bounty-receipt-dismiss title="Dismiss">×</button>
          </div>
          <div class="desc" style="margin:0">Returned to the board — no reward owed. Fresh postings await below.</div>
        </div>`;
      } else {
        const isHigh = r.items.some(it => it.rarity === 'unique' || it.rarity === 'legendary');
        const isPassive = !isHigh && (r.passivePoints ?? 0) > 0;
        const currencyChips: string[] = [];
        if (r.passivePoints) {
          currencyChips.push(`<span class="bounty-currency-chip is-passive"><span aria-hidden="true">✧</span> +${r.passivePoints} Passive Point${r.passivePoints === 1 ? '' : 's'}</span>`);
        }
        for (const e of r.essence ?? []) {
          const glyph = ESSENCES[e.id]?.glyph ?? '◆';
          currencyChips.push(`<span class="bounty-currency-chip" style="color:${esc(e.color)}"><span aria-hidden="true">${glyph}</span> +${e.count} ${esc(e.label)}</span>`);
        }
        if (r.xp) {
          currencyChips.push(`<span class="bounty-currency-chip" style="color:#9ad4ff"><span aria-hidden="true">✦</span> +${r.xp} XP</span>`);
        }
        receiptHtml = `<div class="bounty-receipt${isHigh ? ' is-high' : isPassive ? ' is-passive' : ''}">
          <div class="bounty-payout-head"${!currencyChips.length && !r.fallbackNote ? ' style="margin-bottom:0"' : ''}>
            <div>
              <div class="bounty-payout-kicker">✦ Bounty Completed</div>
              <div class="bounty-payout-title">${esc(r.title)}</div>
            </div>
            <button class="bounty-payout-dismiss" data-bounty-receipt-dismiss title="Dismiss">×</button>
          </div>
          ${currencyChips.length ? `<div class="bounty-payout-currencies" style="margin-bottom:0">${currencyChips.join('')}</div>` : ''}
          ${r.fallbackNote ? `<div class="bounty-payout-note">${esc(r.fallbackNote)}</div>` : ''}
        </div>`;
      }
    }

    // RITUAL-STYLE CLAIM SHELF: supports both standalone guaranteed rewards and
    // independent nested "Choose K of N" selection groups (single or multi-pick,
    // plus multiple distinct nests on the same bounty).
    let shelfHtml = '';
    if (v.rewards.length) {
      const shelfHigh = v.rewards.some(it => it.rarity === 'unique' || it.rarity === 'legendary');
      const invHidden = this.inventory.classList.contains('hidden');
      const tileFace = (item: ItemInstance | undefined, size: { w: number; h: number }): string => {
        if (!item) return '';
        if (item.mem) {
          const mk = MEMORY_KINDS[memoryKindOf(item) ?? 'rough'];
          return `<span style="width:22px;height:22px;border-radius:4px;background:${mk.color}22;border:1px solid ${mk.color};display:flex;align-items:center;justify-content:center;font-size:11px;color:${mk.color}">${memoryWisp(mk.color,20,mk.facets)}</span>`
            + `<span class="bounty-shelf-swatch-size" style="color:#e8e0f8;border:1px solid ${mk.color}">${item.mem.length}</span>`;
        }
        if (item.gem) return gemTileFaceHtml(item);
        return `${itemFaceHtml(item.baseId)}${size.w > 1 || size.h > 1 ? `<span class="bounty-shelf-swatch-size">${size.w}×${size.h}</span>` : ''}`;
      };
      const renderItemRow = (it: (typeof v.rewards)[number], idx: number, inChoiceNest: boolean): string => {
        const linesHtml = it.summaryLines.length
          ? `<div class="bounty-reward-item-lines">${it.summaryLines.map(esc).join('<br>')}</div>` : '';
        const borderCol = it.item?.mem
          ? MEMORY_KINDS[memoryKindOf(it.item) ?? 'rough'].color
          : it.item?.gem ? gemTileColorOf(it.item) : it.color;
        return `<div class="bounty-shelf-item is-${esc(it.kind)}" data-bounty-reward-uid="${it.uid}" data-drag="bountyReward:${it.uid}" data-tip="item" data-item-uid="${it.uid}" style="--item-col:${esc(borderCol)};animation-delay:${idx * 45}ms">
          <div class="bounty-shelf-swatch" title="${inChoiceNest ? 'Drag to Inventory or click to choose' : 'Drag to Inventory or click to take'}">${tileFace(it.item, it.size)}</div>
          <div class="bounty-shelf-body">
            <div class="bounty-reward-item-name">${esc(it.name)}</div>
            <div class="bounty-reward-item-sub">${esc(it.subtitle)}</div>
            ${linesHtml}
            ${!inChoiceNest ? `<div class="bounty-shelf-source">From: ${esc(it.sourceTitle)}</div>` : ''}
          </div>
          <div class="bounty-shelf-actions">
            <button data-bounty-take="${it.uid}" title="${inChoiceNest ? 'Choose this reward' : 'Take into Inventory'}">${inChoiceNest ? 'Choose' : 'Take'}</button>
            ${!inChoiceNest ? `<button class="bounty-discard-btn" data-bounty-discard="${it.uid}" title="Discard this reward from the board">Discard</button>` : ''}
          </div>
        </div>`;
      };

      // Preserve posting order while grouping items belonging to the same Choice Nest.
      type ShelfBucket =
        | { kind: 'single'; item: (typeof v.rewards)[number] }
        | { kind: 'group'; groupId: string; group: NonNullable<(typeof v.rewards)[number]['group']>; sourceTitle: string; items: (typeof v.rewards)[number][] };
      const buckets: ShelfBucket[] = [];
      const groupById = new Map<string, Extract<ShelfBucket, { kind: 'group' }>>();
      for (const it of v.rewards) {
        if (!it.group) {
          buckets.push({ kind: 'single', item: it });
        } else {
          let b = groupById.get(it.group.id);
          if (!b) {
            b = { kind: 'group', groupId: it.group.id, group: it.group, sourceTitle: it.sourceTitle, items: [] };
            groupById.set(it.group.id, b);
            buckets.push(b);
          }
          b.items.push(it);
        }
      }

      const hasTakeAllEligible = buckets.some(b => b.kind === 'single' || b.items.length <= b.group.remaining);
      let animIdx = 0;
      const entriesHtml = buckets.map(b => {
        if (b.kind === 'single') return renderItemRow(b.item, animIdx++, false);
        const g = b.group;
        const chosen = Math.max(0, g.totalPick - g.remaining);
        const promptLabel = chosen > 0
          ? `Choose ${g.remaining} more`
          : `Choose ${g.remaining} of ${b.items.length}`;
        const pipsHtml = g.totalPick > 1
          ? `<span class="bounty-choice-pips" aria-label="${chosen} of ${g.totalPick} chosen">${'●'.repeat(chosen)}${'○'.repeat(Math.max(0, g.remaining))}</span>`
          : '';
        const nestHigh = b.items.some(it => it.rarity === 'unique' || it.rarity === 'legendary');
        return `<div class="bounty-choice-nest${nestHigh ? ' is-high' : ''}" data-bounty-choice-group="${esc(b.groupId)}">
          <div class="bounty-choice-head">
            <div class="bounty-choice-meta">
              <span class="bounty-choice-badge">${esc(promptLabel)}${pipsHtml}</span>
              <span class="bounty-shelf-source" style="margin:0">From: ${esc(b.sourceTitle)}</span>
            </div>
            <button class="bounty-discard-btn" style="padding:3px 8px;font-size:11px;line-height:1.25" data-bounty-discard-group="${esc(b.groupId)}" title="Discard remaining options in this choice group">Discard</button>
          </div>
          <div class="bounty-choice-options">
            ${b.items.map(it => renderItemRow(it, animIdx++, true)).join('')}
          </div>
        </div>`;
      }).join('');

      // Count distinct claimable units (1 per standalone item + remaining picks per choice nest)
      const logicalCount = buckets.reduce((n, b) => n + (b.kind === 'single' ? 1 : Math.min(b.group.remaining, b.items.length)), 0);
      shelfHtml = `<div class="bounty-shelf${shelfHigh ? ' is-high' : ''}">
        <div class="bounty-shelf-head" style="margin-bottom:8px">
          <span class="bounty-shelf-title">Unclaimed Rewards (${logicalCount})</span>
          <div class="bind-btns bounty-shelf-btns">
            ${invHidden ? `<button data-bounty-open-inv title="Open Inventory beside the board">${iconSvg('bag')}<span>Inventory</span></button>` : ''}
            ${hasTakeAllEligible ? `<button data-bounty-take-all>Take All</button>` : ''}
          </div>
        </div>
        <div class="bounty-shelf-list">${entriesHtml}</div>
      </div>`;
    }

    // THE TAKEN HAND(s): active contracts (or any hand resolved while panel is open).
    const handsHtml = v.hands.length
      ? `<h3 style="margin:10px 0 4px 0;color:${accent}">${v.hands.some(h => h.state === 'ready') ? 'Ready to Collect' : 'In Hand'}</h3>` + v.hands.map(h => {
        const badgeText = h.state === 'ready' ? 'Complete'
          : h.state === 'failed' ? 'Failed' : 'In Progress';
        const verb = h.state === 'ready' ? 'Collect Reward'
          : h.state === 'failed' ? 'Return Failed Writ' : null;
        return `<div class="bounty-hand-card is-${h.state}">
          <div class="bounty-card-head">
            <span class="bounty-card-title">${esc(h.title)}</span>
            <span class="bounty-badge ${h.state}">${badgeText}</span>
          </div>
          <div class="desc">${esc(h.ask)}</div>
          <div class="desc">${esc(h.route)}</div>
          <div class="bounty-reward-strip" data-lane="${esc(h.payLane)}">Reward: ${esc(h.pay)}</div>
          <div class="bind-btns">
            ${verb ? `<button data-bounty-turnin="${esc(h.id)}"${h.state === 'ready' ? ' class="bounty-claim-btn"' : ''}>${verb}</button>` : ''}
            ${h.state !== 'ready' ? `<button data-bounty-abandon="${esc(h.id)}">Abandon</button>` : ''}
          </div>
        </div>`;
      }).join('')
      : '';
    // THE SLATE: the beat's offers, pay printed (the visible price law).
    // THE POSTING PIN (her adjustment): with any Reserved Postings rung
    // owned, every card wears a pin toggle — a pinned posting holds its
    // seat through fresh deals (beat and turn-in refresh alike).
    const pinCap = world.bountyLockCapacity();
    const pinned = v.offers.filter(o => o.locked).length;
    const boardId = this.bountyBoardId ?? BOUNTY_BOARD_CFG.boardId;

    // Resolve poses for tacked (`locked`) notes first, then scatter unpinned notes around them.
    const pinnedPoses: { nx: number; ny: number }[] = [];
    for (let i = 0; i < v.offers.length; i++) {
      const o = v.offers[i];
      if (!o.locked) continue;
      const pose = this.ensureOfferPose(boardId, o, i, [], []);
      pinnedPoses.push({ nx: pose.nx, ny: pose.ny });
    }
    const unpinnedPoses: { nx: number; ny: number }[] = [];
    for (let i = 0; i < v.offers.length; i++) {
      const o = v.offers[i];
      if (o.locked) continue;
      const pose = this.ensureOfferPose(boardId, o, i, pinnedPoses, unpinnedPoses);
      unpinnedPoses.push({ nx: pose.nx, ny: pose.ny });
    }
    if (this.bountyPosesDirty) this.flushBountyPoses();

    const kickerFor = (o: (typeof v.offers)[number]): string => {
      if (o.payLane === 'passive') return '✧ Starlight Writ';
      if (o.payLane === 'unique') return '✦ Relic Decree';
      if (o.payLane === 'craft') return '⚒ Guild Writ';
      if (o.kind === 'cull') return '☠ Wanted Quarry';
      if (o.kind === 'errand' || o.kind === 'survey' || o.kind === 'trail') return '🧭 Frontier Notice';
      if (o.kind === 'gather') return '❖ Field Harvest';
      if (o.kind === 'answer' || o.kind === 'summons') return '⚑ Urgent Decree';
      if (o.kind === 'passage' || o.kind === 'expedition') return '⛓ Charter';
      return '⚔ Posted Writ';
    };

    const watermarkSvgFor = (o: (typeof v.offers)[number]): string => {
      if (o.payLane === 'passive') {
        return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="24" cy="24" r="16"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(-28 24 24)"/><path d="M24 4l3 15 15 5-15 5-3 15-3-15-15-5 15-5z" fill="currentColor" fill-opacity="0.22"/></svg>`;
      }
      if (o.payLane === 'craft') {
        return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 26h28l-4 7H16l-6-7zM18 33v7h12v-7M8 22l8 4v-6H8z"/><path d="M26 9l11 11-4 4-11-11zM21 18l-8 8"/></svg>`;
      }
      if (o.kind === 'cull') {
        return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 39L39 9M33 9h6v6M9 9l30 30M15 9H9v6"/><circle cx="24" cy="22" r="7"/><path d="M20 29h8v4h-8z"/></svg>`;
      }
      if (o.kind === 'errand' || o.kind === 'survey' || o.kind === 'trail') {
        return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="24" cy="24" r="15" stroke-dasharray="3 2"/><path d="M24 7l4 13 13 4-13 4-4 13-4-13-13-4 13-4z"/></svg>`;
      }
      if (o.kind === 'gather') {
        return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M24 41V13M24 28c-8-1-12-7-11-14 7 0 11 5 11 14zM24 22c7-1 12-6 11-13-7 0-11 5-11 13zM24 34c-6-1-9-5-9-10 5 0 9 4 9 10z"/></svg>`;
      }
      if (o.kind === 'answer' || o.kind === 'summons') {
        return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6 24c6-10 14-14 18-14s12 4 18 14c-6 10-14 14-18 14S12 34 6 24z"/><circle cx="24" cy="24" r="6"/><path d="M24 4v5M24 39v5"/></svg>`;
      }
      if (o.kind === 'passage' || o.kind === 'expedition') {
        return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 40V22a12 12 0 0124 0v18M8 40h32"/><circle cx="24" cy="22" r="4"/><path d="M24 26v9l3-2"/></svg>`;
      }
      return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M24 7l14 6v11c0 9-6 15-14 18-8-3-14-9-14-18V13l14-6z"/><path d="M24 14v20M17 22h14"/></svg>`;
    };

    const signoffFor = (o: (typeof v.offers)[number], h: number): string => {
      if (o.payLane === 'passive') return '— Star-Reader’s Concord';
      if (o.payLane === 'craft') return '— Brandt’s Forge';
      if (o.payLane === 'unique') return h % 2 === 0 ? '— Reliquary Seal' : '— High Steward’s Writ';
      if (o.kind === 'cull') return ['— Watch Captain’s Mark', '— Huntsman’s Post', '— Town Militia'][h % 3];
      if (o.kind === 'gather') return ['— Apothecary’s Ledger', '— Provisioner’s Ask'][h % 2];
      if (o.kind === 'errand' || o.kind === 'survey' || o.kind === 'trail') return ['— Cartographer’s Guild', '— Wayfarer’s Post'][h % 2];
      if (o.kind === 'answer' || o.kind === 'summons') return '— Sealed by the Wardens';
      if (o.kind === 'passage' || o.kind === 'expedition') return '— Road-Warden’s Charter';
      return ['— Quartermaster’s Desk', '— Lastlight Watch', '— Posted by the Bailiff'][h % 3];
    };

    const scrapsHtml = this.bountyTornScraps
      .filter(s => s.boardId === boardId)
      .slice(-3)
      .map(s => `<div class="bounty-torn-scrap" data-nx="${s.nx}" data-ny="${s.ny}" data-rot="${s.rot}" aria-hidden="true"></div>`)
      .join('');

    const ephemeraSvg = `<svg class="bounty-board-ephemera" viewBox="0 0 520 460" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 44 Q130 62 245 12" stroke="rgba(186,154,104,0.28)" stroke-width="1.4" fill="none" stroke-dasharray="5 2"/>
      <g stroke="rgba(224,198,154,0.2)" stroke-width="1.3" stroke-linecap="round">
        <path d="M466 36v14M472 35v15M478 36v14M484 36v14M463 46l24-8"/>
        <path d="M28 418l9 7M34 416l7 10"/>
      </g>
      <circle cx="94" cy="42" r="2.2" fill="#180e08" stroke="rgba(160,130,96,0.28)" stroke-width="0.8"/>
      <circle cx="432" cy="398" r="2.4" fill="#180e08" stroke="rgba(160,130,96,0.28)" stroke-width="0.8"/>
      <circle cx="268" cy="424" r="2.1" fill="#180e08" stroke="rgba(160,130,96,0.25)" stroke-width="0.8"/>
      <polygon points="444,68 476,62 472,77 460,72 449,81" fill="rgba(214,188,144,0.24)"/>
      <circle cx="460" cy="67" r="3.2" fill="#3e424a"/>
    </svg>`;

    const notesHtml = v.offers.length
      ? v.offers.map(o => {
        const h = this.hashBountyPoseSeed(o.id);
        const cut = o.payLane === 'passive' ? 'tablet'
          : o.payLane === 'craft' ? 'blueprint'
          : o.kind === 'cull' ? 'ragged'
          : (o.payLane === 'unique' || o.kind === 'answer' || o.kind === 'summons') ? 'proclamation'
          : (o.kind === 'errand' || o.kind === 'survey' || o.kind === 'trail' || o.kind === 'passage' || o.kind === 'expedition') ? 'charter'
          : (h % 3 === 0 ? 'proclamation' : 'ragged');
        const fastener = o.locked ? 'brass'
          : (o.payLane === 'unique' || o.payLane === 'gem' || o.payLane === 'pouch') && (h % 2 === 0) ? 'wax'
          : cut === 'ragged' && (h % 2 === 1) ? 'spike'
          : 'iron';
        const tackOffsetPx = o.locked ? 0 : ((h >>> 4) % 17) - 8;
        const showTwinBrad = !o.locked && (cut === 'blueprint' || cut === 'charter') && ((h >>> 8) % 2 === 0);
        const waxSealHtml = o.payLane === 'passive'
          ? `<span class="bounty-wax-seal is-astral" aria-hidden="true">✧</span>`
          : o.payLane === 'unique'
          ? `<span class="bounty-wax-seal is-gold" aria-hidden="true">✦</span>`
          : (o.payLane === 'gem' || o.payLane === 'pouch')
          ? `<span class="bounty-wax-seal is-violet" aria-hidden="true">◈</span>`
          : cut === 'proclamation'
          ? `<span class="bounty-wax-seal" aria-hidden="true">⚜</span>`
          : '';

        const tackHtml = pinCap > 0
          ? `<button type="button" class="bounty-note-tack" data-bounty-lock="${esc(o.id)}" data-locked="${o.locked ? '1' : ''}"${
            !o.locked && pinned >= pinCap
              ? ' disabled title="Every brass tack is spoken for — untack a posting first."'
              : ` title="${o.locked ? 'Brass-tacked — stays locked & unobscured across refreshes. Click to untack.' : `Tack to board (${pinCap - pinned} free) — keeps this writ locked & unobscured across refreshes.`}"`
          } aria-label="${o.locked ? 'Untack posting' : 'Tack posting'}"></button>`
          : `<span class="bounty-note-tack" aria-hidden="true"></span>`;
        return `<div class="bounty-note${o.locked ? ' is-locked' : ''}${waxSealHtml ? ' has-seal' : ''}" data-bounty-note-id="${esc(o.id)}" data-lane="${esc(o.payLane)}" data-cut="${cut}" data-fastener="${fastener}" data-locked="${o.locked ? '1' : ''}" style="--tack-x:${tackOffsetPx}px">
          ${o.locked ? `<span class="bounty-note-ribbon" aria-hidden="true"></span>` : ''}
          ${showTwinBrad ? `<span class="bounty-note-brad" aria-hidden="true"></span>` : ''}
          ${tackHtml}
          <div class="bounty-tear-crease" aria-hidden="true"></div>
          <div class="bounty-note-swivel" data-bounty-swivel="${esc(o.id)}" title="Drag corner to angle · Double-click note to straighten"></div>
          ${watermarkSvgFor(o)}
          ${waxSealHtml}
          <div class="bounty-note-kicker">
            <span class="bounty-note-wanted">${kickerFor(o)}</span>
            <span class="bounty-kind-pill">${esc(bountyKindLabel(o.kind))}</span>
          </div>
          <div class="bounty-note-title">${esc(o.title)}</div>
          <div class="bounty-note-ask">${esc(o.ask)}</div>
          <div class="bounty-note-route">${esc(o.route)}</div>
          <div class="bounty-reward-strip" data-lane="${esc(o.payLane)}">Reward: ${esc(o.pay)}</div>
          <div class="bounty-note-signoff">${signoffFor(o, h)}</div>
          <button type="button" class="bounty-tear-strip${lessonTake && !handFull ? ' tut-glow' : ''}" data-bounty-accept="${esc(o.id)}"${
            handFull ? ' disabled title="One bounty in hand at a time."' : ' title="Pull down or click to tear this writ from the board"'
          }>${handFull ? 'Writ In Hand' : '⇓ Tear Down'}</button>
        </div>`;
      }).join('')
      : `<div class="bounty-corkboard-empty">No postings tacked to the board right now.</div>`;

    const tackTrayHtml = pinCap > 0
      ? `<span class="bounty-tack-tray" title="Brass Patron's Tacks keep chosen postings locked in place and unobscured across refreshes."><span class="bounty-tack-dot" aria-hidden="true"></span>${pinCap - pinned}/${pinCap} Brass Tack${pinCap === 1 ? '' : 's'}</span>`
      : '';

    const boardHtml = `<div class="bounty-corkboard" data-bounty-board-surface>
      ${ephemeraSvg}
      ${scrapsHtml}
      ${notesHtml}
      <div class="bounty-tear-zone" data-bounty-tear-zone>${handFull ? 'One bounty in hand at a time' : '⇓ Pull Off Board to Tear Down & Accept'}</div>
    </div>`;

    this.bountyMenu.innerHTML = `${this.closeGlyphHtml()}<h2>The Bounty Board</h2>`
      + `<div class="bounty-board-bar">`
      + `<span class="bounty-board-sub">Choose a bounty.</span>`
      + `<div class="bounty-board-meta">${tackTrayHtml}<span>Available (${v.offers.length}) · refresh in <span data-bounty-countdown>${fmtRestock(v.countdown)}</span></span></div>`
      + `</div>`
      + (lessonTake ? `<div class="bounty-lesson">Accept one bounty at a time per board.</div>` : '')
      + (lessonReturn ? `<div class="bounty-lesson">Track your bounty in the journal and map.</div>` : '')
      + receiptHtml
      + shelfHtml
      + handsHtml
      + boardHtml
      // THE COAST WRITS (a quay board only): the harborhold writ lane's
      // button — the board posts named marks on the coast's living foes,
      // then rests (the standing postHoldWrits grammar + cooldown).
      + (v.coastWrits ? `<div class="bind-btns" style="margin-top:8px"><button data-bounty-writs${v.coastWrits.restSec > 0 ? ` disabled title="the board rests — fresh writs in ${Math.ceil(v.coastWrits.restSec / 60)}m"` : ' title="Post writs on the coast\'s living foes — named marks, paid per claim."'}>Post coast writs${v.coastWrits.restSec > 0 ? ` · rests ${Math.ceil(v.coastWrits.restSec / 60)}m` : ''}</button></div>` : '')
      + `<div class="bind-btns panel-foot"><button data-bounty-close>Close</button></div>`;

    this.layoutBountyBoardNotes();
    if (this.bountyBoardResizeObs) {
      this.bountyBoardResizeObs.disconnect();
      this.bountyBoardResizeObs = null;
    }
    if (this.bountyResizeRaf) {
      cancelAnimationFrame(this.bountyResizeRaf);
      this.bountyResizeRaf = 0;
    }
    const boardEl = this.bountyMenu.querySelector<HTMLElement>('.bounty-corkboard');
    if (boardEl && typeof ResizeObserver !== 'undefined') {
      this.bountyBoardResizeObs = new ResizeObserver(() => {
        if (this.bountyResizeRaf || !this.bountiesOpen || this.bountyGestureActive) return;
        this.bountyResizeRaf = requestAnimationFrame(() => {
          this.bountyResizeRaf = 0;
          if (this.bountiesOpen && !this.bountyGestureActive) this.layoutBountyBoardNotes();
        });
      });
      this.bountyBoardResizeObs.observe(boardEl);
    }

    // Seat routing rides THE COUCH ACTION LATCH (a press inside a
    // guest-owned panel stamps uiActionSeatId) — no per-call seat plumbing.
    this.bountyMenu.querySelector<HTMLButtonElement>('[data-bounty-receipt-dismiss]')?.addEventListener('click', () => {
      world.dismissBountyReceipt(this.bountyBoardId);
      this.refreshBounties();
    });
    const takeRewardUid = (uid: number, target: HTMLElement): void => {
      this.onCargo(this.bountyMenu, target, () => {
        const seat = this.panelSeat(this.bountyMenu);
        const prior = world.lastCargo?.get(seat);
        world.requestMeta({ t: 'bountyClaimReward', uid });
        const cue = world.lastCargo?.get(seat);
        if (cue && cue !== prior && cue.received) {
          this.memFlash.set(cue.destination ?? uid, Date.now() + 2600);
          if (!this.inventory.classList.contains('hidden')) this.refreshInventory();
        }
        this.refreshBounties();
      });
    };
    this.bountyMenu.querySelector<HTMLButtonElement>('[data-bounty-open-inv]')?.addEventListener('click', () => {
      if (this.inventory.classList.contains('hidden')) this.toggleInventory();
      this.refreshBounties();
    });
    this.bountyMenu.querySelector<HTMLButtonElement>('[data-bounty-take-all]')?.addEventListener('click', event => {
      this.onCargo(this.bountyMenu, event.currentTarget as HTMLElement, () => {
        const seat = this.panelSeat(this.bountyMenu), prior = world.lastCargo?.get(seat);
        world.requestMeta({ t: 'bountyClaimAll', boardId: this.bountyBoardId });
        const cue = world.lastCargo?.get(seat), until = Date.now() + 2600;
        if (cue !== prior) for (const uid of cue?.destinations ?? []) this.memFlash.set(uid, until);
        if (!this.inventory.classList.contains('hidden')) this.refreshInventory();
        this.refreshBounties();
      });
    });
    this.bountyMenu.querySelectorAll<HTMLElement>('[data-bounty-reward-uid]').forEach(row => {
      row.addEventListener('click', (ev) => {
        if ((ev.target as HTMLElement).closest('button')) return;
        takeRewardUid(Number(row.dataset.bountyRewardUid), row.querySelector<HTMLElement>('[data-bounty-take]') ?? row);
      });
    });
    this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-take]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        takeRewardUid(Number(btn.dataset.bountyTake), btn);
      });
    });
    this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-discard]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.onCargo(this.bountyMenu, btn, () => {
          world.requestMeta({ t: 'bountyDiscardReward', uid: Number(btn.dataset.bountyDiscard) });
          this.refreshBounties();
        });
      });
    });
    this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-discard-group]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.onCargo(this.bountyMenu, btn, () => {
          world.requestMeta({ t: 'bountyDiscardGroup', groupId: btn.dataset.bountyDiscardGroup! });
          this.refreshBounties();
        });
      });
    });

    const bumpNoteZ = (id: string, locked: boolean): number => {
      const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
      if (!pose) return 100;
      if (locked) {
        pose.z = ++this.bountyPinnedZ;
      } else {
        pose.z = ++this.bountyUnpinnedZ;
        if (this.bountyUnpinnedZ >= 980) this.bountyUnpinnedZ = 100;
      }
      return pose.z;
    };

    const owner = this.panelSeat(this.bountyMenu), session = this.bountySession;
    const boardAction = (contact: DOMRect, send: () => void, repaint = true) => {
      if (this.bountySession !== session || !this.bountiesOpen || this.bountyBoardId !== boardId ||
        this.getWorld() !== world || this.panelSeat(this.bountyMenu) !== owner) return;
      // The tear animation outlives the event's seat routing microtask.
      const previous = world.uiActionSeatId, prior = world.lastSlate?.get(owner), zone = world.zone;
      world.uiActionSeatId = owner.id;
      try { send(); } finally { world.uiActionSeatId = previous; }
      const cue = world.lastSlate?.get(owner);
      if (repaint) this.refreshBounties();
      if (!cue || cue === prior || cue.boardId !== boardId) return;
      this.cargoMotion.stop();
      const closed = !this.bountiesOpen && cue.action === 'take';
      this.slateMotion.show(cue, closed ? document.documentElement : this.bountyMenu, contact, () =>
        this.getWorld() === world && world.zone === zone && world.lastSlate.get(owner) === cue &&
        (closed ? !this.bountiesOpen : this.bountiesOpen && this.bountyBoardId === boardId
          && this.panelSeat(this.bountyMenu) === owner && this.folioDrawn(this.bountyMenu)
          && (!cue.receipt || world.bountyReceipt === cue.receipt)));
      return cue;
    };
    const performTearAccept = (id: string, noteEl: HTMLElement | null, animate: boolean): void => {
      const contact = (noteEl?.querySelector('[data-bounty-accept]') ?? noteEl ?? this.bountyMenu).getBoundingClientRect();
      const request = () => {
        this.bountyPendingTake = id;
        world.requestMeta({ t: 'bountyAccept', id });
      };
      if (handFull) {
        if (noteEl) {
          if (noteEl.classList.contains('is-refused')) {
            noteEl.getAnimations().forEach(a => { a.currentTime = 0; a.play(); });
          } else {
            noteEl.classList.add('is-refused');
          }
        }
        boardAction(contact, () => world.requestMeta({ t: 'bountyAccept', id }), false);
        return;
      }
      const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
      const take = () => {
        const cue = boardAction(contact, request);
        if (pose && cue?.action === 'take') {
          this.bountyTornScraps.push({ boardId, nx: pose.nx, ny: pose.ny, rot: Math.max(-10, Math.min(10, pose.rot)) });
          if (this.bountyTornScraps.length > 6) this.bountyTornScraps.shift();
        }
      };
      const reducedMotion = typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!animate || !noteEl || reducedMotion) {
        take();
        return;
      }
      this.bountyGestureActive = true;
      if (boardEl && pose) {
        const bw = boardEl.clientWidth || 640;
        const bh = boardEl.clientHeight || 438;
        const scrap = document.createElement('div');
        scrap.className = 'bounty-torn-scrap';
        scrap.dataset.nx = String(pose.nx);
        scrap.dataset.ny = String(pose.ny);
        scrap.dataset.rot = String(pose.rot);
        this.positionBountyScrap(scrap, bw, bh);
        boardEl.appendChild(scrap);
      }
      noteEl.style.zIndex = '2600';
      noteEl.classList.add('is-ripping');
      window.setTimeout(() => {
        if (this.bountySession !== session) return;
        this.bountyGestureActive = false;
        take();
      }, 220);
    };

    // Tactile note gestures: free shuffle/drag across corkboard, pull-off-board tear,
    // corner swivel rotation, wheel rotation while held, and double-click straighten.
    this.bountyMenu.querySelectorAll<HTMLElement>('.bounty-note').forEach(note => {
      const id = note.dataset.bountyNoteId!;
      const isLocked = note.dataset.locked === '1';

      note.addEventListener('dblclick', (ev) => {
        if ((ev.target as HTMLElement).closest('button')) return;
        ev.stopPropagation();
        const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
        if (!pose) return;
        pose.rot = 0;
        bumpNoteZ(id, isLocked);
        note.style.setProperty('--note-rot', '0deg');
        note.style.zIndex = String(pose.z);
        this.persistBountyPoses();
      });

      note.addEventListener('wheel', (ev) => {
        if (!note.classList.contains('is-lifted') && !ev.altKey && !ev.shiftKey) return;
        ev.preventDefault();
        ev.stopPropagation();
        const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
        if (!pose) return;
        const step = ev.deltaY > 0 ? 2.5 : -2.5;
        pose.rot = Math.round(Math.max(-22, Math.min(22, pose.rot + step)) * 10) / 10;
        note.style.setProperty('--note-rot', `${pose.rot}deg`);
        this.persistBountyPoses(true);
      }, { passive: false });

      note.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0) return;
        const target = ev.target as HTMLElement;
        if (target.closest('button') || target.closest('[data-bounty-swivel]')) return;
        if (!boardEl) return;
        const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
        if (!pose) return;
        ev.preventDefault();
        ev.stopPropagation();
        bumpNoteZ(id, isLocked);
        this.bountyGestureActive = true;
        note.classList.add('is-lifted');
        boardEl.classList.add('is-dragging-note');
        note.style.zIndex = '2400';

        const padX = 10, padY = 8;
        const bw = boardEl.clientWidth || 640;
        const bh = boardEl.clientHeight || 438;
        const nw = note.offsetWidth || 204;
        const nh = note.offsetHeight || 184;
        const rangeX = Math.max(1, bw - nw - padX * 2);
        const rangeY = Math.max(1, bh - nh - padY * 2);
        const startClientX = ev.clientX;
        const startClientY = ev.clientY;
        const startLeft = padX + pose.nx * rangeX;
        const startTop = padY + pose.ny * rangeY;
        const placedLeft = Math.round(startLeft);
        const placedTop = Math.round(startTop);
        const creaseEl = note.querySelector<HTMLElement>('.bounty-tear-crease');
        const scale = uiScaleNow() || 1;
        let lastClientX = ev.clientX;
        let lastClampedTop = startTop;
        let swayDeg = 0;
        let tearArmed = false;
        let lastTearHot = false;

        try { note.setPointerCapture?.(ev.pointerId); } catch { /* synthetic event */ }
        const onMove = (me: PointerEvent): void => {
          const dx = (me.clientX - startClientX) / scale;
          const dy = (me.clientY - startClientY) / scale;
          const vx = (me.clientX - lastClientX) / scale;
          lastClientX = me.clientX;
          swayDeg = Math.max(-4.8, Math.min(4.8, swayDeg * 0.65 + vx * 0.22));

          const rawLeft = startLeft + dx;
          const rawTop = startTop + dy;
          const clampedLeft = Math.max(padX, Math.min(padX + rangeX, rawLeft));
          const maxPullOver = handFull ? 16 : 64;
          const clampedTop = Math.max(padY, Math.min(padY + rangeY + maxPullOver, rawTop));
          lastClampedTop = clampedTop;
          pose.nx = Math.max(0, Math.min(1, (clampedLeft - padX) / rangeX));
          pose.ny = Math.max(0, Math.min(1, (Math.min(padY + rangeY, clampedTop) - padY) / rangeY));
          note.style.transform = `translate3d(${(clampedLeft - placedLeft).toFixed(1)}px, ${(clampedTop - placedTop).toFixed(1)}px, 0) rotate(${(pose.rot + swayDeg).toFixed(2)}deg)`;

          const overBottom = rawTop - (padY + rangeY);
          const tearProgress = !handFull && dy > 10 && overBottom > 0 ? Math.min(1, overBottom / 24) : 0;
          if (creaseEl) creaseEl.style.opacity = tearProgress > 0 ? tearProgress.toFixed(2) : '';
          tearArmed = dy > 26 && overBottom > 22;
          const tearHot = tearArmed && !handFull;
          if (tearHot !== lastTearHot) {
            lastTearHot = tearHot;
            note.classList.toggle('is-tear-Armed', tearHot);
            boardEl.classList.toggle('is-tear-hot', tearHot);
          }
        };
        const finish = (ue: PointerEvent, cancelled: boolean): void => {
          note.removeEventListener('pointermove', onMove);
          note.removeEventListener('pointerup', onUp);
          note.removeEventListener('pointercancel', onCancel);
          try { note.releasePointerCapture?.(ue.pointerId); } catch { /* synthetic event */ }
          note.classList.remove('is-lifted', 'is-tear-Armed');
          note.style.transform = '';
          if (creaseEl) creaseEl.style.opacity = '';
          boardEl.classList.remove('is-dragging-note', 'is-tear-hot');
          this.bountyGestureActive = false;
          const committedLeft = Math.round(padX + pose.nx * rangeX);
          const committedTop = Math.round(padY + pose.ny * rangeY);
          note.style.left = `${committedLeft}px`;
          note.style.top = `${committedTop}px`;
          if (!cancelled && tearArmed) {
            if (!handFull) {
              const pullOffset = Math.max(0, Math.round(lastClampedTop - committedTop));
              if (pullOffset > 0) note.style.setProperty('--pull-y', `${pullOffset}px`);
            }
            this.persistBountyPoses();
            performTearAccept(id, note, true);
            return;
          }
          note.style.zIndex = String(pose.z);
          this.persistBountyPoses();
        };
        const onUp = (ue: PointerEvent): void => finish(ue, false);
        const onCancel = (ue: PointerEvent): void => finish(ue, true);
        note.addEventListener('pointermove', onMove);
        note.addEventListener('pointerup', onUp);
        note.addEventListener('pointercancel', onCancel);
      });
    });

    // Corner swivel grip: pivot note around its top nail to reorient angle freely.
    this.bountyMenu.querySelectorAll<HTMLElement>('[data-bounty-swivel]').forEach(grip => {
      grip.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0) return;
        const id = grip.dataset.bountySwivel!;
        const note = grip.closest<HTMLElement>('.bounty-note');
        const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
        if (!note || !pose) return;
        ev.preventDefault();
        ev.stopPropagation();
        this.bountyGestureActive = true;
        bumpNoteZ(id, note.dataset.locked === '1');
        note.classList.add('is-lifted');
        note.style.zIndex = '2400';

        const rect = note.getBoundingClientRect();
        const nailX = rect.left + rect.width * 0.5;
        const nailY = rect.top + 10;
        const startAngle = Math.atan2(ev.clientX - nailX, ev.clientY - nailY) * (180 / Math.PI);
        const baseRot = pose.rot;

        grip.setPointerCapture?.(ev.pointerId);
        const onMove = (me: PointerEvent): void => {
          const curAngle = Math.atan2(me.clientX - nailX, me.clientY - nailY) * (180 / Math.PI);
          const delta = startAngle - curAngle;
          pose.rot = Math.round(Math.max(-24, Math.min(24, baseRot + delta)) * 10) / 10;
          note.style.setProperty('--note-rot', `${pose.rot}deg`);
        };
        const endSwivel = (ue: PointerEvent): void => {
          grip.removeEventListener('pointermove', onMove);
          grip.removeEventListener('pointerup', endSwivel);
          grip.removeEventListener('pointercancel', endSwivel);
          grip.releasePointerCapture?.(ue.pointerId);
          note.classList.remove('is-lifted');
          note.style.zIndex = String(pose.z);
          this.bountyGestureActive = false;
          this.persistBountyPoses();
        };
        grip.addEventListener('pointermove', onMove);
        grip.addEventListener('pointerup', endSwivel);
        grip.addEventListener('pointercancel', endSwivel);
      });
    });

    // Perforated bottom tear strip: pull downward to stretch & rip, or click to tear down.
    let tearHandledByPull = false;
    this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-accept]').forEach(btn => {
      btn.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0 || btn.disabled) return;
        const note = btn.closest<HTMLElement>('.bounty-note');
        if (!note) return;
        ev.stopPropagation();
        const id = btn.dataset.bountyAccept!;
        const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
        const creaseEl = note.querySelector<HTMLElement>('.bounty-tear-crease');
        const startY = ev.clientY;
        const scale = uiScaleNow() || 1;
        let lastPullY = 0;
        let ripped = false;
        this.bountyGestureActive = true;
        btn.setPointerCapture?.(ev.pointerId);

        const onMove = (me: PointerEvent): void => {
          if (ripped) return;
          const dy = Math.max(0, (me.clientY - startY) / scale);
          lastPullY = Math.min(26, dy * 0.65);
          note.style.transform = `translate3d(0, ${lastPullY.toFixed(1)}px, 0) rotate(${pose?.rot ?? 0}deg)`;
          if (creaseEl) creaseEl.style.opacity = Math.min(1, dy / 24).toFixed(2);
          if (dy >= 24) {
            ripped = true;
            tearHandledByPull = true;
            cleanup(me);
            note.style.setProperty('--pull-y', `${lastPullY.toFixed(1)}px`);
            performTearAccept(id, note, true);
          }
        };
        const cleanup = (ue: PointerEvent): void => {
          btn.removeEventListener('pointermove', onMove);
          btn.removeEventListener('pointerup', onUp);
          btn.removeEventListener('pointercancel', onCancel);
          btn.releasePointerCapture?.(ue.pointerId);
          note.style.transform = '';
          if (creaseEl) creaseEl.style.opacity = '';
          if (!ripped) {
            note.style.setProperty('--pull-y', '0px');
            this.bountyGestureActive = false;
          }
        };
        const onUp = (ue: PointerEvent): void => cleanup(ue);
        const onCancel = (ue: PointerEvent): void => cleanup(ue);
        btn.addEventListener('pointermove', onMove);
        btn.addEventListener('pointerup', onUp);
        btn.addEventListener('pointercancel', onCancel);
      });

      btn.addEventListener('click', (ev) => {
        if (tearHandledByPull) { tearHandledByPull = false; return; }
        const note = btn.closest<HTMLElement>('.bounty-note');
        if (ev.isTrusted && note) {
          performTearAccept(btn.dataset.bountyAccept!, note, true);
          return;
        }
        // THE TEAR-OFF: mark the reach, ask the world, then let the repaint
        // read the answer (in hand → the board closes; refused → it stands).
        boardAction(btn.getBoundingClientRect(), () => {
          this.bountyPendingTake = btn.dataset.bountyAccept!;
          world.requestMeta({ t: 'bountyAccept', id: btn.dataset.bountyAccept! });
        });
      });
    });

    this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-lock]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const id = btn.dataset.bountyLock!;
        const locking = !btn.dataset.locked;
        const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
        if (pose && locking) {
          // Tacking a posting settles extreme tilt into a tidy angle and promotes it to the Pinned Z-tier.
          pose.rot = Math.max(-3, Math.min(3, pose.rot));
          pose.z = ++this.bountyPinnedZ;
          this.persistBountyPoses();
        }
        boardAction(btn.getBoundingClientRect(), () => world.requestMeta({ t: 'bountyLock', id, locked: locking }));
      });
    });
    // A disabled board can explain the wait without asking the host to post.
    const writRest = (button: HTMLElement, remaining: number): void => {
      const board = this.bountyBoardId, seat = this.panelSeat(this.bountyMenu);
      this.quayMotion.stop();
      this.pledgeMotion.show({ kind: 'rest', remaining }, this.bountyMenu, button, () =>
        this.bountiesOpen && this.bountyBoardId === board && this.folioDrawn(this.bountyMenu)
        && this.getWorld() === world && this.panelSeat(this.bountyMenu) === seat);
    };
    this.bountyMenu.querySelector<HTMLButtonElement>('button[data-bounty-writs]:disabled')?.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      const remaining = world.bountyBoardView(this.bountyBoardId).coastWrits?.restSec ?? 0;
      if (remaining > 0) writRest(event.currentTarget as HTMLElement, remaining);
      else this.refreshBounties();
    });
    this.bountyMenu.querySelector<HTMLButtonElement>('button[data-bounty-writs]')?.addEventListener('click', event => {
      const seat = this.panelSeat(this.bountyMenu);
      const contact = (event.currentTarget as HTMLButtonElement).getBoundingClientRect();
      const prior = world.lastQuay?.get(seat), board = this.bountyBoardId;
      const last = world.lastPledge.get(seat);
      this.pledgeMotion.stop();
      world.requestMeta({ t: 'bountyCoastWrits' });
      this.refreshBounties();
      const answer = world.lastPledge.get(seat);
      if (answer && answer !== last && answer.kind === 'rest') {
        const button = this.bountyMenu.querySelector<HTMLElement>('[data-bounty-writs]');
        if (button) writRest(button, answer.remaining);
        return;
      }
      const cue = world.lastQuay?.get(seat);
      if (cue && cue !== prior) this.quayMotion.show(cue, this.bountyMenu, contact,
        () => this.bountiesOpen && this.bountyBoardId === board && this.folioDrawn(this.bountyMenu)
          && this.getWorld() === world && this.panelSeat(this.bountyMenu) === seat && world.lastQuay.get(seat) === cue);
    });
    this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-turnin]').forEach(btn => {
      btn.addEventListener('click', () => {
        boardAction(btn.getBoundingClientRect(), () => world.requestMeta({ t: 'bountyTurnIn', id: btn.dataset.bountyTurnin! }));
      });
    });
    this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-abandon]').forEach(btn => {
      btn.addEventListener('click', () => {
        boardAction(btn.getBoundingClientRect(), () => world.requestMeta({ t: 'bountyAbandon', id: btn.dataset.bountyAbandon! }));
      });
    });
    this.bountyMenu.querySelector<HTMLButtonElement>('button[data-bounty-close]')?.addEventListener('click', () => this.closeBounties());
  }

  // ----------------------------------------------------------- harborhold panel

  /** Open the HARBORHOLD panel (the muster horn's dwell asked): the town's
   *  standing, the patronage ladder, and the state action — muster a
   *  defense, or pay the restoration at the wreckage. */
  showHold(): void {
    // No hideAll() swap: a dialog already up keeps the screen and this one
    // binds beside it as a tab (THE FOLIO, ui/folio.ts).
    this.holdOpen = true;
    this.holdMenu.classList.remove('hidden');
    this.refreshHold();
    this.folio.adopt('hold');
  }

  closeHold(): void {
    this.holdOpen = false;
    this.holdMenu.classList.add('hidden');
  }

  refreshHold(): void {
    if (!this.holdOpen) return;
    const world = this.getWorld();
    const h = world.holdPanelInfo();
    if (!h) { this.closeHold(); return; }
    const mins = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    // THE STANDING — state line + the patronage pips (filled to prosperity).
    const pips = Array.from({ length: h.prosperityCap }, (_, i) =>
      `<span style="color:${i < h.prosperity ? '#c8b048' : '#4a4654'}">●</span>`).join(' ');
    const stateLine = h.state === 'open'
      ? `<span style="color:#7fd0ff">OPEN</span> — the town stands and trades`
      : h.state === 'besieged'
        ? `<span style="color:#e85050">BESIEGED</span> — the gates are shut against the tide`
          + (h.fallLeft > 0 ? ` <span class="tags">· falls unbroken in ${mins(h.fallLeft)}</span>` : '')
        : `<span style="color:#e8a050">FALLEN</span> — the harbor burns`
          + (h.rebuildLeft > 0 ? ` <span class="tags">· rebuilds in ${mins(h.rebuildLeft)}</span>` : '');
    // THE LADDER — every service row, its rung, and whether it stands.
    const svcName: Record<string, string> = {
      harbormaster: 'the Harbormaster', board: 'the Harbor Board',
      chandler: "the Chandler's counter", mercs: "the Captain's muster",
    };
    const services = h.services.map(s =>
      `<div class="desc" style="color:${s.active ? '#9ad09a' : '#8a8694'}">`
      + `${s.active ? '◆' : '◇'} ${esc(svcName[s.id] ?? s.id)} <span class="tags">· standing ${s.at}</span></div>`).join('');
    // THE ACTION — one honest button per state.
    const action = h.state === 'besieged'
      ? `<div class="skill-entry"><div class="name">Sound the muster horn</div>
          <div class="desc">Break the siege: hold the Quay Ward at the gate through ${h.waves} wave${h.waves === 1 ? '' : 's'} of the tide.
            If the ward falls, the harbor burns.</div>
          <div class="bind-btns"><button data-hold-muster ${h.canMuster ? '' : 'disabled'}>${h.defenseLive ? 'The defense is joined' : 'Muster the defense'}</button></div>
        </div>`
      : h.state === 'fallen'
        ? `<div class="skill-entry"><div class="name">Raise it from the ashes</div>
            <div class="desc">Masons, pitch and pilings, paid now: the walls stand today (besieged still: the defense is yours to make).</div>
            <div class="bind-btns"><button data-hold-restore ${h.canRestore ? '' : 'disabled'}>Restore — ${h.restoreCost} ${ESSENCE_VALUE_LABEL}</button>
              ${!h.canRestore ? `<span class="tags">your essence is worth ${world.mortalValueOf()}</span>` : ''}</div>
          </div>`
        : `<div class="skill-entry"><div class="desc">The town keeps its own peace: walk in. Defended sieges raise its standing; a lost one burns it.</div></div>`;
    this.holdMenu.innerHTML = `${this.closeGlyphHtml()}<h2>${esc(h.name)} <span class="tags">· ${esc(h.clsLabel)}</span></h2>`
      + `<div class="desc" style="margin:-4px 0 6px 0">${stateLine}</div>`
      + `<div class="desc" style="margin:0 0 8px 0">Standing: ${pips}`
      + ` <span class="tags">· ${h.defenses} defended · ${h.falls} lost</span></div>`
      + services
      + action
      + `<div class="bind-btns panel-foot"><button data-hold-close>Close</button></div>`;
    this.holdMenu.querySelector<HTMLButtonElement>('button[data-hold-muster]')?.addEventListener('click', () => {
      world.requestMeta({ t: 'holdMuster' });
      this.closeHold(); // the horn sounds — the fight is outside, not in a menu
    });
    this.holdMenu.querySelector<HTMLButtonElement>('button[data-hold-restore]')?.addEventListener('click', () => {
      world.requestMeta({ t: 'holdRestore' });
      this.refreshHold(); // the purse and the state line both moved
    });
    this.holdMenu.querySelector<HTMLButtonElement>('button[data-hold-close]')?.addEventListener('click', () => this.closeHold());
  }

  /** Render the Caravanner's routes — one NAMED destination per unlocked band (the
   *  name is the very zone that will be minted). Opens only in town; picks route
   *  through requestMeta (host-authoritative). */
  refreshCaravan(): void {
    if (!this.caravanOpen) return;
    const world = this.getWorld();
    const bands = world.caravanMenuBands();
    const rows = bands.length
      ? bands.map(b => {
        const lo = (b.band - 1) * 10 + 1, hi = b.band * 10;
        const charted = world.zoneMap[`caravan_band_${b.band}`] !== undefined;
        return `<div class="skill-entry">
          <div class="name">${esc(b.name)}${charted ? ' <span class="tags">· route charted</span>' : ''}</div>
          <div class="desc">A guided road to the wilds of level ${lo}–${hi}.</div>
          <div class="bind-btns"><button data-band="${b.band}">Set out</button></div>
        </div>`;
      }).join('')
      : `<div class="skill-entry"><div class="desc">The Caravanner has no roads for you yet; return when you've travelled farther.</div></div>`;
    this.caravanMenu.innerHTML = `${this.closeGlyphHtml()}<h2>The Caravan</h2>`
      + `<div class="desc" style="margin:-4px 0 10px 0;font-style:italic">"I know the safe roads, friend. Name where you're bound and my wagons will see you there, and back again."</div>`
      + rows
      + `<div class="bind-btns panel-foot"><button data-caravan-close>Close</button></div>`;
    this.caravanMenu.querySelectorAll<HTMLButtonElement>('button[data-band]').forEach(btn => {
      btn.addEventListener('click', () => {
        world.requestMeta({ t: 'caravanTo', band: Number(btn.dataset.band) });
        this.closeCaravan();
      });
    });
    this.caravanMenu.querySelector<HTMLButtonElement>('[data-caravan-close]')?.addEventListener('click', () => this.closeCaravan());
  }

  // ----------------------------------------------------------- mercenary menu

  /** Open the MERCENARY OUTPOST menu (the captain's calm-parley dwell asked). */
  showMercMenu(): void {
    // No hideAll() swap: a dialog already up keeps the screen and this one
    // binds beside it as a tab (THE FOLIO, ui/folio.ts).
    this.mercOpen = true;
    this.mercMenu.classList.remove('hidden');
    this.refreshMercMenu();
    this.folio.adopt('merc');
  }

  closeMercMenu(): void {
    this.mercOpen = false;
    this.mercMenu.classList.add('hidden');
    // Re-arm is the dwell's: it fired once and stays consumed until the player
    // steps away from the captain (the caravan pattern).
  }

  /** Render the offer sheet: baseline blades + player-retired VETERANS (cost
   *  live off the patron's level — power normalizes to it either way), the
   *  current contract, and — for mortal-loop characters — RETIREMENT. */
  refreshMercMenu(): void {
    if (!this.mercOpen) return;
    const world = this.getWorld();
    const acc = this.getAccount();
    const post = world.mercOutpost;
    if (!post) { this.closeMercMenu(); return; }
    const L = world.mercTargetLevel();
    const company = world.hiredMercs;
    const cap = world.mercHireCap();
    const full = company.length >= cap;
    const offers = post.offers.slice();
    const rows = offers.length
      ? offers.map((o, i) => {
        const vet = o.kind === 'retired';
        const { cost, tint, tintUnits, afford, blocked, barrier } = world.mercHireTerms(o);
        // The blade's own face: its class-look hero body (the portrait
        // fabric's class seat) — an offer sheet you read at a glance.
        const cls = CLASSES.find(c => c.id === o.classId);
        return `<div class="skill-entry">
          <div class="name" style="display:flex;align-items:center;gap:8px">
            ${cls ? this.classPortraitHtml(cls, VIS_CFG.portrait.seats.merc) : ''}
            <span>${esc(o.name)}
            ${vet ? `<span class="tags" style="color:#b8a0e0">· VETERAN, retired at level ${o.retiredLevel}</span>` : ''}</span></div>
          <div class="desc">${esc(o.blurb)}</div>
          <div class="desc" style="color:#8a9a8a">Fights at your measure (level ${L}): a blade is fitted to its patron.</div>
          <div class="bind-btns"><button data-merc-hire="${i}" ${barrier ? 'aria-disabled="true" style="opacity:.55;cursor:not-allowed"' : ''}>
            Hire — ${tint
              ? `${tintUnits}× <span style="color:${ESSENCES[tint].color}">${ESSENCES[tint].glyph} ${ESSENCES[tint].label}</span>`
              : `${cost} ${ESSENCE_VALUE_LABEL}`}</button>
            ${blocked ? `<span class="tags" style="color:#b8a0e0">${esc(blocked)}</span>`
              : !afford && !full ? `<span class="tags">${tint
                ? `you carry ${world.meta.essences[tint] ?? 0}× ${ESSENCES[tint].glyph}`
                : `your essence is worth ${world.mortalValueOf()}`}</span>` : ''}</div>
        </div>`;
      }).join('')
      : `<div class="skill-entry"><div class="desc">The sign-board hangs empty; every blade this post will ever deal has been taken.</div></div>`;
    // THE COMPANY: one line per contract (the retinue cap shows when >1 is
    // possible — the Harborwarden's ledger made this a roster, not a slot).
    const contract = company.length
      ? `<div class="skill-entry"><div class="name" style="color:#c8b048">Under contract${cap > 1 ? ` (${company.length}/${cap})` : ''}:
            ${esc(company.map(hm => hm.name).join(', '))}</div>
          <div class="desc">Their hire ends when your run does, however it does.</div>
          <div class="bind-btns">${company.map((hm, i) =>
            `<button data-merc-dismiss="${i}">Dismiss ${esc(hm.name)}</button>`).join(' ')}</div></div>`
      : cap > 1
        ? `<div class="skill-entry"><div class="desc">Your company musters up to ${cap} blades.</div></div>`
        : '';
    const retire = world.canRetireHere()
      ? `<div class="skill-entry" style="border-top:1px solid #3a3644;margin-top:10px;padding-top:10px">
          <div class="name" style="color:#b8a0e0">Retire from the wake</div>
          <div class="desc">End this run here, in good order: your carried essence is appraised into
            ${META_CURRENCY_LABEL} at the Reckoning, no corpse is left and no death is counted, and this
            character, exactly as built, joins the mercenary roster (${acc.mercRoster.length} retired)
            for future runs to hire.</div>
          <div class="bind-btns"><button data-merc-retire>Retire this character</button></div>
        </div>`
      : '';
    // An officer with its own voice (the recruiter's table) speaks it;
    // otherwise the muster/outpost defaults, derived from the port policy.
    const title = post.title ?? (post.port ? 'The Harbor Muster' : 'The Mercenary Outpost');
    const pitch = post.pitch ?? (post.port
      ? '"Green blades, fair rates, no questions off the boat. The veterans keep to the wilds, and so does the retiring."'
      : '"Every blade here has a story. Buy one, or become one."');
    this.mercMenu.innerHTML = `${this.closeGlyphHtml()}<h2>${esc(title)}</h2>`
      + `<div class="desc" style="margin:-4px 0 10px 0;font-style:italic">${esc(pitch)}</div>`
      + contract + rows + retire
      + `<div class="bind-btns panel-foot"><button data-merc-close>Close</button></div>`;
    const sign = (btn: HTMLButtonElement, act: () => void): void => {
      const prior = world.lastOath?.get(world.localSeat), contact = btn.getBoundingClientRect();
      act();
      this.refreshMercMenu();
      const cue = world.lastOath?.get(world.localSeat);
      if (!cue || cue === prior || cue.kind === 'tree') return;
      this.oathMotion.show(cue, this.mercMenu, contact, () => this.mercOpen && this.folioDrawn(this.mercMenu)
        && this.getWorld() === world && world.lastOath.get(world.localSeat) === cue);
    };
    this.mercMenu.querySelectorAll<HTMLButtonElement>('button[data-merc-hire]').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = Number(btn.dataset.mercHire), offer = offers[index];
        if (!offer || post !== world.mercOutpost || post.offers[index] !== offer) {
          this.refreshMercMenu(); return;
        }
        if (btn.getAttribute('aria-disabled') === 'true') {
          // Explain a disabled action on pointer or keyboard activation. Never
          // charge a newly affordable price until the refreshed offer is accepted.
          const { barrier } = world.mercHireTerms(offer);
          if (!barrier) { this.refreshMercMenu(); return; }
          this.oathMotion.show(barrier, this.mercMenu, btn.getBoundingClientRect(),
            () => this.mercOpen && this.folioDrawn(this.mercMenu) && this.getWorld() === world && btn.isConnected,
            () => btn);
          return;
        }
        sign(btn, () => world.hireMercenary(index));
      });
    });
    this.mercMenu.querySelectorAll<HTMLButtonElement>('button[data-merc-dismiss]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.mercDismiss);
        const name = world.hiredMercs[i]?.name ?? 'the blade';
        if (!window.confirm(`Dismiss ${name}? The contract ends; a veteran returns to the pool.`)) return;
        sign(btn, () => world.dismissMercenary(`${name} takes their leave.`, i));
      });
    });
    this.mercMenu.querySelector<HTMLButtonElement>('button[data-merc-retire]')?.addEventListener('click', () => {
      if (!window.confirm('Retire this character? The run ends (essence banks as on death), and the character '
        + 'joins the mercenary roster, met again wherever an outpost offers them.')) return;
      this.closeMercMenu();
      world.retireCharacter(); // the run-end flow takes over (retire-flavored screen)
    });
    this.mercMenu.querySelector<HTMLButtonElement>('button[data-merc-close]')?.addEventListener('click', () => this.closeMercMenu());
    this.paintPortraitsIn(this.mercMenu); // the offer rows' class-look blades
  }

  // ------------------------------------------------------------ vocation menu

  /** Open the VOCATION CHOICE menu (the quartermaster's dwell requested it —
   *  a specialization is a deliberate pick, never a random dwell auto-accept). */
  showVocationMenu(): void {
    // No hideAll() swap: a dialog already up keeps the screen and this one
    // binds beside it as a tab (THE FOLIO, ui/folio.ts).
    this.vocationOpen = true;
    // An Ultimatum-style DECIDE-AT-LEISURE freeze: the 'menu:vocation'
    // timeflow surface (TIME_CFG.surfaces) holds the world while the offer
    // is weighed. Same solo-only policy as the pause menu.
    this.getWorld().timeflow.holdSurface('menu:vocation');
    this.vocationMenu.classList.remove('hidden');
    this.refreshVocationMenu();
    this.folio.adopt('vocation');
  }

  closeVocationMenu(): void {
    this.vocationOpen = false;
    this.getWorld().timeflow.release('menu:vocation');
    this.vocationMenu.classList.add('hidden');
    // Suppress re-offer until the player breaks the dwell (walks away) — else
    // the menu would pop right back open while they stand by the giver.
    this.getWorld().declineVocationOffer();
  }

  private vocationTopicsCache = new Map<string, readonly string[]>();
  private vocationSignatureTopics(vocationId: string): readonly string[] {
    let hit = this.vocationTopicsCache.get(vocationId);
    if (hit) return hit;
    const seen = new Set<string>();
    const rankOrder: Record<string, number> = { keystone: 0, vocation: 1, notable: 2, minor: 3 };
    const nodes = Object.values(PASSIVE_NODES)
      .filter(n => n.vocation === vocationId && (n.mods?.length || n.graft))
      .sort((a, b) => (rankOrder[a.kind] ?? 4) - (rankOrder[b.kind] ?? 4));
    for (const n of nodes) {
      for (const k of (n.mods ?? []).flatMap(mo => statRuleTopics(mo.stat))) seen.add(k);
      for (const k of modifierTopics(n.mods ?? [])) seen.add(k);
      if (n.graft && SUPPORTS[n.graft.support]) seen.add(supportReferenceKey(n.graft.support));
      if (seen.size >= 5) break;
    }
    hit = [...seen].slice(0, 5);
    this.vocationTopicsCache.set(vocationId, hit);
    return hit;
  }

  /** One card per offered vocation chain: name, home class, blurb, first step.
   *  Undertaking routes through requestMeta (host-authoritative, like caravanTo). */
  refreshVocationMenu(): void {
    if (!this.vocationOpen) return;
    const world = this.getWorld();
    const offers = world.vocationMenuOffers();
    const rows = offers.length
      ? offers.map(o => `<div class="skill-entry">
          <div class="name" style="color:${esc(o.color)}">${esc(o.name)}
            <span class="tags">· ${esc(o.className)}'s calling${o.secret ? ' · a HIDDEN path' : ''}${o.ownClass ? ' (your class)' : o.secret ? '' : ' · unlocked by a past hero'}</span></div>
          <div class="desc">${linkedDescription(o.blurb, this.vocationSignatureTopics(o.vocationId))}</div>
          <div class="desc" style="font-style:italic">A chain of ${o.steps} trials begins: “${esc(o.offerLabel)}”</div>
          <div class="bind-btns"><button data-vocation-quest="${esc(o.questId)}">Undertake</button></div>
        </div>`).join('')
      : `<div class="skill-entry"><div class="desc">No callings are open to you right now.</div></div>`;
    // A discovered SECRET calling speaks with its own voice; the quartermaster's
    // patter covers the ordinary chains.
    const flavor = offers.find(o => o.flavor)?.flavor
      ?? '"Not work this time, traveller. A VOCATION. Finish its trials and the heart of the star opens to you. One calling per lifetime; choose it well."';
    this.vocationMenu.innerHTML = `${this.closeGlyphHtml('Decline the offer (Esc)')}<h2>A Calling</h2>`
      + `<div class="desc" style="margin:-4px 0 10px 0;font-style:italic">${esc(flavor)}</div>`
      + rows
      + `<div class="desc" style="margin-top:8px;color:#8a8678">Completing a vocation unlocks its trials for EVERY future hero, whatever their class. Vocation points spend only inside its tree${offers.length ? '' : ''}; press P to see the star.</div>`
      + `<div class="bind-btns" style="margin-top:10px"><button data-vocation-close>Not yet</button></div>`;
    this.vocationMenu.querySelectorAll<HTMLButtonElement>('button[data-vocation-quest]').forEach(btn => {
      btn.addEventListener('click', () => {
        world.requestMeta({ t: 'vocationQuest', questId: btn.dataset.vocationQuest! });
        this.closeVocationMenu();
      });
    });
    this.vocationMenu.querySelector<HTMLButtonElement>('[data-vocation-close]')?.addEventListener('click', () => this.closeVocationMenu());
  }

  // (The Holdfast toll menu retired: an essence toll pays directly on the
  // keeper dwell — the prompt over the keeper advertises the ask, and the
  // zone-info panel prices sealed gates. No bargain surface to manage.)

  isMapGestureHeld(): boolean {
    return this.mapDragging || this.mapWashDragging || uiPressHeld(this.worldMap);
  }

  private mapGraphCache: {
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
  private mapMarkersByZone = new Map<string, ReturnType<typeof collectMarkers>>();
  private mapMarkersSynced = false;

  /** State signature for LiveRefreshGuard's 0.5s periodic map/journal poll. */
  mapLiveSignature(world: World): string {
    const s = this.getSettings();
    let layersOff = '';
    for (const id of this.mapLayersOff) layersOff += id + ',';
    let quests = '';
    if (this.mapTab === 'quests') {
      const log = world.questLog();
      quests = `${log.active.length}/${log.completed.length}:`;
      for (let i = 0; i < log.active.length; i++) {
        const q = log.active[i];
        quests += `${q.id}:${q.standing}:${q.line}:${q.ask ?? ''}:${q.target ?? ''};`;
      }
    } else {
      quests = `${world.completedQuests.size}:${world.bountyHands?.length ?? 0}`;
    }
    return [
      this.mapTab,
      this.mapDimension,
      Math.floor(world.time / 5),
      world.zone.id,
      Object.keys(world.zoneMap).length,
      world.discoveredDimensions.size,
      world.visited.size,
      world.surveyed.size,
      world.discoveredWaypoints.size,
      this.hoveredZone ?? '',
      this.pinnedZone ?? '',
      Math.round(this.mapZoom * 1000),
      Math.round(this.mapPan.x * 10),
      Math.round(this.mapPan.y * 10),
      layersOff,
      s.mapChart,
      s.mapLabels,
      Math.round(s.mapWash * 100),
      MAP_LENS.omniscient ? 1 : 0,
      MAP_LENS.cursorRead ? 1 : 0,
      atlasRevision(),
      world.completedObjectives.size,
      world.completedQuests.size,
      world.account.deaths?.length ?? 0,
      world.charDeaths?.length ?? 0,
      world.odyssey.status(),
      world.odyssey.clues().length,
      world.reliquaryLesson() ? 1 : 0,
      world.seamlessSurfaceActive && world.seamless
        ? `${world.seamless.activeZ}:${this.seamlessOffSurfaceHost(world)?.id ?? ''}`
        : '',
      quests,
    ].join('|');
  }

  /** Lightweight 2Hz live hero pin + status clock update on the World Map without
   *  rebuilding `world.sim.mapLayers()` or `#map-under`/`#map-over` SVG DOM! */
  syncMapHeroPinAndStatus(world: World): void {
    if (!this.mapOpen || this.mapTab !== 'map') return;
    if (this.mapDragging || this.mapWashDragging || uiPressHeld(this.worldMap)) return;
    const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
    if (!svg) return;
    const seamlessOffSurface = !!(world.seamlessSurfaceActive && world.seamless && world.seamless.activeZ !== 0);
    const overHostDef = seamlessOffSurface ? this.seamlessOffSurfaceHost(world) : null;
    const statusEl = this.worldMap.querySelector('#map-status');
    if (statusEl) {
      const stratumPrefix = seamlessOffSurface && world.seamless
        ? `${world.zone.name} (${world.seamless.activeZ < 0
          ? `Stratum ${world.seamless.activeZ}${overHostDef ? ` · Beneath ${overHostDef.name}` : ''}`
          : `Upper Floor +${world.seamless.activeZ}${overHostDef ? ` · Above ${overHostDef.name}` : ''}`}) · `
        : '';
      const nextText = stratumPrefix + world.sim.hudLine(overHostDef ?? world.zone, world.time);
      if (statusEl.textContent !== nextText) statusEl.textContent = nextText;
    }
    const liveHeroG = svg.querySelector<SVGGElement>('#map-live-hero');
    if (liveHeroG) {
      const showLive = !!(world.seamlessSurfaceActive && world.seamless
        && (this.mapDimension ?? (world.zone.dimension ?? 'surface')) === 'surface');
      if (showLive) {
        const lp = world.seamless!.liveMapPos();
        const cx = lp.x.toFixed(1), cy = lp.y.toFixed(1);
        const az = world.seamless!.activeZ;
        if (az < 0) {
          this.setPanelHtml(liveHeroG,
            `<circle cx="${cx}" cy="${cy}" r="7.2" fill="#204858" fill-opacity="0.28" stroke="#7ad4e8" stroke-opacity="0.82" stroke-width="1.2" stroke-dasharray="2.4 1.8"/>`
            + `<circle cx="${cx}" cy="${cy}" r="2.8" fill="#b8f2ff" stroke="#102430" stroke-width="1.1"/>`);
        } else if (az > 0) {
          this.setPanelHtml(liveHeroG,
            `<circle cx="${cx}" cy="${cy}" r="7.0" fill="#ffd700" fill-opacity="0.22" stroke="#ffe39f" stroke-opacity="0.85" stroke-width="1.2"/>`
            + `<circle cx="${cx}" cy="${cy}" r="2.9" fill="#fff8d6" stroke="#2c2008" stroke-width="1.1"/>`);
        } else {
          this.setPanelHtml(liveHeroG,
            `<circle cx="${cx}" cy="${cy}" r="6.5" fill="#ffd700" fill-opacity="0.22" stroke="#ffd700" stroke-opacity="0.55" stroke-width="1"/>`
            + `<circle cx="${cx}" cy="${cy}" r="2.8" fill="#fff2b2" stroke="#2c2008" stroke-width="1.1"/>`);
        }
      } else {
        this.setPanelHtml(liveHeroG, '');
      }
    }
    this.syncMapBearings(svg);
  }

  refreshMap(): void {
    if (!this.mapOpen) return;
    // The 0.5s auto-refresh must NOT tear out the SVG mid drag-pan (it would kill
    // the gesture and misfire the pin guard) — skip the rebuild while dragging; the
    // selection/box don't change during a pan anyway. Same courtesy for the wash
    // slider: a rebuild would replace the very element under the pointer. And the
    // same courtesy for ANY held press (THE PRESS GUARD) — a rebuild between a
    // tab's mousedown and mouseup swallows the click ("dimension tabs need two
    // clicks"); deliberate refreshes fire on click, after release, unharmed.
    if (this.mapDragging || this.mapWashDragging || uiPressHeld(this.worldMap)) return;
    const world = this.getWorld();
    if (this.mapTab === 'quests') { this.renderQuestsTab(world); return; }
    const visited = world.visited;
    // ONE DIMENSION PER VIEW: the map shows the active dimension's worldmass;
    // the tabs (below) flip between discovered ones. If the run hasn't
    // breached the shown dimension anymore (new run), snap back to surface.
    if (!world.discoveredDimensions.has(this.mapDimension)) this.mapDimension = 'surface';
    const dim = this.mapDimension;
    const inDim = (z: ZoneDef): boolean => (z.dimension ?? 'surface') === dim;
    const zones = Object.values(world.zoneMap).filter(inDim);
    // THE PAINTED CHART (Settings.mapChart): the atlas raster stands in for the
    // flat biome wash, and roads wear a halo so they read on any ground.
    const painted = this.getSettings().mapChart === 'painted';
    // THE KNOWLEDGE LAW's one read for the chart (World.visible: walked, beside
    // walked ground, surveyed, told, heard of) — or THE DEV LENS, which sees all.
    const lens = MAP_LENS;
    const labelMode = this.getSettings().mapLabels;
    const seamlessOffSurface = !!(world.seamlessSurfaceActive && world.seamless && world.seamless.activeZ !== 0);
    const overHostDef = this.seamlessOffSurfaceHost(world);
    let graphHash = 0x811c9dc5;
    for (let zi = 0; zi < zones.length; zi++) {
      const z = zones[zi];
      graphHash ^= (Math.round(z.map.x * 4) << 12) ^ Math.round(z.map.y * 4);
      graphHash = Math.imul(graphHash, 0x01000193);
      graphHash ^= (z.veiled ? 17 : 3) ^ (z.exits.length << 4) ^ ((z.searoutes?.length ?? 0) << 10) ^ ((z.underways?.length ?? 0) << 15);
      graphHash = Math.imul(graphHash, 0x01000193);
      if (z.harborhold) {
        graphHash ^= z.harborhold.state.charCodeAt(0) ^ (z.harborhold.prosperity << 8);
        graphHash = Math.imul(graphHash, 0x01000193);
      }
      if (z.complex?.bountyPassage) {
        graphHash ^= z.complex.bountyPassage.opened ? 97 : 41;
        graphHash = Math.imul(graphHash, 0x01000193);
      }
      for (let ei = 0; ei < z.exits.length; ei++) {
        const e = z.exits[ei];
        const locked = e.lock ? (world.sim.holdfastField?.isLocked(z.id, e.lock) ? 1 : 0) : 0;
        graphHash ^= (e.to.length << 2) ^ locked ^ (e.to.charCodeAt(0) || 0);
        graphHash = Math.imul(graphHash, 0x01000193);
      }
    }
    const graphCacheKey = `${dim}|${painted ? 1 : 0}|${labelMode}|${lens.omniscient ? 1 : 0}|${world.zone.id}|${overHostDef?.id ?? ''}|${world.seamless?.activeZ ?? 0}|${this.pinnedZone ?? ''}|${zones.length}|${visited.size}|${world.surveyed.size}|${world.discoveredWaypoints.size}|${world.completedObjectives.size}|${graphHash >>> 0}`;

    let visibleSet: Set<string>;
    let edgesAndStubs = '';
    let nodes = '';
    let cards = '';
    let veilClip = '';
    let shown: ZoneDef[];
    let known: ZoneDef[];
    const graphHit = this.mapGraphCache !== null
      && this.mapGraphCache.world === world
      && this.mapGraphCache.key === graphCacheKey;

    if (graphHit) {
      const g = this.mapGraphCache!;
      visibleSet = g.visibleSet;
      edgesAndStubs = g.edgesAndStubs;
      nodes = g.nodes;
      cards = g.cards;
      veilClip = g.veilClip;
      shown = g.shown;
      known = g.known;
    } else {
    visibleSet = new Set<string>();
    for (const z of zones) {
      if (lens.omniscient || world.visible(z)) visibleSet.add(z.id);
    }
    const seen = (z: ZoneDef): boolean => visibleSet.has(z.id);
    const STUB_DIR = { n: { x: 0, y: -42 }, s: { x: 0, y: 42 }, e: { x: 46, y: 0 }, w: { x: -46, y: 0 } };

    // Roads between zones (each connection drawn once). Routes out of
    // unvisited territory stay dim — you know a road exists, not where it leads.
    // BERTH SNAP (ZoneDef.berths — one zone, several mouths): an edge meets a
    // many-mouthed zone at its NEAREST anchor (primary node or berth), so a
    // long zone's roads land at their true geography instead of converging
    // on one dot. Zones without berths resolve to their node untouched.
    const anchorOf = (za: ZoneDef, toward: { x: number; y: number }): { x: number; y: number } => {
      let ax = za.map.x, ay = za.map.y;
      let bd = (toward.x - ax) ** 2 + (toward.y - ay) ** 2;
      for (const p of za.berths ?? []) {
        const d = (toward.x - p.x) ** 2 + (toward.y - p.y) ** 2;
        if (d < bd) { bd = d; ax = p.x; ay = p.y; }
      }
      return { x: ax, y: ay };
    };
    const drawn = new Set<string>();
    let edges = '';
    let stubs = '';
    for (const z of zones) {
      for (const e of z.exits) {
        if (e.to === '?') {
          // A frontier nobody has stepped through yet.
          if (!visited.has(z.id)) continue;
          const sx = z.map.x + STUB_DIR[e.side].x;
          const sy = z.map.y + STUB_DIR[e.side].y;
          stubs += `
            <line x1="${z.map.x}" y1="${z.map.y}" x2="${sx}" y2="${sy}"
              stroke="#3a3a4e" stroke-width="2" stroke-dasharray="3 5"/>
            <circle cx="${sx}" cy="${sy}" r="6" fill="#1c1c26" stroke="#4a4a5e" stroke-width="1.5"/>
            <text x="${sx}" y="${sy + 3.5}" text-anchor="middle" font-size="9" fill="#8a8678">?</text>`;
          continue;
        }
        const b = world.zoneMap[e.to];
        if (!b) continue;
        if (!inDim(b)) continue; // a cross-dimension edge (the hellgate's way home) draws in neither view
        // BOTH ends must be visible: a road drawn into a veiled node would
        // leak the forechart's ahead-minted ground (a line to blank map is a
        // coordinate spoiler). Fully-fogged pairs never drew anyway.
        if (!seen(z) || !seen(b)) continue;
        const key = z.id < e.to ? z.id + '|' + e.to : e.to + '|' + z.id;
        if (drawn.has(key)) continue;
        drawn.add(key);
        const known = visited.has(z.id) || visited.has(e.to);
        const za = anchorOf(z, b.map), bb = anchorOf(b, z.map);
        // A road touching a LANES-kinded zone (data/zoneKinds.ts — the
        // inland sea) is a water crossing: it wears the sea-lane stroke,
        // not the land road's, so the chart reads the ferry's ways exactly
        // like the surface's naval lanes.
        const laneKind = zoneKindOf(z)?.lanes ?? zoneKindOf(b)?.lanes;
        if (laneKind) {
          edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}"
            stroke="${laneKind.color ?? '#4a8ac8'}" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="${known ? 0.8 : 0.45}"/>`;
          continue;
        }
        // A road crossing an ENCLAVE biome's wall wears the gate's accent —
        // the map telegraphs "that way lies the Durance" the same way the
        // portal itself does (derived inline: both endpoint defs are in hand).
        const enGate = (BIOMES[b.biome ?? '']?.enclave && !BIOMES[z.biome ?? '']?.enclave)
          ? BIOMES[b.biome ?? '']?.enclave
          : (BIOMES[z.biome ?? '']?.enclave && !BIOMES[b.biome ?? '']?.enclave)
            ? BIOMES[z.biome ?? '']?.enclave : undefined;
        const enAccent = enGate ? boundaryGateOf(enGate.gate)?.accent : undefined;
        const revEx = b.exits.find(x => x.to === z.id);
        const holdfastLocked = !!(e.lock && world.sim.holdfastField?.isLocked(z.id, e.lock))
          || !!(revEx?.lock && world.sim.holdfastField?.isLocked(b.id, revEx.lock));
        const holdfastEdge = holdfastLocked || !!z.pocket || !!b.pocket;
        const bpOnZ = z.complex?.bountyPassage?.to === b.id ? z.complex.bountyPassage : undefined;
        const bpOnB = b.complex?.bountyPassage?.to === z.id ? b.complex.bountyPassage : undefined;
        const bp = bpOnZ ?? bpOnB;
        const bpLocked = !!bp && !bp.opened;
        const harborLocked = (e.lock === 'harborhold' && !!z.harborhold && z.harborhold.state !== 'open')
          || (revEx?.lock === 'harborhold' && !!b.harborhold && b.harborhold.state !== 'open');
        const roadBarred = holdfastLocked || bpLocked || harborLocked;
        const roadUnbarredGate = !roadBarred && (holdfastEdge || !!bp);
        const roadStroke = roadBarred && known
          ? '#c4863c'
          : (enAccent && known ? enAccent : known ? '#5a5a72' : '#2c2c3a');
        if (painted) edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}" stroke="#0b0b12" stroke-width="4.4" stroke-opacity="0.5"/>`;
        edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}"
          stroke="${roadStroke}" stroke-width="${(enAccent || roadBarred) && known ? 2.6 : 2}"
          ${known ? (roadBarred ? 'stroke-dasharray="5 3"' : '') : 'stroke-dasharray="4 5"'}${enAccent && known && !roadBarred ? ' stroke-opacity="0.75"' : ''}/>`;
        if (known && (roadBarred || roadUnbarredGate)) {
          const mx = ((za.x + bb.x) * 0.5).toFixed(1);
          const my = ((za.y + bb.y) * 0.5).toFixed(1);
          const mxN = (za.x + bb.x) * 0.5;
          const myN = (za.y + bb.y) * 0.5;
          if (roadBarred) {
            edges += `<g class="map-gate-badge" data-gate="barred" pointer-events="none">`
              + `<circle cx="${mx}" cy="${my}" r="5.6" fill="#141118" stroke="#e29b46" stroke-width="1.4"/>`
              + `<line x1="${(mxN - 2.3).toFixed(1)}" y1="${(myN - 2.8).toFixed(1)}" x2="${(mxN - 2.3).toFixed(1)}" y2="${(myN + 2.8).toFixed(1)}" stroke="#f0b868" stroke-width="1.1"/>`
              + `<line x1="${mx}" y1="${(myN - 3.1).toFixed(1)}" x2="${mx}" y2="${(myN + 3.1).toFixed(1)}" stroke="#f0b868" stroke-width="1.1"/>`
              + `<line x1="${(mxN + 2.3).toFixed(1)}" y1="${(myN - 2.8).toFixed(1)}" x2="${(mxN + 2.3).toFixed(1)}" y2="${(myN + 2.8).toFixed(1)}" stroke="#f0b868" stroke-width="1.1"/>`
              + `<line x1="${(mxN - 3.2).toFixed(1)}" y1="${my}" x2="${(mxN + 3.2).toFixed(1)}" y2="${my}" stroke="#e29b46" stroke-width="1.1"/></g>`;
          } else {
            edges += `<g class="map-gate-badge" data-gate="open" pointer-events="none" opacity="0.82">`
              + `<circle cx="${mx}" cy="${my}" r="5.0" fill="#111816" stroke="#6ec89b" stroke-width="1.2"/>`
              + `<line x1="${(mxN - 2.5).toFixed(1)}" y1="${(myN - 2.4).toFixed(1)}" x2="${(mxN - 2.5).toFixed(1)}" y2="${(myN + 2.4).toFixed(1)}" stroke="#8fe0b6" stroke-width="1.2"/>`
              + `<line x1="${(mxN + 2.5).toFixed(1)}" y1="${(myN - 2.4).toFixed(1)}" x2="${(mxN + 2.5).toFixed(1)}" y2="${(myN + 2.4).toFixed(1)}" stroke="#8fe0b6" stroke-width="1.2"/></g>`;
          }
        }
      }
      // SEA LANES: crossings you have sailed (searoutes, recorded on landing)
      // — a dashed blue arc over the water, the naval half of the road graph.
      for (const to of z.searoutes ?? []) {
        const b = world.zoneMap[to];
        if (!b || !inDim(b)) continue;
        // Same veil law as the roads: a lane to a veiled harbor is the
        // HARBOR's knowledge (the Sail menu lists it), never the map's.
        if (!seen(z) || !seen(b)) continue;
        const key = 'sea:' + (z.id < to ? z.id + '|' + to : to + '|' + z.id);
        if (drawn.has(key)) continue;
        drawn.add(key);
        const za = anchorOf(z, b.map), bb = anchorOf(b, z.map);
        edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}"
          stroke="#4a8ac8" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="0.8"/>`;
      }
      // THE UNDER-ROADS (ZoneDef.underways — the rooted web): a spanning
      // under-zone joins these nodes BELOW the surface — a DOTTED stroke in
      // the country's OWN voice (underSpanPolicyOf(z.biome).omen.color, the
      // omen fabric's exact read: members are same-biome by the pass's law,
      // so either end names the row) — the garden's warm root-tan, the lych
      // way's bone-pale. A row without a voice (or no row — a grandfathered
      // edge) keeps the classic root-brown byte-exact, distinct from every
      // surface face (and from the sea lane's long dash) either way. The
      // veil law holds twice over: a far mouth still veiled draws nothing,
      // and the key prefix keeps an under-road from collapsing into a
      // surface road between the same pair.
      for (const u of z.underways ?? []) {
        const b = world.zoneMap[u.to];
        if (!b || !inDim(b)) continue;
        if (!seen(z) || !seen(b)) continue;
        const key = 'ug:' + (z.id < u.to ? z.id + '|' + u.to : u.to + '|' + z.id);
        if (drawn.has(key)) continue;
        drawn.add(key);
        const za = anchorOf(z, b.map), bb = anchorOf(b, z.map);
        const voice = underSpanPolicyOf(z.biome ?? '')?.omen?.color ?? '#7a5a38';
        edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}"
          stroke="${voice}" stroke-width="2" stroke-dasharray="2 4" stroke-opacity="0.75"/>`;
      }
    }

    // THE INTERACTIVITY CONTRACT (ui/mapConfig.ts): only zone GEOMETRY answers
    // the cursor — the disc, the waypoint diamond, and their invisible hit
    // halos. Every OTHER layer rides pointer-transparent groups at the
    // assembly below, and the map carries NO native <title> tooltips — an
    // icon's words live in the ZONE PANE (zoneInfo) instead, so a badge can
    // never intercept or flicker a hover, and a label can never steal a
    // neighbor's waypoint click (the clustered-map dead-waypoint bug). NAME
    // CARDS render as a separate top layer and obey the player's
    // Settings.mapLabels mode ('hover' = rise under the cursor; 'always' = the
    // classic full chart) — except pinLabel kinds (data/zoneKinds.ts — towns),
    // the pinned zone, and the zone you stand in, whose cards stay FIXED on.
    for (const z of zones) {
      if (!seen(z)) continue; // THE KNOWLEDGE LAW (World.visible) — or the dev lens
      const known = visited.has(z.id);
      // RECON INTEL (world.surveyed — a survey spire's pulse): ground you know
      // OF but haven't walked. Reads like charted terrain (real name, biome,
      // level) at a scouting remove — washed fill, a dashed rim in the
      // spire's tint — so the flare visibly buys you the lay of the land.
      const scouted = !known && (world.surveyed.has(z.id) || lens.omniscient);
      const current = world.zone.id === z.id;
      const stratumHost = !current && seamlessOffSurface && overHostDef?.id === z.id;
      const wp = world.discoveredWaypoints.has(z.id);
      const canTravel = wp && !current;
      // Charted ground reads as its biome (a terrain map); the faction washes
      // from the sim sit on top, so you see both the land and who holds it.
      const bi = known || scouted ? biomeOf(z) : null;
      const tierTintBase = known || scouted ? (bi?.mapColor ?? z.theme.accent) : '#26262e';
      // THE TIER TINT (tierMapTint above): stacked ground shades its whole
      // disc — a summit lifts toward the crown's pale, a drained city sinks
      // toward the dark — through the SAME fog gate as the tell below.
      // Storyless ground keeps its fill byte-identical (the helper returns
      // the input string untouched).
      const fill = tierMapTint(z, known || scouted, tierTintBase);
      // ZONE-KIND identity (data/zoneKinds.ts — the town's ring + glyph). Fog
      // gates it exactly like the name: an unvisited minted town keeps its secret.
      const kd = known || scouted ? zoneKindOf(z) : undefined;
      const lvText = z.objective.kind === 'waves' && z.objective.waves === 0
        ? 'endless waves' : `monster lv ${z.level}`;
      const sub = kd ? `${kd.label}${kd.subLabel ? ` — ${kd.subLabel}` : ''}${kd.keepLevel ? ` · ${lvText}` : ''}`
        : bi ? `${bi.label} · ${lvText}` : lvText;
      // Each node is one <g data-zone> so a delegated hover handler can identify
      // the zone with no geometry math (the browser hit-tests the SVG for us); the
      // existing .wp-node click + the drag-guard still target the inner elements.
      const pinned = this.pinnedZone === z.id;
      const r = current ? 13 : 10;
      const travelAttrs = canTravel ? ` class="wp-node" data-wp="${z.id}" style="cursor:var(--cursor-point, pointer)"` : '';
      // THE TIER TELL (tierMapTell above — ZoneDef.tiers distilled): multi-
      // story ground wears UNDER-DISCS peeking below the node, one per extra
      // story — solid rims for 'open' exposure (both layers visible: buttes,
      // summits), dashed for 'covered' (sewer ducts, stacked floors) — laid
      // BEFORE the main disc so only the lower crescents show. Same fog gate
      // as the fill and the kind glyph; pointer-transparent and <title>-free
      // like every other badge (THE INTERACTIVITY CONTRACT above), so the
      // node's hit shape never grows.
      const tt = tierMapTell(z, known || scouted);
      let tierMark = '';
      if (tt) {
        const underFill = bi ? mixHex(bi.mapColor, '#000000', 0.45) : '#1c1c26';
        for (let i = tt.floors - 1; i >= 1; i--) {
          tierMark += `<circle cx="${z.map.x}" cy="${z.map.y + i * 3.2}" r="${r}"
          fill="${underFill}" fill-opacity="${known ? 0.85 : 0.55}" stroke="${tt.tint}" stroke-width="1.4"
          ${tt.mark === 'covered' ? 'stroke-dasharray="2.6 2.2" ' : ''}pointer-events="none"/>`;
        }
      }
      // A FIELD zone renders like any other node: ONE circle, centred on the region (its
      // def.map is the blob centre). The region BOUNDS live on def.field but are NOT drawn —
      // the player understands a Field is a single zone, and the bbox stays available as the
      // Field's spatial "event node" (a stormfront / incursion can later target/show over it).
      nodes += `<g data-zone="${z.id}" style="cursor:var(--cursor-help, help)">
        <circle cx="${z.map.x}" cy="${z.map.y}" r="${MAP_CFG.nodeHitR}" fill="none" pointer-events="all"${travelAttrs}/>${tierMark}
        <circle cx="${z.map.x}" cy="${z.map.y}" r="${r}"
          fill="${fill}" fill-opacity="${known ? 0.85 : scouted ? 0.55 : 1}"
          stroke="${pinned ? '#5ad8d8' : current ? '#ffd700' : known ? '#d8d4c8' : scouted ? '#8fd4ff' : '#4a4a5e'}"
          stroke-width="${pinned ? 3 : current ? 3 : 1.5}" ${scouted ? 'stroke-dasharray="3 3"' : ''}${travelAttrs}/>
        ${kd?.ring ? `<circle cx="${z.map.x}" cy="${z.map.y}" r="${r + (kd.ring.gap ?? 3.5)}" fill="none"
          stroke="${kd.ring.color}" stroke-width="${kd.ring.width ?? 1.6}" pointer-events="none"/>` : ''}
        ${kd?.glyph ? `<text x="${z.map.x}" y="${(z.map.y + (kd.glyph.dy ?? 3.5)).toFixed(1)}" text-anchor="middle"
          font-size="${kd.glyph.size ?? 10}" fill="${kd.glyph.color}" pointer-events="none">${kd.glyph.char}</text>` : ''}
        ${wp ? `<rect x="${z.map.x - 16.5}" y="${z.map.y - 16.5}" width="9" height="9"
          fill="#5ad8d8" transform="rotate(45 ${z.map.x - 12} ${z.map.y - 12})"${travelAttrs}/>
        <circle cx="${z.map.x - 12}" cy="${z.map.y - 12}" r="${MAP_CFG.wpHitR}" fill="none" pointer-events="all"${travelAttrs}/>` : ''}
        ${z.port ? `<text x="${z.map.x + 14}" y="${z.map.y - 10}" text-anchor="middle"
          font-size="11" fill="#9ad0e8" pointer-events="none">⚓</text>` : ''}
        ${stratumHost ? `<circle cx="${z.map.x}" cy="${z.map.y}" r="${r + 4.5}" fill="none"
          stroke="${world.seamless!.activeZ < 0 ? '#7ad4e8' : '#ffe39f'}" stroke-width="1.6" stroke-dasharray="3 2.5" pointer-events="none"/>` : ''}
        ${current ? `<text x="${z.map.x}" y="${z.map.y - 18}" text-anchor="middle"
          font-size="9" fill="#ffd700" pointer-events="none">YOU ARE HERE</text>`
          : stratumHost ? `<text x="${z.map.x}" y="${z.map.y - 18}" text-anchor="middle"
          font-size="8.5" fill="${world.seamless!.activeZ < 0 ? '#7ad4e8' : '#ffe39f'}" pointer-events="none">${world.seamless!.activeZ < 0 ? 'BELOW HERE' : 'ABOVE HERE'}</text>` : ''}</g>`;

      // BERTHS (ZoneDef.berths): the zone's other MOUTHS — small discs of
      // the SAME zone at their true chart positions (the river's landings
      // along its ribbon). Same data-zone id, so hover/click/travel behave
      // exactly like the node; one sitting on the primary node is skipped.
      for (const p of z.berths ?? []) {
        if (Math.hypot(p.x - z.map.x, p.y - z.map.y) < 26) continue;
        nodes += `<g data-zone="${z.id}" style="cursor:var(--cursor-help, help)">
          <circle cx="${p.x}" cy="${p.y}" r="${MAP_CFG.nodeHitR * 0.7}" fill="none" pointer-events="all"${travelAttrs}/>
          <circle cx="${p.x}" cy="${p.y}" r="5.5" fill="${fill}" fill-opacity="${known ? 0.8 : scouted ? 0.5 : 0.9}"
            stroke="${kd?.ring?.color ?? (known ? '#d8d4c8' : '#4a4a5e')}" stroke-width="1.3"${travelAttrs}/></g>`;
      }

      // The NAME CARD: fixed (always-mode / pinLabel kind / pinned / you-are-
      // here), else hover-revealed by wireMapControls flipping `display` — no
      // rebuild on hover. A BACKDROP makes a card a card (hover tooltips, the
      // pin, towns); blanket always-mode labels stay bare text — the classic
      // chart, minus its hitboxes.
      const name = known || scouted ? z.name : '???';
      const fixed = labelMode === 'always' || !!kd?.pinLabel || pinned || current || stratumHost;
      const backdrop = labelMode !== 'always' || pinned || !!kd?.pinLabel;
      const showSub = known || scouted;
      const C = MAP_CFG.card;
      const cw = Math.max(name.length * C.charW, (showSub ? sub.length : 0) * C.subCharW) + C.padX * 2;
      cards += `<g class="zone-card" data-zl="${z.id}"${fixed ? ' data-fixed="1"' : ''}
        ${fixed ? '' : 'display="none"'} pointer-events="none">
        ${backdrop ? `<rect x="${(z.map.x - cw / 2).toFixed(1)}" y="${z.map.y + C.top}" width="${cw.toFixed(1)}"
          height="${showSub ? C.hWithSub : C.h}" rx="${C.rx}" fill="${C.fill}"
          stroke="${kd?.ring?.color ?? C.stroke}" stroke-width="1"/>` : ''}
        <text x="${z.map.x}" y="${z.map.y + 26}" text-anchor="middle"
          font-size="11" fill="${kd?.labelColor ?? (known ? '#d8d4c8' : scouted ? '#a8c4d8' : '#55555f')}">${esc(name)}</text>
        ${showSub ? `<text x="${z.map.x}" y="${z.map.y + 38}" text-anchor="middle"
          font-size="9" fill="${kd ? kd.labelColor ?? '#8a8678' : bi ? bi.mapColor : '#8a8678'}">${esc(sub)}</text>` : ''}</g>`;
    }
    edgesAndStubs = edges + stubs;
    shown = zones.filter(z => visibleSet.has(z.id));
    known = zones.filter(z => visited.has(z.id) && (z.dimension ?? 'surface') === dim);
    const veilR = ATLAS_CFG.reveal.radius + ATLAS_CFG.reveal.feather;
    veilClip = '';
    if (!lens.omniscient) {
      for (const z of shown) {
        veilClip += `<circle cx="${z.map.x}" cy="${z.map.y}" r="${veilR}"/>`;
        for (const b of z.berths ?? []) veilClip += `<circle cx="${b.x}" cy="${b.y}" r="${veilR}"/>`;
      }
    }
    this.mapGraphCache = {
      world,
      key: graphCacheKey,
      edgesAndStubs,
      nodes,
      cards,
      veilClip,
      shown,
      known,
      visibleSet,
    };
    }
    const seen = (z: ZoneDef): boolean => visibleSet.has(z.id);

    // World-sim overlays: drifting weather fronts and faction territory.
    // Washes sit under the roads/nodes; contest badges ride on top. Territory
    // only paints ground you've charted; the sky (weather) drifts everywhere.
    // SURFACE ONLY: the world-sim doesn't govern other dimensions (hell zones
    // never seed it — see chartFrontier), so its fronts/territory/biome wash
    // must not drift over the underworld tab.
    const hiddenLayers = new Set(this.mapLayersOff);
    if (painted) hiddenLayers.add('biomefield');
    const allLayers = world.sim.mapLayers(known, dim, hiddenLayers);
    // The painted chart IS the biome layer: the flat wash + its river threads
    // stand down under it (their chip too); the atlas chips take their place.
    const chipLayers = painted ? allLayers.filter(l => l.id !== 'biomefield') : allLayers;
    const layers = chipLayers.filter(l => !this.mapLayersOff.has(l.id));
    // WASH INTENSITY (Settings.mapWash — rails in MAP_CFG.wash): every overlay
    // WASH rides one alpha-slope filter, so the territory gradient can be
    // dimmed for a clean chart or CRANKED to read a warfront's exact reach
    // (the QA dial that ships). Badges/sigils/markers (the over layers) never
    // scale. Always mounted (slope 1 = the authored look) so the slider
    // live-tunes the standing SVG without a rebuild under the pointer.
    const washMul = this.getSettings().mapWash;
    const simUnder = `<defs><filter id="map-wash-fx"><feComponentTransfer>`
      + `<feFuncA type="linear" slope="${washMul.toFixed(2)}"/></feComponentTransfer></filter></defs>`
      + `<g filter="url(#map-wash-fx)">${layers.map(l => l.under).join('')}</g>`;
    const simOver = layers.map(l => l.over).join('');

    // NON-SURFACE SUBSTRATE WASH: another dimension's map paints its OWN biome
    // palette over the visible box (hell reads as rift/volcanic/flesh ground).
    // The SURFACE needs nothing here — its biome-field sim overlay paints land
    // AND the imposed OCEAN biome in one wash (the sea is a biome, not an
    // overlay stacked on a land heat-map).
    let ocean = '';
    // The painted chart rides the ATLAS LAYER (synced in place by syncAtlas —
    // never part of this html); the classic non-surface wash stays here.
    if (!painted && dim !== 'surface') {
      const xs0 = zones.filter(z => seen(z)).map(z => z.map.x);
      const ys0 = zones.filter(z => seen(z)).map(z => z.map.y);
      if (xs0.length) {
        const pad = 320;
        const spanW = Math.max(...xs0) - Math.min(...xs0) + pad * 2;
        const spanH = Math.max(...ys0) - Math.min(...ys0) + pad * 2;
        // The step climbs a LADDER (130 × 2^k, ≤ ~4096 cells) so a run that
        // charts far and wide coarsens the wash instead of growing the sweep
        // unbounded — and, unlike a continuous formula, the lattice holds
        // PERFECTLY STILL between doublings (origins snap below): charting new
        // ground only adds rows/columns, it never re-tiles the whole wash.
        let step = 130;
        while (spanW / step > 64 || spanH / step > 64) step *= 2;
        // Snap the origin to the step lattice: growth only ADDS rows/columns,
        // so existing rects (and the cache key) hold still between charts.
        const ox0 = Math.floor((Math.min(...xs0) - pad) / step) * step;
        const oy0 = Math.floor((Math.min(...ys0) - pad) / step) * step;
        const ox1 = Math.max(...xs0) + pad, oy1 = Math.max(...ys0) + pad;
        // The dimension field is PURE per seed — the wash changes only when the
        // box (or tab) does, yet refreshMap rebuilds twice a second. Cache on
        // the box; seed in the key because a Start New Game re-rolls the world
        // while this Panels instance (and its cache) lives on.
        const key = `${dim},${world.sim.biomeField.fieldSeed},${ox0},${oy0},${ox1.toFixed(0)},${oy1.toFixed(0)},${step}`;
        if (this.oceanCache?.key === key) {
          ocean = this.oceanCache.svg;
        } else {
          for (let y = oy0; y <= oy1; y += step) {
            for (let x = ox0; x <= ox1; x += step) {
              const info = BIOMES[world.dimensionBiomeAtMap(dim, { x: x + step / 2, y: y + step / 2 })];
              if (!info) continue;
              // Honor the per-biome wash lever (surface parity): a course-
              // painted artery pops against the palette wash instead of every
              // biome flattening to one hardcoded opacity.
              ocean += `<rect x="${x}" y="${y}" width="${step}" height="${step}" fill="${info.mapColor}" opacity="${(info.washOpacity ?? 0.12).toFixed(2)}"/>`;
            }
          }
          this.oceanCache = { key, svg: ocean };
        }
      }
    }

    // MAP MARKERS: one generic pass over every registered source (quest "?",
    // corpse skull, …). 'charted' markers gate on a visited anchor (no spoilers);
    // 'always' markers (the quest target) pierce the fog. Adding a marker is a
    // registerMarkerSource() call — no edit here. Anchors on a zone node, or a
    // raw coordinate when the target isn't yet a charted node.
    // Markers are PAINT (the interactivity contract — ui/mapConfig.ts): the
    // whole layer renders inside a pointer-transparent group below, so a badge
    // on a zone passes hover/click/travel straight through to the node
    // geometry beneath it, and its words (title/detail) reach the player
    // through the ZONE PANE's marker fold (world/zoneInfo.ts) — never a
    // native tooltip fighting the hover card.
    this.mapBearings = [];
    this.mapMarkersByZone.clear();
    this.mapMarkersSynced = true;
    for (const m of collectMarkers(world)) {
      if (m.zoneId) {
        let bucket = this.mapMarkersByZone.get(m.zoneId);
        if (!bucket) { bucket = []; this.mapMarkersByZone.set(m.zoneId, bucket); }
        bucket.push(m);
      }
      const node = m.zoneId ? world.zoneMap[m.zoneId] : undefined;
      if ((node?.dimension ?? m.dimension ?? 'surface') !== dim) continue;
      if (m.fog === 'charted' && (!node || !visited.has(node.id))) continue;
      const at = node?.map ?? m.coord;
      if (!at) continue;
      this.mapBearings.push({ marker: m, ...at, unknown: !lens.omniscient && (node ? !seen(node) : !m.knownPosition) });
    }

    const home = zones.find(z => visited.has(z.id))?.map ?? { x: 0, y: 0 };
    const nextBox = explorationMapBounds(zones, visited, world.surveyed, home, lens.omniscient);
    if (lens.omniscient) for (const l of layers) for (const p of l.extent) {
      const maxX = Math.max(nextBox.minX + nextBox.w, p.x + 95);
      const maxY = Math.max(nextBox.minY + nextBox.h, p.y + 85);
      nextBox.minX = Math.min(nextBox.minX, p.x - 95); nextBox.minY = Math.min(nextBox.minY, p.y - 80);
      nextBox.w = maxX - nextBox.minX; nextBox.h = maxY - nextBox.minY;
    }
    if (this.mapBox.w > 1 && this.mapBoxDimension === dim) {
      this.mapPan.x += this.mapBox.minX + this.mapBox.w / 2 - (nextBox.minX + nextBox.w / 2);
      this.mapPan.y += this.mapBox.minY + this.mapBox.h / 2 - (nextBox.minY + nextBox.h / 2);
    } else this.mapPan = { x: 0, y: 0 };
    this.mapBox = nextBox;
    this.mapBoxDimension = dim;

    // Preserve side-box scroll when its live contents change.
    const prevAsideScroll = this.worldMap.querySelector<HTMLElement>('#map-aside')?.scrollTop ?? 0;
    // The SVG ASSEMBLY enforces the interactivity contract STRUCTURALLY: every
    // layer but the nodes rides a pointer-events:none group (under: ocean/
    // washes/roads/stubs; over: markers/overlay badges/name cards). Paint
    // order is unchanged — but no overlay layer, shipped or future, can ever
    // hit-test over a zone or pop a native tooltip, with zero per-overlay
    // audits (an overlay-authored <title> inside a transparent group is inert
    // markup: no hit target, no tooltip).
    const html = `
      ${this.closeGlyphHtml()}<h2>World Map
        <span style="float:right;color:#8a8678;font-size:11px;font-weight:normal">
          <span class="map-zoom-grp">
            <button class="map-zoom" data-mz="out" title="zoom out">−</button>
            <button class="map-zoom" data-mz="reset" title="reset zoom">100%</button>
            <button class="map-zoom" data-mz="in" title="zoom in">＋</button>
          </span>
          &nbsp; <span id="map-charted"></span> charted · <span style="color:#5ad8d8">◆</span> = travel</span></h2>
      <div id="map-tabs"></div>
      <div style="font-size:11px;color:#9ab0c8;margin:-4px 0 6px 0"><span id="map-status"></span>
        <span style="color:#6a6a78"> · scroll to zoom, drag to pan · hover a zone, click to pin</span></div>
      <div id="map-chips"></div>
      <div id="map-here" style="font-size:10px;color:#8a8678;margin:-3px 0 5px 0;height:13px;line-height:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" hidden></div>
      <div class="map-body">
        <svg id="world-map-svg" viewBox="0 0 100 100" style="cursor:var(--cursor-grab, grab);touch-action:none"><g id="atlas-layer" pointer-events="none"><image id="atlas-base" preserveAspectRatio="none" display="none"/><image id="atlas-window" preserveAspectRatio="none" display="none"/></g><defs><clipPath id="map-veil-clip"></clipPath></defs><g id="map-under" pointer-events="none"></g><g id="map-links" pointer-events="none"></g><g id="map-nodes"></g><g id="map-over" pointer-events="none"></g><g id="atlas-labels" pointer-events="none"></g><g id="map-cards" pointer-events="none"></g><g id="map-live-hero" pointer-events="none"></g><g id="map-bearings" pointer-events="none"></g></svg>
        <aside id="map-aside"></aside>
      </div>`;
    // Keep the shell, SVG, decoded terrain and controls mounted. Live weather,
    // clock text, pins and graph growth update only their own sections; none
    // may tear down the chart and wait for a deferred tick to put it back.
    const rebuilt = this.setPanelHtml(this.worldMap, html);
    if (rebuilt) this.atlasLabelsHtml = '';
    const section = (id: string, markup: string): boolean =>
      this.setPanelHtml(this.worldMap.querySelector(`#${id}`)!, markup);
    const text = (id: string, value: string): void => {
      const el = this.worldMap.querySelector(`#${id}`)!;
      if (el.textContent !== value) el.textContent = value;
    };
    text('map-charted', String(visited.size));
    const stratumPrefix = seamlessOffSurface && world.seamless
      ? `${world.zone.name} (${world.seamless.activeZ < 0
        ? `Stratum ${world.seamless.activeZ}${overHostDef ? ` · Beneath ${overHostDef.name}` : ''}`
        : `Upper Floor +${world.seamless.activeZ}${overHostDef ? ` · Above ${overHostDef.name}` : ''}`}) · `
      : '';
    text('map-status', stratumPrefix + world.sim.hudLine(overHostDef ?? world.zone, world.time));
    this.worldMap.querySelector<HTMLElement>('#map-here')!.hidden = !lens.cursorRead;
    if (section('map-tabs', this.mapTabsHtml())) this.wireMapTabs(this.worldMap.querySelector('#map-tabs')!);
    if (section('map-chips', this.mapLayerChipsHtml(chipLayers, painted ? ATLAS_LAYER_CHIPS : []))) {
      this.wireMapTabs(this.worldMap.querySelector('#map-chips')!);
    }
    if (rebuilt || !graphHit) {
      section('map-veil-clip', veilClip);
      const under = this.worldMap.querySelector('#map-under')!;
      if (veilClip) under.setAttribute('clip-path', 'url(#map-veil-clip)');
      else under.removeAttribute('clip-path');
    }
    section('map-under', ocean + simUnder);
    if (rebuilt || !graphHit) {
      section('map-links', edgesAndStubs);
    }
    section('map-over', simOver);
    if (rebuilt || !graphHit) {
      section('map-cards', cards);
      section('map-nodes', nodes);
    }
    this.syncMapLive(world, prevAsideScroll);
    if (rebuilt) this.wireMapControls();
  }

  /** THE STANDING CHART's live sync — everything the map's html deliberately
   *  leaves out, applied IN PLACE on the standing SVG: the viewBox (zoom +
   *  pan), the zoom label, the hovered name card, the side box's text and the
   *  atlas rasters. Runs after every refresh, rebuilt or not — so a hover, a
   *  zoom, a pan or a chart tick never rebuilds the node graph. */
  private syncMapLive(world: World, asideScroll: number): void {
    const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
    if (!svg) return;
    this.resetAtlasContext(svg, world);
    svg.setAttribute('viewBox', this.mapViewBox());
    this.syncMapBearings(svg);
    const lbl = this.worldMap.querySelector<HTMLElement>('[data-mz="reset"]');
    if (lbl) lbl.textContent = mapZoomLabel(this.mapZoom);
    this.showZoneCard(svg, this.hoveredZone, true);
    const liveHeroG = svg.querySelector<SVGGElement>('#map-live-hero');
    if (liveHeroG) {
      const showLive = !!(world.seamlessSurfaceActive && world.seamless
        && (this.mapDimension ?? (world.zone.dimension ?? 'surface')) === 'surface');
      if (showLive) {
        const lp = world.seamless!.liveMapPos();
        const cx = lp.x.toFixed(1), cy = lp.y.toFixed(1);
        const az = world.seamless!.activeZ;
        if (az < 0) {
          this.setPanelHtml(liveHeroG,
            `<circle cx="${cx}" cy="${cy}" r="7.2" fill="#204858" fill-opacity="0.28" stroke="#7ad4e8" stroke-opacity="0.82" stroke-width="1.2" stroke-dasharray="2.4 1.8"/>`
            + `<circle cx="${cx}" cy="${cy}" r="2.8" fill="#b8f2ff" stroke="#102430" stroke-width="1.1"/>`);
        } else if (az > 0) {
          this.setPanelHtml(liveHeroG,
            `<circle cx="${cx}" cy="${cy}" r="7.0" fill="#ffd700" fill-opacity="0.22" stroke="#ffe39f" stroke-opacity="0.85" stroke-width="1.2"/>`
            + `<circle cx="${cx}" cy="${cy}" r="2.9" fill="#fff8d6" stroke="#2c2008" stroke-width="1.1"/>`);
        } else {
          this.setPanelHtml(liveHeroG,
            `<circle cx="${cx}" cy="${cy}" r="6.5" fill="#ffd700" fill-opacity="0.22" stroke="#ffd700" stroke-opacity="0.55" stroke-width="1"/>`
            + `<circle cx="${cx}" cy="${cy}" r="2.8" fill="#fff2b2" stroke="#2c2008" stroke-width="1.1"/>`);
        }
      } else {
        this.setPanelHtml(liveHeroG, '');
      }
    }
    const aside = this.worldMap.querySelector<HTMLElement>('#map-aside');
    if (aside) {
      const next = this.zoneBoxHtml(world);
      if (aside.childElementCount === 0 || next !== this.asideHtml) {
        this.asideHtml = next;
        aside.innerHTML = next;
        aside.scrollTop = asideScroll;
      }
    }
    if (performance.now() < this.atlasInteractionUntil) this.scheduleAtlasTick();
    else this.syncAtlas(svg);
  }

  /** Flip a hover-revealed name card in place. Fixed cards (towns, the pin,
   *  always-mode, you-are-here) carry data-fixed and never flip. */
  private showZoneCard(svg: SVGSVGElement, zid: string | null, show: boolean): void {
    if (!zid) return;
    const card = svg.querySelector<SVGGElement>(`.zone-card[data-zl="${zid}"]:not([data-fixed])`);
    if (!card) return;
    if (show) card.removeAttribute('display');
    else card.setAttribute('display', 'none');
  }

  /** THE ATLAS INPUTS: the BASE chart (the whole known country) and, zoomed
   *  past the threshold, the zoom WINDOW (the view with a margin) — both keyed
   *  on the dimension, the box, the layer chips, the known set and the lens,
   *  so a raster asked for again comes straight back from the painter's
   *  cache. The known set is THE KNOWLEDGE LAW's read (World.visible) unless
   *  the dev lens is omniscient. */
  private atlasInputs(world: World, dim: string): { preview: AtlasChartInput; base: AtlasChartInput; window: AtlasChartInput | null } | null {
    const lens = MAP_LENS;
    const reveal: { x: number; y: number }[] = [];
    for (const z of Object.values(world.zoneMap)) {
      if ((z.dimension ?? 'surface') !== dim) continue;
      if (!lens.omniscient && !world.visible(z)) continue;
      reveal.push({ ...z.map });
      for (const b of z.berths ?? []) reveal.push({ ...b });
    }
    if (!reveal.length) return null;
    const pad = ATLAS_CFG.reveal.radius + ATLAS_CFG.reveal.feather + 60;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of reveal) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const snap = 160;
    const full = {
      minX: Math.floor((minX - pad) / snap) * snap, minY: Math.floor((minY - pad) / snap) * snap,
      maxX: Math.ceil((maxX + pad) / snap) * snap, maxY: Math.ceil((maxY + pad) / snap) * snap,
    };
    const seed = world.sim.biomeField.fieldSeed;
    const surface = dim === 'surface';
    const sig = reveal.map(p => `${p.x},${p.y}`).join(';');
    const off = (id: string): boolean => this.mapLayersOff.has(id);
    const layers = { relief: !off('atlas:relief'), rivers: !off('atlas:rivers'), features: !off('atlas:features'), glyphs: !off('atlas:glyphs') };
    const tag = [dim, seed, atlasRevision(), reveal.length, sig, +layers.relief, +layers.rivers, +layers.features, +layers.glyphs,
      lens.omniscient ? 'all' : 'veil', surface ? world.sim.biomeField.warpSignature() : ''].join('|');
    const anchorsCopy: Record<string, { x: number; y: number } | null> = {};
    for (const [k, v] of Object.entries(CLIMATE_CFG.anchors)) anchorsCopy[k] = v ? { x: v.x, y: v.y } : null;
    const gateId = surface ? undefined : dimensionDef(dim).entry?.gate.id;
    const gateZone = gateId ? world.zoneMap[gateId] : undefined;
    const workerSpec: AtlasWorkerSpec = {
      dim,
      seed,
      origin: { x: CLIMATE_CFG.origin.x, y: CLIMATE_CFG.origin.y },
      anchors: anchorsCopy,
      warps: surface ? world.sim.biomeField.warpsSnapshot() : [],
      gateAnchor: gateZone ? { x: gateZone.map.x, y: gateZone.map.y } : undefined,
    };
    const make = (box: AtlasChartInput['box'], lane: string): AtlasChartInput => {
      const min = { x: box.minX, y: box.minY }, max = { x: box.maxX, y: box.maxY };
      const maxPx = lane === 'preview' ? MAP_CFG.mapPerformance.previewMaxPx
        : lane === 'base' ? MAP_CFG.mapPerformance.baseMaxPx : ATLAS_CFG.raster.maxPx;
      const key = `${lane}/${maxPx}|${box.minX},${box.minY},${box.maxX},${box.maxY}|${tag}`;
      return this.atlasInputsMemo.get(world, key, () => ({
        key, maxPx,
        box, seed, reveal, layers, noVeil: lens.omniscient,
        biomeAt: surface ? (c) => world.sim.biomeField.composedBiome(c).biome : (c) => world.dimensionBiomeAtMap(dim, c),
        elevAt: surface ? (c) => elevationAt(c, seed) : null,
        kindAt: surface ? (c) => world.continentAtMap(c).kind : () => 'land',
        rivers: [],
        features: [],
        resolveGeo: () => ({
          rivers: surface && layers.rivers ? riverPathsInRect(min, max, seed) : [],
          features: surface && layers.features ? featuresInRect(min, max, seed) : [],
        }),
        worker: workerSpec,
      }));
    };
    // THE ZOOM WINDOW (ATLAS_CFG.raster): zoomed in past the threshold, the
    // view with a margin renders at full resolution OVER the base; the window
    // snaps to a coarse lattice so small pans re-use its raster.
    let window: AtlasChartInput | null = null;
    const viewSide = MAP_CFG.viewport.startSide / this.mapZoom;
    if (Math.max(this.mapBox.w, this.mapBox.h) / viewSide >= ATLAS_CFG.raster.zoomWindowFrom && this.mapBox.w > 1) {
      const side = viewSide;
      const cx = this.mapBox.minX + this.mapBox.w / 2 + this.mapPan.x;
      const cy = this.mapBox.minY + this.mapBox.h / 2 + this.mapPan.y;
      const half = side * 0.5 * ATLAS_CFG.raster.zoomWindowPad;
      const snapW = Math.max(40, Math.round(side * 0.25 / 40) * 40);
      const wb = {
        minX: Math.max(full.minX, Math.floor((cx - half) / snapW) * snapW),
        minY: Math.max(full.minY, Math.floor((cy - half) / snapW) * snapW),
        maxX: Math.min(full.maxX, Math.ceil((cx + half) / snapW) * snapW),
        maxY: Math.min(full.maxY, Math.ceil((cy + half) / snapW) * snapW),
      };
      if (wb.maxX - wb.minX > 40 && wb.maxY - wb.minY > 40) window = make(wb, 'window');
    }
    return { preview: make(full, 'preview'), base: make(full, 'base'), window };
  }

  /** THE ATLAS LAYER, synced in place: the BASE raster (the whole known
   *  country) always stands; the zoom WINDOW overlays it crisp when zoomed
   *  in — while a window builds, the last one stays where it still helps and
   *  the base covers the rest, so panning never shows blank ground. Labels
   *  print from the base (the complete set). A build in flight schedules its
   *  own next tick — nothing here ever rebuilds the panel's html. */
  private syncAtlas(svg: SVGSVGElement): void {
    const base = svg.querySelector<SVGImageElement>('#atlas-base');
    const win = svg.querySelector<SVGImageElement>('#atlas-window');
    const labels = svg.querySelector<SVGGElement>('#atlas-labels');
    if (!base || !win || !labels) return;
    const world = this.getWorld();
    const painted = this.getSettings().mapChart === 'painted';
    this.resetAtlasContext(svg, world);
    const inputs = painted ? this.atlasInputs(world, this.mapDimension) : null;
    if (!inputs) {
      base.setAttribute('display', 'none');
      win.setAttribute('display', 'none');
      if (this.atlasLabelsHtml) { labels.innerHTML = ''; this.atlasLabelsHtml = ''; }
      this.atlasShown = { base: '', window: '' };
      return;
    }
    // A job for a raster nobody wants any more (a window the view has left)
    // is dropped, so the wanted one starts at once.
    atlasKeep(inputs.window ? [inputs.preview.key, inputs.base.key, inputs.window.key] : [inputs.preview.key, inputs.base.key]);
    const place = (el: SVGImageElement, r: AtlasRaster): void => {
      if (el.getAttribute('href') !== r.href) el.setAttribute('href', r.href);
      el.setAttribute('x', r.x.toFixed(1)); el.setAttribute('y', r.y.toFixed(1));
      el.setAttribute('width', r.w.toFixed(1)); el.setAttribute('height', r.h.toFixed(1));
      el.removeAttribute('display');
    };
    let building = false;
    const started = performance.now();
    const preview = atlasChart(inputs.preview, ATLAS_CFG.raster.budgetMs);
    const baseBudget = ATLAS_CFG.raster.budgetMs - (performance.now() - started);
    const b = preview.raster && baseBudget > 0 ? atlasChart(inputs.base, baseBudget)
      : { raster: atlasRaster(inputs.base.key), building: true };
    building ||= preview.building;
    building ||= b.building;
    const baseR = b.raster ?? preview.raster ?? (this.atlasShown.base ? atlasRaster(this.atlasShown.base) : null);
    if (baseR) { place(base, baseR); this.atlasShown.base = baseR.key; }
    if (inputs.window) {
      const remaining = ATLAS_CFG.raster.budgetMs - (performance.now() - started);
      const w = remaining > 0 ? atlasChart(inputs.window, remaining) : { raster: atlasRaster(inputs.window.key), building: true };
      building ||= w.building;
      const winR = w.raster ?? (this.atlasShown.window ? atlasRaster(this.atlasShown.window) : null);
      if (winR) { place(win, winR); this.atlasShown.window = winR.key; }
      else win.setAttribute('display', 'none');
    } else {
      win.setAttribute('display', 'none');
      this.atlasShown.window = '';
    }
    let html = '';
    if (baseR) {
      for (const l of baseR.labels) {
        html += `<text x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}" text-anchor="middle" font-size="${ATLAS_CFG.labels.font}"`
          + ` font-style="italic" fill="${l.color}" stroke="#0b0b12" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round">${esc(l.text)}</text>`;
      }
    }
    if (html !== this.atlasLabelsHtml) { labels.innerHTML = html; this.atlasLabelsHtml = html; }
    if (building) this.scheduleAtlasTick();
  }

  /** Incompatible views clear immediately, before the deferred painter runs.
   *  Ordinary refreshes preserve the displayed pixels and labels. */
  private resetAtlasContext(svg: SVGSVGElement, world: World): void {
    const context = `${this.mapDimension}/${world.sim.biomeField.fieldSeed}/${MAP_LENS.omniscient}/${this.getSettings().mapChart}/${atlasRevision()}`;
    if (this.atlasWorld === world && this.atlasContext === context) return;
    this.atlasWorld = world; this.atlasContext = context;
    this.atlasShown = { base: '', window: '' }; this.atlasLabelsHtml = '';
    for (const el of svg.querySelectorAll('#atlas-base, #atlas-window')) {
      el.removeAttribute('href'); el.setAttribute('display', 'none');
    }
    svg.querySelector('#atlas-labels')!.replaceChildren();
  }

  /** One bounded painter tick: advance the job in flight and re-sync the
   *  standing SVG's atlas layer; re-arms itself while a build is in flight. */
  private scheduleAtlasTick(): void {
    if (this.chartTimer) return;
    this.chartTimer = window.setTimeout(() => {
      this.chartTimer = 0;
      if (!this.mapOpen || this.mapTab !== 'map' || document.hidden) return;
      if (performance.now() < this.atlasInteractionUntil) { this.scheduleAtlasTick(); return; }
      const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
      if (svg) this.syncAtlas(svg);
    }, MAP_CFG.mapPerformance.tickMs);
  }

  /** THE CURSOR READ (#map-here — THE DEV LENS only): the ground under the
   *  pointer, from the same fields the chart paints — biome, elevation, the
   *  climate bands' own words, and any feature within reach. The honest
   *  chart carries the same read per ZONE in the side box (the ground row). */
  private updateMapHere(svg: SVGSVGElement, e: PointerEvent | null): void {
    const el = this.worldMap.querySelector<HTMLElement>('#map-here');
    if (!el) return;
    if (!e) { el.textContent = ''; return; }
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const c = { x: pt.x, y: pt.y };
    const world = this.getWorld();
    const dim = this.mapDimension;
    const parts: string[] = [];
    if (dim === 'surface') {
      const seed = world.sim.biomeField.fieldSeed;
      const biome = world.sim.biomeField.composedBiome(c).biome;
      parts.push(BIOMES[biome]?.label ?? biome);
      if (world.continentAtMap(c).kind !== 'ocean') {
        const cl = climateAt(c, seed);
        parts.push('elevation ' + cl.elevation.toFixed(2));
        parts.push(...climateWords(cl));
      }
      for (const h of featuresAt(c, seed)) parts.push(h.def.icon + ' ' + h.feature.name + ' (' + h.def.label + ')');
    } else {
      const biome = world.dimensionBiomeAtMap(dim, c);
      parts.push(BIOMES[biome]?.label ?? biome);
    }
    el.textContent = 'here: ' + parts.join(' · ');
  }

  /** The Map | Quests tab row (shared by both views of the world-map panel). */
  private mapTabsHtml(): string {
    const tab = (id: 'map' | 'quests', label: string): string =>
      `<button class="book-tab ${this.mapTab === id ? 'active' : ''}" data-mtab="${id}">${label}</button>`;
    // DIMENSION TABS (the PoE Acts pattern): appear once a run has breached a
    // second worldmass — each tab is its own explorable map to flip through.
    const world = this.getWorld();
    let dims = '';
    if (this.mapTab === 'map' && world.discoveredDimensions.size > 1) {
      dims = [...world.discoveredDimensions].map(id => {
        const d = dimensionDef(id);
        return `<button class="book-tab ${this.mapDimension === id ? 'active' : ''}"
          data-mdim="${id}" style="color:${this.mapDimension === id ? d.color : ''}">${d.label}</button>`;
      }).join('');
      dims = `<span style="margin-left:14px;border-left:1px solid #3a3a4e;padding-left:10px">${dims}</span>`;
    }
    return `<div class="book-tabs" style="margin:2px 0 6px 0">${tab('map', 'Map')}${tab('quests', 'Quests')}${dims}</div>`;
  }

  private wireMapTabs(root: ParentNode = this.worldMap): void {
    root.querySelectorAll<HTMLButtonElement>('.book-tab[data-mtab]').forEach(btn => {
      btn.addEventListener('click', () => { this.mapTab = btn.dataset.mtab as 'map' | 'quests'; this.refreshMap(); });
    });
    root.querySelectorAll<HTMLButtonElement>('.book-tab[data-mdim]').forEach(btn => {
      btn.addEventListener('click', () => { this.mapDimension = btn.dataset.mdim!; this.refreshMap(); });
    });
    root.querySelectorAll<HTMLButtonElement>('button[data-mlayer]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.mlayer!;
        if (this.mapLayersOff.has(id)) this.mapLayersOff.delete(id); else this.mapLayersOff.add(id);
        this.refreshMap();
      });
    });
    // THE WASH SLIDER: live-tune the standing SVG's filter slope (no rebuild
    // under the pointer — the auto-refresh holds while dragging), persist on
    // release. The filter is always mounted, so every input lands instantly.
    const washEl = root.querySelector<HTMLInputElement>('#map-wash-mul');
    if (washEl) {
      washEl.addEventListener('pointerdown', () => { this.mapWashDragging = true; });
      washEl.addEventListener('input', () => {
        const st = this.getSettings();
        st.mapWash = +washEl.value;
        this.worldMap.querySelector('#map-wash-fx feFuncA')?.setAttribute('slope', st.mapWash.toFixed(2));
        const val = this.worldMap.querySelector<HTMLElement>('#map-wash-val');
        if (val) { val.textContent = `${st.mapWash.toFixed(2)}×`; val.style.color = st.mapWash !== 1 ? '#b8d8a8' : '#6a6a78'; }
      });
      const release = (): void => { this.mapWashDragging = false; this.saveSettings(); this.refreshMap(); };
      washEl.addEventListener('pointerup', release);
      washEl.addEventListener('change', release);
    }
  }

  /** LAYER TOGGLE CHIPS — one per sim overlay currently painting the map (plus
   *  any the user toggled off, so they can be re-lit). Auto-derived from the
   *  tagged mapLayers: a new overlay's layer gets its chip with zero edits
   *  here. The point is ATTRIBUTION — with weather/territory silenceable, a
   *  drifting front can never read as "the biome heat map changed". */
  private mapLayerChipsHtml(allLayers: { id: string; label: string; under: string; over: string }[], extra: { id: string; label: string }[] = []): string {
    const shown: { id: string; label: string }[] = [...allLayers.filter(l => l.under || l.over || this.mapLayersOff.has(l.id)), ...extra];
    if (!shown.length) return '';
    const chips = shown.map(l => {
      const off = this.mapLayersOff.has(l.id);
      return `<button data-mlayer="${esc(l.id)}" title="toggle this map layer"
        style="font-size:9px;padding:1px 7px;margin:0 3px 0 0;border-radius:8px;cursor:var(--cursor-point, pointer);
        border:1px solid ${off ? '#33333e' : '#4a4a5e'};background:${off ? '#141418' : '#22222e'};
        color:${off ? '#55555e' : '#b8b4a8'};${off ? 'text-decoration:line-through;' : ''}">${esc(l.label)}</button>`;
    }).join('');
    // The WASH slider rides the chip row: one intensity dial over every layer's
    // territory/weather wash (MAP_CFG.wash rails; Settings.mapWash persists).
    const wash = this.getSettings().mapWash;
    const washUi = `<span style="margin-left:10px;white-space:nowrap">wash
      <input id="map-wash-mul" type="range" min="${MAP_CFG.wash.min}" max="${MAP_CFG.wash.max}"
        step="${MAP_CFG.wash.step}" value="${wash}" style="width:76px;vertical-align:middle"
        title="Territory/weather wash intensity: crank it to read a warfront's exact reach and gradient; 1× is the authored look. Badges and markers never scale.">
      <span id="map-wash-val" style="color:${wash !== 1 ? '#b8d8a8' : '#6a6a78'}">${wash.toFixed(2)}×</span></span>`;
    return `<div style="font-size:9px;color:#6a6a78;margin:-2px 0 6px 0">layers: ${chips}${washUi}</div>`;
  }

  /** The QUESTS view of the map panel: the journal of active + completed quests. */
  private renderQuestsTab(world: World): void {
    const log = world.questLog();
    const discoveries = CLASSES.filter(c => world.account.pendingClassUnlocks.has(c.id));
    // Like the Vault, only expose ordinal references in markup. Capture the
    // displayed rumor in the listener so a claim cannot retarget a stale click.
    const offers=world.metaProgressionActive()?shroudedClassUnlocks(world.account):[];
    const view=offers.length?world.ledgerView():undefined;
    const rumorJournal=offers.length?`<details data-class-rumors style="padding:6px 9px;margin-bottom:6px;background:#191721">
      <summary style="color:#ebc682;cursor:pointer">Class rumors · ${offers.length} available${world.account.trackedClass?' · 1 tracked':''}</summary>
      <p style="font-size:11px;color:#ded5bd">Track one rumor on the gold bar beside XP. Complete any one deed to discover the class. Its clues become clearer as you progress.</p>
      ${offers.map((u,i)=>{
        if(u.kind!=='class')return '';
        const chosen=world.account.trackedClass===u.payload.classId;
        const read=classRumorRead(world.account,u,view);
        return `<div style="padding:8px;border-left:2px solid ${chosen?'#ffcf66':'#52435f'};margin:4px 0;background:#10101a">
          <button style="float:right;margin-left:8px" data-track-rumor="${i}" aria-pressed="${chosen}">${chosen?'Stop tracking':'Track'}</button>
          <b style="color:#ebc682">Rumor ${i+1}</b> · ${esc(read.body)}
          ${read.rows.map(r=>`<div style="font-size:11px;color:#ded5bd;margin-top:4px;clear:both">
            ${esc(r.label)} · ${Math.floor(r.frac*100)}%
            <div style="height:4px;background:#42384b;margin-top:2px"><div style="height:100%;width:${r.frac*100}%;background:#efba5d"></div></div>
          </div>`).join('')}
          ${read.detail?`<small>${esc(read.detail)}</small>`:''}</div>`;
      }).join('')}</details>`:'';
    const ascentRewardJournal = discoveries.length ? `<details style="padding:6px 9px;margin-bottom:6px;background:#191721">
      <summary style="color:#d6c1ec;cursor:pointer">New classes (${discoveries.length})</summary>
      <div style="color:#ede5d2">${discoveries.map(c => esc(c.name)).join(' · ')}</div>
      <div style="font-size:11px;color:#d8d4c8">Their Arts can now drop. ${isVaultAvailable(world.account) ? 'Unlock these classes for free in the Vault.' : 'Unlock them for free when the Vault opens.'}</div></details>` : '';
    const callings = world.meta.vocations.map(id => VOCATIONS[id]).filter(Boolean);
    const treeKey = resolveBindTokens('{bind:panelTree}', this.getSettings(), this.getPadActive?.() ?? false);
    const callingJournal = callings.length ? `<div style="padding:6px 9px;margin-bottom:6px;background:#191721">
      <b style="color:#dfcea3">Vocations</b> &nbsp; ${callings.map(v => `<span style="color:${v.color}">${esc(v.name)}</span>`).join(' · ')}
      <div style="font-size:11px;color:#d8d4c8">Find your crests at the heart of the passive tree${treeKey && treeKey !== '—' ? ' ['+esc(treeKey)+']' : ''}.</div></div>` : '';
    const badge = (c: string): string => c
      ? `<span style="font-size:9px;padding:1px 6px;border-radius:7px;background:#241f30;color:${QUEST_CATEGORY_COLORS[c as QuestCategory] ?? QUEST_CATEGORY_COLORS.campaign};margin-left:6px">${c}</span>`
      : '';
    const activeHtml = log.active.length
      ? log.active.map(e => {
        // THE READINESS LAW: the row wears the ONE standing every tell reads
        // (afield / ready / failed) and speaks THE STANDING'S WORDS — the
        // same fold the map pin and the board's card resolve through, so
        // the journal can never call a hand done that the counter refuses.
        const color = e.standing === 'ready' ? '#7ec46a' : e.standing === 'failed' ? '#d05050' : '#8a6ad0';
        const ink = e.standing === 'ready' ? '#9ed88a' : e.standing === 'failed' ? '#e8a0a0' : '#8a8678';
        const sub = e.standing === 'ready' ? `✓ ${esc(e.line)}`
          : e.standing === 'failed' ? `✗ ${esc(e.line)}`
            : e.ask ? esc(e.ask) : (e.target ? `target: ${esc(e.target)}` : 'in progress');
        return `<div style="padding:7px 9px;margin:0 0 5px 0;background:#16161e;border-left:3px solid ${color};border-radius:4px">
          <div style="font-size:12px;color:#d8d4c8">${esc(e.label)}${badge(e.category)}</div>
          <div style="font-size:10px;color:${ink};margin-top:2px">${sub}</div></div>`;
      }).join('')
      : '<div style="color:#8a8678;font-size:11px;padding:6px 2px">No active quests. Linger by the quartermaster for work.</div>';
    const doneHtml = log.completed.length
      ? log.completed.map(e => `<div style="padding:6px 9px;margin:0 0 4px 0;background:#13130f;border-left:3px solid #4a4a40;border-radius:4px;opacity:0.7">
          <div style="font-size:12px;color:#9a968a;text-decoration:line-through">${esc(e.label)}${badge(e.category)}</div></div>`).join('')
      : '<div style="color:#8a8678;font-size:11px;padding:6px 2px">None yet.</div>';
    // Preserve scroll across the 0.5s auto-refresh (else a scrolled journal snaps to
    // the top twice a second) — same pattern as the map's #map-aside.
    const rumorsOpen=this.worldMap.querySelector<HTMLDetailsElement>('[data-class-rumors]')?.open;
    const prevScroll = this.worldMap.querySelector<HTMLElement>('#quest-scroll')?.scrollTop ?? 0;
    const html = `
      ${this.closeGlyphHtml()}<h2>Quest Journal</h2>
      ${this.mapTabsHtml()}
      <div style="color:#6ad8c0;font-size:12px;padding:8px">${esc(world.odyssey.status())}</div>
      <div id="quest-scroll" style="overflow-y:auto;max-height:64vh;padding:2px 4px 8px 2px">
        ${questRewardHtml(world)}
        ${questImbueHtml(world)}
        ${callingJournal}
        ${ascentRewardJournal}
        ${rumorJournal}
        <h3 style="font-size:12px;color:#c8a8e8;margin:4px 0 6px 0">Active (${log.active.length})</h3>
        ${activeHtml}
        <h3 style="font-size:12px;color:#8a8678;margin:14px 0 6px 0">Completed (${log.completed.length})</h3>
        ${doneHtml}
        ${world.odyssey.state?.defeated.length ? `<p>Reward per Odyssey leader · ${esc(world.odyssey.leaderRewardText())}</p>` : ''}
        ${world.odyssey.clues().map(line => `<p style="color:#9ebdb5;font-size:11px">${esc(line)}</p>`).join('')}
      </div>`;
    // Same skip-if-unchanged discipline as the map view (setPanelHtml).
    if (!this.setPanelHtml(this.worldMap, html)) return;
    const qs = this.worldMap.querySelector<HTMLElement>('#quest-scroll');
    const rumors=this.worldMap.querySelector<HTMLDetailsElement>('[data-class-rumors]');
    if(rumors&&rumorsOpen)rumors.open=true;
    if (qs) qs.scrollTop = prevScroll;
    this.worldMap.querySelectorAll<HTMLButtonElement>('[data-track-rumor]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        const u=offers[Number(btn.dataset.trackRumor)];
        if(u?.kind!=='class'||!shroudedClassUnlocks(world.account).includes(u))return;
        const id=u.payload.classId;
        if(world.account.trackedClass===id)delete world.account.trackedClass;
        else world.account.trackedClass=id;
        world.accountDirty=true;
        this.refreshMap();
      });
    });
    hydrateAbilityIcons(this.worldMap);
    const questPledge = (btn: HTMLElement, act: () => void): boolean => {
      const seat = world.localSeat, before = world.lastPledge.get(seat);
      this.pledgeMotion.stop();
      act();
      const cue = world.lastPledge.get(seat);
      if (!cue || cue === before) return false;
      this.pledgeMotion.show(cue, this.worldMap, btn, () => this.mapOpen && this.mapTab === 'quests'
        && this.getWorld() === world && this.folioDrawn(this.worldMap) && world.lastPledge.get(seat) === cue);
      return cue.kind === 'pack';
    };
    this.worldMap.querySelectorAll<HTMLButtonElement>('[data-quest-reward]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (questPledge(btn, () => world.requestMeta({ t: 'questReward',
          questId: btn.dataset.questReward!, choiceId: btn.dataset.rewardChoice! }))) return;
        if (world.completedQuests.has(btn.dataset.questReward!) && world.reliquaryLesson()) {
          if (this.mapOpen) this.toggleMap();
          this.containerPane.openFromMenu('reliquary');
        } else this.refreshMap();
      });
    });
    this.worldMap.querySelectorAll<HTMLButtonElement>('[data-quest-imbue]').forEach(btn => {
      btn.addEventListener('click', () => {
        questPledge(btn, () => world.requestMeta({ t: 'questImbue', questId: btn.dataset.questImbue!,
          uid: Number(btn.dataset.itemUid), affixId: btn.dataset.affixId! }));
        this.refreshMap();
      });
    });
    this.worldMap.querySelectorAll<HTMLInputElement>('[data-reward-search]').forEach(input => {
      input.addEventListener('input', () => {
        const query = input.value.trim().toLocaleLowerCase();
        input.closest('section')?.querySelectorAll<HTMLButtonElement>('[data-quest-reward]').forEach(btn => {
          btn.hidden = !btn.textContent?.toLocaleLowerCase().includes(query);
          btn.style.display = btn.hidden ? 'none' : 'block';
        });
      });
    });
    this.wireMapTabs();
  }

  private seamlessOffSurfaceHost(world: World): ZoneDef | null {
    if (!world.seamlessSurfaceActive || !world.seamless || world.seamless.activeZ === 0) return null;
    const atPos = world.seamless.surfaceOverworldDefAt(world.player.pos.x, world.player.pos.y);
    if (atPos && world.zoneMap[atPos.id]) return atPos;
    const anchor = world.surfaceAnchorZoneId();
    return anchor ? (world.zoneMap[anchor] ?? null) : null;
  }

  /** The zone the info box is describing: the pinned zone, else the hovered zone,
   *  else the zone the player stands in (or the surface host region when on a
   *  Seamless subterranean / upper Z-level). */
  private boxZoneId(world: World): string {
    const pick = this.pinnedZone ?? this.hoveredZone;
    if (pick && world.zoneMap[pick]) return pick;
    const overHost = this.seamlessOffSurfaceHost(world);
    if (overHost && !world.zoneMap[world.zone.id]) return overHost.id;
    return world.zone.id;
  }

  /** Render the right-hand zone-info box for the current selection. Pure HTML —
   *  the icons reuse each event's map glyph/colour for instant correspondence. */
  private zoneBoxHtml(world: World): string {
    const zoneId = this.boxZoneId(world);
    const zone = world.zoneMap[zoneId];
    const charted = world.visited.has(zoneId);
    // RECON parity with the chart: a surveyed zone shows its real name and
    // identity here too — the old visited-only gate said '???' in the box
    // while the map plainly printed the name beside it.
    const scouted = !charted && (world.surveyed.has(zoneId) || MAP_LENS.omniscient);
    const revealed = (charted || scouted) && !!zone;
    const name = revealed ? zone!.name : '???';
    const pinned = this.pinnedZone === zoneId;
    // IDENTITY CHIPS — what this ground IS at a glance, mirroring the chart's
    // own glyphs: kind (Town), biome · monster level, waypoint, port.
    const kd = revealed ? zoneKindOf(zone!) : undefined;
    const bi = revealed ? biomeOf(zone!) : null;
    const chips: string[] = [];
    if (kd) {
      const kc = kd.ring?.color ?? '#ffd700';
      chips.push(`<span class="zi-chip" style="color:${kc};border-color:${kc}">${kd.glyph ? esc(kd.glyph.char) + ' ' : ''}${esc(kd.label)}${kd.subLabel ? ` — ${esc(kd.subLabel)}` : ''}</span>`);
    } else if (revealed) {
      // Plain level line — the ask itself (endless waves included) now lives
      // on the OBJECTIVE chip below, so the two never say the same thing.
      // The SUB-BIOME face (ZoneDef.variantName) surfaces HERE and only here
      // — the bare-name law keeps it off the walking name; the map supplies
      // the exact typing deliberately.
      const face = zone!.variantName ? `${esc(zone!.variantName)} · ` : '';
      chips.push(`<span class="zi-chip">${bi ? esc(bi.label) + ' · ' : ''}${face}monster lv ${zone!.level}</span>`);
    }
    // THE OBJECTIVE READ — "what this ground asks", straight from the data
    // vocabulary (objectiveRead / OBJECTIVE_READS, data/zones.ts). Same fog
    // gate as the name; 'safe' stays silent (the kind chip already says
    // sanctuary). WALKED ground names a lair's master; merely scouted ground
    // keeps the mystery. A sealing ask says so — the one fact that reroutes a
    // run — and a met one wears its ✓.
    if (revealed && zone!.objective.kind !== 'safe') {
      const o = zone!.objective;
      const or = objectiveRead(o);
      const done = world.completedObjectives.has(zoneId);
      const bossName = o.kind === 'boss' && charted ? MONSTERS[o.id]?.name : undefined;
      const label = bossName ? `${or.read}: ${bossName}` : or.read;
      const tail = done ? ' ✓' : objectiveSeals(o) ? ' · exits seal' : '';
      chips.push(`<span class="zi-chip"${done ? ' style="color:#7ec46a;border-color:#3a5a3e"' : ''}>${esc(or.glyph)} ${esc(label)}${esc(tail)}</span>`);
    }
    if (world.discoveredWaypoints.has(zoneId)) {
      chips.push(`<span class="zi-chip" style="color:#5ad8d8;border-color:#3a7a7a">◆ waypoint${zoneId !== world.zone.id ? ' — click its node to travel' : ''}</span>`);
    }
    if (revealed && zone!.port) {
      // The sea fabric's identity chip: which WATER this harbor serves, and
      // whether it's the sea's haven (world.seaNameOf re-derives pure).
      const seaName = world.seaNameOf(zone!);
      const tier = zone!.portTier === 'haven' ? 'haven' : 'port';
      chips.push(`<span class="zi-chip" style="color:#9ad0e8;border-color:#4a7a9a">⚓ ${tier}${seaName ? ` — ${esc(seaName)}` : ''}</span>`);
      // The harborhold's standing chip (data/harborholds.ts): the town's
      // state at a glance — besieged red, burned ember, open harbor-blue.
      const hh = zone!.harborhold;
      if (hh) {
        const label = HOLD_CLASSES[hh.cls]?.label ?? hh.cls;
        chips.push(hh.state === 'besieged'
          ? `<span class="zi-chip" style="color:#e88a8a;border-color:#9a4a4a">⚔ ${esc(label)} — besieged</span>`
          : hh.state === 'fallen'
            ? `<span class="zi-chip" style="color:#e8b07a;border-color:#9a6a3a">🔥 ${esc(label)} — burned</span>`
            : `<span class="zi-chip" style="color:#9ad0e8;border-color:#4a7a9a">⚑ ${esc(label)} — open · standing ${hh.prosperity}</span>`);
      }
    }
    const overHost = this.seamlessOffSurfaceHost(world);
    const isStratumHost = !!overHost && overHost.id === zoneId && !world.zoneMap[world.zone.id];
    if (isStratumHost && world.seamless) {
      const az = world.seamless.activeZ;
      const zColor = az < 0 ? '#7ad4e8' : '#ffe39f';
      const zBorder = az < 0 ? '#356878' : '#7a6838';
      const zGlyph = az < 0 ? '▾' : '▴';
      chips.push(`<span class="zi-chip" style="color:${zColor};border-color:${zBorder}">${zGlyph} ${esc(world.zone.name)} · lv ${world.zone.level}</span>`);
    }
    const hintText = zoneId === world.zone.id
      ? 'you are here'
      : pinned
        ? 'pinned'
        : isStratumHost && !this.hoveredZone && world.seamless
          ? (world.seamless.activeZ < 0 ? `below here — ${esc(world.zone.name)}` : `above here — ${esc(world.zone.name)}`)
          : scouted
            ? 'scouted from afar, unwalked'
            : 'hovering';
    const head = `<div class="zi-zone">${esc(name)}`
      + (pinned ? ` <span class="zi-pin" data-unpin="1">📌 unpin</span>` : '')
      + `</div>`
      + `<div class="zi-hint">${hintText}</div>`
      + (chips.length ? `<div class="zi-chips">${chips.join('')}</div>` : '');

    const entries = zoneInfoFor(
      world,
      zoneId,
      this.mapMarkersSynced ? (this.mapMarkersByZone.get(zoneId) ?? []) : undefined,
    );
    if (entries.length === 0) {
      const msg = charted ? 'Nothing of note here.'
        : scouted ? 'Scouted from afar; walk its ground to learn more.'
          : 'Uncharted; explore to reveal.';
      return head + `<div class="zi-empty">${msg}</div>`;
    }
    const groups: { kind: ZoneInfoEntry['kind']; title: string }[] = [
      { kind: 'event', title: 'Events' },
      { kind: 'modifier', title: 'Modifiers' },
      { kind: 'condition', title: 'Conditions' },
    ];
    let body = '';
    for (const g of groups) {
      const rows = entries.filter(e => e.kind === g.kind);
      if (!rows.length) continue;
      body += `<div class="zi-group">${g.title}</div>`;
      for (const r of rows) {
        // A marker-mirroring row wears the SAME BADGE the chart draws (disc
        // fill + ring + glyph). Map icons are pointer-transparent paint, so
        // this row is the icon's one info surface — the correspondence must
        // be visual, not just a matching glyph.
        const icon = r.fill
          ? `<span class="zi-badge" style="background:${r.fill};border-color:${r.color ?? '#d8d4c8'};color:${r.glyphColor ?? r.color ?? '#d8d4c8'}">${esc(r.icon)}</span>`
          : `<span class="zi-icon" style="color:${r.color ?? '#d8d4c8'}">${esc(r.icon)}</span>`;
        body += `<div class="zi-row">` + icon
          + `<span class="zi-txt">${esc(r.label)}`
          + (r.detail ? ` <span class="zi-detail">— ${esc(r.detail)}</span>` : '')
          + `</span></div>`;
      }
    }
    return head + body;
  }

  /** Re-render ONLY the side box (never a full refreshMap, which would reset the
   *  hover/pan/scroll). Called from the hover/pin handlers. */
  private renderZoneBox(): void {
    const aside = this.worldMap.querySelector<HTMLElement>('#map-aside');
    if (!aside) return;
    const html = this.zoneBoxHtml(this.getWorld());
    this.asideHtml = html;
    aside.innerHTML = html;
  }

  private mapBearings: BearingTarget[] = [];
  private syncMapBearings(svg: SVGSVGElement): void {
    const layer = svg.querySelector('#map-bearings');
    if (!layer) return;
    const view = mapViewport(this.mapBox, this.mapZoom, this.mapPan);
    const world = this.getWorld();
    const origin = (world.zone.dimension ?? 'surface') === this.mapDimension
      ? (world.seamlessSurfaceActive ? world.seamless!.liveMapPos() : world.zone.map)
      : { x: view.cx, y: view.cy };
    this.setPanelHtml(layer, mapBearingsSvg(this.mapBearings, view, origin));
  }

  /** Compute the world-map viewBox from the fitted box + the live zoom/pan,
   *  clamping the pan so the window can't slide off the charted graph. */
  private mapViewBox(): string {
    const view = mapViewport(this.mapBox, this.mapZoom, this.mapPan);
    this.mapZoom = view.zoom; this.mapPan = view.pan;
    return `${(view.cx - view.side / 2).toFixed(1)} ${(view.cy - view.side / 2).toFixed(1)} ${view.side.toFixed(1)} ${view.side.toFixed(1)}`;
  }

  /** Wire the map's zoom buttons + wheel-zoom + drag-pan once per mounted
   *  shell. All gesture listeners live ON THE SVG, and pointer-capture keeps a drag alive off the
   *  edge, so we never attach a leaky window-level listener. Gesture rules
   *  (pan buttons, chord/capture-loss self-healing) live in attachPanZoom —
   *  the self-healing is what guarantees mapDragging always returns to false,
   *  so the 0.5s auto-refresh can never be wedged off permanently. */
  private wireMapControls(): void {
    const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
    if (!svg) return;
    const apply = (): void => {
      svg.setAttribute('viewBox', this.mapViewBox());
      this.syncMapBearings(svg);
      const lbl = this.worldMap.querySelector<HTMLElement>('[data-mz="reset"]');
      if (lbl) lbl.textContent = mapZoomLabel(this.mapZoom);
      // A zoom or pan re-aims the ATLAS LAYER in place (the zoom window) —
      // never a rebuild: the standing SVG stays exactly as it stands.
      this.atlasInteractionUntil = performance.now() + MAP_CFG.mapPerformance.interactionDelayMs;
      this.scheduleAtlasTick();
    };
    this.worldMap.querySelectorAll<HTMLButtonElement>('.map-zoom').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mz = btn.dataset.mz;
        const cfg = { ...PANZOOM_DEFAULTS, ...mapZoomLimits(this.mapBox) };
        if (mz === 'in') this.mapZoom = clampZoom(this.mapZoom * PANZOOM_DEFAULTS.buttonFactor, cfg);
        else if (mz === 'out') this.mapZoom = clampZoom(this.mapZoom / PANZOOM_DEFAULTS.buttonFactor, cfg);
        else { this.mapZoom = 1; this.mapPan = { x: 0, y: 0 }; }
        apply();
      });
    });
    const zoneAt = (e: Event): string | null =>
      (e.target as Element).closest('[data-zone]')?.getAttribute('data-zone') ?? null;
    // Flip a hover-revealed name card in place (no rebuild — a rebuild would
    // reset zoom/pan). Fixed cards (towns, the pin, always-mode, you-are-here)
    // carry data-fixed and never flip.
    const hoverCard = (zid: string | null, show: boolean): void => this.showZoneCard(svg, zid, show);
    attachPanZoom(svg, {
      getZoom: () => this.mapZoom,
      setZoom: (z) => { this.mapZoom = z; },
      panBy: (dx, dy) => { this.mapPan.x += dx; this.mapPan.y += dy; },
      box: () => ({ w: MAP_CFG.viewport.startSide, h: MAP_CFG.viewport.startSide }),
      apply,
      ignore: '.wp-node', // let waypoint travel-clicks through
      // HOVER preview — raise the zone's name card and update the side box (a
      // pin, if set, takes precedence inside boxZoneId, so hovering elsewhere
      // while pinned leaves the box alone; the card still follows the cursor).
      onIdleMove: (e) => {
        if (MAP_LENS.cursorRead) this.updateMapHere(svg, e);
        const zid = zoneAt(e);
        if (zid !== this.hoveredZone) {
          hoverCard(this.hoveredZone, false);
          hoverCard(zid, true);
          this.hoveredZone = zid;
          this.renderZoneBox();
        }
      },
      onLeave: () => {
        if (MAP_LENS.cursorRead) this.updateMapHere(svg, null);
        if (this.hoveredZone !== null) {
          hoverCard(this.hoveredZone, false);
          this.hoveredZone = null;
          this.renderZoneBox();
        }
      },
      // CLICK a zone to PIN it (toggle) — so the cursor can leave to scroll the box.
      // Drag-ending clicks are already swallowed by attachPanZoom; waypoint nodes
      // keep their travel click. Pin flips a node highlight, so a full refresh is OK
      // here (it's a click, not the hover path) and preserves zoom/pan.
      onClick: (e) => {
        if ((e.target as Element).closest('.wp-node')) return;
        const zid = zoneAt(e);
        if (!zid) return;
        this.pinnedZone = this.pinnedZone === zid ? null : zid;
        this.refreshMap();
      },
      onDragState: (d) => { this.mapDragging = d; },
    }, { ...PANZOOM_DEFAULTS, minZoom: Number.MIN_VALUE, maxZoom: 1 });

    // UNPIN via the box's "unpin" affordance (delegated once on the aside,
    // retained with the map shell).
    const aside = this.worldMap.querySelector<HTMLElement>('#map-aside');
    aside?.addEventListener('click', (e) => {
      if ((e.target as Element).closest('[data-unpin]')) { this.pinnedZone = null; this.refreshMap(); }
    });
  }

  // ------------------------------------------------------------ death screen

  // What main.ts hands the death screen: the reckoning's appraisal
  // (world.reckonRunEssence), the journey score, and the chronicle standing
  // (null = a sealed stage's conclusion, off the board).
  // Exported as a type so the host flow and this screen can never drift.

  private mountSagaImpression(impression?: import('../data/sagaArt').SagaImpression | null): void {
    const body = this.deathScreen.querySelector<HTMLElement>('.death-content');
    if (!body || !impression) return;
    const badge = document.createElement('canvas');
    badge.className = 'saga-impression';
    badge.width = 144; badge.height = 100;
    badge.setAttribute('role', 'img');
    badge.setAttribute('aria-label', impression.title);
    badge.title = impression.title;
    const brush = badge.getContext('2d');
    if (!brush) return;
    brush.translate(badge.width / 2, badge.height / 2);
    brush.scale(2.9, 2.9);
    paintSagaDeed(brush, impression.sign, .96);
    (body.querySelector(':scope > div:first-child') ?? body).prepend(badge);
  }

  /** Remote players resume their existing class pick after inspecting their own fall. */
  showGuestDeath(recap: DeathRecap | undefined, onContinue: () => void, impression?: import('../data/sagaArt').SagaImpression): void {
    this.hideAll();
    const next = mountDeathEpilogue(this.deathScreen, 'YOU HAVE DIED', recap ? fatalEventTitle(recap) : '',
      'Choose next character', recap ? [{ recap }] : []);
    this.mountSagaImpression(impression);
    this.deathScreen.classList.remove('hidden');
    next.onclick = onContinue;
  }

  /** The party's appraisal leads to the Reckoning and then to onDone. */
  showDeath(reck: RunReckoning, onDone: () => void, revealSec = 0): void {
    this.hideAll();
    const world = this.getWorld();
    const acc = this.getAccount();
    // RETIREMENT is the death flow wearing its good clothes: same appraisal,
    // same reckoning — but the character walked, and the copy says so.
    // THE FALL (the resurrection covenant) is the death flow keeping the
    // body: the vessel persists, fallen, and the copy points at the Vault.
    const retired = world.runEndReason === 'retire';
    const fell = world.runEndReason === 'fall';
    const fallFee = fell
      ? acc.roster.find(r => r.charId === world.meta.charId)?.fallen?.fee ?? null
      : null;
    const title = retired ? 'RETIRED FROM THE WAKE' : fell ? 'THE VESSEL FALLS' : 'YOU HAVE DIED';
    const hereName = world.regionDefAt(world.player.pos).name;
    const deed = retired
      ? `hangs up the blade at ${hereName}, and joins the mercenary roster (${acc.mercRoster.length} retired)`
      : `fell in ${reck.zoneName ?? hereName}`;
    const who = world.meta.name !== world.meta.classDef.name ? `${esc(world.meta.name)} — ` : '';
    const heroes = world.seats.filter(s => s === world.localSeat || s.couch);
    const recaps = world.runEndReason === 'death' || fell ? heroes.flatMap(s => {
      const recap = s.actor.woundHistory?.recap;
      return recap ? [{ recap, hero: heroes.length > 1 ? s.meta.name : undefined }] : [];
    }) : [];
    const rowHtml = (r: { id: EssenceId; count: number; worth: number; value: number }): string => {
      const e = ESSENCES[r.id];
      return `<div class="reck-row"><span style="color:${e.color}">${e.glyph} ${r.count} ${e.label}</span>
        <span class="reck-x">× ${r.worth}</span><span class="reck-v">${r.value}</span></div>`;
    };
    const rows = reck.rows.length
      ? reck.rows.map(rowHtml).join('')
      : `<div class="reck-row" style="color:var(--text-dim)">no essence carried — spent along the way, or never found</div>`;
    const multRow = reck.mult !== 1
      ? `<div class="reck-row"><span style="color:#b8a0e0">the covenant's tithe rate</span>
          <span class="reck-x">× ${reck.mult}</span><span class="reck-v">${reck.minted}</span></div>`
      : '';
    const st = reck.standing;
    const standingLine = !st ? ''
      : st.byEssence === 1 && st.of > 1
        ? `<div class="reck-standing" style="color:var(--gold)">Your richest harvest yet — first of ${st.of} remembered runs.</div>`
        : st.of > 1
          ? `<div class="reck-standing">Harvest #${st.byEssence} · Renown #${st.byRenown} — of ${st.of} remembered runs.</div>`
          : `<div class="reck-standing">The chronicle opens: this run is its first entry.</div>`;
    const impression = (fell || world.runEndReason === 'death') ? world.lastSagaFall : null;
    const next = mountDeathEpilogue(this.deathScreen, title, `
      <div>${who}Level ${world.player.level} ${world.meta.classDef.name}
        &nbsp;·&nbsp; ${deed} &nbsp;·&nbsp;
        ${world.visited.size} ${world.visited.size === 1 ? 'zone' : 'zones'} explored &nbsp;·&nbsp; ${world.kills} ${world.kills === 1 ? 'kill' : 'kills'}
        &nbsp;·&nbsp; Renown&nbsp;${reck.renown}</div>
      ${retired ? `<div style="margin-top:6px;color:#b8a0e0">Some future run will find them at an outpost, sword-arm for hire.</div>` : ''}
      ${fell ? `<div style="margin-top:6px;color:#b8a0e0">The covenant holds what death cannot keep: the vessel waits in Lastlight, fallen${
        fallFee !== null ? `, and <b>${fallFee} ${META_CURRENCY_LABEL}</b> resurrects it` : ''}.
        Pour it at the Vault's Fallen shelf — your mortal runs' harvests, invested across as many reckonings as it takes.</div>` : ''}
      <div class="reck-table">
        <div class="reck-head">THE APPRAISAL — carried essence, at the mortal exchange</div>
        ${rows}${multRow}
        <div class="reck-row reck-total"><span>${META_CURRENCY_LABEL} to assign</span>
          <span class="reck-x"></span><span class="reck-v" id="death-mint">${reck.minted}</span></div>
      </div>
      ${standingLine}
      <div style="margin-top:6px;color:var(--text-dim);font-size:12px">
        What you assign at the Reckoning is kept forever; what you leave does not cross to the next run.</div>`,
      reck.minted > 0 ? `The Reckoning — assign your ${META_CURRENCY_LABEL}` : retired || fell ? 'Onward' : 'Rise Again', recaps);
    this.mountSagaImpression(impression);
    this.deathScreen.classList.remove('hidden');
    // The deathPresentation's epilogue fades in over the dispersing body.
    // Lock the action through the reveal so a held attack cannot skip it.
    this.deathScreen.getAnimations().forEach(a => a.cancel());
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (revealSec > 0) {
      const actions = this.deathScreen.querySelectorAll<HTMLButtonElement>('.death-epilogue .death-actions button');
      actions.forEach(button => { button.disabled = true; });
      const reveal = this.deathScreen.animate(reducedMotion.matches ? [] : [{ opacity: 0 }, { opacity: 1 }],
        { duration: revealSec * 1000, easing: 'ease-in-out' });
      void reveal.finished.then(() => actions.forEach(button => { button.disabled = false; }), () => {});
    }

    // A short count-up on the minted total — the appraisal landing. The
    // interval self-heals: it dies the moment its span leaves the DOM.
    const mintEl = document.getElementById('death-mint');
    if (mintEl && reck.minted > 0 && !reducedMotion.matches) {
      const dur = 900;
      const start = performance.now();
      const timer = window.setInterval(() => {
        if (!mintEl.isConnected) { window.clearInterval(timer); return; }
        const t = Math.min(1, (performance.now() - start) / dur);
        const ease = 1 - Math.pow(1 - t, 3);
        mintEl.textContent = `${Math.round(reck.minted * ease)}`;
        if (t >= 1) {
          window.clearInterval(timer);
          mintEl.textContent = `${reck.minted}`;
          mintEl.animate(
            [{ textShadow: '0 0 18px var(--gold)', color: '#ffe9a8' }, { textShadow: 'none' }],
            { duration: 600 },
          );
        }
      }, 40);
    }

    next.addEventListener('click', () => {
      this.deathScreen.classList.add('hidden');
      // Minted nothing → usually straight home — EXCEPT THE DEATH LESSON
      // (docs/design/bounty-first-writ.md §2, her word 2026-08-31): the
      // FIRST real death walks the player into the Vault even empty-handed,
      // so the Bounty Board's zero-cost unlock (the essence faucet) is met
      // before "died with nothing to assign" becomes the standing habit.
      // The Vault open itself stamps bounty_lesson_prompted (and shows the
      // one-visit talk), so later empty deaths go straight home again; a
      // board already owned never re-prompts.
      // (Legacy banked essence still reckons: credits > 0 arms the seal law.)
      const lessonDue = !featureEnabled(acc, FEATURE.BOUNTY_BOARD)
        && !(acc.ledger.bounty_lesson_prompted ?? 0);
      if (isVaultAvailable(acc) && (acc.credits > 0 || lessonDue)) this.showAccountScreen(onDone);
      else onDone();
    });
  }

  // --------------------------------------------------------------- chronicle

  /** THE RUN CHRONICLE — the account's own leaderboard (meta/account.ts
   *  runRecords): every remembered run, rankable by harvest (the reckoning's
   *  mint), by renown (the journey score), or by date, with the account
   *  level's progress read beside it. A personal competition: the player
   *  against every run they have ever finished. Renders into the Vault's
   *  screen element (one full-screen surface, two faces). */
  showChronicle(onClose?: () => void): void {
    const sideContext = sideScreenContext();
    this.hideAll();
    const acc = this.getAccount();
    const render = (): void => {
      const sideFocus = captureSideScreenFocus(this.accountScreen);
      const sort = this.chronicleSort;
      const rows = [...acc.runRecords];
      if (sort === 'essence') rows.sort((a, b) => b.essence - a.essence || b.at - a.at);
      else if (sort === 'renown') rows.sort((a, b) => b.renown - a.renown || b.at - a.at);
      else rows.sort((a, b) => b.at - a.at);
      const latestAt = acc.runRecords.reduce((m, r) => Math.max(m, r.at), 0);
      // Account-level progress, derived from the curve's own inverse.
      const prev = accountLevelThreshold(acc.level);
      const next = accountLevelThreshold(acc.level + 1);
      const pct = Math.min(100, Math.round(((acc.lifetimeCredits - prev) / Math.max(1, next - prev)) * 100));
      const reasonFace = (r: RunRecord): string =>
        r.reason === 'retire' ? '⚑ retired' : r.reason === 'forfeit' ? '↩ ended' : '☠ fell';
      const clsById = new Map(CLASSES.map(c => [c.id, c] as const));
      const dateFmt = new Intl.DateTimeFormat();
      const rowHtml = (r: RunRecord, i: number): string => {
        const cls = clsById.get(r.classId);
        const who = r.name && r.name !== (cls?.name ?? '') ? `${esc(r.name)} <span class="chron-cls">${esc(cls?.name ?? r.classId)}</span>` : esc(cls?.name ?? r.classId);
        return `
          <div class="chron-row${r.at === latestAt ? ' chron-latest' : ''}">
            <span class="chron-rank">#${i + 1}</span>
            <span class="chron-who">${who}</span>
            <span data-label="Level">${r.level}</span>
            <span data-label="Zones">${r.zones}</span>
            <span data-label="Kills">${r.kills}</span>
            <span class="chron-reason" data-label="End">${reasonFace(r)}</span>
            <span class="chron-ess" data-label="${META_CURRENCY_LABEL}" title="${META_CURRENCY_LABEL} minted at the reckoning">${r.essence}</span>
            <span class="chron-ren" data-label="Renown" title="Renown — the journey score">${r.renown}</span>
            <span class="chron-when" data-label="When">${dateFmt.format(r.at)}</span>
          </div>`;
      };
      const sortBtn = (id: typeof sort, label: string): string =>
        `<button data-chron-sort="${id}" aria-pressed="${sort === id}" class="${sort === id ? 'active' : ''}">${label}</button>`;
      const markup = `
        <nav class="book-tabs vault-tabs" aria-label="Sort remembered runs">
          ${sortBtn('essence', 'Best Harvest')}${sortBtn('renown', 'Best Renown')}${sortBtn('latest', 'Latest')}</nav>
        <div class="vault-body">
          <div class="vault-head">
            <h1>The Chronicle: Remembered Runs</h1>
            <div class="acct-head">Account Level <b>${acc.level}</b>
              <span class="chron-lvlbar" title="${acc.lifetimeCredits} lifetime ${META_CURRENCY_LABEL} — level ${acc.level + 1} at ${next}"><i style="width:${pct}%"></i></span>
              &nbsp;·&nbsp; ${acc.lifetimeCredits} lifetime ${META_CURRENCY_LABEL}
              &nbsp;·&nbsp; ${acc.runRecords.length} run${acc.runRecords.length === 1 ? '' : 's'} remembered</div>
          </div>
          ${rows.length
          ? `<div class="chron-table">
              <div class="chron-row chron-head"><span>rank</span><span>who</span><span>level</span><span>zones</span>
                <span>kills</span><span>end</span><span>${META_CURRENCY_LABEL}</span><span>renown</span><span>when</span></div>
              ${rows.map(rowHtml).join('')}</div>`
          : `<div class="vault-empty">No runs remembered yet. Conclude one — however it goes — and the chronicle begins.</div>`}
        </div>
        <div class="vault-foot acct-btns"><button id="chron-close" data-front-back>Back</button></div>`;
      renderSideScreen(this.accountScreen, SIDE_SCREENS.chronicle, sideContext, markup, sideFocus);
      this.accountScreen.querySelectorAll<HTMLElement>('[data-chron-sort]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.chronicleSort = btn.dataset.chronSort as typeof sort;
          render();
        });
      });
      document.getElementById('chron-close')!.addEventListener('click', () => {
        this.accountScreen.classList.add('hidden');
        if (onClose) onClose();
      });
    };
    render();
    this.accountScreen.classList.remove('hidden');
  }

  // ------------------------------------------------------------ skill graft

  /** THE SKILL GRAFT PICK (meta/unlocks.ts kind 'graft' — the armed charge):
   *  the run-start screen where the player chooses ONE unlocked skill to
   *  ride in beside the class kit at its plainest cut. Selection is
   *  deliberate and two-step (pick a card, then confirm) — the charge
   *  spends only when the run actually begins with the choice; beginning
   *  WITHOUT one keeps the charge armed for a later run. The list reads the
   *  account's own drop pool (isSkillUnlockedForDrop — the Grand Codex
   *  opens the whole book), the blue-mage/bestiary lane's discipline:
   *  you graft only what your line has truly unlocked. */
  showSkillGraftPick(onPick: (skillId: string | null) => void): void {
    this.hideAll();
    const acc = this.getAccount();
    const skills = SKILL_LIST
      .filter(s => !s.noDrop && isSkillUnlockedForDrop(acc, s.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    let chosen: string | null = null;
    let query = '';
    // A skill's searchable voice: name + description (the codex-wide book
    // needs the filter far more than the young account's dozen).
    const corpus = new Map(skills.map(s =>
      [s.id, `${s.name} ${s.description ?? ''}`.toLowerCase()] as const));
    // STATIC SHELL, LIVE GRID: the head (with the search box) and the foot
    // render once and keep their focus/listeners; only the grid and the
    // confirm button's face update — typing never loses the input.
    this.accountScreen.innerHTML = `
      <div class="vault-head">
        <h1>Art Grafting: Choose the Rider</h1>
        <div class="acct-head">One unlocked art joins your class's kit at its plainest cut
          (level 1, common) — learned where your young hands can hold it, packed where they cannot.
          The charge spends as this run begins; choose, or carry it on.</div>
        <div class="acct-head"><input id="graft-search" class="tree-search" type="text"
            placeholder="search arts…" title="Matches art names and descriptions.">
          <span id="graft-search-n" class="tree-search-n"></span></div>
      </div>
      <div class="vault-body"><div class="unlock-grid" id="graft-grid"></div></div>
      <div class="vault-foot acct-btns">
        <button id="graft-go" disabled>Choose an art to graft</button>
        <button id="graft-skip" title="The charge keeps — it only spends when a run begins with a chosen art.">Begin Without a Graft</button>
      </div>`;
    const grid = this.accountScreen.querySelector<HTMLElement>('#graft-grid')!;
    const goBtn = this.accountScreen.querySelector<HTMLButtonElement>('#graft-go')!;
    const countEl = this.accountScreen.querySelector<HTMLElement>('#graft-search-n')!;
    const updateFoot = (): void => {
      goBtn.disabled = !chosen;
      goBtn.textContent = chosen
        ? `Graft ${SKILLS[chosen]?.name ?? chosen} onto this run` : 'Choose an art to graft';
    };
    const updateGrid = (): void => {
      const q = query.trim().toLowerCase();
      const shown = q ? skills.filter(s => corpus.get(s.id)!.includes(q)) : skills;
      countEl.textContent = q ? `${shown.length} of ${skills.length}` : `${skills.length} arts`;
      grid.innerHTML = shown.length ? shown.map(s => `
        <div class="unlock-card graft-card${chosen === s.id ? ' graft-chosen' : ''}" data-graft-skill="${s.id}"
          title="${esc(s.description ?? s.name)}">
          <div class="ukind" style="color:${s.color ?? 'var(--text-dim)'}">art</div>
          <div class="uname">${esc(s.name)}</div>
        </div>`).join('')
        : `<div class="vault-empty">Nothing answers to “${esc(query.trim())}”.</div>`;
      grid.querySelectorAll<HTMLElement>('[data-graft-skill]').forEach(card => {
        card.addEventListener('click', () => {
          chosen = chosen === card.dataset.graftSkill ? null : card.dataset.graftSkill!;
          if (chosen) abilityArtworkImage(abilityArtworkUrl('skill', chosen));
          grid.querySelectorAll<HTMLElement>('.graft-card').forEach(c =>
            c.classList.toggle('graft-chosen', c.dataset.graftSkill === chosen));
          updateFoot();
        });
      });
    };
    const search = this.accountScreen.querySelector<HTMLInputElement>('#graft-search')!;
    search.addEventListener('input', () => { query = search.value; updateGrid(); });
    goBtn.addEventListener('click', () => {
      if (!chosen) return;
      this.accountScreen.classList.add('hidden');
      onPick(chosen);
    });
    this.accountScreen.querySelector<HTMLElement>('#graft-skip')!.addEventListener('click', () => {
      this.accountScreen.classList.add('hidden');
      onPick(null);
    });
    updateGrid();
    this.accountScreen.classList.remove('hidden');
    search.focus();
  }

  // ------------------------------------------------------------ escape menu

  /** The in-run pause menu (Escape): resume, remap keys, end the run, or close.
   *  While it's open `escapeMenuOpen` is true, gameplay input is paused —
   *  and the WORLD ITSELF holds still: the 'menu:escape' timeflow surface
   *  (TIME_CFG.surfaces) freezes the sim while the menu is up. The engine's
   *  allowHold policy (wired in main.ts) refuses the hold in live co-op —
   *  a shared world is never one player's to stop. */
  showEscapeMenu(): void {
    if (this.saveExitPending) return;
    // THE HARVEST PAUSE LAW (engine/harvest.ts): while a rite's world-freeze
    // stands the pause toggle REFUSES — a pause atop the freeze would hold
    // the sequence prompt still for free reading (the anti-memorize law).
    // One engine predicate + one engine voice; every road to the menu
    // (Escape, pad START) funnels through here.
    if (this.getWorld().harvestPauseLocked()) {
      this.getWorld().harvestPauseRefused();
      return;
    }
    this.closeCodexView();
    clearInspection();
    this.escapeMenuOpen = true;
    this.getWorld().timeflow.holdSurface('menu:escape');
    const root = this.escapeMenu;

    const showMain = (): void => {
      this.escRefresh = showMain; // returning from the Wardrobe restores the live couch census
      // A roster-saved character (an Immortal vessel) persists by design — its
      // "End Run" is Save & Main Menu (world.endRun reroutes there too). Only
      // run-saved mortals get the bank-and-permadeath forfeit.
      const rosterMode = !this.isCoopClient() && modeById(this.getWorld().meta.modeId).save === 'roster';
      // THE COUCH ROWS (data/couch.ts): exist ONLY when a couch session is
      // even possible — main.ts wired the flow, enough controllers are
      // connected, and a guest seat is free (or filled, for Leave). Solo
      // machines never see either.
      const couchSeated = this.getWorld().couchSeats().length;
      const activeSceneId = this.getWorld().scene?.def.id;
      const sceneBlocksCouch = !!activeSceneId && activeSceneId !== MU_SCENE_ID;
      const couchPossible = Boolean(this.onCouchJoin) && !this.isCoopClient() && !sceneBlocksCouch;
      const padCount = connectedPadIndices().length;
      const couchLabel = couchSeated > 0
        ? `Local Co-op: Manage Party (${1 + couchSeated}P)`
        : padCount > 0
          ? 'Local Co-op: Add Players'
          : 'Local Co-op: Setup / Add Players';
      const couchRow = couchPossible ? `<button id="esc-couch">${couchLabel}</button>` : '';
      const couchLeaveRow = this.onCouchLeave && couchSeated > 0
        ? `<button id="esc-couch-leave">Local Co-op: ${couchSeated > 1 ? 'All Guests Leave' : 'Guest Leaves'}</button>` : '';
      // THE TWO DOORS, told apart at a glance and on hover: End Run FORFEITS
      // (essence to the Reckoning, character lost); Save & Exit leaves the
      // game with the run saved exactly as it stands (the quit flush's
      // exact-resume promise). A co-op client owns no save — its exit is a
      // plain Exit Game.
      // A SCENE is not a run (engine/scenes.ts): while one plays — the
      // tutorial, or Mu between lives — there is nothing to forfeit and no
      // run save to promise. The menu door is plain and non-destructive
      // (world.endRun mid-scene reroutes to the menu), and the exit door
      // speaks only the account truth.
      const sceneLive = !this.isCoopClient() && !!this.getWorld().scene;
      const endTitle = this.isCoopClient() ? '' : sceneLive
        ? ' title="Return to the main menu (nothing here is lost — the account is already saved)"'
        : rosterMode
          ? ' title="Save the vessel and return to the main menu"'
          : ` title="Forfeit this run: carried essence is appraised into ${META_CURRENCY_LABEL} at the Reckoning, and the character is lost"`;
      const closeTitle = this.isCoopClient() || sceneLive ? ''
        : ` title="The run is saved exactly as it stands — ${rosterMode
          ? 'resume it from Immortal Vessels at the main menu' : 'Continue Run resumes it'}"`;
      root.innerHTML = `
        ${this.closeGlyphHtml('Resume (Esc)')}${hollowWakeMenuHeader('menu')}<h1>Paused</h1>
        <div class="esc-btns">
          <button id="esc-resume">Resume</button>
          ${couchRow}${couchLeaveRow}
          <button id="esc-codex">Codex</button>
          <button id="esc-keys">Options</button>
          <button id="esc-end"${endTitle}>${this.isCoopClient() ? 'Leave Co-op' : sceneLive ? 'Main Menu' : rosterMode ? 'Save & Main Menu' : 'End Run'}</button>
          <button id="esc-close"${closeTitle}>${this.isCoopClient() || sceneLive ? 'Exit Game' : 'Save & Exit'}</button>
        </div>`;
      presentInterfaceView(root, 'pause');
      document.getElementById('esc-resume')!.addEventListener('click', () => this.hideEscapeMenu());
      document.getElementById('esc-couch')?.addEventListener('click', () => {
        this.hideEscapeMenu();
        this.onCouchJoin!();
      });
      document.getElementById('esc-couch-leave')?.addEventListener('click', () => {
        this.hideEscapeMenu();
        this.onCouchLeave!();
      });
      document.getElementById('esc-codex')!.addEventListener('click', () => this.codexView(root, showMain));
      document.getElementById('esc-keys')!.addEventListener('click', () => this.renderOptions(root, showMain));
      document.getElementById('esc-end')!.addEventListener('click', () => {
        // CLIENT: world is a render SHELL — never run host-authoritative endRun()
        // (it would corrupt the shell with no effect). Leave the session instead.
        if (this.isCoopClient()) {
          if (window.confirm('Leave this co-op session?')) { this.hideEscapeMenu(); this.onLeaveCoop(); }
          return;
        }
        if (sceneLive || rosterMode) {
          // Non-destructive: endRun() reroutes scenes AND roster modes to the
          // main menu (mid-scene there is no run to forfeit at all).
          this.hideEscapeMenu();
          this.getWorld().endRun();
          return;
        }
        if (window.confirm(`End this run? Your carried essence is appraised into ${META_CURRENCY_LABEL} at the Reckoning; the character is lost (permadeath).`)) {
          this.hideEscapeMenu();
          this.getWorld().endRun();   // reuses the death → reckoning → permadeath flow
        }
      });
      document.getElementById('esc-close')!.addEventListener('click', () => {
        root.innerHTML = `
          ${this.closeGlyphHtml('Resume (Esc)')}${hollowWakeMenuHeader('menu')}<h1>${this.isCoopClient() || sceneLive ? 'Exit Game' : 'Save &amp; Exit'}</h1>
          <div class="acct-head">${this.isCoopClient()
            ? 'Leave this co-op session and choose where to go.' : sceneLive
              ? 'Your account progress is kept. This scene will restart when you return.'
              : 'Save your progress and choose where to go.'}</div>
          <div class="esc-btns">
            ${SAVE_EXIT_DESTINATIONS.map(d => `<button data-save-exit="${d.id}" title="${esc(d.hint)}">${esc(d.label)}</button>`).join('')}
          </div><footer class="interface-footer"><button id="esc-back2">Back</button></footer>`;
        presentInterfaceView(root, 'save-exit');
        for (const destination of SAVE_EXIT_DESTINATIONS) {
          root.querySelector(`[data-save-exit="${destination.id}"]`)!.addEventListener('click', async () => {
            if (this.saveExitPending || !this.onSaveExit) return;
            this.saveExitPending = true;
            root.innerHTML = '<h1>Saving…</h1>';
            try { await this.onSaveExit(destination.id); }
            catch (error) {
              root.innerHTML = `<h1>Unable to Save</h1><div class="acct-head">${esc(String(error))}</div>
                <footer class="interface-footer"><button id="esc-back2">Back</button></footer>`;
              document.getElementById('esc-back2')!.addEventListener('click', showMain);
            } finally { this.saveExitPending = false; }
          });
        }
        document.getElementById('esc-back2')!.addEventListener('click', showMain);
      });
    };

    this.escRefresh = showMain; // the couch census watcher may re-render main
    showMain();
    root.classList.remove('hidden');
  }

  hideEscapeMenu(): void {
    if (this.saveExitPending) return;
    this.closeWardrobeView();
    this.closeCodexView();
    this.escapeMenuOpen = false;
    this.escRefresh = null;
    this.getWorld().timeflow.release('menu:escape'); // the world breathes again
    this.disarmRebind(); // Esc-dismissal can close the keybind sub-view mid-arm
    this.escapeMenu.classList.add('hidden');
  }

  /** Tear down any pending rebind capture listener (see `armedRebind`) — the
   *  keyboard one AND the pad one. Safe to call when none is armed. Invoked on
   *  every re-render and on any navigation away from the keybind view. */
  private disarmRebind(): void {
    if (this.armedRebind) {
      window.removeEventListener('keydown', this.armedRebind, true);
      this.armedRebind = null;
    }
    this.disarmPadCapture?.();
  }

  /** Title and pause share the same Options pages and return to their own menu. */
  private renderOptions(root: HTMLElement, onBack: () => void): void {
    const sideFocus = captureSideScreenFocus(root);
    this.disarmRebind(); // drop any capture left armed by a prior render
    const scrollTop = root.querySelector<HTMLElement>('.options-body')?.scrollTop ?? 0;
    const s = this.getSettings();
    const tab = this.optionsTab;
    const pageId = esc(root.id || 'settings');
    const optionsMarkup = `
      ${root === this.escapeMenu ? hollowWakeMenuHeader() : ''}
      ${root === this.startMenu ? '<header class="options-heading"><h1>Options</h1></header>' : '<h1>Options</h1>'}
      ${optionsNavigation(tab,pageId)}
      <div class="options-body" role="tabpanel" id="${pageId}-options-page" aria-labelledby="${pageId}-tab-${tab}">
        ${OPTIONS_TABS[tab].render({settings:s,pending:this.savePortPending,note:this.savePortNote})}</div>
      <div class="interface-footer options-footer"><button type="button" data-options-wardrobe>Wardrobe</button><button id="esc-back" data-front-back>Back</button></div>`;
    if (root === this.startMenu) renderSideScreen(root, SIDE_SCREENS.options, 'entrance', optionsMarkup, sideFocus);
    else root.innerHTML = optionsMarkup;
    presentInterfaceView(root, 'options');
    labelOptionControls(root.querySelector<HTMLElement>('.options-body')!);
    if (root !== this.startMenu) {
      const focus = (sideFocus && root.querySelector<HTMLElement>(sideFocus)) || root.querySelector<HTMLElement>('[role=tab][aria-selected=true]');
      focus?.focus({preventScroll:true});
    }
    root.querySelector<HTMLElement>('.options-body')!.scrollTop = scrollTop;
    root.querySelector('[data-options-wardrobe]')!.addEventListener('click', () => {
      this.disarmRebind();
      const scroll = root.querySelector<HTMLElement>('.options-body')!.scrollTop;
      this.wardrobeView(root, () => {
        this.renderOptions(root,onBack);
        root.querySelector<HTMLElement>('.options-body')!.scrollTop = scroll;
        root.querySelector<HTMLElement>('[data-options-wardrobe]')!.focus({preventScroll:true});
      });
    });
    const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-opttab]')];
    for (const [index, button] of tabs.entries()) button.addEventListener('keydown', event => {
      const destination = { ArrowLeft:(index + tabs.length - 1) % tabs.length, ArrowRight:(index + 1) % tabs.length,
        Home:0, End:tabs.length - 1 }[event.key];
      if (destination === undefined) return;
      event.preventDefault(); event.stopPropagation();
      tabs[destination].focus(); tabs[destination].click();
    });
    // Tab strip: remember the shelf, drop any armed capture, re-render.
    root.querySelectorAll<HTMLElement>('[data-opttab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.optionsTab = btn.dataset.opttab as UI['optionsTab'];
        root.querySelector<HTMLElement>('.options-body')!.scrollTop = 0;
        this.disarmRebind();
        this.renderOptions(root, onBack);
      });
    });
    // The severity-scaled edge pulse is a real build choice (1/1-life and
    // heavy-reservation heroes live "low" on purpose) — so it's a toggle.
    root.querySelector<HTMLElement>('#opt-lowlife')?.addEventListener('click', () => {
      const s = this.getSettings();
      s.lowLifePulse = !s.lowLifePulse;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-affliction')?.addEventListener('click', () => {
      const s = this.getSettings();
      s.afflictionOverlays = s.afflictionOverlays === 'gentle' ? 'still' : s.afflictionOverlays === 'still' ? 'off' : 'gentle';
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-damagenumbers')?.addEventListener('click', () => {
      const settings = this.getSettings();
      settings.floatKinds.dmg = !floatKindOn(settings.floatKinds, 'dmg');
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-damagescope')?.addEventListener('click', () => {
      const settings = this.getSettings();
      const idx = DAMAGE_NUMBER_SCOPES.findIndex(m => m.id === settings.damageNumberScope);
      settings.damageNumberScope = DAMAGE_NUMBER_SCOPES[(idx + 1) % DAMAGE_NUMBER_SCOPES.length].id;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    for (const [id, key] of [['opt-damagesum', 'summedDamageText'], ['opt-damagelabels', 'damageEffectLabels'], ['opt-supportready', 'supportReadyHint'], ['opt-castslot', 'castSlotHint'], ['opt-floatavoid', 'floatingTextAvoidance'], ['opt-rewardavoid', 'rewardLabelAvoidance'], ['opt-crowdedmeters', 'crowdedMeters'], ['opt-firststeps', 'firstStepsText'], ['opt-castvalues', 'castValues'], ['opt-ulttitles', 'ultimateTitles'], ['opt-castname', 'castNameHint'], ['opt-castmovement', 'castMovementHint']] as const) {
      root.querySelector<HTMLElement>('#' + id)?.addEventListener('click', () => {
        const settings = this.getSettings(); settings[key] = !settings[key];
        this.saveSettings(); this.renderOptions(root, onBack);
      });
    }
    root.querySelector<HTMLElement>('#opt-memoryreveal')?.addEventListener('click', () => {
      const settings = this.getSettings(); settings.memoryReveal = settings.memoryReveal === 'instant' ? 'cinematic' : 'instant';
      this.saveSettings(); this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-memorypreview')?.addEventListener('click', () => {
      const settings = this.getSettings(); settings.memoryPreview = !settings.memoryPreview;
      this.saveSettings(); this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-statusreadout')?.addEventListener('click', () => {
      const settings = this.getSettings();
      settings.statusReadout = settings.statusReadout === 'hover' ? 'focus' : settings.statusReadout === 'focus' ? 'corner' : settings.statusReadout === 'corner' ? 'off' : 'hover';
      this.saveSettings(); this.renderOptions(root, onBack);
    });
    // THE FALTER is deliberate fake lag (docs/render/falter.md) — a comfort
    // switch, never a graphics-quality one: OFF loses no information (the
    // pall carries the read), it only stops the simulated hitches.
    root.querySelector<HTMLElement>('#opt-falter')?.addEventListener('click', () => {
      const s = this.getSettings();
      s.statusFalter = !s.statusFalter;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // Movement inversion is a device-layer preference (main.ts flips the
    // assembled intent) — the widdershins hex composes over it as XOR.
    root.querySelector<HTMLElement>('#opt-invertmove')?.addEventListener('click', () => {
      const s = this.getSettings();
      s.invertMove = !s.invertMove;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // The unarmed floor is default-ON and found-not-taught; the OFF switch
    // exists so accidental empty-slot presses are the PLAYER's dial, not a
    // death the game chose for them (see settings.ts improvisedStrike).
    root.querySelector<HTMLElement>('#opt-improvised')?.addEventListener('click', () => {
      const s = this.getSettings();
      s.improvisedStrike = !s.improvisedStrike;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // Gear pickup feel: hoover it like gems, or keep it a deliberate press.
    root.querySelector<HTMLElement>('#opt-gearpickup')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.gearPickup = st.gearPickup === 'key' ? 'vacuum' : 'key';
      this.saveSettings();
      this.updateHintBar();
      this.renderOptions(root, onBack);
    });
    // THE SALE PROMPT (the Memory QoL pass): the popup's "don't ask again"
    // writes this same setting — the row is where it comes back ON.
    root.querySelector<HTMLElement>('#opt-memsell')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.confirmMemorySale = !st.confirmMemorySale;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // FORESIGHT: enemy ground-casts mark their landing during the wind-up.
    // OFF is the read-the-animation purist mode.
    root.querySelector<HTMLElement>('#opt-foresight')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.castTelegraphs = !st.castTelegraphs;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // THE TYPEWRITER (render speech fabric): the master switch over every
    // per-kind/per-line typing dial — OFF is instant whole-line talk.
    root.querySelector<HTMLElement>('#opt-speechtyping')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.speechTyping = !st.speechTyping;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-enemyrank')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.enemyRankStyle = nextEnemyRankStyle(st.enemyRankStyle);
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-targetfocus')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.targetFocus = st.targetFocus === 'persistent' ? 'brief' : 'persistent';
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-hovernames')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.hoverNameplates = st.hoverNameplates === 'all' ? 'named' : 'all';
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // RENDER SCALE: cycle AUTO → the notch ladder (render/renderScale.ts).
    // The governor applies it within a frame; the world view never moves.
    root.querySelector<HTMLElement>('#opt-renderscale')?.addEventListener('click', () => {
      const st = this.getSettings();
      const ring: (number | 'auto')[] = ['auto', ...RENDER_SCALE_CFG.notches];
      const i = ring.findIndex(v => v === st.renderScale);
      st.renderScale = ring[(i + 1) % ring.length];
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // MAP ZONE NAMES: cycle the label-mode registry (ui/mapConfig.ts) — hover-
    // revealed (clean chart) or always-on (classic). pinLabel kinds (towns)
    // ignore the dial by design, and cards never hit-test in any mode.
    root.querySelector<HTMLElement>('#opt-maplabels')?.addEventListener('click', () => {
      const st = this.getSettings();
      const i = MAP_LABEL_MODES.findIndex(m => m.id === st.mapLabels);
      st.mapLabels = MAP_LABEL_MODES[(i + 1) % MAP_LABEL_MODES.length].id;
      this.saveSettings();
      this.refreshMap(); // live behind the menu if the map is open (no-op otherwise)
      this.renderOptions(root, onBack);
    });
    // REAWAKEN AFTER QUIT: where a relaunched save wakes (meta/worldstate.ts).
    // Player agency by default; a mode's `resume` pin outranks it at resume.
    root.querySelector<HTMLElement>('#opt-resume')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.resumeSpawn = st.resumeSpawn === 'town' ? 'exact' : 'town';
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // POISE/INSIGHT arcs: cycle the three view methodologies — smart hide
    // (change + build weight), strictly on-change, or always-on.
    root.querySelector<HTMLElement>('#opt-poolbars')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.poolBars = st.poolBars === 'smart' ? 'recent' : st.poolBars === 'recent' ? 'always' : 'smart';
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // SAVE PORTAGE (meta/portage.ts): export downloads the whole save set as
    // one envelope; import validates a picked file WHOLE (a refusal lands on
    // the note line, nothing written) then holds for the overwrite confirm —
    // apply stands the ordinary savers down, awaits every disk write, and
    // restarts into the imported state.
    const crashHistory = root.querySelector<HTMLElement>('[data-crash-history]');
    if (crashHistory) showCrashHistory(crashHistory);
    root.querySelector<HTMLElement>('#opt-exportsave')?.addEventListener('click', () => {
      void buildSaveEnvelope().then(env => {
        const name = saveEnvelopeName(env);
        const url = URL.createObjectURL(new Blob([JSON.stringify(env)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url; a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        this.savePortNote = `Exported ${name}`;
        this.renderOptions(root, onBack);
      }).catch((e: unknown) => {
        this.savePortNote = `Export failed: ${String(e)}`;
        this.renderOptions(root, onBack);
      });
    });
    root.querySelector<HTMLElement>('#opt-importsave')?.addEventListener('click', () => {
      const picker = document.createElement('input');
      picker.type = 'file';
      picker.accept = '.json,application/json';
      picker.addEventListener('change', () => {
        const file = picker.files?.[0];
        if (!file) return;
        void file.text().then(text => {
          const verdict = planSaveImport(text);
          if (verdict.ok) { this.savePortPending = verdict.plan; this.savePortNote = null; }
          else { this.savePortPending = null; this.savePortNote = verdict.why; }
          this.renderOptions(root, onBack);
        }).catch(() => {
          this.savePortPending = null;
          this.savePortNote = 'Could not read that file.';
          this.renderOptions(root, onBack);
        });
      });
      picker.click();
    });
    root.querySelector<HTMLElement>('#opt-saveport-confirm')?.addEventListener('click', () => {
      const plan = this.savePortPending;
      if (!plan) return;
      this.savePortPending = null; // one press, one apply
      void applySaveImport(plan).then(() => window.location.reload());
    });
    root.querySelector<HTMLElement>('#opt-saveport-cancel')?.addEventListener('click', () => {
      this.savePortPending = null;
      this.savePortNote = null;
      this.renderOptions(root, onBack);
    });
    // Controller feel sliders: drag = immediate (padTuning reads Settings live
    // every frame), release = persist. Ranges live in the markup; loads re-clamp.
    const slider = (id: string, apply: (v: number) => void, label: (v: number) => string): void => {
      const el = root.querySelector<HTMLInputElement>('#opt-' + id);
      const val = root.querySelector<HTMLElement>('#val-' + id);
      if (!el || !val) return;
      el.addEventListener('input', () => {
        const v = Number(el.value);
        apply(v);
        val.textContent = label(v);
      });
      el.addEventListener('change', () => this.saveSettings());
    };
    slider('deadzone', v => { this.getSettings().pad.deadzone = v / 100; }, v => `${v}%`);
    slider('aimreach', v => { this.getSettings().pad.aimRadius = v; }, v => String(v));
    slider('padspeed', v => { this.getSettings().pad.pointerSpeed = v; }, v => String(v));
    slider('aimsens', v => { this.getSettings().pad.aimSensitivity = v / 100; }, v => `${v}%`);
    slider('aimassist', v => { this.getSettings().pad.aimAssist = v / 100; }, v => v <= 0 ? 'OFF' : `${v}%`);
    // AIM ASSIST STYLE: cycle the delivery-mode registry (core/gamepad.ts) —
    // 'cursor' steers the aim itself (no snap-back on a broken lock), 'view'
    // keeps the legacy bend-the-shot-only mechanic selectable.
    root.querySelector<HTMLElement>('#opt-assistmode')?.addEventListener('click', () => {
      const st = this.getSettings();
      const i = AIM_ASSIST_MODES.findIndex(m => m.id === st.pad.assistMode);
      st.pad.assistMode = AIM_ASSIST_MODES[(i + 1) % AIM_ASSIST_MODES.length].id;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // LINE-OF-SIGHT SHADE: the player's dial over the sight veil's dark
    // (Settings.veilDarkness → SightVeil.userMul — sheet, roof composites,
    // label gating and hidden-actor fades all dim through the ONE number).
    // The renderer reads Settings live, so the drag previews on the
    // battlefield behind the menu, next frame. Purely aesthetic; the
    // engine's own LoS ray never reads it.
    slider('damagesize', v => { this.getSettings().damageNumberSize = v; }, v => `${v}%`);
    slider('veildark', v => { this.getSettings().veilDarkness = v / 100; },
      v => v <= 0 ? 'LIFTED' : `${v}%`);
    // THE INFO STREAM (world/bulletins.ts): the player composes their own
    // stream — durations, anchor, channel mutes, per-kind battlefield text,
    // the pickup ledger. The renderer reads Settings live at draw, so every
    // change shows on the very next frame, menu still open; the toggle
    // records stay SPARSE (a missing id reads its registry default), so new
    // packages' channels and kinds arrive already wired.
    slider('noticesec', v => { this.getSettings().noticeSec = v / 10; }, v => `${(v / 10).toFixed(1)}s`);
    slider('pickupsec', v => { this.getSettings().pickupFeedSec = v / 10; }, v => `${(v / 10).toFixed(1)}s`);
    root.querySelector<HTMLElement>('#opt-noticeanchor')?.addEventListener('click', () => {
      const st = this.getSettings();
      const i = NOTICE_ANCHORS.findIndex(a => a.id === st.noticeAnchor);
      st.noticeAnchor = NOTICE_ANCHORS[(i + 1) % NOTICE_ANCHORS.length].id;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-pickup-symbols')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.pickupSymbolsOnly = !st.pickupSymbolsOnly;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-pickupfeed')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.pickupFeed = !st.pickupFeed;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // THE LAYOUT (ui/panelmove.ts): the movable-UI opt-in + the reset.
    // Flipping the toggle re-seats (ON) or returns (OFF) every shown panel
    // at once; the reset clears seats + locks and re-homes every root.
    root.querySelector<HTMLElement>('#opt-uimove')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.layout.movable = !st.layout.movable;
      this.saveSettings();
      panelLayoutRefresh(this.layoutRoots());
      this.folioStrip.update();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-uireset')?.addEventListener('click', () => {
      resetPanelLayout(this.layoutRoots());
      this.folioStrip.update();
      this.renderOptions(root, onBack);
    });
    // THE MENU BAR (ui/menubar.ts): the anchor cycles the registry; the
    // dock flips. Both re-fold the bar at once (the sync's invalidate).
    root.querySelector<HTMLElement>('#opt-menuanchor')?.addEventListener('click', () => {
      const st = this.getSettings();
      const i = MENU_ANCHORS.findIndex(a => a.id === st.menuBar.anchor);
      st.menuBar.anchor = MENU_ANCHORS[(i + 1) % MENU_ANCHORS.length].id;
      this.saveSettings();
      this.menuBar.invalidate();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-menudock')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.menuBar.dock = !st.menuBar.dock;
      this.saveSettings();
      this.menuBar.invalidate();
      this.renderOptions(root, onBack);
    });
    // THE TOWN PORTAL BUTTON (ui/portalbutton.ts): the anchor cycles the
    // registry; the button re-seats on its next sync.
    root.querySelector<HTMLElement>('#opt-portalanchor')?.addEventListener('click', () => {
      const st = this.getSettings();
      const i = PORTAL_ANCHORS.findIndex(a => a.id === st.portalButton.anchor);
      st.portalButton.anchor = PORTAL_ANCHORS[(i + 1) % PORTAL_ANCHORS.length].id;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-portalvisibility')?.addEventListener('click', () => {
      const st = this.getSettings();
      const i = PORTAL_VISIBILITY.findIndex(v => v.id === st.portalButton.visibility);
      st.portalButton.visibility = PORTAL_VISIBILITY[(i + 1) % PORTAL_VISIBILITY.length].id;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelectorAll<HTMLElement>('[data-notice-ch]').forEach(btn => {
      btn.addEventListener('click', () => {
        const st = this.getSettings();
        const id = btn.dataset.noticeCh!;
        st.noticeChannels[id] = !noticeChannelOn(st.noticeChannels, id);
        this.saveSettings();
        this.renderOptions(root, onBack);
      });
    });
    root.querySelectorAll<HTMLElement>('[data-float-kind]').forEach(btn => {
      btn.addEventListener('click', () => {
        const st = this.getSettings();
        const id = btn.dataset.floatKind!;
        st.floatKinds[id] = !floatKindOn(st.floatKinds, id);
        this.saveSettings();
        this.renderOptions(root, onBack);
      });
    });
    // UI SCALE: the accessibility dial (ui/uiScale.ts). Apply synchronously on
    // discrete step changes (`step="5"`), skipping no-op repeats, and persist on `change`.
    {
      const uiScaleEl = root.querySelector<HTMLInputElement>('#opt-uiscale');
      const uiScaleVal = root.querySelector<HTMLElement>('#val-uiscale');
      if (uiScaleEl && uiScaleVal) {
        const syncScale = (): void => {
          const v = Number(uiScaleEl.value);
          const label = `${v}%`;
          if (uiScaleVal.textContent !== label) uiScaleVal.textContent = label;
          const next = v / 100;
          if (this.getSettings().uiScale !== next) {
            this.getSettings().uiScale = next;
            applyUiScale(next);
          }
        };
        uiScaleEl.addEventListener('input', syncScale);
        uiScaleEl.addEventListener('change', () => {
          syncScale();
          this.saveSettings();
        });
      }
    }
    root.querySelector<HTMLElement>('#opt-destinationLabels')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.destinationLabels = st.destinationLabels === 'always' ? 'near' : 'always';
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-tooltipDetail')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.tooltipDetail = st.tooltipDetail === 'full' ? 'compact' : 'full';
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-inspectionAlways')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.inspectionAlways = !st.inspectionAlways;
      configureInspection(st);
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // THE ESCAPE POLICY (ui/escapeConfig.ts): cycle the registry's rows —
    // the cascade reads the mode at the press; nothing else changes.
    root.querySelector<HTMLElement>('#opt-escapecloses')?.addEventListener('click', () => {
      const st = this.getSettings();
      const i = ESCAPE_MODES.findIndex(m => m.id === st.escapeCloses);
      st.escapeCloses = ESCAPE_MODES[(i + 1) % ESCAPE_MODES.length]!.id;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // THE ABILITY POINT PROMPT: the chooser popup is opt-in — the shown
    // tells (the slot's bloom, the pips) carry the milestone either way.
    root.querySelector<HTMLElement>('#opt-treeprompt')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.treePrompt = !st.treePrompt;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // CAMERA MODE: cycle the frame registry (render/camera.ts) — hero-locked
    // vs the classic zone frame. The renderer reads Settings live, so the
    // battlefield behind the menu re-frames next frame (the honest preview).
    root.querySelector<HTMLElement>('#opt-cameramode')?.addEventListener('click', () => {
      const st = this.getSettings();
      const i = CAMERA_MODES.findIndex(m => m.id === st.cameraMode);
      st.cameraMode = CAMERA_MODES[(i + 1) % CAMERA_MODES.length].id;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-skillcamera')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.skillCameraSmooth = !st.skillCameraSmooth;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    root.querySelector<HTMLElement>('#opt-swapsticks')?.addEventListener('click', () => {
      const st = this.getSettings();
      st.pad.swapSticks = !st.pad.swapSticks;
      this.saveSettings();
      this.renderOptions(root, onBack);
    });
    // Pad rebind rows: arm the pad capture (main injects the bridge) — the
    // next button press binds. MENU/START is the pad's hardwired Escape, so
    // capturing it CANCELS (mirror of the Esc rule below: you can never bind
    // your way out of pausing). Esc on the keyboard cancels too.
    root.querySelectorAll<HTMLElement>('[data-padrebind]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.disarmRebind();           // one live capture at a time, either kind
        btn.textContent = 'press a button…';
        const action = btn.dataset.padrebind as PadActionId;
        const capture = (code: string): void => {
          if (action === 'inspectTooltips' && (code === PAD_CFG.pointer.confirm || code === PAD_CFG.pointer.cancel)) {
            const help = root.querySelector<HTMLElement>('[data-pad-bind-help]')!;
            help.textContent = `${padDisplay(code)} is the menu’s ${code === PAD_CFG.pointer.confirm ? 'select' : 'back'} button. Press another button to hold for inspection.`;
            this.armPadCapture?.(capture);
            return;
          }
          if (code !== PAD_CFG.escapeButton) {
            const binds = this.getSettings().padBinds;
            // SWAP-ON-CONFLICT, the keyboard map's rule — scoped to the pad
            // map (the two maps are separate universes; a key and a button
            // never collide).
            rebindAction(binds,action,code);
            this.saveSettings();
          }
          this.renderOptions(root, onBack);
        };
        this.armPadCapture?.(capture);
        const onKey = (e: KeyboardEvent): void => {
          if (e.key !== 'Escape' && e.key !== 'Delete' && e.key !== 'Backspace') return;
          e.preventDefault();
          e.stopImmediatePropagation();
          this.disarmRebind();
          if (e.key === 'Delete' || e.key === 'Backspace') {
            this.getSettings().padBinds[action] = '';
            this.saveSettings();
          }
          this.renderOptions(root, onBack);
        };
        this.armedRebind = onKey;
        window.addEventListener('keydown', onKey, true);
      });
    });
    root.querySelectorAll<HTMLElement>('[data-rebind]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.disarmRebind(); // only one row can be armed at a time
        btn.textContent = 'press a key…';
        const onKey = (e: KeyboardEvent): void => {
          e.preventDefault();
          e.stopImmediatePropagation();  // keep the key out of the game's input
          this.disarmRebind();           // removes this very listener
          if (e.key !== 'Escape') {
            const binds = this.getSettings().keybinds;
            const action = btn.dataset.rebind as ActionId;
            const nk = action === 'inspectTooltips' && (e.key === 'Delete' || e.key === 'Backspace') ? '' : e.key.toLowerCase();
            // SWAP-ON-CONFLICT: one key must drive ONE action. justPressed()
            // is consumed by the first checker each frame, so a silent
            // duplicate leaves the second action unreachable (bind the char
            // sheet to B and the skill book can never open again). The action
            // that held the key inherits this row's old key instead.
            rebindAction(binds,action,nk);
            configureInspection(this.getSettings());
            this.saveSettings();
            this.updateHintBar();        // the strip mirrors whatever changed
          }
          this.renderOptions(root, onBack); // re-render the (possibly updated) labels
        };
        this.armedRebind = onKey;
        window.addEventListener('keydown', onKey, true);
      });
    });
    // Scope the Back lookup to THIS root — the hidden escape menu may also hold a
    // stale #esc-back, and getElementById would return that (document order),
    // stranding the start-menu Back button with no handler.
    root.querySelector<HTMLElement>('#esc-back')!.addEventListener('click', () => {
      this.disarmRebind();
      onBack();
    });
  }

  // ------------------------------------------------------------ start menu

  /** Cache the resumable character save (from the async disk/local load) so the
   *  start menu can enable Continue. Null disables it. */
  setContinueSave(save: CharacterSave | null): void {
    this.continueSave = save;
    // Refresh only the menu PROPER (startMenuBack null): re-rendering while a
    // subscreen (Options, the Immortal roster) is up would yank the reader out.
    if (!this.startMenu.classList.contains('hidden') && this.startHandlers && !this.startMenuBack) this.renderStartMenu();
  }

  /** Refresh a boot/update notice without opening or leaving any screen. */
  setStartMenuNotice(notice: string | undefined): void {
    if (!this.startHandlers || !notice) return;
    this.startHandlers.notice = notice;
    if (!this.startMenu.classList.contains('hidden') && !this.startMenuBack) this.renderStartMenu();
  }

  /** The launch screen: New Run / Continue Run / Immortal Vessels / Vault /
   *  Chronicle / Options / Exit (+ Co-op). Subscreens render into the pane. */
  showStartMenu(
    onStart: (d: ClassDef, modeId?: string) => void,
    onContinue: (s?: CharacterSave | null) => void,
    onCoop?: () => void,
    onRoster?: (e: RosterEntry) => void,
    notice?: string,
  ): void {
    const entering = sideScreenContext() !== 'entrance';
    this.hideAll();
    this.startHandlers = { onStart, onContinue, onCoop, onRoster, notice };
    this.renderStartMenu();
    setFrontEntrance(entering);
    this.startMenu.classList.remove('hidden');
  }

  /** Child menus can hide their host before returning; retain the known
   * entrance origin instead of mistaking that transient hide for gameplay. */
  private returnToStartMenu(): void {
    const h = this.startHandlers!;
    this.showStartMenu(h.onStart, h.onContinue, h.onCoop, h.onRoster);
    setFrontEntrance(false);
  }

  private renderStartMenu(): void {
    const acc = this.getAccount();
    const h = this.startHandlers!;
    this.startMenuBack = null;  // the menu proper is showing — no subscreen to back out of
    // THE RESUME FACE: Continue Run says WHO it resumes on hover — the quit
    // flush's exact-resume promise, spoken at the door.
    const cont = this.continueSave;
    const className = cont ? CLASSES.find(c => c.id === cont.classId)?.name ?? 'Adventurer' : '';
    const previousFocus = this.startMenu.contains(document.activeElement) ? document.activeElement?.id : undefined;
    const vaultOpen = isVaultAvailable(acc);
    const frontBanners = vaultOpen ? buildFrontScreenBanners(acc) : undefined;
    if (frontBanners?.length && !frontBanners.some(b => b.id === this.frontBannerPreviewId)) {
      this.frontBannerPreviewId = frontBanners.find(b => b.id === acc.memoryBannerId)?.id ?? frontBanners[0].id;
    }
    replaceAbilityPanelHtml(this.startMenu, frontScreenHtml({
      firstLife: sceneDue(acc, 'prologue'),
      accountLevel: acc.level,
      lifetimeEssence: acc.lifetimeCredits,
      vessels: acc.roster.length,
      fallen: acc.roster.filter(e => e.fallen).length,
      records: acc.runRecords.length,
      vaultAvailable: vaultOpen,
      pendingEssence: vaultOpen ? acc.credits : 0,
      currency: META_CURRENCY_LABEL,
      coopAvailable: !!h.onCoop,
      notice: h.notice,
      resume: cont ? { name: cont.name || className, className, level: cont.level, mode: modeById(cont.modeId).name } : undefined,
      banners: frontBanners,
      activeBannerId: this.frontBannerPreviewId,
    }));
    this.startMenu.querySelectorAll<HTMLButtonElement>('[data-front-banner-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.frontBannerPreviewId = btn.dataset.frontBannerTab;
        this.renderStartMenu();
      });
    });
    this.startMenu.querySelector<HTMLButtonElement>('[data-front-banner-open]')?.addEventListener('click', e => {
      const id = (e.currentTarget as HTMLButtonElement).dataset.frontBannerOpen;
      if (id) {
        selectMemoryBanner(acc, id);
        this.saveAccount();
      }
      this.showAccountScreen(() => this.returnToStartMenu(), vaultSeatOf('memory').id);
    });
    document.getElementById('sm-start')!.addEventListener('click', () => {
      this.startMenu.classList.add('hidden');
      // THE MU REROUTE: when the shell armed onBeginRun, the press walks the
      // Begin flow (virgin → the tutorial as Warrior; veteran → Mu, where the
      // class roster stands in the world). The legacy class screen remains
      // the fallback — and the co-op rejoin offers still use it directly.
      if (this.onBeginRun) { this.onBeginRun(); return; }
      // The way back is threaded in: class select reached from here can
      // always return (glyph or Back) instead of soft-locking into a run.
      this.showClassSelect(h.onStart, () => this.returnToStartMenu());
    });
    if (h.onCoop) document.getElementById('sm-coop')!.addEventListener('click', () => h.onCoop!());
    document.getElementById('sm-continue')!.addEventListener('click', () => {
      if (!this.continueSave) return;
      this.startMenu.classList.add('hidden'); h.onContinue(this.continueSave);
    });
    document.getElementById('sm-immortals')?.addEventListener('click', () => this.renderImmortalRoster());
    document.getElementById('sm-vault')?.addEventListener('click', () =>
      this.showAccountScreen(() => this.returnToStartMenu()));
    document.getElementById('sm-codex')!.addEventListener('click', () => {
      this.startMenuBack = () => { this.closeCodexView(); this.renderStartMenu(); };
      this.codexView(this.startMenu, this.startMenuBack);
    });
    document.getElementById('sm-chronicle')!.addEventListener('click', () =>
      this.showChronicle(() => this.returnToStartMenu()));
    document.getElementById('sm-keys')!.addEventListener('click', () => {
      // Mark Options as a subscreen so background roster updates cannot
      // replace it. Returning also disarms any pending rebind capture.
      this.startMenuBack = () => {
        this.disarmRebind();
        this.returnToStartMenu();
      };
      this.renderOptions(this.startMenu, () => this.returnToStartMenu());
    });
    document.getElementById('sm-exit')!.addEventListener('click', () => { void this.exitGame(); });
    this.onStartMenuRender?.();
    bindFrontScreen(this.startMenu, previousFocus);
  }

  /** Explicit exits wait for the existing disk writers before stopping the
   * desktop's loopback server. Browser storage remains the static-host fallback. */
  async exitGame(): Promise<void> {
    this.startMenuBack = () => {}; // keep background refreshes/back presses off the saving view
    this.startMenu.innerHTML = '<h1>Saving…</h1>';
    await flushPendingDiskSaves();
    this.renderExitScreen();
    try { requestAppExit(); } catch { /* keep the browser/manual-close fallback */ }
  }

  /** THE VISIBLE DOOR's browser fallback (Exit Game with window.close()
   *  refused): everything is already saved at the menu, so say so and let the
   *  player close the window by hand — or step Back. The desktop shell closes
   *  before this ever shows. */
  private renderExitScreen(): void {
    this.startMenuBack = () => this.renderStartMenu();
    this.startMenu.innerHTML = `
      ${this.closeGlyphHtml('Back')}
      <h1>SAFE TO CLOSE</h1>
      <div class="acct-head">Your account is saved — close this window or tab to exit.</div>
      <footer class="interface-footer"><button id="sm-exit-back" data-front-back>Back</button></footer>`;
    document.getElementById('sm-exit-back')!.addEventListener('click', () => this.renderStartMenu());
  }

  /** THE IMMORTAL ROSTER PANE: account-owned characters (Immortal vessels),
   *  listed straight from the index cards — no slot file is read until one is
   *  chosen. Each vessel is ONE tile: the whole face resumes, and its corner
   *  ✕ (the in-game panels' close-glyph language) is the deliberate release —
   *  confirmed, durable wipe. sideScreenConfig supplies the frame; cards adapt to
   *  viewport/UI scale while its Back and Vault controls remain anchored. */
  private renderImmortalRoster(notice?: string): void {
    const sideFocus = captureSideScreenFocus(this.startMenu);
    const rosterScroll = this.startMenu.querySelector<HTMLElement>('.roster-body')?.scrollTop ?? 0;
    const acc = this.getAccount();
    const h = this.startHandlers!;
    this.startMenuBack = () => this.renderStartMenu();  // the pane's ✕ glyph = Back
    const tiles = acc.roster.map(e => {
      const mode = modeById(e.modeId);
      // THE FALLEN LOCK (the resurrection covenant): a fallen vessel's tile
      // stays listed — dimmed, badged FALLEN, its fee printed — but leads to
      // the Vault's words instead of a run until the resurrection is paid.
      const fallen = !!e.fallen;
      const badge = fallen ? 'FALLEN' : stageOf(e.modeId, e.stage).badge ?? mode.name.toUpperCase();
      const bColor = fallen ? '#e85050' : mode.color;
      return `
        <div class="sm-roster-tile${fallen ? ' fallen' : ''}">
          <button class="sm-roster-go" id="sm-roster-go-${esc(e.charId)}" data-cid="${esc(e.charId)}"
            ${fallen ? `title="Fallen — resurrect in the Vault (${e.fallen!.fee} ${META_CURRENCY_LABEL}, invested across runs)"` : ''}>
            <span class="sm-roster-name">⟢ ${esc(e.name)}</span>
            <span class="sm-roster-sub">${esc(CLASSES.find(c => c.id === e.classId)?.name ?? e.classId)} · Level ${e.level}
              <span style="font-size:10px;color:${bColor};border:1px solid ${bColor};
                border-radius:6px;padding:0 5px;margin-left:4px">${badge}</span></span>${fallen
              ? `<span class="sm-roster-fee">☠ ${e.fallen!.fee} ${META_CURRENCY_LABEL} to resurrect</span>` : ''}
          </button>
          <button class="sm-roster-del" id="sm-roster-del-${esc(e.charId)}" data-cid="${esc(e.charId)}"
            aria-label="Release ${esc(e.name)}" title="Release this vessel: the character is permanently discarded">✕</button>
        </div>`;
    }).join('');
    const fallenN = acc.roster.filter(e => e.fallen).length;
    const markup = `
      <div class="roster-head">
        ${this.closeGlyphHtml('Back')}
        <h1>Immortal Vessels</h1>
        <div class="acct-head">${acc.roster.length} vessel${acc.roster.length === 1 ? '' : 's'} sworn
          — resume one, or release it from its corner ✕.</div>
        ${notice ? `<div class="acct-head roster-notice" role="status">${notice}</div>` : ''}
      </div>
      <div class="roster-body"><div class="sm-roster">${tiles}</div></div>
      <div class="roster-foot">
        ${fallenN && isVaultAvailable(acc) ? '<button id="sm-imm-vault">Vault — the Fallen shelf</button>' : ''}
        <button id="sm-imm-back" data-front-back>Back</button>
      </div>`;
    renderSideScreen(this.startMenu, SIDE_SCREENS.immortals, 'entrance', markup, sideFocus);
    this.startMenu.querySelector<HTMLElement>('.roster-body')!.scrollTop = rosterScroll;
    this.startMenu.querySelectorAll<HTMLElement>('.sm-roster-go').forEach(btn => {
      btn.addEventListener('click', () => {
        const entry = this.getAccount().roster.find(r => r.charId === btn.dataset.cid);
        if (!entry || !h.onRoster) return;
        // A fallen vessel never launches: the roster pane re-renders with
        // the covenant's words (main.ts's resume path is the belt behind this).
        if (entry.fallen) {
          // esc(): the vessel name is player-typed and the notice lands in innerHTML.
          this.renderImmortalRoster(`${esc(entry.name)} lies fallen — resurrect them in the Vault (${entry.fallen.fee} ${META_CURRENCY_LABEL}).`);
          return;
        }
        this.startMenu.classList.add('hidden');
        h.onRoster(entry);
      });
    });
    this.startMenu.querySelectorAll<HTMLElement>('.sm-roster-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const roster = this.getAccount().roster;
        const i = roster.findIndex(r => r.charId === btn.dataset.cid);
        if (i < 0) return;
        const e = roster[i];
        if (!window.confirm(`Release ${e.name} (Level ${e.level})? The vessel and everything it carries are permanently discarded.`)) return;
        roster.splice(i, 1);
        // A released fallen vessel takes its half-poured resurrection with
        // it — the invested essence was that vessel's and dies with it.
        delete this.getAccount().invested[resurrectUnlockId(e.charId)];
        wipeRosterSlot(e.slot);  // durable — the slot must not resurrect on next boot
        this.saveAccount();
        // The last release empties the shelf — fall back to the menu proper.
        if (this.getAccount().roster.length) this.renderImmortalRoster();
        else this.renderStartMenu();
      });
    });
    // The covenant's road, one press away while any vessel lies fallen; the
    // Vault returns THROUGH the menu proper back to this pane.
    document.getElementById('sm-imm-vault')?.addEventListener('click', () =>
      this.showAccountScreen(() => {
        this.returnToStartMenu();
        if (this.getAccount().roster.length) this.renderImmortalRoster();
      }, 'fallen'));
    document.getElementById('sm-imm-back')!.addEventListener('click', () => this.renderStartMenu());
  }

  // ------------------------------------------------------- expedition setup

  /** The per-run config screen (between class select and the run starting).
   *  Tune each unlocked package's start level + relative frequency; the choices
   *  are written to account.packageDefaults and become the run-LOCKED manifest.
   *  Sliders are editable only for packages whose config has been purchased. */
  /** Optional weight editor (opened from class select via "Event Weights").
   *  Saving persists to account.packageDefaults — which the next run's manifest
   *  is built from — so a player who never opens this just keeps last run's mix. */
  showExpeditionSetup(onDone: () => void): void {
    this.hideAll();
    const acc = this.getAccount();
    // Only packages whose configuration the player has UNLOCKED (bought) are
    // shown here — a package you haven't discovered/unlocked runs at its default
    // (level-gated) and isn't tunable until it surfaces in the Vault. (alwaysOn
    // substrate packages are never "configured", so they're naturally excluded.)
    const pkgs = PACKAGES.filter(p => isConfigured(acc, p.id));
    const clampN = (v: number, lo: number, hi: number): number => v < lo ? lo : v > hi ? hi : v;
    // Local editable copy, seeded from saved prefs or package defaults, CLAMPED
    // into each slider's current (tier-widened) range.
    const cfg: Record<string, { enabled: boolean; weight: number; startLevel: number }> = {};
    for (const p of pkgs) {
      const pref = acc.packageDefaults[p.id];
      const wB = bound(p, 'weight', acc), sB = bound(p, 'startLevel', acc);
      cfg[p.id] = {
        // ONE rule with buildManifest (defaultEnabledFor): a purchased opt-in
        // package (The Pit) seeds ON — otherwise saving this screen untouched
        // would persist enabled:false and silently undo the purchase.
        enabled: pref ? pref.enabled : defaultEnabledFor(p, acc),
        weight: clampN(pref?.weight ?? p.defaultWeight, wB.min, wB.max),
        startLevel: clampN(pref?.startLevel ?? p.defaultStartLevel, sB.min, sB.max),
      };
    }

    // META-META: the global event-frequency crank (level-100 unlock). TWO knobs:
    // TEMPO drives RATE + CONCURRENCY together (one knob for how often and how
    // many — the "festival" regime the player chose); SEVERITY is its own axis
    // (how hard each live event runs — the overlays' severityMul). Run-locked
    // into the manifest on the next run, exactly like the package mix.
    const tempoOwned = featureEnabled(acc, FEATURE.GLOBAL_FREQUENCY);
    let tempo = clampN(acc.frequencyProfile?.rate ?? 1, 0.25, 3);
    let severity = clampN(acc.frequencyProfile?.severity ?? 1, 0.25, 3);
    const tempoHtml = (): string => {
      if (!tempoOwned) return '';
      return `<div class="exped-tempo">
        <div class="mix-label">World Tempo — global event frequency
          <span style="color:var(--text-dim);font-weight:normal">· how OFTEN events fire and how MANY run at once, world-wide</span></div>
        <div class="slider-row"><span>Tempo</span>
          <input type="range" min="0.25" max="3" step="0.25" value="${tempo}" id="exped-tempo">
          <span class="sv" id="exped-tempo-v">${Math.round(tempo * 100)}%</span></div>
        <div class="mix-label" style="margin-top:10px">World Severity
          <span style="color:var(--text-dim);font-weight:normal">· how HARD each live event runs: invasion strength, meteor rate, how fast fronts and plagues spread, how long breaches stay open</span></div>
        <div class="slider-row"><span>Severity</span>
          <input type="range" min="0.25" max="3" step="0.25" value="${severity}" id="exped-severity">
          <span class="sv" id="exped-severity-v">${Math.round(severity * 100)}%</span></div>
      </div>`;
    };

    const mixHtml = (): string => {
      // pressureless packages (The Pit) hold no share of the world mix.
      const active = pkgs.filter(p => !p.alwaysOn && !p.pressureless && cfg[p.id].enabled && cfg[p.id].startLevel <= 100);
      if (!active.length) return `<div class="mix-empty">No packages enabled: a calm world.</div>`;
      const total = active.reduce((s, p) => s + Math.max(0, cfg[p.id].weight), 0) || 1;
      return active.map(p => {
        const pct = Math.round(100 * Math.max(0, cfg[p.id].weight) / total);
        const col = p.color ?? PKG_FALLBACK_COLOR;
        return `<div class="mix-seg" style="flex:${Math.max(0.02, cfg[p.id].weight)};background:${col}" title="${p.label} ${pct}%">${pct >= 12 ? `${p.label} ${pct}%` : ''}</div>`;
      }).join('');
    };

    const card = (p: ContentPackage): string => {
      const c = cfg[p.id];
      if (p.alwaysOn) {
        return `<div class="exped-card"><div class="exped-name">${p.label}</div>
          <div class="exped-blurb">${p.blurb}</div>
          <div class="exped-always">● Always active</div></div>`;
      }
      const editable = isConfigured(acc, p.id);
      const dis = editable ? '' : 'disabled';
      // A PLACE, not an event (pressureless — The Pit): just the on/off, no
      // frequency or start-level to tune, no seat in the mix bar.
      if (p.pressureless) {
        return `
        <div class="exped-card ${c.enabled ? '' : 'exped-off'}" data-card="${p.id}">
          <label class="exped-head"><input type="checkbox" data-en="${p.id}" ${c.enabled ? 'checked' : ''} ${dis}>
            <span class="exped-name" style="color:${p.color ?? 'var(--gold)'}">${p.label}</span></label>
          <div class="exped-blurb">${p.blurb}</div>
          <div class="exped-always">● A place, not an event: no frequency to tune</div>
        </div>`;
      }
      // Slider ranges WIDEN with owned investment tiers (Investigation/Exploration).
      const wB = bound(p, 'weight', acc), sB = bound(p, 'startLevel', acc);
      const sStep = p.modifiers.find(m => m.kind === 'startLevel')?.step ?? 1;
      const wStep = p.modifiers.find(m => m.kind === 'weight')?.step ?? 5;
      const cw = clampN(c.weight, wB.min, wB.max), cs = clampN(c.startLevel, sB.min, sB.max);
      const startTxt = cs >= 101 ? 'OFF' : `Lv ${cs}`;
      const startFixed = sB.min >= sB.max; // locked (no tier widened it yet)
      return `
        <div class="exped-card ${c.enabled ? '' : 'exped-off'}" data-card="${p.id}">
          <label class="exped-head"><input type="checkbox" data-en="${p.id}" ${c.enabled ? 'checked' : ''} ${dis}>
            <span class="exped-name" style="color:${p.color ?? 'var(--gold)'}">${p.label}</span></label>
          <div class="exped-blurb">${p.blurb}</div>
          ${editable ? '' : `<div class="exped-lock">🔒 ${isVaultAvailable(acc) ? 'Buy this package in the Vault to tune it' : 'This configuration is not available yet'}</div>`}
          <div class="slider-row"><span>Begins</span><input type="range" min="${sB.min}" max="${sB.max}" step="${sStep}" value="${cs}" data-start="${p.id}" ${dis || startFixed ? 'disabled' : ''}><span class="sv" data-sv-start="${p.id}">${startTxt}</span></div>
          <div class="slider-row"><span>Frequency</span><input type="range" min="${wB.min}" max="${wB.max}" step="${wStep}" value="${cw}" data-weight="${p.id}" ${dis}><span class="sv" data-sv-weight="${p.id}">${cw}</span></div>
        </div>`;
    };

    const redrawMix = (): void => {
      const m = document.getElementById('exped-mix');
      if (m) m.innerHTML = mixHtml();
    };

    const body = tempoHtml() + (pkgs.length === 0
      ? `<div class="mix-empty" style="padding:22px;line-height:1.7">
           No world packages unlocked yet. <b>Discover them in play</b>: e.g. reach <b>level 10</b> to find
           <b>Breaches</b>, slay a <b>Crowned</b> champion to command <b>Warbands</b>, or fell a <b>warlord</b>
           for <b>Demon Invasions</b>. ${isVaultAvailable(acc) ? 'Then unlock their configuration in the <b>Vault</b>,' : 'As their configurations become available,'} they'll appear
           here to tune. Until then the world runs on its sensible defaults.
         </div>`
      : `<div class="mix-label">World mix — relative frequency of your unlocked packages</div>
         <div class="mix-bar" id="exped-mix">${mixHtml()}</div>
         <div class="exped-grid">${pkgs.map(card).join('')}</div>`);
    this.expeditionSetup.innerHTML = `
      <h1>Event Weights</h1>
      <div class="acct-head">Tune the relative frequency of the world packages you've unlocked. These persist as your default for future runs; the next run you begin locks them in.</div>
      ${body}
      <div class="acct-btns"><button id="exped-cancel" data-front-back>Cancel</button>${(pkgs.length || tempoOwned) ? '<button id="exped-save">Save Weights</button>' : ''}</div>`;

    this.expeditionSetup.querySelectorAll<HTMLInputElement>('[data-en]').forEach(el => {
      el.addEventListener('change', () => {
        cfg[el.dataset.en!].enabled = el.checked;
        this.expeditionSetup.querySelector(`[data-card="${el.dataset.en}"]`)?.classList.toggle('exped-off', !el.checked);
        redrawMix();
      });
    });
    this.expeditionSetup.querySelectorAll<HTMLInputElement>('[data-start]').forEach(el => {
      el.addEventListener('input', () => {
        const id = el.dataset.start!;
        cfg[id].startLevel = +el.value;
        const sv = this.expeditionSetup.querySelector(`[data-sv-start="${id}"]`);
        if (sv) sv.textContent = cfg[id].startLevel >= 101 ? 'OFF' : `Lv ${cfg[id].startLevel}`;
        redrawMix();
      });
    });
    this.expeditionSetup.querySelectorAll<HTMLInputElement>('[data-weight]').forEach(el => {
      el.addEventListener('input', () => {
        const id = el.dataset.weight!;
        cfg[id].weight = +el.value;
        const sv = this.expeditionSetup.querySelector(`[data-sv-weight="${id}"]`);
        if (sv) sv.textContent = String(cfg[id].weight);
        redrawMix();
      });
    });
    const tEl = document.getElementById('exped-tempo') as HTMLInputElement | null;
    tEl?.addEventListener('input', () => {
      tempo = +tEl.value;
      const v = document.getElementById('exped-tempo-v');
      if (v) v.textContent = `${Math.round(tempo * 100)}%`;
    });
    const sevEl = document.getElementById('exped-severity') as HTMLInputElement | null;
    sevEl?.addEventListener('input', () => {
      severity = +sevEl.value;
      const v = document.getElementById('exped-severity-v');
      if (v) v.textContent = `${Math.round(severity * 100)}%`;
    });
    document.getElementById('exped-cancel')!.addEventListener('click', () => {
      this.expeditionSetup.classList.add('hidden'); onDone();
    });
    // Save only exists when there's something unlocked to tune (packages or tempo).
    document.getElementById('exped-save')?.addEventListener('click', () => {
      // Persist the choices as the player's default (the next run's manifest is
      // built from these). The run that begins then freezes them in (run-lock).
      for (const p of pkgs) acc.packageDefaults[p.id] = { ...cfg[p.id] };
      // The Tempo knob drives rate + concurrency together; severity is the
      // player's own second knob, written exactly as set (clampFrequency at
      // load + manifest build stays the one bounds law).
      if (tempoOwned) {
        acc.frequencyProfile = { rate: tempo, concurrency: tempo, severity };
      }
      this.saveAccount();
      this.expeditionSetup.classList.add('hidden');
      onDone();
    });

    this.expeditionSetup.classList.remove('hidden');
  }

  hideAll(): void {
    this.menuBar.closeTray();
    this.couchPanelHideAll?.();
    if (this.treeFullWindow) this.closeTree();
    this.vaultPressCleanup?.();
    this.memoryReveal.close();
    this.closeWardrobeView();
    this.closeCodexView();
    this.conversation?.reset(); this.conversationSpeakerId = null;
    this.closeInventory();
    dndCancel(); // also clear gestures on panels outside inventory
    this.salvageOpen = false;
    this.craftTargetUid = null;
    this.salvageMenu.classList.add('hidden');
    this.fontOpen = false;
    this.fontMenu.classList.add('hidden');
    this.closeRecall();
    this.oracleOpen = false;
    this.oracleTargetUid = null;
    this.oracleMenu.classList.add('hidden');
    this.vendorOpen = false;
    this.scrapMode = false;
    if (this.vendorTicker !== null) { window.clearInterval(this.vendorTicker); this.vendorTicker = null; }
    this.vendorMenu.classList.add('hidden');
    this.applyBreakChrome(); // sheds the ⚒/⚙ from bench, counter AND bag together
    this.boroughOpen = false;
    this.boroughFolkId = -1;
    this.boroughMenu.classList.add('hidden');
    delete this.boroughMenu.dataset.drop;
    this.bountiesOpen = false;
    this.bountyPendingTake = null;
    this.bountyGestureActive = false;
    this.flushBountyPoses();
    if (this.bountyBoardResizeObs) {
      this.bountyBoardResizeObs.disconnect();
      this.bountyBoardResizeObs = null;
    }
    if (this.bountyTicker !== null) { window.clearInterval(this.bountyTicker); this.bountyTicker = null; }
    this.bountyMenu.classList.add('hidden');
    this.closeChoicePopup();
    this.closeTreePopup();
    this.closeMemorySellPrompt();
    this.mapOpen = false;
    if (this.chartTimer) { window.clearTimeout(this.chartTimer); this.chartTimer = 0; }
    this.caravanOpen = false;
    this.mercOpen = false;
    this.mercMenu.classList.add('hidden');
    this.sailOpen = false;
    this.holdOpen = false;
    this.holdMenu.classList.add('hidden');
    this.vocationOpen = false;
    this.classSelect.classList.add('hidden');
    this.charSheet.classList.add('hidden');
    this.worldMap.classList.add('hidden');
    this.caravanMenu.classList.add('hidden');
    this.sailMenu.classList.add('hidden');
    this.vocationMenu.classList.add('hidden');
    this.deathScreen.classList.add('hidden');
    this.accountScreen.classList.add('hidden');
    this.escapeMenu.classList.add('hidden');
    this.startMenu.classList.add('hidden');
    this.expeditionSetup.classList.add('hidden');
    this.closeMuClassCard(); // the offered contract's chrome + muOffer clear with the card
    this.escapeMenuOpen = false;
    // Every menu-kind timeflow hold dies with its surface — hideAll is the
    // belt under every "all panels clear" path (run start, death, resets).
    this.getWorld().timeflow.releaseKind('menu');
    this.folio.sync(); // every leaf closed — the books dissolve now, not next frame
    this.disarmRebind();
    clearInspection();
    hideTooltip();
  }
}
