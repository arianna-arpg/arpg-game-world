import { dressedMend, hasNumbers, hasSymbol, symbolsFor } from '../engine/combatSymbols';
import { damageIdentity, damageMark, impactSymbol } from './vis/combatSymbols';
import { mendMeter, mendVessel, mendFade } from './vis/mendArt';
import { EncounterClock, CLOCK_STYLE } from './vis/encounterClock';
import { encounterClockView } from './encounterClockView';
import { WaymarkLayer } from './vis/waymark';
import { drawHoldBadge, drawHoldPointer, drawHoldSignal, holdCount } from './vis/holdSignal';
import { drawAssaultStandard } from './vis/assaultStandard';
import { drawFocusAxis, drawPlantCues, drawRiposteBrace, drawTrackingRoot, drawWeakenedFlight } from './vis/artFamilyCues';
import { counterArt } from '../data/thresholdArt';
import { paintSoulGlass } from './vis/thresholdArt';
import { FADE_DEFAULTS } from '../meta/modes';
import { reinforcementArrivals } from './vis/reinforcementArrivals';
import { drawGriefWound } from './vis/spiritSigns';
import { wearWrit } from './vis/writ';
import { paintCoachWard } from './vis/nightCourt';
import { wearSagaMask } from './vis/saga';
import { sagaKeyFor } from '../data/sagaArt';
import { paintQuarryWarrant } from './vis/sutureHunt';
import { HeldTimeCue } from './vis/heldTime';
import { MooringCue } from './vis/mooring';
import { paintSettledGrafts } from './vis/bonework';
import { OfferingChoice, drawOfferingChoice } from './vis/offeringChoice';
import { paintBankingTools, passageOpenPose } from './vis/passage';
import { paintTrackerGuide } from './vis/fieldStudy';
import { ARRIVAL_BEARINGS, ARRIVAL_ACROSS_FLOORS } from '../data/arrivalArt';
import { OMEN_BEARINGS } from '../data/encounterOmens';
import { veilgateGuides } from '../data/veilgate';
import { FIELD_BEARINGS, FIELD_ORDERS, FIELD_PERSONAL } from '../data/questFieldArt';
import { paintQuestBinding } from './vis/questField';
import { ODYSSEY_BEARINGS, ODYSSEY_PERSONAL } from '../data/odysseySignals';
import { VOYAGE_BEARINGS } from '../data/voyageSignals';
import { arrivalBodyReveals, arrivalDescents, bodyWorldMoments, raisedWorldMoments, witnessMomentGaps, witnessMomentPoint, trackedGroundMoments, uprightWornArrivals, wornArrivals } from '../data/worldMoments';
import { descentLift, drawArrivalLight } from './vis/arrivalLight';
import { drawTrailBed } from './vis/huntSigns';
import { activeCombatCue, drawInscriptionMotion } from './vis/inscriptionMotion';
import { INSCRIPTION_COMBAT_CUES, INSCRIPTION_MOTION_STYLE } from '../data/inscriptionMotion';
import { drawBarding, drawLeydenOrbit, drawOvercharge } from './vis/actorFittings';
import { drawWritSeal } from './vis/writSeal';
import { skyOf } from '../data/zones';
import { drawFixture, drawPane, drawPrison } from './vis/glassworks';
import { drawDeviceState } from './vis/deviceState';
import { PERF_SLABS, REN_SLAB_IDX, perfSlabsAddRen, perfSlabsCommitRen } from '../engine/perfSlabs';
import { CastBarOverlay, prepareCastBar } from './vis/castBars';
import { CastBarContrast } from './vis/castBarContrast';
import { beginFrameBakeBudget, endFrameBakeBudget, frameBakeBudgetLeft, noteFrameBakeMs } from './vis/bakeGovernor';
import { acquireTileCanvas, releaseTileCanvas } from './vis/tileCanvasPool';
import { ALTAR_BODY } from '../engine/altarBodies';
import { visibilityDiagnosticsEnabled, visibilityRecord, visibilityCaptureSurfaces } from './vis/visibilityDiagnostics';
import { drawStatusReadout, statusReadoutRows, statusReadoutAnchor, type StatusReadoutRow } from './vis/statusReadout';
import { CombatTextLayout, combatBodyRect } from './vis/combatFocus';
import { damageTextRowsInto, damageTextAlpha } from './vis/damageText';
import { DAMAGE_TEXT_CFG, type DamageTextPopup } from '../world/damageText';
import { RewardLabelLayout } from './vis/rewardLabels';
import { visitCastContacts } from './vis/combatTargets';
import { drawBuffReadout } from './vis/buffReadout';
import { skillBarSupportMarks, supportCaption, SUPPORT_PULSE_SECONDS } from '../engine/supportPresentation';
import { drawSupportCounter, counterGroupHint } from './vis/supportCounters';
import { compactChargeCounters, drawCounterLinks } from './vis/supportCounterLayout';
import { drawSupportRail, drawSupportMeter } from './vis/supportRail';
import { drawCountSeal } from './vis/hotbarSeals';
import { paintOath, oathMs } from './vis/oathArt';
import { drawSmithLine, drawSmithResult, resultSeconds } from './vis/smithLine';
import { CounterSigns } from './vis/counterSigns';
import { paintGraft, paintStock, stockMs, graftMs } from './vis/homecomingArt';
import { buffIconRect, buffAuxiliaryLift } from './vis/buffIcons';
import { buffFlow, drawFlowTile } from './vis/buffFlow';
import { survivalDials, drawSurvivalDial } from './vis/survivalDials';
import {
  HotbarCooldownTracker,
  drawHotbarCooldownCurtainEdge,
  drawHotbarCooldownRefresh,
} from './vis/hotbarRefresh';
import { buffAddendum } from './vis/buffAddendum';
import { buffMantleRows, buffRows, buffRowDetails } from '../engine/buffPresentation';
import { drawBuffMantle } from './vis/buffMantle';
import { drawSkillIcon, type SkillIconFace } from './skillIcons';
import { statusIcons, layoutStatusIcons, drawStatusIcons, drawStatusIconHover, type StatusIconHover } from './vis/statusIcons';
import { drawMeleeReach } from './vis/meleeReachLayer';
import { drawForesight, foresightProgress } from './vis/foresightLayer'; // THE FORESIGHT's painter (draws the geometry alone)
import { foresightView } from '../engine/foresight'; // THE FORESIGHT ON THE WIRE: a stub's row, else the resolve
import { altarInfluences } from '../engine/altarCues';
import { drawVotiveAltar, drawVotiveGift, votiveKind, votiveWake } from './vis/votive';
import { drawAltarInfluence } from './vis/altarCueLayer';
import { CombatMeterLayout } from './vis/combatMeters';
import { fieldDesign, framePose } from './fieldbook/art';
import { bodyActionPoseOf } from '../engine/bodyAction';
import { applyBodyActionPose } from './vis/bodyActionLayer';
import { drawActionParts } from './vis/actionParts';
import { applyCreatureMotion, applyMountedStep, hasBoundingGait, hasHoverLift, motionKind, MOTION, postRecoil } from './vis/bodyMotion';
import { flexPlate, livingBeat, paintSpineJoint, strideFrame, trailBeat } from './fieldbook/livingMotion';
import { bodySeedOf, bodySocketOf, resolveBodyPose } from './vis/creaturePose';
import { bodyWalkPoseOf } from '../engine/bodyWalk';
import { drawWalkParts, applyWalkBodyPose } from './vis/walkParts';
import { drawBodyContrast } from './vis/bodyContrast';
import { drawRaisedGuard } from './vis/raisedGuard';
import { guardArcRadians } from '../engine/combatCues';
import { chestReadout, drawChestReadout } from './vis/chestReadout';
import { drawComboPrompt } from './vis/comboPrompt';
import { leydenAnswer, drawLeydenAnswer } from './vis/leydenAnswer';
import { activeCastSlotIndex, drawCastSlot } from './vis/castReadout';
import { SlotBindingDisplay, drawSlotBindings } from './vis/slotBindings';
import { drawHotbarSlotRefusal, drawHotbarScrambleArc, drawOrbRefusalPulse, slotRefusalShakeX, refusalDuration } from './vis/skillRefusal';
import { drawAttributeMessage } from './vis/attributeBlock';
import { treePointBudget } from '../engine/skillEmpowerment';
import { concealmentActive } from '../engine/perception';
import { anatomyCueState, anatomyOverheadRise, type AnatomyCueState } from '../engine/anatomyCues';
import { feedingCueState, type FeedingTransfer } from '../engine/feedingCues';
import { drawOrbKindling, drawOrbPour, drawOrbSlot } from './vis/orbfall';
import { drawFeedingBody, drawFeedingTransfer, drawRestoreHud } from './vis/feedingCueLayer';
import { drawResourceFlow, drawResourcePickup } from './vis/resourceFlowLayer';
import { RESOURCE_FLOW } from '../data/resourceVisuals';
import { companionCueState, type CompanionCueFlash } from '../engine/companionCues';
import { COMPANION_CUE_CFG } from '../data/companionCues';
import { drawCompanionCueBody, drawCompanionCueLinks, drawCompanionCueFlash } from './vis/companionCueLayer';
import { ANATOMY_CUE_CFG } from '../data/anatomyCues';
import { drawAnatomyBody, drawAnatomyMeters, drawWeakPointBar, drawWeakPointOrb, drawSegmentWound } from './vis/anatomyCueLayer';
import { drawSatellites } from './vis/satelliteLayer';
import { drawGuardArts } from './vis/guardArtsLayer';
import { drawAuroras } from './vis/auroraLayer';
import { drawGuardians } from './vis/guardianLayer';
import { drawCreepers } from './vis/creeperLayer';
import { drawOrbMote } from './vis/orbMote';
import { ASSAULT, assaultOrbitPositions } from '../engine/assault';
import { cosmeticPortalColor, drawCosmeticPortal, cosmeticProjectileExtent, cosmeticHotbar, drawCosmeticHotbar, hotbarFramePath } from './vis/cosmeticEffects';
import { HIVECALL } from '../engine/hivecall';
import { drawProgressRail, rumorFraction } from './vis/rumorRail';
import { CosmeticTrails, cosmeticBody, cosmeticLoadoutFor, cosmeticPick, drawCosmeticMotif, drawCosmeticOrbit, classModelFor } from './vis/cosmetics';
import { cosmeticSummonSkill, cosmeticSkillPaint, cosmeticSkillColor } from '../meta/cosmetics';
import { COSMETIC_CFG } from '../data/cosmetics';
// ---------------------------------------------------------------------------
// Canvas renderer: world (camera-following) + HUD. Placeholder geometry art —
// every visual reads its color/shape from the data definitions.
// ---------------------------------------------------------------------------

import { drawTreasureChest } from './vis/containers';
import { drawPlayerDeath, drawPlayerDeathScreenFlash } from './vis/playerDeath';
import { destinationLabelVisible } from './vis/destinationLabels';
import { replenishmentActive } from '../engine/replenishment';
import { clamp, dist, mixHex, type Vec2 } from '../core/math';
import { RENDER_SCALE_CFG } from './renderScale';
import { DEFAULT_CURSOR_OPTIONS, drawAimReticle } from '../core/cursor';
import { grantedTags, instHasCaroms, instanceChargeCost, instanceCultivar, instanceMeta, instanceMods, instanceSyzygy, metaFaceOf, instanceTriggerArmed, instanceUseCharges, poolReadOf, skillContextTags, SKILL_RARITIES, treeSpentBranch } from '../engine/skills';
import { runnerTip } from '../engine/gardenInscriptions';
import { cultivarPulseRadius, cultivarStageToCode, cultivarStrainColor } from '../engine/cultivars';
import { leydenElementColor } from '../engine/leyden';
import { skillInstanceName } from '../engine/skillEmpowerment';
import { ITEM_RARITIES } from '../engine/items';
import { memoryKindDefByBase } from '../engine/memories';
import { visualMotionId } from '../engine/visualMotion';
import { inspectionGestureHeld } from '../ui/inspectionMode';
import { drawGroundItem, groundDropLabelAlpha } from './groundItems';
import { TOWN_PORTAL_CFG } from '../data/townportals';
import { VESTIGES } from '../data/vestiges';
import { abilityEssenceOfTier, ESSENCES } from '../data/essences';
import { STATUS_DEFS, type StatusBodyCue, type StatusDef } from '../engine/status';
import { toneTint } from '../engine/tuning';
import type { Actor } from '../engine/actor';
import { throngEvolution } from '../engine/throngEvolution';
import { throngMarkerOf, throngSightSet, wornThrongKindsOf } from '../engine/throng';
import type { GrabVerb } from '../engine/grab';
import { legacyGripVerb, paintRestraint } from './vis/restraint';
import { PLY_CFG } from '../engine/plies';
import { focusBodyOf, SEG_CFG, segLook, segR, segsHittable } from '../engine/segments';
import { actorAnatomyRig, actorHurtBoundR, forEachLiveAnatomyLobe } from '../engine/combatAnatomy';
import { CHARGE_DEFS, chargeColor } from '../engine/charges';
import { ELEMENTAL_REMNANT_MARKS, REMNANT_KINDS } from '../data/remnants';
import { ORB_DEFS } from '../data/orbs';
import { RUNE_INFO } from '../data/invocations';
import { comboCueRows } from '../engine/comboCues';
import { drawComboBody, drawComboHud } from './vis/comboCueLayer';
import { poolCueRows } from '../engine/reserveCues';
import { payloadCueRows, type PayloadCueRow } from '../engine/payloadCues';
import { procCueRows } from '../engine/procCues';
import { drawBuffMagazine, drawCooldownReturn, drawProcBody, drawProcHud } from './vis/procCueLayer';
import { drawPayloadBody, drawPayloadHud, drawPayloadPlacements } from './vis/payloadCueLayer';
import { drawPoolVents, drawPoolVentHud } from './vis/reserveCueLayer';
import { CORPSE_CFG, LOW_LIFE_FLASH_SEC, REMNANT_COLORS, SNOW_CFG } from '../engine/world';
import type { NpcSpeechLine, RealmGateView, Seat, World } from '../engine/world';
import { DIALOGUE_CFG } from '../data/dialogue';
import { SPEECH_ATTENTION_CFG } from '../data/speechAttention';
import { liveActorPortrait } from './actorPortrait';
import { retinueView } from './retinueView';
import { drawRetinue } from './vis/retinue';
import { mantleView, clutchViews, plateHover } from './mantleView';
import { drawMantle, drawClutch, broodFind } from './vis/mantle';
import { studyBuff, standingView, drawStanding } from './vis/standing';
import { BOUNTY_BOARD_CFG } from '../data/bountyboard';
import { ATTENTION_CFG, collectAttention } from '../world/attention';
import {
  floatKindOn, noticeChannelOn, NOTICE_CFG, PICKUP_FEED_CFG, type NoticeEntry,
} from '../world/bulletins';
import { dayCycle, sceneSkyTime } from '../world/daynight';
import { cellWalkRectDirtySince, isCellWalkField, type CellWalkField } from '../world/tiledWalk';
import { regionKind, SURVIVAL_RESOURCES } from '../world/regions';
import { drawArenaLining } from './vis/arenaLining';
import { storyPointVisible } from './vis/storyVisibility';
import type { PlacedStructure } from '../engine/levelgen';
import { stratumOf } from '../world/strata';
import { VOYAGE_ZONE_ID } from '../world/voyage';
import { blocksMovement, blocksProjectiles, doodadRuleOf, hitSurfaceOf, pitRegionOf, type Doodad } from '../engine/levelgen';
import { fellFace } from '../engine/rampage';
import type { HitShape } from '../engine/shapes';
import { PROJ_FORM_GEO } from '../engine/projForms';
import { projectileDrawScale } from './vis/projectileBounds';
import { actorInView } from './vis/actorBounds';
import { transitRing } from '../data/transit';
import { drawMemorial, memorialName, memorialLabels, type MemorialLabel } from './vis/memorial';
import { drawShaftLamp } from './vis/shaftLamp';
import { ControlRim, drawControlRim, shadeControlReadout } from './vis/controlRim';
import { EVENT_COLOR, gateLookOf } from '../data/gateVisuals';
import { courtLord } from '../packages/courts';
import { boundaryGateOf } from '../data/boundaryGates';
import { VEIL_DEFAULTS, veilPresenceAlpha } from '../engine/veil';
import { DEFENSE_CFG } from '../engine/defense';

/** View-cull margin beyond a doodad's own radius: canopy crowns, vent rims,
 *  and blob `grow` passes all overdraw past the disc — the pad keeps their
 *  edges from popping at the screen border. */
const RENDER_CULL_PAD = 150;
import { floorStyleOf, roofStyle } from '../data/structures';
import { paintFloorRect } from './vis/floors';
import { DEFAULT_KEYBINDS, keyDisplay, resolveBindTokens, type ActionId, type Settings, resolveSeatPadBinds } from '../meta/settings';
import { drawRite } from './vis/harvestRite';
import { HARVEST_SLOT_ACTIONS } from '../engine/harvest';
import { UI_SCALE_CFG } from '../ui/uiScale';
import { Z_LADDER } from '../ui/zorder';
import { padDisplay } from '../core/gamepad';
import { drawPickupRows } from './vis/aftercast';
import { drawPinPrompt } from './vis/pinPrompt';
import { collectActiveFx, collectFalterK, type ActiveFx } from './screenFx';
import { afflictionPressureOf, type AfflictionPressure } from '../engine/afflictionPressure';
import { LocalStatusInk } from './vis/rimLayout';
import { AfflictionRim, composeAfflictionPaint, drawAfflictionLayers, type AfflictionEdge } from './vis/afflictionEdge';
import { RARITY_DEFS } from '../engine/rarity';
import { DEFAULT_ENEMY_RANK } from '../meta/enemyDisplay';
import { drawEnemyRank, rankMark } from './vis/fieldRegalia';
import { targetSkin, targetFrame } from './vis/targetFrame';
import { TargetReadout, enemyLife, canIdentify, targetTags, tagsBelow, lifePercent, fitEnemyTitle } from './vis/enemyReadout';
import { magicPackLinks } from '../engine/magicPacks';
import { MAGIC_PACK_CFG, MAGIC_PACKS } from '../data/magicPacks';
import { drawMagicPackEffects, drawMagicPackRole } from './vis/magicPackLayer';
import { eliteAffixLinks } from '../engine/eliteAffixes';
import { drawEliteAffixEffects } from './vis/eliteAffixLayer';
import { FACTIONS, MONSTERS, type MonsterDef } from '../data/monsters';
import { MuGuide } from './vis/muGuide';
import { SceneGuide, teachingStage } from './vis/sceneGuide';
import { drawVesselAnswer } from './vis/vesselAnswer';
import { APPARITION_ROLE, MU_CFG } from '../data/mu';
import { PACK_CFG, packLinks, type LinkStyleOf, type PackLink } from '../engine/pack';
import { contrastGuard, hash01, hexToRgb, shade, valueNoise, withAlpha } from './vis/color';
import { materialOf, rampOf } from './vis/materials';
import { adornSprite, bodyFlashSprite, bodySprite, drawLiveParts, drawPartSpecs, lookOf, bodyTracksFacing, spriteHalf, type BodyLook } from './vis/body';
import { bodyTintSprite, drawAdornHitFlash, drawBodyHitFlash, hitFlashAlphaOf } from './vis/hitFlash';
import { TELL_CFG, tellDressOf } from '../engine/tells';
import { guardReleaseCue } from '../engine/warningCues';
import { encounterCueOf } from '../engine/encounterCombat';
import { WARNING_CUE_CFG } from '../data/warningCues';
import { drawGuardReleaseGround, drawEncounterCue, warningCueLean } from './vis/warningCueLayer';
import { drawParryReady, drawReflectedCue } from './vis/combatCueLayer';
import { armedStatusCues } from '../engine/armedCues';
import { drawArmedCues } from './vis/armedCueLayer';
import { reactiveCueOf, wardCueActive } from '../engine/combatReadability';
import { REACTIVE_CUE_CFG } from '../data/combatReadability';
import { drawReactiveCue, drawGaspSpark, drawWardBody, drawWardLinks } from './vis/combatReadabilityLayer';
import { drawCastingCue } from './vis/castingCueLayer';
import { drawCastPreparation } from './vis/skillCastPreparation';
import { playerCastPreparation } from '../engine/playerCastVisual';
import { COMBAT_CUE_CFG } from '../data/combatCues';
import { drawFrameBodyCue } from './vis/frameVoice';
import { collectStatusBodyCues, drawShellCue, drawPoiseCue, statusBodyLean, drawStatusBodyCue } from './vis/defenseCueLayer';
import { drawSurvivalDistress } from './vis/survivalDistress';
import { DEBUFF_LOOKS } from '../data/debuffLooks';
import { drawWatchSense, drawWatchTrails } from './vis/watchLayer';
import { drawMovementTether } from './vis/movementTetherLayer';
import { driftColor } from './vis/colorDrift';
import { drawPortraitInto, portraitSubjectOf, portraitTile, type PortraitDefLike, type PortraitSubject } from './vis/portrait';
import { abilityArtworkImage, abilityArtworkUrl } from './abilityArtwork';
import { ultimateIllustrations } from './vis/ultimateIllustrations';
import { EYECATCH_STYLES } from './vis/eyecatch';
import { eyecatchElapsed, ULT_CFG, type EyecatchState } from '../engine/ultimates';
import { gaugeFrac, gaugeLocked, gaugeReady } from '../engine/gauge'; // THE GAUGE's slot meter
import { baked, drawGlow, drawGroupLongShadows, drawShadow, releaseCanvas, sunCast } from './vis/sprites';
import { drawCutStone, drawSlabCourse, propSurface } from './vis/propSurface';
import { extractionLookFor } from '../data/extraction';
import { TendingHand } from './vis/reviveHand';
import { drawArmOffer } from './vis/borough';
import { paintOpenSeam } from './vis/marrow';
import {drawCampaignGate} from './vis/campaignFront';
import {FRONT_TIME} from '../data/campaignFrontArt';
import { LiminalCrossing, drawLiminalArch, drawLiminalSeam, drawLiminalInterior } from './vis/liminal';
import { drawRiftworkGate } from './vis/riftwork';
import { riftworkClosure } from '../data/riftworkArt';
import { breachCrown, breachMembrane, drawCleftGate, faultGrains, faultTrail, faultReach, tornGround } from './vis/worldTears';
import { drawRuneRing } from './vis/runeRing';
import { registerVisCache, trimVisCaches } from './vis/caches';
import { resolveSpeech, revealedChars, wrapSpeech, resolveNameTokens, dodgeSpeechBox, layoutSpeechSeats, speechTailBase, type SpeechStyle, type SpeechRect, type SpeechSeatMemory } from './vis/speech';
import { drawEdgeOverlay, qFrac } from './vis/overlays';
import { canvasCap, canvasCapsReport } from './vis/canvasCaps';
import { GroundRenderer } from './vis/ground';
import { CANOPY_PAINTERS, CANOPY_STATIC, PAINTERS, paintBakedWhole, paintBlendUnderlay, paintGroupShadows, type DoodadVisualDef, type PaintEnv } from './vis/painters';
import { blitBudgetedCrown, CanopySlices, EMPTY_PARAMS } from './vis/canopy';
import { CanopyEyes, type EyedGroup } from './vis/canopyEyes';
import { WallEyes } from './vis/wallEyes';
import { RoomVeil } from './vis/roomVeil';
import { SightVeil } from './vis/sightVeil';
import { dressFading, softDryFace } from './vis/dressFade';
import { dissolveDebrisAlpha, drawDissolveCracks, drawDissolves } from './vis/dissolveLayer'; // THE DISSOLUTION GRAMMAR's fragment engine (+ the litter painter + break voices register)
import { drawEntryWings } from './vis/entryGroundArt';
import { drawEmergences, emergePoseOf, emergeRecordOf } from './vis/emergeLayer'; // THE EMERGENCE GRAMMAR's ground share + the arriving body's pose
import { drawStatusVoices } from './vis/statusVoiceLayer'; // THE STATUS VOICE — every landing accents its body (+ the nine family voices register)
import './vis/worldMoments';
import { corpseTumblePose } from './vis/worldVoices'; // THE WORLD'S OWN VOICES (toll / thrum / tune register) + the spilled body's tumble
import './vis/cryVoices'; // THE CRY VOICES (clash / glint / blur / ward register) — the combat cries' drawn twins (M-CRY)
import { BODY_FALL_SECONDS, deathVoiceOf, hitTintOf, type BodyFall } from '../engine/bodyVoices'; // THE HIT TINT — the body flash in the blow's own color
import { DOODAD_VISUALS } from '../data/doodadVisuals';
import { paintSurfaceMotion } from './vis/surfaceMotion';
import { LightLayer } from './vis/lights';
import { drawSkyField, drawWeatherFx, drawWindLines, WindFlow, skyGeoOf, skyRawIntensity, WEATHER_FX, type SkyFieldView, type SkyGeo } from './vis/weatherFx';
import { drawFogLayer } from './vis/fogLayer';
import { drawCreepLayer } from './vis/creepLayer';
import { vaporTear } from './vis/vaporTear';
import { drawFluxLayer } from './vis/fluxLayer';
import { drawWaterCell, shoreMask, type AnimatedRegionCell } from './vis/whitecaps';
import { drawTrackLanes, drawTrackRiders, drawTrackWarnArcs } from './vis/trackLayer';
import { drawGeyserBroil, drawGeyserColumns } from './vis/geyserLayer';
import { drawVentRideBroil, drawVentRideJets } from './vis/ventRideLayer'; // THE VENT-RIDE (the scald kit): the cast's broil + the flight's jet
import { drawLakeBroil } from './vis/lakeLayer';
import { boilRamp, drawBoilCells, groundedCellsIn } from './vis/boilLayer'; // THE GROUNDED STRIKE's telegraph (the crone's boil)
import { drawTrapworkTells } from './vis/trapLayer';
import { drawEffectVoice } from './vis/effectVoice';
import './vis/projectileEndVoice';
import { PROJECTILE_END_STYLE } from '../data/projectileEndings';
import './vis/attackSequenceVoice';
import { drawSkillMark } from './vis/skillBurstVoice';
import { mechanicMarks, type MechanicMark } from '../engine/mechanicMarks';
import { drawDeathBurstMark, drawMechanicField, drawMechanicLink, drawMechanicMarks } from './vis/mechanicVisuals';
import './vis/skillStrikeVoice';
import { drawLightningTrace } from './vis/lightningVoice';
import { drawMovementTrail } from './vis/skillMovementVoice';
import { drawCometBodyUnder, drawCometBodyOver, drawFrameCageOverlay } from './vis/cometVisuals';
import { drawRecallMark, drawSelfBanks } from './vis/skillSelfVoice';
import { drawPresenceBadge } from './vis/skillPresenceVoice';
import { selfBankCuesOf } from '../engine/skillSelfVisual';
import { drawSkillTether } from './vis/skillTargetVoice';
import { predictedTetherPose, skillTetherVisual } from '../engine/skillTetherVisual';
import { drawMartialMark } from './vis/fieldMarks';
import type { MagneticMark } from '../engine/magneticField';
import { drawCompassMark, meridianOutline, shapeMeridian } from './vis/compassInk';
import { meridianReach } from '../engine/meridian';
import { drawSkillFlightWake, drawFlightAura, drawSkillField, clipSkillField, fieldProfile } from './vis/skillFlightVoice';
import { drawProjectileHead } from './vis/projectileHead';
import { fieldMendPhase, fieldMendAge, type SkillFieldVisual } from '../engine/skillFieldVisual';
import './vis/groundRising'; // Ground-born encounters signal through soil, dust and grasping hands.
import './vis/battleDoctrines';
import './vis/summonPacts'; // Authoritative soul banks, collected parts and burial grounds.
import type { CrucibleRim } from '../engine/bespokeUltimates';
import { drawCrucibleRim, drawAnchorClock, drawConductor, drawTotality } from './vis/crucibleArts';
import { traceAoePath } from './vis/aoeTrace'; // THE AOE TRACER — one path builder per registered figure (drawn == tested with world.ts inAoe)
import { AOE_SHAPE } from '../engine/skills';

import { riderSurface as trackRiderSurface, trackPose } from '../engine/tracks';
import { UnderstoryLayer } from './vis/understory';
import { CAMERA_CFG, cameraModeOf, couchConfineRect, couchFit, makeCameraLockRelease, placeCamera, resetCameraLockRelease, stepCameraLockRelease } from './camera';
import { COUCH_CFG, couchBerthFor, couchCameraSpec, couchPlayerInfo, type CouchBerth, type SeatProfileId } from '../data/couch';
import { drawVoidFrame, voidBaseOf } from './vis/voidFrame';
import { activePieces } from '../world/shape';
import { traversalPose, traversalVeil } from '../engine/traversal';
import './vis/paintersGloam'; // side-effect: the Gloamwood kit's painters register
import './vis/paintersHallow'; // side-effect: the Hallow-country kit's painters register
import './vis/paintersAether'; // side-effect: the Aetherial kit's painters register
import './vis/paintersHome'; // side-effect: the hearth-and-bed kit's painters register
import './vis/paintersInn'; // side-effect: THE INN KIT's painters register (the public house's furniture)
import './vis/paintersSea'; // side-effect: the ship-deck kit + ghost hull register
import './vis/paintersGarden'; // side-effect: the Garden kit's painters register
import './vis/paintersGrove'; // side-effect: the Grove kit's painters register
import './vis/paintersWarfront'; // side-effect: the Warfront kit's painters register
import './vis/paintersFieldCurios'; // side-effect: Biome Wells & Field Curios painters register
import './vis/paintersBreakables'; // side-effect: Biome Breakables & Tactical Wreckage painters register
import { drawAmbientFx, type AmbientFxSpec } from './vis/ambientFx';
import { WEATHER_DEFS, type WeatherKind } from '../world/weather';
import { foldZoneWash } from '../world/zoneWash';
import { lifeClasp } from './vis/lifeClasp';
import { drawGuardDial, drawVitalOrb, guardAt, guardLayout, type GuardSector } from './vis/vitalHud';
import { VITAL_DIAL } from './vis/vitalMaterials';
import { VIS_ABLATE, VIS_CFG, VIS_TELEMETRY } from './vis/visConfig';
import { AIM_TICK_STYLES, DEFAULT_AIM_TICK } from './vis/aimtick';

const SLOT_KEYS = ['LMB', 'RMB', '1', '2', '3', '4', '5', '6'];

type PoolHistory = Record<'poise' | 'insight', { last: number; max: number; state: number; at: number }>;

const warnedUnrenderedKinds = new Set<string>();

/** THE PACK LAYER (engine/pack.ts): the def-registry lookup the pure link
 *  derivation takes as an injected resolver — the leaf stays free of data
 *  imports, and the CLIENT resolves through this identical function off its
 *  own registry, so both halves of a co-op session draw one structure. */
const PACK_LINK_STYLE_OF: LinkStyleOf = defId =>
  (defId ? MONSTERS[defId]?.bond?.link : undefined);
/** Reused dash arrays — set once, mutated in place (no per-link alloc). */
const EMPTY_DASH: number[] = [];
const ECHO_DASH = [4, 3];
const PACK_DASH: number[] = [0, 0];
const SURVIVAL_RESOURCE_LIST = Object.values(SURVIVAL_RESOURCES);
const EMPTY_ANATOMY_CUE: AnatomyCueState = { weakpoints: [], parts: [], segments: [] };
const SHRINE_STONE_RAMP = rampOf('#5a5a66', materialOf('stone'));
const ALTAR_STONE_RAMP = rampOf('#565662', materialOf('stone'));
const FONT_STONE_RAMP = rampOf('#4a4056', materialOf('stone'));

function fxRimSprite(radius: number, color: string, lineWidth: number): HTMLCanvasElement {
  const rq = Math.round((radius + 3) * 2) / 2;
  const lw = Math.round(lineWidth * 2) / 2;
  const half = Math.ceil(rq + lw + 16);
  return baked(`fxRim|${color}|${rq}|${lw}`, half * 2, half * 2, c => {
    c.strokeStyle = color;
    c.lineWidth = lw;
    c.shadowColor = color;
    c.shadowBlur = 6;
    c.beginPath();
    c.arc(0, 0, rq, 0, Math.PI * 2);
    c.stroke();
  });
}

function rarityPipSprite(pipRadius: number, fillCol: string, shadowCol: string): HTMLCanvasElement {
  const rq = Math.round(pipRadius * 2) / 2;
  const half = Math.ceil(rq + 3);
  return baked(`rarityPip|${fillCol}|${shadowCol}|${rq}`, half * 2, half * 2, c => {
    const dot=(x:number,y:number,r:number,color:string)=>{
      c.fillStyle=color;
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    dot(0,0,rq+1.25,'#150f21');
    dot(0,0,rq+.4,shadowCol);
    dot(0,0,rq,fillCol);
    dot(-.45,-.55,rq*.52,'#fffcde');
  });
}

type RemnantMark = Parameters<typeof drawSkillMark>[1];
function paintRemnant(ctx: CanvasRenderingContext2D, color: string, mark?: RemnantMark): void {
  if (mark) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = ctx.fillStyle = '#1c1924'; ctx.lineWidth = 3.6;
    drawSkillMark(ctx, mark, 7.8, .5);
    ctx.shadowColor = color; ctx.shadowBlur = 4;
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 1.6;
    drawSkillMark(ctx, mark, 7, .5);
  } else {
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5, 0); ctx.lineTo(0, 8); ctx.lineTo(-5, 0); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#eee3d6'; ctx.lineWidth = 1.2; ctx.stroke();
  }
}
function remnantSprite(color: string, mark?: RemnantMark): HTMLCanvasElement {
  return baked(['remnant', color, mark ?? ''].join('|'), 60, 60, ctx => paintRemnant(ctx, color, mark));
}

function flashDiscSprite(color: string): HTMLCanvasElement {
  return baked(`flashDisc|${color}`, 128, 128, c => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.25, withAlpha(color, 0.6));
    g.addColorStop(1, withAlpha(color, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 64, 0, Math.PI * 2);
    c.fill();
  });
}

/** The low-life vignette's heartbeat waveform: two smooth gaussian swells per
 *  cycle (the lub, then the softer dub from VIS_CFG.lowLife.beat), then a long
 *  quiet diastole. Phase in [0,1); each swell is also evaluated one cycle to
 *  either side so a bump straddling the seam stays continuous. Smoothness is
 *  the safety property here — the vignette breathes, it never steps. */
function lubDub(phase: number): number {
  const { lub, dub } = VIS_CFG.lowLife.beat;
  let v = 0;
  for (const b of [lub, dub]) {
    for (const ph of [phase - 1, phase, phase + 1]) {
      const d = (ph - b.at) / b.width;
      v += b.amp * Math.exp(-0.5 * d * d);
    }
  }
  return Math.min(1, v);
}

/** Lerp two hex colours, returned as the "r,g,b" body of an rgba() string. */
function blendRgb(from: string, to: string, k: number): string {
  const a = hexToRgb(from), b = hexToRgb(to);
  return `${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)}`;
}

export class Renderer {
  private readonly muGuide = new MuGuide();
  private readonly sceneGuide = new SceneGuide();
  private floatingTextLayout = new CombatTextLayout(() => ({ ...VIS_CFG.combatFocus.numbers, enabled: true }));
  private rewardLabelTuningCache = { ...VIS_CFG.drops.rewardLabels, enabled: true as const };
  private rewardLabelLayout = new RewardLabelLayout(() => {
    const r = VIS_CFG.drops.rewardLabels;
    const c = this.rewardLabelTuningCache;
    c.gap = r.gap; c.step = r.step; c.rings = r.rings; c.maxLabels = r.maxLabels;
    return c;
  });
  private combatMeters = new CombatMeterLayout();
  private castBars = new CastBarOverlay();
  private castBarContrast = new CastBarContrast();
  private cosmeticTrails = new CosmeticTrails();
  private lookActionMemo = new WeakMap<object, boolean>();
  ctx: CanvasRenderingContext2D;
  cam = { x: 0, y: 0 };
  /** THE PACK LAYER's link scratch (engine/pack.ts): the derivation writes
   *  through it every frame, so a steady court allocates nothing. */
  private packLinkBuf: PackLink[] = [];
  /** Screen-space mouse, fed by main each frame — HUD hover affordances
   *  (buff-pip names) read it; (-1,-1) = no pointer. */
  hudMouse = { x: -1, y: -1 };
  /** Only a real mouse over the play surface may nominate a dwell target. */
  speechPointerEnabled = false;
  /** THE UI-SCALE SUB-PASS state (Settings.uiScale — ui/uiScale.ts): the
   *  VIRTUAL canvas dims + mouse, physical ÷ scale, refreshed each frame in
   *  render(). Every pure screen-space widget pass draws against uiW/uiH
   *  under one ctx.scale so the whole HUD grows together; hover math inside
   *  those passes must compare uiMouse, never hudMouse. */
  private uiW = 0;
  private uiH = 0;
  private uiMouse = { x: -1, y: -1 };
  /** THE PRESSABLE BAR (drawn == tested): every HUD skill-slot rect as THIS
   *  frame drew it, in CSS pixels — main.ts hit-tests a mouse press (and a
   *  touch, one day) against these, never a re-derivation, so a UI-scale
   *  notch, a render-scale step or a couch flank anchor can never make the
   *  hand and the eye disagree. Rebuilt every drawHud; seatId names whose
   *  bar (the mouse serves only the local hero's). */
  hudSlotRects: { seatId: string; slot: number; x: number; y: number; w: number; h: number }[] = [];
  /** Drawn orb bounds in CSS pixels, in the same coordinate system as slot presses. */
  hudOrbRects: { seatId: string; tooltipY: number; sectors?: readonly GuardSector[]; orb: 'life' | 'mana'; x: number; y: number; w: number; h: number }[] = [];
  hudResourceAt(seatId: string, x: number, y: number) {
    for (const rect of this.hudOrbRects) {
      if (rect.seatId !== seatId) continue;
      const dx = (x - rect.x - rect.w / 2) / this.uiToCss;
      const dy = (y - rect.y - rect.h / 2) / this.uiToCss;
      const r = rect.w / (2 * this.uiToCss);
      if (dx * dx + dy * dy <= r * r) return rect;
      if (rect.sectors) {
        const guard = guardAt(rect.sectors, dx, dy, r);
        if (guard) return { ...rect, guard };
      }
    }
    return null;
  }

  /** THE PRESSABLE META (drawn == tested): every slot's META mini-button
   *  rect as this frame drew it (CSS px) — main.ts hit-tests a plain click
   *  against these and lands it as THAT slot's meta press (no modifier).
   *  Rebuilt every drawHud beside the slot rects. */
  hudMetaRects: { seatId: string; slot: number; x: number; y: number; w: number; h: number }[] = [];
  /** THE HUD CLUSTER's drawn box per seat (orbs + bar + XP strip, CSS px) —
   *  published each frame beside the slot rects so a DOM surface can seat
   *  itself off the cluster the renderer actually drew (THE MENU BAR's
   *  'bar' anchor, ui/menubar.ts — drawn == seated). */
  hudClusterRects: { seatId: string; x: number; y: number; w: number; h: number }[] = [];
  /** Current debuff icon bounds in CSS pixels, matching mouse hit areas. */
  statusIconRects: {seatId:string;id:string;x:number;y:number;w:number;h:number;fraction?:number}[] = [];
  private statusIconHover?: StatusIconHover;
  /** virtual (uiW×uiH) → CSS-pixel factor for the current frame (render()). */
  private uiToCss = 1;
  /** The PAD's assisted aim (world point + soft-lock target id), fed by main
   *  each frame while the pad owns the reticle; null = mouse aim, no reticle.
   *  Doubles as "where is the cursor, really" for aim-anchored affordances
   *  (the elite nameplate hover follows it). */
  padAim: { x: number; y: number; lockId: number | null } | null = null;
  /** COUCH GUEST reticles (data/couch.ts): each guest's live assisted aim +
   *  soft-lock, fed by main each frame in the guest's class tint — two
   *  cursors on one screen need two identities. Empty outside couch play. */
  couchAims: { x: number; y: number; lockId: number | null; color: string; seatId: string }[] = [];
  /** Local seats (including P1 when locked to a pad) whose controller is currently lost. */
  couchPadLost: string[] = [];
  /** P1's active device mode ('auto' solo, 'kbm' or 'pad' in co-op) so P1's bar labels stay honest. */
  p1DeviceMode: 'auto' | 'kbm' | 'pad' = 'auto';
  /** World→screen scale. >1 zooms in; the bigger zones keep it from cramping.
   *  BASE is the classic constant; the COUCH FRAME (data/couch.ts) widens the
   *  live value by couchStretch — smoothed toward couchFit each frame, hard-
   *  floored at the stretch cap. Solo keeps couchStretch pinned at exactly 1,
   *  so every consumer of `zoom` reads the byte-identical classic 1.3. */
  private baseZoom = 1.3;
  private couchStretch = 1;
  /** THE SHOWCASE ZOOM (src/showcase/engine.ts): a skill showcase stage frames
   *  its own span; the live game never calls this and keeps the classic 1.3. */
  setBaseZoom(z: number): void { this.baseZoom = z; }
  /** WORLD ONLY (the skill showcase engine): draw the world and its light,
   *  nothing that speaks to a player — no labels, speech, floating text,
   *  reticle, screen overlays or HUD. The live game leaves it false. */
  worldOnly = false;
  /** THE DIRECTOR'S EYE (src/director/): a capture rig's camera focus. Wins
   *  over every other follow point while set; the live game leaves it null. */
  directorFocus: { x: number; y: number } | null = null;
  /** THE CLEAN PLATE (src/director/): a capture take may hide the overhead
   *  readouts (life, ply, poise and shield bars, grab meters, cast bars),
   *  keeping the world, its telegraphs and its light, and may lift the
   *  positional sight veil. The live game leaves both false. */
  directorClean = false;
  directorNoSightVeil = false;
  /** THE CINEMATIC OVERLAYS (src/director/): with worldOnly set, still draw
   *  the screen moments that belong to the action rather than the HUD (the
   *  ultimate's eyecatch pane, the held-time wash, crossings, a survived
   *  death's fade and the death flash). The live game leaves it false. */
  directorCinematic = false;
  /** THE CAPTURE VIEWPORT (src/director/): render the world at this size
   *  instead of the window's (a 4K take from a smaller window). The element
   *  keeps the window's CSS size; null = the window, the live game's value. */
  private captureViewport: { w: number; h: number } | null = null;
  setCaptureViewport(v: { w: number; h: number } | null): void {
    this.captureViewport = v ? { w: Math.max(2, Math.round(v.w)), h: Math.max(2, Math.round(v.h)) } : null;
    this.resize();
  }
  /** The CSS frame the buffer spans: the capture viewport, else the window. */
  private get frameW(): number { return this.captureViewport?.w ?? window.innerWidth; }
  private get frameH(): number { return this.captureViewport?.h ?? window.innerHeight; }
  private get zoom(): number { return this.baseZoom * this.couchStretch * this.pixelScale; }
  /** Frame delta off the sim clock (canopy/roof fade smoothing). */
  private frameDt = 0;
  private lastRenderTime = 0;

  /** THE CREST OVERLAY (render/renderScale.ts): a full-resolution sibling
   *  surface stacked over the world canvas. While the render scale sits
   *  under 1, every READING surface — the word layer (labels, speech,
   *  floaters, reticle) and the screen-space HUD passes — draws HERE at
   *  native pixels while the world keeps its scaled buffer: legibility is
   *  never traded for frame rate (the UI Scale dial stays the one owner of
   *  interface size). At scale 1 it is inert — hidden, unpainted, zero
   *  cost — and the classic single-canvas composition is byte-identical.
   *  THE SCALED-MODE TRADE, stated honestly: on the overlay, words ride
   *  ABOVE the light layer and weather washes (they cannot both be sharp
   *  and under a wash painted on another surface) — full-screen fades that
   *  must cover the HUD draw on the overlay too, so covers still cover.
   *  Those fades cover every CANVAS surface, and only those: the overlay
   *  sits on THE UI STACK LAW's crest rung (ui/zorder.ts), UNDER every
   *  activatable DOM panel — at scale 1 the same words and fades draw on
   *  the unpositioned world canvas below all DOM, and the crest keeps
   *  that truth at every notch (a death screen is never overdrawn by the
   *  floaters that killed you). */
  private overlay: HTMLCanvasElement;
  private octx: CanvasRenderingContext2D;

  constructor(
    public canvas: HTMLCanvasElement,
    private getSettings?: () => Settings,
  ) {
    this.ctx = canvas.getContext('2d')!;
    registerVisCache({ id: 'castBarContrast', count: () => this.castBarContrast.count(),
      bytes: () => this.castBarContrast.bytes(), onZoneSwap: () => this.castBarContrast.invalidate(),
      onRunSwap: () => this.castBarContrast.reset() });
    this.overlay = document.createElement('canvas');
    this.octx = this.overlay.getContext('2d')!;
    const os = this.overlay.style;
    os.position = 'fixed'; os.left = '0'; os.top = '0';
    os.pointerEvents = 'none'; os.zIndex = String(Z_LADDER.crest); os.display = 'none';
    (canvas.parentElement ?? document.body).insertBefore(this.overlay, canvas.nextSibling);
    visibilityCaptureSurfaces(canvas, this.overlay);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    // Warm the canvas capability probe (vis/canvasCaps.ts) off the hot
    // path: verdicts are lazy (first canvasCap ask) and the GPU-class
    // probe costs ~a frame ONCE — spend it here in boot/menu idle, never
    // mid-fight on the first pall.
    const idle: (f: () => void) => unknown =
      typeof requestIdleCallback !== 'undefined' ? requestIdleCallback : (f) => setTimeout(f, 400);
    idle(() => { try { canvasCapsReport(); } catch { /* probe failure = default verdicts */ } });
    // THE LITE TIER's per-kind composite bakes (drawLite) join the cache
    // steward: tiny (a handful of kinds), dropped at every zone boundary.
    registerVisCache({
      id: 'lite',
      count: () => this.liteSprites.size,
      bytes: () => {
        let b = 0;
        for (const s of this.liteSprites.values()) b += s.img.width * s.img.height * 4;
        return b;
      },
      onRegionSwap: () => {
        if (this.liteSprites.size > 24) {
          for (const s of this.liteSprites.values()) releaseCanvas(s.img);
          this.liteSprites.clear();
        }
      },
      onZoneSwap: () => {
        for (const s of this.liteSprites.values()) releaseCanvas(s.img);
        this.liteSprites.clear();
      },
    });
    registerVisCache({
      id: 'groundChunks',
      count: () => this.ground.count(),
      bytes: () => this.ground.bytes(),
      onRunSwap: () => this.ground.clearAll(true),
    });
    registerVisCache({
      id: 'canopySlices',
      count: () => this.canopySlices.count(),
      bytes: () => this.canopySlices.bytes(),
      onRegionSwap: () => this.canopySlices.pruneStale(),
      onZoneSwap: () => this.canopySlices.clear(false),
      onRunSwap: () => this.canopySlices.clear(true),
    });
    registerVisCache({
      id: 'snowChunks',
      count: () => this.snowChunks.size,
      bytes: () => this.snowChunks.size * VIS_CFG.ground.chunk ** 2 * 4,
      onZoneSwap: () => this.clearSnowChunks(false),
      onRunSwap: () => this.clearSnowChunks(true),
    });
    registerVisCache({
      id: 'tierVeilChunks',
      count: () => this.tierVeilChunks?.size ?? 0,
      bytes: () => (this.tierVeilChunks?.size ?? 0) * 480 * 480 * 4 + (this.tierVeilLamp ? 460 * 460 * 4 : 0),
      onZoneSwap: () => this.clearTierVeilChunks(false),
      onRunSwap: () => this.clearTierVeilChunks(true),
    });
    // THE SPEECH FABRIC's utterance clocks: a handful of live talkers at
    // most; dropped whole at every zone boundary (speakers are zone-local).
    registerVisCache({
      id: 'speech',
      count: () => this.speechClocks.size,
      onZoneSwap: () => this.speechClocks.clear(),
    });
    registerVisCache({
      id: 'culledBuckets',
      count: () => this.culledBuckets.size,
      onZoneSwap: () => { this.culled.clear(); this.culledBuckets.clear(); this.culledAll.length = 0; this.culledTentacles.length = 0; },
    });
  }

  /** Wired by main.ts (same altitude as getSettings): has the CONTROLLER
   *  spoken recently? Drives which map — keyboard or pad — bind tokens and
   *  slot labels read, so every hint follows the device of the moment. */
  getPadActive?: () => boolean;
  getMovementPadActive?: () => boolean;

  /** Wired by main.ts (same altitude as getSettings): the LIVE hero's name,
   *  read by resolveText to expand '{name}' address tokens in world-authored
   *  talk (resolveNameTokens, vis/speech.ts) — so a renamed hero, or a fresh
   *  run's, re-addresses every line the same frame. */
  getPlayerName?: () => string;

  /** Wired by main.ts (same altitude as getSettings): THE OBSTRUCTION
   *  CENSUS — CSS-pixel rects of every open DOM pane standing over the
   *  canvas (UI.obstructionRects). The speech fabric's PLACEMENT LAW reads
   *  it so a talk bubble slides out from under an open inventory instead of
   *  being silently swallowed (vis/speech.ts dodgeSpeechBox). Absent or
   *  empty = nothing to dodge, bubbles untouched by construction. */
  uiObstructions?: () => { x: number; y: number; w: number; h: number }[];

  /** The word layer's css↔world mapping for THIS frame (stamped where the
   *  word pass sets its transform): world→css is (p - o) * z, so a DOM rect
   *  converts to world as css/z + o. Speech's dodge is the consumer. */
  private wordView = { z: 1, ox: 0, oy: 0 };

  /** Live keybind label for one action — every HUD hint that names a key
   *  goes through this, so hints can never drift from a rebind (the retired
   *  Skill Book key taught that lesson). */
  private actionKey(id: ActionId): string {
    return keyDisplay(this.getSettings?.().keybinds[id] ?? DEFAULT_KEYBINDS[id]);
  }

  /** Resolve display tokens in world-authored text: '{bind:…}' against the
   *  LIVE binds — keyboard, or the pad map while the controller is active
   *  (meta/settings.ts resolveBindTokens) — and '{name}' against the LIVE
   *  hero (vis/speech.ts resolveNameTokens). The queueLabel, queueSpeech and
   *  floating-text chokepoints run every world-authored prompt through this,
   *  so no hint can name a key the player rebound away or a device they put
   *  down, and an NPC line can address the hero with no import anywhere:
   *  the token is plain text; only this display seam expands it. */
  private p1KeyMode(): 'auto' | 'kbm' | 'pad' {
    return this.p1DeviceMode === 'pad' ? 'pad' : this.p1DeviceMode === 'kbm' ? 'kbm' : 'auto';
  }

  private p1ProfileKey(couchOn = false): SeatProfileId | undefined {
    return couchOn || this.p1DeviceMode === 'pad' ? 'p1' : undefined;
  }

  private p1PadActive(): boolean {
    const mode = this.p1KeyMode();
    return mode === 'pad' || (mode === 'auto' && (this.getPadActive?.() ?? false));
  }

  resolveText(text: string): string {
    if (!text.includes('{')) return text;
    const s = this.getSettings?.();
    const bound = s ? resolveBindTokens(text, s, this.p1PadActive(), this.p1ProfileKey()) : text;
    return resolveNameTokens(bound, this.getPlayerName?.());
  }

  private slotKeysMemoPad: { stamp: string; keys: string[] } | null = null;
  private slotKeysMemoKey: { stamp: string; keys: string[] } | null = null;

  /** Bar-slot labels, derived from the live binds: the pad map (RT/LT/Ⓐ…)
   *  while the controller is active, else the keybinds (slots 0/1 fixed to
   *  mouse). Falls back to the defaults if no settings are wired in. */
  private slotKeys(mode: 'auto' | 'kbm' | 'pad' = 'auto', profileKey?: SeatProfileId): string[] {
    const s = this.getSettings?.();
    if (!s) return SLOT_KEYS;
    const usePad = mode === 'pad' || (mode === 'auto' && !!this.getPadActive?.());
    if (usePad) {
      const pb = resolveSeatPadBinds(s, profileKey);
      const stamp = `${profileKey ?? ''}|${pb.skillSlot0}|${pb.skillSlot1}|${pb.skillSlot2}|${pb.skillSlot3}|${pb.skillSlot4}|${pb.skillSlot5}|${pb.skillSlot6}|${pb.skillSlot7}`;
      if (this.slotKeysMemoPad?.stamp === stamp) return this.slotKeysMemoPad.keys;
      const keys = [pb.skillSlot0, pb.skillSlot1, pb.skillSlot2, pb.skillSlot3,
        pb.skillSlot4, pb.skillSlot5, pb.skillSlot6, pb.skillSlot7].map(padDisplay);
      this.slotKeysMemoPad = { stamp, keys };
      return keys;
    }
    const kb = s.keybinds;
    const stamp = `${kb.skillSlot2}|${kb.skillSlot3}|${kb.skillSlot4}|${kb.skillSlot5}|${kb.skillSlot6}|${kb.skillSlot7}`;
    if (this.slotKeysMemoKey?.stamp === stamp) return this.slotKeysMemoKey.keys;
    const keys = ['LMB', 'RMB', kb.skillSlot2, kb.skillSlot3, kb.skillSlot4,
      kb.skillSlot5, kb.skillSlot6, kb.skillSlot7].map(keyDisplay);
    this.slotKeysMemoKey = { stamp, keys };
    return keys;
  }

  /** THE RENDER SCALE (render/renderScale.ts): the applied buffer scale.
   *  The zoom getter rides it, so the world view is identical at any notch —
   *  only pixel density moves. Set through setRenderScale, never directly. */
  pixelScale = 1;

  setRenderScale(s: number): void {
    const v = Math.min(RENDER_SCALE_CFG.max, Math.max(RENDER_SCALE_CFG.min, s));
    if (v === this.pixelScale) return;
    this.pixelScale = v;
    this.resize();
  }

  private resizeEpoch = 0;
  private loadingRenderActive = false;

  resize(): void {
    this.resizeEpoch++;
    const w = this.frameW, h = this.frameH;
    // Buffer at the scaled size; the ELEMENT stays window-sized (CSS pins it
    // — with no explicit style the element would shrink to the buffer).
    this.canvas.width = Math.max(2, Math.round(w * this.pixelScale));
    this.canvas.height = Math.max(2, Math.round(h * this.pixelScale));
    this.canvas.style.width = (this.captureViewport ? window.innerWidth : w) + 'px';
    this.canvas.style.height = (this.captureViewport ? window.innerHeight : h) + 'px';
    // The crest overlay always carries NATIVE pixels (that is its point).
    this.overlay.width = Math.max(2, w);
    this.overlay.height = Math.max(2, h);
    this.overlay.style.width = w + 'px';
    this.overlay.style.height = h + 'px';
  }

  /** Run `fn` with this.ctx/this.canvas pointed at the crest overlay (the
   *  draw methods destructure both, so the swap redirects their pixels AND
   *  their dimension reads together). No-op passthrough when inactive. */
  private onCrest(active: boolean, fn: () => void): void {
    if (!active) { fn(); return; }
    const c = this.ctx, cv = this.canvas;
    this.ctx = this.octx; this.canvas = this.overlay;
    try { fn(); } finally { this.ctx = c; this.canvas = cv; }
  }

  /** Screen -> world coordinates (for mouse aiming). Inverts scale·translate. */
  toWorld(p: { x: number; y: number }): Vec2 {
    return { x: p.x / this.zoom + this.cam.x, y: p.y / this.zoom + this.cam.y };
  }

  /** Project a live viewport pointer into the current render buffer. */
  clientToBuffer(p: Vec2): Vec2 {
    return { x: p.x * this.pixelScale, y: p.y * this.pixelScale };
  }

  /** World -> screen coordinates — toWorld's exact inverse (used to hand the
   *  reticle's position to the mouse on an aim-source switch). Uses the last
   *  rendered camera, which is at most one frame stale. */
  toScreen(p: { x: number; y: number }): Vec2 {
    return { x: (p.x - this.cam.x) * this.zoom, y: (p.y - this.cam.y) * this.zoom };
  }

  /** The live UI-scale dial (Settings.uiScale), re-clamped to the fabric's
   *  rails so a hand-edited save can't fold the HUD inside-out mid-frame. */
  private uiScaleLive(): number {
    const v = this.getSettings?.().uiScale ?? UI_SCALE_CFG.default;
    return clamp(v, UI_SCALE_CFG.min, UI_SCALE_CFG.max);
  }

  private uiScale = 1;
  private recallFaces = new WeakMap<SkillIconFace, SkillIconFace>();
  private hudTextWidths = new Map<string, number>();

  private recallFaceOf(face: SkillIconFace): SkillIconFace {
    let cached = this.recallFaces.get(face);
    if (!cached) {
      cached = { ...face, icon: 'recall' };
      this.recallFaces.set(face, cached);
    }
    return cached;
  }

  private measureHudText(font: string, text: string): number {
    const { ctx } = this;
    ctx.font = font;
    if (!ctx.canvas) return ctx.measureText(text).width;
    const key = `${font}\0${text}`;
    let w = this.hudTextWidths.get(key);
    if (w === undefined) {
      w = ctx.measureText(text).width;
      if (this.hudTextWidths.size >= 256) this.hudTextWidths.delete(this.hudTextWidths.keys().next().value!);
      this.hudTextWidths.set(key, w);
    }
    return w;
  }

  /** One scaled screen-space widget pass: everything `draw` paints in
   *  virtual (uiW×uiH) coordinates lands physically ×scale. Only for passes
   *  that never project world coords — a projected point under a scaled ctx
   *  lands off-target (the attention chevrons and descent shaft pip stay
   *  physical for exactly that reason). */
  private uiPass(scale: number, draw: () => void): void {
    const { ctx } = this;
    const prev = this.uiScale;
    this.uiScale = scale;
    ctx.save();
    ctx.scale(scale, scale);
    try {
      draw();
    } finally {
      this.uiScale = prev;
      ctx.restore();
    }
  }

  /** The cache steward's boundary detectors (vis/caches.ts): which World
   *  and which zone the last frame drew — identity flips fan out the trims. */
  private stewardWorld: unknown = null;
  private stewardZone: unknown = null;
  private stewardSeamlessRev = -1;
  private stewardSeamlessEpoch = -1;
  private camLockRelease = makeCameraLockRelease();
  private camLockZone: unknown = null;

  /** This frame's collected status screen-fx (screenFx.ts) — gathered once
   *  at the top of render() for the falter gate, reused by drawStatusFx. */
  private frameFx: ActiveFx[] = [];
  private readonly localInk=new LocalStatusInk();
  private inRenderPass = false;
  private readonly raisedMoments: World['flashes'] = [];
  private readonly raisedBearers: Actor[] = [];
  private readonly fieldOrders: World['flashes'] = [];
  private readonly boroughOfferings: World['flashes'] = [];
  private readonly bodyMoments = new Map<number, World['flashes'][number]>();
  private readonly attachedArrivals = new Map<number, World['flashes'][number]>();
  private framePressureMap = new Map<Actor, AfflictionPressure>();
  private frameMechanicMarksMap = new Map<Actor, readonly MechanicMark[]>();
  private frameStatusReadoutMap = new Map<Actor, StatusReadoutRow[]>();

  private clearFrameActorMaps(): void {
    (this.framePressureMap ??= new Map()).clear();
    (this.frameMechanicMarksMap ??= new Map()).clear();
    (this.frameStatusReadoutMap ??= new Map()).clear();
  }

  private pressureOf(a: Actor): AfflictionPressure {
    const map = (this.framePressureMap ??= new Map());
    let hit = map.get(a);
    if (hit === undefined) {
      hit = afflictionPressureOf(a);
      map.set(a, hit);
    }
    return hit;
  }

  private mechanicMarksOf(a: Actor, now: number): readonly MechanicMark[] {
    const map = (this.frameMechanicMarksMap ??= new Map());
    let hit = map.get(a);
    if (hit === undefined) {
      hit = mechanicMarks(a, now);
      map.set(a, hit);
    }
    return hit;
  }

  private statusReadoutRowsOf(a: Actor): StatusReadoutRow[] {
    const map = (this.frameStatusReadoutMap ??= new Map());
    let hit = map.get(a);
    if (hit === undefined) {
      hit = statusReadoutRows(a.statuses, this.pressureOf(a), a.dead || a.downed);
      map.set(a, hit);
    }
    return hit;
  }
  /** THE FALTER's scheduler (wall-clock ms): when the current held frame
   *  releases, when the next hitch lands, and whether a falter-bearing fx
   *  was live last frame (fresh activation re-arms firstDelaySec). */
  private falterHoldUntil = 0;
  private falterNextAt = 0;
  private falterArmed = false;
  private falterW = 0;
  private falterH = 0;

  render(world: World): void {
    if (this.loadingRenderActive) throw Error('A loading frame already owns the renderer');
    const stages = this.renderStages(world, false);
    while (!stages.next().done) { /* Ordinary frames stay entirely synchronous. */ }
  }

  /** Local entry holds simulation and input under its loading lease. A complete
   * world pass releases its canvas scope before yielding to the cover; the word
   * and HUD passes then finish that same frame. Resizing/settings changes start
   * a new frame, never a suffix over an erased or differently projected buffer. */
  async renderLoading(world: World, pause: () => Promise<void>, current: () => boolean): Promise<boolean> {
    if (this.loadingRenderActive) throw Error('A loading frame already owns the renderer');
    this.loadingRenderActive = true;
    let stages: Generator<void, void, unknown> | undefined;
    let completed = false;
    try {
      const zone = world.zone, player = world.player, time = world.time, walk = world.walk, arena = world.arena;
      const ownerCurrent = (): boolean => current() && world.zone === zone && world.player === player &&
        world.time === time && world.walk === walk && world.arena === arena;
      while (ownerCurrent()) {
        const stamp = this.loadingPresentationStamp(), settings = this.getSettings;
        stages = this.renderStages(world, true);
        const first = stages.next();
        if (first.done) throw Error('The loading frame did not release its world pass');
        await pause();
        if (!ownerCurrent()) return false;
        if (stamp !== this.loadingPresentationStamp() || settings !== this.getSettings) {
          stages.return(); stages = undefined; this.clearLoadingWords();
          continue;
        }
        if (!stages.next().done) throw Error('The loading frame has an unexpected extra stage');
        stages = undefined;
        completed = ownerCurrent();
        return completed;
      }
      return false;
    } finally {
      stages?.return();
      if (!completed) this.clearLoadingWords();
      this.loadingRenderActive = false;
    }
  }

  private loadingPresentationStamp(): string {
    return JSON.stringify([this.resizeEpoch, this.frameW, this.frameH, this.pixelScale, this.baseZoom,
      this.captureViewport, this.worldOnly, this.directorFocus, this.directorClean, this.directorNoSightVeil,
      this.directorCinematic, this.getSettings?.()]);
  }

  private clearLoadingWords(): void {
    this.labels.length = 0; this.speeches.length = 0;
    this.speechFocusLines.clear(); this.dialogueVisibleSpeaker = null;
  }

  /** True once `world` has completed at least one render pass (guards occluded-panel render skipping). */
  hasRenderedWorld(world: World): boolean {
    return this.stewardWorld === world;
  }

  private *renderStages(world: World, cooperative: boolean): Generator<void, void, unknown> {
    this.inRenderPass = true;
    // World-only and cinematic frames skip drawLabels, which normally drains
    // the queue. Never carry their anchors into another frame or another zone.
    this.labels.length = 0;
    this.attachedArrivals.clear();
    this.bodyMoments.clear();
    this.boroughOfferings.length = 0;
    this.raisedMoments.length = 0;
    this.raisedBearers.length = 0;
    this.fieldOrders.length = 0;
    if (!cooperative) beginFrameBakeBudget();
    this.clearFrameActorMaps();
    try {
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    const slabOn = PERF_SLABS.active && !cooperative;
    const renT0 = slabOn ? performance.now() : 0;
    let slabT = renT0;

    // THE CACHE STEWARD's boundaries (vis/caches.ts): a zone swap trims
    // every registered cache to its post-swap posture; a NEW WORLD (menu →
    // fresh run) releases the lot. Detected here — the renderer is the one
    // place that sees both identities every frame — and fanned out before
    // anything draws, so evictees re-bake on sight, never mid-use.
    let boundary = false;
    const zoneCacheKey: unknown = world.groundCacheToken ?? world.zone;
    const seamlessRev = world.seamlessSurfaceActive && world.seamless
      ? world.seamless.mountedTopologyRev
      : world.clientMountedTopologyRev;
    const seamlessEpoch = world.seamlessSurfaceActive && world.seamless
      ? world.seamless.surfaceEpoch
      : (world.hasClientSeamlessSurface ? (world.clientSurfaceEpoch ?? -1) : -1);
    if (this.stewardWorld !== world) {
      if (this.stewardWorld !== null) trimVisCaches('run');
      this.stewardWorld = world;
      this.stewardZone = zoneCacheKey;
      this.stewardSeamlessRev = seamlessRev;
      this.stewardSeamlessEpoch = seamlessEpoch;
      boundary = true;
    } else if (this.stewardZone !== zoneCacheKey) {
      const sameSeamlessSession = seamlessEpoch >= 0 && seamlessEpoch === this.stewardSeamlessEpoch;
      this.stewardZone = zoneCacheKey;
      this.stewardSeamlessRev = seamlessRev;
      this.stewardSeamlessEpoch = seamlessEpoch;
      // Switching Z-planes (`z = 0 <-> z = -1`) within the same Seamless session
      // keeps warm surface/stratum caches intact instead of triggering a full zone wipe!
      trimVisCaches(sameSeamlessSession ? 'region' : 'zone');
      boundary = true;
    } else if (seamlessRev !== this.stewardSeamlessRev) {
      this.stewardSeamlessRev = seamlessRev;
      trimVisCaches('region');
    }

    // THE FALTER (screenFx.ScreenFxDef.falter × VIS_CFG.statusFx.falter):
    // while a falter-bearing status rides the LOCAL hero, hold the whole
    // presented frame on a jittered cadence — the deliberate fake lag spike
    // (docs/render/falter.md). DESIGNED, not a defect: the sim keeps
    // stepping, inputs keep landing, the co-op wire never pauses; only what
    // the eye gets is briefly stale, exactly like the hitch it impersonates.
    // Boundary frames (zone/world flip) and resizes always draw — a swap's
    // first frame or a fresh backing store must never present stale pixels.
    this.frameFx = world.player.dead || world.player.downed ? [] : collectActiveFx(world.player.statuses,world.player);
    const overlay=this.frameFx.length ? this.getSettings?.().afflictionOverlays??'gentle' : 'off';
    this.localInk.update(world.player,world.time,this.frameFx,
      this.worldOnly||this.directorClean?'off':this.quietHud?.matches&&overlay!=='off'?'still':overlay);
    const resized = w !== this.falterW || h !== this.falterH;
    this.falterW = w; this.falterH = h;
    const falterK = (this.getSettings?.().statusFalter ?? true)
      ? collectFalterK(this.frameFx) : 0;
    if (falterK <= 0 || boundary || resized || cooperative) {
      // Not faltering (or must draw): disarm so the NEXT activation gets a
      // fresh firstDelaySec beat instead of a mid-schedule leftover.
      this.falterArmed = false;
      this.falterHoldUntil = 0;
    } else {
      const nowMs = performance.now();
      const F = VIS_CFG.statusFx.falter;
      if (!this.falterArmed) {
        this.falterArmed = true;
        this.falterNextAt = nowMs + F.firstDelaySec * 1000;
      }
      if (nowMs < this.falterHoldUntil) return; // mid-hold: present the held frame
      if (nowMs >= this.falterNextAt) {
        const hold = F.holdMs[0] + (F.holdMs[1] - F.holdMs[0]) * falterK;
        const period = (F.periodSec[0] + (F.periodSec[1] - F.periodSec[0]) * falterK) * 1000;
        this.falterHoldUntil = nowMs + hold;
        // Render-side jitter only — never the sim's streams.
        this.falterNextAt = nowMs + hold + period * (1 + (Math.random() * 2 - 1) * F.jitter);
        return; // the hold begins on this frame — keep what's presented
      }
    }

    // Frame delta off the sim clock — the smoothing step for canopy/roof fades.
    this.frameDt = clamp(world.time - this.lastRenderTime, 0, 0.1);
    this.lastRenderTime = world.time;

    // THE CAMERA (render/camera.ts): the mode registry decides how the view
    // frames the hero — a ZoneDef.camera pin wins, then the player's Options
    // pick, then the fabric default. Boundless zones (the Descent abyss)
    // free-follow inside placeCamera regardless of mode: no frame to clamp to.
    //
    // THE COUCH FRAME rides in front: with guests seated, the frame's focus
    // is the heroes' shared center and the zoom BREATHES down toward the fit
    // (couchFit — smoothed, floored at the stretch cap); the frame actually
    // drawn is then published back as THE EDGE LAW's rect (world.couchConfine)
    // so drawn == confined by construction. Solo: stretch pins to 1, focus is
    // the hero, the rect is null — byte-identical to the classic frame.
    const couchEyes = world.couchActive() ? world.couchHeroes() : null;
    const couchOn = !!couchEyes && couchEyes.length > 1;
    // A DEGENERATE viewport (a minimized window, a zero-size boot frame)
    // must never drive the fit — a 0-wide screen would slam the stretch to
    // the cap and shrink the edge law's rect to a point-prison. Hold the
    // frame where it stands and publish NO confine until pixels return.
    const viewOk = w >= 64 && h >= 64;
    // THE CINEMATIC EYE (engine/scenes.ts): a running scene may hand the
    // camera a focus of its own — the reckoning's pan is the director
    // lerping this point, so drawn == scripted with no easing forked here.
    // THE FRAME LOCK (the fourth wall — StatusDef.frameLock): a stamped
    // lock pins the follow point to its frozen walls' center — below the
    // cinematic eye (a running scene owns the camera outright), above the
    // couch fit and the ordinary follow. The couch zoom still breathes;
    // the walls stand where the lock stamped them.
    const lockFocus = world.scene?.focus ? null : world.frameLockFocus();
    let followFocus: { x: number; y: number } = world.player.pos;
    if (couchOn && viewOk) {
      // The fit sees the EFFECTIVE base zoom (× pixelScale): buffer dims and
      // zoom scale together, so the stretch math is scale-invariant.
      const camSpec = couchCameraSpec(couchEyes.length);
      const fit = couchFit(couchEyes.map(a => a.pos), w, h, this.baseZoom * this.pixelScale, camSpec);
      this.couchStretch += (fit.stretch - this.couchStretch)
        * Math.min(1, this.frameDt * COUCH_CFG.camera.zoomLerp);
      followFocus = fit.focus;
    } else if (!couchOn) {
      this.couchStretch = 1; // solo: pinned exactly — the classic frame
    } // else: couch play under a degenerate view — hold the stretch as-is
    const camSpaceKey: unknown = world.groundCacheToken ?? (world.arena.boundless ? 'boundless-surface' : world.zone);
    if (this.camLockZone !== camSpaceKey) {
      this.camLockZone = camSpaceKey;
      resetCameraLockRelease(this.camLockRelease);
    }
    let focus: { x: number; y: number };
    const cineFocus = this.directorFocus ?? world.scene?.focus;
    if (cineFocus) {
      resetCameraLockRelease(this.camLockRelease);
      focus = cineFocus;
    } else {
      const smoothLock = this.getSettings?.().skillCameraSmooth ?? CAMERA_CFG.lockRelease.defaultSmooth;
      focus = stepCameraLockRelease(this.camLockRelease, lockFocus, followFocus, this.frameDt, smoothLock);
    }
    // The positional veils are single-eye fabrics — under a shared couch
    // frame they suspend per COUCH_CFG.render (both players see what the
    // camera sees); each veil's own fade handles the transition gracefully.
    this.sightVeil.suspend = (couchOn && COUCH_CFG.render.sightVeil === 'off') || this.directorNoSightVeil;
    this.roomVeil.suspend = couchOn && COUCH_CFG.render.roomVeil === 'off';
    // Adaptive output pixels must not change world framing or visibility's
    // sampling/feather size. Integer rounding of the output used to move the
    // camera slightly and resize every shadow when the governor stepped.
    const z = this.zoom, displayZoom = z / this.pixelScale;
    const visibilityRasterView = { width:this.frameW, height:this.frameH, zoom:displayZoom };
    const vw = this.frameW / displayZoom, vh = this.frameH / displayZoom;
    const az = world.arena;
    const camMode = cameraModeOf(world.zone.camera ?? this.getSettings?.().cameraMode);
    // THE COMPOSITE BOUND: the frame spans the ACTIVE union's hull, so the
    // camera can rest over revealed annex ground — the base box exactly
    // until a piece opens (piece-less zones pass the arena object untouched).
    const azSpan = az.pieces?.length
      ? { w: world.arenaHull.w, h: world.arenaHull.h, boundless: az.boundless }
      : az;
    const camAt = placeCamera(camMode, focus, vw, vh, azSpan);
    this.cam.x = camAt.x;
    this.cam.y = camAt.y;
    world.couchConfine = couchOn && viewOk
      ? couchConfineRect(camAt, vw, vh, couchCameraSpec(couchEyes.length)) : null;
    // THE FOURTH WALL's publish (engine/fourthwall.ts): the frame actually
    // drawn, handed back every rendered frame — drawn == tested for every
    // consumer that banks off the edge of vision (the couchConfine idiom,
    // generalized to solo). Degenerate viewports publish nothing; the
    // engine's staleness grace degrades reads to the fallback instead.
    if (viewOk) world.publishViewFrame(camAt.x, camAt.y, vw, vh);

    // The clear IS the void: theme-tinted abyss ink (vis/voidFrame.ts), so
    // whatever the frame exposes past the rim already wears the zone's dark.
    ctx.fillStyle = voidBaseOf(world.zone.theme);
    ctx.fillRect(0, 0, w, h);

    // A LAUNCH in progress asks for its understory: capture the DEPARTURE
    // zone's aerial while it is still live — the swap will hide it behind
    // the veil, and the shelf above will look down on this very ground.
    const trav = world.traversal;
    if (trav?.capture && !this.understory.has(trav.capture.key)) {
      this.understory.capture(world, trav.capture);
    }

    // Per-frame doodad & actor culling: everything the ground/canopy/actor passes
    // draw comes from these view-clipped sets so off-screen regions cost ~0 render CPU.
    this.viewW = vw;
    this.viewH = vh;
    this.cullDoodads(world, vw, vh);
    this.cullActors(world, vw, vh);
    // Gather this frame's light sources (data-declared doodad emissives,
    // projectiles, flashes, exits, the hero's lantern) for the light layer.
    this.lightLayer.collect(world, this.culled, this.cam.x, this.cam.y, vw, vh);

    // THE ROOM VEIL resolves FIRST (state only — its sheet still composites
    // after the world pass): the sight veil mid-pass yields to a wrapped
    // frame, so the two darks never fight over one doorway.
    // THE STOREY FABRIC (engine/storeys.ts): the stacked buildings standing
    // in this zone, read once per frame for the story culls + the storey
    // layer (empty everywhere a plan raised no floor above).
    this.stacked = (world.seamlessSurfaceActive || world.zone.tiers) ? world.storeyedStructures() : [];
    this.roomVeil.update(world, this.frameDt);
    // Resolve visibility ONCE before any body, link or label queries it.
    // Previously bodies read last frame's eye while the veil/labels read this
    // frame's eye, flashing at corners and on zone or darkness changes.
    this.updateRoofFades(world);
    this.hullRects.length = 0;
    const hL = this.cam.x - 520, hT = this.cam.y - 520;
    const hR = this.cam.x + vw + 520, hB = this.cam.y + vh + 520;
    for (const st of world.structures) {
      if ((this.roofFade.get(st) ?? 1) <= VIS_CFG.sightVeil.hullGate) continue;
      if (st.rect.x + st.rect.w < hL || st.rect.x > hR
        || st.rect.y + st.rect.h < hT || st.rect.y > hB) continue;
      for (const r of st.roofs) this.hullRects.push(r);
    }
    this.sightVeil.userMul = this.getSettings?.().veilDarkness ?? 1;
    this.sightVeil.update(world, this.roomVeil.frac(), vw, vh, this.hullRects);
    this.visibleBodiesEpoch++;
    if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.cullLightsVeil, now - slabT); slabT = now; }

    ctx.save();
    ctx.scale(z, z);
    // Shared SCREEN-SHAKE: jitter the world transform by world.shake (decays in the
    // sim). 0 when nothing sets it → byte-identical when no boss/impact is shaking.
    const sh = world.shake;
    const shx = sh > 0 ? (Math.random() * 2 - 1) * sh : 0;
    const shy = sh > 0 ? (Math.random() * 2 - 1) * sh : 0;
    if (visibilityDiagnosticsEnabled) visibilityRecord('render', {
      scale:this.pixelScale,zoom:z,width:w,height:h,shake:{x:shx,y:shy},
      camera:{x:this.cam.x-shx,y:this.cam.y-shy},
    });
    ctx.translate(-this.cam.x + shx, -this.cam.y + shy);

    this.drawFloor(world);
    if (world.arenaFloorUpdates.length && isCellWalkField(world.walk) && !world.player.tier)
      drawArenaLining(ctx,world.walk,world.arenaFloorUpdates,world.time,this.cam.x,this.cam.y,vw,vh);
    this.drawCollapseOverlay(world); // crumbling cloud cells: shiver, crack, let go
    // THE LIVING FLUX (vis/fluxLayer.ts): shifting pads, carrier rafts,
    // conjured clouds, gust streaks — ground, so under doodads and actors.
    if ((world.flux || world.conjured?.live) && !VIS_ABLATE.has('flux')) {
      drawFluxLayer(this.ctx, world, this.cam.x, this.cam.y,
        this.canvas.width / this.zoom, this.canvas.height / this.zoom);
    }
    // THE CREEP (vis/creepLayer.ts): the living membrane — skin laid over
    // the floor, so under doodads and actors; the drawn surface is the same
    // geometry the fabric's grants read.
    if (!VIS_ABLATE.has('creep')) {
      if (world.seamlessSurfaceActive && world.seamless) {
        for (const cf of world.seamless.mountedCreeps()) {
          drawCreepLayer(this.ctx, cf, world.time, this.cam.x, this.cam.y, vw, vh);
        }
      } else if (world.creep) {
        drawCreepLayer(this.ctx, world.creep, world.time, this.cam.x, this.cam.y, vw, vh);
      }
    }
    // WALL EYES (vis/wallEyes.ts): seeking pupils over the baked sockets of
    // any eyes-flagged wall region — wall-surface detail, so under doodads.
    if (!VIS_ABLATE.has('doodads')) this.wallEyesPass.draw(this.ctx, world, this.cam.x, this.cam.y, vw, vh);
    // TRACK LANES (vis/trackLayer.ts): grooveless runtime lanes stroke their
    // path here — ground detail, under doodads and riders alike.
    if (world.tracks.length && !VIS_ABLATE.has('tracks')) {
      drawTrackLanes(this.ctx, world, this.cam.x, this.cam.y, vw, vh);
    }
    // THE TIER VEIL (covered exposure) sits UNDER the doodad pass: the
    // under-layer's own furniture (a duct's webs, the smugglers' caches)
    // draws ON TOP of the tunnel floor it stands in.
    this.drawTierVeil(world, vw, vh);
    // THE STOREY LAYER (engine/storeys.ts) sits in the same slot: the floor
    // above and its hanging walls, painted live over the ground bake while
    // the hero stands the story; the understair closets while below.
    this.drawStoreyLayer(world);
    if (!VIS_ABLATE.has('doodads')) this.drawDoodads(world);
    // THE DISSOLUTION GRAMMAR (vis/dissolveLayer.ts): the flying fragments of
    // every live break — over the ground and the standing furniture, under
    // bodies — plus the pre-crack growing on pressed give-way faces. Both gate
    // on empty state first: zero cost while nothing breaks.
    if (!VIS_ABLATE.has('doodads')) {
      drawDissolves(this.ctx, world, this.cam.x, this.cam.y, vw, vh); // sweeps its set cache, then returns on an empty list
      drawDissolveCracks(this.ctx, world);
      drawEmergences(this.ctx, world, this.cam.x, this.cam.y, vw, vh, rec => {
        if (rec.recoveryCueTier === undefined) return true;
        const body = world.actorById(rec.actorId);
        return !!body && !body.dead && this.anatomyCueVisible(body, world)
          && this.companionCuePointVisible(rec.pos, rec.recoveryCueTier, world);
      }); // Recovery ground shares obey the same body and story gates.
    }
    // TRACK RIDERS: the moving hazards, posed from the shared clock through
    // the one painter registry — over the ground and grooves, under actors.
    if (world.tracks.length && !VIS_ABLATE.has('tracks')) {
      drawTrackRiders(this.ctx, world, this.cam.x, this.cam.y, vw, vh);
    }
    if (!VIS_ABLATE.has('motionfx')) {
      this.updateMotionFx(world);
      this.drawMotionFx();   // wake ripples + snow pocks, over grounds, under actors
    }
    this.drawAirPockets(world);     // underwater: round air-pocket wash + rising bubbles
    this.drawAltars(world);
    this.drawShrines(world);
    this.drawChests(world);
    this.drawFonts(world);
    this.drawWaypoint(world);
    this.drawHuntFootprint(world); // beast tracks to dwell on (the Hunt)
    this.drawAmalgamPicks(world);  // the Bonewright's body-part choice spots
    // Resolve attention once before both its ground cues and actor labels.
    this.speechFocusLines.clear();
    this.dialogueVisibleSpeaker = null;
    if (!VIS_ABLATE.has('actors')) {
      for (const line of world.npcSpeechView(!this.dialogueReaderEnabled() || this.npcDialogueAvailable(),
        this.speechPointerHits(world), this.npcDialogueOwner())) this.speechFocusLines.set(line.a, line);
    }
    this.drawDwellTells(world);    // THE DWELL TELL: the base ring on every station/NPC in dwell range
    this.drawCampfireHint(world);  // "linger to refresh" prompt by the town campfire
    this.drawExits(world);
    this.drawLivingWorldTells(world);
    // THE LIVING FOG, body pass (vis/fogLayer.ts): under actors and combat
    // telegraphs — the terrain mists over, the fight stays readable.
    if (!VIS_ABLATE.has('fog')) {
      if (world.seamlessSurfaceActive && world.seamless) {
        for (const ff of world.seamless.mountedFogs()) {
          drawFogLayer(this.ctx, ff, 'under', this.cam.x, this.cam.y, vw, vh);
        }
      } else if (world.fog) {
        drawFogLayer(this.ctx, world.fog, 'under', this.cam.x, this.cam.y, vw, vh);
      }
    }
    if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.groundDoodads, now - slabT); slabT = now; }
    this.drawZones(world);
    for (const field of world.mechanicFields()) {
      if (this.companionCuePointVisible(field.pos, field.tier, world)) drawMechanicField(ctx, field, world.time);
    }
    const affixVis = {
      pointVisible: (x: number, y: number, tier: number) => this.companionCuePointVisible({ x, y }, tier, world),
      actorAlpha: (actorId: number | undefined, x: number, y: number, tier = 0) => {
        let a = actorId !== undefined ? world.actorById(actorId) : undefined;
        if (a && (a.tier !== tier || Math.abs(a.pos.x - x) > 4 || Math.abs(a.pos.y - y) > 4)) a = undefined;
        if (!a) {
          const candActors = world.seamlessSurfaceActive && world.seamlessAwakeActors.length > 0
            ? world.seamlessAwakeActors
            : world.actors;
          a = candActors.find(b => !b.dead && b.tier === tier && Math.abs(b.pos.x - x) < 2 && Math.abs(b.pos.y - y) < 2);
        }
        if (a) {
          if (a.dead || !this.anatomyCueVisible(a, world)) return 0;
          let mul = 1;
          if (a.sheet.get('invisible') > 0) mul = 0.3;
          else if (concealmentActive(a, world.time) || a.sheet.get('detectability') < 1) mul = 0.55;
          if (a !== world.player) mul *= 1 - this.sightVeil.actorShade(a, this.frameDt);
          return mul;
        }
        return 1 - this.sightVeil.occludedAt({ x, y });
      },
      view: { x: this.cam.x, y: this.cam.y, w: vw, h: vh },
    };
    drawMagicPackEffects(this.ctx, world.magicPackEffects, world.time, affixVis);
    drawEliteAffixEffects(this.ctx, world.eliteEffects, world.time, affixVis);
    // TRACK WARN ARCS: the approach telegraph — with the un-exploded discs,
    // under actors, sampling the riders' ACTUAL future along their lanes.
    if (world.tracks.length && !VIS_ABLATE.has('tracks')) {
      drawTrackWarnArcs(this.ctx, world, this.cam.x, this.cam.y, vw, vh);
    }
    // THE BROIL (vis/geyserLayer.ts): the geyser fabric's drawn warning —
    // the water itself roiling under actors, off the same pure clock the
    // column sweep and the dodge-AI read (drawn == tested).
    if ((world.geysers || world.seamlessSurfaceActive) && !VIS_ABLATE.has('geysers')) {
      drawGeyserBroil(this.ctx, world, this.cam.x, this.cam.y, vw, vh);
    }
    // THE VENT-RIDE's broil (vis/ventRideLayer.ts — LeapDelivery.vent): a
    // vent-leaper's wind-up roils the ground under its OWN feet — the same
    // roil word the vents wear, the same read the dodge-minds take. Under
    // actors like every ground telegraph; no geyser field required (a
    // vent-rider carries its column anywhere — THE NO-LOCK LAW).
    if (!VIS_ABLATE.has('geysers')) {
      drawVentRideBroil(this.ctx, world, this.cam.x, this.cam.y, vw, vh);
    }
    // TRAPWORK TELLS (vis/trapLayer.ts): hidden triggers resolve close-up
    // for the LOCAL hero — the keen eye at a walk spots the odd flagstone.
    if (world.trapworks.length && !VIS_ABLATE.has('tracks')) {
      drawTrapworkTells(this.ctx, world, world.player.pos.x, world.player.pos.y);
    }
    this.drawDeathBursts(world);   // coalescing spore/orb gather + the tracking volatile orb
    this.drawEncounters(world);    // breach diamonds + their growing fields (under actors)
    this.drawFractures(world);     // fracture object / crawling fissure / chasm maw (under actors)
    // THE WATCH FABRIC's drawn read (render/vis/watchLayer.ts): sense fans
    // + followed trails, under bodies like every ground read. Reach folds
    // vs the local hero; with no live seat there is nothing to fold against.
    if (world.seats.length) {
      drawWatchSense(this.ctx, world, world.player);
      drawWatchTrails(this.ctx, world);
    }
    this.drawAuras(world);
    this.drawCorpses(world);
    this.drawPlayerCorpses(world);
    this.drawMovementMarkers(world);
    this.drawTownPortals(world);
    this.drawDrops(world);
    this.drawResourceOrbs(world);
    this.drawResourceFlows(world);
    this.drawRemnants(world);
    if (world.flashes.length) {
      const fx0 = this.cam.x, fy0 = this.cam.y, fx1 = fx0 + vw, fy1 = fy0 + vh;
      for (const f of world.flashes) {
        if (f.projectileEnd) {
          const radius = Math.max(f.radius, PROJECTILE_END_STYLE.minRadius);
          const pad = radius * (PROJECTILE_END_STYLE.drawReach + cosmeticProjectileExtent(f.projectileEnd.skin)) + world.shake;
          if (f.pos.x < camAt.x - pad || f.pos.y < camAt.y - pad
            || f.pos.x > camAt.x + vw + pad || f.pos.y > camAt.y + vh + pad) continue;
        }
        // A world report has one physical origin. Every viewport independently eases
        // in the bearing as that origin leaves the screen, including a coop guest.
        if ((f.odysseyAtlas || (f.fx && (ODYSSEY_PERSONAL.has(f.fx) || FIELD_PERSONAL.has(f.fx) || veilgateGuides.has(f.fx)))) && f.arrivalActorId !== world.player?.id) continue;
        const bearingVoice = f.fx && (ARRIVAL_BEARINGS.get(f.fx) ?? OMEN_BEARINGS.get(f.fx) ?? VOYAGE_BEARINGS.get(f.fx) ?? ODYSSEY_BEARINGS.get(f.fx) ?? FIELD_BEARINGS.get(f.fx));
        if (bearingVoice && world.seats.length) {
          const hero = world.player;
          const source = f.arrivalActorId === undefined ? undefined : world.actorById(f.arrivalActorId);
          const target = source?.pos ?? f.pos;
          const margin = Math.min(target.x-fx0, fx1-target.x, target.y-fy0, fy1-target.y);
          const veil = f.fx && (ARRIVAL_BEARINGS.has(f.fx) || ODYSSEY_BEARINGS.has(f.fx) || FIELD_BEARINGS.has(f.fx))
            ? Math.max(this.roomVeil.veiledAt(target), this.sightVeil.occludedAt(target)) : 0;
          const alpha = Math.min(1, Math.max(0, (32-margin)/40, veil));
          if (alpha > 0 && !hero.dead && !hero.downed && ((f.recoveryCueTier ?? 0) === hero.tier || (f.fx && ARRIVAL_ACROSS_FLOORS.has(f.fx)))
              && (f.arrivalActorId === undefined || (source && !source.dead))
              && Math.hypot(target.x-hero.pos.x,target.y-hero.pos.y) > 85) {
            const bearing = Math.atan2(target.y-hero.pos.y,target.x-hero.pos.x);
            const guide = { ...f, fx:bearingVoice, pos:witnessMomentPoint(hero,bearing,24),
              chartBearing:bearing, omenAlpha:alpha*alpha*(3-2*alpha) };
            // Arrival bearings are read beside the local hero, even under a canopy.
            (f.fx && ARRIVAL_BEARINGS.has(f.fx) ? this.fieldOrders : this.raisedMoments).push(guide);
          }
        }
        if (f.boroughCue?.actor !== undefined || f.foldCue?.actor !== undefined) { this.boroughOfferings.push(f); continue; }
        if (f.arrivalActorId !== undefined) {
          if (f.fx && bodyWorldMoments.has(f.fx)) {
            this.bodyMoments.set(f.arrivalActorId, f);
            continue;
          }
          const gap = f.fx && witnessMomentGaps.get(f.fx);
          if (typeof gap === 'number') {
            const witness = world.actorById(f.arrivalActorId);
            if (witness && !witness.dead && this.anatomyCueVisible(witness, world)) {
              const target=f.bearingActorId===undefined?undefined:world.actorById(f.bearingActorId);
              if(f.bearingActorId===undefined || (target&&!target.dead)){
                const order=!!f.fx && FIELD_ORDERS.has(f.fx);
                const bearing=target?Math.atan2(target.pos.y-witness.pos.y,target.pos.x-witness.pos.x):f.chartBearing;
                const pos=witnessMomentPoint(witness,(f.fx&&veilgateGuides.has(f.fx)?bearing:f.facing)??0,gap);
                if(order){
                  // Keep the reader's paper on screen at the outer edges of the map.
                  const pad=f.radius*.58;
                  if(pos.x<fx0+pad || pos.x>fx1-pad)pos.x=2*witness.pos.x-pos.x;
                  if(pos.y<fy0+pad || pos.y>fy1-pad)pos.y=2*witness.pos.y-pos.y;
                }
                (order?this.fieldOrders:this.raisedMoments).push({...f,pos,
                  chartBearing:bearing});
              }
            }
            continue;
          }
          if (f.fx && trackedGroundMoments.has(f.fx)) {
            const source=world.actorById(f.arrivalActorId);
            if (source && !source.dead && this.anatomyCueVisible(source,world)) {
              const aim=f.bearingActorId===undefined?undefined:world.actorById(f.bearingActorId);
              if(f.bearingActorId===undefined || (aim&&!aim.dead&&this.anatomyCueVisible(aim,world))){
                const facing=aim?Math.atan2(aim.pos.y-source.pos.y,aim.pos.x-source.pos.x):f.facing;
                this.drawTerrainFlash({...f,pos:source.pos,facing},world);
              }
            }
            continue;
          }
          this.attachedArrivals.set(f.arrivalActorId, f);
          continue;
        }
        if (f.mechanicLink) {
          const link = f.mechanicLink, from = world.actorById(link.from), to = world.actorById(link.to);
          if (from && to && !from.dead && !to.dead && this.anatomyCueVisible(from, world) && this.anatomyCueVisible(to, world)) {
            drawMechanicLink(ctx, link.kind, from.pos, to.pos, f.color, f.life / f.maxLife);
          }
          continue;
        }
        if (!f.projectileEnd && !f.lightning && !f.movement && !f.companionCue && !f.feedingCue) {
          const basePad = Math.max((f.radius || 0) * Math.max(2.5, meridianReach(f.meridian)), 96) + 24;
          const padX = basePad + (f.meteor ? 160 : 0);
          const topPad = basePad + (f.bolt || f.meteor || f.fx ? 560 : 0);
          if (f.pos.x + padX < fx0 || f.pos.x - padX > fx1
            || f.pos.y + basePad < fy0 || f.pos.y - topPad > fy1) continue;
        }
        if (f.feedingCue && !this.feedingTransferVisible(f.pos, f.feedingCue, world)) continue;
        const recoveryCueTier = f.recoveryCueTier ?? f.companionCue?.tier;
        if (recoveryCueTier !== undefined && !this.companionCuePointVisible(f.pos, recoveryCueTier, world)) continue;
        if (f.lightning?.discharge && f.lightning.points.some(p => !this.companionCuePointVisible(p, recoveryCueTier ?? 0, world))) continue;
        if (f.movement && f.movement.points.some(p => !this.companionCuePointVisible(p, recoveryCueTier ?? 0, world))) continue;
        if (f.companionCue?.from && !this.companionCuePointVisible(f.companionCue.from, f.companionCue.from.tier, world)) continue;
        if (f.fall && this.companionCuePointVisible(f.pos, f.fall.tier, world)) {
          this.drawBodyFall(f.fall, f.pos, world.time);
        }
        if (f.meridian) {
          ctx.save();
          shapeMeridian(ctx,f.pos,f.radius,f.meridian,world.time,f.color,f.life / f.maxLife);
          this.drawTerrainFlash(f, world);
          ctx.restore();
        } else if (f.fx && counterArt.has(f.fx)) this.fieldOrders.push(f);
        else if (f.fx && raisedWorldMoments.has(f.fx)) this.raisedMoments.push(f);
        else this.drawTerrainFlash(f, world);
      }
    }
    this.drawCompanionCues(world);
    this.castBars.begin();
    this.combatMeters.begin(world.time, this.getSettings?.().crowdedMeters ?? VIS_CFG.combatFocus.meters.enabled);
    if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.fieldsCorpsesDrops, now - slabT); slabT = now; }
    // THE PACK LAYER's drawn bonds (engine/pack.ts): the warden's lines to
    // every body it is actually empowering — over the ground reads, UNDER
    // the bodies they bind (a link is context for a silhouette, never a
    // thing that occludes one). The sight veil composites above both, so a
    // bond behind a wall hides exactly like the wardens holding it.
    if (!VIS_ABLATE.has('actors')) {
      const livePool = (world.seamlessSurfaceActive && world.seamlessAwakeActors.length > 0)
        ? world.seamlessAwakeActors
        : world.actors;
      this.drawPackLinks(world);
      drawWardLinks(ctx, livePool, world.player, world.time);
      for (let ai = 0; ai < livePool.length; ai++) {
        const a = livePool[ai];
        if (a.dead) continue;
        let hasPlacements = false;
        if (a.payloadCues !== undefined) {
          for (let ci = 0; ci < a.payloadCues.length; ci++) {
            const r = a.payloadCues[ci];
            if (r.kind === 'carom' && !!r.points?.length) { hasPlacements = true; break; }
          }
        } else {
          if (world.pendingAmbushes.length > 0) {
            for (let pi = 0; pi < world.pendingAmbushes.length; pi++) {
              if (world.pendingAmbushes[pi].caster === a) { hasPlacements = true; break; }
            }
          }
          if (!hasPlacements) {
            for (let si = 0; si < a.skills.length; si++) {
              const inst = a.skills[si];
              if (inst && instHasCaroms(inst)) { hasPlacements = true; break; }
            }
          }
        }
        if (hasPlacements) {
          drawPayloadPlacements(ctx, payloadCueRows(a, world), p => this.companionCuePointVisible(p, p.tier, world));
        }
      }
    }
    this.prepareEnemyFocus(world);
    if (!VIS_ABLATE.has('actors')) {
      // THE LITE TIER (engine/lite.ts): the crowd blits UNDER real bodies —
      // one composited sprite per body, no per-body state churn.
      this.drawLite(world, vw, vh);
      for (const a of this.visActors) if (a.worm) this.drawWormTail(a, world.time, world);
      for (const a of this.visActors) {
        if (a.mirrorDepth === undefined && a.mirrorHeldBy === undefined) this.drawActor(a, world);
        if ((a.glass || a.bankSight) && a.mirrorHeldBy === undefined && this.companionCuePointVisible(a.pos, a.tier, world))
          this.drawGlassFixture(a, world);
      }
      // Bodies already passed their own visibility gates. Keep the carried warrant visible
      // through a pursuing squad, and retain the same shoulder socket after the salute.
      for (const bearer of this.raisedBearers) {
        const signal = this.attachedArrivals.get(bearer.id);
        ctx.save(); ctx.translate(bearer.pos.x, bearer.pos.y);
        if (bearer.questBinding) paintQuestBinding(ctx,bearer.radius,bearer.questBinding,0);
        if (signal?.fx && raisedWorldMoments.has(signal.fx))
          this.drawFlash({ ...signal, pos: { x: 0, y: 0 } }, true);
        else if (bearer.writToken) wearWrit(ctx, bearer.radius, bearer.writToken);
        if(bearer.quarryCut&&!this.raisedMoments.some(f=>f.arrivalActorId===bearer.id&&f.fx==='world:suture_'+bearer.quarryCut+'_mark')){
          paintQuarryWarrant(ctx,bearer.quarryCut,bearer.radius,1);
        }
        if(bearer.boneGrafts?.length&&!this.raisedMoments.some(f=>f.arrivalActorId===bearer.id&&f.fx==='world:bonework_rise')){
          paintSettledGrafts(ctx,bearer.boneGrafts,bearer.radius);
        }
        ctx.restore();
      }
      // Restock belongs to the visible merchant, never the shopper. The
      // same delivery also plays by the counter clock if a shop is open.
      if (world.lastRestock?.size) for (const cue of world.lastRestock.values()) {
        const age = (world.time - cue.at)*1000;
        if (age < 0 || age >= stockMs) continue;
        const keeper = world.actors.find(a => a.id === cue.keeper && !a.dead);
        if (!keeper || !this.companionCuePointVisible(keeper.pos, keeper.tier, world)) continue;
        ctx.save(); ctx.translate(keeper.pos.x,keeper.pos.y-keeper.radius-18);
        ctx.scale(.53,.53);
        paintStock(ctx,cue,age,!!this.quietHud?.matches);
        ctx.restore();
      }
      for(const pick of this.raisedBoneOfferings)drawOfferingChoice(ctx,pick,world.time);
      for (const f of this.raisedMoments) this.drawTerrainFlash(f, world);
      for (const f of this.boroughOfferings) {
        if (f.foldCue?.actor !== undefined) {
          const animal=world.actorById(f.foldCue.actor);
          if(animal && !animal.dead && this.anatomyCueVisible(animal,world)) this.drawFlash({...f,pos:animal.pos,foldCue:{...f.foldCue,heading:animal.facing}},true);
          continue;
        }
        const cue = f.boroughCue!, actor = world.actorById(cue.actor!);
        if (actor && !actor.dead && this.anatomyCueVisible(actor, world)) {
          this.drawFlash({ ...f, pos: actor.pos, boroughCue: { ...cue,
            dx: f.pos.x + (cue.dx ?? 0) - actor.pos.x, dy: f.pos.y + (cue.dy ?? 0) - actor.pos.y } }, true);
        }
      }
      // Draw captives above their pane regardless of actor insertion order. Use the same
      // pose on either side of release, including the frame that destroys the pane.
      for (const body of this.visActors) if (body.mirrorDepth !== undefined || body.mirrorHeldBy !== undefined) {
        const depth = body.mirrorDepth ?? 1;
        ctx.save();
        ctx.translate(body.pos.x, body.pos.y);
        ctx.scale(1 - .21 * depth, 1 - .16 * depth);
        ctx.translate(-body.pos.x, -body.pos.y);
        ctx.globalAlpha *= 1 - .22 * depth;
        this.drawActor(body, world, true);
        ctx.restore();
        const pane = body.mirrorHeldBy === undefined ? undefined : world.actorById(body.mirrorHeldBy);
        if (pane?.mirror?.prisoner === body.id && !pane.dead && this.companionCuePointVisible(pane.pos,pane.tier,world))
          this.drawPrisonGlass(pane, world, depth);
      }
      this.drawInscriptionEvents(world.player,world);
      for (const seat of world.seats) if (seat.couch && seat.actor!==world.player) this.drawInscriptionEvents(seat.actor,world);
      const markZScale = this.zoom;
      const canCullMarks = !!(this.canvas && this.cam && markZScale > 0 && this.canvas.width > 0 && this.canvas.height > 0);
      const mShake = Math.abs(world.shake ?? 0);
      const mvx0 = canCullMarks ? this.cam.x - mShake : -Infinity;
      const mvy0 = canCullMarks ? this.cam.y - mShake : -Infinity;
      const mvx1 = canCullMarks ? this.cam.x + this.canvas.width / markZScale + mShake : Infinity;
      const mvy1 = canCullMarks ? this.cam.y + this.canvas.height / markZScale + mShake : Infinity;
      for (const mark of world.magnetism.marks()) {
        const p = mark.points[0];
        if (!p || !this.companionCuePointVisible(p,mark.tier,world)) continue;
        if (canCullMarks) {
          const mExt = Math.abs(mark.size ?? 24) * (mark.meridian ? meridianReach(mark.meridian) : 1) + 36;
          let minX = p.x, maxX = p.x, minY = p.y, maxY = p.y;
          for (let pi = 1; pi < mark.points.length; pi++) {
            const q = mark.points[pi];
            if (q.x < minX) minX = q.x;
            if (q.x > maxX) maxX = q.x;
            if (q.y < minY) minY = q.y;
            if (q.y > maxY) maxY = q.y;
          }
          if (maxX + mExt < mvx0 || minX - mExt > mvx1 || maxY + mExt < mvy0 || minY - mExt > mvy1) continue;
        }
        this.drawMagneticMark(mark,world);
      }
      for (const mark of world.martial.marks()) {
        if (!this.companionCuePointVisible(mark, mark.tier, world)) continue;
        if (mark.kind === 'point' && !world.localHumanSeats().some(seat => seat.actor.id === mark.ownerId)) continue;
        drawMartialMark(ctx,mark,world.time);
      }
      this.combatMeters.paint(ctx);
      // A local cast is input feedback even when its body is inside cover,
      // swallowed, or wearing a replacement form. Other actors keep native
      // body admission; no concealed enemy gains an overlay through this path.
      if (!this.directorClean) for (const seat of world.localHumanSeats()) {
        if (this.castBars.has(seat.actor)) continue;
        const bar = prepareCastBar(seat.actor, world, this.getSettings?.(), inspectionGestureHeld(), !!this.quietHud?.matches);
        if (bar) this.castBars.add(bar);
      }
      if (world.deathPresentation) drawPlayerDeath(this.ctx, world.player, world.deathPresentation, world.time);
      // THE STATUS VOICE (vis/statusVoiceLayer.ts): what just LANDED on a
      // body is drawn ON it — the frame-diff of each body's statuses plays
      // the family voice over the body; off-screen landings stay silent.
      drawStatusVoices(this.ctx, world, this.frameDt, this.cam.x, this.cam.y, vw, vh);
      for (const a of this.visActors) if (!a.dead && a.nemesis) this.drawNemesisMark(a, world);
    }
    if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.actors, now - slabT); slabT = now; }
    drawCreepers(this.ctx, world);
    drawSatellites(this.ctx, world);
    drawGuardArts(this.ctx, world);
    drawAuroras(this.ctx, world);
    drawGuardians(this.ctx, world);
    // Travel cues clear the hero, beneath missiles and the sight veil.
    this.liminal.paint(ctx,world,!!this.quietHud?.matches);
    this.drawProjectiles(world);
    // THE COLUMN + THE PLUME + THE LOB COMETS (vis/geyserLayer.ts): the
    // spout wraps whoever stands in it, so it draws OVER bodies — and
    // UNDER the sight veil, so a column behind a wall hides whole.
    if ((world.geysers || world.seamlessSurfaceActive) && !VIS_ABLATE.has('geysers')) {
      drawGeyserColumns(this.ctx, world, this.cam.x, this.cam.y, vw, vh);
    }
    // THE VENT-RIDE's jet (vis/ventRideLayer.ts): the steam column a rising
    // vent-leaper left at its departure, drawn OVER bodies like the vents'
    // own spouts, UNDER the veil.
    if (!VIS_ABLATE.has('geysers')) {
      drawVentRideJets(this.ctx, world, this.cam.x, this.cam.y, vw, vh);
    }
    if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.projectiles, now - slabT); slabT = now; }
    // THE SIGHT VEIL (vis/sightVeil.ts): positional occlusion — everything
    // the hero's eye cannot reach past a sight-blocking body veils dark with
    // the ground it stands on. OVER actors/projectiles (what a wall hides is
    // hidden whole), UNDER canopies (crowns stay lit). Roofs join through
    // THE HULL LAW: every STANDING roof's rects read solid to the veil (an
    // open doorway must not lance a wedge across a concealed interior), and
    // drawRoofs re-composites the sheet over its own pixels (roofMul) so an
    // occluded structure reads as ONE contiguous dark mass. Composites at
    // identity through the same effective camera as the light layer.
    // Visibility was resolved before the world pass; only pixels composite here.
    this.sightVeil.draw(this.ctx, this.cam.x - shx, this.cam.y - shy, z, w, h, visibilityRasterView);
    if (!VIS_ABLATE.has('doodads')) this.drawRaisedDoodads(world);
    if (!VIS_ABLATE.has('doodads')) this.drawCanopies(world); // fake-2D depth: crowns above actors, faded near the hero
    if (!VIS_ABLATE.has('doodads')) this.drawCanopyEyes(world); // the roof's regard — gone wherever you're near
    // THE LIVING FOG, tall pass: the lifted share of each bank wraps bodies
    // walking deep inside — over crowns, still under roofs and labels.
    if (!VIS_ABLATE.has('fog')) {
      if (world.seamlessSurfaceActive && world.seamless) {
        for (const ff of world.seamless.mountedFogs()) {
          drawFogLayer(this.ctx, ff, 'over', this.cam.x, this.cam.y, vw, vh);
        }
      } else if (world.fog) {
        drawFogLayer(this.ctx, world.fog, 'over', this.cam.x, this.cam.y, vw, vh);
      }
    }
    this.drawRoofs(world);         // structure roofs: interiors reveal only when you're inside

    ctx.restore();
    if (cooperative) yield;

    // THE ROOM VEIL: interior confinement — inside a confining structure the
    // world beyond the room is unseen (labels gate through veiledAt; the
    // atmosphere pass damps its weather against frac). Free when outside.
    // (Its update ran before the world pass — the sight veil reads frac().)
    this.roomVeil.draw(ctx, this.cam.x - shx, this.cam.y - shy, z, w, h, visibilityRasterView);
    if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.veilsCanopy, now - slabT); slabT = now; }

    // Field orders and counter illustrations have passed the anchor's
    // sight and storey checks. A nearby roof must not shade their art.
    if(this.fieldOrders.length && !VIS_ABLATE.has('actors')){
      ctx.save();ctx.scale(z,z);ctx.translate(-this.cam.x+shx,-this.cam.y+shy);
      for(const order of this.fieldOrders)this.drawTerrainFlash(order,world);
      ctx.restore();
    }

    ctx.save();ctx.scale(z,z);ctx.translate(-this.cam.x+shx,-this.cam.y+shy);
    this.counterSigns.paint(ctx, world, !!this.quietHud?.matches);
    ctx.restore();

    // THE WORD LAYER: every world-anchored line of TEXT re-enters world
    // space ABOVE the room veil's wash. The veils still decide WHETHER a
    // line shows — labelRevealAt probes each anchor through roomVeil/
    // sightVeil/roof/crown concealment — but they no longer get to drown
    // words their own gate chose to reveal (Mireille's talk used to poke
    // past her inn's footprint into the wash and read as mud). At render
    // scale 1 it stays under the light layer + screen washes, so night and
    // weather keep their say — byte-identical to before. THE CREST: while
    // the scale sits under 1, the words re-target the full-resolution
    // overlay (native pixels, the legibility contract) — the scaled mode's
    // stated trade is that text there rides above the washes.
    const crest = this.pixelScale < 1;
    const wantOverlayDisplay = crest ? '' : 'none';
    if (this.lastOverlayDisplay !== wantOverlayDisplay) {
      this.lastOverlayDisplay = wantOverlayDisplay;
      this.overlay.style.display = wantOverlayDisplay;
    }
    if (crest) this.octx.clearRect(0, 0, this.overlay.width, this.overlay.height);
    const wordZ = crest ? z / this.pixelScale : z;
    // The word layer's css↔world mapping, stamped beside the transform it
    // mirrors: both surfaces pin style.width = innerWidth, so css-per-world
    // is wordZ × (cssW / active buffer W) — the crest overlay carries native
    // pixels (ratio 1), the main canvas its render-scale buffer.
    this.wordView = {
      z: crest ? wordZ : wordZ * (this.frameW / Math.max(1, this.canvas.width)),
      ox: this.cam.x - shx, oy: this.cam.y - shy,
    };
    if (!this.worldOnly) this.onCrest(crest, () => {
      const wc = this.ctx;
      wc.save();
      wc.scale(wordZ, wordZ);
      wc.translate(-this.cam.x + shx, -this.cam.y + shy);
      this.drawLabels(world);        // actor text (names/prompts) — visibility-gated
      this.drawSpeeches(world);      // THE SPEECH FABRIC: wrapped talk bubbles, typewriter reveal
      this.drawEliteNameHover(world); // cursor nameplate — same layer, same concealment rule
      this.drawTexts(world);
      this.drawSceneHeroHud(world); // scene fabric: hero-seated teaching bar + prompt (world-space)
      this.drawHarvest(world);      // harvest rites: node glints + live-bind symbol chips (world-space)
      this.drawTrace(world);      // the forge's steady hand: outline + band + laid ink (world-space)
      if (world.devHitboxes) this.drawHitboxOverlay(world); // dev truth-layer: surfaces + forms as outlines
      if (!this.directorClean) this.drawPinPrompts(world);
      this.drawPadReticle(world);    // the pad's visible cursor — LAST, above canopy and roof
      wc.restore();
    });
    if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.wordsHud, now - slabT); slabT = now; }

    // THE LIGHT LAYER: day/night darkness punched by every light in view +
    // emissive bloom — world-lit, drawn before the screen-space washes. The
    // world transform was translate(-cam + shake), so the effective camera
    // the lights must project through is cam - shake.
    if (!VIS_ABLATE.has('lights')) {
      this.lightLayer.render(ctx, this.cam.x - shx, this.cam.y - shy, z, w, h,
        this.combatMeters.readabilityBounds(), visibilityRasterView);
    }

    this.drawAtmosphere(world, shx, shy);
    if (this.worldOnly) {         // a showcase stage: no screen overlays, no HUD
      if (this.directorCinematic) this.drawCinematicOverlays(world, crest, w, h);
      if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.lightsAtmos, now - slabT); perfSlabsCommitRen(now - renT0); }
      return;
    }
    // Resolve the seats once so roaming effects can yield before the
    // foreground art is painted, without changing the survival veil order.
    const sideArt=this.sampleAfflictionOverlays(world);
    this.drawStatusFx(world,sideArt);
    this.drawSurvivalVignette(world); // THE SURVIVAL VEIL: per-row meter washes (breath's asphyxiation blue)
    this.drawLowLifeGlow(world);  // low-life blood vignette + heartbeat + hit surge — over the veil: death keeps the last word
    if(sideArt)this.drawAfflictionOverlays(world,sideArt);
    if (slabOn) { const now = performance.now(); perfSlabsAddRen(REN_SLAB_IDX.lightsAtmos, now - slabT); slabT = now; }
    // THE UI-SCALE SUB-PASS: pure screen-space widgets draw in virtual
    // (uiW×uiH) coords under one ctx.scale, so the player's UI Scale dial
    // grows the whole HUD together (ui/uiScale.ts — the DOM surfaces ride
    // the same Settings value). World-projecting passes (attention chevrons,
    // the descent vignette/shaft pip) stay physical, interleaved in their
    // original draw order.
    const us = this.uiScaleLive();
    // THE CREST SPLIT: the HUD passes draw on whichever surface carries the
    // reading layer this frame — virtual dims AND the ui mouse derive from
    // THAT surface (the buffer-space mouse maps back to native pixels via
    // ÷pixelScale on the crest; ÷1 classic — one formula, two surfaces).
    const surfW = crest ? this.overlay.width : w;
    const surfH = crest ? this.overlay.height : h;
    const mScale = crest ? this.pixelScale : 1;
    this.uiW = surfW / us; this.uiH = surfH / us;
    // CSS px per virtual unit: the surface spans the window's CSS width
    // (resize() pins canvas.style.width = innerWidth on both surfaces).
    this.uiToCss = us * (this.frameW / Math.max(1, surfW));
    this.uiMouse.x = this.hudMouse.x / mScale / us; this.uiMouse.y = this.hudMouse.y / mScale / us;
    this.onCrest(crest, () => this.uiPass(us, () => {
      this.drawTimeflow(world);     // held-time wash and clock (engine/timeflow.ts hud specs)
      // THE HUD VEIL (the Mu stage, engine/scenes.ts): a spirit between lives
      // carries no orbs, no flasks, no bar — the scene's own channels (hero
      // bar, prompt, card) stay live through their separate passes.
      if (!world.scene?.hudVeil) {
        this.drawHud(world);        // orbs + bar + boss bar — last, so it stays readable
      }
      this.drawEncounterHud(world); // breach timer bar (screen-space)
      this.drawFractureHud(world);  // fracture nested-timer bar (screen-space)
      this.drawSceneHud(world);     // scene fabric: drill/assault bar + prompt (screen-space)
      if (!world.scene?.hudVeil) {
        this.drawNoticeFeed(world); // world news, stacked at the player's anchor (info stream)
        this.drawPickupFeed(world); // the right-flank pickup ledger (canvas = below every DOM panel)
      }
    }));
    this.drawAttentionPointers(world); // edge chevrons toward off-screen must-finds (world/attention.ts)
    this.drawDarknessHud(world);  // the dark's screen veil: abyss depth/haul/shaft, or the gloaming's closing eye
    this.onCrest(crest, () => this.uiPass(us, () => {
      this.drawParty(world);        // co-op party strip (screen-space, top; ≤1 = nothing)
      this.drawEyecatch(world);     // THE EYECATCH: the super-art pane, above the HUD (engine/ultimates.ts)
    }));
    // Cast mechanics are a late reading layer: after effects, words and HUD,
    // before deliberate full-screen covers. Reduced render scale uses native
    // crest pixels and the same shaken camera as the world beneath it.
    if (!this.directorClean) this.onCrest(crest, () => {
      if (this.castBars.active) this.castBarContrast.capture(ctx.canvas, crest ? this.overlay : undefined, performance.now());
      const cc = this.ctx;
      cc.save(); cc.scale(wordZ, wordZ);
      cc.translate(-this.cam.x + shx, -this.cam.y + shy);
      this.castBars.paint(cc, world,
        { x: this.cam.x-shx, y: this.cam.y-shy, w: surfW/wordZ, h: surfH/wordZ },
        a => this.labelRevealAt(world, a.pos) > .05,
        bar => this.castBarContrast.outline({
          x: (bar.meter.x-this.cam.x+shx)*wordZ/surfW, y: (bar.meter.y-this.cam.y+shy)*wordZ/surfH,
          w: bar.meter.w*wordZ/surfW, h: bar.meter.h*wordZ/surfH,
        }, bar.colors));
      cc.restore();
    });
    // Covers must still cover: on the crest these two draw THERE (topmost
    // surface — one full-screen fade covers the whole composite).
    this.onCrest(crest, () => {
      this.drawTraversalFx(world);  // a vertical crossing's wind streaks + whiteout veil (covers the HUD)
      this.drawModeFade(world);     // a survived death's crossing — DEAD LAST (covers the HUD too)
      if (world.deathPresentation) drawPlayerDeathScreenFlash(this.ctx, this.canvas.width, this.canvas.height, world.deathPresentation);
    });
    if (slabOn) {
      const now = performance.now();
      perfSlabsAddRen(REN_SLAB_IDX.wordsHud, now - slabT);
      perfSlabsCommitRen(now - renT0);
    }
    } finally {
      if (!cooperative) endFrameBakeBudget();
      this.inRenderPass = false;
    }
  }

  /** THE CINEMATIC OVERLAYS (directorCinematic): the action's own screen
   *  moments, drawn in the same order and on the same surfaces as the full
   *  pass above, minus every readout. */
  private drawCinematicOverlays(world: World, crest: boolean, w: number, h: number): void {
    const us = this.uiScaleLive();
    const surfW = crest ? this.overlay.width : w;
    const surfH = crest ? this.overlay.height : h;
    this.uiW = surfW / us; this.uiH = surfH / us;
    this.onCrest(crest, () => this.uiPass(us, () => {
      this.drawTimeflow(world);
      this.drawEyecatch(world);
    }));
    this.onCrest(crest, () => {
      this.drawTraversalFx(world);
      this.drawModeFade(world);
      if (world.deathPresentation) drawPlayerDeathScreenFlash(this.ctx, this.canvas.width, this.canvas.height, world.deathPresentation);
    });
  }

  private readonly targetReadout=new TargetReadout();
  private guestTargets:TargetReadout[]=[];
  private readonly bodyFocus=new Map<Vec2,{primary:boolean;color:string;alpha:number}>();
  private focusLabel?:{actor:Actor;alpha:number};

  /** Resolve each seat once, before its body sprites. Edges inherit the
   * actual pose and occlusion. Only the primary owns a life readout. */
  private prepareEnemyFocus(world:World):void {
    this.bodyFocus.clear();
    this.focusLabel=undefined;
    const cfg=VIS_CFG.combatFocus.bodies;
    const vw=this.frameW*this.pixelScale,vh=this.frameH*this.pixelScale;
    const settings=this.getSettings?.();
    const mouse=this.hudMouse;
    const onBar=!this.padAim&&this.hudClusterRects.some(box=>{
      const x=mouse.x/this.pixelScale,y=mouse.y/this.pixelScale;
      return x>=box.x&&x<=box.x+box.w&&y>=box.y&&y<=box.y+box.h;
    });
    const primary=this.padAim??(!onBar&&mouse.x>=0&&mouse.y>=0&&mouse.x<vw&&mouse.y<vh?this.toWorld(mouse):null);
    const visible=!this.directorClean&&!world.scene?.hudVeil&&!this.worldOnly;
    const guests=world.couchActive()?this.couchAims.length:0;
    const seats=guests?world.couchSeats():undefined;
    // A downed or disconnected guest drops out of the compact aim list.
    // Match the remaining readouts by player before assigning HUD columns.
    const prior=this.guestTargets;
    if(guests)this.guestTargets=[];
    else this.guestTargets.length=0;
    for(let i=guests;i>=0;i--){
      const guest=i?this.couchAims[i-1]:undefined;
      const hero=guest?seats?.find(s=>s.id===guest.seatId)?.actor:world.player;
      const readout=guest?(hero&&prior.find(t=>t.belongsTo(hero)))??new TargetReadout():this.targetReadout;
      if(guest)this.guestTargets[i-1]=readout;
      if(!hero)continue;
      const reveal=(a:Actor,pos=a.pos)=>{
        if(a.team==='enemy'&&!world.hostileTo(hero,a))return 0;
        const boundR=actorHurtBoundR(a);
        if(pos.x<this.cam.x-boundR||pos.x>this.cam.x+vw/this.zoom+boundR||
            pos.y<this.cam.y-boundR||pos.y>this.cam.y+vh/this.zoom+boundR||
            !this.anatomyCueVisible(a,world)||world.isConcealedFrom(hero,a)||
            !world.lineOfSight(hero.pos,pos,hero.tier,a.tier))return 0;
        return this.labelRevealAt(world,pos);
      };
      const aim=visible?(guest??primary):null;
      const hit=readout.track({
        zone: world.groundCacheToken ?? world.zone,
        time: world.time,
        actors: world.awakeActorPool(),
      },hero,aim,reveal,{
        all:!i&&settings?.hoverNameplates==='all', quiet:this.quietHud?.matches, mode:settings?.targetFocus,
      });
      const hostile=hit?.actor.team==='enemy';
      if(hit&&!hostile)this.focusLabel=hit;
      if(!visible||!cfg.enabled)continue;
      const seatColor=guest?.color;
      if(hostile){
        const fKey=focusBodyOf(hit.actor,hit.pos);
        this.bodyFocus.set(fKey,{primary:true,color:seatColor??cfg.focusColor,alpha:hit.alpha});
      }
      visitCastContacts(world,hero,(a,p,strength=1)=>{
        if(a.team!=='enemy'||!canIdentify(a))return;
        const fKey=focusBodyOf(a,p);
        if(this.bodyFocus.get(fKey)?.primary)return;
        const alpha=reveal(a,p)*strength;
        if((this.bodyFocus.get(fKey)?.alpha??0)>=alpha)return;
        if(alpha>.05)this.bodyFocus.set(fKey,{primary:false,color:seatColor??cfg.color,alpha});
      });
    }
  }

  private drawEliteNameHover(world:World):void {
    // Canopy fades have now advanced for this frame. Never leave a HUD
    // plate above a roof that has just closed over a target.
    for(let i=0;i<=this.guestTargets.length;i++){
      const bar=i?this.guestTargets[i-1]:this.targetReadout;
      if(bar.active&&bar.point&&this.labelRevealAt(world,bar.point)<=.05)
        bar.clear();
    }
    const hit=this.focusLabel;
    if(!hit)return;
    const a=hit.actor,c=this.ctx;
    const species=MONSTERS[a.defId??'']?.name;
    c.save();c.globalAlpha*=Math.min(hit.alpha,this.labelRevealAt(world,a.pos));
    c.textAlign='center';c.font='bold 12px Verdana';c.fillStyle='#e8dcc8';
    c.fillText(a.name,a.pos.x,a.pos.y-a.radius-20);
    if(species&&species!==a.name){
      c.font='10px Verdana';c.fillText(species,a.pos.x,a.pos.y-a.radius-8);
    }
    c.restore();
  }

  private drawPinPrompts(world: World): void {
    const settings = this.getSettings?.();
    if (!settings) return;
    for (const seat of world.seats) {
      if (seat !== world.localSeat && !seat.couch) continue;
      const a = seat.actor;
      if (a.dead || a.downed) continue;
      const pin = a.statuses.find(s => s.remaining > 0 && STATUS_DEFS[s.id]?.immobilize?.alternatingPresses);
      if (pin) drawPinPrompt(this.ctx, a.pos.x, a.pos.y + a.radius + 14, pin, settings,
        !!seat.couch || !!this.getMovementPadActive?.(),world.time,!!this.quietHud?.matches);
    }
  }

  /** Leave a free-aim reference on empty ground. A body is its own cursor. */
  private drawPadReticle(world: World): void {
    for(const [i,ga] of this.couchAims.entries()){
      if(!this.guestTargets[i]?.pointed&&ga.lockId==null)drawAimReticle(this.ctx,ga.x,ga.y,ga.color,world.time);
    }
    const pa=this.padAim;
    if(!pa||pa.lockId!=null||this.targetReadout.pointed)return;
    const color=this.getSettings?.().cursor.color??DEFAULT_CURSOR_OPTIONS.color;
    drawAimReticle(this.ctx,pa.x,pa.y,color,world.time);
  }

  /** Keep the settled rank mask on the same shoulder as the animated arrival.
   * Inspect or aim for the full name without colliding with the life meter. */
  private drawNemesisMark(a: Actor, world?: World): void {
    const z = this.zoom;
    if (z > 0 && this.canvas.width > 0 && this.canvas.height > 0) {
      const pad = Math.max(a.radius + 36, 180) + 1 + 2 / z + Math.abs(world?.shake ?? 0);
      const vw = this.canvas.width / z, vh = this.canvas.height / z;
      if (a.pos.x + pad < this.cam.x || a.pos.x - pad > this.cam.x + vw
        || a.pos.y + pad < this.cam.y || a.pos.y - pad > this.cam.y + vh) return;
    }
    const { ctx } = this;
    if (world && !this.anatomyCueVisible(a, world)) return;
    const { tint, mask = 'notch' } = a.nemesis!;
    const arrival = 'world:' + sagaKeyFor(mask, 'hunter');
    if (!this.raisedMoments.some(f => f.arrivalActorId === a.id &&
      (f.fx === arrival || f.sagaDeed?.kind === 'rise' || f.sagaDeed?.kind === 'temper'))) {
      ctx.save(); ctx.translate(a.pos.x, a.pos.y);
      wearSagaMask(ctx, mask, tint, a.radius, 1); ctx.restore();
    }
    // Holding Inspect intentionally reveals all visible hunter identities.
    if (inspectionGestureHeld()) {
      this.queueLabel(a, a.name, tint, 16, { font:'bold 12px Verdana' });
    }
  }

  /** CHARACTER-MODE fade (a survived death, meta/modes.ts): the whole screen —
   *  world and HUD alike — sinks to black, holds a beat, and returns as the
   *  character wakes in town. While the dark is near-full, the mode's crossing
   *  hourglass turns inside it. */
  private drawModeFade(world: World): void {
    if (world.screenFade <= 0) return;
    const { ctx, canvas } = this;
    ctx.save();
    ctx.globalAlpha = clamp(world.screenFade, 0, 1);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const mode = world.modeDef();
    if (mode.crossingArt && world.pendingRespawn) {
      const fx = mode.respawnFx ?? FADE_DEFAULTS;
      const wake = world.pendingRespawn;
      const elapsed = wake.phase === 'out' ? wake.t : fx.fadeOutSec + fx.holdSec + wake.t;
      const start = fx.fadeOutSec*.64;
      const span = fx.fadeOutSec + fx.holdSec + fx.fadeInSec*.52 - start;
      paintSoulGlass(ctx,canvas.width/2,canvas.height/2,(elapsed-start)/Math.max(.01,span),
        Math.min(1.45,canvas.height/320));
    }
    ctx.restore();
  }

  /** THE ENCROACHING DARK (screen-space): the radial veil whose clear eye
   *  shrinks as the LIGHT meter empties — ONE vignette every light-survival
   *  fabric wears (drawn == tested: the meter that drains is the eye that
   *  closes). `strength` scales the whole veil: the abyss is always 1; the
   *  gloaming folds its eased gloom × the meter (VIS_CFG.gloamVignette), so
   *  the rim hints and a draining deep closes in like the descent itself. */
  private drawDarknessVignette(world: World, lightFrac: number, strength: number): void {
    if (strength <= 0) return;
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    if (w <= 0 || h <= 0) return;
    const px = (world.player.pos.x - this.cam.x) * this.zoom;
    const py = (world.player.pos.y - this.cam.y) * this.zoom;
    const maxR = Math.hypot(w, h) * 0.62;
    const clear = Math.max(60, (0.14 + 0.5 * lightFrac) * Math.min(w, h));
    const reach = maxR * 2;
    if (ctx.canvas && typeof document !== 'undefined'
      && px - reach <= 0 && px + reach >= w && py - reach <= 0 && py + reach >= h) {
      const lfQ = qFrac(clamp(lightFrac, 0, 1));
      const inQ = qFrac(clamp((clear * 0.5) / Math.max(1, maxR), 0, 0.98));
      const sQ = strength <= 1 ? 1 : qFrac(Math.min(2, strength));
      const spr = baked(`darkVig|${lfQ}|${inQ}|${sQ}`, 256, 256, c => {
        const midA = Math.min(1, (0.5 + 0.42 * (1 - lfQ)) * sQ);
        const endA = Math.min(1, sQ);
        const g = c.createRadialGradient(0, 0, 64 * inQ, 0, 0, 64);
        g.addColorStop(0, 'rgba(2,2,6,0)');
        g.addColorStop(0.55, `rgba(2,2,6,${midA.toFixed(3)})`);
        g.addColorStop(1, `rgba(2,2,6,${endA.toFixed(3)})`);
        c.fillStyle = g;
        c.fillRect(-128, -128, 256, 256);
      });
      ctx.save();
      ctx.globalAlpha = strength <= 1 ? strength : 1;
      ctx.drawImage(spr, px - reach, py - reach, reach * 2, reach * 2);
      ctx.restore();
      return;
    }
    const g = ctx.createRadialGradient(px, py, clear * 0.5, px, py, maxR);
    g.addColorStop(0, 'rgba(2,2,6,0)');
    g.addColorStop(0.55, `rgba(2,2,6,${((0.5 + 0.42 * (1 - lightFrac)) * strength).toFixed(3)})`);
    g.addColorStop(1, `rgba(2,2,6,${Math.min(1, strength).toFixed(3)})`);
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /** THE DARKNESS HUD: the abyss's full readout (vignette + Depth/haul line +
   *  shaft chevron) when a descent runs — else THE SURFACE DARK's turn: a
   *  BITING gloaming wears the same encroaching vignette scaled by its eased
   *  gloom and the emptying meter, so an active drain can never again go
   *  unnoticed until the death text. */
  private drawDarknessHud(world: World): void {
    const dv = world.descentView();
    if (!dv) {
      const gv = world.gloamingView();
      if (gv) {
        const gc = VIS_CFG.gloamVignette;
        this.drawDarknessVignette(world, gv.lightFrac,
          gv.gloom * (gc.base + gc.perMeterLost * (1 - gv.lightFrac)));
      }
      return;
    }
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    this.drawDarknessVignette(world, dv.lightFrac, 1);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Verdana';
    ctx.fillStyle = '#7fe0d8';
    const haul = dv.haul.map(c => `${ESSENCES[c.essence].glyph}${c.count}`).join('  ');
    ctx.fillText(`Depth ${dv.depth}${haul ? `   ·   ${haul}` : ''}`, w / 2, 30);
    ctx.restore();
    drawShaftLamp(ctx,w,h,(dv.shaft.x-this.cam.x)*this.zoom,(dv.shaft.y-this.cam.y)*this.zoom,
      dv.lightFrac,world.time,!!this.quietHud?.matches,this.uiScaleLive()*this.pixelScale);
  }

  /** Co-op party strip — a compact top-of-screen row of class-colored nameplates,
   *  each over a mini health bar, OUT of the main HUD to keep clutter minimal.
   *  ≤1 member draws NOTHING, so single-player is pixel-identical. Downed/dead
   *  members grey out, so the strip doubles as the alive/downed readout. Future
   *  mercenaries/minions extend as sub-rows keyed on owner — no layout change. */
  private drawParty(world: World): void {
    const strip = world.party.strip;
    if (strip.length <= 1) return;
    const { ctx } = this;
    const w = this.uiW; // virtual — this pass runs inside the UI-scale sub-pass
    // Clear top-left / top-right HUD clusters when 3–4 local players are active on screen.
    const topLocalClear = world.couchSeats().length >= 2 ? 108 : 0;
    const pillW = 150, gap = 10, barW = 140, barH = 7;
    const total = strip.length * pillW + (strip.length - 1) * gap;
    let x = (w - total) / 2;
    ctx.save();
    ctx.textAlign = 'center';
    for (const a of strip) {
      const down = a.downed || a.dead;
      const cx = x + pillW / 2;
      ctx.font = 'bold 12px Verdana';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(a.name, cx, 16 + topLocalClear);
      ctx.fillStyle = down ? '#6a6a6a' : a.color;
      ctx.fillText(a.name, cx, 16 + topLocalClear);
      const bx = cx - barW / 2, by = 21 + topLocalClear;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx, by, barW, barH);
      const frac = clamp(a.life / Math.max(1, a.maxLife()), 0, 1);
      ctx.fillStyle = down ? '#553030' : a.color;
      ctx.fillRect(bx, by, barW * frac, barH);
      ctx.strokeStyle = '#3a3a52'; ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, barW, barH);
      x += pillW + gap;
    }
    ctx.restore();
  }

  /** Breach diamonds (dormant) and their growing fields (open), in WORLD space. */
  private raisedBoneOfferings:import('./vis/offeringChoice').LiftedOffering[]=[];
  private readonly offeringChoice = new OfferingChoice();
  /** A specimen is inspected with aim. Only the idle dwell sews the graft. */
  private drawAmalgamPicks(world: World): void {
    const aim=this.padAim??(this.hudMouse.x>=0?this.toWorld(this.hudMouse):null);
    this.offeringChoice.layOut(this.ctx,world,aim,this.raisedBoneOfferings);
  }

  /** Underwater AIR POCKETS — a clean round wash over the chunky walkable grid cells,
   *  with rising bubbles inside (the "you can breathe here" indicator). Deterministic
   *  per-pocket phase (no per-frame RNG), faded so they read as gentle ambient bubbles. */
  private drawAirPockets(world: World): void {
    const pockets = [...world.airPockets, ...world.grantedPocketsFor(world.player)];
    if (!pockets.length) return;
    const { ctx } = this;
    const t = world.time;
    for (const p of pockets) {
      if ('surface' in p && p.surface==='breathingFold') continue;
      ctx.save();
      // Round wash (a breath of surface light) over the grid cells.
      const g = ctx.createRadialGradient(p.x, p.y, p.r * 0.2, p.x, p.y, p.r);
      g.addColorStop(0, 'rgba(159,224,240,0.16)');
      g.addColorStop(1, 'rgba(42,106,138,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.3; ctx.strokeStyle = 'color' in p && typeof p.color === 'string' ? p.color : '#7fd0e8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      // Rising bubbles — deterministic per (pocket, index), sine-fading as they rise.
      ctx.fillStyle = '#cfeefa';
      const rise = p.r * 1.7, n = 3 + Math.floor(p.r / 40);
      for (let i = 0; i < n; i++) {
        const seed = (p.x * 7 + p.y * 13 + i * 97) >>> 0;
        const bx = p.x + (((seed % 100) / 100) - 0.5) * p.r * 1.2;
        const phase = ((t * (16 + (seed % 28)) + (seed % rise)) % rise);
        const by = p.y + p.r * 0.85 - phase;
        ctx.globalAlpha = 0.55 * (1 - phase / rise);
        ctx.beginPath(); ctx.arc(bx, by, 2 + (seed % 3), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.restore();
    }
  }

  /** Trampled cover marks the unread trail. Its dwell ring shares the interaction radius. */
  private drawHuntFootprint(world: World): void {
    const fp = world.huntFootprintView();
    if (!fp) return;
    const { ctx } = this;
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
    ctx.save();
    ctx.save();
    ctx.translate(fp.pos.x, fp.pos.y);
    drawTrailBed(ctx, .86 + .14 * pulse);
    ctx.restore();
    ctx.globalAlpha = 0.35 * pulse;
    ctx.strokeStyle = '#d8a83a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // The base ring at the 'hunt_tracks' transit row's radius, so the fill
    // (dwellRingsView → huntDwellView) lands exactly on it (drawn == dwelt).
    ctx.arc(fp.pos.x, fp.pos.y, transitRing('hunt_tracks').radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawEncounters(world: World): void {
    const { ctx } = this;
    const EF = VIS_CFG.encounterField;
    const t = world.time;
    for (const e of world.encountersView()) {
      if (e.def.borough?.site.signal) continue; // The working signal identifies the settlement and its current phase.
      if (e.def.extract) {
        // The node, its well and the idle dwell already mark the center.
        if (e.phase === 'open') {
          const look = extractionLookFor(world.zone.biome);
          paintOpenSeam(ctx, e.pos, e.radius, look.accent, look.material ?? 'crystal', e.maxTimer - e.timer, t);
        }
        continue;
      }
      // The rolled court lord owns the field's tint (its banner IS the tell —
      // you learn which power waits before its first minion lands a blow);
      // an uncourted field keeps its def color.
      const lord = e.lordId ? courtLord(e.lordId) : undefined;
      const col = lord?.color ?? e.def.trigger.color;
      if (e.phase === 'dormant') {
        ctx.save();
        // Hairline filaments sketch the brush radius around the closed claw.
        ctx.strokeStyle = col; ctx.globalAlpha = 0.30; ctx.lineWidth = 1;
        for(let i=0;i<5;i++){
          const a=i*Math.PI*.4+.18;
          ctx.beginPath();ctx.arc(e.pos.x,e.pos.y,e.def.trigger.activateRadius,a,a+.59);ctx.stroke();
        }
        ctx.restore();
        breachCrown(ctx,e.pos,EF.crownSize,col,t,0,e.def.veil ? e.phase : undefined);
      } else if (e.phase === 'open' || e.phase === 'collapsing') {
        const collapsing = e.phase === 'collapsing';
        const from = e.veil?.collapseFrom ?? e.scale.maxRadius;
        const closed = collapsing && from > 0 ? 1 - e.radius / from : 0;
        // Interior wash — deepens as a collapse comes home (the veil taking
        // its light back with it).
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.10 + (collapsing ? EF.collapseWashAlpha * closed : 0);
        ctx.fill();
        ctx.globalAlpha = 1;
        breachMembrane(ctx,e.pos,e.radius,col,t,collapsing);
        // The promised extent (open only) — a dashed ghost of the full tear.
        if (!collapsing) {
          ctx.globalAlpha = 0.12; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([6, 8]);
          ctx.beginPath();
          ctx.arc(e.pos.x, e.pos.y, e.scale.maxRadius, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        // A few motes run along the living membrane.
        if (e.radius > 24) {
          const circ = Math.PI * 2 * e.radius;
          // EDGE MOTES — embers of the far shore riding the rim (they run
          // for the center when the collapse turns).
          const nMote = Math.min(EF.edgeMoteMax, Math.max(6, Math.round(circ / EF.edgeMoteSpacing)));
          const hz = 0.4 * (collapsing ? EF.collapseMoteHzMul : 1);
          ctx.fillStyle = col;
          for (let k = 0; k < nMote; k++) {
            const a = t * hz * (k % 2 ? 1 : -1) + (k / nMote) * Math.PI * 2;
            ctx.globalAlpha = 0.3 + 0.4 * Math.sin(t * 2.6 + k * 1.7) ** 2;
            ctx.beginPath();
            ctx.arc(e.pos.x + Math.cos(a) * e.radius, e.pos.y + Math.sin(a) * e.radius,
              EF.edgeMoteSize, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // THE VEILED SHORE (def.veil, open only): knots the rim has not yet
        // reached shimmer faintly just beyond it — the parallel shore
        // glimpsed, not mapped. Nearest read clearest; the band fades out.
        if (!collapsing && e.veil) {
          const run = e.veil;
          ctx.fillStyle = col; ctx.strokeStyle = col;
          for (let i = run.cursor; i < run.knots.length; i++) {
            const k = run.knots[i];
            if (k.d > e.radius + EF.previewBand) break; // sorted — the rest are farther
            const fade = 1 - (k.d - e.radius) / EF.previewBand;
            const flick = 0.4 + 0.6 * Math.sin(t * 3.1 + i * 2.4) ** 2;
            ctx.globalAlpha = EF.shimmerAlpha * Math.max(0, fade) * flick;
            const s = EF.shimmerSize * (0.8 + 0.4 * flick);
            ctx.save();
            ctx.translate(k.pos.x, k.pos.y);
            ctx.rotate(Math.PI / 4 + t * 0.5 + i);
            ctx.strokeRect(-s, -s, s * 2, s * 2);
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;
        breachCrown(ctx,e.pos,EF.crownSize,col,t,collapsing?1-closed:1,e.def.veil ? e.phase : undefined);
      }
    }
    // REALM GATES — the demon rift, crusade sanctum, necropolis way, fracture
    // tear and standing COURT DOORS all draw through ONE pass; each gate's
    // whole look (halo, rims, churn, rays, motes, glyph, prompt) is its
    // kind's data row in data/gateVisuals.ts, '@event' slots tinting with the
    // event's own color and per-instance prompts (the lord's own call) riding
    // the view row.
    for (const g of world.realmGatesView()) this.drawRealmGate(g, world.time);
  }

  /** THE gate painter — every realm gate draws from its GateLook row. A view
   *  row may carry its own `prompt` (a court door speaking its lord's line);
   *  the look's prompt is the kind-wide fallback. */
  private drawRealmGate(g: RealmGateView, time: number): void {
    const look = gateLookOf(g.kind);
    const col = (c: string): string => c === EVENT_COLOR ? (g.color ?? '#c8c8e8') : c;
    const { ctx } = this;
    const pulse = 1 + look.pulseAmp * Math.sin(time * look.pulseHz);
    const arch = g.court ?? look.arch;
    const quiet = !!this.quietHud?.matches;
    const r = look.radius * (quiet && g.variant ? 1 : pulse);
    ctx.save();
    if(arch){
      drawLiminalArch(ctx,g,arch,look.radius,col(look.rim),time,quiet);
    }else if(g.crest){
      drawCampaignGate(ctx,g.pos,g.crest,col(look.rim),g.openedAt===undefined?1:Math.min(1,Math.max(0,(time-g.openedAt)/FRONT_TIME.gate)),look.radius);
    }else if(g.riftForm){
      drawRiftworkGate(ctx,g.pos,g.riftForm,col(look.rim),time,riftworkClosure(time,g.openedAt));
    }else if(look.cleft){
      if(g.variant) drawLiminalSeam(ctx,g,col(look.rim),r,time,quiet);
      else drawCleftGate(ctx,g.pos,r,look.core,col(look.rim),time);
    } else {
      ctx.save();
      ctx.translate(g.pos.x, g.pos.y);
      // The halo: a soft breathing glow pooled under the mouth.
      if (look.halo) {
        const grad = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, look.halo.radius);
        grad.addColorStop(0, col(look.rim));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = look.halo.alpha * (0.8 + 0.2 * pulse);
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, look.halo.radius, 0, Math.PI * 2); ctx.fill();
      }
      if (look.spin) ctx.rotate(time * look.spin);
      // The mouth: dark core + twin rims (the inner counter-pulses — a breathing throat).
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = look.core; ctx.globalAlpha = 0.66; ctx.fill();
      ctx.globalAlpha = 0.92; ctx.lineWidth = 3; ctx.strokeStyle = col(look.rim); ctx.stroke();
      ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 9]); ctx.lineDashOffset = -time * 26; // the slow churn orbit
      ctx.beginPath(); ctx.arc(0, 0, r + 7, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.beginPath(); ctx.arc(0, 0, look.radius * 0.58 * (2 - pulse), 0, Math.PI * 2);
      ctx.strokeStyle = col(look.inner); ctx.lineWidth = 2; ctx.globalAlpha = 0.85; ctx.stroke();
      // Tear rays: jagged spokes — a wound in the world, not a doorway.
      if (look.rays) {
        ctx.globalAlpha = 0.85; ctx.lineWidth = 2; ctx.strokeStyle = col(look.inner);
        ctx.beginPath();
        for (let k = 0; k < look.rays.count; k++) {
          const a = (k / look.rays.count) * Math.PI * 2;
          const rr = (look.rays.r1 + (k % 2) * look.rays.alt) * pulse;
          ctx.moveTo(Math.cos(a) * look.rays.r0, Math.sin(a) * look.rays.r0);
          ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    if(g.crest || (g.riftForm && !look.cleft)) drawLiminalInterior(ctx,g,look.radius,col(look.rim),time,quiet);
    // Motes orbit UPRIGHT (outside the spin), embers circling the threshold.
    if (look.motes && !g.riftForm && !arch) {
      ctx.fillStyle = col(look.inner);
      for (let k = 0; k < look.motes.count; k++) {
        const a = time * look.motes.hz + (k / look.motes.count) * Math.PI * 2;
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2.2 + k * 1.9);
        ctx.beginPath();
        ctx.arc(g.pos.x + Math.cos(a) * look.motes.orbit, g.pos.y + Math.sin(a) * look.motes.orbit * 0.8,
          look.motes.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Glyph + prompt stay upright and legible whatever the gate does.
    if (look.glyph && !g.riftForm && !arch) {
      ctx.globalAlpha = 1; ctx.fillStyle = look.glyphColor ?? col(look.inner);
      ctx.font = `${look.glyphSize ?? 18}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(look.glyph, g.pos.x, g.pos.y);
      ctx.textBaseline = 'alphabetic';
    }
    const prompt = g.prompt ?? look.prompt;
    if (prompt && ((!arch && !g.riftForm && !g.crest) || inspectionGestureHeld())) {
      const y = g.pos.y - look.radius * (arch || g.crest || g.riftForm ? 1.68 : 1) - 13;
      ctx.globalAlpha = 0.9; ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 3;
      ctx.strokeText(prompt, g.pos.x, y);
      ctx.fillStyle = col(look.promptColor ?? look.inner);
      ctx.fillText(prompt, g.pos.x, y);
    }
    ctx.restore();
  }

  /** THE dwell progress ring — every linger-to-act draw goes through here. The
   *  style (radius/width/color/alpha) is the transit KIND's data row
   *  (data/transit.ts); a missing color tints with the zone `accent`. */
  private drawProgressRing(
    x: number,
    y: number,
    frac: number,
    kind: string,
    accent = '#e8e8e8',
    pips?: ReadonlyArray<{ color: string; near: boolean }>,
  ): void {
    if (frac <= 0.02) return;
    const s = transitRing(kind);
    const { ctx } = this;
    ctx.globalAlpha = s.alpha ?? 0.95;
    ctx.strokeStyle = s.color ?? accent;
    ctx.lineWidth = s.width ?? 4;
    ctx.beginPath();
    ctx.arc(x, y, s.radius, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    if (pips && pips.length >= 2) {
      const py = y - s.radius - 10;
      const step = 11;
      for (let i = 0; i < pips.length; i++) {
        const pip = pips[i];
        const px = x + (i - (pips.length - 1) / 2) * step;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        if (pip.near) {
          ctx.fillStyle = pip.color;
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(8, 8, 14, 0.85)';
          ctx.fill();
          ctx.strokeStyle = pip.color;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private readonly encounterClock=new EncounterClock();

  private drawEncounterHud(world: World): void {
    const e=world.encountersView().find(e=>e.phase==='open'||e.phase==='collapsing');
    const y=CLOCK_STYLE.y+(world.party.strip.length>1?20:0);
    this.encounterClock.draw(this.ctx,world,e,e&&encounterClockView(world,e),world.time,
      this.uiW,y,this.uiMouse,inspectionGestureHeld());
  }

  /** THE SCENE FABRIC's hero-seated teaching channel (engine/scenes.ts,
   *  SceneHudSeat 'hero'): the drill's bar + prompt float just above the
   *  player's head in WORLD space — unmissable, and the eye is trained
   *  upward toward the objectives to come. '{bind:…}' tokens resolve
   *  against the LIVE binds here exactly as at the top seat. */
  private drawSceneHeroHud(world: World): void {
    const sc = world.scene;
    // Wakeward world
    if (sc && sc.def.stages[sc.stageIx]?.kind==='drill' && teachingStage(sc.def.stages[sc.stageIx])) return;
    if (sc && !inspectionGestureHeld()) {
      const stage = sc.def.stages[sc.stageIx];
      if (stage?.kind === 'mu') {
        this.muGuide.draw(this.ctx, world, sc, !!this.quietHud?.matches);
        return;
      }
      if (teachingStage(stage)) {
        if (stage.kind === 'clash') this.sceneGuide.clash(this.ctx, world, sc, !!this.quietHud?.matches);
        return;
      }
    }
    // Wakeward end
    if (!sc || sc.barAt !== 'hero' || (!sc.bar && !sc.prompt)) return;
    const p = world.player;
    const { ctx } = this;
    const cx = p.pos.x;
    const top = p.pos.y - p.radius - 24;
    ctx.textAlign = 'center';
    if (sc.prompt) {
      const text = this.resolveText(sc.prompt);
      ctx.font = 'bold 13px Verdana';
      // A ground-shadow stroke so the line reads on sunlit grass and in
      // the gloam alike (the floating-text idiom, held steady).
      ctx.strokeStyle = 'rgba(8,8,12,0.8)';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, cx, top - 12);
      ctx.fillStyle = '#f0e8cc';
      ctx.fillText(text, cx, top - 12);
    }
    if (sc.bar) {
      const bw = 120, bh = 7, bx = cx - bw / 2, by = top - 6;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#c8a852';
      ctx.fillRect(bx, by, bw * clamp(sc.bar.frac, 0, 1), bh);
      ctx.strokeStyle = '#0a0a0e';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    }
  }

  /** THE RESOURCE HARVEST (engine/harvest.ts, World.harvestView): standing
   *  nodes wear a soft accent glint (an accruing arm fills its arc); a live
   *  RITE prints its SYMBOL CHIPS + window bar above the harvester. Each
   *  chip resolves through the LIVE binds ('{bind:…}' — keyboard keys, pad
   *  buttons; a couch guest's prompt always speaks its own pad), so a
   *  rebind re-labels the rite the same frame. Word-layer pass — the
   *  prompt composites above the veils, the standing law for
   *  world-anchored text. Rite animation clocks ride the session's own
   *  RAW window (r.left), never world.time — the prompt stays alive
   *  through the solo freeze it stands in. */
  /** THE TRACE (engine/trace.ts + docs/design/steady-hand.md): the forge's
   *  outline, its tolerance band, and the laid ink — drawn from the SAME
   *  geometry the session measures (World.traceView — drawn == tested by
   *  construction). World-space like the rites' own chips. */
  private drawTrace(world: World): void {
    const v = world.traceView();
    const quiet = !!this.quietHud?.matches;
    if (v && v.pts.length > 1) {
      const settings = this.getSettings?.();
      const bind = settings ? resolveBindTokens('{bind:skillSlot0}', settings, this.getPadActive?.() ?? false) : 'LMB';
      drawSmithLine(this.ctx, v, bind, performance.now()/1000, quiet);
      return;
    }
    for (const seat of world.localHumanSeats()) {
      const cue = world.forgeResults.get(seat);
      if (!cue || seat.actor.dead || seat.actor.downed) continue;
      const elapsed = world.time - cue.at;
      if (elapsed >= 0 && elapsed < resultSeconds) drawSmithResult(this.ctx, cue, elapsed, quiet);
    }
  }

  private drawHarvest(world: World): void {
    const v = world.harvestView();
    if (!v) return;
    const { ctx } = this;
    const t = world.time;
    const s = this.getSettings?.();
    for (const n of v.nodes) {
      if (n.spent) continue;
      ctx.globalAlpha = 0.26 + 0.1 * Math.sin(t * 2.2 + n.x * 0.013);
      ctx.strokeStyle = n.accent;
      ctx.lineWidth = 1.5;
      if (n.blocked) ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 7, 0, Math.PI * 2); ctx.stroke();
      if (n.blocked) ctx.setLineDash([]);
      if (n.armFrac > 0) {
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + 7, -Math.PI / 2, -Math.PI / 2 + n.armFrac * Math.PI * 2);
        ctx.stroke();
      }
      if (n.offered) {
        // THE CONSENT ASK — the live interact bind over the node (a couch
        // pad's offer speaks its own device), firming with a slow pulse.
        const label = s
          ? resolveBindTokens('{bind:pickup}', s, n.offeredPad || (this.getPadActive?.() ?? false))
          : 'F';
        ctx.font = 'bold 11px Verdana';
        const cw = Math.max(16, ctx.measureText(label).width + 10);
        const cx = n.x, cy = n.y - n.r - 16;
        ctx.globalAlpha = 0.82 + 0.12 * Math.sin(t * 4);
        ctx.fillStyle = 'rgba(10,10,14,0.82)';
        ctx.fillRect(cx - cw / 2, cy - 9, cw, 16);
        ctx.strokeStyle = n.accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - cw / 2, cy - 9, cw, 16);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = n.accent;
        ctx.fillText(label, cx, cy);
        ctx.textBaseline = 'alphabetic';
      }
      ctx.globalAlpha = 1;
    }
    for (const r of v.rites) {
      const pad = r.pad || (this.getPadActive?.() ?? false);
      ctx.font = 'bold 12px Verdana';
      const labels = r.steps.map(ix => {
        const act = HARVEST_SLOT_ACTIONS[ix] ?? 'skillSlot2';
        return s ? resolveBindTokens(`{bind:${act}}`, s, pad) : act;
      });
      drawRite(ctx,r,labels,!!this.quietHud?.matches,s?.interfaceStyle);
    }
    ctx.globalAlpha = 1;
  }

  /** THE SCENE FABRIC's top HUD seat (engine/scenes.ts, SceneHudSeat
   *  'top'): a labeled screen-space bar — the assault's dawn clock hangs
   *  over the whole field in the encounter bar's own chair (a scene and an
   *  encounter never share ground). */
  private drawSceneHud(world: World): void {
    const sc = world.scene;
    // Wakeward HUD
    if (sc) {
      const stage = sc.def.stages[sc.stageIx];
      const quiet = !!this.quietHud?.matches;
      const inspect = inspectionGestureHeld();
      const showText = this.getSettings?.().firstStepsText !== false || inspect;
      const resolve = (text: string): string => this.resolveText(text);
      const hero = world.localSeat.actor;
      const p1Mode = this.p1KeyMode();
      const p1Prof = this.p1ProfileKey(world.couchActive());
      const skillSlot = Math.max(0, hero.skills.findIndex(Boolean));
      const slots = this.slotKeys(p1Mode, p1Prof);
      const attackKey = slots[skillSlot] ?? slots[0];
      const padMove = p1Mode === 'pad' || (p1Mode === 'auto' && !!this.getMovementPadActive?.());
      const keys = padMove ? null :
        (['moveUp','moveRight','moveDown','moveLeft'] as const).map(id => this.actionKey(id));
      const finishingLesson = this.sceneGuide.finishing(sc) ? sc.def.stages[sc.stageIx-1] : undefined;
      if (teachingStage(finishingLesson) && finishingLesson.kind === 'drill') {
        const {ox,oy,z} = this.wordView;
        const x = (hero.pos.x-ox)*z/this.uiToCss;
        const y = (hero.pos.y-oy+hero.radius)*z/this.uiToCss + 12;
        this.sceneGuide.drill(this.ctx, sc, finishingLesson, x, y, this.uiW, keys, attackKey, quiet,
          showText, this.uiH, resolve);
        if (!(teachingStage(stage) && stage.kind === 'clash')) return;
      } else if (teachingStage(stage) && stage.kind === 'drill') {
        // Use the same shaken world projection as names, then convert CSS to HUD units.
        const {ox,oy,z} = this.wordView;
        const x = (hero.pos.x-ox)*z/this.uiToCss;
        const y = (hero.pos.y-oy+hero.radius)*z/this.uiToCss + 12;
        this.sceneGuide.drill(this.ctx, sc, stage, x, y, this.uiW, keys, attackKey, quiet,
          showText, this.uiH, resolve);
        return;
      }
      if (teachingStage(stage) && stage.kind === 'clash') {
        const ids = sc.state.ids as number[] | undefined;
        const target = ids?.map(id => world.actorById(id)).find(a => a && !a.dead);
        const focusPos = sc.focus ?? hero.pos;
        const focusR = sc.focus && target ? target.radius : hero.radius;
        const {ox,oy,z} = this.wordView;
        const x = (focusPos.x-ox)*z/this.uiToCss;
        const y = (focusPos.y-oy+focusR)*z/this.uiToCss + 12;
        this.sceneGuide.clashHud(this.ctx, sc, stage, x, y, this.uiW, attackKey, quiet,
          showText, inspect, this.uiH, resolve);
        return;
      }
      if (this.sceneGuide.journey(this.ctx, world, sc, this.uiW, quiet, showText, inspect, resolve)) return;
    }
    // Wakeward end
    if (!sc || sc.barAt !== 'top' || (!sc.bar && !sc.prompt)) return;
    const { ctx } = this;
    const w = this.uiW;
    const oy = world.party.strip.length > 1 ? 20 : 0;
    const bw = 320, bh = 14, bx = w / 2 - bw / 2, by = 74 + oy;
    ctx.textAlign = 'center';
    if (sc.bar) {
      ctx.font = 'bold 13px Verdana';
      ctx.fillStyle = '#e8d8a8';
      ctx.fillText(sc.bar.label, w / 2, by - 6);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#c8a852';
      ctx.fillRect(bx, by, bw * clamp(sc.bar.frac, 0, 1), bh);
      ctx.strokeStyle = '#0a0a0e'; ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    }
    if (sc.prompt) {
      ctx.font = '13px Verdana';
      ctx.fillStyle = '#e8e0c8';
      ctx.fillText(this.resolveText(sc.prompt), w / 2, by + (sc.bar ? bh + 16 : 0));
    }
  }

  /** FRACTURES — the volatile object (dormant), the crawling fissure crack + head,
   *  and the chasm maw + spawn-field, all faction-colored, drawn UNDER actors. */
  private drawFractures(world: World): void {
    const runs = world.mountedFractureViews();
    if (!runs.length) return;
    const { ctx } = this;
    for (const run of runs) {
      if (!run || run.phase === 'done') continue;
      const rock = world.regionDefAt(run.origin).theme.obstacleEdge;
      const seed = Math.floor(run.origin.x*13+run.origin.y*7);
      if (run.phase === 'dormant') {
        tornGround(ctx,run.origin,23,4,-.34,rock,run.color,seed);
        faultGrains(ctx,run.origin,23,4,-.34,rock,world.time,seed,'settling',false);
        continue;
      }
      const bearing=faultTrail(ctx,run.crack,run.head,rock,run.color);
      if(run.phase==='fissure'){
        faultReach(ctx,run.head,world.sim.fractureField?.surge().chaseRadius ?? 150,rock,seed);
        tornGround(ctx,run.head,16,3.8+.45*Math.sin(world.time*3.6),bearing,rock,run.color,seed);
        faultGrains(ctx,run.head,16,4,bearing,rock,world.time,seed,'shearing',false);
      }else if(run.phase==='chasm' && run.chasm){
        faultReach(ctx,run.chasm,world.sim.fractureField?.surge().chasm.radius ?? 130,rock,seed);
        const u=run.openedAt===undefined?1:Math.min(1,Math.max(0,(world.time-run.openedAt)/.42));
        const split=u*u*(3-2*u);
        const length=16+26*split, width=4+22*split;
        tornGround(ctx,run.chasm,length,width,bearing,rock,run.color,seed);
        faultGrains(ctx,run.chasm,length,width,bearing,rock,world.time,seed,'shearing',true);
      }
    }
  }

  /** The fracture nested-timer bar (screen-space) — held while you chase the
   *  fissure, draining while it's loose or a chasm is open. */
  private drawFractureHud(world: World): void {
    const run = world.fractureView();
    if (!run || (run.phase !== 'fissure' && run.phase !== 'chasm')) return;
    const { ctx } = this;
    const w = this.uiW; // virtual — this pass runs inside the UI-scale sub-pass
    const oy = world.party.strip.length > 1 ? 20 : 0;
    const bw = 320, bh = 14, bx = w / 2 - bw / 2, by = 96 + oy;
    const frac = run.maxTimer > 0 ? clamp(run.timer / run.maxTimer, 0, 1) : 0;
    const chasing = run.phase === 'fissure' && !world.player.dead && !world.player.downed
      && dist(world.player.pos, run.head) <= (world.sim.fractureField?.surge().chaseRadius ?? 150) + world.player.radius;
    // Freshly surfaced after a divert: the arrival grace holds the clock while
    // the player crosses the zone — the bar reads "held", not "you're losing".
    const surfaced = run.phase === 'fissure' && !chasing && run.grace > 0;
    // The running clock and cleared-chasm count are the actionable HUD cues.
    if(run.phase==='chasm'){
      ctx.textAlign='center';ctx.font='bold 13px Verdana';ctx.fillStyle=run.color;
      ctx.fillText(`${run.chasmsSealed + 1} / ${run.chasmsTarget}`,w/2,by-6);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(bx, by, bw, bh);
    // Held (chasing / surfaced grace) = steady faction violet; draining = warm → red.
    if (chasing || surfaced) {
      ctx.fillStyle = run.color;
    } else {
      const r = Math.round(150 + (1 - frac) * 90), g = Math.round(70 + frac * 110);
      ctx.fillStyle = `rgb(${r},${g},210)`;
    }
    ctx.fillRect(bx, by, bw * frac, bh);
    ctx.strokeStyle = '#0a0a0e'; ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);
  }

  /** A scene crest shares the HUD with the road objective and the actual
   *  hotbar cluster. Work in the drawing surface's pixels at any UI scale. */
  private attentionAnchor(point: Vec2, crest: boolean): Vec2 {
    const {width, height} = this.canvas;
    const margin = ATTENTION_CFG.margin;
    const x = clamp(point.x, margin, width - margin);
    let top = margin, bottom = height - margin;
    if (crest) {
      const pixelsPerCss = width / Math.max(1, this.frameW);
      const padding = 24 * ATTENTION_CFG.chevronScale;
      top = Math.min(height * .32, Math.max(top,
        ATTENTION_CFG.sceneHeaderHeight * this.uiToCss * pixelsPerCss + padding));
      for (const cluster of this.hudClusterRects) {
        if (x + padding < cluster.x * pixelsPerCss || x - padding > (cluster.x + cluster.w) * pixelsPerCss) continue;
        bottom = Math.min(bottom, cluster.y * pixelsPerCss - padding);
      }
    }
    return { x, y: clamp(point.y, top, Math.max(top, bottom)) };
  }

  /** ATTENTION POINTERS (world/attention.ts): a screen-edge chevron + glyph disc
   *  toward every registered must-find point that is currently OFF-screen — the
   *  in-zone counterpart of the world-map markers. On-screen targets draw nothing
   *  (their own world visuals carry it). Generic pass: features join by
   *  registerAttentionSource, never by editing this. */
  private readonly waymarks = new WaymarkLayer();
  private drawAttentionPointers(world: World): void {
    const pts = collectAttention(world, point=>{
      const s=this.toScreen(point.pos),q=ATTENTION_CFG.onScreenSlack;
      return s.x< -q||s.x>this.canvas.width+q||s.y< -q||s.y>this.canvas.height+q;
    });
    this.waymarks.draw(this.ctx, world, pts, this.padAim ? this.toScreen(this.padAim) : this.hudMouse,
      pos => this.toScreen(pos), (pos, raised) => this.attentionAnchor(pos, raised),
      id=>{
        const a=world.actorById(id);
        return a?portraitTile(liveActorPortrait(a),{size:32}):undefined;
      });
    if (!pts.length) return;
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    const slack = ATTENTION_CFG.onScreenSlack;
    const t = world.time;
    for (const p of pts) {
      if (p.waymark) continue;
      const s = this.toScreen(p.pos);
      if (s.x >= -slack && s.x <= w + slack && s.y >= -slack && s.y <= h + slack) continue; // visible — the world owns it
      const {x: cx, y: cy} = this.attentionAnchor(s, !!p.crest || !!p.hold);
      const ang = Math.atan2(s.y - cy, s.x - cx);
      const pulse = 0.72 + 0.28 * Math.sin(t * 5);
      ctx.save();
      ctx.translate(cx, cy);
      // ONE global size dial (ATTENTION_CFG.chevronScale): the whole assembly
      // — wedge, disc, glyph, label — scales about the clamped edge anchor,
      // so shrinking it never moves where a pointer sits or what wins the cap.
      const k = ATTENTION_CFG.chevronScale;
      if (k !== 1) ctx.scale(k, k);
      // The chevron: a small wedge just past the disc, aimed along the true bearing.
      ctx.rotate(ang);
      ctx.globalAlpha = 0.92 * pulse;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(24, 0); ctx.lineTo(13, -8); ctx.lineTo(13, 8); ctx.closePath();
      ctx.fill();
      ctx.rotate(-ang);
      if (p.hold) {
        drawHoldPointer(ctx, p.hold, t);
        ctx.restore();
        continue;
      }
      // The disc + glyph (matches the event's map-marker identity).
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = 'rgba(10,10,14,0.8)';
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.color; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.font = '12px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = p.color;
      if (p.crest) {
        ctx.save(); ctx.scale(.58, .58);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        reinforcementArrivals[p.crest.motif](ctx, p.crest.age);
        ctx.restore();
      } else ctx.fillText(p.glyph, 0, 1);
      // The label, on the screen-centre side of the disc (never off the edge).
      if (p.label && !p.crest) {
        ctx.font = '10px Verdana'; ctx.textBaseline = 'alphabetic';
        ctx.textAlign = cx < 110 ? 'left' : cx > w - 110 ? 'right' : 'center';
        ctx.globalAlpha = 0.85;
        ctx.fillText(p.label, 0, cy < h / 2 ? 30 : -22);
      }
      ctx.restore();
    }
  }

  /** Status-ailment screen overlays — EDGE-hugging so the centered HUD stays
   *  clear. Combat ailments only (see screenFx.STATUS_FX_REGISTRY). Every
   *  wash draws through the baked edge-overlay fabric (vis/overlays.ts):
   *  the pulse rides globalAlpha over a cached sprite, so a fight full of
   *  ailments costs blits, not per-frame gradient rasters. */
  private drawStatusFx(world: World, sideArt?:AfflictionEdge): void {
    const fx = this.frameFx; // gathered once at the top of render()
    if (!fx.length && !this.controlRim.active) return;
    const { canvas } = this;
    const w = canvas.width, h = canvas.height, t = performance.now() / 1000;
    const quiet=!!this.quietHud?.matches;
    const rim=this.controlRim.sample(world.player,world.time,fx,quiet,world.player.dead||world.player.downed);
    this.controlShade=rim?Math.min(1,Math.max(rim.ice,rim.fern*1.7,rim.daze,rim.reverse)):0;
    if(rim){
      const chill=Math.max(rim.fern,rim.ice);
      if(chill>0)drawEdgeOverlay(this.ctx,w,h,{
        key:'frost',innerFrac:.3,stops:[[0,'rgba(150,220,255,0)'],[1,'rgba(150,220,255,1)']],
      },.22*chill);
      drawControlRim(this.ctx,w,h,world.time,quiet,this.uiScaleLive()*this.pixelScale,rim,sideArt);
    }
    if (fx.some(f => f.def.kind === 'framecage')) this.drawFrameCage(w, h, t, world);
    if (rim?.pall) this.drawPall(w, h, rim.pall);
    if (rim?.darken) this.drawDarken(w, h, rim.darken);
  }

  /** Independent simultaneous ailment layers. Low-life never selects,
   * recolors or replaces a status effect. The compositor budgets intensity. */
  private sampleAfflictionOverlays(world: World): AfflictionEdge|undefined {
    if (!this.frameFx.length && !this.afflictionRim.active) return;
    const preference = this.getSettings?.().afflictionOverlays ?? 'gentle';
    const mode = world.player.dead || world.player.downed || preference === 'off' ? 'off'
      : this.quietHud?.matches ? 'still' : preference;
    const live = this.frameFx.length && mode !== 'off'
      ? composeAfflictionPaint(this.frameFx, this.pressureOf(world.player), mode, world.time) : undefined;
    return this.afflictionRim.sample(world.player, world.time, live, mode);
  }

  private drawAfflictionOverlays(world: World, edge=this.sampleAfflictionOverlays(world)): void {
    if (edge) drawAfflictionLayers(this.ctx, this.canvas.width, this.canvas.height, edge);
  }

  /** THE PALL (faintness/swoon — the vasovagal read): the world DESATURATES
   *  (the understory 'saturation'-composite recipe, applied to the frame) and
   *  a pale wash creeps in from the edges. Deliberately beatless: the
   *  low-life vignette owns the heartbeat; a faint is stillness. Levers in
   *  VIS_CFG.statusFx. */
  private drawPall(w: number, h: number, k: number): void {
    const { ctx } = this;
    const C = VIS_CFG.statusFx;
    // The DESATURATE half is a non-separable blend — a per-frame software
    // fallback on some engines (the canvasCaps probe measures, never
    // sniffs). Where it's slow, the baked wash below carries the read alone;
    // VIS_CFG.statusFx.desatMode pins the answer either way.
    const desatOn = C.desatMode === 'on'
      || (C.desatMode === 'auto' && canvasCap('blendSaturation', w * h));
    if (desatOn) {
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = `rgba(128,128,128,${(C.pallDesat * k).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    }
    const kq = qFrac(k);
    drawEdgeOverlay(ctx, w, h, {
      key: `pall|${C.pallWash}|${kq}`, innerFrac: 0.42 - 0.18 * kq,
      stops: [[0, withAlpha(C.pallWash, 0)], [1, withAlpha(C.pallWash, 1)]],
    }, C.pallAlpha * k);
  }

  /** THE DARKEN (blind): the room closes in — a near-black iris tightening
   *  toward the center. What's left of the screen is what's left of you. */
  private drawDarken(w: number, h: number, k: number): void {
    const { ctx } = this;
    const C = VIS_CFG.statusFx;
    const kq = qFrac(k);
    drawEdgeOverlay(ctx, w, h, {
      key: `darken|${kq}`, innerFrac: 0.5 - 0.3 * kq,
      outerFrac: 2 * (0.62 - 0.1 * kq),
      stops: [[0, 'rgba(6,4,10,0)'], [1, 'rgba(6,4,10,1)']],
    }, C.darkenFloor * k);
  }

  /** THE FRAME CAGE (the fourth wall — the 'framecage' fx kind): luminous
   *  astral rails, corner lock-brackets and reactive wall impact ripples
   *  hugging the screen's edge while the sealed arena holds. Drawn ON its
   *  subject: this is the one overlay whose referent IS the screen edge. */
  private drawFrameCage(w: number, h: number, t: number, world: World): void {
    drawFrameCageOverlay(this.ctx, w, h, t, world, this.cam.x, this.cam.y, this.zoom);
  }

  /** Control ailments use the renderer's own clock history and the local body. */
  private readonly afflictionRim = new AfflictionRim();
  private readonly slotLocks = new SlotBindingDisplay();
  private readonly controlRim = new ControlRim();
  private controlShade=0;

  /** Heartbeat cycle phase (0..1) + the renderer-clock stamp behind it —
   *  phase is INTEGRATED per frame (never t × rate) so a quickening heart
   *  slides its tempo without skipping or doubling a beat. */
  private beatPhase = 0;
  private beatPrevT = -1;

  /** THE LOW-LIFE VIGNETTE: blood seeps in from the screen edge as life
   *  sinks under the lowLife line, and at the last sliver a slow lub-dub
   *  heartbeat presses the vignette inward and flushes it redder for a
   *  moment — a wound you inhabit, not an alarm strobing at you. All levers
   *  in VIS_CFG.lowLife. The continuous part honors the settings toggle
   *  (a 1/1-life or 90%-reserved build would dwell inside a permanent wound
   *  otherwise); the hit-while-low surge draws regardless — you always
   *  learn you were struck while low. Ailments have their own material layers. */
  private drawLowLifeGlow(world: World): void {
    if (world.player.dead || world.player.downed) return;
    const C = VIS_CFG.lowLife;
    const p = world.player;
    const frac = p.maxLife() > 0 ? Math.max(0, p.life) / p.maxLife() : 1;
    // The seep begins at the player's OWN line (the lowLifeLine stat) —
    // the screen agrees with the character sheet, pact belts included.
    const start = p.lowLifeLine();
    // The heart rides the RENDERER's clock, like the other screen FX — a
    // chronomancer stops the world, not your own pulse.
    const now = performance.now() / 1000;
    const dt = this.beatPrevT < 0 ? 0 : clamp(now - this.beatPrevT, 0, 0.1);
    this.beatPrevT = now;
    const pulseOn = this.getSettings?.().lowLifePulse ?? true;
    let steady = 0, beat = 0;
    if (pulseOn && !p.dead && frac < start) {
      const sev = 1 - frac / start;                    // 0 at the line … 1 at empty
      steady = C.alphaFloor + (C.alphaCeil - C.alphaFloor) * sev;
      if (frac < C.beatFrac) {
        const depth = 1 - frac / C.beatFrac;           // how far under the beat line
        const period = C.beat.periodFrom + (C.beat.periodTo - C.beat.periodFrom) * depth;
        this.beatPhase = (this.beatPhase + dt / period) % 1;
        beat = lubDub(this.beatPhase) * depth;         // swells in across the beat band
      } else this.beatPhase = 0;                       // re-crossing leads with a fresh lub
    }
    // Struck while low: ONE smoothstep bloom that decays with the world
    // timer — the impact registers, nothing blinks. Combines with the
    // heartbeat by max (a surge over a systole never stacks toward opaque)
    // and draws even with the pulse toggled off.
    const u = world.lowLifeHitFlash > 0
      ? Math.min(world.lowLifeHitFlash / LOW_LIFE_FLASH_SEC, 1) : 0;
    const surge = u * u * (3 - 2 * u);
    const a = Math.max(steady * (1 + C.beat.alphaBoost * beat), C.hit.alpha * surge);
    if (a <= 0.005) return;
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    // The seep: the clear centre tightens as life ebbs; each systole (and
    // each fresh wound) presses it further inward for a breath.
    const sev = start > 0 ? 1 - Math.min(frac / start, 1) : 1;
    const inner = Math.max(0, C.innerFrom + (C.innerTo - C.innerFrom) * sev
      - C.beat.reach * beat - C.hit.reach * surge) * Math.min(w, h);
    // Baked seep (vis/overlays.ts): the systole's press and the wound-flush
    // hue quantize into the key — a beat cycle walks a stable handful of
    // LRU entries and the per-frame cost is one blit under `a`.
    const flush = Math.min(1, C.beat.flushMix * beat + C.hit.flushMix * surge);
    const innerQ = qFrac(inner / Math.min(w, h));
    const flushQ = qFrac(flush, 0.1);
    const mid = blendRgb(C.mid, C.flush, flushQ);
    const edge = blendRgb(C.edge, C.flush, flushQ * 0.6);
    drawEdgeOverlay(ctx, w, h, {
      key: `lowlife|${innerQ}|${flushQ}`, innerFrac: innerQ,
      stops: [[0, `rgba(${mid},0)`], [C.midStop, `rgba(${mid},${C.midAlpha})`], [1, `rgba(${edge},1)`]],
    }, a);
  }

  /** THE SURVIVAL VEIL's squeeze phase + its own frame clock (the low-life
   *  heart's construction, never its state — the two pulses are strangers). */
  private survVeilPhase = 0;
  private survVeilPrevT = -1;

  /** THE SURVIVAL VEIL (the breath veil's generic home): any
   *  SURVIVAL_RESOURCES row wearing a `vignette` spec washes the screen in
   *  its colour as its meter drains — breath's asphyxiation blue debuts it,
   *  engaging below half breath and closing in toward empty; a spec-less row
   *  draws NOTHING (absent == identical). Row = identity;
   *  VIS_CFG.survivalVignette = the shared grammar. The LOCAL hero's meters
   *  drive the screen (world.player — the low-life seat law, couch guests'
   *  suffering shows on their bars, not the shared frame), and a HELD meter
   *  (world.survivalRowVisible — the gloaming's daylock) parks its veil with
   *  its bar. Screen-anchored by law (`veil.anchor: 'view'` — this happens
   *  TO the player) on the baked edge-overlay fabric, one blit per active
   *  row. Distinct from the Gloaming/descent's hero-centred closing eye
   *  (drawDarknessVignette) by design — that veil is the WORLD's darkness.
   *  THE LAST-GASP SQUEEZE rides the RENDERER's clock (a chronomancer stops
   *  the world, not your own suffocation); THE RAMP MADE VISIBLE: an empty
   *  meter keeps deepening on the very clock its underflow damage ramps on
   *  (Actor.underflowSince ÷ the row's underflowRampSecs — drawn ==
   *  suffered). */
  private drawSurvivalVignette(world: World): void {
    const p = world.player;
    if (!p.survival || p.dead) { this.survVeilPrevT = -1; return; }
    const C = VIS_CFG.survivalVignette;
    const now = performance.now() / 1000;
    const dt = this.survVeilPrevT < 0 ? 0 : clamp(now - this.survVeilPrevT, 0, 0.1);
    this.survVeilPrevT = now;
    const pulseOn = this.getSettings?.().lowLifePulse ?? true;
    let squeezing = false;
    for (const def of SURVIVAL_RESOURCE_LIST) {
      const spec = def.vignette;
      if (!spec) continue;                               // absent == identical
      const cur = p.survival.get(def.id);
      // FILL-polarity rows (the scorch bar) mirror: the bad end is FULL, so
      // the peril fraction inverts and `startFrac` reads engage-ABOVE. THE
      // SEVERITY WASH: a fill row never cooks (no ramp clock exists for it,
      // by construction), so it wears only the STEADY half of the grammar —
      // alpha and reach by meter fraction alone, the colour deepening as
      // the bar climbs; the last-gasp squeeze and the ramp flush are the
      // DYING grammar of a drain row and never draw here.
      const fill = def.polarity === 'fill';
      if (cur === undefined || (fill ? cur <= 0 : cur >= def.max)) continue; // untouched / at the good end
      if (!world.survivalRowVisible(def.id)) continue;   // held → parked with its bar
      const rawFrac = clamp(cur / def.max, 0, 1);
      const frac = fill ? 1 - rawFrac : rawFrac;         // peril-mirrored: low = bad
      const startFrac = fill ? 1 - spec.startFrac : spec.startFrac;
      if (frac >= startFrac) continue;                   // above the engagement line
      const sev = Math.pow(1 - frac / startFrac, C.curve); // 0 at the line … 1 at doom
      const steady = C.alphaFloor + (spec.maxAlpha - C.alphaFloor) * sev;
      // The squeeze: a smooth swell quickening as the meter runs out.
      let squeeze = 0;
      const depth = fill ? 0 : clamp(1 - frac / C.pulse.startFrac, 0, 1);
      if (pulseOn && depth > 0) {
        const period = C.pulse.periodFrom + (C.pulse.periodTo - C.pulse.periodFrom) * depth;
        this.survVeilPhase = (this.survVeilPhase + dt / period) % 1;
        squeeze = (1 - Math.cos(this.survVeilPhase * Math.PI * 2)) / 2 * depth;
        squeezing = true;
      }
      // The ramp made visible: how long this meter has run empty, over the
      // row's own damage-ramp seconds (a rampless row deepens at once).
      const since = fill ? undefined : p.underflowSince?.[def.id];
      const rampT = since === undefined ? 0
        : def.underflowRampSecs ? clamp((world.time - since) / def.underflowRampSecs, 0, 1) : 1;
      const a = steady * (1 + C.pulse.alphaBoost * squeeze);
      if (a <= 0.005) continue;
      const inner = Math.max(0, C.innerFrom + (C.innerTo - C.innerFrom) * sev
        - C.pulse.reach * squeeze - C.underflow.reach * rampT);
      const flush = Math.min(1, C.pulse.flushMix * squeeze + C.underflow.flushMix * rampT);
      const innerQ = qFrac(inner);
      const flushQ = qFrac(flush, 0.1);
      const flushHex = spec.flush ?? spec.mid;             // a fill row's severity wash never flushes
      const mid = blendRgb(spec.mid, flushHex, flushQ);
      const edge = blendRgb(spec.edge, flushHex, flushQ * 0.6);
      drawEdgeOverlay(this.ctx, this.canvas.width, this.canvas.height, {
        key: `survveil|${def.id}|${innerQ}|${flushQ}`, innerFrac: innerQ,
        stops: [[0, `rgba(${mid},0)`], [C.midStop, `rgba(${mid},${C.midAlpha})`], [1, `rgba(${edge},1)`]],
      }, a);
    }
    if (!squeezing) this.survVeilPhase = 0; // re-crossing the line leads with a fresh swell
  }

  private readonly heldTimeCue = new HeldTimeCue();
  private drawTimeflow(world: World, now=performance.now()/1000): void {
    const occupied=this.lastBossActor && !this.lastBossActor.dead;
    const y=(occupied?96:50)+(world.party.strip.length>1?20:0);
    this.heldTimeCue.draw(this.ctx,world,this.uiW,this.uiH,y,now);
  }

  // THE EYECATCH's avatar cache — one subject + one live canvas per pane
  // (keyed on the flash, so a new pane re-resolves; the body itself keeps
  // animating through drawPortraitInto every frame).
  private eyecatchKey = '';
  private ultimateIllustrationAt?: number;
  private eyecatchSubject: PortraitSubject | null = null;
  private eyecatchAvatar: HTMLCanvasElement | null = null;

  /** THE EYECATCH (engine/ultimates.ts → render/vis/eyecatch.ts): the
   *  super-art cut-away pane, drawn ABOVE the HUD and below the run-end /
   *  traversal fades (covers must still cover). Screen-anchored by law —
   *  the status-overlay exemption; progress rides Timeflow.age (the raw
   *  clock, so the pane animates straight through its own held beat) while
   *  shimmer rides performance.now (the drawTimeflow precedent). */
  private drawEyecatch(world: World): void {
    const st = world.eyecatch;
    if (!st) return;
    const t = eyecatchElapsed(st, world.timeflow.age) / st.paneSec;
    if (t < 0 || t >= 1) return;
    const painter = EYECATCH_STYLES[st.style] ?? EYECATCH_STYLES[ULT_CFG.style];
    if (!painter) return;
    const key = `${st.casterId}|${st.skillId}|${st.t0.toFixed(3)}`;
    if (this.eyecatchKey !== key) {
      this.eyecatchKey = key;
      this.ultimateIllustrationAt = undefined;
      this.eyecatchSubject = this.eyecatchSubjectOf(world, st);
    }
    if (this.eyecatchSubject) {
      const px = Math.max(2, Math.round(
        Math.min(this.uiH * 0.82, 460) * VIS_CFG.portrait.oversample));
      if (!this.eyecatchAvatar || this.eyecatchAvatar.width !== px) {
        this.eyecatchAvatar = document.createElement('canvas');
        this.eyecatchAvatar.width = this.eyecatchAvatar.height = px;
      }
      drawPortraitInto(this.eyecatchAvatar, this.eyecatchSubject, performance.now() / 1000);
    }
    const design = Object.hasOwn(ultimateIllustrations,st.skillId) ? ultimateIllustrations[st.skillId] : undefined;
    const quiet = !!this.quietHud?.matches;
    const showName = !design || this.getSettings?.().ultimateTitles !== false || inspectionGestureHeld();
    const art = design ? abilityArtworkImage(abilityArtworkUrl('skill',st.skillId)) : undefined;
    if (art) this.ultimateIllustrationAt ??= t < .07 ? -.2 : t;
    const fade = !art ? 0 : quiet ? 1 : clamp((t-(this.ultimateIllustrationAt ?? t))/.14,0,1);
    painter(this.ctx, {
      illustration: design ? {design,art,fade,quiet} : undefined,
      w: this.uiW, h: this.uiH, t, clock: quiet ? 0 : performance.now() / 1000,
      tint: st.tint, side: st.side, title: showName ? st.title : '',
      avatar: this.eyecatchSubject ? this.eyecatchAvatar : null,
    });
  }

  /** The pane's avatar subject: an authored def override wins; else the
   *  caster's OWN live body, worn exactly as it stands — the panels'
   *  companion-roster idiom (portrait.ts is vis-pure, so the faction horn
   *  derivation is stamped here, exactly as drawActor makes it). */
  private eyecatchSubjectOf(world: World, st: EyecatchState): PortraitSubject | null {
    const defLike = (d: MonsterDef): PortraitDefLike =>
      ({ ...d, demonHorns: !!FACTIONS[d.faction ?? '']?.nubHorns });
    const resolvePart = (id: string): PortraitDefLike | undefined => {
      const p = MONSTERS[id];
      return p ? defLike(p) : undefined;
    };
    if (st.avatarDefId) {
      const d = MONSTERS[st.avatarDefId];
      return d ? portraitSubjectOf(defLike(d), { resolvePart }) : null;
    }
    const a = world.actors.find(x => x.id === st.casterId);
    if (!a) return this.eyecatchSubject; // body gone mid-pane: keep the last face
    return liveActorPortrait(a);
  }

  private smoothDayLight = -1;
  private smoothSporeDensity = 0;
  private smoothSporeColor = '#7aa85c';
  private smoothAtmosAt = -1;
  private smoothAtmosEpoch = -1;

  /** A screen-space wash for time of day and weather — subtle enough to keep
   *  the world readable, enough to feel the night close in and a storm gather. */
  private drawAtmosphere(world: World, shakeX = 0, shakeY = 0): void {
    if (VIS_ABLATE.has('atmosphere')) return; // perf forensics (visConfig)
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    const seamlessActive = !!(world.seamlessSurfaceActive && world.seamless);
    const ep = seamlessActive ? (world.seamless!.surfaceEpoch * 1024 + (world.seamless!.activeZ + 512)) : -1;
    const snapAtmos = !seamlessActive || this.smoothDayLight < 0 || this.smoothAtmosEpoch !== ep || world.time < this.smoothAtmosAt;
    const atmosDt = snapAtmos ? 0 : Math.max(0, Math.min(0.25, world.time - this.smoothAtmosAt));
    this.smoothAtmosAt = world.time;
    this.smoothAtmosEpoch = ep;
    const shelteredSky = skyOf(world.zone) === 'sheltered';
    const targetDayLight = shelteredSky ? 0 : (world.zone.theme.dayLight ?? 1);
    this.smoothDayLight = snapAtmos
      ? targetDayLight
      : this.smoothDayLight + (targetDayLight - this.smoothDayLight) * (1 - Math.exp(-atmosDt * 3.0));
    // THE SUN-LIFT: high day brightens the whole scene with a warm additive
    // breath — days finally feel like days. Scaled by the biome's own
    // dayLight (a desert SWELTERS at 1.6; a canopied wood barely lifts).
    const sunUp = shelteredSky ? 0 : dayCycle(sceneSkyTime(world)).light;
    if (!shelteredSky && sunUp > 0.55) {
      const lift = 0.055 * ((sunUp - 0.55) / 0.45) * this.smoothDayLight;
      if (lift > 0.004) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,238,210,${lift.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
    // The LIGHT LAYER carries the darkness now; this wash is only the cold
    // blue COLOR GRADE of night, not its blackness.
    const night = shelteredSky ? 0 : (1 - dayCycle(sceneSkyTime(world)).light); // 0 at noon, 1 at deep night
    if (!shelteredSky && night > 0.04) {
      ctx.fillStyle = `rgba(16,22,52,${(0.12 * night).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    // WEATHER, CROSSFADED: the raw sample can pop (a zone hop, a kind flip
    // where two fronts overlap) — the smoother eases the DISPLAYED wash and
    // particles toward it at each kind's own configured ramp, so a fog bank
    // seeps in over seconds while a storm may still SLAM by design.
    // THE ROOM VEIL DAMPS THE SKY: confinement scales the wash, particles
    // and wind streaks toward still air — a roof owns its sky in the FEEL,
    // not just the sim (openAir is exactly 1 anywhere but inside).
    const openAir = 1 - this.roomVeil.frac() * VIS_CFG.roomVeil.dampAtmosphere;
    const localWind = world.mirroredSky === undefined
      ? world.windAt(world.player.pos, world.player.tier) : world.mirroredSky?.wind ?? null;
    const wind = this.windFlow.sample(world.appliedZoneId ?? world.zone.id, world.time, localWind);
    const f = this.smoothWeather(world);
    if (f) {
      const wi = f.intensity * openAir;
      const wc = WEATHER_DEFS[f.kind].color;
      // THE ANCHORED SKY (vis/weatherFx.ts): the wash is the front's own
      // projected field — dense at the storm's heart, thinning to its rim,
      // FIXED IN THE WORLD as the camera pans — and it still matches the
      // engine's node sample at the zone's node by construction
      // (skyRawIntensity). The geo-less fallback keeps the flat fill.
      let sky: SkyFieldView | null = null;
      if (f.geo) {
        const s = this.toScreen(f.geo);
        sky = {
          fx: s.x, fy: s.y, r: f.geo.r * this.zoom,
          rawI: skyRawIntensity(wi, f.geo),
          ox: this.cam.x * this.zoom, oy: this.cam.y * this.zoom,
        };
      }
      if (sky) {
        drawSkyField(ctx, sky, wc, (0.05 + 0.12 * sky.rawI) * openAir);
      } else {
        const [r, g, b] = hexToRgb(wc);
        ctx.fillStyle = `rgba(${r},${g},${b},${((0.05 + 0.12 * wi) * openAir).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
      // The front's PARTICLES — rain streaks, ash, fog banks (vis/weatherFx.ts),
      // counter-riding the camera through the same sky view.
      if (!VIS_ABLATE.has('weatherfx')) drawWeatherFx(ctx, f.kind, wi, w, h, world.time, wind, sky ?? undefined);
    }
    // EVENT ZONE WASH (world/zoneWash.ts): ground HELD by something — a
    // haunting's pale cold — colours the whole air of the zone. Smoothed
    // like the weather, so a settle / lift / zone hop seeps rather than pops.
    const zw = this.smoothZoneWash(world);
    if (zw) {
      const [zr, zg, zb] = hexToRgb(zw.color);
      ctx.fillStyle = `rgba(${zr},${zg},${zb},${zw.alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    // The zone's STANDING ambience — underwater caustics + bubble splays,
    // desert heat haze — declared on the theme (vis/ambientFx.ts). The camera
    // rides along for the world-anchored kinds (overclouds' parallax) MINUS
    // the continuous-eye bank (World.ambientCamShift): an in-zone teleport
    // (the Mu globe's wrap) never jolts the parallax strata.
    if (world.seamlessSurfaceActive && world.seamless) {
      const vwWorld = w / this.zoom, vhWorld = h / this.zoom;
      const vL = this.cam.x - shakeX, vT = this.cam.y - shakeY;
      const groundAt = (x: number, y: number): boolean =>
        (!world.walk || world.walk.isWalkable(x, y)) && world.roofedStructureAt({ x, y }) === null;
      const hero = world.player.pos;
      const seatWeights = new Map<string, number>();
      let weightSum = 0;
      for (const rt of world.seamless.mounted.values()) {
        if (!rt.def.theme.ambientFx?.length) continue;
        const s = rt.seat;
        const dx = hero.x < s.originPx.x ? s.originPx.x - hero.x : hero.x > s.originPx.x + s.w ? hero.x - (s.originPx.x + s.w) : 0;
        const dy = hero.y < s.originPx.y ? s.originPx.y - hero.y : hero.y > s.originPx.y + s.h ? hero.y - (s.originPx.y + s.h) : 0;
        const raw = clamp(1 - Math.hypot(dx, dy) / 420, 0, 1);
        const sw = raw * raw * (3 - 2 * raw);
        if (sw > 0.01) {
          seatWeights.set(rt.zoneId, sw);
          weightSum += sw;
        }
      }
      const normDenom = Math.max(1, weightSum);
      const screenWideAccum = new Map<string, { fx: AmbientFxSpec; weight: number; seed: number; bounds: { x: number; y: number; w: number; h: number }; originX: number; originY: number }>();
      for (const rt of world.seamless.mounted.values()) {
        const fxList = rt.def.theme.ambientFx;
        if (!fxList?.length) continue;
        const s = rt.seat;
        if (s.originPx.x + s.w < vL - 320 || s.originPx.x > vL + vwWorld + 320
          || s.originPx.y + s.h < vT - 320 || s.originPx.y > vT + vhWorld + 320) continue;
        // Expand bounds into transitional passes so desert sand drift, dust devils,
        // tumbleweeds, and heat haze don't slice off along a hard rectangle at `originPx`.
        const pad = 260;
        const bounds = { x: s.originPx.x - pad, y: s.originPx.y - pad, w: s.w + pad * 2, h: s.h + pad * 2 };
        const screenWeight = (seatWeights.get(rt.zoneId) ?? 0) / normDenom;
        for (const fx of fxList) {
          const isScreenWide = fx.kind === 'overclouds' || fx.kind === 'caustics' || fx.kind === 'bubbles';
          if (isScreenWide) {
            if (screenWeight <= 0.015) continue;
            const gKey = `${fx.kind}|${fx.color ?? ''}`;
            const cur = screenWideAccum.get(gKey);
            if (cur) cur.weight += screenWeight * (fx.intensity ?? 1);
            else screenWideAccum.set(gKey, {
              fx, weight: screenWeight * (fx.intensity ?? 1),
              seed: rt.seed, bounds, originX: s.originPx.x, originY: s.originPx.y,
            });
            continue;
          }
          const isWorldAnchored = fx.kind === 'sandDrift'
            || fx.kind === 'tumbleweeds'
            || (fx.kind === 'heatHaze' && fx.anchor === 'world');
          if (!isWorldAnchored && screenWeight <= 0.015) continue;
          const effFx = isWorldAnchored
            ? fx
            : { ...fx, intensity: (fx.intensity ?? 1) * screenWeight };
          drawAmbientFx(ctx, effFx, w, h, world.time,
            this.cam.x - world.ambientCamShift.x, this.cam.y - world.ambientCamShift.y,
            { x: vL, y: vT, w, h, zoom: this.zoom, wind, seed: rt.seed, bounds, originX: s.originPx.x, originY: s.originPx.y, groundAt });
        }
      }
      for (const g of screenWideAccum.values()) {
        drawAmbientFx(ctx, { ...g.fx, intensity: clamp(g.weight, 0, 1) }, w, h, world.time,
          this.cam.x - world.ambientCamShift.x, this.cam.y - world.ambientCamShift.y,
          { x: vL, y: vT, w, h, zoom: this.zoom, wind, seed: g.seed, bounds: g.bounds, originX: g.originX, originY: g.originY, groundAt });
      }
    } else {
      for (const fx of world.zone.theme.ambientFx ?? []) {
        drawAmbientFx(ctx, fx, w, h, world.time,
          this.cam.x - world.ambientCamShift.x, this.cam.y - world.ambientCamShift.y,
          { x: this.cam.x - shakeX, y: this.cam.y - shakeY, w, h, zoom: this.zoom, wind,
            seed: world.zone.seed ?? 0, bounds: world.arena.boundless ? undefined : world.arenaHull,
            groundAt: (x, y) => (!world.walk || world.walk.isWalkable(x, y))
              && world.roofedStructureAt({ x, y }) === null });
      }
    }
    drawWindLines(ctx, wind, w, h, world.time, this.cam.x * this.zoom, this.cam.y * this.zoom, openAir);
    // ARENA WASH: a boss fight recolours the room per phase (intensity is capped at
    // the source so the climax stays readable — drama without blinding the player).
    if (world.arenaWash && world.arenaWash.intensity > 0) {
      const [r, g, b] = hexToRgb(world.arenaWash.color);
      ctx.fillStyle = `rgba(${r},${g},${b},${world.arenaWash.intensity.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    // MYCELIA: a sickly spore haze when the player stands in a spore-laced zone (thicker
    // with density) + a denser edge vignette + drifting spore motes — eased smoothly across
    // seamless borders so stepping across a bloom seam never snaps full-screen green haze.
    const spore = world.sim.myceliaField?.sporeOn(world.zone.id);
    const targetSporeD = spore ? Math.min(1, spore.density) : 0;
    if (spore) this.smoothSporeColor = spore.color;
    this.smoothSporeDensity = snapAtmos
      ? targetSporeD
      : this.smoothSporeDensity + (targetSporeD - this.smoothSporeDensity) * (1 - Math.exp(-atmosDt * 2.6));
    if (this.smoothSporeDensity > 0.01) {
      const d = this.smoothSporeDensity;
      const sporeFade = clamp(d / Math.max(0.08, targetSporeD || 0.25), 0, 1);
      const [sr, sg, sb] = hexToRgb(this.smoothSporeColor);
      ctx.fillStyle = `rgba(${sr},${sg},${sb},${((0.04 + 0.10 * d) * sporeFade).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      drawEdgeOverlay(ctx, w, h, {
        key: `spore|${this.smoothSporeColor}`, innerFrac: 0.32, outerFrac: 1.2,
        stops: [[0, `rgba(${Math.round(sr * 0.6)},${Math.round(sg * 0.7)},${Math.round(sb * 0.6)},0)`],
          [1, `rgba(${Math.round(sr * 0.6)},${Math.round(sg * 0.7)},${Math.round(sb * 0.6)},1)`]],
      }, (0.10 + 0.18 * d) * sporeFade);
      this.drawSporeMotes(w, h, world.time, d, this.smoothSporeColor);
    }
  }

  /** Drifting spore motes rising up the screen (thicker with spore density). */
  private drawSporeMotes(w: number, h: number, t: number, density: number, color: string): void {
    const { ctx } = this;
    const n = Math.round(6 + 16 * density);
    const [mr, mg, mb] = hexToRgb(color);
    ctx.fillStyle = `rgba(${Math.min(255, mr + 70)},${Math.min(255, mg + 60)},${Math.min(255, mb + 70)},0.9)`;
    for (let i = 0; i < n; i++) {
      const sx = ((i * 89 + Math.sin(t * 0.5 + i * 1.3) * 50) % w + w) % w;
      const sy = (((-t * 26 + i * 71) % (h + 40)) + (h + 40)) % (h + 40) - 20; // negative t → rises
      const r = 1.4 + 1.3 * ((i % 3) / 2);
      ctx.globalAlpha = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.6 + i));
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ world

  private drawFloor(world: World): void {
    const { ctx } = this;
    const { w, h } = world.arena;
    const theme = world.zone.theme;
    const vw = this.canvas.width / this.zoom, vh = this.canvas.height / this.zoom;
    // BOUNDLESS (the Descent & Seamless Overworld): no edges — stream baked chunks
    // around the camera forever, and draw NO border.
    if (world.arena.boundless) {
      this.understory.draw(ctx, world, this.cam.x, this.cam.y, vw, vh, world.time);
      this.ground.draw(ctx, world, this.cam.x, this.cam.y, vw, vh);
      this.drawSnowCover(world, vw, vh);
      this.drawAnimatedRegions(world);
      return;
    }
    const ell = world.arena.shape === 'ellipse';
    // THE COMPOSITE BOUND: the floor pass works the ACTIVE union — clip to
    // its hull (the base box exactly until an annex opens), mask back to the
    // void outside the union at the end.
    const pcs = activePieces(world.arena);
    const hullW = world.arenaHull.w, hullH = world.arenaHull.h;
    ctx.save();
    // Clip RECT only: a persistent curved clip forces every chunk blit and
    // cell fill under it onto a slow raster path (isles are always ellipses
    // and paid for it every frame). Elliptical zones draw unclipped and mask
    // the outside ONCE at the end of the pass instead.
    ctx.beginPath();
    ctx.rect(0, 0, hullW, hullH);
    ctx.clip();
    // THE UNDERSTORY (vis/understory.ts): the world far BELOW, drawn first so
    // it shows only through the ground chunks' punched `window` cells — the
    // land a cloud shelf hangs over, or the endless cloud sea. Zones with
    // neither pay a single early-out.
    this.understory.draw(ctx, world, this.cam.x, this.cam.y, vw, vh, world.time);
    // The floor itself: baked noise-mottled chunks (vis/ground.ts) — texture,
    // speckle, wall bevels and contact AO all land in one drawImage per chunk.
    this.ground.draw(ctx, world, this.cam.x, this.cam.y, vw, vh);
    this.drawSnowCover(world, vw, vh);
    this.drawAnimatedRegions(world);
    // Soft edge vignette — the world settles into its bounds instead of
    // ending on a hairline.
    const D = 90;
    if (ell) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(1, h / w);
      const R = w / 2;
      const g = ctx.createRadialGradient(0, 0, Math.max(1, R - D), 0, 0, R);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.38)');
      ctx.fillStyle = g;
      ctx.fillRect(-R, -R * (w / h), R * 2, (R * (w / h)) * 2);
      ctx.restore();
    } else {
      const cx0 = this.cam.x, cy0 = this.cam.y, cx1 = cx0 + vw, cy1 = cy0 + vh;
      const drawEdge = (rx: number, ry: number, rw: number, rh: number,
        gx0: number, gy0: number, gx1: number, gy1: number): void => {
        if (rx + rw <= cx0 || rx >= cx1 || ry + rh <= cy0 || ry >= cy1) return;
        const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
        g.addColorStop(0, 'rgba(0,0,0,0.32)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(rx, ry, rw, rh);
      };
      drawEdge(0, 0, w, D, 0, 0, 0, D);          // top
      drawEdge(0, h - D, w, D, 0, h, 0, h - D);  // bottom
      drawEdge(0, 0, D, h, 0, 0, D, 0);          // left
      drawEdge(w - D, 0, D, h, w, 0, w - D, 0);  // right
    }
    // ELLIPSE zones: mask everything outside the oval back to the void
    // color — one even-odd fill instead of a whole-pass curved clip.
    if (!pcs.length) {
      if (ell) {
        ctx.fillStyle = voidBaseOf(theme);
        ctx.beginPath();
        ctx.rect(-8, -8, w + 16, h + 16);
        ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fill('evenodd');
      }
    } else {
      // THE UNION MASK (composite bound): void ink over hull-minus-union.
      // One even-odd fill cannot union OVERLAPPING silhouettes (a seam
      // crossed twice reads even = outside), so each piece contributes an
      // outside-clip and the clips INTERSECT: outside(base) ∩ outside(A) ∩
      // outside(B) = outside(base ∪ A ∪ B). Rect bases join the mask here
      // too — their old whole-pass clip stopped at the base box; the hull
      // clip above no longer does.
      ctx.save();
      const outsideOf = (trace: () => void): void => {
        ctx.beginPath();
        ctx.rect(-8, -8, hullW + 16, hullH + 16);
        trace();
        ctx.clip('evenodd');
      };
      outsideOf(() => {
        if (ell) ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        else ctx.rect(0, 0, w, h);
      });
      for (const pc of pcs) {
        outsideOf(() => {
          if ((pc.shape ?? 'rect') === 'ellipse') {
            ctx.ellipse(pc.x + pc.w / 2, pc.y + pc.h / 2, pc.w / 2, pc.h / 2, 0, 0, Math.PI * 2);
          } else {
            ctx.rect(pc.x, pc.y, pc.w, pc.h);
          }
        });
      }
      ctx.fillStyle = voidBaseOf(theme);
      ctx.fillRect(-8, -8, hullW + 16, hullH + 16);
      ctx.restore();
    }
    ctx.restore();
    // THE VOID FRAME (vis/voidFrame.ts): everything past the rim — the
    // falling-away skirt, the lip strokes, the drifting motes in the dark.
    // Under the hero-locked camera the abyss is on screen whenever the hero
    // presses the world's edge; the classic frame meets it at the ±overshoot
    // and around letterboxed interiors.
    drawVoidFrame(ctx, world, this.cam.x, this.cam.y, vw, vh, world.time);
  }

  /** SNOW COVER wash (World.snowCover): drifted white laid over the floor,
   *  deeper in the noise-hollows so a half-melted fall reads patchy, near
   *  solid at a full blanket. BAKED per floor-chunk tile at a QUANTIZED
   *  cover level: the old path ran ~3k valueNoise + fillRect over the whole
   *  viewport EVERY frame — a permanent tax in frozen biomes, where
   *  frozenBaseline pins cover on forever. Cover moves slowly, so a bucket
   *  flip re-bakes a visible tile every few seconds at worst; steady state
   *  is a handful of drawImages. */
  private snowChunks = new Map<number, { img: HTMLCanvasElement | null; cover: number }>();
  private snowZoneRef: unknown = null;
  private snowSeamlessEpoch = -1;
  private snowDryFrames = 0;
  private wxPlaneZ = 0;
  private hudLineMemoKey = '';
  private hudLineMemoVal = '';
  private readonly snowCoarseBuf = new Float64Array(25);
  private readonly seenSeamsScratch = new Set<string>();
  private crownBakeBudget = { coldLeft: 0, samplesMinted: 0 };
  private damageRowsOut: DamageTextPopup[] = [];
  private damageRowsPool: DamageTextPopup[] = [];

  private clearSnowChunks(forceRelease = false): void {
    if (!this.snowChunks.size) return;
    for (const e of this.snowChunks.values()) {
      if (e.img) {
        if (forceRelease) releaseCanvas(e.img);
        else releaseTileCanvas(e.img);
      }
    }
    this.snowChunks.clear();
  }

  private drawSnowCover(world: World, vw: number, vh: number): void {
    if (VIS_ABLATE.has('snowwash')) return; // perf forensics (visConfig)
    if (skyOf(world.zone) === 'sheltered'
      || (world.seamlessSurfaceActive && world.seamless && world.seamless.activeZ !== 0)
      || (world.hasClientSeamlessSurface && world.clientPlaneZ !== 0)) {
      while (this.snowChunks.size > 16) {
        const k = this.snowChunks.keys().next().value as number;
        const e = this.snowChunks.get(k);
        this.snowChunks.delete(k);
        if (e?.img) releaseTileCanvas(e.img);
      }
      return;
    }
    const cover = world.snowCover;
    let hasFrozenNeighbor = false;
    const seamlessSnow = (world.seamlessSurfaceActive && !!world.seamless) || world.hasClientSeamlessSurface;
    if (world.seamlessSurfaceActive && world.seamless) {
      const snowPad = 620;
      const vx0 = this.cam.x - snowPad, vy0 = this.cam.y - snowPad;
      const vx1 = this.cam.x + vw + snowPad, vy1 = this.cam.y + vh + snowPad;
      for (const rt of world.seamless.mounted.values()) {
        if ((rt.def.theme.heat ?? 0.5) <= 0.18 || rt.snowCover > 0.02 || !!world.sim.deepwinterField?.frostOn(rt.zoneId)) {
          const s = rt.seat;
          const ox = s.originPx.x, oy = s.originPx.y;
          if (ox <= vx1 && ox + s.w >= vx0 && oy <= vy1 && oy + s.h >= vy0) {
            hasFrozenNeighbor = true;
            break;
          }
        }
      }
    } else if (world.hasClientSeamlessSurface && world.clientSeamlessAtlas) {
      const snowPad = 620;
      const vx0 = this.cam.x - snowPad, vy0 = this.cam.y - snowPad;
      const vx1 = this.cam.x + vw + snowPad, vy1 = this.cam.y + vh + snowPad;
      for (const s of world.clientSeamlessAtlas.seats.values()) {
        const heat = world.clientSeamlessZones[s.zoneId]?.theme.heat ?? 0.5;
        if (heat <= 0.18) {
          const ox = s.originPx.x, oy = s.originPx.y;
          if (ox <= vx1 && ox + s.w >= vx0 && oy <= vy1 && oy + s.h >= vy0) {
            hasFrozenNeighbor = true;
            break;
          }
        }
      }
    }
    const token = world.groundCacheToken ?? world.zone;
    const snowEpoch = world.seamlessSurfaceActive && world.seamless
      ? world.seamless.surfaceEpoch
      : (world.hasClientSeamlessSurface ? (world.clientSurfaceEpoch ?? -1) : -1);
    if (this.snowZoneRef !== token) {
      this.snowZoneRef = token;
      if (!(snowEpoch >= 0 && snowEpoch === this.snowSeamlessEpoch)) {
        this.clearSnowChunks();
      }
      this.snowSeamlessEpoch = snowEpoch;
    }
    if (cover <= 0.02 && !hasFrozenNeighbor) {
      if (!seamlessSnow || ++this.snowDryFrames > 180) {
        this.clearSnowChunks();
        this.snowDryFrames = 0;
      }
      return;
    }
    this.snowDryFrames = 0;
    const SNOW_MAX_CHUNKS = Math.min(48, VIS_CFG.ground.maxChunks);
    const baseEffectiveCover = hasFrozenNeighbor ? Math.max(cover, SNOW_CFG.frozenBaseline) : cover;
    const { ctx } = this;
    const C = VIS_CFG.ground.chunk; // ride the floor-chunk grid
    const x0 = Math.floor(this.cam.x / C), x1 = Math.floor((this.cam.x + vw) / C);
    const y0 = Math.floor(this.cam.y / C), y1 = Math.floor((this.cam.y + vh) / C);
    const maxSnowChunks = Math.max(
      SNOW_MAX_CHUNKS,
      Math.max(1, x1 - x0 + 3) * Math.max(1, y1 - y0 + 3),
    );
    const lruThreshold = Math.floor(maxSnowChunks * 0.75);
    let rebakes = 0;
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const snowChunkKey = (cx + 16384) * 32768 + (cy + 16384);
        const chunkCover = seamlessSnow
          ? Math.max(baseEffectiveCover, world.seamlessSnowCoverAt(cx * C + C * 0.5, cy * C + C * 0.5))
          : baseEffectiveCover;
        let e = this.snowChunks.get(snowChunkKey);
        const canBakeNow = rebakes < 4 && (rebakes === 0 || frameBakeBudgetLeft());
        if (!e || (Math.abs(e.cover - chunkCover) > 0.06 && canBakeNow)) {
          if (!e && !canBakeNow) {
            if (chunkCover > 0.02) {
              const prevA = ctx.globalAlpha;
              ctx.globalAlpha = prevA * Math.min(1, chunkCover * SNOW_CFG.washAlpha * 0.65);
              ctx.fillStyle = '#eaf2f7';
              ctx.fillRect(cx * C, cy * C, C, C);
              ctx.globalAlpha = prevA;
            }
            continue;
          }
          rebakes++;
          const bt0 = performance.now();
          const nextImg = this.bakeSnowChunk(cx * C, cy * C, C, chunkCover, world, e?.img ?? undefined);
          if (e?.img && e.img !== nextImg) releaseTileCanvas(e.img);
          if (e) {
            e.img = nextImg;
            e.cover = chunkCover;
          } else {
            e = { img: nextImg, cover: chunkCover };
            this.snowChunks.set(snowChunkKey, e);
          }
          noteFrameBakeMs(performance.now() - bt0);
          while (this.snowChunks.size > maxSnowChunks) {
            const oldest = this.snowChunks.keys().next().value;
            if (oldest === undefined) break;
            const old = this.snowChunks.get(oldest);
            if (old?.img) releaseTileCanvas(old.img);
            this.snowChunks.delete(oldest);
          }
        } else if (this.snowChunks.size > lruThreshold) {
          this.snowChunks.delete(snowChunkKey); // lazy LRU touch near cap
          this.snowChunks.set(snowChunkKey, e);
        }
        if (e.img) ctx.drawImage(e.img, cx * C, cy * C);
      }
    }
  }

  /** One snow-wash tile: the per-cell noise loop the old per-frame path ran,
   *  run ONCE per (tile, cover bucket). Cells snap to the GLOBAL wash grid
   *  (not the tile origin) so a cell straddling a tile seam paints the same
   *  noise on both sides — no seam lines. Returns null when completely dry. */
  private bakeSnowChunk(ox: number, oy: number, C: number, cover: number, world?: World, reuse?: HTMLCanvasElement): HTMLCanvasElement | null {
    const cell = SNOW_CFG.washCell;
    const seamless = !!(world && world.seamlessSurfaceActive);
    const gx0 = Math.floor(ox / cell) * cell, gy0 = Math.floor(oy / cell) * cell;
    let c: HTMLCanvasElement | null = null;
    let g: CanvasRenderingContext2D | null = null;
    const coarse = this.snowCoarseBuf;
    const S_GRID = 4;
    const S_VERTS = S_GRID + 1;
    const sStep = C / S_GRID;
    const invSStep = S_GRID / C;
    if (seamless) {
      let maxSample = 0;
      for (let iy = 0; iy < S_VERTS; iy++) {
        const sy = oy + iy * sStep;
        for (let ix = 0; ix < S_VERTS; ix++) {
          const sx = ox + ix * sStep;
          const regionSnow = world!.seamlessSnowCoverAt(sx, sy);
          const sample = world!.seamlessThemeAt(sx, sy, true);
          let lc = regionSnow;
          if (sample) {
            const h0 = sample.primary.heat ?? 0.5;
            const h1 = sample.secondary ? (sample.secondary.heat ?? 0.5) : h0;
            const heat = h0 + (h1 - h0) * sample.mix;
            const frozenFloor = heat <= 0.18
              ? SNOW_CFG.frozenBaseline * clamp((0.18 - heat) / 0.13, 0, 1)
              : 0;
            const meltScale = heat > 0.35 ? clamp(1 - (heat - 0.35) * 2.2, 0, 1) : 1;
            lc = Math.max(frozenFloor, regionSnow * meltScale);
          }
          coarse[iy * S_VERTS + ix] = lc;
          if (lc > maxSample) maxSample = lc;
        }
      }
      if (maxSample <= 0.02) return null;
    }
    for (let wy = gy0; wy < oy + C; wy += cell) {
      for (let wx = gx0; wx < ox + C; wx += cell) {
        let localCover = cover;
        if (seamless) {
          const fx = clamp((wx + cell * 0.5 - ox) * invSStep, 0, S_GRID);
          const fy = clamp((wy + cell * 0.5 - oy) * invSStep, 0, S_GRID);
          const ix0 = Math.min(S_GRID - 1, fx | 0);
          const iy0 = Math.min(S_GRID - 1, fy | 0);
          const tx = fx - ix0, ty = fy - iy0;
          const o00 = iy0 * S_VERTS + ix0;
          localCover = coarse[o00] * (1 - tx) * (1 - ty)
            + coarse[o00 + 1] * tx * (1 - ty)
            + coarse[o00 + S_VERTS] * (1 - tx) * ty
            + coarse[o00 + S_VERTS + 1] * tx * ty;
          if (localCover <= 0.02) continue;
        }
        // Broad features (~200u) — DRIFTS, not a checkerboard of cells.
        const n = valueNoise(wx * 0.005, wy * 0.005, 77);
        // Snow settles into the low noise first; a full cover whites out all.
        const depth = clamp(localCover * 1.25 - n * 0.55, 0, 1);
        if (depth <= 0.03) continue;
        if (!g) {
          VIS_TELEMETRY.snowBakes++;
          c = reuse ?? acquireTileCanvas(C);
          if (c.width !== C || c.height !== C) { c.width = C; c.height = C; }
          g = c.getContext('2d')!;
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.globalAlpha = 1;
          g.globalCompositeOperation = 'source-over';
          if (reuse) g.clearRect(0, 0, C, C);
          g.fillStyle = '#eaf2f7';
        }
        g.globalAlpha = depth * SNOW_CFG.washAlpha;
        g.fillRect(wx - ox, wy - oy, cell + 0.5, cell + 0.5);
      }
    }
    return c;
  }

  private animRegionChunks = new WeakMap<CellWalkField, Map<number, {
    v: number;
    cells: AnimatedRegionCell[];
  }>>();

  private getAnimRegionChunk(wf: CellWalkField, chx: number, chy: number): readonly AnimatedRegionCell[] {
    let byWf = this.animRegionChunks.get(wf);
    if (!byWf) { byWf = new Map(); this.animRegionChunks.set(wf, byWf); }
    const ck = (chx + 4096) * 8192 + (chy + 4096);
    const CHUNK = 16;
    const cell = wf.cell;
    const span = CHUNK * cell;
    const cur = byWf.get(ck);
    if (cur) {
      if (cur.v === wf.version) return cur.cells;
      if (!cellWalkRectDirtySince(wf, cur.v, chx * span, chy * span, (chx + 1) * span, (chy + 1) * span)) {
        cur.v = wf.version;
        return cur.cells;
      }
    }
    const gx0 = wf.cols !== undefined ? Math.max(0, chx * CHUNK) : chx * CHUNK;
    const gy0 = wf.rows !== undefined ? Math.max(0, chy * CHUNK) : chy * CHUNK;
    const gx1 = wf.cols !== undefined ? Math.min(wf.cols, (chx + 1) * CHUNK) : (chx + 1) * CHUNK;
    const gy1 = wf.rows !== undefined ? Math.min(wf.rows, (chy + 1) * CHUNK) : (chy + 1) * CHUNK;
    const cells: AnimatedRegionCell[] = [];
    for (let cy = gy0; cy < gy1; cy++) {
      for (let cx = gx0; cx < gx1; cx++) {
        const id = wf.regionAt((cx + 0.5) * cell, (cy + 0.5) * cell);
        if (id === 'ground') continue;
        const vis = regionKind(id)?.visual;
        if (vis?.animate) {
          const shore = vis.animate === 'whitecaps' ? shoreMask(wf,cx,cy) : 0;
          cells.push({cx,cy,vis,shore});
        }
      }
    }
    byWf.set(ck, { v: wf.version, cells });
    while (byWf.size > 128) byWf.delete(byWf.keys().next().value!);
    return cells;
  }

  /** ANIMATED region visuals (flesh throb, water drift) — the only per-frame
   *  cell painting left. Every STATIC cell (walls, still visuals, bevels,
   *  contact AO) bakes into the ground chunks; see vis/ground.ts. */
  private drawAnimatedRegions(world: World): void {
    if (VIS_ABLATE.has('animregions')) return; // perf forensics (visConfig)
    const wf = world.walk;
    if (!isCellWalkField(wf)) return;
    const { ctx } = this;
    const tMs = world.time * 1000;
    const vw = this.canvas.width / this.zoom, vh = this.canvas.height / this.zoom;
    const cell = wf.cell;
    const c0 = wf.cols !== undefined ? Math.max(0, Math.floor(this.cam.x / cell)) : Math.floor(this.cam.x / cell);
    const c1 = wf.cols !== undefined ? Math.min(wf.cols, Math.ceil((this.cam.x + vw) / cell)) : Math.ceil((this.cam.x + vw) / cell);
    const r0 = wf.rows !== undefined ? Math.max(0, Math.floor(this.cam.y / cell)) : Math.floor(this.cam.y / cell);
    const r1 = wf.rows !== undefined ? Math.min(wf.rows, Math.ceil((this.cam.y + vh) / cell)) : Math.ceil((this.cam.y + vh) / cell);
    if (c1 <= c0 || r1 <= r0) return;
    let soulsFill: string | null = null;
    let broilSeen = false;
    const CHUNK = 16;
    const chx0 = Math.floor(c0 / CHUNK), chx1 = Math.floor((c1 - 1) / CHUNK);
    const chy0 = Math.floor(r0 / CHUNK), chy1 = Math.floor((r1 - 1) / CHUNK);
    for (let chy = chy0; chy <= chy1; chy++) {
      for (let chx = chx0; chx <= chx1; chx++) {
        const list = this.getAnimRegionChunk(wf, chx, chy);
        for (let i = 0; i < list.length; i++) {
          const entry = list[i];
          const cx = entry.cx, cy = entry.cy;
          if (cx < c0 || cx >= c1 || cy < r0 || cy >= r1) continue;
          const vis = entry.vis;
          let alpha = vis.alpha ?? 1;
          if (vis.animate === 'pulse') alpha *= 0.6 + 0.4 * Math.sin(tMs / 650 + cx * 0.3 + cy * 0.3);
          else if (vis.animate === 'whitecaps') alpha *= .92 + .08 * Math.sin(world.time + cx*.21 + cy*.13);
          else if (vis.animate === 'drift') alpha *= 0.8 + 0.2 * Math.sin(tMs / 900 + cx * 0.2);
          else if (vis.animate === 'broil') {
            alpha *= 0.82 + 0.18 * Math.sin(tMs / 1400 + cx * 0.13 + cy * 0.09);
            broilSeen = true;
          } else if (vis.animate === 'shimmer') alpha *= 0.55 + 0.45 * Math.sin(tMs / 480 + (cx * 7 + cy * 13) * 0.53);
          else if (vis.animate === 'prism') alpha *= 0.72 + 0.28 * Math.sin(tMs / 700 + (cx * 5 + cy * 9) * 0.41);
          else if (vis.animate === 'souls') {
            alpha *= 0.9 + 0.1 * Math.sin(tMs / 2400 + cx * 0.11 + cy * 0.07);
            soulsFill = vis.fill;
          }
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.fillStyle = vis.animate === 'prism'
            ? `hsl(${(tMs / 24 + (cx * 11 + cy * 17) * 6) % 360} 78% 68%)`
            : vis.fill;
          ctx.fillRect(cx * cell, cy * cell, cell + 0.6, cell + 0.6);
          if (vis.animate === 'whitecaps') drawWaterCell(ctx,cx,cy,cell,entry.shore,world.time);
        }
      }
    }
    ctx.globalAlpha = 1;
    if (soulsFill) this.drawSoulsUnderSurface(wf, world.time);
    // THE LAKE'S PERMANENT BROIL (vis/lakeLayer.ts): roil seats read off the
    // same grid cells the wash just painted and movement refuses.
    if (broilSeen && !VIS_ABLATE.has('lakebroil')) drawLakeBroil(ctx, wf, world.time, this.cam.x, this.cam.y, vw, vh);
  }

  /** THE UNDER-SURFACE (animate:'souls' — the River of Souls' living deep):
   *  pale FIGURES adrift beneath the water — a face surfacing toward the
   *  light, a reaching hand, a long soul-streak riding the current — each
   *  seeded on a world-anchored lattice (no state, no churn: a figure lives
   *  where its hash says, breathes on its own slow clock, and fades back
   *  under). View-culled; a handful of path draws per frame. */
  private drawSoulsUnderSurface(wf: CellWalkField, t: number): void {
    const { ctx } = this;
    const vw = this.canvas.width / this.zoom, vh = this.canvas.height / this.zoom;
    const STEP = 150; // lattice pitch, world units
    const gx0 = Math.floor(this.cam.x / STEP) - 1, gx1 = Math.ceil((this.cam.x + vw) / STEP) + 1;
    const gy0 = Math.floor(this.cam.y / STEP) - 1, gy1 = Math.ceil((this.cam.y + vh) / STEP) + 1;
    const hash = (a: number, b: number): number => {
      let h = (a * 374761393 + b * 668265263) ^ 0x5f356495;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff;
    };
    ctx.save();
    ctx.lineCap = 'round';
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const h0 = hash(gx, gy);
        if (h0 > 0.34) continue; // most lattice points hold no soul tonight
        const x = (gx + 0.2 + hash(gx, gy + 7) * 0.6) * STEP + Math.sin(t * 0.21 + h0 * 9) * 26;
        const y = (gy + 0.2 + hash(gx + 7, gy) * 0.6) * STEP + Math.cos(t * 0.17 + h0 * 7) * 18;
        if (wf.regionAt(x, y) !== 'soul_water') continue; // souls live in the water alone
        // The lifecycle: each figure rises and sinks on its own slow clock.
        const phase = (t / (14 + h0 * 16) + h0 * 3) % 1;
        const breath = Math.sin(phase * Math.PI);
        if (breath <= 0.05) continue;
        const kind = hash(gx + 13, gy + 3);
        const s = 10 + hash(gx + 3, gy + 13) * 14; // figure scale
        if (kind < 0.45) {
          // A FACE surfacing toward the light: a pale oval, two dark hollows,
          // an open mouth — gone again before it quite arrives.
          const a = 0.1 * breath;
          ctx.fillStyle = `rgba(216, 240, 252, ${a})`;
          ctx.beginPath(); ctx.ellipse(x, y, s * 0.8, s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(10, 24, 34, ${a * 1.6})`;
          ctx.beginPath(); ctx.ellipse(x - s * 0.3, y - s * 0.24, s * 0.14, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(x + s * 0.3, y - s * 0.24, s * 0.14, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(x, y + s * 0.4, s * 0.18, s * 0.28, 0, 0, Math.PI * 2); ctx.fill();
        } else if (kind < 0.72) {
          // A REACHING HAND: a palm and four trailing fingers, grasping up.
          const a = 0.09 * breath;
          const ang = hash(gx + 5, gy + 5) * Math.PI * 2 + Math.sin(t * 0.3 + h0 * 5) * 0.2;
          ctx.strokeStyle = `rgba(216, 240, 252, ${a})`;
          ctx.fillStyle = `rgba(216, 240, 252, ${a})`;
          ctx.save();
          ctx.translate(x, y); ctx.rotate(ang);
          ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = Math.max(1.4, s * 0.16);
          for (let f = 0; f < 4; f++) {
            const fa = -0.5 + f * 0.33;
            ctx.beginPath();
            ctx.moveTo(Math.sin(fa) * s * 0.3, -s * 0.4);
            ctx.quadraticCurveTo(Math.sin(fa) * s * 0.7, -s * 0.95, Math.sin(fa) * s * (0.8 + 0.1 * Math.sin(t * 1.1 + f)), -s * (1.2 + 0.12 * Math.sin(t * 0.9 + f * 2)));
            ctx.stroke();
          }
          ctx.restore();
        } else {
          // A SOUL-STREAK riding the current: a long pale sinew slipping
          // east with the flow, head brighter than tail.
          const a = 0.08 * breath;
          const drift = (t * 22 + h0 * 400) % 120 - 60;
          ctx.strokeStyle = `rgba(191, 232, 255, ${a})`;
          ctx.lineWidth = Math.max(1.5, s * 0.2);
          ctx.beginPath();
          ctx.moveTo(x + drift - s * 3, y + Math.sin(t * 0.8 + h0 * 6) * 5);
          ctx.quadraticCurveTo(x + drift - s, y - s * 0.5, x + drift + s * 1.6, y);
          ctx.stroke();
          ctx.fillStyle = `rgba(216, 244, 255, ${a * 1.7})`;
          ctx.beginPath(); ctx.arc(x + drift + s * 1.6, y, s * 0.22, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  /** Per-frame VIEW CULL over the zone's doodads, grouped by kind. The ground
   *  pass used to run ~40 full-list filter passes and build blob paths for
   *  every disc in the ZONE — a landmark that pours a liquid (a caldera's
   *  lava pool is one disc per grid cell, hundreds of them) paid that cost
   *  every frame for geometry nowhere near the screen. Pad covers crown/rim
   *  overdraw beyond a doodad's radius (canopy crowns, vent rims, blob grow). */
  private culled = new Map<string, Doodad[]>();
  private culledBuckets = new Map<string, Doodad[]>();
  private culledAll: Doodad[] = [];
  private doodadBlockArr: readonly Doodad[] | null = null;
  private doodadBlockLen = -1;
  private doodadBlockRev = -1;
  private doodadBlockCount = 0;
  private doodadBlockBounds = new Float64Array(0);
  private themeBucketPool = new Map<object, Doodad[]>();
  private themeBucketActive: object[] = [];
  private solidRoofRects: { x: number; y: number; w: number; h: number }[] = [];
  private lastOverlayDisplay: string | null = null;
  private visActors: Actor[] = [];
  private viewW = 1600;
  private viewH = 1000;
  private culledTentacles: Doodad[] = [];
  private doodadGroupPool: { kind: string; list: readonly Doodad[]; def: DoodadVisualDef | undefined }[] = [];
  private doodadGroups: { kind: string; list: readonly Doodad[]; def: DoodadVisualDef | undefined }[] = [];
  private doodadShadowGate = { left: 0, minR: 0 };
  private doodadLabelSink?: PaintEnv['labelSink'];
  private doodadEnv?: PaintEnv;
  /** The baked-floor chunk cache (vis/ground.ts). */
  private ground = new GroundRenderer();
  /** The world far below (vis/understory.ts): captured aerials + cloud sea,
   *  drawn under the ground chunks so only `window` cells reveal it. */
  private understory = new UnderstoryLayer();

  /** CRUMBLING CELLS (engine/collapse.ts live state): each arming/crumbling
   *  cloud cell shivers, cracks and darkens toward the drop — drawn live over
   *  the baked floor (void cells themselves re-bake through the walk grid's
   *  own dirty rects). View-culled; ablate pass name 'collapse'. */
  private drawCollapseOverlay(world: World): void {
    const cf = world.collapse;
    if (!cf || !cf.active.size || VIS_ABLATE.has('collapse')) return;
    const CFG = VIS_CFG.collapseFx;
    const { ctx } = this;
    const cell = cf.walk.cell;
    const vw = this.canvas.width / this.zoom, vh = this.canvas.height / this.zoom;
    const x0 = this.cam.x - cell, x1 = this.cam.x + vw + cell;
    const y0 = this.cam.y - cell, y1 = this.cam.y + vh + cell;
    const vapor=regionKind(cf.spec.region)?.collapseMaterial==='vapor';
    for (const i of cf.active) {
      const gx = i % cf.walk.cols, gy = (i / cf.walk.cols) | 0;
      const wx = gx * cell, wy = gy * cell;
      if (wx < x0 || wx > x1 || wy < y0 || wy > y1) continue;
      const frac = cf.crumbleFrac(i);
      const arming = frac < 0;
      const f = arming ? 0 : frac;
      if(vapor){
        ctx.globalAlpha=1;
        vaporTear(ctx,wx+cell*.5,wy+cell*.5,cell*.54,arming ? .03:f,i,(i%7-3)*.22,arming ? .18:.24+.75*f,4);
        continue;
      }
      // The shiver: harder as the cell lets go.
      const t = world.time * (7 + (i % 5));
      const jx = Math.sin(t + i) * CFG.wobble * (0.25 + f);
      const jy = Math.cos(t * 1.3 + i * 2.7) * CFG.wobble * (0.25 + f);
      // Sinking: the cell darkens toward the drop beneath it.
      ctx.globalAlpha = arming ? 0.1 : 0.12 + f * CFG.sink;
      ctx.fillStyle = '#0c1220';
      ctx.fillRect(wx + jx, wy + jy, cell, cell);
      if (!arming) {
        // Cracks: bright fissures spidering from the cell heart.
        ctx.globalAlpha = CFG.crackAlpha * (0.3 + f * 0.7);
        ctx.strokeStyle = CFG.crack;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const cx = wx + cell / 2 + jx, cy = wy + cell / 2 + jy;
        for (let k = 0; k < 3; k++) {
          const ang = (i * 2.39996 + k * 2.094) % (Math.PI * 2);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * cell * (0.3 + f * 0.45),
            cy + Math.sin(ang) * cell * (0.3 + f * 0.45));
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** A VERTICAL CROSSING's screen film (engine/traversal.ts): wind streaks
   *  rushing past the view while the body rises or falls, and the whiteout
   *  veil the zone swap hides behind. Covers the HUD by design — cinema. */
  private drawTraversalFx(world: World): void {
    const s = world.traversal;
    if (!s) return;
    const { ctx, canvas } = this;
    const st = s.def.streaks;
    if (st && s.phase !== 'windup') {
      const f = s.phase === 'rise'
        ? Math.min(1, s.t / Math.max(0.01, s.def.rise))
        : 1 - Math.min(1, s.t / Math.max(0.01, s.def.land));
      ctx.save();
      ctx.strokeStyle = st.color;
      ctx.lineCap = 'round';
      for (let i = 0; i < st.count; i++) {
        const x = ((i * 379 + 83) % 997) / 997 * canvas.width;
        const len = 50 + ((i * 131) % 170);
        const speed = 1000 + ((i * 257) % 800);
        const span = canvas.height + len * 2 + 200;
        const yRun = (world.time * speed + i * 613) % span;
        const y = st.dir > 0 ? yRun - len - 100 : canvas.height + len + 100 - yRun;
        ctx.globalAlpha = 0.45 * f * (0.4 + ((i * 7) % 10) / 16);
        ctx.lineWidth = 1.2 + (i % 3);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + len * st.dir);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    const veil = traversalVeil(s);
    if (veil > 0) {
      ctx.globalAlpha = veil;
      ctx.fillStyle = s.def.veil;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }
  }
  /** MOTION FX — transient liquid reactions to moving bodies: wake ripples
   *  on water, pock marks pressed into snow. Renderer-owned (pure visuals),
   *  cleared on zone change. */
  private liquidFx: { x: number; y: number; age: number; max: number; r0: number; kind: 'ripple' | 'pock' }[] = [];
  private lastFxSpawn = new Map<number, number>();
  private fxZoneRef: unknown = null;

  private updateMotionFx(world: World): void {
    const zKey = world.groundCacheToken ?? world.zone;
    if (this.fxZoneRef !== zKey) {
      this.fxZoneRef = zKey;
      this.liquidFx.length = 0;
      this.lastFxSpawn.clear();
    }
    const dt = this.frameDt;
    // Age + expire in one order-preserving compaction — splice() here minted
    // a removed-elements array per expiry, steady garbage in wake-heavy
    // zones (every wader ripples ~6/s).
    let live = 0;
    for (let i = 0; i < this.liquidFx.length; i++) {
      const f = this.liquidFx[i];
      f.age += dt;
      if (f.age < f.max) this.liquidFx[live++] = f;
    }
    this.liquidFx.length = live;
    if (this.lastFxSpawn.size > 512) this.lastFxSpawn.clear();
    for (const a of this.visActors) {
      if (a.construct) continue;
      // "Moving" = stepped within the last beat (lastMoveAt is stamped by
      // the movement artery) or carrying real velocity (ice slides count).
      const moving = (world.time - (a.lastMoveAt ?? -9) < 0.12)
        || Math.hypot(a.vel?.x ?? 0, a.vel?.y ?? 0) > 12;
      if (!moving) continue;
      const last = this.lastFxSpawn.get(a.id) ?? -9;
      if (world.time - last < 0.16) continue;
      // A seated hull ON THE VOYAGE is a body in water the ground never
      // senses (the open sea is streamed coastline, not water doodads) —
      // its WAKE is the same ripple system, seeded at the stern so the
      // rings trail the hull instead of centering under it.
      const boat = world.sailing && world.seats.some(s => s.actor === a);
      if (boat) {
        this.lastFxSpawn.set(a.id, world.time);
        this.liquidFx.push({
          x: a.pos.x - Math.cos(a.facing) * a.radius * 0.9,
          y: a.pos.y - Math.sin(a.facing) * a.radius * 0.9,
          age: 0, max: 1.1, r0: a.radius * 0.6, kind: 'ripple',
        });
      } else if (regionKind(a.groundKind)?.surfaceWake === 'ripple') {
        this.lastFxSpawn.set(a.id, world.time);
        this.liquidFx.push({
          x: a.pos.x, y: a.pos.y + a.radius * 0.3,
          age: 0, max: 0.85, r0: a.radius * 0.55, kind: 'ripple',
        });
      } else {
        // Snow pocks press wherever cover stands deep (accumulated snowfall)
        // — or inside a standing drift doodad, cover or no cover.
        let onSnow = world.seamlessSnowCoverAt(a.pos.x, a.pos.y) >= SNOW_CFG.pockAt;
        if (!onSnow) {
          const drifts = this.culled.get('snowdrift');
          if (drifts) {
            for (const d of drifts) {
              if (dist(a.pos, d.pos) <= d.radius) { onSnow = true; break; }
            }
          }
        }
        if (onSnow && a.groundKind !== 'water') {
          this.lastFxSpawn.set(a.id, world.time);
          this.liquidFx.push({
            x: a.pos.x + (Math.random() * 4 - 2), y: a.pos.y + a.radius * 0.4,
            age: 0, max: 9, r0: a.radius * 0.42, kind: 'pock',
          });
        }
      }
    }
  }

  private drawMotionFx(): void {
    const { ctx } = this;
    for (const f of this.liquidFx) {
      const t = f.age / f.max;
      if (f.kind === 'ripple') {
        const r = f.r0 + t * 26;
        ctx.globalAlpha = (1 - t) * 0.35;
        ctx.strokeStyle = '#d8effa';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = (1 - t) * 0.18;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 0.6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // A pressed pock: a shaded dent with a bright compression rim.
        ctx.globalAlpha = (1 - t) * 0.3;
        ctx.fillStyle = '#8fa6bc';
        ctx.beginPath();
        ctx.ellipse(f.x, f.y, f.r0, f.r0 * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = (1 - t) * 0.2;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(f.x - f.r0 * 0.2, f.y - f.r0 * 0.2, f.r0 * 0.62, -2.6, -0.8);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  /** The dynamic darkness/emissive compositor (vis/lights.ts). */
  private lightLayer = new LightLayer();
  private readonly windFlow = new WindFlow();
  /** Crossfaded DISPLAYED weather (the raw sample can pop on zone hops and
   *  kind flips; each kind ramps at its own WEATHER_FX.fadeIn). `geo` is THE
   *  ANCHORED SKY: the displayed front's projected world footprint
   *  (vis/weatherFx.ts skyGeoOf), eased so a front handoff SWEEPS the drawn
   *  field, held while a lifted front drains where it stood, snapped across
   *  zone hops (new ground, new frame). */
  private wx: { kind: WeatherKind | null; intensity: number; geo: SkyGeo | null; zoneId: string } =
    { kind: null, intensity: 0, geo: null, zoneId: '' };
  /** The DISPLAYED zone wash (world/zoneWash.ts), eased toward the folded
   *  target each frame — a grief settling / lifting / a zone hop seeps
   *  instead of popping. */
  private zw: { color: string; alpha: number } = { color: '#b8c8e8', alpha: 0 };

  private smoothWeather(world: World): { kind: WeatherKind; intensity: number; geo: SkyGeo | null } | null {
    // skyFront (not the raw node sample): a SHELTERED zone shows no rain,
    // grit or storm-wash — step into the cellar and the sky's business
    // crossfades away at the kind's own ramp.
    const target = world.mirroredSky === undefined ? world.skyFront() : world.mirroredSky;
    const curPlaneZ = world.seamlessSurfaceActive && world.seamless ? world.seamless.activeZ : 0;
    if (curPlaneZ !== this.wxPlaneZ) {
      this.wxPlaneZ = curPlaneZ;
      if (skyOf(world.zone) === 'sheltered') {
        this.wx.kind = null;
        this.wx.intensity = 0;
        this.wx.geo = null;
        this.wx.zoneId = world.zone.id;
        return null;
      }
    }
    const dt = this.frameDt;
    const rampOf = (k: WeatherKind | null): number =>
      Math.max(0.05, (k ? WEATHER_FX[k]?.fadeIn : undefined) ?? VIS_CFG.weather.fadeSec);
    if (this.wx.kind && target?.kind !== this.wx.kind) {
      // The old kind clears at its own pace before the new one gathers.
      this.wx.intensity -= dt / rampOf(this.wx.kind);
      if (this.wx.intensity <= 0.02) {
        this.wx.kind = target?.kind ?? null;
        this.wx.intensity = 0.02;
        this.wx.geo = null; // the new front seeds its own footprint below
      }
    } else if (target) {
      this.wx.kind = target.kind;
      const d = target.intensity - this.wx.intensity;
      const step = dt / rampOf(target.kind);
      this.wx.intensity += Math.sign(d) * Math.min(Math.abs(d), step);
    } else if (this.wx.kind) {
      this.wx.intensity -= dt / rampOf(this.wx.kind);
      if (this.wx.intensity <= 0.02) {
        this.wx.kind = null;
        this.wx.intensity = 0;
        this.wx.geo = null;
      }
    }
    // THE ANCHORED SKY: carry the DISPLAYED front's projected footprint
    // beside the eased intensity. Eased in world px while the same kind
    // holds (a handoff between two live fronts SWEEPS the field); HELD
    // during a drain (a lifted front empties where it stood); snapped on a
    // zone hop (new ground, new frame).
    const zoneId = world.appliedZoneId ?? world.zone.id;
    if (this.wx.zoneId !== zoneId) {
      if (!world.seamlessSurfaceActive) this.wx.geo = null;
      this.wx.zoneId = zoneId;
    }
    if (target && target.kind === this.wx.kind) {
      const box = world.activeRegionBox();
      const g = 'geo' in target ? {...target.geo} : skyGeoOf(target, world.zone, box.w, box.h);
      if (!('geo' in target)) {
      g.x += box.ox;
      g.y += box.oy;
      g.sx += box.ox;
      g.sy += box.oy;
      }
      const prev = this.wx.geo;
      if (!prev) this.wx.geo = { ...g };
      else {
        const k = 1 - Math.exp(-dt / Math.max(0.05, VIS_CFG.weather.anchor.easeSec));
        prev.x += (g.x - prev.x) * k;
        prev.y += (g.y - prev.y) * k;
        prev.r += (g.r - prev.r) * k;
        prev.sx += (g.sx - prev.sx) * k;
        prev.sy += (g.sy - prev.sy) * k;
      }
    }
    return this.wx.kind && this.wx.intensity > 0.02
      ? { kind: this.wx.kind, intensity: clamp(this.wx.intensity, 0, 1), geo: this.wx.geo }
      : null;
  }

  /** Ease the DISPLAYED zone wash (world/zoneWash.ts) toward the folded
   *  target. Mirrors smoothWeather: a different-coloured mood clears the old
   *  wash before the new one gathers, and alpha walks at one configured ramp
   *  (VIS_CFG.fx.zoneWashFadeSec), clamped so no event whites out the field. */
  private smoothZoneWash(world: World): { color: string; alpha: number } | null {
    const target = foldZoneWash(world);
    const step = this.frameDt / Math.max(0.05, VIS_CFG.fx.zoneWashFadeSec);
    if (target && target.color !== this.zw.color && this.zw.alpha > 0.02) {
      // A different mood incoming: the old colour clears at the same ramp.
      this.zw.alpha = Math.max(0.02, this.zw.alpha - step);
    } else if (target) {
      this.zw.color = target.color;
      const want = clamp(target.alpha, 0, VIS_CFG.fx.zoneWashMaxAlpha);
      const d = want - this.zw.alpha;
      this.zw.alpha += Math.sign(d) * Math.min(Math.abs(d), step);
    } else {
      this.zw.alpha = Math.max(0, this.zw.alpha - step);
    }
    return this.zw.alpha > 0.004 ? this.zw : null;
  }
  private cullActors(world: World, vw: number, vh: number): void {
    const out = this.visActors;
    out.length = 0;
    const L = this.cam.x, T = this.cam.y;
    const shakePad = Math.max(0, world.shake);
    const actors = world.actors;
    const p = world.player;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (a.dead) continue;
      if (a === p || a.glass || a.bankSight
        || (a.team === 'player' && (!!a.owner || a.isPlayerKind() || a.companion || a.kind === 'mercenary'))) {
        out.push(a);
        continue;
      }
      if (a.worm) {
        const tailSpan = Math.max(a.worm.length, a.worm.segments.length) * a.worm.spacing + 96;
        if (!actorInView(a, world, L - tailSpan, T - tailSpan, vw + tailSpan * 2, vh + tailSpan * 2, shakePad)) {
          continue;
        }
        out.push(a);
        continue;
      }
      if (!actorInView(a, world, L, T, vw, vh, shakePad)) {
        continue;
      }
      out.push(a);
    }
  }

  private syncDoodadBlocks(world: World): void {
    const arr = world.doodads;
    const len = arr.length;
    const rev = world.doodadRev;
    if (this.doodadBlockArr === arr && this.doodadBlockLen === len && this.doodadBlockRev === rev) return;
    this.doodadBlockArr = arr;
    this.doodadBlockLen = len;
    this.doodadBlockRev = rev;
    const BLOCK = 64;
    const count = Math.ceil(len / BLOCK);
    this.doodadBlockCount = count;
    if (this.doodadBlockBounds.length < count * 4) {
      this.doodadBlockBounds = new Float64Array(Math.max(64, count * 2) * 4);
    }
    const bb = this.doodadBlockBounds;
    for (let bi = 0; bi < count; bi++) {
      const start = bi * BLOCK;
      const end = Math.min(len, start + BLOCK);
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = start; i < end; i++) {
        const d = arr[i];
        const r = d.radius;
        const x0 = d.pos.x - r, x1 = d.pos.x + r;
        const y0 = d.pos.y - r, y1 = d.pos.y + r;
        if (x0 < minX) minX = x0;
        if (x1 > maxX) maxX = x1;
        if (y0 < minY) minY = y0;
        if (y1 > maxY) maxY = y1;
      }
      const o = bi * 4;
      bb[o] = minX; bb[o + 1] = minY; bb[o + 2] = maxX; bb[o + 3] = maxY;
    }
  }

  private cullDoodads(world: World, vw = this.canvas.width / this.zoom, vh = this.canvas.height / this.zoom): void {
    const pad = RENDER_CULL_PAD;
    const L = this.cam.x - pad, T = this.cam.y - pad;
    const R = this.cam.x + vw + pad, B = this.cam.y + vh + pad;
    for (const arr of this.culled.values()) arr.length = 0;
    this.culled.clear();
    this.culledAll.length = 0;
    const tentacles = (this.culledTentacles ??= []);
    tentacles.length = 0;
    this.syncDoodadBlocks(world);
    const arr = world.doodads;
    const len = arr.length;
    const bb = this.doodadBlockBounds;
    const BLOCK = 64;
    for (let bi = 0; bi < this.doodadBlockCount; bi++) {
      const o = bi * 4;
      if (bb[o + 2] < L || bb[o] > R || bb[o + 3] < T || bb[o + 1] > B) continue;
      const start = bi * BLOCK;
      const end = Math.min(len, start + BLOCK);
      for (let i = start; i < end; i++) {
        const d = arr[i];
        if (d.pos.x + d.radius < L || d.pos.x - d.radius > R
          || d.pos.y + d.radius < T || d.pos.y - d.radius > B) continue;
        this.culledAll.push(d);
        if (d.adorn === 'tentacles') tentacles.push(d);
        let list = this.culledBuckets.get(d.kind);
        if (!list) {
          list = [d];
          this.culledBuckets.set(d.kind, list);
          this.culled.set(d.kind, list);
        } else if (list.length === 0) {
          list.push(d);
          this.culled.set(d.kind, list);
        } else {
          list.push(d);
        }
      }
    }
  }

  /**
   * Terrain doodads — REGISTRY-DRIVEN (data/doodadVisuals.ts): each kind maps
   * to a parametric painter + params from the library (render/vis/painters.ts);
   * groups paint in data-declared order (liquids under pits under bridges
   * under standing objects). Standing kinds get contact shadows via their
   * def; unknown kinds draw the warned generic disc so brand-new data kinds
   * are visible before (or without) ever earning a dressed look.
   */
  /** THE RAMPAGE FABRIC's drawn face (fellFace — one pure resolver, host and
   *  co-op client alike, off the same replicated state the blocking trio
   *  tests): each crushed piece draws as ITSELF squashed flat and faded —
   *  kind-honest wreckage, zero new painters — then swells back up through
   *  the regrow window as a ghost until the completion flash pops it solid. */
  private drawFelledDoodads(env: PaintEnv, down: readonly Doodad[], def: DoodadVisualDef | undefined, now: number): void {
    const { ctx } = this;
    for (const d of down) {
      const face = fellFace(d.felled!, now);
      ctx.save();
      ctx.globalAlpha *= face.alpha;
      ctx.translate(d.pos.x, d.pos.y);
      ctx.scale(face.sx, face.sy);
      ctx.translate(-d.pos.x, -d.pos.y);
      env.theme = d.regionTheme ?? env.world.zone.theme;
      if (!def) PAINTERS.fallback(env, [d], { painter: 'fallback', order: 50 });
      else if (def.bakeWhole && VIS_CFG.ground.bakeDoodads) paintBakedWhole(env, [d], def);
      else (PAINTERS[def.painter] ?? PAINTERS.fallback)(env, [d], def);
      env.theme = env.world.zone.theme;
      ctx.restore();
    }
  }

  /** THE SOFT DRY (vis/dressFade.ts): cosmetic dress doodads mid-evaporation
   *  (blast pocks, non-solid weather dress) draw as THEMSELVES through one
   *  continuous alpha + drawn-scale ease, so the engine's deliberately
   *  quantized shrink (World.EVAP — the chunk baker's perf law, untouched)
   *  reads as a smooth dissolve and the minRadius retirement lands
   *  invisible. Drawn == tested holds at this seam BY CONSTRUCTION: the
   *  router admits only surfaceless pieces — no collision, no ground
   *  effect — so the eased pixels have no tested truth to disagree with.
   *  Like the felled pass, a drying piece leaves the shadow/blend lanes
   *  (a dissolving pock throws no fresh dark; today's qualifying kinds
   *  carry neither anyway). */
  private drawDryingDress(env: PaintEnv, drying: readonly Doodad[], def: DoodadVisualDef | undefined): void {
    const { ctx } = this;
    for (const d of drying) {
      const face = softDryFace(d, this.frameDt);
      // THE DISSOLUTION GRAMMAR's settle: debris fades IN as its break's
      // fragments land (1 once no live break claims the piece).
      const dissolveSettle = d.dissolveDebris ? dissolveDebrisAlpha(d, env.world) : 1;
      if (face.alpha * dissolveSettle <= VIS_CFG.dressFade.skipBelow) continue;
      ctx.save();
      ctx.globalAlpha *= face.alpha * dissolveSettle;
      if (face.scale < 1) {
        ctx.translate(d.pos.x, d.pos.y);
        ctx.scale(face.scale, face.scale);
        ctx.translate(-d.pos.x, -d.pos.y);
      }
      env.theme = d.regionTheme ?? env.world.zone.theme;
      if (!def) PAINTERS.fallback(env, [d], { painter: 'fallback', order: 50 });
      else if (def.bakeWhole && VIS_CFG.ground.bakeDoodads) paintBakedWhole(env, [d], def);
      else (PAINTERS[def.painter] ?? PAINTERS.fallback)(env, [d], def);
      env.theme = env.world.zone.theme;
      ctx.restore();
    }
  }

  private raisedDoodads: { d: Doodad; def: DoodadVisualDef }[] = [];

  /** Only the object's opaque art returns above its own shadow. The existing
   * floor/body sheet, other occluders, later crowns, roofs and room veil remain. */
  private drawRaisedDoodads(world: World): void {
    const { ctx } = this;
    const env: PaintEnv = { ctx, theme: world.zone.theme, time: world.time, world };
    for (const { d, def } of this.raisedDoodads) {
      const alpha = Math.max(0, Math.min(1, def.raisedSurface ?? 0)) * this.sightVeil.raisedSurfaceReveal(d);
      if (alpha <= .01) continue;
      ctx.save();
      ctx.globalAlpha *= alpha;
      env.theme = d.regionTheme ?? world.zone.theme;
      (PAINTERS[def.painter] ?? PAINTERS.fallback)(env, [d], def);
      ctx.restore();
    }
  }

  private drawLivingWorldTells(world: World): void {
    const { ctx } = this;
    const vx0 = this.cam.x - 160;
    const vy0 = this.cam.y - 160;
    const vx1 = this.cam.x + this.viewW + 160;
    const vy1 = this.cam.y + this.viewH + 160;
    const t = world.time;

    // 1. Rising diegetic camp smoke wisps over active `WorldSettlementSite` hearths.
    const clientLw = world.clientActionHook ? world.clientLivingWorld : undefined;
    const smokeSites: Iterable<{ regionId: string; faction: string; stage: number; center: Vec2; smokeIntensity: number }> = clientLw
      ? (clientLw.settlements ?? [])
      : world.settlements.allSites();
    for (const site of smokeSites) {
      if (site.smokeIntensity <= 0.05) continue;
      const mounted = world.seamlessSurfaceActive && world.seamless
        ? (world.seamless.activeZ === 0 && world.seamless.isMounted(site.regionId))
        : world.hasClientSeamlessSurface
          ? (world.clientPlaneZ === 0 && !!world.clientSeamlessZones[site.regionId])
          : world.zone.id === site.regionId;
      if (!mounted) continue;
      const cx = site.center.x;
      const cy = site.center.y;
      if (cx < vx0 || cx > vx1 || cy < vy0 || cy > vy1) continue;

      const puffs = 3 + site.stage;
      ctx.save();
      for (let i = 0; i < puffs; i++) {
        const cyc = ((t * 0.28 + i / puffs) % 1);
        const driftX = Math.sin(t * 0.9 + i * 1.7) * (8 + cyc * 18) + cyc * 14;
        const liftY = -12 - cyc * (34 + site.stage * 11);
        const rad = (5 + site.stage * 1.5) * (0.65 + cyc * 1.15);
        const alpha = site.smokeIntensity * 0.24 * Math.sin(cyc * Math.PI);
        if (alpha <= 0.01) continue;
        ctx.fillStyle = site.faction === 'undead' ? `rgba(110, 195, 178, ${alpha.toFixed(3)})`
          : site.faction === 'gnoll' ? `rgba(92, 68, 56, ${alpha.toFixed(3)})`
            : `rgba(168, 162, 152, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx + driftX, cy + liftY, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Circling carrion-bird ground shadows over active `corpse_field` battlegrounds.
    const corpseFields: Iterable<{ pos: Vec2; kind?: string }> = clientLw
      ? (clientLw.corpseFields ?? [])
      : world.affordanceBoard().all();
    for (const aff of corpseFields) {
      if (aff.kind !== undefined && aff.kind !== 'corpse_field') continue;
      if (aff.pos.x < vx0 || aff.pos.x > vx1 || aff.pos.y < vy0 || aff.pos.y > vy1) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(14, 12, 16, 0.24)';
      for (let b = 0; b < 2; b++) {
        const ang = t * (0.85 + b * 0.22) + b * Math.PI;
        const sx = aff.pos.x + Math.cos(ang) * 38;
        const sy = aff.pos.y + Math.sin(ang) * 22;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.quadraticCurveTo(9, -1, 12, 4);
        ctx.quadraticCurveTo(4, 1, 0, 3);
        ctx.quadraticCurveTo(-4, 1, -12, 4);
        ctx.quadraticCurveTo(-9, -1, 0, -6);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 3. Systemic `BastionSite` Hearth-Stone ward & liberation rekindle ring (`DRAWN == TESTED`).
    const bastions: Iterable<{ hearthPos: Vec2; state: string; isPlayerBastion: boolean; hearthRekindleProgress: number }> = clientLw
      ? (clientLw.bastions ?? [])
      : world.bastions.all();
    for (const b of bastions) {
      if (b.state === 'warded' && !b.isPlayerBastion) continue;
      const hx = b.hearthPos.x;
      const hy = b.hearthPos.y;
      if (hx < vx0 || hx > vx1 || hy < vy0 || hy > vy1) continue;
      ctx.save();
      if (b.state === 'overrun') {
        ctx.strokeStyle = 'rgba(232, 88, 68, 0.42)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(hx, hy, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (b.hearthRekindleProgress > 0) {
          const frac = Math.min(1, b.hearthRekindleProgress / 2.5);
          ctx.strokeStyle = 'rgba(255, 224, 132, 0.88)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(hx, hy, 44, -Math.PI * 0.5, -Math.PI * 0.5 + frac * Math.PI * 2);
          ctx.stroke();
        }
      } else {
        const pulse = 0.25 + 0.12 * Math.sin(t * (b.state === 'besieged' ? 5.2 : 2.4));
        ctx.strokeStyle = b.state === 'besieged'
          ? `rgba(255, 132, 76, ${pulse.toFixed(3)})`
          : `rgba(126, 216, 240, ${(pulse * 0.85).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy, 52, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawDoodads(world: World): void {
    const { ctx } = this;
    this.raisedDoodads.length = 0;
    // Per-zone shadow art direction (ZoneTheme.shadows) folds over the
    // governor's globals — the whiteout lever (budgetMul 0 = shadowless).
    const shTheme = world.zone.theme.shadows;
    const shAlphaMul = shTheme?.alphaMul ?? 1;
    const gate = (this.doodadShadowGate ??= { left: 0, minR: 0 });
    gate.left = Math.round(VIS_CFG.shadows.budget * (shTheme?.budgetMul ?? 1));
    gate.minR = VIS_CFG.shadows.minRadiusPx / this.zoom;
    const labelSink = (this.doodadLabelSink ??= (key, probe, x, y, text, color, opts) =>
      this.queueLabelAt(key, probe, x, y, text, color, opts));
    const env = (this.doodadEnv ??= {
      ctx, theme: world.zone.theme, time: world.time, world, shadowGate: gate, labelSink,
      view: { x: this.cam.x, y: this.cam.y, w: this.viewW, h: this.viewH },
    });
    env.ctx = ctx;
    env.theme = world.zone.theme;
    env.time = world.time;
    env.world = world;
    env.shadowGate = gate;
    env.labelSink = labelSink;
    if (env.view) {
      env.view.x = this.cam.x;
      env.view.y = this.cam.y;
      env.view.w = this.viewW;
      env.view.h = this.viewH;
    } else {
      env.view = { x: this.cam.x, y: this.cam.y, w: this.viewW, h: this.viewH };
    }

    const pool = (this.doodadGroupPool ??= []);
    const groups = (this.doodadGroups ??= []);
    // THE TIER FABRIC, covered exposure: the other layer's furniture is
    // behind a ceiling (or under a street) — filter it out of the frame.
    // Open zones and flat zones pay nothing (hideTier stays null).
    const covered = world.hasMountedCoveredTiers();
    // THE STOREY CULL (engine/storeys.ts): inside a stacked building the
    // other story's furniture stands behind a ceiling (or under the floor
    // you walk) — only the hero's own story draws there; a piece on the
    // crossing's cells (the stairway) shows to both floors.
    const stacked = this.stacked.length > 0;
    const needFilter = covered || stacked;
    const fractureRuns = world.mountedFractureViews();
    const fractureBody = fractureRuns.length === 1 ? fractureRuns[0].chasmDoodad : undefined;
    const fractureBodies = fractureRuns.length > 1 ? new Set(fractureRuns.map(r => r.chasmDoodad).filter((x): x is Doodad => !!x)) : null;
    let gCount = 0;
    for (const [kind, list] of this.culled) {
      if (!list.length) continue;
      const hasFractureKind = fractureBody?.kind === kind || (fractureBodies ? [...fractureBodies].some(b => b.kind === kind) : false);
      const filtered = !needFilter && !hasFractureKind ? list : list.filter(d =>
        d !== fractureBody && (!fractureBodies || !fractureBodies.has(d)) && (!needFilter || this.companionCuePointVisible(d.pos, d.tier ?? 0, world)));
      if (!filtered.length) continue;
      let entry = pool[gCount];
      if (!entry) {
        entry = { kind, list: filtered, def: DOODAD_VISUALS[kind] };
        pool[gCount] = entry;
      } else {
        entry.kind = kind;
        entry.list = filtered;
        entry.def = DOODAD_VISUALS[kind];
      }
      groups[gCount++] = entry;
    }
    groups.length = gCount;
    if (gCount > 1) groups.sort((a, b) => (a.def?.order ?? 50) - (b.def?.order ?? 50));
    // The sun's cast this frame — directional shadows SPIN through the day
    // and stretch toward dawn/dusk (null at night).
    const sun = sunCast(world.time);
    const anyFelled = world.rampageActive();
    const hasDissolves = world.dissolves.length > 0;
    for (let gi = 0; gi < gCount; gi++) {
      const g = groups[gi];
      // THE RAMPAGE FABRIC (engine/rampage.ts): felled pieces leave every
      // normal lane — no long shadow, no blend bed, no group shadow (a
      // crushed body throws no dark, and the ground shows through it) — and
      // draw squashed/fading through the felled pass, each one still its own
      // KIND: wreckage stays kind-honest with zero new painters.
      let list = g.list;
      if (anyFelled) {
        let hasFelled = false;
        for (let i = 0; i < list.length; i++) if (list[i].felled) { hasFelled = true; break; }
        if (hasFelled) {
          this.drawFelledDoodads(env, list.filter(d => d.felled), g.def, world.time);
          list = list.filter(d => !d.felled);
          if (!list.length) continue;
        }
      }
      // THE SOFT DRY (vis/dressFade.ts): cosmetic dress mid-evaporation
      // leaves the normal lane and draws through the eased pass instead.
      // THE DISSOLUTION GRAMMAR's SETTLE rides the same eased pass: a debris
      // piece whose break still flies draws fading IN (dissolveDebrisAlpha);
      // with no live break the predicate is one length read (zero cost).
      let hasDrying = false;
      for (let i = 0; i < list.length; i++) {
        const d = list[i];
        if (dressFading(d) || (!!d.dissolveDebris && hasDissolves && dissolveDebrisAlpha(d, world) < 1)) {
          hasDrying = true;
          break;
        }
      }
      if (hasDrying) {
        const settling = (d: Doodad): boolean =>
          !!d.dissolveDebris && hasDissolves && dissolveDebrisAlpha(d, world) < 1;
        this.drawDryingDress(env, list.filter(d => dressFading(d) || settling(d)), g.def);
        list = list.filter(d => !dressFading(d) && !settling(d));
        if (!list.length) continue;
      }
      if (!g.def) {
        if (!warnedUnrenderedKinds.has(g.kind)) {
          warnedUnrenderedKinds.add(g.kind);
          console.warn(`[render] doodad kind '${g.kind}' has no DOODAD_VISUALS entry — generic disc fallback`);
        }
        PAINTERS.fallback(env, list, { painter: 'fallback', order: 50 });
        continue;
      }
      if (sun && g.def.longShadow && !VIS_ABLATE.has('shadows')) {
        drawGroupLongShadows(ctx, list, env.shadowGate, g.def.longShadow,
          sun.dir, sun.len, sun.alpha * shAlphaMul);
      }
      const gdef = g.def;
      const paintByTheme = (fn: (subEnv: PaintEnv, sub: readonly Doodad[]) => void): void => {
        if (!list.length) return;
        const t0 = list[0].regionTheme ?? world.zone.theme;
        let uniform = true;
        for (let i = 1; i < list.length; i++) {
          if ((list[i].regionTheme ?? world.zone.theme) !== t0) { uniform = false; break; }
        }
        if (uniform) {
          env.theme = t0;
          fn(env, list);
          env.theme = world.zone.theme;
          return;
        }
        const bridgePath = gdef.painter === 'gravelPath' || gdef.blend?.mode === 'path';
        for (let ti = 0; ti < this.themeBucketActive.length; ti++) {
          const prev = this.themeBucketPool.get(this.themeBucketActive[ti]);
          if (prev) prev.length = 0;
        }
        this.themeBucketActive.length = 0;
        for (let li = 0; li < list.length; li++) {
          const d = list[li];
          const th = d.regionTheme ?? world.zone.theme;
          let arr = this.themeBucketPool.get(th);
          if (!arr) { arr = []; this.themeBucketPool.set(th, arr); }
          if (arr.length === 0) this.themeBucketActive.push(th);
          arr.push(d);
          if (bridgePath && li + 1 < list.length) {
            const next = list[li + 1];
            const nextTh = next.regionTheme ?? world.zone.theme;
            if (nextTh !== th
              && Math.hypot(next.pos.x - d.pos.x, next.pos.y - d.pos.y) <= (d.radius + next.radius) * 1.35) {
              arr.push(next);
            }
          }
        }
        for (let ti = 0; ti < this.themeBucketActive.length; ti++) {
          const th = this.themeBucketActive[ti] as typeof world.zone.theme;
          const sub = this.themeBucketPool.get(th);
          if (sub && sub.length) {
            env.theme = th;
            fn(env, sub);
          }
        }
        env.theme = world.zone.theme;
      };
      // Ground kinds bed into the terrain before their own detail pass —
      // normally baked into the floor chunks (static); `blend.live` kinds
      // (or a bakeBlend=false fallback) still paint here every frame.
      if (gdef.blend && (gdef.blend.live || !VIS_CFG.ground.bakeBlend)) {
        paintByTheme((subEnv, sub) => paintBlendUnderlay(subEnv, sub, gdef));
      }
      if (gdef.shadow && !VIS_ABLATE.has('shadows')) paintGroupShadows(env, list, gdef.shadow * shAlphaMul);
      // bakeWhole kinds (brush clumps, ferns) blit variant sprites through
      // their own painter's bake — the understory half of the forest fix.
      if (gdef.bakeWhole && VIS_CFG.ground.bakeDoodads) {
        paintByTheme((subEnv, sub) => paintBakedWhole(subEnv, sub, gdef));
      } else {
        const painter = PAINTERS[gdef.painter] ?? PAINTERS.fallback;
        paintByTheme((subEnv, sub) => painter(subEnv, sub, gdef));
      }
      if (gdef.surfaceMotion) for (const d of list) paintSurfaceMotion(ctx, env.time, d, gdef.surfaceMotion);
      // Layered mutations retain their existing complete composition below
      // the veil; an opaque repaint must not bury their separate adornment.
      if (g.def.raisedSurface) for (let i = 0; i < list.length; i++) {
        const d = list[i];
        if (!d.adorn) this.raisedDoodads.push({ d, def: g.def });
      }
    }

    // Eldritch-mutated doodads: writhing tentacles grafted onto the silhouette
    // (a faint pulse marks one that also carries a SWING effect — an ambient
    // hazard). Kind-agnostic, so it rides ANY doodad the mutation touched.
    const tentacles = this.culledTentacles;
    if (tentacles && tentacles.length > 0) {
      const t = world.time;
      for (let i = 0; i < tentacles.length; i++) {
        const o = tentacles[i];
        if (o.felled) continue; // a crushed graft writhes nothing
        if (o.effect) {
          ctx.globalAlpha = 0.10 + 0.06 * Math.abs(Math.sin(t * 4 + o.pos.x * 0.05));
          ctx.fillStyle = '#7fce6a';
          ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, o.radius * 1.7, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = '#7fce6a';
        ctx.lineWidth = 2.5;
        const n = 5;
        for (let s = 0; s < n; s++) {
          const base = (s / n) * Math.PI * 2 + (o.rot ?? 0);
          const wob = Math.sin(t * 2.5 + s + o.pos.x * 0.01) * 0.5;
          const bx = o.pos.x + Math.cos(base) * o.radius * 0.8, by = o.pos.y + Math.sin(base) * o.radius * 0.8;
          const ex = o.pos.x + Math.cos(base + wob) * o.radius * 1.6, ey = o.pos.y + Math.sin(base + wob) * o.radius * 1.6;
          const cx = o.pos.x + Math.cos(base + wob * 0.5) * o.radius * 1.3, cy = o.pos.y + Math.sin(base + wob * 0.5) * o.radius * 1.3;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  // --- WORLD-ANCHORED TEXT LABELS ---------------------------------------------
  // NPC names, overhead prompts, nameplates — and any other line the player
  // is meant to READ (portal names, dimension-gate marks) — queue here during
  // the world pass and draw AFTER the veils and fades: text never drowns
  // under a crown, a roof, or the sight veil's dark. The trade is honesty:
  // each label is gated on the SAME concealment the player's eyes get
  // (labelRevealAt), so an anchor the world still hides leaks not one glyph
  // (the text half of the canopy's ambush rule).
  private labels: { key: object; opacity?: number; probe: Vec2; x: number; y: number; text: string; color: string; font: string; stroke: boolean }[] = [];

  /** Queue one line above an actor's head for the post-fade text pass.
   *  dy stacks lines: 8 hugs the scalp (names), 22 rides above the bars. */
  private queueLabel(a: Actor, text: string, color: string, dy: number,
    opts?: { font?: string; stroke?: boolean }): void {
    this.queueLabelAt(a, a.pos, a.pos.x, a.pos.y - a.radius - dy, text, color, opts);
  }

  /** Queue a WORLD-anchored line (portal names, gate marks, future ground
   *  text): drawn at (x, y), revealed by whatever covers `probe` — one gate
   *  for every word on the field. `key` dedups the per-frame reveal lookup
   *  (an anchor usually wears 1-2 lines). */
  private queueLabelAt(key: object, probe: Vec2, x: number, y: number, text: string,
    color: string, opts?: { font?: string; stroke?: boolean }): void {
    this.labels.push({ key, probe, x, y, text: this.resolveText(text), color,
      font: opts?.font ?? 'bold 11px Verdana', stroke: opts?.stroke ?? true });
  }

  /** Destination names share hover behavior; generic station states use their art. */
  private queueDestinationLabel(key: object, anchor: Vec2, x: number, y: number,
    text: string, color: string, radius: number, font = 'bold 12px Verdana'): void {
    const mode = this.getSettings?.().destinationLabels ?? 'near';
    const aim = this.padAim ?? (this.hudMouse.x >= 0 ? this.toWorld(this.hudMouse) : null);
    const caption = { x, y };
    if (destinationLabelVisible(mode, aim, anchor, caption, radius)
      || this.couchAims.some(a => destinationLabelVisible(mode, a, anchor, caption, radius))) {
      this.queueLabelAt(key, anchor, x, y, text, color, { font });
    }
  }

  /** THE TIER VEIL (engine/tiers.ts, 'covered' exposure): while the local
   *  hero stands on the UNDER layer, everything above is a ceiling — dim the
   *  scene, then paint the duct web live from the region map (tierVisual
   *  rows, viewport cells only — a few hundred rects, no bake to invalidate;
   *  carves self-heal by construction). On the street tier the under layer
   *  simply doesn't draw — the city keeps its face. */
  /** THE STOREY LAYER (engine/storeys.ts — THE STOREY FABRIC): a stacked
   *  building's floor above is the SAME cells one story up, so it cannot
   *  bake — the ground chunks hold the room beneath. While the local hero
   *  stands a story inside a stack, this pass paints that story's floor
   *  (the structure's own floor style — one brush, both floors) and its
   *  HANGING WALLS over the ground bake, under the doodad pass (the story's
   *  furniture draws on top; the ground floor's was culled). Standing the
   *  ground floor, it paints THE UNDERSTAIR — each landing's closet, so a
   *  wall the mover honors is a cupboard the eye sees. Draw-free of state:
   *  everything reads the placed records + the live region map. */
  private drawStoreyLayer(world: World): void {
    if (!this.stacked.length) return;
    const ctx = this.ctx;
    const hero = world.player;
    if (!hero) return;
    const hT = hero.tier ?? 0;
    const wf = world.walk;
    const vL = this.cam.x - 64, vT = this.cam.y - 64;
    const vR = this.cam.x + this.viewW + 64, vB = this.cam.y + this.viewH + 64;
    for (const st of this.stacked) {
      const r0 = st.rect;
      const stTheme = st.regionTheme ?? world.zone.theme;
      const inside = hero.pos.x > r0.x && hero.pos.x < r0.x + r0.w && hero.pos.y > r0.y && hero.pos.y < r0.y + r0.h;
      if (!inside && (r0.x + r0.w < vL || r0.x > vR || r0.y + r0.h < vT || r0.y > vB)) continue;
      if (hT === 0) {
        // THE UNDERSTAIR: every landing cell is a closet downstairs.
        if (!wf?.regionAt) continue;
        const cs = (wf as { cell?: number; cellSize?: number }).cell ?? (wf as { cellSize?: number }).cellSize ?? 30;
        const gx0 = Math.floor(r0.x / cs), gy0 = Math.floor(r0.y / cs);
        const gx1 = Math.ceil((r0.x + r0.w) / cs), gy1 = Math.ceil((r0.y + r0.h) / cs);
        const wood = shade(stTheme.wall ?? '#6a5a44', -0.25);
        for (let gy = gy0; gy < gy1; gy++) {
          for (let gx = gx0; gx < gx1; gx++) {
            if (wf.regionAt(gx * cs + cs / 2, gy * cs + cs / 2) !== 'storey_landing') continue;
            const x = gx * cs, y = gy * cs;
            ctx.fillStyle = wood;
            ctx.fillRect(x, y, cs, cs);
            ctx.strokeStyle = withAlpha(shade(wood, -0.4), 0.9);
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, cs - 2, cs - 2);
            // The cupboard's door seam + latch, on the face toward the room.
            ctx.strokeStyle = withAlpha(shade(wood, 0.2), 0.5);
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x + cs / 2, y + cs * 0.15); ctx.lineTo(x + cs / 2, y + cs * 0.85); ctx.stroke();
            ctx.fillStyle = withAlpha('#caa85e', 0.8);
            ctx.beginPath(); ctx.arc(x + cs * 0.42, y + cs / 2, 1.6, 0, Math.PI * 2); ctx.fill();
          }
        }
        continue;
      }
      if (!inside) continue;
      const rec = st.storeys?.find(s => s.tier === hT);
      if (!rec) continue;
      // 1. The floor above — the structure's own style, live.
      const style = floorStyleOf(st.floorStyle) ?? floorStyleOf('boards');
      if (style) {
        for (const r of rec.floors) {
          ctx.save();
          ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
          paintFloorRect(ctx, r, style);
          ctx.restore();
        }
      }
      // 2. The hanging walls — the theme's wall tone, a dark inset edge and
      // a lit top face so the partitions read as standing timber.
      const wallCol = stTheme.wall ?? '#6a5a44';
      for (const r of rec.walls) {
        ctx.fillStyle = wallCol;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = withAlpha(shade(wallCol, -0.45), 0.95);
        ctx.lineWidth = 2;
        ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
        ctx.fillStyle = withAlpha(shade(wallCol, 0.25), 0.55);
        ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, 3);
      }
    }
  }

  private tierVeilZoneKey?: object;
  private tierVeilChunks?: Map<string, { canvas: HTMLCanvasElement; v: number }>;
  private tierVeilLamp?: HTMLCanvasElement;

  private paintTierVeilRegion(
    ctx: CanvasRenderingContext2D,
    world: World,
    wf: NonNullable<World['walk']>,
    cs: number,
    x0: number,
    y0: number,
    rw: number,
    rh: number,
  ): void {
    ctx.fillStyle = 'rgba(6,8,6,0.82)';
    ctx.fillRect(x0, y0, rw, rh);
    const gx0 = Math.floor(x0 / cs) - 1, gy0 = Math.floor(y0 / cs) - 1;
    const gx1 = Math.ceil((x0 + rw) / cs) + 1, gy1 = Math.ceil((y0 + rh) / cs) + 1;
    const floorMemo = new Map<string, { rk: ReturnType<typeof regionKind>; link: boolean } | null>();
    const samplePt = { x: 0, y: 0 };
    const floorAt = (gx: number, gy: number): { rk: ReturnType<typeof regionKind>; link: boolean } | null => {
      const wx = gx * cs + cs / 2, wy = gy * cs + cs / 2;
      if (world.seamlessSurfaceActive) {
        samplePt.x = wx; samplePt.y = wy;
        if (world.tiersAt(samplePt)?.exposure !== 'covered') return null;
      }
      const id = wf.regionAt!(wx, wy);
      let hit = floorMemo.get(id);
      if (hit !== undefined) return hit;
      const rk = regionKind(id);
      hit = (!rk || (rk.tier !== 1 && !rk.tierLink)) ? null : { rk, link: !!rk.tierLink };
      floorMemo.set(id, hit);
      return hit;
    };
    const jit = (gx: number, gy: number): number => {
      const n = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453;
      return n - Math.floor(n);
    };
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const f = floorAt(gx, gy);
        if (!f) continue;
        const x = gx * cs, y = gy * cs;
        const h = jit(gx, gy);
        const base = f.rk!.tierVisual?.fill ?? '#1e2620';
        ctx.fillStyle = base;
        ctx.fillRect(x, y, cs + 0.5, cs + 0.5);
        ctx.fillStyle = h > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
        if (h > 0.82) {
          ctx.fillStyle = 'rgba(120,180,150,0.07)';
          ctx.fillRect(x + cs * 0.2, y + cs * 0.3, cs * 0.6, cs * 0.4);
        }
        const wallBand = (dx: number, dy: number): void => {
          const t = Math.max(5, cs * 0.24);
          const wx = dx === 0 ? x : (dx > 0 ? x + cs - t : x);
          const wy = dy === 0 ? y : (dy > 0 ? y + cs - t : y);
          const ww = dx === 0 ? cs + 0.5 : t;
          const wh = dy === 0 ? cs + 0.5 : t;
          ctx.fillStyle = '#26302a';
          ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          if (dx === 0) {
            for (let k = 0; k < 3; k++) ctx.fillRect(x + ((k + ((gy & 1) * 0.5)) / 3) * cs, wy, 1.4, wh);
          } else {
            for (let k = 0; k < 3; k++) ctx.fillRect(wx, y + ((k + ((gx & 1) * 0.5)) / 3) * cs, ww, 1.4);
          }
          ctx.fillStyle = '#54745c';
          if (dy < 0) ctx.fillRect(x, wy + wh - 1.6, cs + 0.5, 1.6);
          else if (dy > 0) ctx.fillRect(x, wy, cs + 0.5, 1.6);
          else if (dx < 0) ctx.fillRect(wx + ww - 1.6, y, 1.6, cs + 0.5);
          else ctx.fillRect(wx, y, 1.6, cs + 0.5);
        };
        if (!floorAt(gx, gy - 1)) wallBand(0, -1);
        if (!floorAt(gx, gy + 1)) wallBand(0, 1);
        if (!floorAt(gx - 1, gy)) wallBand(-1, 0);
        if (!floorAt(gx + 1, gy)) wallBand(1, 0);
        if (f.link) {
          const g2 = ctx.createRadialGradient(x + cs / 2, y + cs / 2, 0, x + cs / 2, y + cs / 2, cs * 1.4);
          g2.addColorStop(0, 'rgba(210,228,238,0.22)');
          g2.addColorStop(1, 'rgba(210,228,238,0)');
          ctx.fillStyle = g2;
          ctx.fillRect(x - cs, y - cs, cs * 3, cs * 3);
        }
      }
    }
  }

  private clearTierVeilChunks(releaseLamp = false): void {
    if (this.tierVeilChunks && this.tierVeilChunks.size > 0) {
      for (const e of this.tierVeilChunks.values()) {
        if (releaseLamp) releaseCanvas(e.canvas);
        else releaseTileCanvas(e.canvas);
      }
      this.tierVeilChunks.clear();
    }
    if (releaseLamp && this.tierVeilLamp) {
      releaseCanvas(this.tierVeilLamp);
      this.tierVeilLamp = undefined;
    }
  }

  private drawTierVeil(world: World, vw: number, vh: number): void {
    const tiers = world.player ? world.tiersAt(world.player.pos) : world.zone.tiers;
    if (!tiers || tiers.exposure !== 'covered' || (world.player?.tier ?? 0) !== 1) {
      this.clearTierVeilChunks(false);
      return;
    }
    const wf = world.walk;
    if (!wf?.regionAt) return;
    const ctx = this.ctx;
    const cs = (wf as { cell?: number; cellSize?: number }).cell
      ?? (wf as { cellSize?: number }).cellSize ?? 30;
    const x0 = this.cam.x, y0 = this.cam.y;

    if (typeof document !== 'undefined') {
      const zKey = (world.groundCacheToken ?? world.zone) as object;
      const chunks = (this.tierVeilChunks ??= new Map());
      if (this.tierVeilZoneKey !== zKey) {
        this.tierVeilZoneKey = zKey;
        this.clearTierVeilChunks(false);
      }
      const ver = (wf as { version?: number }).version ?? 0;
      const cellWf = isCellWalkField(wf) ? wf : null;
      const C = 480; // 16×16 cells @ 30px = exact cell-boundary alignment!
      const cx0 = Math.floor(x0 / C), cy0 = Math.floor(y0 / C);
      const cx1 = Math.floor((x0 + vw) / C), cy1 = Math.floor((y0 + vh) / C);
      const maxVeilChunks = Math.max(40, Math.max(1, cx1 - cx0 + 3) * Math.max(1, cy1 - cy0 + 3));
      let bakes = 0;
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const key = `${cx},${cy}`;
          let entry = chunks.get(key);
          if (entry && entry.v !== ver && cellWf && !cellWalkRectDirtySince(cellWf, entry.v, cx * C, cy * C, (cx + 1) * C, (cy + 1) * C)) {
            entry.v = ver;
          }
          if (!entry || entry.v !== ver) {
            if (bakes >= 3 && (!entry || !frameBakeBudgetLeft())) {
              if (entry) {
                ctx.drawImage(entry.canvas, cx * C, cy * C);
              } else {
                ctx.fillStyle = 'rgba(6,8,6,0.82)';
                ctx.fillRect(cx * C, cy * C, C, C);
              }
              continue;
            }
            bakes++;
            const bt0 = performance.now();
            const cv = entry?.canvas ?? acquireTileCanvas(C);
            if (cv.width !== C || cv.height !== C) { cv.width = C; cv.height = C; }
            const cctx = cv.getContext('2d')!;
            cctx.setTransform(1, 0, 0, 1, 0, 0);
            cctx.clearRect(0, 0, C, C);
            cctx.save();
            cctx.translate(-cx * C, -cy * C);
            this.paintTierVeilRegion(cctx, world, wf, cs, cx * C, cy * C, C, C);
            cctx.restore();
            noteFrameBakeMs(performance.now() - bt0);
            entry = { canvas: cv, v: ver };
            chunks.delete(key);
            chunks.set(key, entry);
            while (chunks.size > maxVeilChunks) {
              const oldest = chunks.keys().next().value;
              if (oldest === undefined) break;
              const old = chunks.get(oldest);
              if (old) releaseTileCanvas(old.canvas);
              chunks.delete(oldest);
            }
          } else {
            chunks.delete(key);
            chunks.set(key, entry);
          }
          ctx.drawImage(entry.canvas, cx * C, cy * C);
        }
      }
      if (!this.tierVeilLamp) {
        const lc = document.createElement('canvas');
        lc.width = 460;
        lc.height = 460;
        const lctx = lc.getContext('2d')!;
        const lp = lctx.createRadialGradient(230, 230, 0, 230, 230, 220);
        lp.addColorStop(0, 'rgba(232,220,180,0.14)');
        lp.addColorStop(1, 'rgba(232,220,180,0)');
        lctx.fillStyle = lp;
        lctx.fillRect(0, 0, 460, 460);
        this.tierVeilLamp = lc;
      }
      const pp = world.player!.pos;
      ctx.drawImage(this.tierVeilLamp, pp.x - 230, pp.y - 230);
      return;
    }

    this.paintTierVeilRegion(ctx, world, wf, cs, x0, y0, vw, vh);
    const pp = world.player!.pos;
    const lp = ctx.createRadialGradient(pp.x, pp.y, 0, pp.x, pp.y, 220);
    lp.addColorStop(0, 'rgba(232,220,180,0.14)');
    lp.addColorStop(1, 'rgba(232,220,180,0)');
    ctx.fillStyle = lp;
    ctx.fillRect(pp.x - 230, pp.y - 230, 460, 460);
  }

  /** How readable a label anchored at this POINT may be (0..1), keyed on the
   *  live canopy/roof fades over it. 1 = nothing covers the anchor (or its
   *  cover has faded open — the near-fade that reveals the body reveals the
   *  words); 0 = an opaque crown/roof conceals body and text alike. The
   *  canopy disc rule (center within radius) matches World.isShaded and the
   *  AI's shade checks — one under-a-crown contract everywhere; a crown's
   *  painted overhang past its radius covers only anchors that already read
   *  as substantially outside it. Point-based so any future world-anchored
   *  text (doodad prompts, ground marks) can ride the same gate. */
  private labelRevealAt(world: World, pos: Vec2): number {
    const L = VIS_CFG.labels;
    const invBand = 1 / (L.hideAt - L.showAt);
    const px = pos.x, py = pos.y;
    let reveal = 1;
    for (let i = 0; i < this.frameOccluders.length; i++) {
      const c = this.frameOccluders[i];
      if (c.fade <= L.showAt) continue;
      const r = c.o.radius;
      const dx = px - c.o.pos.x;
      if (dx > r || dx < -r) continue;
      const dy = py - c.o.pos.y;
      if (dy > r || dy < -r || dx * dx + dy * dy > r * r) continue;
      const v = c.fade >= L.hideAt ? 0 : (L.hideAt - c.fade) * invBand;
      if (v < reveal) {
        reveal = v;
        if (reveal <= 0) return 0;
      }
    }
    const structs = world.structures;
    if (structs.length > 0) {
      for (let i = 0; i < structs.length; i++) {
        const st = structs[i], roofs = st.roofs;
        let under = false;
        for (let j = 0; j < roofs.length; j++) {
          const r = roofs[j];
          if (px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h) { under = true; break; }
        }
        if (!under) continue;
        const fade = this.roofFade.get(st.id) ?? roofStyle(st.roofStyle).alpha;
        reveal = Math.min(reveal, clamp((L.hideAt - fade) / (L.hideAt - L.showAt), 0, 1));
        if (reveal <= 0) return 0;
      }
    }
    // THE POSITIONAL VEILS (room veil + sight veil) gate text through THE
    // LEGIBILITY KNEE (VIS_CFG.labels.veilLegible/veilConceal), not a linear
    // dimmer. A wall's half-shadow is a STANDING state — unlike the canopy/
    // roof fades above, which animate open in under a second — and a line
    // held at 50% alpha over the dark is the worst of both worlds: illegible
    // AND leaking. Below the knee the words draw WHOLE (the stroke keeps
    // bright ink readable over any dark); past it not one glyph survives
    // (the no-leak contract unchanged); between them one narrow smoothstep
    // band so a walking eye fades the line, never strobes it.
    const conceal = Math.max(this.roomVeil.veiledAt(pos), this.sightVeil.occludedAt(pos));
    if (conceal > 0) {
      const t = clamp((conceal - L.veilLegible) / (L.veilConceal - L.veilLegible), 0, 1);
      reveal = Math.min(reveal, 1 - t * t * (3 - 2 * t));
    }
    return reveal;
  }

  private labelReveals = new Map<object, number>();

  private drawLabels(world: World): void {
    if (!this.labels.length) return;
    const { ctx } = this;
    const z = this.zoom;
    const canCull = z > 0 && this.canvas.width > 0 && this.canvas.height > 0;
    const x0 = this.cam.x - 240, y0 = this.cam.y - 60;
    const x1 = this.cam.x + (canCull ? this.canvas.width / z : 0) + 240;
    const y1 = this.cam.y + (canCull ? this.canvas.height / z : 0) + 60;
    // One reveal per anchor per frame — an anchor usually wears 1-2 lines.
    const reveals = this.labelReveals;
    reveals.clear();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 3;
    let lastFont = '';
    for (let i = 0; i < this.labels.length; i++) {
      const L = this.labels[i];
      if (canCull && (L.x < x0 || L.x > x1 || L.y < y0 || L.y > y1)) continue;
      let r = reveals.get(L.key);
      if (r === undefined) { r = this.labelRevealAt(world, L.probe); reveals.set(L.key, r); }
      if (r <= 0.02) continue;
      ctx.globalAlpha = r*(L.opacity??1);
      if (L.font !== lastFont) { ctx.font = L.font; lastFont = L.font; }
      if (L.stroke) {
        if (L.opacity !== undefined) {
          ctx.save(); ctx.lineJoin='round'; ctx.lineWidth=2.6;
          ctx.strokeText(L.text, L.x, L.y); ctx.restore();
        } else ctx.strokeText(L.text, L.x, L.y);
      }
      ctx.fillStyle = L.color;
      ctx.fillText(L.text, L.x, L.y);
    }
    ctx.restore();
    reveals.clear();
    this.labels.length = 0;
  }

  // --- THE SPEECH FABRIC (vis/speech.ts): wrapped talk bubbles ---------------

  /** This frame's spoken lines — queued by the actor pass (role prompts and
   *  any future talker), drawn as bubbles in the WORD LAYER above the veils. */
  private speeches: { a: Actor; text: string; color: string; style?: SpeechStyle }[] = [];
  private speechFocusLines = new Map<Actor, NpcSpeechLine>();
  private dialogueVisibleSpeaker: Actor | null = null;
  npcDialogueAvailable: () => boolean = () => true;
  npcDialogueOwner: () => number | null = () => null;
  onNpcDialogue: ((world: World, line: NpcSpeechLine | null, focusId: number | null) => void) | null = null;
  private dialogueReaderEnabled(): boolean { return !!this.onNpcDialogue && DIALOGUE_CFG.presentation === 'dialogue'; }
  /** Per-speaker utterance clocks (sim time, so menu holds freeze the
   *  telling): when this text started arriving, or null while the veils
   *  conceal the speaker — first sight starts the telling from its first
   *  glyph. Keyed by actor; pruned the frame a speaker falls silent. */
  private speechClocks = new Map<object, {
    text: string; startedAt: number | null;
    /** Memoized wrap layout — frame-constant across a telling, so the
     *  per-word measureText walk runs once per utterance, not per frame.
     *  Text is pinned by the entry itself (replaced on change); font +
     *  maxWidth key the style, so a live tuning swap still re-wraps. */
    wrap?: { key: string; lines: string[]; flat: string; wMax: number };
    /** THE LAYOUT LAW's memory (vis/speech.ts SpeechSeatMemory): last
     *  frame's eased shift + target seat + dead-banded depth rank — the
     *  stick and the damping read it. Carried across a re-wording,
     *  dropped with the clock. Render-only, per client. */
    seat?: SpeechSeatMemory;
  }>();
  /** Wall-clock stamp of the last speech layout pass (ms) — the damping's
   *  own dt: presentation smoothing rides real time, so a bubble still
   *  settles while a menu hold freezes the sim clock the telling rides. */
  private speechLayoutAtMs = 0;

  /** Queue one SPOKEN line above an actor's head — a wrapped bubble in the
   *  speaker's ink with the typewriter reveal. Tuning folds VIS_CFG.speech
   *  ← MonsterDef.speech ← this call's style (most specific wins), under
   *  the Settings.speechTyping master switch. Role prompts feed this;
   *  names and marks stay queueLabel. */
  private queueSpeech(a: Actor, text: string, color: string, style?: SpeechStyle): void {
    this.speeches.push({ a, text: this.resolveText(text), color, style });
  }

  private drawSpeeches(world: World): void {
    // The reader sees the same body/story/concealment gates as an overhead
    // bubble, including frames after an ambient offer expires.
    const callout = [...this.speechFocusLines.values()].find(line => line.delivery === 'callout');
    const speaker = callout?.a ?? this.dialogueVisibleSpeaker;
    const visible = this.dialogueReaderEnabled() && speaker && (callout || this.labelRevealAt(world, speaker.pos) > 0.02);
    const line = visible ? callout ?? this.speechFocusLines.get(speaker) : undefined;
    // Visibility admits NEW text; it does not revoke a page already being
    // read. Reach/selection still end the conversation through world focus,
    // independently of roof fades, culling and service-panel presentation.
    this.onNpcDialogue?.(world, line?.seatId === world.localSeat?.id
      ? { ...line, text: this.resolveText(line.text) } : null,
      this.dialogueReaderEnabled() ? callout?.a.id ?? world.speechFocusTarget()?.id ?? null : null);
    if (!this.speeches.length) {
      if (this.speechClocks.size) this.speechClocks.clear();
      this.speechLayoutAtMs = 0;
      return;
    }
    const { ctx } = this;
    const typingOn = this.getSettings?.().speechTyping ?? true;
    const spoke = new Set<object>();
    // THE PLACEMENT LAW (vis/speech.ts dodgeSpeechBox): the open DOM panes'
    // rects, converted css→world through this frame's word-layer mapping —
    // fetched once per frame, and only while someone is actually speaking.
    const wv = this.wordView;
    const toWorldRect = (r: { x: number; y: number; w: number; h: number }): SpeechRect => ({
      x: r.x / wv.z + wv.ox, y: r.y / wv.z + wv.oy, w: r.w / wv.z, h: r.h / wv.z,
    });
    const panes: SpeechRect[] = (this.uiObstructions?.() ?? []).map(toWorldRect);
    if (panes.length) {
      // The canvas HOTBAR is UI too: while panes are open (the only time a
      // dodge can throw a bubble to the screen's bottom), each seat's slot
      // cluster joins the obstacle set — grouped per seat so couch flanks
      // stay two islands, never one wall. hudSlotRects is last frame's
      // ledger by construction (the HUD pass draws after the word layer) —
      // the toScreen standing tolerance, at most one frame stale. With no
      // panes open the set stays empty and placement is byte-identical.
      const bySeat = new Map<string, { x: number; y: number; w: number; h: number }>();
      for (const r of this.hudSlotRects) {
        const u = bySeat.get(r.seatId);
        if (!u) { bySeat.set(r.seatId, { x: r.x, y: r.y, w: r.w, h: r.h }); continue; }
        const x2 = Math.max(u.x + u.w, r.x + r.w), y2 = Math.max(u.y + u.h, r.y + r.h);
        u.x = Math.min(u.x, r.x); u.y = Math.min(u.y, r.y);
        u.w = x2 - u.x; u.h = y2 - u.y;
      }
      for (const u of bySeat.values()) panes.push(toWorldRect(u));
    }
    // THE VIEW: the screen's world rect inside the edge inset — the dodge's
    // slide room while panes stand, and THE LAYOUT LAW's view wall always
    // (a bubble stays on screen).
    const edge = VIS_CFG.speech.dodge.edge;
    const view: SpeechRect = {
      x: wv.ox + edge, y: wv.oy + edge,
      w: this.frameW / wv.z - edge * 2, h: this.frameH / wv.z - edge * 2,
    };
    // PHASE 1 — MEASURE. Every bubble's tuning, gate, clock, wrap and HOME
    // box (the wrap law's hang, pane-dodged) resolve before any draws, so
    // the layout sees the frame's whole company at once.
    type Row = {
      s: { a: Actor; text: string; color: string };
      t: ReturnType<typeof resolveSpeech>;
      ck: { seat?: SpeechSeatMemory }; reveal: number;
      lines: string[]; flat: string; shown: number; typing: boolean;
      boxW: number; boxH: number; tipX: number; tipY: number; bx: number; by: number;
    };
    const rows: Row[] = [];
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const s of this.speeches) {
      spoke.add(s.a);
      const t = resolveSpeech(VIS_CFG.speech,
        s.a.defId ? MONSTERS[s.a.defId]?.speech : undefined, s.style);
      // THE SAME-VIEW GATE: the bubble exists only while its SPEAKER is
      // revealed (room veil / sight veil / roofs / crowns — labelRevealAt,
      // probed at the feet). Concealment parks the clock, so the telling
      // replays whole when the player next shares the speaker's view.
      const reveal = this.labelRevealAt(world, s.a.pos);
      let ck = this.speechClocks.get(s.a);
      if (!ck || ck.text !== s.text) {
        // A re-wording keeps the speaker's SEAT (the layout's memory): the
        // bubble changes its words in place instead of dropping home and
        // re-stacking through its neighbours.
        ck = { text: s.text, startedAt: null, seat: ck?.seat };
        this.speechClocks.set(s.a, ck);
      }
      if (reveal <= 0.02) { ck.startedAt = null; continue; }
      if (ck.startedAt === null) ck.startedAt = world.time;

      ctx.font = t.font;
      // measureText depends only on (font, string), so the wrap + line
      // widths hold for the whole telling — memoize them on the clock entry
      // and the per-word measure walk runs once per utterance.
      const wk = `${t.font}\u0000${t.maxWidth}`;
      let wr = ck.wrap;
      if (!wr || wr.key !== wk) {
        const wl = wrapSpeech(s.text, t.maxWidth, str => ctx.measureText(str).width);
        let wm = 0;
        for (const ln of wl) wm = Math.max(wm, ctx.measureText(ln).width);
        wr = { key: wk, lines: wl, flat: wl.join('\n'), wMax: wm };
        ck.wrap = wr;
      }
      const lines = wr.lines;
      const flat = wr.flat;
      const typing = typingOn && !t.typingOff;
      const shown = typing
        ? revealedChars(flat, world.time - ck.startedAt, t.typing)
        : flat.length;
      // The box is sized to the WHOLE utterance from the first glyph — the
      // frame never jitters while the words arrive inside it.
      const boxW = wr.wMax + t.padX * 2;
      const boxH = lines.length * t.lineHeight + t.padY * 2;
      const tipX = s.a.pos.x, tipY = s.a.pos.y - s.a.radius - t.lift;
      const top = tipY - t.tailH - boxH;
      const left = tipX - boxW / 2;
      // THE PLACEMENT LAW: with panes open, the bubble (tail band included)
      // slides to clean ground; with none, bx/by === left/top by construction.
      let bx = left, by = top;
      if (panes.length) {
        const p = dodgeSpeechBox({ x: left, y: top, w: boxW, h: boxH + t.tailH },
          panes, view, VIS_CFG.speech.dodge.margin);
        bx = p.x; by = p.y;
      }
      rows.push({ s, t, ck, reveal, lines, flat, shown, typing, boxW, boxH, tipX, tipY, bx, by });
    }
    // PHASE 2 — THE LAYOUT LAW (vis/speech.ts layoutSpeechSeats): bubbles
    // that would cover one another stack above the front speaker's or
    // nudge aside, inside the view, each remembering its seat (the stick)
    // and easing toward a new one (the damping). One pure pass over the
    // company; the memory lives on the clocks — render-only, per client.
    if (rows.length > 0) {
      const L = VIS_CFG.speech.layout;
      // The damping's dt is the LARGER of the sim step and the wall clock:
      // presentation smoothing rides real seconds, so a bubble still
      // settles while a menu hold freezes the sim clock the telling rides —
      // and a synchronous harness drive (__game.step) still eases per
      // stepped frame, where the wall clock barely moves.
      const nowMs = performance.now();
      const wallDt = this.speechLayoutAtMs > 0 ? clamp((nowMs - this.speechLayoutAtMs) / 1000, 0, 0.1) : 0;
      const dt = Math.max(this.frameDt, wallDt);
      this.speechLayoutAtMs = nowMs;
      const ease = L.damping >= 1 ? 1 : 1 - Math.pow(1 - L.damping, dt * 60);
      const laid = layoutSpeechSeats(rows.map(r => ({
        id: r.s.a.id, tipX: r.tipX, tipY: r.tipY,
        x: r.bx, y: r.by, w: r.boxW, h: r.boxH, prev: r.ck.seat,
      })), view, panes, L, ease);
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], p = laid[i];
        r.bx = p.x; r.by = p.y;
        r.ck.seat = { dx: p.dx, dy: p.dy, tx: p.tx, ty: p.ty, rank: p.rank };
      }
      // Upper boxes draw FIRST: a stacked bubble's tail crosses the box
      // beneath it on the way to its speaker, and the lower box painting
      // later keeps its own words whole. (Disjoint boxes are order-blind.)
      rows.sort((a, b) => a.by - b.by);
    }
    // PHASE 3 — DRAW.
    for (const r of rows) {
      const { s, t, reveal, lines, flat, shown, typing, boxW, boxH, tipX, tipY, bx, by } = r;
      ctx.font = t.font;
      // ATTRIBUTION: while the speaker's tip stays below the (possibly slid)
      // box, the tail wedge stretches to it — who talks stays readable. Slid
      // past the speaker's row the wedge degenerates and a thin accent
      // leader carries the eye to the speaker instead.
      const tailTip = tipY > by + boxH + 1;
      ctx.globalAlpha = reveal;
      this.speechBubblePath(bx, by, boxW, boxH, t.cornerR,
        tailTip ? tipX : bx + boxW / 2, tailTip ? tipY : by + boxH, t.tailW, t.tailH);
      ctx.fillStyle = t.bg;
      ctx.fill();
      ctx.globalAlpha = reveal * t.edgeAlpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1;
      ctx.stroke();
      if (!tailTip) {
        // The leader: from where the box's edge faces the speaker, to them.
        const cx = bx + boxW / 2, cy = by + boxH / 2;
        const dx = tipX - cx, dy = tipY - cy;
        const sx = dx !== 0 ? (dx > 0 ? (bx + boxW - cx) / dx : (bx - cx) / dx) : Infinity;
        const sy = dy !== 0 ? (dy > 0 ? (by + boxH - cy) / dy : (by - cy) / dy) : Infinity;
        const frac = Math.min(sx, sy);
        if (isFinite(frac) && frac > 0 && frac < 1) {
          ctx.beginPath();
          ctx.moveTo(cx + dx * frac, cy + dy * frac);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = reveal;
      ctx.fillStyle = s.color;
      let before = 0; // chars consumed by earlier lines (+1 per break)
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        const vis = Math.max(0, Math.min(ln.length, shown - before));
        const frontHere = typing && shown < flat.length
          && shown >= before && shown <= before + ln.length;
        before += ln.length + 1;
        if (vis <= 0 && !frontHere) break;
        let out = ln.slice(0, vis);
        // The caret blinks on the arriving glyph — sim clock, like the reveal.
        if (frontHere && t.typing.caret && Math.floor(world.time * 3) % 2 === 0) out += '|';
        ctx.fillText(out, bx + t.padX, by + t.padY + (i + 0.5) * t.lineHeight);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // Prune clocks for anchors that fell silent — walking away (the prompt
    // nulls) restarts the telling on return, matching the conceal law.
    for (const k of [...this.speechClocks.keys()]) if (!spoke.has(k)) this.speechClocks.delete(k);
    this.speeches.length = 0;
  }

  /** One traced outline — rounded rect + the tail wedge dropping to
   *  (tipX, tipY) — so the fill and the accent stroke agree everywhere,
   *  with no seam where a separate tail would meet the box. */
  private speechBubblePath(x: number, y: number, w: number, h: number, r: number,
    tipX: number, tipY: number, tailW: number, tailH: number): void {
    const { ctx } = this;
    const bot = y + h;
    const r2 = Math.min(r, w / 2, h / 2);
    // Tail base, clamped off the rounded corners (future styles may aim it).
    const tl = speechTailBase(x, w, h, r, tipX, tailW);
    ctx.beginPath();
    ctx.moveTo(x + r2, y);
    ctx.lineTo(x + w - r2, y);
    ctx.arcTo(x + w, y, x + w, y + r2, r2);
    ctx.lineTo(x + w, bot - r2);
    ctx.arcTo(x + w, bot, x + w - r2, bot, r2);
    ctx.lineTo(tl + tailW, bot);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tl, bot);
    ctx.lineTo(x + r2, bot);
    ctx.arcTo(x, bot, x, bot - r2, r2);
    ctx.lineTo(x, y + r2);
    ctx.arcTo(x, y, x + r2, y, r2);
    ctx.closePath();
  }

  // --- FAKE-2D DEPTH: canopies above actors, proximity-faded -----------------
  // Tall doodads whose DOODAD_RULES row carries `occlude` draw AFTER the actor
  // pass: walk under a tree and its crown covers you — until you're close, when
  // it fades so your character reads through the foliage (the depth illusion
  // without a real z-axis). Fade is smoothed per doodad; enemies lurking under
  // an unfaded canopy stay hidden, which is the ambush half of the feature.
  //
  // Veil crowns use the shared local-presence law (engine/veil.ts). Patches
  // only batch the sealed backdrop; nearby crowns fade independently, with
  // the same smoothed opacity feeding labels and overhead text.
  private canopyFade = new WeakMap<object, number>();
  /** This frame's occluders with their smoothed fades — collected by
   *  drawCanopies for the label pass (one loop, two customers). */
  private frameOccluders: { o: Doodad; fade: number }[] = [];
  private frameOccluderPool: { o: Doodad; fade: number }[] = [];
  private canopyKindMeta = new Map<string, {
    hasAny: boolean;
    occ: ReturnType<typeof doodadRuleOf>['occlude'];
    veil: ReturnType<typeof doodadRuleOf>['veil'];
    name: string;
    params: Record<string, unknown>;
    staticBake: boolean;
  }>();
  /** The sealed-roof composite (vis/canopy.ts): static veil crowns flatten
   *  into chunk slices drawn at the patch's shared alpha. */
  private canopySlices = new CanopySlices();

  /** THE ROOM VEIL (vis/roomVeil.ts): interior vision confinement — inside a
   *  confining structure, the world beyond the room veils dark. */
  private roomVeil = new RoomVeil();
  /** THE STOREY FABRIC: this zone's stacked plan structures (per frame). */
  private stacked: PlacedStructure[] = [];

  /** THE SIGHT VEIL (vis/sightVeil.ts): positional occlusion shadows — from
   *  the hero's eye, every sight-blocking body (trunks, boulders, rampart
   *  lines, cave walls) throws unseen-dark behind itself. Render-only; the
   *  engine's LoS ray stays the gameplay truth. */
  private sightVeil = new SightVeil();

  /** CANOPY EYES (vis/canopyEyes.ts): the sealed roof's blinking regard —
   *  present only where nobody is near enough to check. Kinds opt in via
   *  DoodadVisualDef.canopy.eyes (the Gloamwood's oak wears it first). */
  private canopyEyesPass = new CanopyEyes();

  /** WALL EYES (vis/wallEyes.ts): live pupils for the watching shell —
   *  eyes-flagged wall regions (the Ocular's ocular_wall) seek the hero. */
  private wallEyesPass = new WallEyes();
  private drawCanopyEyes(world: World): void {
    const groups: EyedGroup[] = [];
    for (const [kind, list] of this.culled) {
      const eyes = DOODAD_VISUALS[kind]?.canopy?.eyes;
      if (eyes && list.length) groups.push({ spec: eyes, list });
    }
    if (groups.length) this.canopyEyesPass.draw(this.ctx, world, this.frameDt, groups);
  }

  private drawCanopies(world: World): void {
    const hero = world.player;
    const hx = hero.pos.x, hy = hero.pos.y, hr = hero.radius;
    const dt = this.frameDt;
    const lerpK = Math.min(1, dt * VIS_CFG.canopy.fadeRate);
    const bakeCrowns = VIS_CFG.canopy.bakeCrowns;
    const env: PaintEnv = { ctx: this.ctx, theme: world.zone.theme, time: world.time, world };
    let occCount = 0;
    this.crownBakeBudget.coldLeft = VIS_CFG.canopy.maxColdCrownsPerFrame;
    this.crownBakeBudget.samplesMinted = 0;
    this.frameOccluders.length = 0;
    const veils = world.veilIndex();
    const composite = VIS_CFG.canopy.composite && bakeCrowns
      && !VIS_ABLATE.has('canopyslices');
    this.canopySlices.begin(dt, world);
    for (let i = 0; i < this.culledAll.length; i++) {
      const o = this.culledAll[i];
      let km = this.canopyKindMeta.get(o.kind);
      if (!km) {
        const rule = doodadRuleOf(o.kind);
        const cdef = DOODAD_VISUALS[o.kind]?.canopy;
        const name = cdef?.painter ?? 'discCrown';
        km = {
          hasAny: !!(rule.occlude || rule.veil),
          occ: rule.occlude,
          veil: rule.veil,
          name,
          params: cdef?.params ?? EMPTY_PARAMS,
          staticBake: !!CANOPY_STATIC[name] && !cdef?.live,
        };
        this.canopyKindMeta.set(o.kind, km);
      }
      if (!km.hasAny) continue;
      const occ = km.occ;
      const veil = km.veil;
      const dx = hx - o.pos.x, dy = hy - o.pos.y;
      const nearReach = o.radius + hr + (occ?.pad ?? 10);
      const near = dx * dx + dy * dy < nearReach * nearReach;
      let target = near ? (occ?.alpha ?? 0.32) : 1;
      const patch = veil ? veils.patchOf(o) : null;
      let patchTarget = 1;
      if (veil && patch) {
        patchTarget = veil.cover ?? VEIL_DEFAULTS.cover;
        target = veilPresenceAlpha(veil, hero.pos, o);
      }
      const prev = this.canopyFade.get(o);
      const cur = prev ?? 1;
      let fade = cur + (target - cur) * lerpK;
      const bakeable = bakeCrowns && km.staticBake;
      let handled = false;
      // THE COMPOSITE CLAIM: a static veil crown joins its patch's slices and
      // adopts the group's shared alpha (drawn in one blit below) unless the
      // hero's near-fade legitimately pulls it away — then it draws itself.
      if (composite && bakeable && veil && patch) {
        // Keep departed crowns independent until their closing fade finishes.
        // Rejoining immediately when presence ends would visibly snap shut.
        const local = target < patchTarget || fade < patchTarget - VIS_CFG.canopy.divergeOut;
        const adopted = this.canopySlices.claim(patch, veil, o, fade, patchTarget, local);
        if (adopted !== null) { fade = adopted; handled = true; }
      }
      if (prev !== fade) this.canopyFade.set(o, fade);
      let slot = this.frameOccluderPool[occCount];
      if (!slot) {
        slot = { o, fade };
        this.frameOccluderPool[occCount] = slot;
      } else {
        slot.o = o;
        slot.fade = fade;
      }
      this.frameOccluders[occCount++] = slot;
      if (handled) continue;
      if (bakeable) {
        blitBudgetedCrown(this.ctx, o.regionTheme ?? world.zone.theme, o, km.name, km.params, fade, this.crownBakeBudget);
      } else {
        const painter = CANOPY_PAINTERS[km.name] ?? CANOPY_PAINTERS.discCrown;
        env.theme = o.regionTheme ?? world.zone.theme;
        painter(env, o, fade, km.params);
        env.theme = world.zone.theme;
      }
    }
    this.frameOccluders.length = occCount;
    // The flattened roofs: every active group's visible slices at its shared
    // alpha (missing slices bake under budget, standing in per-crown).
    this.canopySlices.draw(this.ctx, world.zone.theme, this.cam.x, this.cam.y,
      this.canvas.width / this.zoom, this.canvas.height / this.zoom);
  }

  // --- ROOF REVEAL: interiors as pseudo fog of war ----------------------------
  // Each placed structure's roof rects draw over everything in the world layer.
  // Step under one and the whole structure's roofing fades to a sliver — the
  // interior (and whoever waits inside) reveals only when YOU are inside,
  // detached from any vision/light radius. Per-structure smoothed fade.
  private roofFade = new (class {
    private readonly byStruct = new WeakMap<PlacedStructure, number>();
    private readonly byId = new Map<string, number>();
    clearFrameIds(): void { this.byId.clear(); }
    get(key: PlacedStructure | string): number | undefined {
      return typeof key === 'string' ? this.byId.get(key) : this.byStruct.get(key);
    }
    set(st: PlacedStructure, fade: number): void {
      this.byStruct.set(st, fade);
      this.byId.set(st.id, fade);
    }
  })();
  /** THE HULL LAW's per-frame roof-rect list (standing roofs — fed to the
   *  sight veil so their coverage reads solid from outside). Reused. */
  private hullRects: { x: number; y: number; w: number; h: number }[] = [];

  private updateRoofFades(world: World): void {
    this.roofFade.clearFrameIds();
    const seats = world.localHumanSeats();
    const hero = world.player;
    const dt = this.frameDt;
    const M = 8; // reveal margin: standing in a doorway already lifts the roof
    for (const st of world.structures) {
      if (!st.roofs.length) continue;
      const style = roofStyle(st.roofStyle);
      const inside = seats.length > 1
        ? st.roofs.some(r => seats.some(s =>
            !s.actor.dead
            && s.actor.pos.x > r.x - M && s.actor.pos.x < r.x + r.w + M
            && s.actor.pos.y > r.y - M && s.actor.pos.y < r.y + r.h + M))
        : st.roofs.some(r =>
            hero.pos.x > r.x - M && hero.pos.x < r.x + r.w + M
            && hero.pos.y > r.y - M && hero.pos.y < r.y + r.h + M);
      const target = inside ? 0.06 : style.alpha;
      const cur = this.roofFade.get(st) ?? style.alpha;
      const fade = cur + (target - cur) * Math.min(1, dt * 8);
      this.roofFade.set(st, fade);
    }
  }

  private drawRoofs(world: World): void {
    const { ctx } = this;
    const rL = this.cam.x - 80, rT = this.cam.y - 80;
    const rR = this.cam.x + this.viewW + 80, rB = this.cam.y + this.viewH + 80;
    this.solidRoofRects.length = 0;
    let solidAlpha = 0;
    for (const st of world.structures) {
      if (!st.roofs.length) continue;
      if (st.rect.x + st.rect.w < rL || st.rect.x > rR
        || st.rect.y + st.rect.h < rT || st.rect.y > rB) continue;
      const style = roofStyle(st.roofStyle);
      const fade = this.roofFade.get(st) ?? style.alpha;
      if (fade < 0.03) continue;
      ctx.globalAlpha = fade;
      const lit = shade(style.fill, 0.16), dark = shade(style.fill, -0.22);
      const ridgeCol = shade(style.fill, 0.3);
      for (const r of st.roofs) {
        ctx.fillStyle = style.fill;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.globalAlpha = fade * 0.55;
        if (r.w >= r.h) {
          ctx.fillStyle = lit; ctx.fillRect(r.x, r.y, r.w, r.h / 2);
          ctx.fillStyle = dark; ctx.fillRect(r.x, r.y + r.h / 2, r.w, r.h / 2);
        } else {
          ctx.fillStyle = lit; ctx.fillRect(r.x, r.y, r.w / 2, r.h);
          ctx.fillStyle = dark; ctx.fillRect(r.x + r.w / 2, r.y, r.w / 2, r.h);
        }
        // Ridge line.
        ctx.globalAlpha = fade * 0.7;
        ctx.strokeStyle = ridgeCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (r.w >= r.h) { ctx.moveTo(r.x + 3, r.y + r.h / 2); ctx.lineTo(r.x + r.w - 3, r.y + r.h / 2); }
        else { ctx.moveTo(r.x + r.w / 2, r.y + 3); ctx.lineTo(r.x + r.w / 2, r.y + r.h - 3); }
        ctx.stroke();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = style.edge;
        ctx.lineWidth = 3;
        ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
        // Batch all plank/shingle lines into one beginPath+stroke per roof rect instead of N strokes!
        ctx.lineWidth = 1;
        ctx.globalAlpha = fade * 0.45;
        ctx.beginPath();
        if (r.w >= r.h) {
          for (let x = r.x + 12; x < r.x + r.w; x += 12) {
            ctx.moveTo(x, r.y); ctx.lineTo(x, r.y + r.h);
          }
        } else {
          for (let y = r.y + 12; y < r.y + r.h; y += 12) {
            ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y);
          }
        }
        ctx.stroke();
        ctx.globalAlpha = fade;
      }
      ctx.globalAlpha = 1;
      const roofVeil = VIS_CFG.sightVeil.roofMul * fade;
      if (roofVeil > 0.02) {
        if (Math.abs(fade - style.alpha) < 0.005 && (solidAlpha === 0 || Math.abs(roofVeil - solidAlpha) < 0.005)) {
          solidAlpha = roofVeil;
          for (const r of st.roofs) this.solidRoofRects.push(r);
        } else {
          this.sightVeil.compositeOver(ctx, st.roofs, roofVeil);
        }
      }
    }
    if (this.solidRoofRects.length > 0 && solidAlpha > 0.02) {
      this.sightVeil.compositeOver(ctx, this.solidRoofRects, solidAlpha);
    }
  }

  private inViewWorld(x: number, y: number, pad: number): boolean {
    if (!this.cam || (this.viewW === undefined && !this.canvas) || !this.zoom) return true;
    const vw = this.viewW ?? this.canvas.width / this.zoom;
    const vh = this.viewH ?? this.canvas.height / this.zoom;
    return x + pad >= this.cam.x && x - pad <= this.cam.x + vw
      && y + pad >= this.cam.y && y - pad <= this.cam.y + vh;
  }

  private inWorldView(x: number, y: number, pad: number): boolean {
    const z = this.zoom;
    if (!this.canvas || !this.cam || z <= 0 || this.canvas.width <= 0 || this.canvas.height <= 0) return true;
    const vw = this.canvas.width / z, vh = this.canvas.height / z;
    return x + pad >= this.cam.x && x - pad <= this.cam.x + vw
      && y + pad >= this.cam.y && y - pad <= this.cam.y + vh;
  }

  /** Chests use the material grammar; chains, seam light and lid motion carry state. */
  private drawChests(world: World): void {
    if (!world.chests.length) return;
    const aim=this.padAim??(this.hudMouse.x>=0?this.toWorld(this.hudMouse):null);
    const cue=chestReadout(world,aim);
    for (const c of world.chests) {
      if (!this.inViewWorld(c.pos.x, c.pos.y, 96)) continue;
      if (!this.companionCuePointVisible(c.pos, c.tier ?? world.spoilStoryAt(c.pos), world)) continue;
      const age = c.openedAt === undefined ? Infinity : world.time - c.openedAt;
      const u = Math.max(0, Math.min(1, age / VIS_CFG.chestLid.seconds));
      drawTreasureChest(this.ctx, c.pos.x, c.pos.y, c.opened, 1-Math.pow(1-u,3),
        c.kind === 'objective' && !world.isChestObjectiveDone(c), world.time);
      if (!c.opened && c.kind === 'timed' && c.maxLock > 0) {
        this.drawProgressRing(c.pos.x, c.pos.y, 1-c.lockTime/c.maxLock, 'lockpick');
        if(cue?.chest===c)drawChestReadout(this.ctx,cue,c.pos,world.time);
      }
    }
  }

  /** Shrines: a form-rolled stone plinth (menhir or stepped table) carved
   *  with the buff's own runes, a gift-orb breathing over it and motes
   *  rising to meet it — dark, cracked, and orbless once drunk. Dressed in
   *  the same stone ramp the world's rock wears; never a grey rect again. */
  private drawShrines(world: World): void {
    if (!world.shrines.length) return;
    const { ctx } = this;
    const t = world.time;
    for (const s of world.shrines) {
      if (!this.inViewWorld(s.pos.x, s.pos.y, 96)) continue;
      if (!this.companionCuePointVisible(s.pos, s.tier ?? world.spoilStoryAt(s.pos), world)) continue;
      const seed = ((s.pos.x * 13 + s.pos.y * 7) | 0) >>> 0;
      const ramp = SHRINE_STONE_RAMP;
      const color = s.used ? '#4a4a52' : s.def.color;
      const x = s.pos.x, y = s.pos.y;
      drawShadow(ctx, x, y + 2, 15, 0.5);
      const menhir = hash01(seed, 9) < 0.4;
      const base = s.used ? shade(ramp.base, -0.25) : ramp.base;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((hash01(seed, 3) - 0.5) * 0.3);
      if (menhir) {
        // A standing stone, tapered, lit along the sun edge.
        ctx.fillStyle = propSurface(ctx, base, 'stone', 15);
        ctx.beginPath();
        ctx.moveTo(-9, 10); ctx.lineTo(-7, -12); ctx.lineTo(-1, -16); ctx.lineTo(7, -11); ctx.lineTo(9, 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = withAlpha(ramp.outline, 0.9);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = withAlpha(ramp.light, s.used ? 0.2 : 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-8, 8); ctx.stroke();
      } else {
        // A two-course table plinth with a chisel-lit top.
        drawSlabCourse(ctx, -13, -2, 26, 13, 3, shade(base, -0.12));
        drawSlabCourse(ctx, -10, -9, 20, 12, 2.5, base);
      }
      // Carved runes wearing the buff's color — dim ash once drunk.
      ctx.globalAlpha = s.used ? 0.25 : 0.6 + 0.25 * Math.sin(t * 2.1 + seed);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const rx = -6 + i * 6, ry = menhir ? -4 + (i % 2) * 4 : 0;
        ctx.beginPath();
        ctx.moveTo(rx - 1.6, ry + 2.4);
        ctx.lineTo(rx + (hash01(i, seed + 7) - 0.5) * 2, ry - 2.4);
        ctx.lineTo(rx + 1.8, ry + 1.2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      const relic = s.def.relic;
      if (relic) drawVotiveGift(ctx, s, t, !!this.quietHud?.matches);
      if (s.used) {
        // A spent stone keeps the seam where the light left it.
        ctx.strokeStyle = withAlpha('#1a1a20', 0.7);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 12); ctx.lineTo(x + 1, y - 4); ctx.lineTo(x - 2, y + 6);
        ctx.stroke();
      } else if (!relic) {
        // The gift: an orb breathing over the stone, motes rising to meet it.
        const oy = y - 18 + Math.sin(t * 1.6 + seed) * 1.6;
        const g = ctx.createRadialGradient(x, oy, 0, x, oy, 15);
        g.addColorStop(0, withAlpha(color, 0.34 + 0.1 * Math.sin(t * 3 + seed)));
        g.addColorStop(1, withAlpha(color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, oy, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(x, oy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = withAlpha('#ffffff', 0.75);
        ctx.beginPath(); ctx.arc(x - 1.8, oy - 2, 2, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 3; i++) {
          const cyc = (t * 0.5 + i / 3 + hash01(i, seed) * 0.2) % 1;
          ctx.globalAlpha = (1 - cyc) * 0.7;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x + Math.sin(i * 2.1 + t) * 7, y + 4 - cyc * 26, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (!this.worldOnly && !s.used && (!relic || inspectionGestureHeld())) {
        ctx.textAlign = 'center';
        ctx.font = '10px Verdana';
        ctx.fillStyle = color;
        ctx.fillText(s.def.name, x, y + 26);
      }
    }
  }

  private altarFieldCache?: Map<string, HTMLCanvasElement>;

  /** Altars: a dressed stone slab under the god's cloth runner and a burning
   *  sigil, warden stones marking the quarters of the standing field everyone
   *  inside answers to. */
  private drawAltars(world: World): void {
    if (!world.altars.length) return;
    const { ctx } = this;
    const t = world.time;
    const ramp = ALTAR_STONE_RAMP;
    const wardenFill = shade(ramp.base, -0.1);
    const footFill = shade(ramp.base, -0.14);
    const wardenStroke = withAlpha(ramp.outline, 0.8);
    for (const al of world.altars) {
      if (!this.inViewWorld(al.pos.x, al.pos.y, al.def.radius + 96)) continue;
      if (!this.companionCuePointVisible(al.pos, al.tier ?? world.spoilStoryAt(al.pos), world)) continue;
      const { color, radius, name } = al.def;
      if (!this.inWorldView(al.pos.x, al.pos.y, radius + 64)) continue;
      const kind = votiveKind(al);
      const power = kind ? votiveWake(al,t) : 0;
      const seed = ((al.pos.x * 13 + al.pos.y * 7) | 0) >>> 0;
      const x = al.pos.x, y = al.pos.y;
      // The field: a soft-edged wash, brightest at its rim (cached per color).
      if (typeof document !== 'undefined') {
        const cache = (this.altarFieldCache ??= new Map());
        let spr = cache.get(color);
        if (!spr) {
          spr = document.createElement('canvas');
          spr.width = 128;
          spr.height = 128;
          const sctx = spr.getContext('2d')!;
          const fg = sctx.createRadialGradient(64, 64, 64 * 0.4, 64, 64, 64);
          fg.addColorStop(0, withAlpha(color, 0.025));
          fg.addColorStop(0.85, withAlpha(color, 0.08));
          fg.addColorStop(1, withAlpha(color, 0));
          sctx.fillStyle = fg;
          sctx.beginPath();
          sctx.arc(64, 64, 64, 0, Math.PI * 2);
          sctx.fill();
          cache.set(color, spr);
        }
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2);
        ctx.drawImage(spr, x - radius, y - radius, radius * 2, radius * 2);
        ctx.globalAlpha = 1;
      } else {
        const fg = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius);
        fg.addColorStop(0, withAlpha(color, 0.02));
        fg.addColorStop(0.85, withAlpha(color, 0.06 + 0.02 * Math.sin(t * 2)));
        fg.addColorStop(1, withAlpha(color, 0));
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = kind ? .26 + .31*power : .4;
      ctx.strokeStyle = color;
      ctx.lineWidth = kind ? 1.4 + .55*power : 2;
      if (!kind) ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(x, y, radius, t * 0.15, t * 0.15 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      // Warden stones at the field's quarters, each holding a spark.
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.6 + (hash01(i, seed) - 0.5) * 0.3;
        const sx = x + Math.cos(a) * radius * 0.94, sy = y + Math.sin(a) * radius * 0.94;
        ctx.fillStyle = wardenFill;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 4.5, 5.5, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = wardenStroke;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = withAlpha(color, 0.5 + 0.3 * Math.sin(t * 2.4 + i));
        ctx.beginPath(); ctx.arc(sx, sy, 1.4 + 1.05*power, 0, Math.PI * 2); ctx.fill();
        if (kind && power > 0) {
          ctx.save();
          ctx.translate(sx,sy); ctx.rotate(a);
          ctx.strokeStyle=withAlpha(color,power*.84); ctx.lineWidth=1.6;
          ctx.beginPath();
          ctx.moveTo(-4,-4);ctx.lineTo(-4-7*power,0);ctx.lineTo(-4,4);ctx.stroke();
          ctx.restore();
        }
      }
      // The altar itself: foot course, slab, chisel light.
      drawShadow(ctx, x, y + 3, 15, 0.5);
      drawSlabCourse(ctx, x - ALTAR_BODY.halfWidth, y + ALTAR_BODY.offsetY - ALTAR_BODY.halfHeight,
        ALTAR_BODY.halfWidth * 2, ALTAR_BODY.halfHeight * 2, 3, footFill);
      drawSlabCourse(ctx, x - 12, y - 11, 24, 14, 2.6, ramp.base);
      // The runner: the god's color laid across the stone.
      ctx.fillStyle = withAlpha(shade(color, -0.25), 0.9);
      ctx.beginPath(); ctx.moveTo(x - 4, y - 12); ctx.lineTo(x + 4, y - 12);
      ctx.lineTo(x + 4.5, y + 7); ctx.lineTo(x + 0.5, y + 5);
      ctx.lineTo(x - 3.5, y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = withAlpha(shade(color, 0.15), 0.8);
      ctx.fillRect(x - 4, y - 13, 8, 2);
      // The sigil burning over the runner.
      const mendPhase=al.def.mend&&al.mendTimer!==undefined?clamp(1-al.mendTimer/al.def.mend.every,0,1):undefined;
      const pulse = mendPhase===undefined?0.55+0.3*Math.sin(t*2.2+seed):.35+.65*mendPhase;
      if(mendPhase!==undefined){
        const cue=VIS_CFG.altar;
        ctx.strokeStyle=withAlpha(color,cue.mendRuneAlpha);ctx.lineWidth=cue.mendRuneWidth;
        ctx.beginPath();ctx.arc(x,y-4,cue.mendRuneRadius,-Math.PI/2,-Math.PI/2+Math.PI*2*mendPhase);ctx.stroke();
      }
      ctx.strokeStyle = withAlpha(color, pulse);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y - 4, 4.6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 8.2); ctx.lineTo(x + 3.8, y - 1.4); ctx.lineTo(x - 3.8, y - 1.4);
      ctx.closePath();
      ctx.stroke();
      if (kind) drawVotiveAltar(ctx,kind,al,t,!!this.quietHud?.matches,power);
      if (this.worldOnly || (kind && !inspectionGestureHeld())) continue;
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px Verdana';
      const altarLabel=VIS_CFG.altar.label;
      ctx.strokeStyle=altarLabel.outline;ctx.lineWidth=altarLabel.width;ctx.lineJoin='round';
      ctx.strokeText(name,x,y+32);
      ctx.fillStyle=contrastGuard(color,altarLabel.outline,altarLabel.contrast,'lighter');
      ctx.fillText(name, x, y + 32);
    }
  }

  /** Zone portals: a pulsing ring with the destination written below. */
  /** The town campfire's "linger to refresh" prompt + a warm inviting ring while
   *  the player rests near it (the fire itself is a campfire doodad). */
  /** Hit scores are presentation intent only: the world's common eligibility
   * read still decides which bodies may compete. Nearest center wins stacks. */
  private speechPointerHits(world: World): ReadonlyMap<number, number> {
    const hits = new Map<number, number>();
    if (!this.speechPointerEnabled || !SPEECH_ATTENTION_CFG.pointer.enabled) return hits;
    const cursor = this.toWorld(this.hudMouse);
    if (this.lastFxSpawn.size > 512) this.lastFxSpawn.clear();
    for (const a of this.visActors) {
      if (a.dead || !a.defId || !MONSTERS[a.defId]?.npcRole) continue;
      const distance = Math.hypot(a.pos.x - cursor.x, a.pos.y - cursor.y);
      if (distance <= a.radius + SPEECH_ATTENTION_CFG.pointer.hitPadding
        && this.labelRevealAt(world, a.pos) > 0.02) hits.set(a.id, distance);
    }
    return hits;
  }

  /** THE DWELL TELL's base ring (2026-09-11, her ask): every station and
   *  interactable NPC a local hand stands in dwell range of wears the
   *  pulsing "linger" ring the town hints used to draw for a few — radius
   *  and color from its transit row (data/transit.ts 'station:<id>' /
   *  'npc:<role>'), so the FILL the ring pass draws (drawProgressRing, the
   *  same row) lands exactly on it as the dwell builds. Drawn == dwelt: the
   *  world's dwellTargetsView reads the very gates that fire. */
  private drawDwellTells(world: World): void {
    const { ctx } = this;
    const t = world.time;
    const intro = BOUNTY_BOARD_CFG.boardIntroduction;
    for (const board of world.boardIntroduction()) {
      const reveal = this.labelRevealAt(world, board.pos);
      if (reveal > 0.02) drawGlow(ctx, board.pos.x, board.pos.y, intro.radius, intro.color,
        reveal * (intro.alpha + intro.pulse * Math.sin(t * intro.hz)));
    }
    const pulse = Math.sin(t * 3);
    const cue = SPEECH_ATTENTION_CFG.cue;
    for (const d of world.speechDwellTargetsView()) {
      const reveal = this.labelRevealAt(world, d.a.pos);
      if (reveal <= 0.02) continue;
      ctx.save();
      ctx.strokeStyle = cue.color;
      ctx.lineWidth = cue.width;
      ctx.globalAlpha = reveal * (d.selected ? cue.selectedAlpha : cue.alpha);
      ctx.beginPath();
      ctx.arc(d.a.pos.x, d.a.pos.y, cue.radius, 0, Math.PI * 2);
      ctx.stroke();
      if (d.frac > 0 && d.frac < 1) {
        ctx.globalAlpha = reveal * cue.progressAlpha;
        ctx.beginPath();
        ctx.arc(d.a.pos.x, d.a.pos.y, cue.radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * d.frac);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const d of world.dwellTargetsView()) {
      const s = transitRing(d.kind);
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.1 * pulse;
      ctx.strokeStyle = s.color ?? (world.seamlessThemeAt(d.pos.x, d.pos.y, true)?.primary.accent ?? world.zone.theme.accent);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(d.pos.x, d.pos.y, s.radius + 2 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private readonly tendingHand = new TendingHand();
  private readonly counterSigns = new CounterSigns();

  private drawCampfireHint(world: World): void {
    this.tendingHand.paint(this.ctx,world);
    // The floor rings use drawDwellTells. Put the station-specific action
    // above the fixture and drive it from the same dwell clock.
    const fire = world.campfireHint();
    if(fire) paintBankingTools(this.ctx,fire.pos,fire.progress,fire.strength,fire.cooling);
    const tracker = world.trackerHint();
    if (tracker) paintTrackerGuide(this.ctx,tracker.pos,tracker.progress,tracker.strength);
    const borough = world.boroughHint();
    if (borough) drawArmOffer(this.ctx, borough.pos, world.time, borough.reach, borough.dwell);
  }

  private readonly mooringCue = new MooringCue();
  private drawExits(world: World): void {
    const { ctx } = this;
    const t = world.time;
    const RG = VIS_CFG.rings;
    // THE KINDLE's aim point: wherever aim truly lives (the pad's reticle
    // when the pad owns it, else the mouse — the elite nameplate's own
    // read); no pointer, no pointer half.
    const aim = this.padAim ?? (this.hudMouse.x >= 0 ? this.toWorld(this.hudMouse) : null);
    for (const e of world.exits) {
      if (!this.inViewWorld(e.pos.x, e.pos.y, e.radius * 3 + 260)) continue;
      if (!this.companionCuePointVisible(e.pos, 0, world)) continue;
      const locked = world.isExitLocked(e);
      // A BOUNDARY-GATE exit answers in its enclave's color (the gate row's
      // accent), not the zone's — the crossing reads as somewhere ELSE from
      // both sides of the wall. Data: data/boundaryGates.ts.
      const bg = !locked ? boundaryGateOf(e.boundary) : undefined;
      const localAccent = world.seamlessThemeAt(e.pos.x, e.pos.y, true)?.primary.accent ?? world.zone.theme.accent;
      const accent = locked ? '#6a6a72' : bg?.accent ?? localAccent;
      const pulse = locked ? 1 : 1 + 0.06 * Math.sin(t * 2.4);
      // THE KINDLE (ringKindle, VIS_CFG.rings): the portal warms as the
      // player nears or the aim point rests on its ring. The pointer half
      // honors the label law — labelRevealAt gates it, so the cursor probes
      // no veiled way the labels would keep from it (frameOccluders is the
      // canopy pass's list, one frame old here — a kindle affordance can
      // afford that; the concealment itself never depends on it, since the
      // whole face draws under the veils). A SEALED way never kindles:
      // inert is the state read, the padlock + label already speak.
      let ringKindle = 0;
      if (!locked) {
        ringKindle = clamp((RG.nearPx - dist(world.player.pos, e.pos)) / RG.nearFeather, 0, 1);
        if (ringKindle < 1 && aim) {
          const hov = clamp((e.radius + RG.hoverPad + RG.hoverFeather - dist(aim, e.pos)) / RG.hoverFeather, 0, 1);
          if (hov > ringKindle) ringKindle = Math.max(ringKindle, hov * this.labelRevealAt(world, e.pos));
        }
      }
      // Soft glow — the kindle adds a brighter breath over it
      ctx.globalAlpha = 0.12 + 0.04 * Math.sin(t * 2.4);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(e.pos.x, e.pos.y, e.radius * 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (ringKindle > 0.02) {
        drawGlow(ctx, e.pos.x, e.pos.y, e.radius * RG.hiGlowScale, accent, RG.hiGlowAlpha * ringKindle);
      }
      // Disc + double ring
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(e.pos.x, e.pos.y, e.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(e.pos.x, e.pos.y, e.radius * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(e.pos.x, e.pos.y, e.radius * 0.62 * pulse, t, t + Math.PI * 1.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
      // THE RUNE BAND (vis/runeRing.ts): carved glyphs between the two
      // rings — turning slowly while the way stands open, standing STILL
      // and dim where it is sealed (motion is the state read; carved stone
      // never throbs, only its light breathes, phase-locked to the portal's
      // own pulse).
      const bandAlpha = locked
        ? RG.dimAlpha
        : RG.runeAlpha * (1 + RG.breatheAmp * Math.sin(t * 2.4)) + RG.hiRuneBoost * ringKindle;
      drawRuneRing(ctx, e.pos.x, e.pos.y, e.radius * RG.bandFrac, accent, bandAlpha,
        locked ? 0 : t * RG.spin);
      // Destination label — queued into the post-veil label pass: a name the
      // player is entitled to read draws WHOLE above the sight veil (never a
      // half-dimmed ghost), and one the world still conceals stays concealed
      // to the last glyph (labelRevealAt, the legibility knee).
      const label = e.label;
      this.queueDestinationLabel(e, e.pos, e.pos.x, e.pos.y + e.radius + 20, label, accent, e.radius);
      if (locked) {
        // A simple padlock glyph over the disc.
        ctx.strokeStyle = '#9a9aa2';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(e.pos.x - 7, e.pos.y - 3, 14, 11);
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y - 4, 5, Math.PI, 0);
        ctx.stroke();
      } else if (bg) {
        // A small arch glyph over the disc (the padlock idiom): two jambs +
        // the span — "a gate stands here", legible at any zoom.
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(e.pos.x - 7, e.pos.y + 7);
        ctx.lineTo(e.pos.x - 7, e.pos.y - 2);
        ctx.arc(e.pos.x, e.pos.y - 2, 7, Math.PI, 0);
        ctx.lineTo(e.pos.x + 7, e.pos.y + 7);
        ctx.stroke();
      }
    }
    // DIMENSION-GATE labels (World.dimGatesView): a standing realm gate is
    // marked exactly like an exit — destination name in the realm's accent
    // under the arch — so the ascendant gate reads as "an exit to the
    // Firmament", never anonymous decor. The doodad painter keeps the art.
    for (const g of world.dimGatesView()) {
      this.queueDestinationLabel(g, g.pos, g.pos.x, g.pos.y + g.radius + 20, g.label, g.accent, g.radius);
    }
    // SEAMLESS ROAD & SEALED SEAM LABELS: name sanctuary gates, mountain passes,
    // transitional borderland signposts, and barricaded locked seams without painting a discrete teleport ring!
    if ((world.seamlessSurfaceActive && world.seamless)
      || (world.hasClientSeamlessSurface && world.clientSeamlessSeams?.length)) {
      const seenSeams = this.seenSeamsScratch;
      seenSeams.clear();
      let cachedAim: Vec2 | null | undefined = undefined;
      const seamList: Iterable<{
        key: string; aId: string; bId: string; sideOnA: string; sideOnB: string;
        style: string; flush: boolean; locked: boolean; corridorBlocked?: boolean;
        gateKind?: string; mouthA: Vec2; mouthB: Vec2;
      }> = world.seamlessSurfaceActive && world.seamless
        ? (function* () {
            for (const zid of world.seamless!.mounted.keys()) {
              for (const s of world.seamless!.atlas.seamsFor(zid)) yield s;
            }
          })()
        : world.clientSeamlessSeams!;
      for (const seam of seamList) {
        {
          if (seenSeams.has(seam.key)) continue;
          seenSeams.add(seam.key);
          if (seam.corridorBlocked) continue;
          const isPassOrGate = !seam.flush || seam.locked
            || seam.style === 'sanctuary_gate' || seam.style === 'chokepoint_pass';
          const dA = dist(world.player.pos, seam.mouthA);
          const dB = dist(world.player.pos, seam.mouthB);
          let otherId: string;
          if (seam.aId === world.zone.id) otherId = seam.bId;
          else if (seam.bId === world.zone.id) otherId = seam.aId;
          else otherId = dA <= dB ? seam.bId : seam.aId;
          const mouth = !seam.flush
            ? (dA <= dB ? seam.mouthA : seam.mouthB)
            : (seam.aId === otherId ? seam.mouthB : seam.mouthA);
          const mouthInView = this.inViewWorld(mouth.x, mouth.y, 180);
          const hasSecondBar = seam.locked && !seam.flush && dist(seam.mouthA, seam.mouthB) > 24;
          const anyBarInView = seam.locked && (
            this.inViewWorld(seam.mouthA.x, seam.mouthA.y, 180)
            || (hasSecondBar && this.inViewWorld(seam.mouthB.x, seam.mouthB.y, 180))
          );
          if (!mouthInView && !anyBarInView) continue;
          const otherDef = world.zoneMap[otherId] ?? world.clientSeamlessZones[otherId];
          if (!otherDef) continue;
          if (seam.locked && anyBarInView) {
            const gHw = seam.gateKind ? 68 : 82;
            const isTimber = seam.gateKind === 'holdfast';
            const gateSprite = baked(`seamGate|${isTimber ? 1 : 0}|${gHw}`, 24, gHw * 2 + 12, (gCtx) => {
              gCtx.fillStyle = 'rgba(0, 0, 0, 0.42)';
              gCtx.fillRect(-9, -gHw - 4, 18, gHw * 2 + 8);
              gCtx.fillStyle = isTimber ? '#4a3420' : '#26242c';
              gCtx.strokeStyle = isTimber ? '#8a6642' : '#706c7a';
              gCtx.lineWidth = 1.4;
              for (const bx of [-5, 3]) {
                gCtx.fillRect(bx, -gHw, 4, gHw * 2);
                gCtx.strokeRect(bx, -gHw, 4, gHw * 2);
              }
              for (let s = -gHw + 8; s <= gHw - 8; s += 15) {
                gCtx.fillStyle = isTimber ? '#5c4128' : '#32303a';
                gCtx.fillRect(-8, s - 2.5, 16, 5);
                gCtx.fillStyle = isTimber ? '#9e7850' : '#8c8898';
                gCtx.fillRect(-7, s - 1.5, 14, 1.6);
                gCtx.fillStyle = '#b4b0be';
                gCtx.fillRect(-4, s - 1, 2, 2);
                gCtx.fillRect(4, s - 1, 2, 2);
              }
            });
            const drawMouthBar = (mPt: Vec2, side: string): void => {
              if (!this.inViewWorld(mPt.x, mPt.y, gHw + 24)) return;
              const isVert = side === 'e' || side === 'w';
              const hw = 12;
              const hh = gHw + 6;
              if (isVert) {
                ctx.drawImage(gateSprite, mPt.x - hw, mPt.y - hh, hw * 2, hh * 2);
              } else {
                ctx.save();
                ctx.translate(mPt.x, mPt.y);
                ctx.rotate(Math.PI * 0.5);
                ctx.drawImage(gateSprite, -hw, -hh, hw * 2, hh * 2);
                ctx.restore();
              }
            };
            drawMouthBar(seam.mouthA, seam.sideOnA);
            if (hasSecondBar) drawMouthBar(seam.mouthB, seam.sideOnB);
            if (mouthInView) {
              ctx.fillStyle = 'rgba(18, 18, 22, 0.82)';
              ctx.fillRect(mouth.x - 9, mouth.y - 5, 18, 15);
              ctx.strokeStyle = '#c2c0ca';
              ctx.lineWidth = 2.2;
              ctx.strokeRect(mouth.x - 7, mouth.y - 3, 14, 11);
              ctx.beginPath();
              ctx.arc(mouth.x, mouth.y - 4, 5, Math.PI, 0);
              ctx.stroke();
            }
          }
          if (!mouthInView) continue;
          let shouldLabel = isPassOrGate;
          if (!shouldLabel) {
            if (cachedAim === undefined) {
              cachedAim = this.padAim ?? (this.hudMouse.x >= 0 ? this.toWorld(this.hudMouse) : null);
            }
            const caption = { x: mouth.x, y: mouth.y + 34 };
            shouldLabel = destinationLabelVisible('near', cachedAim, mouth, caption, 38)
              || this.couchAims.some(a => destinationLabelVisible('near', a, mouth, caption, 38));
          }
          if (!shouldLabel) continue;
          // THE ENTRY LAW: destination name is earned by visit or survey (and !veiled).
          const uncharted = !!otherDef.veiled || (!world.visited.has(otherId) && !world.surveyed.has(otherId));
          const sub = !uncharted && otherDef.objective.kind === 'waves' && otherDef.objective.waves === 0
            ? 'endless' : `Lv ${otherDef.level}`;
          const baseLabel = uncharted ? `Uncharted · Lv ${otherDef.level}` : `${otherDef.name} · ${sub}`;
          const label = seam.locked ? `${baseLabel} — sealed` : baseLabel;
          const accent = seam.locked ? '#8a8a94' : (uncharted ? '#a8a096' : otherDef.theme.accent);
          if (isPassOrGate) {
            if (dist(world.player.pos, mouth) <= 175) {
              this.queueLabelAt(seam, mouth, mouth.x, mouth.y + 34, label, accent, { font: 'bold 12px Verdana' });
            } else {
              this.queueDestinationLabel(seam, mouth, mouth.x, mouth.y + 34, label, accent, 42);
            }
          } else {
            this.queueLabelAt(seam, mouth, mouth.x, mouth.y + 34, label, accent, { font: 'bold 12px Verdana' });
          }
        }
      }
    }
    // Dwell progress rings — every "linger to act" family (exit portals, cave
    // mouths, realm gates, doors, toll keepers, descent platforms, …) feeds ONE
    // pass; each ring's radius/width/color is its transit KIND's data row
    // (data/transit.ts), color falling back to the zone theme's accent.
    for (const site of world.holdSignals()) drawHoldSignal(ctx,site,world.time);
    this.memorialRings.length=0;
    for (const ring of world.dwellRingsView(false)) {
      if (this.liminal.offer(world,ring)) continue;
      if(ring.kind==='corpse_reclaim'){this.memorialRings.push(ring);continue;}
      const ringAccent = (world.seamlessSurfaceActive && world.seamless
        ? world.seamless.mounted.get(world.seamless.regionIdAt(ring.pos.x, ring.pos.y) ?? '')?.def.theme.accent
        : undefined) ?? world.zone.theme.accent;
      this.drawProgressRing(ring.pos.x, ring.pos.y, ring.frac, ring.kind, ringAccent, ring.pips);
    }
    // MAKE LANDFALL — direction follows the streamed shore. Keep its name on inspection.
    if (world.sailing || this.mooringCue.active) {
      this.mooringCue.draw(ctx,world,this.padAim ?? (this.hudMouse.x>=0 ? this.toWorld(this.hudMouse) : null));
    }
    // Keep the price available before the dwell commits. Inspect either end of the parley for its full terms.
    const tp = world.holdfastTollPrompt();
    if (tp) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px Verdana';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      const cursor = this.padAim ?? this.toWorld(this.hudMouse);
      const inspect = [tp.keeper,tp.stand].some(p => Math.hypot(p.x-cursor.x,p.y-cursor.y) <= 18);
      const label = inspect ? tp.text : tp.glyph + ' ' + tp.amount;
      const x = inspect ? tp.pos.x : tp.stand.x, y = inspect ? tp.pos.y : tp.stand.y - 27;
      ctx.strokeText(label,x,y);
      ctx.fillStyle = tp.color;
      ctx.fillText(label,x,y);
    }
  }

  /** Trace a circle / square / triangle / crescent / sector area outline
   *  (aoeShape values). */
  /** Append a registered area figure to the current path — delegates to
   *  THE AOE TRACER (vis/aoeTrace.ts), the one path builder every painter
   *  and voice shares with the engine's inAoe. */
  private traceAoe(x: number, y: number, radius: number, shape?: number, facing = 0, arcRad?: number): void {
    traceAoePath(this.ctx, x, y, radius, shape, facing, arcRad);
  }

  private zoneVisualScratch?: SkillFieldVisual;

  private drawZones(world: World): void {
    const { ctx } = this;
    const zScale = this.zoom;
    const canCull = !!(this.canvas && this.cam && zScale > 0 && this.canvas.width > 0 && this.canvas.height > 0);
    const vw = canCull ? this.canvas.width / zScale : 0;
    const vh = canCull ? this.canvas.height / zScale : 0;
    const shakePad = canCull ? 8 + Math.abs(world.shake ?? 0) : 0;
    const vx0 = canCull ? this.cam.x - shakePad : -Infinity;
    const vy0 = canCull ? this.cam.y - shakePad : -Infinity;
    const vx1 = canCull ? this.cam.x + vw + shakePad : Infinity;
    const vy1 = canCull ? this.cam.y + vh + shakePad : Infinity;

    // TELEGRAPHED LEAPS (LeapDelivery.telegraph): a diving body's landing
    // ring, painted at its dest for the whole flight — the un-exploded-disc
    // grammar (outline + faint fill) firming through the drop, so a stoop
    // reads exactly as urgently as it is. Drawn where it WILL land: the
    // leap's own interpolation guarantees the arrival.
    const actors = (world.seamlessSurfaceActive && world.seamlessAwakeActors.length > 0)
      ? world.seamlessAwakeActors
      : world.actors;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      const L = a.leap;
      if (!L?.telegraph || a.dead) continue;
      const lr = L.radius + 4;
      if (canCull && (L.dest.x + lr < vx0 || L.dest.x - lr > vx1 || L.dest.y + lr < vy0 || L.dest.y - lr > vy1)) continue;
      const t = Math.max(0, Math.min(1, 1 - L.timer / L.total));
      ctx.beginPath();
      ctx.arc(L.dest.x, L.dest.y, L.radius, 0, Math.PI * 2);
      ctx.strokeStyle = L.telegraph.color;
      ctx.globalAlpha = 0.45 + 0.35 * t;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 0.07 + 0.15 * t;
      ctx.fillStyle = L.telegraph.color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const anc of world.temporalAnchors ?? []) {
      if (!this.companionCuePointVisible(anc.pos, anc.tier ?? 0, world)) continue;
      const ar = 30;
      if (canCull && (anc.pos.x + ar < vx0 || anc.pos.x - ar > vx1 || anc.pos.y + ar < vy0 || anc.pos.y - ar > vy1)) continue;
      ctx.save();
      if (anc.snapBack && anc.casterId >= 0 && typeof world.actorById === 'function') {
        const host = world.actorById(anc.casterId);
        const live = host ? (world.seats?.find(s => s.home === host)?.actor ?? host) : undefined;
        if (live && !live.dead && !live.downed && (live.tier ?? 0) === (anc.tier ?? 0)) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = anc.color;
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(anc.pos.x, anc.pos.y);
          ctx.lineTo(live.pos.x, live.pos.y);
          ctx.stroke();
          ctx.setLineDash(EMPTY_DASH);
        }
      }
      ctx.globalAlpha = 1;
      drawAnchorClock(ctx,anc);
      ctx.restore();
    }
    const remote = world.remoteSkillFields;
    const rawZones = world.zones ?? [];
    const paintRim = (rim: CrucibleRim) => {
      if (!this.companionCuePointVisible(rim.pos,rim.tier,world)) return;
      const reach = rim.radius * 1.5;
      if (canCull && !rim.seg && (rim.pos.x+reach<vx0 || rim.pos.x-reach>vx1 || rim.pos.y+reach<vy0 || rim.pos.y-reach>vy1)) return;
      drawCrucibleRim(ctx,rim,world.time);
    };
    if (world.remoteCrucibleRims) {
      for (const rim of world.remoteCrucibleRims) paintRim(rim);
    } else if (!remote) {
      for (const z of rawZones) {
        if (!z.domain?.law || !z.exploded || z.linger<=0 || z.delay>0) continue;
        paintRim({ kind:z.domain.law.kind, pos:z.pos, radius:z.radius, color:z.color,
          tier:z.tier ?? z.caster?.tier ?? 0, shape:z.shape, facing:z.facing, arcRad:z.arcRad, seg:z.seg });
      }
    }
    const total = remote ? remote.length : rawZones.length;
    if (!total) return;
    const scratch: SkillFieldVisual = (this.zoneVisualScratch ??= {
      skillId: '', pos: { x: 0, y: 0 }, radius: 0, color: '', shape: 0, facing: 0,
      delay: 0, exploded: false, linger: 0, tier: 0, telegraph: 1,
    });
    for (let zi = 0; zi < total; zi++) {
      let z: SkillFieldVisual;
      if (remote) {
        z = remote[zi];
      } else {
        const rz = rawZones[zi];
        const tier = rz.tier ?? rz.caster.tier ?? 0;
        if (!rz.hitAll && !this.companionCuePointVisible(rz.pos, tier, world)) continue;
        if (canCull) {
          const ext = rz.radius * meridianReach(rz.meridian) * Math.max(2, rz.pulse ? rz.pulse.radiusMult + 0.1 : 0) + 20;
          let minX = rz.pos.x - ext, maxX = rz.pos.x + ext;
          let minY = rz.pos.y - ext - rz.radius * 0.7, maxY = rz.pos.y + ext;
          if (rz.seg) {
            minX = Math.min(rz.seg.ax, rz.seg.bx) - ext;
            maxX = Math.max(rz.seg.ax, rz.seg.bx) + ext;
            minY = Math.min(rz.seg.ay, rz.seg.by) - ext;
            maxY = Math.max(rz.seg.ay, rz.seg.by) + ext;
          }
          if (!rz.exploded && rz.lobFrom) {
            minX = Math.min(minX, rz.lobFrom.x - 16);
            maxX = Math.max(maxX, rz.lobFrom.x + 16);
            minY = Math.min(minY, rz.lobFrom.y - 290, rz.pos.y - 290);
            maxY = Math.max(maxY, rz.lobFrom.y + 16);
          }
          if (maxX < vx0 || minX > vx1 || maxY < vy0 || minY > vy1) continue;
        }
        scratch.mendPhase = fieldMendPhase(rz);
        scratch.mendAge = fieldMendAge(rz);
        scratch.skillId = rz.skillVisualId ?? rz.inst.def.id;
        scratch.forecastFx = rz.forecastFx;
        scratch.pos = rz.pos;
        scratch.radius = rz.radius;
        scratch.color = rz.color;
        scratch.foliarElement = rz.foliarElement;
        scratch.meridian = rz.meridian;
        scratch.shape = rz.shape;
        scratch.facing = rz.facing;
        scratch.delay = rz.delay;
        scratch.exploded = rz.exploded;
        scratch.linger = rz.linger;
        scratch.strength = rz.fieldStrength;
        scratch.flowAt = undefined;
        scratch.tier = tier;
        scratch.hitAll = rz.hitAll;
        scratch.telegraph = (rz.inst.def.delivery as { telegraph?: number }).telegraph ?? 1;
        scratch.arcRad = rz.arcRad;
        scratch.edge = rz.edge;
        scratch.edgeFrac = rz.edgeFrac;
        scratch.delay0 = rz.delay0;
        scratch.onGround = rz.onGround;
        scratch.seg = rz.seg;
        scratch.armed = !!(rz.armed || (rz.aftershock && world.time >= rz.aftershock.readyAt) || (rz.roulette && world.time < rz.roulette.armedUntil));
        scratch.volatile = !!rz.volatile;
        scratch.lobFrom = rz.lobFrom;
        scratch.lobArc = rz.lobArc;
        scratch.pulse = rz.pulse;
        z = scratch;
      }
      if (remote) {
        if (!z.hitAll && !this.companionCuePointVisible(z.pos, z.tier, world)) continue;
        if (canCull) {
          const ext = z.radius * meridianReach(z.meridian) * Math.max(2, z.pulse ? z.pulse.radiusMult + 0.1 : 0) + 20;
          let minX = z.pos.x - ext, maxX = z.pos.x + ext;
          let minY = z.pos.y - ext - z.radius * 0.7, maxY = z.pos.y + ext;
          if (z.seg) {
            minX = Math.min(z.seg.ax, z.seg.bx) - ext;
            maxX = Math.max(z.seg.ax, z.seg.bx) + ext;
            minY = Math.min(z.seg.ay, z.seg.by) - ext;
            maxY = Math.max(z.seg.ay, z.seg.by) + ext;
          }
          if (!z.exploded && z.lobFrom) {
            minX = Math.min(minX, z.lobFrom.x - 16);
            maxX = Math.max(maxX, z.lobFrom.x + 16);
            minY = Math.min(minY, z.lobFrom.y - 290, z.pos.y - 290);
            maxY = Math.max(maxY, z.lobFrom.y + 16);
          }
          if (maxX < vx0 || minX > vx1 || maxY < vy0 || minY > vy1) continue;
        }
      }
      // FISSURE FRACTURES (Zone.seg): the crack IS the hitbox — a jagged
      // line the capsule's width, not a disc. The field's layout seed keeps every frame's crack the
      // same crack. Volatile segments run hot; armed aftershock segments
      // glow gold for the run-over game.
      if (z.seg) {
        const s = z.seg;
        const dx = s.bx - s.ax, dy = s.by - s.ay;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const seed = (z.layoutSeed ?? 0) % Math.PI;
        const armed = z.exploded && z.linger > 0 && z.armed;
        const hot = z.volatile && z.exploded && z.linger > 0;
        ctx.beginPath();
        ctx.moveTo(s.ax, s.ay);
        for (let k = 1; k <= 3; k++) {
          const t = k / 4;
          const off = Math.sin(seed + k * 2.4) * z.radius * 0.55;
          ctx.lineTo(s.ax + dx * t + nx * off, s.ay + dy * t + ny * off);
        }
        ctx.lineTo(s.bx, s.by);
        if (!z.exploded) {
          ctx.strokeStyle = z.color;
          ctx.globalAlpha = 0.4;
          ctx.lineWidth = 2;
        } else if (armed) {
          // ARMED (Tectonic Echoes / the waltz): a LIGHTER gradient of the
          // skill's own color, gently pulsing — readable as "step here",
          // never a palette hijack.
          ctx.strokeStyle = shade(z.color, 0.45);
          ctx.globalAlpha = 0.55 + 0.25 * Math.sin(world.time * 5 + seed);
          ctx.lineWidth = Math.max(3, z.radius * 0.65);
        } else if (hot) {
          // VOLATILE (Volcanic Heart): the live sections run a DARKER shade
          // of the same skill color — banked heat, not a second skin.
          ctx.strokeStyle = shade(z.color, -0.3);
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = Math.max(3, z.radius * 0.55);
        } else {
          ctx.strokeStyle = z.color;
          ctx.globalAlpha = 0.5;
          ctx.lineWidth = Math.max(3, z.radius * 0.5);
        }
        ctx.stroke();
        // The molten heart: a thin pale core down the same jag — in the
        // skill's own family, brightest where the crack is armed.
        if (z.exploded) {
          ctx.globalAlpha = armed ? 0.7 : 0.45;
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = shade(z.color, armed ? 0.85 : 0.7);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        drawSkillField(ctx, z, world.time);
        continue;
      }
      if (z.meridian) {
        ctx.save();
        shapeMeridian(ctx,z.pos,z.radius,z.meridian,world.time,z.color);
      }
      ctx.beginPath();
      this.traceAoe(z.pos.x, z.pos.y, z.radius, z.shape, z.facing, z.arcRad);
      if (!z.exploded) {
        // Telegraph: filling outline (a GROUNDED strike keeps only a
        // whisper of the disc — the roil below is its word).
        ctx.strokeStyle = z.color;
        ctx.globalAlpha = z.onGround ? 0.26 : 0.7;
        ctx.lineWidth = z.onGround ? 1.2 : 2;
        ctx.stroke();
        if (z.onGround) {
          // THE GROUNDED STRIKE's telegraph (StormDelivery.onGround — the
          // Cistern Crone's boil, THE BROIL LAW as a boss verb): the water
          // BROILS, not the ring — the geyser fabric's one roil over exactly
          // the disc's cells that wear a named ground (render/vis/boilLayer.ts,
          // the same cells World.updateZones will bite; the dry shore inside
          // the ring stays unroiled because it stays spared), the ramp piling
          // up as the countdown runs out. Drawn on the caster's own story only
          // — the lid over a cistern shows a surface walker nothing of the
          // water below.
          if (isCellWalkField(world.walk) && (world.player?.tier ?? 0) === z.tier) {
            const wfz = world.walk;
            const vw = this.canvas.width / this.zoom, vh = this.canvas.height / this.zoom;
            const cells = groundedCellsIn(wfz, z.pos, z.radius, z.onGround,
              { x0: this.cam.x - wfz.cell, y0: this.cam.y - wfz.cell, x1: this.cam.x + vw + wfz.cell, y1: this.cam.y + vh + wfz.cell });
            const fuse = z.telegraph;
            ctx.save();
            drawBoilCells(ctx, cells, wfz.cell, boilRamp(z.delay, fuse), world.time);
            ctx.restore();
            ctx.globalAlpha = 1;
          }
        } else if (z.edgeFrac) {
          // EDGE BAND (the inheritance law): only the ring that will
          // bite washes — the safe eye stays clean at the telegraph,
          // matching the detonation's spare test (drawn == tested).
          ctx.save(); clipSkillField(ctx, z);
          ctx.globalAlpha = 0.15;
          ctx.fillStyle = z.color;
          ctx.beginPath();
          this.traceAoe(z.pos.x, z.pos.y, z.radius, z.shape, z.facing, z.arcRad);
          ctx.fill(); ctx.restore();
        } else {
          ctx.globalAlpha = 0.15;
          ctx.fillStyle = z.color;
          ctx.fill();
        }
        // LOBBED SHOT (Zone.lobFrom — StormDelivery.lob): the incoming comet,
        // flown caster → landing ring across this strike's own countdown. A
        // top-down parabola: the head lifts off the chord by a 4t(1−t) apex
        // and swells as it comes down — you watch each shot leave the engine
        // that threw it. Render-only; the telegraph disc is the tested truth.
        if (z.lobFrom && z.delay0 && z.delay0 < 100 && z.delay <= z.delay0) {
          const t = 1 - z.delay / z.delay0;
          const fx = z.lobFrom.x, fy = z.lobFrom.y;
          const dxl = z.pos.x - fx, dyl = z.pos.y - fy;
          const apex = Math.min(280, Math.max(46, Math.hypot(dxl, dyl) * (z.lobArc ?? 0.32)));
          const lift = 4 * t * (1 - t) * apex;
          const hx = fx + dxl * t, hy = fy + dyl * t - lift;
          const tt = Math.max(0, t - 0.09);
          const tlift = 4 * tt * (1 - tt) * apex;
          ctx.globalAlpha = 0.3 + 0.5 * t;
          ctx.strokeStyle = z.color;
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(fx + dxl * tt, fy + dyl * tt - tlift);
          ctx.lineTo(hx, hy);
          ctx.stroke();
          const hr = 3 + 3.5 * t;
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = z.color;
          ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffe9c8';
          ctx.beginPath(); ctx.arc(hx, hy, hr * 0.45, 0, Math.PI * 2); ctx.fill();
        }
      } else if (z.edge && z.edge > 0.02) {
        ctx.save(); clipSkillField(ctx, z);
        // Fill-in cage (Pillar of Flame / Wildfire Sweep): only the closing
        // band burns — CLIPPED to the zone's faced shape, so a crescent
        // fill-in draws a crescent band, never a whole phantom circle.
        const mid = z.radius * (1 + z.edge) / 2;
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = z.color;
        ctx.lineWidth = Math.max(3, z.radius * (1 - z.edge));
        ctx.beginPath();
        if (z.shape === AOE_SHAPE.crescent || z.shape === AOE_SHAPE.sector) {
          const half = (z.arcRad ?? 110 * Math.PI / 180) / 2;
          ctx.arc(z.pos.x, z.pos.y, mid, z.facing - half, z.facing + half);
        } else {
          // SHAPE-TRUE band (the Pillar of Flame QA): a square cage closes
          // as a square, a triangle as a triangle — the band strokes the
          // zone's own shape at the closing scale, matching the engine's
          // zoneHoleSpares test (drawn == tested, both directions).
          this.traceAoe(z.pos.x, z.pos.y, mid, z.shape, z.facing, z.arcRad);
        }
        ctx.stroke();
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        this.traceAoe(z.pos.x, z.pos.y, z.radius, z.shape, z.facing, z.arcRad);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save(); clipSkillField(ctx, z);
        ctx.beginPath();
        this.traceAoe(z.pos.x, z.pos.y, z.radius, z.shape, z.facing, z.arcRad);
        ctx.globalAlpha = fieldProfile(z.skillId) ? 0.085 : 0.22;
        ctx.fillStyle = z.color;
        ctx.fill();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (!z.exploded && z.forecastFx && !z.onGround && !z.edgeFrac) {
        const maxLife = Math.max(.001, z.delay0 ?? z.telegraph);
        if (drawEffectVoice(ctx, z.forecastFx, { pos: z.pos, radius: z.radius, color: z.color, life: z.delay, maxLife }, Math.max(0, Math.min(1, z.delay / maxLife)))) continue;
      }
      if (z.onGround && isCellWalkField(world.walk) && (world.player?.tier ?? 0) === z.tier) {
        const cells = groundedCellsIn(world.walk, z.pos, z.radius, z.onGround);
        ctx.save(); ctx.beginPath();
        for (const cell of cells) ctx.rect(cell.x - world.walk.cell / 2, cell.y - world.walk.cell / 2, world.walk.cell, world.walk.cell);
        ctx.clip();
        if (z === scratch) {
          const savedGround = z.onGround;
          z.onGround = undefined;
          drawSkillField(ctx, z, world.time);
          z.onGround = savedGround;
        } else {
          drawSkillField(ctx, { ...z, onGround: undefined }, world.time);
        }
        ctx.restore();
      } else drawSkillField(ctx, z, world.time);
      if (z.meridian) ctx.restore();
      // Trace the next beat at its own radius, outside the opening slam's ink mask.
      if (z.exploded && z.pulse && z.pulse.left > 0 && z.linger > 0) {
        const g = Math.max(0, Math.min(1, 1 - (z.pulse.next - world.time) / 0.45));
        const radius = z.radius * z.pulse.radiusMult;
        ctx.save();
        ctx.strokeStyle = shade(z.color, 0.45);
        ctx.globalAlpha = 0.14 + 0.55 * g;
        ctx.lineWidth = 1.5 + 2.5 * g;
        if (z.meridian) ctx.stroke(meridianOutline(z.meridian, world.time, z.pos, radius));
        else {
          ctx.beginPath();
          this.traceAoe(z.pos.x, z.pos.y, radius, z.shape, z.facing, z.arcRad);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  private flashInView(f: { convoyCrossing?: Vec2; meridian?: import('../engine/meridian').Meridian; movement?: import('../engine/skillMovementVisual').MovementTrail; lightning?: import('../engine/lightningVisual').LightningTrace; companionCue?: CompanionCueFlash; feedingCue?: FeedingTransfer; pos: Vec2; radius: number; bolt?: boolean; meteor?: boolean }, shake = 0): boolean {
    const zScale = this.zoom;
    if (!this.canvas || !this.cam || !(zScale > 0) || this.canvas.width <= 0 || this.canvas.height <= 0) return true;
    const pad = 8 + Math.abs(shake);
    const vx0 = this.cam.x - pad, vy0 = this.cam.y - pad;
    const vx1 = this.cam.x + this.canvas.width / zScale + pad;
    const vy1 = this.cam.y + this.canvas.height / zScale + pad;
    if (f.lightning) return true;
    if (f.movement) {
      const pts = f.movement.points;
      if (!pts.length) return false;
      const mPad = Math.max(f.radius * 2, 48) + 24;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < pts.length; i++) {
        const px = pts[i].x, py = pts[i].y;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      return !(maxX + mPad < vx0 || minX - mPad > vx1 || maxY + mPad < vy0 || minY - mPad > vy1);
    }
    const ext = Math.max(f.radius * Math.max(2.2, meridianReach(f.meridian)), 48) + 24;
    let minX = f.pos.x - ext - (f.meteor ? 160 : 0), maxX = f.pos.x + ext;
    let minY = f.pos.y - ext - (f.bolt ? 550 : f.meteor ? 490 : 0), maxY = f.pos.y + ext;
    if (f.convoyCrossing) {
      minX = Math.min(minX, f.convoyCrossing.x - ext); maxX = Math.max(maxX, f.convoyCrossing.x + ext);
      minY = Math.min(minY, f.convoyCrossing.y - ext); maxY = Math.max(maxY, f.convoyCrossing.y + ext);
    }
    if (f.feedingCue) {
      minX = Math.min(minX, f.feedingCue.to.x - 32);
      maxX = Math.max(maxX, f.feedingCue.to.x + 32);
      minY = Math.min(minY, f.feedingCue.to.y - 32);
      maxY = Math.max(maxY, f.feedingCue.to.y + 32);
    }
    if (f.companionCue?.from) {
      minX = Math.min(minX, f.companionCue.from.x - 32);
      maxX = Math.max(maxX, f.companionCue.from.x + 32);
      minY = Math.min(minY, f.companionCue.from.y - 32);
      maxY = Math.max(maxY, f.companionCue.from.y + 32);
    }
    return !(maxX < vx0 || minX > vx1 || maxY < vy0 || minY > vy1);
  }

  /** Ground-qualified impacts share the warning's wet-cell and story gates. */
  private drawTerrainFlash(f: World['flashes'][number], world: World): void {
    if (!this.flashInView(f, world.shake ?? 0)) return;
    if (!f.onGround) { this.drawFlash(f, true); return; }
    if (!isCellWalkField(world.walk) || (world.player?.tier ?? 0) !== (f.recoveryCueTier ?? 0)) return;
    const { ctx } = this, cells = groundedCellsIn(world.walk, f.pos, f.radius, f.onGround);
    if (!cells.length) return;
    ctx.save(); ctx.beginPath();
    for (const cell of cells) ctx.rect(cell.x - world.walk.cell / 2, cell.y - world.walk.cell / 2, world.walk.cell, world.walk.cell);
    ctx.clip(); this.drawFlash(f, true); ctx.restore();
  }

  /** The coalescing death-burst: a GATHER of inward-spiraling motes + a brightening core +
   *  a warning ring (the escape window), then a glowing tracking ORB with a wisp + an arming
   *  blink. The implosion pop + the final blast render via the flashes loop (no code here). */
  private drawDeathBursts(world: World): void {
    const { ctx } = this;
    const t = world.time, tMs = t * 1000;
    // A burst can hit opposing bodies on its own floor. One exposed local
    // hero keeps the shared warning bright, including a possessed body.
    // Unknown team or floor on older hosts gives no exemption on that basis.
    const heroes = world.couchHeroes();
    const bc = VIS_CFG.deathBurst;
    for (const b of world.deathBurstsView()) {
      // Refuse non-finite work (same contract as drawFlash): the gradient
      // calls below are the ONE canvas surface that THROWS on a bad number
      // (arcs merely no-op), and a single poisoned burst — baked from a dying
      // actor, or snapshot-fed on a co-op client — must skip, not take the
      // whole frame loop down with it.
      if (!Number.isFinite(b.pos.x + b.pos.y + b.radius + b.t + b.coalesce)) continue;
      if (!this.inWorldView(b.pos.x, b.pos.y, b.radius + 64)) continue;
      if (b.tier !== undefined && !heroes.some(h => storyPointVisible(world, b.pos, b.tier, this.stacked, h.tier))) continue;
      // The whole burst is drawn in ONE element colour (b.color = DAMAGE_COLOR[type]) so the
      // hue alone tells the player the damage type — and what resistance/armour to dress.
      // Kept deliberately sparse: a danger ring + a core, not a particle storm, so the read
      // stays clean even with several bursts on screen.
      // SPARED = this burst cannot touch anyone we draw for. Its command cues
      // (danger ring, arming blink) take the sparedAlpha/sparedWidth/sparedDash
      // haircut below; body cues and the colour stay untouched.
      const spared = heroes.every(h => h.team === b.team || (b.tier !== undefined && h.tier !== b.tier));
      if (b.phase === 'gather') {
        // 0→1 coalesce progress; a zero-coalesce burst (possible only through
        // poisoned data — the stat floor keeps real ones > 0) draws fully
        // gathered rather than dividing 0/0.
        const g = b.coalesce > 0 ? Math.min(1, b.t / b.coalesce) : 1;
        // PRIMARY CUE: the blast-radius danger ring — "leave this circle". Legible from the
        // first frame (when escape time is greatest) and still firms up (wider, brighter) as
        // the pop nears, so the avoidance read sharpens with the threat.
        // (×1 in the hostile case — byte-identical to the classic ring.)
        if (spared) ctx.setLineDash(bc.sparedDash);
        ctx.globalAlpha = (0.4 + 0.35 * g) * (spared ? bc.sparedAlpha : 1);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = (2 + 1.5 * g) * (spared ? bc.sparedWidth : 1);
        ctx.beginPath(); ctx.arc(b.pos.x, b.pos.y, b.radius, 0, Math.PI * 2); ctx.stroke();
        if (spared) ctx.setLineDash([]);
        // Just a few motes spiralling inward — enough to read "energy gathering", not a swarm.
        ctx.fillStyle = b.color;
        for (let k = 0; k < 6; k++) {
          const seed = Math.sin(b.pos.x * 0.7 + b.pos.y * 1.3 + k * 2.3) * 0.5 + 0.5; // deterministic per (pos,k)
          const R = b.radius * 0.85 * (1 - g) + 4;          // tighten inward as g→1
          const a = seed * Math.PI * 2 + t * 2.5 + g * 7;   // accelerating spin
          ctx.globalAlpha = 0.2 + 0.5 * g;
          drawDeathBurstMark(ctx, b.impactFx, b.pos.x + Math.cos(a)*R, b.pos.y + Math.sin(a)*R, a + Math.PI, 3 + 2*g);
        }
        // Brightening element core — the concentrating energy at ground zero.
        const cr = (3 + 9 * g) * 2.0;
        const grd = ctx.createRadialGradient(b.pos.x, b.pos.y, 0, b.pos.x, b.pos.y, cr);
        grd.addColorStop(0, b.color); grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.4 + 0.5 * g; ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(b.pos.x, b.pos.y, cr, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        // A faint motion wisp so the eye tracks where it's heading.
        for (let k = b.trail.length - 1; k >= 0; k--) {
          const p = b.trail[k];
          ctx.globalAlpha = 0.1 * (1 - k / Math.max(1, b.trail.length));
          ctx.fillStyle = b.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, 7 - k * 2, 0, Math.PI * 2); ctx.fill();
        }
        // The element-coloured sphere — the dominant tell of what it deals.
        const r = 9 + 2.5 * (0.55 + 0.45 * Math.sin(tMs / 300));
        const grd = ctx.createRadialGradient(b.pos.x, b.pos.y, 0, b.pos.x, b.pos.y, r * 2.2);
        grd.addColorStop(0, b.color); grd.addColorStop(0.55, b.color); grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.6; ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(b.pos.x, b.pos.y, r * 2.2, 0, Math.PI * 2); ctx.fill();
        // A small hot centre — reads as an energy core, kept tiny so the element hue dominates.
        ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#fff';
        drawDeathBurstMark(ctx, b.impactFx, b.pos.x, b.pos.y, tMs / 600, b.impactFx ? r * .65 : r * .34);
        // Arming: blink the TRUE blast-radius ring so the player sees exactly how far to dash.
        if (b.arming) {
          if (spared) ctx.setLineDash(bc.sparedDash);
          ctx.globalAlpha = (Math.sin(tMs / 40) > 0 ? 0.85 : 0.3) * (spared ? bc.sparedAlpha : 1);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 2 * (spared ? bc.sparedWidth : 1);
          ctx.beginPath(); ctx.arc(b.pos.x, b.pos.y, b.radius, 0, Math.PI * 2); ctx.stroke();
          if (spared) ctx.setLineDash([]);
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  private feedingTransferVisible(from: Vec2, cue: Pick<FeedingTransfer, 'to' | 'fromTier' | 'toTier'>, world: World): boolean {
    return [[from, cue.fromTier], [cue.to, cue.toTier]].every(([p, tier]) => {
      const at = p as Vec2;
      return this.companionCuePointVisible(at, (tier as number | undefined) ?? 0, world);
    });
  }

  private drawFlash(f: { foldCue?: import('../data/foldArt').FoldCue; boroughCue?: import('../data/boroughArt').BoroughCue; taper?: [number, number]; movement?: import('../engine/skillMovementVisual').MovementTrail; lightning?: import('../engine/lightningVisual').LightningTrace; arcRad?: number; companionCue?: CompanionCueFlash; feedingCue?: FeedingTransfer; pos: Vec2; radius: number; color: string; life: number; maxLife: number; arc?: { facing: number; arcRad: number }; shape?: number; facing?: number; edgeFrac?: number; bolt?: boolean; meteor?: boolean; beam?: boolean; haze?: number; fx?: string; cosmeticMotif?: import('../engine/cosmetics').CosmeticMotif }, alreadyCulled = false): void {
    const { ctx } = this;
    if (!Number.isFinite(f.pos.x + f.pos.y + f.radius + f.life + f.maxLife)) return;
    const t = f.maxLife > 0 ? Math.max(0, Math.min(1, f.life / f.maxLife)) : 0;
    if (t <= 0 || f.radius <= 0) return;
    if (!alreadyCulled && !this.flashInView(f)) return;
    if (f.fx === 'horseshoeCaltrop') {
      ctx.save(); ctx.translate(f.pos.x, f.pos.y); ctx.rotate(f.facing ?? 0);
      ctx.globalAlpha *= Math.min(1, t * 6);
      ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(-1, 0); ctx.lineTo(-2, -6);
      ctx.lineTo(1, -1); ctx.lineTo(6, 2); ctx.lineTo(1, 2); ctx.lineTo(-2, 5); ctx.closePath();
      ctx.fillStyle = '#413c37'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = f.color; ctx.stroke();
      ctx.restore(); return;
    }
    if (f.fx === 'courserHoof' || f.fx === 'howdahTread') {
      ctx.save(); ctx.translate(f.pos.x, f.pos.y); ctx.rotate(f.facing ?? 0);
      ctx.strokeStyle = f.color; ctx.globalAlpha *= t * 0.68; ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (f.fx === 'courserHoof') ctx.ellipse(0, 0, f.radius, f.radius * 0.72, 0, -2.2, 2.2);
      else for (const x of [-2, 1.5]) { ctx.moveTo(x, -f.radius); ctx.lineTo(x + 1, f.radius); }
      ctx.stroke(); ctx.restore(); return;
    }
    if (f.taper) {
      ctx.save(); ctx.translate(f.pos.x, f.pos.y); ctx.rotate(f.facing ?? 0);
      ctx.globalAlpha *= t; ctx.fillStyle = f.color;
      const [a, b] = f.taper;
      ctx.beginPath(); ctx.moveTo(0, -a); ctx.lineTo(f.radius, -b);
      ctx.lineTo(f.radius, b); ctx.lineTo(0, a); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fffbed'; ctx.lineWidth = Math.max(.7, b * .5);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(f.radius, 0); ctx.stroke(); ctx.restore(); return;
    }
    if (f.lightning) { drawLightningTrace(ctx, f.lightning, f.color, t); return; }
    if (f.movement) { drawMovementTrail(ctx, { ...f, movement: f.movement }, t); return; }
    if (f.companionCue) drawCompanionCueFlash(ctx, { ...f, companionCue: f.companionCue });
    if (f.feedingCue) { drawFeedingTransfer(ctx, { ...f, feedingCue: f.feedingCue }); return; }
    if (f.cosmeticMotif) {
      ctx.save(); ctx.globalAlpha *= t * COSMETIC_CFG.cast.opacity;
      for (let i = 0; i < COSMETIC_CFG.cast.count; i++) {
        const angle = i * Math.PI * 2 / COSMETIC_CFG.cast.count + (1 - t);
        drawCosmeticMotif(ctx, f.cosmeticMotif, f.color, f.pos.x + Math.cos(angle) * f.radius * (1 - t),
          f.pos.y + Math.sin(angle) * f.radius * (1 - t), COSMETIC_CFG.cast.glintRadius * t, angle);
      }
      ctx.restore(); return;
    }
    // THE EFFECT VOICE (render/vis/effectVoice.ts): a keyed flash speaks in
    // its registered painter — the mortar's 'blast', the pod's 'sporeburst',
    // the climb's 'scramble' — and returns. An UNREGISTERED kind falls
    // through to the classic body below (the fallback law: the generic ring
    // serves every voiceless moment; an unknown kind never renders nothing).
    if (f.fx && drawEffectVoice(ctx, f.fx, f, t)) { ctx.globalAlpha = 1; return; }
    // Crystal laser: a straight beam from pos along `facing` for `radius` length.
    if (f.beam) {
      const dir = f.facing ?? 0, ex = Math.cos(dir) * f.radius, ey = Math.sin(dir) * f.radius;
      ctx.globalAlpha = Math.min(1, t * 1.4); ctx.lineCap = 'round';
      ctx.strokeStyle = f.color; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(f.pos.x, f.pos.y); ctx.lineTo(f.pos.x + ex, f.pos.y + ey); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(f.pos.x, f.pos.y); ctx.lineTo(f.pos.x + ex, f.pos.y + ey); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
      return;
    }
    // HEAT-HAZE RING (Flash.haze — the mirage kit's death breath): no fill,
    // no wash. Pale refraction rings breathe outward through the life while
    // shimmer ticks rise inside — the lens letting go. `haze` scales the
    // wobble; the light layer skips these (refraction, not emission).
    if (f.haze) {
      const k = 1 - t;                 // 0 → 1 across the life
      const age = f.maxLife - f.life;  // seconds since the pop
      const R = f.radius * (0.35 + 0.65 * k);
      ctx.strokeStyle = f.color;
      ctx.lineCap = 'round';
      for (let ring = 0; ring < 3; ring++) {
        const rr = R * (1 - ring * 0.18);
        if (rr <= 3) continue;
        ctx.globalAlpha = t * (0.16 - ring * 0.04);
        ctx.lineWidth = 1.5 + ring * 0.8;
        ctx.beginPath();
        const segs = 30;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const wob = Math.sin(a * 5 + age * 11 + ring * 2.1) * rr * 0.05 * f.haze;
          const x = f.pos.x + Math.cos(a) * (rr + wob), y = f.pos.y + Math.sin(a) * (rr + wob);
          if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      // Rising shimmer ticks — seeded per pop, lifting as the ring grows.
      ctx.globalAlpha = t * 0.3;
      ctx.lineWidth = 1.2;
      const seed = ((f.pos.x * 13 + f.pos.y * 7) | 0) >>> 0;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + (seed % 63) * 0.1;
        const d0 = R * (0.25 + 0.5 * (((i * 37 + seed) % 100) / 100));
        const x = f.pos.x + Math.cos(a) * d0;
        const y = f.pos.y + Math.sin(a) * d0 - k * 14;
        ctx.beginPath();
        ctx.moveTo(x - 1.5, y + 3);
        ctx.lineTo(x + 1.5, y - 3);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      ctx.globalAlpha = 1;
      return;
    }
    ctx.globalAlpha = t * 0.5;
    ctx.fillStyle = f.color;
    // Edge-band AoE: render only the rim, as a thick stroked ring/arc —
    // and a SIGILED band strokes the sigil's own figure at the band's mid
    // scale (2026-07-22: a square Shock Nova sequel detonates as a SQUARE
    // band, never reverting to the baseline ring — drawn == tested, the
    // same mapping the zone telegraph runs).
    if (f.edgeFrac) {
      const mid = f.radius * (1 + f.edgeFrac) / 2;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = Math.max(3, f.radius * (1 - f.edgeFrac));
      ctx.beginPath();
      if (f.shape && f.shape >= 1 && f.shape <= 2) {
        this.traceAoe(f.pos.x, f.pos.y, mid, f.shape, f.facing ?? 0);
      } else if (f.arc) {
        ctx.arc(f.pos.x, f.pos.y, mid, f.arc.facing - f.arc.arcRad / 2, f.arc.facing + f.arc.arcRad / 2);
      } else {
        ctx.arc(f.pos.x, f.pos.y, mid, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    // Lightning: a jagged bolt falling from the sky into the impact.
    if (f.bolt) {
      const H = 540, segs = 8;
      ctx.globalAlpha = Math.min(1, t * 1.5);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(f.pos.x, f.pos.y - H);
      for (let i = 1; i <= segs; i++) {
        const yy = f.pos.y - H + (H * i / segs);
        const jag = i === segs ? 0 : (i % 2 ? 1 : -1) * (8 + (i * 17) % 16);
        ctx.lineTo(f.pos.x + jag, yy);
      }
      ctx.strokeStyle = f.color; ctx.lineWidth = 4; ctx.stroke();   // glow
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke(); // bright core
      ctx.globalAlpha = t * 0.5;
    }
    // Meteor: a fiery streak plunging from the upper sky into the impact, with a
    // molten head — distinct from the jagged lightning bolt.
    if (f.meteor) {
      const dx = -150, dy = -480; // comes in from upper-left
      ctx.globalAlpha = Math.min(1, t * 1.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(f.pos.x + dx, f.pos.y + dy);
      ctx.lineTo(f.pos.x, f.pos.y);
      ctx.strokeStyle = f.color; ctx.lineWidth = 7; ctx.stroke();        // fiery trail
      ctx.strokeStyle = '#ffe6b0'; ctx.lineWidth = 2.5; ctx.stroke();    // bright core
      ctx.lineCap = 'butt';
      ctx.globalAlpha = t * 0.5;
    }
    // The blast body. Faced shapes keep their exact footprint (fill + a hot
    // rim); plain circles get a hot-centered radial falloff + an expanding
    // shockwave ring — impacts POP, then breathe out.
    if (f.arc || f.shape) {
      ctx.beginPath();
      if (f.arc) {
        ctx.moveTo(f.pos.x, f.pos.y);
        ctx.arc(f.pos.x, f.pos.y, f.radius, f.arc.facing - f.arc.arcRad / 2, f.arc.facing + f.arc.arcRad / 2);
        ctx.closePath();
      } else {
        this.traceAoe(f.pos.x, f.pos.y, f.radius, f.shape!, f.facing ?? 0);
      }
      ctx.fill();
      ctx.globalAlpha = t * VIS_CFG.fx.flashRimAlpha;
      ctx.strokeStyle = shade(f.color, 0.5);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      const r = f.radius * (1.2 - 0.2 * t);
      if (typeof document !== 'undefined') {
        const disc = flashDiscSprite(f.color);
        ctx.globalAlpha = t;
        ctx.drawImage(disc, f.pos.x - r, f.pos.y - r, r * 2, r * 2);
      } else {
        const g = ctx.createRadialGradient(f.pos.x, f.pos.y, 0, f.pos.x, f.pos.y, r);
        g.addColorStop(0, withAlpha('#ffffff', t * 0.55));
        g.addColorStop(0.25, withAlpha(f.color, t * 0.6));
        g.addColorStop(1, withAlpha(f.color, 0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.pos.x, f.pos.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const ring = f.radius * (0.5 + 0.62 * (1 - t));
      ctx.globalAlpha = t * VIS_CFG.fx.flashRimAlpha;
      ctx.strokeStyle = shade(f.color, 0.45);
      ctx.lineWidth = 2 + 2 * t;
      ctx.beginPath();
      ctx.arc(f.pos.x, f.pos.y, ring, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** A worm's trailing body, drawn tail-first so the head sits on top.
   *  Legacy trail: one shaded circle bake (the head's look) scales down the
   *  whole spine, ghost-faded toward the tail. THE SEGMENT FABRIC upgrades
   *  it from data: per-segment KIT-PART looks (WormLookSpec — plates, fins,
   *  the tail cap; one bake per look, scaled per segment) rotated to the
   *  spine's own direction so the chain reads as ONE animal; hittable
   *  chains draw SOLID (they are real bodies — drawn = tested via the one
   *  segR radius law), flash per struck segment, and wear their tears
   *  (torn segments draw smaller and dimmer, exactly as they test). */
  private drawWormTail(a: Actor, timeSec: number, world: World): void {
    if (!this.anatomyCueVisible(a, world)) return;
    const w = a.worm!;
    if (!w.segments.length) return;
    const def = a.defId ? MONSTERS[a.defId] : undefined;
    const design = def && def.look === a.look ? fieldDesign(def.id) : undefined;
    const segmented = design?.section && def ? design : undefined;
    const bodyR = segmented && def ? a.radius * segmented.radius / def.radius : a.radius;
    const half = spriteHalf(bodyR);
    const z = this.zoom;
    const canCull = z > 0 && this.canvas.width > 0 && this.canvas.height > 0;
    let minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity;
    if (canCull) {
      const pad = half + 28 + 1 + 2 / z + Math.abs(world.shake ?? 0);
      minX = this.cam.x - pad; maxX = this.cam.x + this.canvas.width / z + pad;
      minY = this.cam.y - pad; maxY = this.cam.y + this.canvas.height / z + pad;
      let anyInView = false;
      for (let i = 0; i < w.segments.length; i++) {
        const seg = w.segments[i];
        if (seg.x >= minX && seg.x <= maxX && seg.y >= minY && seg.y <= maxY) {
          anyInView = true;
          break;
        }
      }
      if (!anyInView) return;
    }
    const { ctx } = this;
    const anatomyState = (w.hittable && w.wounds && w.wounds.cue !== false) || a.anatomyCues !== undefined
      ? anatomyCueState(a) : EMPTY_ANATOMY_CUE;
    const solid = !!w.hittable;
    const baseLook: BodyLook = { shape: 'circle', radius: bodyR, color: a.color, material: a.material };
    // A drift-bound root drifts its whole spine — the head (drawActor) and
    // the tail segments read one color, one sky.
    const rootLook = lookOf(a.look);
    if (rootLook?.drift) baseLook.color = driftColor(rootLook.drift, baseLook.color, timeSec, a.id);
    // A living trail shares one clock, even when its head is attacking.
    // Its links keep the simulation's positions, scale and wound feedback.
    const moving = !this.quietHud?.matches && !a.downed;
    const beat = moving && segmented && def ? livingBeat(def.id, timeSec, bodySeedOf(a)) : undefined;
    const pose = moving && segmented && beat === undefined ? framePose(timeSec, bodySeedOf(a)) : 0;
    // These two trails are files of separate animals. Pass the same distance
    // as the leader so each follower can offset its own step or leap.
    let step: number | undefined;
    if (moving && segmented && (def?.id === 'ant_trail' || def?.id === 'mudpot_skipper')
      && !world.sailing && !bodyActionPoseOf(a, world.time)) {
      const walk = bodyWalkPoseOf(a, world.time);
      const cycle = MOTION[motionKind(def.id, segmented.family, false)].cycle;
      if (walk && cycle) step = strideFrame(def.id, walk.travel * 2 * Math.PI / cycle, walk.weight);
    }
    for (let i = w.segments.length - 1; i >= 0; i--) {
      // (radius shrinks front-to-back; iterate display back-to-front)
      const seg = w.segments[i];
      if (canCull && (seg.x < minX || seg.x > maxX || seg.y < minY || seg.y > maxY)) continue;
      const r = segR(a, i);
      const k = r / a.radius;
      const lookId = segLook(w, i);
      const look: BodyLook = segmented && def ? {
        ...baseLook, field: { id: def.id, pose, step, segment: i, count: w.segments.length,
          beat: step === undefined ? trailBeat(def.id, beat, i === w.segments.length - 1) : undefined },
      } : lookId ? { ...baseLook, look: lookId } : baseLook;
      // Feedback: the STRUCK segment flashes (damage-funnel stamped); a
      // fabric-less worm keeps the legacy whole-spine flash off the head.
      const flashing = (w.flash?.[i] ?? 0) > 0 || (!solid && a.hitFlash > 0);
      const img = flashing ? bodyFlashSprite(look) : bodySprite(look);
      drawShadow(ctx, seg.x, seg.y, r, 0.7);
      ctx.globalAlpha = solid
        ? (w.wounded?.[i] ? SEG_CFG.woundAlpha : 1)
        : 0.55 + 0.35 * (1 - (i + 1) / (w.segments.length + 1));
      if (lookId || segmented) {
        // Plates FACE along the spine: each segment wears the direction to
        // its ahead-neighbor, the way the head wears its facing.
        const ahead = i === 0 ? a.pos : w.segments[i - 1];
        ctx.save();
        ctx.translate(seg.x, seg.y);
        ctx.rotate(Math.atan2(ahead.y - seg.y, ahead.x - seg.x));
        if (segmented && def) {
          paintSpineJoint(ctx, def.id, bodyR * k, ahead.x - seg.x, ahead.y - seg.y);
          flexPlate(ctx, def.id, i + 1, beat);
        }
        if(this.bodyFocus.has(seg)){
          ctx.save();ctx.scale(k,k);this.drawCombatBodyEdge(seg,look);ctx.restore();
        }
        ctx.drawImage(img, -half * k, -half * k, half * 2 * k, half * 2 * k);
        ctx.restore();
      } else {
        if(this.bodyFocus.has(seg)){
          ctx.save();ctx.translate(seg.x,seg.y);ctx.scale(k,k);this.drawCombatBodyEdge(seg,look);ctx.restore();
        }
        ctx.drawImage(img, seg.x - half * k, seg.y - half * k, half * 2 * k, half * 2 * k);
      }
      if (anatomyState.segments.length > 0) {
        const ahead = i === 0 ? a.pos : w.segments[i - 1];
        drawSegmentWound(ctx, anatomyState.segments.find(s => s.index === i), seg.x, seg.y, r,
          Math.atan2(ahead.y - seg.y, ahead.x - seg.x));
      }
    }
    ctx.globalAlpha = 1;
  }

  /** A wounded tail must obey the head's concealment and covered-storey gates. */
  private anatomyCueVisible(a: Actor, world: World): boolean {
    if (a.burrow || a.summonReform || a.statuses.some(s => STATUS_DEFS[s.id]?.conceals)) return false;
    if (!this.companionCuePointVisible(a.pos, a.tier, world)) return false;
    return a.throngWild === undefined || this.throngSightOf(world).has(a.throngWild);
  }

  /** THE LITE TIER's per-kind composite bakes (shadow + body in ONE
   *  sprite, so the hot loop is one drawImage per body). Keyed by def id;
   *  cleared at zone boundaries via the cache steward. */
  private readonly liteSprites = new Map<string, { img: HTMLCanvasElement; half: number; flier: boolean }>();

  private liteSpriteOf(defId: string): { img: HTMLCanvasElement; half: number; flier: boolean } | null {
    let s = this.liteSprites.get(defId);
    if (s) return s;
    const def = MONSTERS[defId];
    if (!def) return null;
    const look: BodyLook = {
      shape: def.shape, radius: def.radius, color: def.color,
      material: def.material, look: def.look,
    };
    const plate = fieldDesign(defId);
    if (plate) {
      look.field = { id: defId, pose: 0 };
      look.radius = plate.radius;
    }
    const body = bodySprite(look);
    const half = spriteHalf(look.radius, look.field);
    const cv = document.createElement('canvas');
    cv.width = half * 2;
    cv.height = half * 2 + 4;
    const c = cv.getContext('2d')!;
    c.fillStyle = 'rgba(0,0,0,0.26)';
    c.beginPath();
    c.ellipse(half, half + def.radius * 0.85 + 2, def.radius * 0.95,
      Math.max(1.5, def.radius * 0.34), 0, 0, Math.PI * 2);
    c.fill();
    c.drawImage(body, 0, 0);
    s = { img: cv, half, flier: !!def.flier };
    this.liteSprites.set(defId, s);
    return s;
  }

  /** THE LITE TIER's batch blit (engine/lite.ts + docs/engine/lite.md):
   *  the host draws the live pool's raw arrays; a co-op client draws the
   *  `lt` wire mirror (World.liteWire). Viewport-culled, one drawImage per
   *  body, a phase bob for fliers — no save/restore, no per-body state. */
  private drawLite(world: World, vw: number, vh: number): void {
    const wire = world.liteWire;
    const pool = world.lite;
    if (wire ? !wire.b.length : !pool.liveCount) return;
    const { ctx } = this;
    const pad = 48;
    const minX = this.cam.x - pad, minY = this.cam.y - pad;
    const maxX = this.cam.x + vw + pad, maxY = this.cam.y + vh + pad;
    const t = world.time;
    if (wire) {
      for (let j = 0; j <= wire.b.length - 3; j += 3) {
        const x = wire.b[j + 1], y = wire.b[j + 2];
        if (x < minX || x > maxX || y < minY || y > maxY) continue;
        const s = this.liteSpriteOf(wire.k[wire.b[j]] ?? '');
        if (!s) continue;
        const bob = s.flier ? Math.sin(t * 5 + j * 0.8) * 2.2 : 0;
        ctx.drawImage(s.img, x - s.half, y - s.half + bob);
      }
      return;
    }
    const kinds = world.liteKinds;
    for (let i = 0; i < pool.used; i++) {
      if (!pool.alive[i]) continue;
      const x = pool.x[i], y = pool.y[i];
      if (x < minX || x > maxX || y < minY || y > maxY) continue;
      const k = kinds[pool.kind[i]];
      if (!k) continue;
      const s = this.liteSpriteOf(k.defId);
      if (!s) continue;
      const bob = s.flier ? Math.sin(t * 5 + pool.phase[i]) * 2.2 : 0;
      ctx.drawImage(s.img, x - s.half, y - s.half + bob);
    }
  }

  /** Per-frame memo of the LOCAL viewer's throng sight — which husk kinds
   *  this seat's bar reveals (engine/throng.ts throngSightSet). */
  private throngSightAt = -1;
  private throngSightMemo: Set<string> = new Set();
  private throngSightOf(world: World): Set<string> {
    if (world.time !== this.throngSightAt) {
      this.throngSightAt = world.time;
      const sight = throngSightSet(world.player.skills);
      // The WORN half (engine/throng.ts WORN_THRONGS): gear-granted
      // throngs reveal their kind exactly as a slotted anchor does.
      for (const k of wornThrongKindsOf(world.player)) sight.add(k);
      this.throngSightMemo = sight;
    }
    return this.throngSightMemo;
  }

  /** THE STRUGGLE METER (the grab fabric, engine/grab.ts): the held body's
   *  break meter, drawn over its head for everyone — victim, holder, and
   *  the rescue party all read the same bar. Host reads the LIVE pair off
   *  the holder; a co-op client reads the host-computed mirror
   *  (ActorW.gb → Actor.grabHud). Draws nothing for free bodies. */
  private drawGrabMeter(a: Actor, world: World): void {
    let verb: GrabVerb | undefined, frac = 0, age = 1;
    if (a.heldBy !== undefined) {
      const hold = world.actors.find(h => h.id === a.heldBy)?.gripping;
      if (hold && hold.id === a.id) {
        verb = hold.verb;
        age = hold.since === undefined ? 1 : world.time - hold.since;
        frac = hold.struggle;
      }
    }
    if (!verb && a.grabHud) {
      verb = a.grabHud[2] ?? legacyGripVerb(a.grabHud[0]);
      frac = a.grabHud[1];
      if (a.grabHud[3] !== undefined) age = world.time - a.grabHud[3];
    }
    if (!verb) return;
    const { ctx } = this;
    const bw = 40, bh = 4;
    const gx = a.pos.x - bw / 2, gy = a.pos.y - a.radius - 14;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(gx - 1, gy - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#d8a06a';
    ctx.fillRect(gx, gy, bw * Math.min(1, Math.max(0, frac)), bh);
    paintRestraint(ctx,a.pos.x,gy,verb,Math.min(1,Math.max(0,frac)),age);
  }

  /** An attached summon leaves the keeper visible inside its breakable shell.
   * Arc, pool and break state are the same values used by damage absorption. */
  private drawSummonShell(a: Actor, world: World): void {
    const sg = a.shellGuard, time = world.time;
    if (!sg) return;
    const ctx = this.ctx, r = Math.max(25, a.radius + 8);
    ctx.save(); ctx.translate(a.pos.x, a.pos.y);
    drawFrameBodyCue(ctx, a, world.frameArts.bodyPresentation(a), time);
    const anatomy = drawShellCue(ctx, a, time, r);
    ctx.strokeStyle = sg.color;
    if (a.casting && !sg.broken && !anatomy) {
      const facing = Math.atan2(a.casting.aim.y - a.pos.y, a.casting.aim.x - a.pos.x);
      ctx.globalAlpha = 0.8; ctx.lineWidth = 5;
      for (const offset of [-0.25, 0.25]) {
        const angle = facing + offset;
        ctx.beginPath(); ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
        ctx.lineTo(Math.cos(angle) * (r + 24), Math.sin(angle) * (r + 24)); ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawCombatBodyEdge(point:Vec2,look:BodyLook):void {
    const hit=this.bodyFocus.get(point);
    if(!hit)return;
    const c=VIS_CFG.combatFocus.bodies;
    if(hit.primary)drawBodyContrast(this.ctx,look,c.focusWidth+1,'#141423',.78*hit.alpha);
    drawBodyContrast(this.ctx,look,hit.primary?c.focusWidth:c.width,hit.color,
      hit.alpha*(hit.primary?c.focusAlpha:c.alpha));
  }

  private actorFxScratch: { id: string; bodyFx: NonNullable<StatusDef['bodyFx']>; bank: number }[] = [];
  private actorBaseLook?: BodyLook;
  private actorAdornLook?: BodyLook;
  private actorBodyCuesBuf?: StatusBodyCue[];

  /** Event positions are already resolved by the host. An unlocated pulse
   * stays on the caster's flank, clear of the aiming point and health bar. */
  private drawMagneticMark(mark: MagneticMark, world: World): void {
    const ctx=this.ctx, p=mark.points[0];
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = mark.color;
    ctx.beginPath();
    if (mark.kind === 'meridian' && mark.meridian && mark.skillId) {
      const radius = mark.size!;
      shapeMeridian(ctx,p,radius,mark.meridian,world.time,mark.color);
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = .55;
      ctx.beginPath();
      this.traceAoe(p.x,p.y,radius,mark.meridian.shape,mark.meridian.facing);
      ctx.stroke();
      ctx.globalAlpha = .13; ctx.fill();
      ctx.globalAlpha = 1;
      drawSkillField(ctx,{skillId:mark.skillId,pos:p,radius,color:mark.color,shape:mark.meridian.shape,
        facing:mark.meridian.facing,tier:mark.tier,delay:mark.meridian.start+mark.meridian.span-world.time,
        exploded:false,linger:0,telegraph:mark.meridian.span},world.time);
      ctx.restore();
      return;
    }
    if (mark.kind === 'writSeal' || mark.kind === 'writTally' || mark.kind === 'writInk') {
      drawWritSeal(ctx, mark, world.time);
      ctx.restore();
      return;
    }
    drawCompassMark(ctx,mark,world.time);
    ctx.restore();
  }

  private drawInscriptionEvents(actor: Actor, world: World): void {
    if (actor.dead || actor.downed) return;
    const cfg=INSCRIPTION_MOTION_STYLE, ctx=this.ctx;
    // Avoid a second hotbar/census lookup during ordinary movement.
    if (!actor.supportPresentation) {
      let live=false;
      for (const skill of actor.skills) {
        const pulses=skill?.state?.supportPulses;
        if (pulses) for (const id in pulses) {
          const age=world.time-pulses[id].at;
          if (age>=0 && age<SUPPORT_PULSE_SECONDS && INSCRIPTION_COMBAT_CUES.has(id)) { live=true; break; }
        }
        if (live) break;
      }
      if (!live) return;
    }
    const shown:{x:number;y:number}[]=[];
    for (const row of skillBarSupportMarks(world,actor)) for (const mark of row) {
      const p=activeCombatCue(mark,world.time);
      if (!p) continue;
      const fixed=p.x!==undefined && p.y!==undefined && p.tier!==undefined;
      const pt=fixed ? {x:p.x!,y:p.y!} : actor.pos;
      if (!this.companionCuePointVisible(pt,p.tier??actor.tier,world)) continue;
      const reach=actor.radius+cfg.offset;
      let x=fixed?pt.x:pt.x+(shown.length%2===0?-reach:reach);
      const y=fixed?pt.y-cfg.offset:pt.y+(shown.length>1?cfg.offset:-cfg.offset);
      // Spread simultaneous pulses just enough to separate their silhouettes.
      const space=cfg.size*2.35, origin=x;
      for (let n=0;n<shown.length*2;n++) {
        if (!shown.some(c=>Math.abs(c.x-x)<space-.01 && Math.abs(c.y-y)<space)) break;
        x=origin+(n%2===0?-1:1)*Math.ceil((n+1)/2)*space;
      }
      ctx.save(); ctx.translate(x,y);
      if (drawInscriptionMotion(ctx,mark,world.time,cfg.size,false)) shown.push({x,y});
      ctx.restore();
      if (shown.length>=cfg.maxWorldCues) return;
    }
  }

  private drawGlassFixture(a: Actor, world: World): void {
    drawFixture(this.ctx, a, world.time);
  }

  private drawMirrorPane(a: Actor, world: World): void {
    const m = a.mirror!, ctx = this.ctx, d = m.depth;
    if (m.focus && m.fireAt !== undefined) {
      const target = world.glassSightTarget(a);
      const aim = target && this.companionCuePointVisible(target.pos, target.tier, world) ? target.pos : m.focus;
      drawFocusAxis(ctx, a.pos, aim, d, m.fireAt - world.time);
    }
    drawPane(this.ctx, a, world.time);
  }

  private drawPrisonGlass(pane: Actor, world: World, depth: number): void {
    drawPrison(this.ctx, pane, world.time, depth);
  }

  private drawActor(a: Actor, world: World, reflection = false): void {
    if (a.mirrorHeldBy !== undefined && !reflection) return;
    // A BURROWED body is underground: the dust line and the swelling
    // emergence telegraph (world-pushed flashes) carry the whole visual.
    if (a.burrow && !a.summonReform && !a.summonShell) return;

    const z = this.zoom;
    const canCull = z > 0 && this.canvas.width > 0 && this.canvas.height > 0
      && !(this.speechFocusLines.size > 0 && this.speechFocusLines.has(a))
      && world.speechFocusTarget?.()?.id !== a.id;
    const vw = canCull ? this.canvas.width / z : 0;
    const vh = canCull ? this.canvas.height / z : 0;
    const shakePad = canCull ? 1 + 2 / z + Math.abs(world.shake ?? 0) : 0;

    if (a.summonReform) {
      if (canCull && !actorInView(a, world, this.cam.x, this.cam.y, vw, vh, shakePad)) return;
      const { ctx } = this;
      const progress = 1 - a.summonReform.remaining / a.summonReform.duration;
      ctx.save(); ctx.translate(a.pos.x, a.pos.y); ctx.fillStyle = a.color;
      // Loose pieces visibly gather toward their original body as its clock ends.
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5 + a.id;
        const radius = a.radius * (1.5 - progress);
        const size = a.radius * (0.18 + progress * 0.13);
        ctx.beginPath(); ctx.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore(); return;
    }
    if (a.summonShell) {
      if (canCull && !actorInView(a, world, this.cam.x, this.cam.y, vw, vh, shakePad)) return;
      this.drawSummonShell(a, world);
      return;
    }
    if (a.burrow) return;

    // Early off-screen cull whenever this actor cannot draw a spanning movement
    // tether or local-player swallowed struggle meter.
    const hasTether = !!a.movementTether && !a.movementTether.released;
    let inViewChecked = false;
    if (canCull && !hasTether && a !== world.player) {
      if (!actorInView(a, world, this.cam.x, this.cam.y, vw, vh, shakePad)) return;
      inViewChecked = true;
    }

    const { ctx } = this;
    const isSeated = a === world.localSeat.actor || (world.seats.length > 0 && !!world.seatOf(a));
    const hudBuffBearer = a.isPlayerKind() || !!a.possession || isSeated;
    const { x, y } = a.pos;

    // CONCEALMENT AS A STATE (StatusDef.conceals): a body worn INSIDE
    // another — the grab fabric's swallowed — is not drawn at all; the
    // holder's working gulletsack is the read. GHOSTING AS A STATE
    // (StatusDef.ghostAlpha) is the soft sibling collected in the same
    // pass. Fold harrow/panicked into this single status walk too.
    let statusGhost = 1;
    let fxCount = 0;
    let harrowStacks = 0;
    let panicked = false;
    const fxScratch = this.actorFxScratch;
    const statuses = a.statuses;
    if (!a.dead && !a.downed) {
      for (let si = 0; si < statuses.length; si++) {
        const s = statuses[si];
        if (s.remaining <= 0 || s.stacks <= 0) continue;
        const sd = STATUS_DEFS[s.id];
        if (sd?.conceals) {
          if (a === world.player) this.drawGrabMeter(a, world);
          return;
        }
        if (s.id === 'harrowing' && s.stacks > harrowStacks) harrowStacks = s.stacks;
        if (sd?.panic) panicked = true;
        if (sd?.ghostAlpha !== undefined && sd.ghostAlpha < statusGhost) {
          statusGhost = sd.ghostAlpha;
        }
        if (sd?.bodyFx && !(hudBuffBearer && sd.beneficial)) {
          const bank = sd.bodyFx.byBank ? Math.max(0, Math.min(1, s.bankFrac ?? 0)) : 1;
          if (bank <= 0) continue;
          let found = -1;
          for (let fi = 0; fi < fxCount; fi++) {
            if (fxScratch[fi].id === s.id) { found = fi; break; }
          }
          if (found >= 0) {
            if (bank > fxScratch[found].bank) fxScratch[found].bank = bank;
          } else {
            let slot = fxScratch[fxCount];
            if (!slot) { slot = { id: s.id, bodyFx: sd.bodyFx, bank }; fxScratch[fxCount] = slot; }
            else { slot.id = s.id; slot.bodyFx = sd.bodyFx; slot.bank = bank; }
            fxCount++;
          }
        }
      }
    }

    if (!this.companionCuePointVisible(a.pos, a.tier, world)) return;
    if (a.throngWild !== undefined && !this.throngSightOf(world).has(a.throngWild)) return;

    if (a.mirror && !a.mirror.apparatus && !a.dead) {
      this.drawMirrorPane(a, world);
      return;
    }
    if (a.throngEgg) {
      if (canCull && !inViewChecked && !actorInView(a, world, this.cam.x, this.cam.y, vw, vh, shakePad)) return;
      broodFind(ctx,x,y,a.radius);
      return;
    }
    let isSeatedActor = a === world.player;
    if (!isSeatedActor) {
      const seats = world.seats;
      for (let si = 0; si < seats.length; si++) {
        if (seats[si].actor === a) { isSeatedActor = true; break; }
      }
    }
    // AT SEA the hero IS the boat: hull + sail + a trailing wake, rotated to
    // the facing. Zone-keyed (world.sailing), so co-op clients skin it too.
    if (world.sailing && isSeatedActor) {
      if (canCull && !inViewChecked && !actorInView(a, world, this.cam.x, this.cam.y, vw, vh, shakePad)) return;
      this.drawBoat(a, world);
      return;
    }

    // Movement tethers draw BEFORE the off-screen body cull: a cord can span
    // from an off-screen actor into the viewport, just like projectile tethers.
    if (hasTether) drawMovementTether(ctx, a, world);
    if (canCull && !inViewChecked && !actorInView(a, world, this.cam.x, this.cam.y, vw, vh, shakePad)) return;

    // Only bodies admitted by the native concealment/storey rules above and
    // currently revealed on screen may displace another body's combatMeters.
    // Defer labelRevealAt lazily when outside a full render pass or off the
    // inner viewport rect so actors without overhead bars skip canopy scans.
    let meterReveal = -1;
    const getReveal = (): number => meterReveal < 0 ? (meterReveal = this.labelRevealAt(world, a.pos)) : meterReveal;
    if (this.inRenderPass) {
      const inScreen = a.pos.x + a.radius > this.cam.x && a.pos.y + a.radius > this.cam.y
        && a.pos.x - a.radius < this.cam.x + this.canvas.width / z
        && a.pos.y - a.radius < this.cam.y + this.canvas.height / z;
      if (inScreen) {
        if (getReveal() <= .05) this.combatMeters.conceal(a);
        else this.combatMeters.body(a, a.pos, a.radius);
      }
    }
    const guardWarning = guardReleaseCue(a, world.time);
    const armedCues = armedStatusCues(a);
    const reactiveCue = reactiveCueOf(a, world.time), wardCue = wardCueActive(a);
    const encounterWarning = encounterCueOf(a, world);
    const comboCues = !hudBuffBearer && (a.comboFire?.size || a.comboHud?.length) ? comboCueRows(a, world.time) : null;
    const hasComboGround = !!comboCues && comboCues.some(row => row.glow > 0);
    const poolCues = a.venting.size || a.poolCues?.length ? poolCueRows(a) : null;
    const hasPoolGround = !!poolCues && poolCues.some(row => row.venting);
    const needGroundXf = !!(guardWarning || armedCues.length || reactiveCue || wardCue || hasComboGround || hasPoolGround);

    // Body (untouchable spirits ghostly; stealthed/invisible actors faded)
    ctx.save();
    ctx.translate(x, y);
    // A LIVE TRAVERSAL owns the traveler's pose: the geyser's rise swells the
    // body toward the camera over its pinned, thinning shadow; the fall
    // shrinks and spins it away into the hole (engine/traversal.ts eases).
    if (a.bracedForStrike()) {
      ctx.save(); ctx.strokeStyle = '#d8ba74'; ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        const heel = side * a.radius * .7;
        ctx.beginPath(); ctx.moveTo(heel, a.radius * .45); ctx.lineTo(heel + side * 4, a.radius * .75);
        ctx.lineTo(heel + side * 9, a.radius * .75); ctx.stroke();
      }
      ctx.restore();
    }
    const tpose = a === world.player && world.traversal ? traversalPose(world.traversal) : null;
    // Grounding: the soft contact shadow under every body — drawn BEFORE the
    // leap swell so an airborne leaper's shadow stays put while the body rises.
    // A MOUNTED rider casts none: its seat floats on the steed's back, and
    // the steed's own shadow is the pair's contact with the ground.
    // THE EMERGENCE GRAMMAR (vis/emergeLayer.ts): an ARRIVING body draws
    // through its motion's pose — the rise's climb through a clipped ground
    // line, the burst's overshoot, the condense's alpha-in, the drop's fall
    // — its shadow growing with it; the hold's untargetable never ghosts it.
    const entry = world.emergences.length && !a.dead ? emergeRecordOf(world,a) : undefined;
    const epose = entry ? emergePoseOf(world,a,entry) : null;
    const arrival = this.inRenderPass && this.attachedArrivals.size && !a.dead ? this.attachedArrivals.get(a.id) : undefined;
    const descent = !epose && !tpose && arrival?.fx ? arrivalDescents.get(arrival.fx) : undefined;
    const arrivalAge = descent && arrival ? clamp(1-arrival.life/arrival.maxLife,0,1) : 1;
    const lift = descent ? descentLift(arrivalAge,descent) : 0;
    const spawnInBt = !epose && !descent && a.spawnedAt >= 0 && a.spawnedAt > world.zoneEnteredAt + 1
      ? (world.time - a.spawnedAt) / VIS_CFG.body.spawnInSeconds : -1;
    const spawnInActive = spawnInBt >= 0 && spawnInBt < 1;
    const poseMovedGround = !!(tpose || a.flying || a.leap || epose || descent || spawnInActive);
    const groundXf = needGroundXf && poseMovedGround ? ctx.getTransform() : undefined;
    if (a.mountId === undefined) {
      drawShadow(ctx, 0, 0, a.radius, (a.untargetable && !epose ? 0.4 : 1) * (tpose ? Math.max(0.05, tpose.shadow) : 1) * (epose ? epose.shadow : 1) * (descent ? 1-.58*lift/descent.lift : 1));
    }
    // The hero wears a soft class-colored ground halo — you find yourself in a
    // brawl by presence, not by hunting the cursor.
    if (a === world.player) {
      drawGlow(ctx, 0, a.radius * 0.3, a.radius * VIS_CFG.body.heroHaloScale,
        a.color, VIS_CFG.body.heroHaloAlpha, false);
    }
    if (tpose) {
      ctx.translate(0, -tpose.lift);
      ctx.scale(tpose.scale, tpose.scale);
      if (tpose.spin) ctx.rotate(tpose.spin);
    }
    // TRUE FLIGHT reads at a glance: the body rides LIFTED and bobbing
    // above its grounded shadow (drawn at the true position before this).
    if (a.flying) {
      ctx.translate(0, -(7 + (this.quietHud?.matches ? 0 : Math.sin(world.time * 3.1 + bodySeedOf(a) * 1.7) * 2.2)));
    }
    // Airborne leapers swell along the arc.
    const saddle = a.caparisonSteed ? a : a.mountId !== undefined ? world.riddenMountOf(a) : null;
    if (!this.quietHud?.matches && !a.downed && saddle?.caparisonSteed &&
        (saddle.caparisonSteed.phase === 'approaching' || saddle.caparisonSteed.speed > 5)) {
      const heavy = saddle.defId === 'cinder_howdah';
      const beat = Math.sin(world.time * (heavy ? 8 : 15) + bodySeedOf(saddle));
      const weight = saddle.caparisonSteed.phase === 'approaching' ? 1 : Math.min(1, saddle.caparisonSteed.speed / 150);
      ctx.translate(0, -(heavy ? 1.5 : 3.4) * weight * Math.max(0, beat));
    }
    if (a.leap) {
      const t = 1 - a.leap.timer / a.leap.total;
      const s = 1 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
      // THE VENT-RIDE (LeapState.vent): the body RIDES THE COLUMN — lifted
      // screen-up along the arc (the traversal rise's lift, combat scale)
      // over its grounded shadow, so the flight reads as a launch, not a hop.
      if (a.leap.vault) ctx.translate(0, -10 * Math.sin(Math.PI * t));
      if (a.leap.vent) ctx.translate(0, -VIS_CFG.ventRide.lift * Math.sin(Math.PI * Math.min(1, Math.max(0, t))));
      ctx.scale(s, s);
    }
    // SPAWN-IN: a mid-play arrival (summon, construct, offering effigy,
    // hatch, streamer) GROWS into the world over a breath. Zone-load
    // population is exempt — its stamp rides the zone's own entry beat.
    if (epose) {
      // The ground line clips BEFORE the pose's own offset (a rising body
      // climbs through a fixed line); then the climb/fall/overshoot/lean.
      if (epose.clipBelow !== null) {
        const R4 = a.radius * 4;
        ctx.beginPath();
        ctx.rect(-R4, -R4 * 2, R4 * 2, R4 * 2 + epose.clipBelow);
        ctx.clip();
      }
      ctx.translate(epose.dx, epose.dy);
      if (epose.shear) ctx.transform(1, 0, epose.shear, 1, 0, 0);
      if (epose.sx !== 1 || epose.sy !== 1) ctx.scale(epose.sx, epose.sy);
    } else if (spawnInActive) {
      const from = VIS_CFG.body.spawnInFrom;
      const s = from + (1 - from) * (1 - (1 - spawnInBt) * (1 - spawnInBt)); // easeOutQuad
      ctx.scale(s, s);
    }
    if (a.untargetable && !epose) {
      const untargetableAlpha = lookOf(a.look)?.untargetableAlpha ?? .55;
      ctx.globalAlpha = Number.isFinite(untargetableAlpha) ? clamp(untargetableAlpha, 0, 1) : .55;
    }
    if (epose) ctx.globalAlpha = epose.alpha; // the arrival owns its own fade-in
    if (tpose) ctx.globalAlpha = 1; // a traversal's rise stays solid — cinema, not stealth
    if (a.sheet.get('invisible') > 0) ctx.globalAlpha = 0.3;
    else if (concealmentActive(a, world.time) || a.sheet.get('detectability') < 1) ctx.globalAlpha = 0.55;
    // GHOSTING AS A STATE (StatusDef.ghostAlpha, collected above): the
    // deepest worn ghost FLOORS whatever the other fade lanes chose (min
    // — never stacks, never brightens; the traversal's cinema stays
    // solid, its own law).
    if (!tpose && statusGhost < ctx.globalAlpha) ctx.globalAlpha = statusGhost;
    // THE SIGHT VEIL hides bodies the hero's eye cannot reach (smoothed, so
    // a cover-slip reads as slipping behind the bole, never a pop). The
    // local hero IS the eye — never self-veiled.
    if (a !== world.player) {
      const shade = this.sightVeil.actorShade(a, this.frameDt);
      if (shade > 0.01) ctx.globalAlpha *= 1 - shade;
    }
    // Echo riders: a ghost-faded copy of their owner — the dashed seam ring
    // after the body keeps the lie legible (construct.kind ships on the wire).
    if (a.construct?.kind === 'echo') ctx.globalAlpha = 0.45;
    // WANING PRESENCE (Actor.wane 0..1, system-stamped): the body pulses
    // toward transparent, dipping deeper as the wane rises — a thing fading
    // in the coming light. Multiplies, so it composes with the flags above.
    if (a.wane > 0) {
      const dip = a.wane * VIS_CFG.body.waneDepth;
      ctx.globalAlpha *= 1 - dip * (0.5 + 0.5 * Math.sin(world.time * VIS_CFG.body.waneRate + a.id * 1.7));
    }
    // THE TELL FABRIC's worn dress (engine/tells.ts): materialized channel
    // state, identity-stable until a quantized value moves. Every channel
    // below rides a mechanism this path already owns — the alpha lanes,
    // the pre-bake color swap, the tone glow, the breathe transform, the
    // live-part pass, the adorn bake. The transparency channel folds here
    // so overlays ride the same fade (a fading body fades whole).
    const tdress = a.tellSpecs?.length ? tellDressOf(a) : undefined;
    if (tdress && tdress.alpha < 1) ctx.globalAlpha *= tdress.alpha;
    // Paint the shaft upright after visibility is established, then lower the actual wisp and its pinions together.
    if(descent){
      drawArrivalLight(ctx,a.radius,arrivalAge,descent);
      ctx.translate(0,-a.radius*lift);
      ctx.globalAlpha*=.14+.86*(1-(1-Math.min(1,arrivalAge/.20))**2);
    }
    const reveal = arrival?.fx && arrivalBodyReveals.get(arrival.fx);
    if (reveal && arrival) {
      const u=clamp((1-arrival.life/arrival.maxLife)/reveal.fullAt,0,1);
      ctx.globalAlpha*=reveal.floor+(1-reveal.floor)*u*u*(3-2*u);
    }
    // Every overlay from here rides the same fade as the body itself.
    if (entry?.spec.art === 'broodFlight' && entry.actorId === a.id) {
      drawEntryWings(ctx,a.radius,1-entry.life/entry.maxLife,a.facing);
    }
    const baseAlpha = ctx.globalAlpha;
    // Body-local drawing shares the native flight height, emergence, clipping and sight fade.
    const wornArrival = arrival?.fx && wornArrivals.has(arrival.fx) ? arrival : undefined;
    if (arrival && !wornArrival) {
      ctx.save();
      this.drawFlash({ ...arrival, pos: { x: 0, y: 0 }, facing: a.facing }, true);
      ctx.restore();
    }
    if (guardWarning) {
      if (groundXf) { ctx.save(); ctx.setTransform(groundXf); drawGuardReleaseGround(ctx, guardWarning); ctx.restore(); }
      else drawGuardReleaseGround(ctx, guardWarning);
    }
    if (encounterWarning) drawEncounterCue(ctx, encounterWarning, a.radius);

    // THE BAKED BODY (vis/body.ts): the def's own shape/color/adorn — plus an
    // optional material — compiled once into a shaded sprite: volume light,
    // surface texture, gloss, emissive halo and silhouette outline. Runtime
    // is a blit; identity semantics (which shapes rotate with facing, adorns
    // always tracking it) are unchanged.
    const cosmeticLoadout = cosmeticLoadoutFor(world, a);
    if (cosmeticLoadout || isSeatedActor) {
      this.cosmeticTrails.draw(ctx, world, a, cosmeticLoadout);
    }
    if (cosmeticLoadout && !a.owner && a.cosmeticKind !== 'wisp') {
      drawCosmeticOrbit(ctx, cosmeticPick(cosmeticLoadout, 'playerEffect')?.paint, a.radius, world.time);
    }
    const baseBodyLook = (this.actorBaseLook ??= { shape: a.shape, radius: a.radius, color: a.color });
    baseBodyLook.field = undefined;
    baseBodyLook.shape = a.shape;
    baseBodyLook.radius = a.radius;
    baseBodyLook.color = a.color;
    // The tell dress's adorn channel swaps the silhouette accent at its
    // threshold — a different cached sprite, bounded by construction.
    baseBodyLook.material = a.material;
    baseBodyLook.adorn = tdress?.adorn ?? a.adorn;
    baseBodyLook.look = a.look;
    baseBodyLook.outline = a.isMinion() ? '#b06bd4' : undefined;
    baseBodyLook.demonHorns = !!FACTIONS[a.faction ?? '']?.nubHorns;
    baseBodyLook.extraParts = a.extraParts;
    baseBodyLook.separateActionParts = false;
    baseBodyLook.separateWalkParts = false;
    const look: BodyLook = cosmeticLoadout
      ? cosmeticBody(baseBodyLook, cosmeticLoadout, a.isMinion(), a.cosmeticKind === 'wisp', { defId: a.defId, skill: cosmeticSummonSkill(a) })
      : baseBodyLook;
    const cosmeticAvatar = cosmeticLoadout && !a.owner ? cosmeticPick(cosmeticLoadout, 'avatar')?.paint : undefined;
    if (cosmeticAvatar?.motif) drawCosmeticMotif(ctx, cosmeticAvatar.motif, cosmeticAvatar.color ?? '#c4b2f2',
      a.radius + 8, -a.radius - 8, 5);
    // Scale the drawing only. Actor geometry, sockets, segment paths, targeting
    // and simulation radii are authoritative. A swapped model keeps its own art.
    const playerModel = isSeatedActor && a.cosmeticKind !== 'wisp' ? classModelFor(look.look) : undefined;
    const model = playerModel ?? (!isSeatedActor && a.defId ? MONSTERS[a.defId] : undefined);
    const design = model && model.look === look.look ? fieldDesign(model.id) : undefined;
    const sourceLook = lookOf(look.look);
    const gait = !design || playerModel ? sourceLook?.walk : undefined;
    const motion = design && model && !playerModel
      ? motionKind(model.id, design.family, a.flying || a.levitates || !!model.levitates) : 'default';
    const profile = MOTION[motion];
    // Floating components share the same vertical displacement as their
    // carrier. A chord also shares its pulse so each facet can answer in turn.
    const socket = bodySocketOf(a);
    const chord = socket?.root.defId === 'first_chord';
    const carrier = motion === 'suspend' || chord ? socket?.root : undefined;
    const idlePhase = world.time * profile.rate + bodySeedOf(carrier ?? a) * 1.53;
    const animate = !this.quietHud?.matches && !a.downed && !a.dead;
    const cycle = gait?.cycle ?? profile.cycle;
    const { actionPose, walkPose, mountedWalk, field } = resolveBodyPose(a, world.time, {
      id: design && model ? model.id : undefined, kind: motion, cycle, idlePhase,
      animate, traversal: !!(tpose || epose), sailing: !!world.sailing, player: !!playerModel, saddle,
    });
    if (design && model) {
      look.radius = a.radius * design.radius / model.radius;
      if (field && a.anatomyState?.severedMask) field.severedMask = a.anatomyState.severedMask;
      look.field = field;
    }
    const half = spriteHalf(look.radius, look.field);
    // THE HIT FLASH (vis/hitFlash.ts): the landed blow's composed overlay,
    // resolved ONCE per body per frame — a silent body pays one field read.
    const flashA = hitFlashAlphaOf(a);
    const lookDef = design ? undefined : sourceLook; // the new painting owns its own limbs, gear and animation
    // THE COLOR DRIFT (vis/colorDrift.ts): a look whose color is weather —
    // the base morphs through its registered palette on the world clock
    // (quantized, so the bake cache meets a bounded set) and every derived
    // tone follows. The per-body seed desyncs a herd within one shared sky.
    if (sourceLook?.drift) look.color = driftColor(sourceLook.drift, look.color, world.time, a.id);
    if (a.tone && sourceLook?.toneTint) look.color = mixHex(look.color, toneTint(a.tone), clamp(sourceLook.toneTint, 0, 1));
    // TELL TINT rides the same pre-bake color swap (quantized upstream + 1/12
    // step guard so monster windup pulses reuse 13 cached bodySprite steps).
    if (tdress?.tint) look.color = mixHex(look.color, tdress.tint.color, Math.round(tdress.tint.f * 12) / 12);
    // Part-grammar portraits are whole-body poses: they ALWAYS track facing.
    if (look.field && (look.color !== model?.color || tdress?.tint)) {
      look.field.tint = look.color;
      look.field.strength = tdress?.tint ? Math.round(tdress.tint.f * 12) / 12 : 0.36;
    }
    // The rear bell hangs from its yoke facing away from the mausoleum.
    // Keep the part's combat facing and the standalone bell study unchanged.
    const rearBell = socket?.root.defId === 'primeval_ironbell' && model?.id === 'primeval_ironbell_bell';
    const rot = rearBell ? a.facing + Math.PI : design || bodyTracksFacing(a.shape,lookDef) ? a.facing : 0;
    // SURFACE MIRROR (RegionKind.surfaceMirror — ice today): a faded, flipped
    // ghost of the body beneath it — the frozen sheet reflects its crossers.
    // (The mirror reflects the CALM base look even mid-flash — the overlay
    // language keeps the body drawn, so the old flash skip is retired.)
    if (regionKind(a.groundKind)?.surfaceMirror) {
      ctx.save();
      ctx.translate(0, a.radius * 1.85);
      ctx.scale(1, -0.8);
      if (rot !== 0) ctx.rotate(-rot);
      ctx.globalAlpha = 0.13 * baseAlpha;
      ctx.drawImage(bodySprite(look), -half, -half);
      ctx.restore();
    }
    // ATTUNED TONE (the attunement fabric, engine/tuning.ts): a tuned body
    // POOLS its element beneath itself — a soft breathing glow in the tone's
    // tint. Status pips show the list; this tells WHAT the
    // crystal is at a glance, across the arena. Render-only read of
    // Actor.tone (the bake stays tone-free: one sprite serves every
    // element); the handful of tunable fixtures per zone keeps it cheap.
    if (a.tone) {
      const tint = toneTint(a.tone);
      const pulse = 0.72 + 0.28 * Math.sin(world.time * 2.4 + a.id * 0.9);
      const gr = a.radius * 2.0;
      const spr = baked('tonePool|' + tint, 132, 132, (bctx) => {
        const g = bctx.createRadialGradient(0, 0, 64 * 0.175, 0, 0, 64);
        g.addColorStop(0, tint);
        g.addColorStop(1, withAlpha(tint, 0));
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.arc(0, 0, 64, 0, Math.PI * 2);
        bctx.fill();
      });
      const span = gr * (132 / 64);
      ctx.globalAlpha = 0.36 * pulse * baseAlpha;
      ctx.drawImage(spr, -span * 0.5, -span * 0.5, span, span);
      ctx.globalAlpha = baseAlpha;
    }
    // TELL GLOW (the tone pool's kin): a state-fed under-halo whose alpha
    // IS the reading — an accumulator brightens toward its burst, a
    // gloamborn kindles in its hour. Color defaults to the body's own.
    if (tdress?.glow) {
      const gc = tdress.glow.color ?? look.color;
      const gr = a.radius * 1.9;
      const spr = baked('tellGlow|' + gc, 132, 132, (bctx) => {
        const g = bctx.createRadialGradient(0, 0, 64 * (0.3 / 1.9), 0, 0, 64);
        g.addColorStop(0, gc);
        g.addColorStop(1, withAlpha(gc, 0));
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.arc(0, 0, 64, 0, Math.PI * 2);
        bctx.fill();
      });
      const span = gr * (132 / 64);
      ctx.globalAlpha = tdress.glow.a * baseAlpha;
      ctx.drawImage(spr, -span * 0.5, -span * 0.5, span, span);
      ctx.globalAlpha = baseAlpha;
    }
    const isComet = !!(a.caromRun || a.statuses.some(s => s.id === 'caroming'));
    const cometColor = isComet ? (cosmeticSkillPaint(world, a, 'caged_comet').color ?? '#8ad0e8') : '';
    if (isComet) drawCometBodyUnder(ctx, a, cometColor, world.time);
    ctx.save();
    // THE FALLEN BODY: a downed seat draws AS ITSELF crushed — the rampage
    // fabric's fell-face read (squash + fade + a sink toward the feet), so a
    // body out of the fight LOOKS out of the fight (the scene covenant's
    // felled field, a co-op ally awaiting the knee). Stillness is the pose:
    // the breathe transform stands down with it. Presentation only — the
    // pose never touches the hitbox.
    if (a.downed) {
      const fp = VIS_CFG.body.fallenPose;
      ctx.translate(0, a.radius * fp.sink);
      ctx.scale(fp.sx, fp.sy);
      ctx.globalAlpha *= fp.alpha;
    }
    // Idle breathing — a live transform over the static bake. Scenery
    // (barrels, spawners) holds still; living things never quite do.
    if (!a.passive && animate && profile.breath && look.field?.beat === undefined) {
      const breathe = 1 + VIS_CFG.body.breatheAmp * profile.breath
        * Math.sin(world.time * VIS_CFG.body.breatheRate + bodySeedOf(a) * 1.31);
      ctx.scale(breathe, breathe);
    }
    // TELL POSTURE: the swell channel scales the DRAW (the breathe law —
    // presentation, never the hitbox), and the SIGNED lean channel shifts
    // the body along its facing — positive hunkers forward with a screen
    // squash (the stalk), negative cants BACKWARD with the same formula
    // rising instead (the reader's back foot, the coiled load). One
    // transform, both postures; the sign does the work.
    if (tdress) {
      if (tdress.scale !== 1) ctx.scale(tdress.scale, tdress.scale);
      if (tdress.lean !== 0) {
        const k = tdress.lean;
        ctx.translate(Math.cos(a.facing) * k * TELL_CFG.lean.shift * a.radius,
          Math.sin(a.facing) * k * TELL_CFG.lean.shift * a.radius);
        ctx.scale(1, 1 - k * TELL_CFG.lean.squash);
      }
    }
    const inkAlpha = a===world.player ? this.localInk.opacity : 1;
    const bodyCues = collectStatusBodyCues(a, !hudBuffBearer, (this.actorBodyCuesBuf ??= []), inkAlpha);
    const bodyCueLean = statusBodyLean(a, bodyCues) + warningCueLean(guardWarning, a.casting ? undefined : encounterWarning);
    if (bodyCueLean !== 0) {
      ctx.translate(Math.cos(a.facing) * bodyCueLean * TELL_CFG.lean.shift * a.radius,
        Math.sin(a.facing) * bodyCueLean * TELL_CFG.lean.shift * a.radius);
      ctx.scale(1, 1 - bodyCueLean * TELL_CFG.lean.squash);
    }
    // Native traversal/emergence owns its pose; ordinary attacks move only
    // the painted body/adorn, leaving ground geometry and meters anchored.
    let sepAction = false;
    if (lookDef) {
      let cached = this.lookActionMemo.get(lookDef);
      if (cached === undefined) {
        cached = lookDef.parts.some(p => !!p.action);
        this.lookActionMemo.set(lookDef, cached);
      }
      sepAction = cached;
    }
    look.separateActionParts = sepAction;
    look.separateWalkParts = !!lookDef?.walk;
    if (lookDef?.walk) {
      if (rot !== 0) ctx.rotate(rot);
      drawWalkParts(ctx, look, lookDef.walk, a.facing, walkPose);
      if (rot !== 0) ctx.rotate(-rot);
    }
    // Cast/strike posture owns the torso; mobile skills may still take steps.
    if (gait && !actionPose) applyWalkBodyPose(ctx, a.radius, gait, walkPose);
    if (animate && !tpose && !epose && !a.leap && !a.passive && a.mountId === undefined && !a.caparisonSteed && motion !== 'default') {
      applyCreatureMotion(ctx, motion, carrier?.radius ?? a.radius, idlePhase, carrier?.flying ?? a.flying, actionPose, walkPose);
    }
    if (mountedWalk && socket && model) {
      const { root, def } = socket;
      applyMountedStep(ctx, model.id, root.defId, root.radius, root.facing, def.dx, def.dy, mountedWalk);
    }
    applyBodyActionPose(ctx, actionPose, a.radius);
    const ownCastPreparation = a.casting && (a === world.localSeat.actor || (isSeatedActor && world.seats.some(s => s.couch && s.actor === a)))
      && world.account.cosmetics.loadout.castingEffects !== false ? playerCastPreparation(a) : undefined;
    const castPreparationColor = ownCastPreparation
      ? cosmeticSkillPaint(world, a, ownCastPreparation.profile.skillId).color ?? a.casting!.inst.def.color ?? a.color : a.color;
    if (ownCastPreparation) drawCastPreparation(ctx, ownCastPreparation, castPreparationColor, 'behind');
    if (rot !== 0) ctx.rotate(rot);
    if(!reflection)this.drawCombatBodyEdge(a.pos,look);
    if (motion === 'post' && animate && a.hitFlash > 0) {
      const pivot = look.radius * .29;
      ctx.translate(-pivot, 0);
      ctx.rotate(postRecoil(a.hitFlash, a.material === 'stone'));
      ctx.translate(pivot, 0);
    }
    ctx.drawImage(bodySprite(look), -half, -half);
    const raised = wornArrival?.fx && raisedWorldMoments.has(wornArrival.fx);
    if ((a.questBinding || a.writToken || a.quarryCut || a.boneGrafts?.length || raised) && !reflection && !a.dead && this.anatomyCueVisible(a, world)) this.raisedBearers.push(a);
    if(a.tag==='long_night_coach')paintCoachWard(ctx,a.radius,world.time);
    if(lookDef?.griefWound)drawGriefWound(ctx,a.radius,1-a.life/Math.max(1,a.maxLife()),lookDef.griefWound,world.time);
    if (wornArrival && !raised) {
      // The torso has already turned; the attachment shares its walk and cast pose.
      // Coatings, wounds and hit feedback still have the foreground.
      ctx.save();
      const upright = wornArrival.fx !== undefined && uprightWornArrivals.has(wornArrival.fx);
      if (upright) ctx.rotate(-rot);
      this.drawFlash({ ...wornArrival, pos: { x: 0, y: 0 }, facing: upright ? a.facing : a.facing - rot }, true);
      ctx.restore();
    }
    if (bodyCues.length > 0) {
      const prevCoatAlpha = ctx.globalAlpha;
      for (let ci = 0; ci < bodyCues.length; ci++) {
        const coating = bodyCues[ci].coating;
        if (!coating) continue;
        ctx.globalAlpha = prevCoatAlpha * coating.alpha;
        ctx.drawImage(bodyTintSprite(look, coating.color), -half, -half);
      }
      ctx.globalAlpha = prevCoatAlpha;
    }
    if (a.spectralVeil) {
      const veil = a.spectralVeil;
      ctx.save();
      drawBodyHitFlash(ctx, look, veil.alpha * (0.8 + 0.2 * Math.sin(world.time * 4 + a.id)), veil.color);
      ctx.strokeStyle = veil.color; ctx.globalAlpha *= veil.alpha; ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const t = world.time * 1.4 + i * Math.PI * 2 / 3;
        ctx.beginPath(); ctx.arc(0, 0, a.radius * (1.1 + 0.12 * Math.sin(t)), t, t + 0.9); ctx.stroke();
      }
      ctx.restore();
    }
    // THE HIT FLASH rides the body's own pose — a white wash or rim OVER
    // the bake, never a swap: tints, live parts and worn gauges keep
    // speaking beneath it, and baseAlpha already folds every fade lane.
    if (flashA > 0) drawBodyHitFlash(ctx, look, baseAlpha * flashA, hitTintOf(a.hitFlashType)); // THE HIT TINT: the blow's type colors the flash
    // Animated look parts (wisps, flames) ride in the same facing space.
    if (look.separateActionParts && lookDef) drawActionParts(ctx, look, lookDef, actionPose,
      baseAlpha * flashA, hitTintOf(a.hitFlashType));
    if (lookDef?.live) drawLiveParts(ctx, look, lookDef,
      world.time + (lookDef.staggerLive ? hash01(a.id, 47) * 13 : 0));
    if (rot !== 0) ctx.rotate(-rot);
    // Independent of the spawn attachment. Both may be active during a
    // threshold strike. Life bars and live gauges always have priority.
    const change = this.inRenderPass && this.bodyMoments.size && !a.dead ? this.bodyMoments.get(a.id) : undefined;
    if (change && this.anatomyCueVisible(a, world)) {
      this.drawFlash({ ...change, pos: { x: 0, y: 0 }, radius: a.radius, facing: a.facing + (change.facing ?? 0) }, true);
    }
    // THE WORN GAUGES (tell dress parts): live meters in facing space —
    // the adorn law (a gauge tracks the snout on every body, look or
    // legacy). Values already live in each instance's params (`fill`).
    if (tdress?.parts) {
      if (a.facing !== 0) ctx.rotate(a.facing);
      drawPartSpecs(ctx, look, tdress.parts, world.time, a.tellMotion, a.facing);
      if (a.facing !== 0) ctx.rotate(-a.facing);
    }
    if (bodyCues.length > 0) {
      if (a.facing !== 0) ctx.rotate(a.facing);
      drawStatusBodyCue(ctx, look, bodyCues, world.time + a.id * .731, false);
      if (a.facing !== 0) ctx.rotate(-a.facing);
    }
    const cosmeticAdorn = cosmeticLoadout
      ? cosmeticPick(cosmeticLoadout, a.cosmeticKind === 'wisp' ? 'wispSkin' : a.isMinion() ? 'summonSkin' : 'playerSkin')?.paint.adorn
      : undefined;
    let adornImg: HTMLCanvasElement | null = null;
    if (cosmeticAdorn || (!design && !lookDef && look.adorn && look.adorn !== 'tentacles')) {
      if (cosmeticAdorn) {
        const adornLook = (this.actorAdornLook ??= { shape: look.shape, radius: look.radius, color: look.color });
        adornLook.shape = look.shape;
        adornLook.radius = look.radius;
        adornLook.color = look.color;
        adornLook.material = look.material;
        adornLook.adorn = look.adorn;
        adornLook.look = undefined;
        adornLook.outline = look.outline;
        adornLook.demonHorns = look.demonHorns;
        adornLook.extraParts = look.extraParts;
        adornImg = adornSprite(adornLook);
      } else {
        adornImg = adornSprite(look);
      }
    }
    if (adornImg) {
      if (a.facing !== 0) ctx.rotate(a.facing);
      ctx.drawImage(adornImg, -half, -half);
      if (flashA > 0) drawAdornHitFlash(ctx, look, baseAlpha * flashA);
      if (a.facing !== 0) ctx.rotate(-a.facing);
    }
    if (bodyCues.length > 0) drawStatusBodyCue(ctx, look, bodyCues, world.time + a.id * .731, true);
    drawMechanicMarks(ctx, this.mechanicMarksOf(a, world.time), a.radius, world.time);
    if (ownCastPreparation) drawCastPreparation(ctx, ownCastPreparation, castPreparationColor, 'front');
    ctx.restore();
    if (a.construct?.kind === 'echo') {
      ctx.setLineDash(ECHO_DASH);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius + 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(EMPTY_DASH);
    }

    // Keep the legacy treatment for unprofiled custom statuses and buffs.
    if (!a.dead && !a.downed && !bodyCues.length && fxCount === 0 && !armedCues.length && a.statuses.length) {
      const fallbackStatus = a.statuses.find(s => s.remaining > 0 && s.stacks > 0 && STATUS_DEFS[s.id] && !STATUS_DEFS[s.id].beneficial && !DEBUFF_LOOKS[s.id]);
      const sd = fallbackStatus && STATUS_DEFS[fallbackStatus.id];
      if (sd) {
        const pulse = 0.6 + 0.4 * Math.sin(world.time * 5 + a.id);
        ctx.strokeStyle = sd.color;
        ctx.globalAlpha = Math.min(baseAlpha, VIS_CFG.body.statusRingAlpha * pulse);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, a.radius + 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = baseAlpha;
      }
    }

    // WORN BODY FX (StatusDef.bodyFx — the visible-infection law: a changed
    // body must LOOK changed): the enshrouding under-light plus a mote skin —
    // 'fume' wisps rising off the shoulders (the miasma), 'bubbles' crawling
    // the rim to a pop (the adrenal froth). All phases derive from the sim
    // clock + the actor id (no render-side rng — the beatless doctrine), and
    // co-op clients resolve the same rows from their own status registry.
    if (fxCount > 1) {
      for (let i = 1; i < fxCount; i++) {
        const cur = fxScratch[i];
        let j = i - 1;
        while (j >= 0 && (fxScratch[j].id > cur.id)) {
          fxScratch[j + 1] = fxScratch[j];
          j--;
        }
        fxScratch[j + 1] = cur;
      }
    }
    for (let fi = 0; fi < fxCount; fi++) {
      const { bodyFx, bank: bodyFxBank } = fxScratch[fi];
      const t = world.time, seed = a.id * 0.7;
      if (bodyFx.glow) {
        const breathe = 0.8 + 0.2 * Math.sin(t * 2.4 + seed);
        drawGlow(ctx, 0, a.radius * 0.25, a.radius * (bodyFx.glowScale ?? 1.9),
          bodyFx.glow, Math.min(baseAlpha, (bodyFx.glowAlpha ?? 0.22) * breathe * bodyFxBank));
      }
      // THE RIM (StatusDef.bodyFx.rim — the offered contract's tell): baked
      // once per (color, radius, width) to avoid live Skia shadowBlur stalls.
      if (bodyFx.rim) {
        const breathe = 0.85 + 0.15 * Math.sin(t * 2.4 + seed);
        ctx.globalAlpha = Math.min(baseAlpha, (bodyFx.rimAlpha ?? 0.6) * breathe * bodyFxBank);
        if (typeof document !== 'undefined') {
          const spr = fxRimSprite(a.radius, bodyFx.rim, bodyFx.rimWidth ?? 1.5);
          ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
        } else {
          ctx.strokeStyle = bodyFx.rim;
          ctx.lineWidth = bodyFx.rimWidth ?? 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, a.radius + 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = baseAlpha;
      }
      if (bodyFx.motes) {
        ctx.fillStyle = bodyFx.moteColor ?? bodyFx.glow ?? '#8fd24a';
        if (bodyFx.motes === 'fume') {
          // Wisps: born near the crown, rising, thinning, looping — a banked
          // wound steams by its fraction (one wisp at a faint bank, three full).
          const nWisps = bodyFxBank < 1 ? Math.max(1, Math.round(3 * bodyFxBank)) : 3;
          for (let i = 0; i < nWisps; i++) {
            const cyc = t * 0.45 + i * 0.37 + seed;
            const ph = ((cyc % 1) + 1) % 1;
            const wob = Math.sin(t * 2.2 + i * 1.9 + seed) * 3;
            ctx.globalAlpha = Math.min(baseAlpha, 0.34 * (1 - ph));
            ctx.beginPath();
            ctx.arc(Math.cos(seed + i * 2.1 + Math.floor(cyc) * 1.7) * a.radius * 0.6 + wob,
              -a.radius * 0.3 - ph * (a.radius + 14), 2.2 + 2.6 * ph, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Bubbles: orbiting the rim, swelling to a pop at the loop's end.
          for (let i = 0; i < 4; i++) {
            const ph = (((t * 0.8 + i * 0.29 + seed) % 1) + 1) % 1;
            const ang = seed + i * 1.6 + t * 1.1;
            const r = a.radius + 3 + ph * 4;
            ctx.globalAlpha = Math.min(baseAlpha, 0.4 * (ph < 0.85 ? 1 : (1 - ph) / 0.15));
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r * 0.8, 1.6 + 2 * ph, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = baseAlpha;
      }
    }

    // The insignia sits below the actor. Leave bearer warnings outside
    // the rails, with active power set into the jewellery itself.
    const rankMode=a.rarity&&a.rarity!=='normal' ? this.getSettings?.().enemyRankStyle??DEFAULT_ENEMY_RANK : 'off';
    if(rankMode!=='off')drawEnemyRank(ctx,a,world.time,!!this.quietHud?.matches,rankMode);
    if (a.magicPack && a.rarity) {
      const ring = RARITY_DEFS[a.rarity].ring;
      drawMagicPackRole(ctx,a,world.time);
      if (a.magicPackPower > 0) {
        const tell = MAGIC_PACK_CFG.tell;
        const pipCol = MAGIC_PACKS[a.magicPack.mechanic]?.color ?? ring;
        const pip = typeof document !== 'undefined' ? rarityPipSprite(tell.pipRadius,pipCol,ring) : undefined;
        const distR = a.radius + tell.rimOffset;
        ctx.save();
        ctx.fillStyle = pipCol;
        for(let i=0;i<a.magicPackPower;i++){
          // Alternate shoulders, leaving the central clasp and life bar clear.
          const angle = Math.PI/2 + (i%2 ? 1 : -1)*(tell.firstAngle + Math.floor(i/2)*tell.angleStep);
          const px = Math.cos(angle)*distR, py = Math.sin(angle)*distR;
          if(pip) ctx.drawImage(pip,px-pip.width/2,py-pip.height/2);
          else {
            ctx.beginPath();
            ctx.arc(px,py,tell.pipRadius,0,Math.PI*2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    // (The skeleton's rib overlay now bakes into the ribcage body sprite.)
    if (isComet) drawCometBodyOver(ctx, a, cometColor, world.time);

    // Guard stance: the raised shield arc, fading as its health drains.
    if (a.casting?.mode === 'guard' && a.casting.inst.def.guard) {
      const cs = a.casting;
      const frac = Math.max(0, (cs.shield ?? 0) / (cs.maxShield ?? 1));
      const arcRad = guardArcRadians(a);
      const r = a.radius + 9 - (guardWarning ? a.radius * WARNING_CUE_CFG.bash.shieldPull * guardWarning.progress : 0);
      ctx.save();
      drawRaisedGuard(ctx,r,a.facing,arcRad,frac,cs.inst.def.color,baseAlpha);
      ctx.strokeStyle = cs.inst.def.color;
      ctx.lineWidth = 5;
      ctx.globalAlpha = baseAlpha * (0.35 + 0.55 * frac);
      ctx.beginPath();
      ctx.arc(0, 0, r, a.facing - arcRad / 2, a.facing + arcRad / 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.globalAlpha = baseAlpha * 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, a.facing - arcRad / 2, a.facing + arcRad / 2);
      ctx.stroke();
      ctx.restore();
    }

    if (VIS_CFG.altar.influence.enabled && world.altars.length > 0
      && world.altars.some((al, i) => al.def.influenceCue !== false && al.def.mods.length > 0 && al.affected.has(a.id) && a.sheet.hasSource('altar:' + (al.uid ?? i)))) {
      const altarRows = altarInfluences(a, world.altars);
      if (altarRows.length) {
        ctx.save(); ctx.globalAlpha = baseAlpha;
        drawAltarInfluence(ctx, altarRows, a.radius, a.pos, world.time);
        ctx.restore();
      }
    }
    if (a.remoteFrameBody || a.frameState || a.frameCharging) {
      const frameCue = world.frameArts.bodyPresentation(a);
      if (frameCue) {
        ctx.save(); ctx.globalAlpha = baseAlpha;
        drawFrameBodyCue(ctx, a, frameCue, world.time);
        ctx.restore();
      }
    }
    drawShellCue(ctx, a, world.time);
    if (a.lastGaspAt && !a.downed && !a.dead) {
      ctx.save(); ctx.globalAlpha = baseAlpha;
      drawSurvivalDistress(ctx, a.lastGaspAt, a.radius, world.time, a.id);
      ctx.restore();
    }
    const hasPayloadBody = !hudBuffBearer && (a.payloadCues !== undefined
      ? a.payloadCues.some(r => r.kind !== 'carom' && r.profile !== false)
      : (a.primedPours.length > 0
        || a.skills.some(s => !!s && !!instanceUseCharges(s))
        || (world.pendingAmbushes.length > 0 && world.pendingAmbushes.some(am => am.caster === a))));
    if (hasPayloadBody) {
      const payloadRows = payloadCueRows(a, world);
      if (payloadRows.some(r => r.kind !== 'carom' && r.profile !== false)) {
        ctx.save(); ctx.globalAlpha = baseAlpha;
        drawPayloadBody(ctx, payloadRows, a.radius);
        ctx.restore();
      }
    }
    if (a.procCues !== undefined ? a.procCues.length > 0 : (a.buffs.size > 0 || a.runes.length > 0 || a.procCuePulses.length > 0)) {
      // Impact effects stay on their victim, including a player struck by a rider.
      const procRows = hudBuffBearer
        ? (a.procCues ?? a.procCuePulses).filter(row => row.phase === 'pop' || (row.phase === 'release' && row.id.startsWith('rider:')))
        : procCueRows(a);
      if (procRows.length > 0) {
        ctx.save(); ctx.globalAlpha = baseAlpha;
        drawProcBody(ctx, procRows, a.radius);
        ctx.restore();
      }
    }
    if (!hudBuffBearer && !a.dead && !a.downed && (a.buffPresentation?.length || a.buffs.size || a.charges.size || a.statuses.length || a.passiveBuffGrants?.gates.length)) {
      const mantleRows = buffMantleRows(a);
      if (mantleRows.length > 0) {
        ctx.save(); ctx.globalAlpha = baseAlpha;
        drawBuffMantle(ctx, mantleRows, a.radius, a.facing, world.time + a.id * .731);
        ctx.restore();
      }
    }
    const hasAnatomy = a.anatomyCues !== undefined
      ? (a.anatomyCues.weakpoints.length > 0 || a.anatomyCues.parts.length > 0 || a.anatomyCues.segments.length > 0 || !!a.anatomyCues.part)
      : (!!a.partActors?.length || a.partScars.length > 0 || !!a.partLink
        || !!(a.worm?.hittable && a.worm.wounds && a.worm.segments.length)
        || (a.statuses.length > 0 && a.statuses.some(s => s.window !== undefined && s.remaining > 0)));
    const anatomyState = hasAnatomy ? anatomyCueState(a) : EMPTY_ANATOMY_CUE;
    if (anatomyState.weakpoints.length > 0 || anatomyState.part || anatomyState.parts.some(p => p.broken)) {
      ctx.save(); ctx.globalAlpha = baseAlpha;
      drawAnatomyBody(ctx, anatomyState, a.radius, a.facing);
      ctx.restore();
    }
    if (!a.downed && (a.feedingCues !== undefined
      ? (a.feedingCues.gains.length > 0 || !!a.feedingCues.meal || !!a.feedingCues.mass)
      : (a.restoreGains.length > 0 || !!a.feedingMeal || (a.casting?.mode === 'channel' && (a.casting.amalgamFed ?? 0) > 0)))) {
      const feedState = feedingCueState(a);
      if (feedState.gains.length > 0 || feedState.meal || feedState.mass) {
        ctx.save(); ctx.globalAlpha = baseAlpha;
        drawFeedingBody(ctx, feedState, a.radius, a.pos, world.time);
        ctx.restore();
      }
    }
    if (!a.downed && !a.companionDormant && (a.companionCues !== undefined ? !!a.companionCues.stance : !!a.standingOrder)) {
      const compState = companionCueState(a, world);
      if (compState.stance) {
        ctx.save(); ctx.globalAlpha = baseAlpha;
        drawCompanionCueBody(ctx, compState, a.radius, a.facing);
        ctx.restore();
      }
    }
    if (hasPoolGround && poolCues) {
      ctx.save();
      if (groundXf) ctx.setTransform(groundXf);
      ctx.globalAlpha = baseAlpha;
      drawPoolVents(ctx, poolCues, world.time); ctx.restore();
    }
    drawPoiseCue(ctx, a);
    if (reactiveCue || wardCue) {
      ctx.save();
      if (groundXf) ctx.setTransform(groundXf);
      ctx.globalAlpha = baseAlpha;
      drawReactiveCue(ctx, a.radius, reactiveCue, world.time);
      if (wardCue) drawWardBody(ctx, a.radius, a.wardCueProfile);
      ctx.restore();
    }
    if (armedCues.length) {
      ctx.save();
      if (groundXf) ctx.setTransform(groundXf);
      ctx.globalAlpha = baseAlpha;
      drawArmedCues(ctx, a.radius, armedCues, world.time); ctx.restore();
    }
    drawParryReady(ctx, a);
    if (!ownCastPreparation && a.casting) drawCastingCue(ctx, a);
    if (!hudBuffBearer && !a.downed && (a.selfBankCues !== undefined ? a.selfBankCues.length > 0
      : ((!!a.ironWard && a.ironWard.until > world.time && a.ironWard.stored > 0)
        || (a.poolCues ? a.poolCues.some(p => p.banked > 0) : a.skills.some(s => !!s?.def.pool))))) {
      drawSelfBanks(ctx, selfBankCuesOf(a, world.time), a.radius);
    }
    if (!a.dead && a.presenceBadge) drawPresenceBadge(ctx, a.presenceBadge, a.radius);
    if (a.construct) drawDeviceState(ctx, a);
    if (hasComboGround && comboCues) {
      ctx.save();
      if (groundXf) ctx.setTransform(groundXf);
      ctx.globalAlpha = baseAlpha;
      drawComboBody(ctx, a.radius, comboCues); ctx.restore();
    }

    // FEAR GLYPH (the harrowing ladder, status.ts): dread reads BEFORE the
    // rout — quiver ticks fan over the crown as stacks climb (trembling on
    // the sim clock). Outward tracks show a broken nerve on any bearer.
    if (harrowStacks > 0 || panicked) {
      const fxCfg = VIS_CFG.fx;
      if (panicked) {
        const jit = Math.sin(world.time * 17 + a.id * 1.3) * 1.6;
        ctx.strokeStyle = fxCfg.fearPanicColor;
        ctx.lineWidth = 2;
        ctx.globalAlpha = fxCfg.fearGlyphAlpha;
        ctx.beginPath();
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 0; i < 2; i++) {
            const x2 = side * (a.radius + 2 + i * 4 + jit);
            ctx.moveTo(x2, -3); ctx.lineTo(x2 + side * 3, 0); ctx.lineTo(x2, 3);
          }
        }
        ctx.stroke();
      }
      if (harrowStacks > 0) {
        const n = Math.min(5, harrowStacks);
        ctx.strokeStyle = fxCfg.fearQuiverColor;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = fxCfg.fearGlyphAlpha * (0.5 + 0.1 * n);
        for (let i = 0; i < n; i++) {
          const aa = -Math.PI / 2 + (i - (n - 1) / 2) * 0.42;
          const jx = Math.sin(world.time * 13 + i * 1.7 + a.id) * 1.4;
          const bx = Math.cos(aa) * (a.radius + 6) + jx;
          const by = Math.sin(aa) * (a.radius + 6);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(aa) * 5, by + Math.sin(aa) * 5);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // Protection domes: the bubble around the construct.
    if (a.construct?.domeRadius) {
      const t2 = world.time;
      const wardScale = a.construct.kind === 'dome' ? 1 : 0.65;
      ctx.globalAlpha = (0.1 + 0.04 * Math.sin(t2 * 2.5)) * wardScale;
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.arc(0, 0, a.construct.domeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.5 * wardScale;
      ctx.strokeStyle = a.color;
      ctx.lineWidth = a.construct.kind === 'dome' ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, a.construct.domeRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Armed fuse: an urgent blinking ring closing in on the bang.
    if (a.fuse !== undefined) {
      const blink = Math.sin(world.time * 25) > 0;
      ctx.globalAlpha = blink ? 0.9 : 0.4;
      ctx.strokeStyle = '#ff5050';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius + 6 + a.fuse * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // AIM TICK — the facing pointer on everything that ACTS in a direction
    // (a cast pins facing to the cast lock, so this is also the honest
    // "where it will land" line). Things that don't act don't aim (barrels
    // aren't plotting), and neither does furniture whose pose froze at
    // placement (Actor.aims — bone walls, embeds). Style and opacity are
    // the player's call (Settings.aimTick): any registry style, 0 hides.
    if (!a.passive && a.aims) {
      const tick = this.getSettings?.().aimTick ?? DEFAULT_AIM_TICK;
      const alpha = baseAlpha * clamp(tick.alpha, 0, 1);
      if (alpha > 0.01) {
        const style = AIM_TICK_STYLES[tick.style] ?? AIM_TICK_STYLES[DEFAULT_AIM_TICK.style];
        ctx.globalAlpha = alpha;
        if (!style.playerOverlay || a !== world.player) style.draw(ctx, a.facing, a.radius);
        ctx.globalAlpha = baseAlpha;
      }
    }

    // Iron banding on breakables (LookDef.banding): containers read as
    // containers. The LOOK carries it — never a defId compare — so any new
    // container def joins by wearing (or declaring) a banded look.
    const banding = lookDef?.banding;
    if (banding === 'hoops') {
      ctx.strokeStyle = '#c8a87a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, a.radius * 0.38, 0, Math.PI * 2);
      ctx.stroke();
    } else if (banding === 'cross') {
      ctx.strokeStyle = '#c8a87a';
      ctx.lineWidth = 2;
      const r = a.radius * 0.85;
      ctx.beginPath();
      ctx.moveTo(-r, -r); ctx.lineTo(r, r);
      ctx.moveTo(-r, r); ctx.lineTo(r, -r);
      ctx.stroke();
    }

    // Ears/horns/spikes/wings bake into the adorn sprite above. TENTACLES
    // stay live — the eldritch writhe is per-frame motion no bake can hold.
    if (!design && a.adorn === 'tentacles') {
      const t = world.time;
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 2;
      for (let s = 0; s < 6; s++) {
        const base = a.facing + (s / 6) * Math.PI * 2;
        const wob = Math.sin(t * 3 + s) * 0.5;
        const bx0 = Math.cos(base) * a.radius, by0 = Math.sin(base) * a.radius;
        const tx0 = Math.cos(base + wob) * a.radius * 1.9, ty0 = Math.sin(base + wob) * a.radius * 1.9;
        const cx0 = Math.cos(base + wob * 0.5) * a.radius * 1.5;
        const cy0 = Math.sin(base + wob * 0.5) * a.radius * 1.5;
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.quadraticCurveTo(cx0, cy0, tx0, ty0);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Armed nearby hostiles remain identifiable before a first hit. Use the
    // same structural threat identity as field discipline, never a species list
    // or hidden AI target. Native visibility/tier admission still owns this pass.
    const tc = VIS_CFG.combatFocus.threats;
    const useMeterLayout = !!this.inRenderPass;
    const meterY = y + (entry?.spec.art && epose ? Math.min(0,epose.dy) : 0) - (descent ? a.radius * (lift + 1.25 * (1 - arrivalAge)) : 0);
    if (a !== world.player && !this.directorClean) {
      const mark=rankMode==='marks'&&a.rarity&&a.rarity!=='normal'&&!reflection&&
        canIdentify(a)&&this.anatomyCueVisible(a,world)?a.rarity:undefined;
      const originalMend = a.dead || a.downed ? undefined : (a.feedingCues !== undefined ? a.feedingCues.mend : a.mendCue);
      const mend = originalMend && dressedMend(originalMend,world.account.cosmetics.symbolPrefs);
      const hurtOrAnatomy = a.life < a.maxLife() - 0.5 || anatomyState.weakpoints.length > 0 || anatomyState.parts.length > 0 || !!anatomyState.part;
      const nearbyThreat = tc.enabled && world.isPressingFoe(a, world.player.pos, world.player.tier, tc.radius);
      if ((nearbyThreat || hurtOrAnatomy || mend) && getReveal() > .05) {
        const bw = Math.max(a.radius * 2.2, nearbyThreat ? tc.minWidth : 0,
          anatomyState.weakpoints.length ? ANATOMY_CUE_CFG.overheadWidth : 0);
        const frac = clamp(a.life / a.maxLife(), 0, 1);
        const parts = anatomyState.parts.length > 0 || anatomyState.segments.some(s => s.frac < 1);
        const meterWidth = parts ? Math.max(bw, 90) : bw;
        const meterTop = parts ? meterY - anatomyOverheadRise(anatomyState, a.radius, a.facing) - 31 : meterY - a.radius - 11;
        // Reserve the rank cut in the same displacement group as the life
        // meter. A displaced bar keeps its mark and its exact health scale.
        const tag=mark?12:0;
        // Numbers rise through the space above the bar. Keep the crest
        // beside the meter in that mode, opposite the rank and clear of pips.
        const beside = mend && !mend.quiet && hasNumbers(symbolsFor(world.account.cosmetics.symbolPrefs,'healing',mend.symbolSource)) && floatKindOn(this.getSettings?.().floatKinds,'healing');
        const stacked = mend && !beside && (a.absorbTotal>0 || a.es>0 || a.poise<a.maxPoise()-.5);
        const crestY = beside ? meterY-a.radius-8 : meterTop-(stacked ? 19 : 10);
        const top = mend ? Math.min(meterTop,crestY-12) : meterTop;
        const paint=()=>{
          const alpha=ctx.globalAlpha;
          if (mend && !nearbyThreat && !hurtOrAnatomy) ctx.globalAlpha *= mendFade(mend);
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(x - bw / 2, meterY - a.radius - 9, bw, 4);
          ctx.fillStyle = a.team === 'enemy' ? '#c03030' : '#40b050';
          ctx.fillRect(x - bw / 2, meterY - a.radius - 9, bw * frac, 4);
          ctx.globalAlpha=alpha;
          if (mend) mendMeter(ctx,mend,x-bw/2,meterY-a.radius-9,bw,frac,beside ? x+meterWidth/2+13 : x,crestY,!!this.quietHud?.matches);
          if(mark)rankMark(ctx,mark,x-bw/2-6,meterY-a.radius-7,.86);
          drawWeakPointBar(ctx, anatomyState.weakpoints, x - bw / 2, meterY - a.radius - 9, bw, 4, frac);
          drawAnatomyMeters(ctx, anatomyState, x, meterY - anatomyOverheadRise(anatomyState, a.radius, a.facing) - 29, Math.max(bw, 90));
        };
        if (useMeterLayout) {
          this.combatMeters.add(a, { x:x-meterWidth/2-2-tag, y:top, w:meterWidth+4+tag+(beside?25:0), h:meterY-a.radius-3-top+(beside?7:0) },paint);
        } else paint();
      } else if (mark && getReveal()>.05) {
        const my=meterY-a.radius-7;
        const paint=()=>rankMark(ctx,mark,x,my,.86);
        if(useMeterLayout)this.combatMeters.add(a,{x:x-6,y:my-5,w:12,h:10},paint);
        else paint();
      }
    }
    if (!a.dead && a.construct?.cultivarStage) {
      drawPlantCues(ctx, x, y, a.radius, a.construct.cultivarStrain ?? 'untamed',
        a.construct.cultivarHarvestAt !== undefined, a.reverseStages);
    }
    if (!a.dead && (a.leydenRiposte || a.remoteRiposte)) {
      const remaining = a.leydenRiposte?.remaining ?? (a.remoteRiposte!.until - world.time);
      const duration = a.leydenRiposte?.duration ?? a.remoteRiposte!.duration;
      drawRiposteBrace(ctx, a.pos, a.radius, a.facing, remaining / Math.max(.001, duration));
    }
    if (a.assaultAura) {
      ctx.save(); ctx.strokeStyle = 'rgba(216,198,124,0.28)'; ctx.fillStyle = 'rgba(216,198,124,0.025)';
      ctx.beginPath(); ctx.arc(x, y, ASSAULT.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (a.assaultOrbit) {
      ctx.fillStyle = '#efda8a'; ctx.strokeStyle = '#98752e';
      for (const point of assaultOrbitPositions(a, world.time)) {
        const bx = x + point.x - a.pos.x, by = y + point.y - a.pos.y;
        ctx.beginPath(); ctx.moveTo(bx, by - 6); ctx.lineTo(bx + 4, by);
        ctx.lineTo(bx, by + 6); ctx.lineTo(bx - 4, by); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    // THE PLY ROW (engine/plies.ts): a plied body wears PIPS, not a bar —
    // each dot one hit it can still eat. Same dent rule as every bar
    // (untorn stays clean); once the plies spend out, the ordinary life
    // bar above takes over and the body reads EXPOSED.
    if (a !== world.player && !this.directorClean && a.pliesMax > 0 && a.plies > 0 && a.plies < a.pliesMax && getReveal() > .05) {
      const pip = PLY_CFG.pip;
      const w = (a.pliesMax - 1) * pip.gap;
      if (useMeterLayout) {
        this.combatMeters.add(a, { x: x - w / 2 - pip.r, y: meterY - a.radius - 8 - pip.r, w: w + pip.r * 2, h: pip.r * 2 }, () => {
          for (let i = 0; i < a.pliesMax; i++) {
            ctx.fillStyle = i < a.plies ? pip.color : pip.spentColor;
            ctx.beginPath();
            ctx.arc(x - w / 2 + i * pip.gap, meterY - a.radius - 8, pip.r, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      } else {
        for (let i = 0; i < a.pliesMax; i++) {
          ctx.fillStyle = i < a.plies ? pip.color : pip.spentColor;
          ctx.beginPath();
          ctx.arc(x - w / 2 + i * pip.gap, meterY - a.radius - 8, pip.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Cultivars keep the same clock width as their bodies grow.
    const isCultivar = a.construct?.cultivarStage !== undefined;
    const localRide = a.caparisonSteed?.phase === 'ridden' && a.owner === world.player;
    if (a !== world.player && !this.directorClean && a.owner && a.lifespan > 0 && (isCultivar || a.radius >= 14) && a.lifespanTotal > 0 && (localRide || getReveal() > .05)) {
      const bw = isCultivar ? 30 : a.radius * 2.2;
      const fill = bw * clamp(a.remainingLifespan(world.time) / a.lifespanTotal, 0, 1);
      if (useMeterLayout) {
        this.combatMeters.add(a, { x: x - bw / 2, y: meterY - a.radius - 5.5, w: bw, h: 2.5 }, () => {
          ctx.fillStyle = localRide ? '#e1b668' : '#b8a0e0';
          ctx.fillRect(x - bw / 2, meterY - a.radius - 5.5, fill, 2.5);
        });
      } else {
        ctx.fillStyle = localRide ? '#e1b668' : '#b8a0e0';
        ctx.fillRect(x - bw / 2, meterY - a.radius - 5.5, fill, 2.5);
      }
    }

    // Layered-defense bars: energy shield (cyan) and absorb (white) — the
    // shield bar follows the same dent rule (full ES on a full body = clean).
    if (!this.directorClean && a.es > 0 && a.maxEs() > 0 && a.es < a.maxEs() - 0.5 && getReveal() > .05) {
      const bw = a.radius * 2.2;
      if (useMeterLayout) {
        this.combatMeters.add(a, { x: x - bw / 2, y: meterY - a.radius - 13, w: bw, h: 3 }, () => {
          ctx.fillStyle = '#5ad8d8';
          ctx.fillRect(x - bw / 2, meterY - a.radius - 13, bw * clamp(a.es / a.maxEs(), 0, 1), 3);
        });
      } else {
        ctx.fillStyle = '#5ad8d8';
        ctx.fillRect(x - bw / 2, meterY - a.radius - 13, bw * clamp(a.es / a.maxEs(), 0, 1), 3);
      }
    }
    if (!this.directorClean && a.absorbTotal > 0 && getReveal() > .05) {
      const bw = a.radius * 2.2;
      if (useMeterLayout) {
        this.combatMeters.add(a, { x: x - bw / 2, y: meterY - a.radius - 16, w: bw, h: 2.5 }, () => {
          ctx.fillStyle = '#e8f0f8';
          ctx.fillRect(x - bw / 2, meterY - a.radius - 16, bw * Math.min(1, a.absorbTotal / 60), 2.5);
        });
      } else {
        ctx.fillStyle = '#e8f0f8';
        ctx.fillRect(x - bw / 2, meterY - a.radius - 16, bw * Math.min(1, a.absorbTotal / 60), 2.5);
      }
    }
    // POISE sliver (bronze): shown once the break-bar is DENTED — full bars
    // stay invisible so ordinary mobs read clean. A broken bar dims while
    // it climbs back to the re-arm line.
    if (a !== world.player && !this.directorClean) {
      const mp = a.maxPoise();
      if (mp > 0 && a.poise < mp - 0.5 && getReveal() > .05) {
        const bw = a.radius * 2.2;
        if (useMeterLayout) {
          this.combatMeters.add(a, { x: x - bw / 2, y: meterY - a.radius - 19, w: bw, h: 2.5 }, () => {
            ctx.fillStyle = a.poiseBroken ? '#7a6438' : '#d8b06a';
            ctx.fillRect(x - bw / 2, meterY - a.radius - 19, bw * clamp(a.poise / mp, 0, 1), 2.5);
          });
        } else {
          ctx.fillStyle = a.poiseBroken ? '#7a6438' : '#d8b06a';
          ctx.fillRect(x - bw / 2, meterY - a.radius - 19, bw * clamp(a.poise / mp, 0, 1), 2.5);
        }
      }
    }

    // Overhead TEXT — names and prompts — queues for the post-fade label
    // pass (drawLabels): doodads never drown the words, and the reveal gate
    // keeps a concealed actor's text as hidden as its body.

    // NPCs that fill a town role (MonsterDef.npcRole) wear their names.
    if (a.team === 'player' && a.defId && MONSTERS[a.defId]?.npcRole) {
      // THE VESSEL NAMES (data/mu.ts — the hub between lives): a class
      // apparition's name HOVERS — a slow per-vessel bob, phase-split by id,
      // the one moving thing over each still body — and a VEILED vessel's
      // ink dims to present-but-not (ephemeral and nothing; the dealt hand
      // alone wears the warm gold). Every other role keeps the classic seat.
      let dy = 8;
      let ink = '#e8c87a';
      if (MONSTERS[a.defId].npcRole === APPARITION_ROLE) {
        dy = 10 + Math.sin(world.time * MU_CFG.bob.hz * Math.PI * 2 + a.id * 1.7) * MU_CFG.bob.px;
        if (a.statuses.some(s => s.id === 'mu_veiled')) {
          ink = MU_CFG.veiledInk;
          if (a.vesselAnswer) drawVesselAnswer(ctx, x, y, a.radius, world.time - a.vesselAnswer.at, a.vesselAnswer.pending);
        }
      }
      this.queueLabel(a, a.name, ink, dy, { font: '10px Verdana', stroke: false });
    }

    // Keep the actor's concealment/story gates above this presentation read.
    const speechFocusLine = this.speechFocusLines.size > 0 ? this.speechFocusLines.get(a) : undefined;
    if (world.speechFocusTarget?.()?.id === a.id) this.dialogueVisibleSpeaker = a;
    if (speechFocusLine && (!this.dialogueReaderEnabled() || speechFocusLine.seatId !== world.localSeat.id)) {
      this.queueSpeech(a, speechFocusLine.text, speechFocusLine.color);
    }

    // Status pips
    if (inkAlpha > 0 && !a.dead && !a.downed && statuses.length > 0) {
      const previousAlpha=ctx.globalAlpha;
      ctx.globalAlpha*=inkAlpha;
      let px = x - a.radius;
      const py = y + a.radius + 4;
      for (let si = 0; si < statuses.length; si++) {
        const s = statuses[si];
        if (s.remaining <= 0 || s.stacks <= 0) continue;
        const def = STATUS_DEFS[s.id];
        if (!def || def.beneficial) continue;
        // The still pearl already identifies the entranced world body.
        if (s.id === 'entranced') continue;
        ctx.fillStyle = def.color;
        ctx.fillRect(px, py, 6, 6);
        px += 8;
      }
      ctx.globalAlpha=previousAlpha;
    }

    // Local direct-melee preparation shares native footprint geometry. Host
    // resolution owns the co-op read; only the controlling seat sees this guide.
    if (a === world.localSeat.actor && (this.getSettings?.().castTelegraphs ?? true)) drawMeleeReach(ctx, a);

    // FORESIGHT (render/vis/foresightLayer.ts paints it; engine/foresight.ts resolves it):
    // an enemy wind-up marks where the blow will land, in the skill's color, firming toward
    // impact. Toggleable (Settings.castTelegraphs). THE FORESIGHT ON THE WIRE: a render
    // shell's stub carries the host's own geometry and never resolves (its def holds no
    // delivery: the resolve threw there and killed every client loop); every cast the World
    // runs resolves its own, exactly as this painter always did.
    if (a.team === 'enemy' && a.casting && (this.getSettings?.().castTelegraphs ?? true)) {
      const fc = a.casting;
      const geo = foresightView(a, fc);
      if (geo) drawForesight(ctx, geo, x, y, a.facing, foresightProgress(fc));
    }

    // THE STRUGGLE METER (the grab fabric): a held body wears its break
    // meter above the head — the victim reads how close freedom is, the
    // HOLDER reads how long the catch will keep, and every ally reads
    // where the rescue stands.
    if (!this.directorClean && (a.heldBy !== undefined || a.grabHud) && getReveal() > .05) {
      if (useMeterLayout) {
        this.combatMeters.add(a, { x: x - 50, y: y - a.radius - 29, w: 100, h: 22 }, () => this.drawGrabMeter(a, world));
      } else {
        this.drawGrabMeter(a, world);
      }
    }

    // Cast bars keep their native anchor, independently of optional meter
    // relocation. The later pass changes visibility and stacking only.
    if (!this.directorClean && a.casting && getReveal() > .05) {
      const bar = prepareCastBar(a, world, this.getSettings?.(), inspectionGestureHeld(), !!this.quietHud?.matches);
      if (bar) this.castBars.add(bar);
    }
  }

  /** Active auras: a soft tinted field around each bearer. */
  /** The Voyage's hero skin: a lapstrake hull nosing along the facing, a mast
   *  + wind-bellied sail in the seat's class color, and a fading wake. The
   *  account's SHIP scales the hull and tints the timbers (the Vault ladder
   *  is visible on the water). */
  private drawBoat(a: Actor, world: World): void {
    const { ctx } = this;
    const ship = world.voyageShip();
    ctx.save();
    ctx.translate(a.pos.x, a.pos.y);
    const bob = Math.sin(world.time * 2.1 + a.id * 1.7) * 1.6;
    ctx.translate(0, bob);
    ctx.rotate(a.facing + Math.PI / 2);
    const L = a.radius * 2.4 * ship.hullScale, W = a.radius * 1.35 * ship.hullScale;
    // (The wake is no longer painted here — the moving hull seeds the SAME
    // water-ripple motion FX walking bodies make, trailing real expanding
    // rings from the stern. See updateMotionFx's boat branch.)
    // Hull: a pointed bow, a squared stern — timbers tinted by the ship tier.
    ctx.fillStyle = a.hitFlash > 0 ? '#ffffff' : ship.color;
    ctx.strokeStyle = '#2c2013';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -L * 0.62);                    // bow
    ctx.quadraticCurveTo(W * 0.62, -L * 0.1, W * 0.5, L * 0.45);
    ctx.lineTo(-W * 0.5, L * 0.45);              // stern
    ctx.quadraticCurveTo(-W * 0.62, -L * 0.1, 0, -L * 0.62);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Deck strakes.
    ctx.strokeStyle = 'rgba(44,32,19,0.6)';
    ctx.lineWidth = 1;
    for (const t of [-0.15, 0.15]) {
      ctx.beginPath(); ctx.moveTo(-W * 0.36, L * (t + 0.1)); ctx.lineTo(W * 0.36, L * (t + 0.1)); ctx.stroke();
    }
    // Mast + the class-colored sail, bellied by a phantom wind.
    ctx.fillStyle = '#2c2013';
    ctx.fillRect(-1.5, -L * 0.18, 3, L * 0.5);
    const belly = 0.55 + 0.1 * Math.sin(world.time * 1.7);
    ctx.fillStyle = a.color;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(0, -L * 0.16);
    ctx.quadraticCurveTo(W * belly, L * 0.05, 0, L * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  private drawAuras(world: World): void {
    const { ctx } = this;
    const t = world.time;
    const z = this.zoom;
    const canCull = z > 0 && this.canvas.width > 0 && this.canvas.height > 0;
    const x0 = this.cam.x, y0 = this.cam.y;
    const x1 = x0 + (canCull ? this.canvas.width / z : 0);
    const y1 = y0 + (canCull ? this.canvas.height / z : 0);
    const pool = (world.seamlessSurfaceActive && world.seamlessAwakeActors.length > 0)
      ? world.seamlessAwakeActors
      : world.actors;
    for (const a of pool) {
      if (a.dead) continue;
      if (a.hivecallHud?.remaining !== undefined && a.skills.some(s => s?.def.hivecall && s.treeNodes?.includes('royal_carapace'))) {
        const hr = HIVECALL.auraRadius + 8;
        if (!canCull || (a.pos.x + hr >= x0 && a.pos.x - hr <= x1 && a.pos.y + hr >= y0 && a.pos.y - hr <= y1)) {
          ctx.globalAlpha = 0.08; ctx.fillStyle = '#b8d060';
          ctx.beginPath(); ctx.arc(a.pos.x, a.pos.y, HIVECALL.auraRadius, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 0.4; ctx.strokeStyle = '#b8d060'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      if (a.activeAuras?.size) {
        for (const aura of a.activeAuras.values()) {
          const ar = aura.radius + 32;
          if (canCull && (a.pos.x + ar < x0 || a.pos.x - ar > x1 || a.pos.y + ar < y0 || a.pos.y - ar > y1)) continue;
          const color = cosmeticSkillPaint(world, a, aura.inst.def.id).color ?? aura.inst.def.color;
          const pulse = 0.06 + 0.02 * Math.sin(t * 3);
          ctx.globalAlpha = pulse;
          ctx.fillStyle = color;
          ctx.beginPath();
          this.traceAoe(a.pos.x, a.pos.y, aura.radius, aura.shape, a.facing);
          ctx.fill();
          ctx.globalAlpha = 0.35;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.globalAlpha = 1;
          drawSkillField(ctx, { skillId: aura.inst.def.id, layoutSeed: aura.layoutSeed ?? a.id, pos: a.pos, radius: aura.radius,
            color, shape: aura.shape, facing: aura.shape === AOE_SHAPE.circle ? 0 : a.facing, delay: 0, exploded: true,
            linger: 1, tier: a.tier ?? 0, telegraph: 0 }, t);
        }
      }
      if (a.construct?.armillaryPole && a.summonInst && a.owner) {
        const oSpec = instanceSyzygy(a.summonInst);
        if (oSpec?.kind === 'orrery') {
          const oTags = skillContextTags(a.summonInst, grantedTags(a.summonInst));
          const oExtra = instanceMods(a.summonInst);
          const aoeScale = Math.max(0.25, a.owner.sheet.get('aoeRadius', oTags, oExtra));
          const shape = a.owner.sheet.get('aoeShape', oTags, oExtra);
          const r = (oSpec.orreryRadius ?? 140) * aoeScale;
          const color = a.construct.armillaryPole === 'solar' ? '#ffd278' : '#9ec8ff';
          ctx.globalAlpha = 0.06 + 0.02 * Math.sin(t * 3.6);
          ctx.fillStyle = color;
          ctx.beginPath();
          this.traceAoe(a.pos.x, a.pos.y, r, shape, a.facing);
          ctx.fill();
          ctx.globalAlpha = 0.34;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.globalAlpha = 1;
          drawSkillField(ctx, { skillId: a.summonInst.def.id, pos: a.pos, radius: r,
            color, shape, facing: a.facing, delay: 0, exploded: true,
            linger: 1, tier: a.tier ?? 0, telegraph: 0 }, t);
        }
      }
      if (a.construct?.cultivarStage !== undefined) {
        const stage = a.construct.cultivarStage;
        const stageCode = cultivarStageToCode(stage);
        const strain = a.construct.cultivarStrain ?? 'untamed';
        const strainCol = cultivarStrainColor(strain, a.color);
        if (a.summonInst && a.owner) {
          const cSpec = instanceCultivar(a.summonInst);
          if (cSpec?.kind === 'censer' && stage !== 'radicle') {
            const cTags = skillContextTags(a.summonInst, grantedTags(a.summonInst));
            const cExtra = instanceMods(a.summonInst);
            const aoeScale = Math.max(0.25, a.owner.sheet.get('aoeRadius', cTags, cExtra));
            const canopyRad = Math.max(0.35, a.owner.sheet.get('canopyRadius', cTags, cExtra));
            // The Ward shelter always uses radial distance. Its offensive pulse owns the converted shape.
            const shape = AOE_SHAPE.circle;
            const r = cultivarPulseRadius(cSpec,stage,canopyRad,aoeScale);
            ctx.globalAlpha = 0.045 + 0.015 * stageCode + 0.015 * Math.sin(t * 2.8);
            ctx.fillStyle = strainCol;
            ctx.beginPath();
            this.traceAoe(a.pos.x, a.pos.y, r, shape, a.facing);
            ctx.fill();
            ctx.globalAlpha = 0.24 + 0.06 * stageCode;
            ctx.strokeStyle = strainCol;
            ctx.lineWidth = 1.3;
            ctx.stroke();
            ctx.globalAlpha = 1;
            drawSkillField(ctx, { skillId:a.summonInst.def.id, layoutSeed:a.id, pos:a.pos, radius:r,
              color:strainCol, shape, facing:shape === AOE_SHAPE.circle ? 0 : a.facing,
              delay:0, exploded:true, linger:1, tier:a.tier ?? 0, telegraph:0 },t);
          }
        }
      }
      if (a.construct?.leydenCatchRadius !== undefined) {
        const catchR = a.construct.leydenCatchRadius;
        const ownerElemCol = a.owner && a.owner.leydenCharges > 0
          ? leydenElementColor(a.owner.leydenElement, a.color)
          : a.color;
        ctx.save();
        ctx.globalAlpha = 0.055 + 0.02 * Math.sin(t * 3.4);
        ctx.fillStyle = ownerElemCol;
        ctx.beginPath();
        ctx.arc(a.pos.x, a.pos.y, catchR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.32;
        ctx.strokeStyle = ownerElemCol;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
        drawLeydenOrbit(ctx, a.pos, a.radius + 7, ownerElemCol, t, { collector: true });
      }
      if (a.leydenWardCatchRadius > 0 || a.leydenCharges > 0) {
        const elemCol = leydenElementColor(a.leydenElement, '#78ecff');
        ctx.save();
        if (a.leydenWardCatchRadius > 0) {
          const wr = a.leydenWardCatchRadius;
          ctx.globalAlpha = 0.05 + 0.02 * Math.sin(t * 4.5);
          ctx.fillStyle = elemCol;
          ctx.beginPath();
          ctx.arc(a.pos.x, a.pos.y, wr, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.34;
          ctx.strokeStyle = elemCol;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
        if (a.leydenCharges > 0) drawLeydenOrbit(ctx, a.pos, a.radius + 11, elemCol, t, { charges: a.leydenCharges });
      }
      if (a.ferricHalo && a.ferricHalo.until > t) {
        const hInst = a.ferricHalo.inst;
        const hTags = skillContextTags(hInst.def, grantedTags(hInst));
        const hExtra = instanceMods(hInst);
        const aoeScale = Math.max(0.25, a.sheet.get('aoeRadius', hTags, hExtra));
        const r = a.ferricHalo.radius * aoeScale;
        const color = cosmeticSkillPaint(world, a, hInst.def.id).color ?? hInst.def.color;
        const pulse = 0.05 + 0.02 * Math.sin(t * 4.2);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = color;
        ctx.beginPath();
        this.traceAoe(a.pos.x, a.pos.y, r, 0, a.facing);
        ctx.fill();
        ctx.globalAlpha = 0.34;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
        drawSkillField(ctx, { skillId: hInst.def.id, pos: a.pos, radius: r,
          color, shape: 0, facing: a.facing, delay: 0, exploded: true,
          linger: 1, tier: a.tier ?? 0, telegraph: 0 }, t);
      }
      if (a.construct && (a.construct.armatureOverchargeUntil ?? 0) > t) {
        const ocRem = (a.construct.armatureOverchargeUntil ?? 0) - t;
        drawOvercharge(ctx, a.pos, a.radius + 10 + 2 * Math.sin(t * 9), t, ocRem);
      }
      if (a.caparisonSteed && a.owner && !a.owner.dead && a.riderIds?.length) {
        const cInst = a.caparisonSteed.inst;
        const color = cosmeticSkillPaint(world, a.owner, cInst.def.id).color ?? cInst.def.color;
        const barding = Math.min(0.8, a.caparisonSteed.bardingShare + Math.max(0, a.owner.sheet.get('bardingIntercept')));
        const r = a.radius * 1.42;
        ctx.globalAlpha = 0.05 + barding * 0.07 + 0.015 * Math.sin(t * 3.2);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(a.pos.x, a.pos.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.22 + barding * 0.24;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.globalAlpha = 1;
        drawBarding(ctx, a.pos, r, a.facing, color, barding);
      }
      const syzNeedle = a.syzygyNeedle ?? 0;
      const hasLiveTotality = (a.syzygyTotalityUntil ?? 0) > t || !!a.buffs?.has('syzygy_totality');
      if (!a.dead && a.syzygyStars) {
        ctx.save();
        ctx.fillStyle = '#ffdfa2';
        for (let i=0;i<a.syzygyStars;i++) {
          const ang=t*.6+i*Math.PI*2/a.syzygyStars;
          const x=a.pos.x+Math.cos(ang)*(a.radius+6), y=a.pos.y+Math.sin(ang)*(a.radius+6);
          ctx.beginPath(); ctx.moveTo(x,y-3.6); ctx.lineTo(x+2.1,y); ctx.lineTo(x,y+3.6); ctx.lineTo(x-2.1,y); ctx.fill();
        }
        ctx.restore();
      }
      if (!a.dead && (syzNeedle !== 0 || a.syzygyOverload || hasLiveTotality || a.buffs?.has('equinox_transit'))) {
        const frac = Math.max(-1, Math.min(1, syzNeedle / 100));
        const inTot = hasLiveTotality || !!a.buffs?.has('equinox_transit');
        const dialR = (a.radius ?? 14) + 11;
        const meridianAng = Math.PI * 0.5;
        const halfSpan = Math.PI * 0.42;
        // Subtle brass horological arc beneath the actor's feet:
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = inTot ? 0.52 : 0.28 + Math.abs(frac) * 0.22;
        ctx.strokeStyle = '#c8a86b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(a.pos.x, a.pos.y, dialR, meridianAng - halfSpan, meridianAng + halfSpan);
        ctx.stroke();
        // Each graduation is one unmodified Solar or Lunar spell.
        for (const point of [-1,-.75,-.5,-.25,.25,.5,.75,1]) {
          const angle=meridianAng-point*halfSpan, cs=Math.cos(angle), sn=Math.sin(angle);
          ctx.strokeStyle=point<0?'#92b9ff':'#ffd17b'; ctx.beginPath();
          ctx.moveTo(a.pos.x+cs*(dialR-2),a.pos.y+sn*(dialR-2));
          ctx.lineTo(a.pos.x+cs*(dialR+2),a.pos.y+sn*(dialR+2)); ctx.stroke();
        }
        // Meridian zero notch:
        ctx.beginPath();
        ctx.moveTo(a.pos.x, a.pos.y + dialR - 3);
        ctx.lineTo(a.pos.x, a.pos.y + dialR + 3);
        ctx.strokeStyle = '#fff3d1';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Active Solar (right/gold) or Lunar (left/silver-indigo) excursion sweep + bob:
        if (frac !== 0) {
          const handAng = meridianAng - frac * halfSpan;
          const handCol = frac > 0 ? '#ffbe58' : '#8ec4ff';
          ctx.globalAlpha = 0.72;
          ctx.strokeStyle = handCol;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(a.pos.x, a.pos.y, dialR, Math.min(meridianAng, handAng), Math.max(meridianAng, handAng));
          ctx.stroke();
          const bx = a.pos.x + Math.cos(handAng) * dialR;
          const by = a.pos.y + Math.sin(handAng) * dialR;
          ctx.fillStyle = handCol;
          ctx.beginPath();
          ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        // Syzygy Totality Corona / Umbra eclipse halo:
        if (inTot) {
          ctx.globalAlpha=1;
          drawTotality(ctx,a.pos,a.radius ?? 14,a.syzygyTotalityPole,t);
        }
        ctx.restore();
      }
      if (!a.dead && a.glassCage && a.glassCage.hp > 0) {
        const gc = a.glassCage;
        const frac = Math.max(0.05, Math.min(1, gc.hp / Math.max(1, gc.maxHp)));
        const cageR = (a.radius ?? 14) + 6;
        ctx.save();
        ctx.strokeStyle = gc.color || '#a8f0ff';
        ctx.globalAlpha = 0.35 + 0.35 * frac;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let hi = 0; hi < 6; hi++) {
          const hang = (hi / 6) * Math.PI * 2 - Math.PI * 0.5;
          const hx = a.pos.x + Math.cos(hang) * cageR;
          const hy = a.pos.y + Math.sin(hang) * cageR;
          if (hi === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(a.pos.x, a.pos.y, cageR + 2.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  /** Mark runes and gate tethers. */
  private companionCuePointVisible(p: Vec2, tier: number, world: World): boolean {
    return storyPointVisible(world, p, tier, this.stacked);
  }

  private drawCompanionCues(world: World): void {
    const ctx = this.ctx; let links = 0;
    const livePool = (world.seamlessSurfaceActive && world.seamlessAwakeActors.length > 0)
      ? world.seamlessAwakeActors
      : world.actors;
    for (const a of livePool) {
      if (a.dead) continue;
      const mayHaveCues = a.companionCues !== undefined
        ? (a.companionCues.links.length > 0 || a.companionCues.marks.length > 0)
        : ((!!a.owner && a.companionReturnTo !== undefined) || !!a.bond || !!a.casting
          || a.skills.some(s => !!s?.state?.markPos));
      if (!mayHaveCues || !this.anatomyCueVisible(a, world)) continue;
      const row = companionCueState(a, world);
      for (const l of row.links) {
        const target = world.actorById(l.to.id);
        if (links >= COMPANION_CUE_CFG.links || !target || !this.anatomyCueVisible(target, world)) continue;
        links++; ctx.save();
        ctx.globalAlpha *= Math.min(1 - this.sightVeil.actorShade(a, this.frameDt), 1 - this.sightVeil.actorShade(target, this.frameDt));
        drawCompanionCueLinks(ctx, { ...a.pos, radius: a.radius }, l, world.time); ctx.restore();
      }
      for (const m of row.marks) {
        if (!this.companionCuePointVisible(m, m.tier, world)) continue;
        ctx.save(); ctx.strokeStyle = m.color; ctx.lineWidth = 2; ctx.globalAlpha = .7;
        const r = COMPANION_CUE_CFG.markRadius;
        drawRecallMark(ctx, m.x, m.y, r * 1.4, m.color); ctx.restore();
      }
    }
  }

  private gateScratch: Actor[] = [];

  private drawMovementMarkers(world: World): void {
    const gates = this.gateScratch;
    gates.length = 0;
    const gateActors = (world.seamlessSurfaceActive && world.seamlessAwakeActors.length > 0)
      ? world.seamlessAwakeActors
      : world.actors;
    for (let i = 0; i < gateActors.length; i++) {
      const a = gateActors[i];
      if (!a.dead && a.construct?.kind === 'gate' && a.gateLink !== undefined) gates.push(a);
    }
    if (gates.length < 2) { gates.length = 0; return; }
    const { ctx } = this;
    const z = this.zoom;
    const canCull = z > 0 && this.canvas.width > 0 && this.canvas.height > 0;
    const x0 = this.cam.x - 12, y0 = this.cam.y - 12;
    const x1 = this.cam.x + (canCull ? this.canvas.width / z : 0) + 12;
    const y1 = this.cam.y + (canCull ? this.canvas.height / z : 0) + 12;
    // Gate tethers between paired portals
    for (let i = 0; i < gates.length; i++) {
      const a = gates[i];
      let partner: Actor | undefined;
      for (let j = 0; j < gates.length; j++) {
        if (gates[j].id === a.gateLink) { partner = gates[j]; break; }
      }
      if (!partner || partner.id < a.id) continue; // draw each pair once
      if (canCull) {
        const minX = Math.min(a.pos.x, partner.pos.x), maxX = Math.max(a.pos.x, partner.pos.x);
        const minY = Math.min(a.pos.y, partner.pos.y), maxY = Math.max(a.pos.y, partner.pos.y);
        if (maxX < x0 || minX > x1 || maxY < y0 || minY > y1) continue;
      }
      ctx.strokeStyle = a.color;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(a.pos.x, a.pos.y);
      ctx.lineTo(partner.pos.x, partner.pos.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    gates.length = 0;
  }

  /** The body comes to rest over the actual corpse. Inorganic deaths use
   * the same beat on the existing death flash, without minting remains.
   * Return how much of the bone glyph should be visible underneath. */
  private drawBodyFall(fall: BodyFall, pos: Vec2, time: number): number {
    const t = (time - fall.at) / BODY_FALL_SECONDS;
    if (t < 0 || t >= 1 || this.quietHud?.matches) return 1;
    const def = fall.defId ? MONSTERS[fall.defId] : undefined;
    const design = def && def.look === fall.look ? fieldDesign(def.id) : undefined;
    const look: BodyLook = { ...fall };
    const kind = design && def ? motionKind(def.id, design.family, !!fall.flight || !!def.levitates) : 'default';
    const vapor = deathVoiceOf(fall.material) === 'wisp';
    const low = hasBoundingGait(kind) || kind === 'spring' || kind === 'march' || kind === 'scuttle' || kind === 'heavyScuttle'
      || kind === 'coil' || kind === 'hop' || kind === 'crawl';
    // Brief recoil, an accelerating drop and a short compression on landing.
    const kick = Math.sin(Math.min(1, t / .42) * Math.PI);
    const drop = Math.min(1, t / .62) ** 2;
    const land = Math.sin(clamp((t - .62) / .23, 0, 1) * Math.PI);
    const fade = clamp((t - .30) / .70, 0, 1);
    const reveal = fade * fade * (3 - 2 * fade);
    if (design && def) {
      look.radius = fall.radius * design.radius / def.radius;
      look.field = { id: def.id, pose: -Math.round(drop * 4) / 4, mirror: fall.mirror };
    }
    const half = spriteHalf(look.radius, look.field);
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = 1 - reveal;
    ctx.translate(pos.x, pos.y);
    const lift = fall.flight ? 7 : hasHoverLift(kind) ? Math.min(5, fall.radius * .25) : 0;
    ctx.translate(0, -lift * (1 - drop) + fall.radius * (vapor ? -t * .8 : drop * .18 - kick * .08));
    ctx.translate(-Math.cos(fall.facing) * kick * fall.radius * .14, -Math.sin(fall.facing) * kick * fall.radius * .14);
    if (vapor) ctx.scale(1 - .7 * t, 1 + .32 * t);
    else ctx.scale(1 + .08 * land, 1 - (low ? .38 : .56) * drop - .09 * land);
    const angle = design || bodyTracksFacing(fall.shape, lookOf(fall.look)) ? fall.facing : 0;
    const sign = Math.cos(fall.facing) < 0 ? -1 : 1;
    ctx.rotate(angle + sign * ((vapor ? .24 * t : (low ? .33 : .96) * drop) - .13 * kick));
    ctx.drawImage(bodySprite(look), -half, -half);
    ctx.restore();
    return .18 + .82 * reveal;
  }

  /** Corpse remnants — the corpse economy's fuel, drawn as REMAINS: a dark
   *  settle-stain, a rib sweep, a long bone and the skull knuckle, sized by
   *  the fallen kind and sinking as the clock runs out. Cheap vector marks
   *  (≤ CORPSE_CFG.max alive), tinted faintly by the monster's own color so
   *  a field of mixed dead still reads. */
  private drawCorpses(world: World): void {
    if (!world.corpses.length) return;
    const { ctx } = this;
    const z = this.zoom;
    const canCull = z > 0 && this.canvas.width > 0 && this.canvas.height > 0;
    const x0 = this.cam.x - 36, y0 = this.cam.y - 36;
    const x1 = this.cam.x + (canCull ? this.canvas.width / z : 0) + 36;
    const y1 = this.cam.y + (canCull ? this.canvas.height / z : 0) + 36;
    for (const c0 of world.corpses) {
      const tumbling = c0.laidAt !== undefined && !!c0.from && world.time - c0.laidAt < VIS_CFG.corpseTumble.seconds;
      if (canCull) {
        const inEnd = c0.pos.x >= x0 && c0.pos.x <= x1 && c0.pos.y >= y0 && c0.pos.y <= y1;
        const inFrom = tumbling && c0.from!.x >= x0 && c0.from!.x <= x1 && c0.from!.y >= y0 && c0.from!.y <= y1;
        if (!inEnd && !inFrom) continue;
      }
      if (!this.companionCuePointVisible(c0.pos, c0.tier ?? world.spoilStoryAt(c0.pos), world)) continue;
      const def = MONSTERS[c0.defId];
      const size = Math.min(15, 6 + (def?.radius ?? 10) * 0.4);
      const frac = Math.min(1, c0.remaining / CORPSE_CFG.duration); // 1 = fresh
      const alpha = Math.min(1, c0.remaining / 2) * 0.8;
      const sink = 0.72 + 0.28 * frac; // the ground slowly takes it back
      const tp = tumbling ? corpseTumblePose(world.time - c0.laidAt!, c0.from!, c0.pos, size) : null;
      const cx = tp ? tp.x : c0.pos.x, cy = tp ? tp.y : c0.pos.y;
      ctx.save();
      if (tp) { ctx.translate(tp.x, tp.y); ctx.rotate(tp.rot); ctx.translate(-tp.x, -tp.y); }
      // The settle-stain beneath.
      ctx.globalAlpha = alpha * 0.4;
      ctx.fillStyle = '#2c1a1e';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, size * 1.25, size * 0.62 * sink, 0, 0, Math.PI * 2);
      ctx.fill();
      // Consumption removes this row immediately, including any unfinished fall.
      const bones = c0.fall && !tp ? this.drawBodyFall(c0.fall, c0.pos, world.time) : 1;
      // The remains: ribs, one long bone, the skull.
      ctx.globalAlpha = alpha * bones;
      ctx.strokeStyle = '#cfc0a4';
      ctx.lineWidth = Math.max(1.4, size * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const x = cx - size * 0.15 + i * size * 0.3;
        ctx.moveTo(x, cy - size * 0.38 * sink);
        ctx.quadraticCurveTo(x + size * 0.22, cy, x, cy + size * 0.38 * sink);
      }
      ctx.moveTo(cx - size * 0.9, cy + size * 0.3 * sink);
      ctx.lineTo(cx - size * 0.25, cy + size * 0.42 * sink);
      ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#d8cbb0';
      ctx.beginPath();
      ctx.arc(cx - size * 0.72, cy - size * 0.18 * sink, size * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1410';
      ctx.beginPath();
      ctx.arc(cx - size * 0.8, cy - size * 0.22 * sink, size * 0.09, 0, Math.PI * 2);
      ctx.arc(cx - size * 0.6, cy - size * 0.2 * sink, size * 0.09, 0, Math.PI * 2);
      ctx.fill();
      // The kind's tint, worn faintly — a wolf's ruin differs from a wight's.
      if (def?.color) {
        ctx.globalAlpha = alpha * bones * 0.3;
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.ellipse(cx + size * 0.3, cy, size * 0.5, size * 0.3 * sink, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  /** Prior-run memorials stay on their own storey. Use the clock from
   * drawExits on the raised frame so the portrait never occludes it. */
  private readonly liminal = new LiminalCrossing();
  private readonly memorialRings:{pos:Vec2;frac:number}[]=[];
  private drawPlayerCorpses(world: World): void {
    if(!world.playerCorpses.length)return;
    const aim=this.padAim??(this.hudMouse.x>=0?this.toWorld(this.hudMouse):null);
    const names:MemorialLabel[]=[];
    for(const c of world.playerCorpses){
      if (!this.inViewWorld(c.pos.x, c.pos.y, 120)) continue;
      if(!this.companionCuePointVisible(c.pos,c.tier??world.spoilStoryAt(c.pos),world))continue;
      const progress=this.memorialRings.find(r=>r.pos.x===c.pos.x&&r.pos.y===c.pos.y)?.frac??0;
      const {alpha,roof}=drawMemorial(this.ctx,c,world.time,!!this.quietHud?.matches,progress);
      if(!alpha)continue;
      const near=(p:Vec2)=>Math.hypot(p.x-c.pos.x,p.y-c.pos.y+14)<VIS_CFG.memorial.inspect;
      const inspect=!!(aim&&near(aim))||this.couchAims.some(near)||inspectionGestureHeld();
      const text=inspect?memorialName(c):c.who.charName;
      if(text)names.push({c,text,alpha,roof,inspect,width:this.measureHudText('bold 11px Verdana',text)});
    }
    // Names are literal player input. Never expand authored binding or hero tokens here.
    for(const {c,text,alpha,inspect,y} of memorialLabels(names)){
      this.labels.push({key:c,probe:c.pos,x:c.pos.x,y,text,opacity:alpha,
        color:inspect?'#fff2cf':'#ecd6a6',font:'bold 11px Verdana',stroke:true});
    }
  }

  private dropLabelWidths = new Map<string, number>();
  private dropLabelFontPx = 0;
  private dropLabelScratch: { key: number | object; x: number; y: number; label: string; color: string; alpha: number }[] = [];
  private dropLabelKeysScratch: (number | object)[] = [];
  private wasInspectingDrops = false;
  private dropLabelsResetAt = -Infinity;
  private dropLabelsZone: object | null = null;

  /** World drops use category silhouettes, framed gem diamonds, memory sigils,
   *  and currency glyphs. Primary drops (gear, memories, bare skill/support
   *  gems) display a temporary pill label that smoothly fades away; holding the
   *  Inspect bind reveals all ground labels (currencies included) and resets
   *  their linger-and-fade clock on release. */
  private drawDrops(world: World): void {
    const D = VIS_CFG.drops; // every size below is a lever, never a literal
    const now = world.time ?? 0;
    const holdingInspect = inspectionGestureHeld();
    const dropZoneToken = world.seamlessSurfaceActive ? (world.groundCacheToken ?? null) : (world.zone ?? null);
    if (this.dropLabelsZone !== dropZoneToken) {
      this.dropLabelsZone = dropZoneToken;
      this.dropLabelsResetAt = -Infinity;
    }
    let resetAt = this.dropLabelsResetAt ?? -Infinity;
    if (resetAt > now) resetAt = -Infinity;
    if (holdingInspect) {
      this.wasInspectingDrops = true;
    } else if (this.wasInspectingDrops === true) {
      this.wasInspectingDrops = false;
      if (world.drops.length > 0) resetAt = now;
    }
    this.dropLabelsResetAt = resetAt;

    const avoidLabels = this.getSettings?.().rewardLabelAvoidance === true;
    const layout = avoidLabels ? (this.rewardLabelLayout ??= new RewardLabelLayout(() => ({ ...VIS_CFG.drops.rewardLabels, enabled: true }))) : null;
    if (!world.drops.length) {
      layout?.clear();
      return;
    }
    const { ctx } = this;
    const hasDom = typeof document !== 'undefined';
    const canCull = !!(this.canvas && this.cam && this.zoom);
    const viewW = canCull ? this.canvas.width / this.zoom : 0;
    const viewH = canCull ? this.canvas.height / this.zoom : 0;
    const cullPad = 180;
    const vx0 = canCull ? this.cam.x - cullPad : -Infinity;
    const vy0 = canCull ? this.cam.y - cullPad : -Infinity;
    const vx1 = canCull ? this.cam.x + viewW + cullPad : Infinity;
    const vy1 = canCull ? this.cam.y + viewH + cullPad : Infinity;
    const scratch = (this.dropLabelScratch ??= []);
    const keys = (this.dropLabelKeysScratch ??= []);
    let pendingCount = 0;
    const pushLabel = (key: number | object, x: number, y: number, label: string, color: string, alpha: number): void => {
      if (this.worldOnly) return;
      const slot = scratch[pendingCount];
      if (slot) {
        slot.key = key; slot.x = x; slot.y = y; slot.label = label; slot.color = color; slot.alpha = alpha;
      } else {
        scratch[pendingCount] = { key, x, y, label, color, alpha };
      }
      keys[pendingCount] = key;
      pendingCount++;
    };

    ctx.textAlign = 'center';
    for (let i = 0; i < world.drops.length; i++) {
      const d = world.drops[i];
      if (d.pos.x < vx0 || d.pos.x > vx1 || d.pos.y < vy0 || d.pos.y > vy1) continue;
      if (!this.companionCuePointVisible(d.pos, d.tier ?? world.spoilStoryAt(d.pos), world)) continue;
      const y = d.pos.y + Math.sin(d.bob) * D.bobAmp;
      const item = d.item;
      if (item.kind === 'vestige') {
        const v = VESTIGES[item.id];
        const col = v?.color ?? '#b06bd4';
        if (hasDom) drawGlow(ctx, d.pos.x, y, D.glow + 8, col, 0.55, false);
        ctx.font = `bold ${D.vestigeFont}px Verdana`;
        ctx.textAlign = 'center';
        ctx.fillStyle = col;
        ctx.fillText(v?.glyph ?? '؟', d.pos.x, y + 5);
        const alpha = groundDropLabelAlpha(now, d.bornAt, resetAt, holdingInspect, false,
          D.labelHoldSec, D.labelResetHoldSec, D.labelFadeSec);
        if (alpha > 0.01) {
          const baseName = v?.name ?? item.id;
          pushLabel(d.id ?? visualMotionId(d), d.pos.x, y, item.count > 1 ? `${baseName} ×${item.count}` : baseName, col, alpha);
        }
        continue;
      }
      if (item.kind === 'essence' || item.kind === 'abilityEssence') {
        const e = item.kind === 'essence' ? ESSENCES[item.essence] : abilityEssenceOfTier(item.tier);
        if (hasDom) drawGlow(ctx, d.pos.x, y, D.glow + 6, e.color, 0.5, false);
        ctx.font = `bold ${D.essenceFont}px Verdana`;
        ctx.textAlign = 'center';
        ctx.fillStyle = e.color;
        ctx.fillText(e.glyph, d.pos.x, y + 4);
        if (item.count > 1) {
          ctx.font = `bold ${D.essenceCountFont}px Verdana`;
          ctx.fillText(`×${item.count}`, d.pos.x + D.essenceFont - 2, y + 7);
        }
        const alpha = groundDropLabelAlpha(now, d.bornAt, resetAt, holdingInspect, false,
          D.labelHoldSec, D.labelResetHoldSec, D.labelFadeSec);
        if (alpha > 0.01) {
          pushLabel(d.id ?? visualMotionId(d), d.pos.x, y, item.count > 1 ? `${e.label} ×${item.count}` : e.label, e.color, alpha);
        }
        continue;
      }
      if (item.kind === 'gear') {
        const mem = memoryKindDefByBase(item.item.baseId);
        const rc = ITEM_RARITIES[item.item.rarity] ?? ITEM_RARITIES.common;
        const color = mem ? mem.color : rc.color;
        const unique = item.item.rarity === 'unique';
        const half = unique ? D.gearUniqueHalf : D.gearHalf;
        if (hasDom) drawGlow(ctx, d.pos.x, y, half + (unique ? D.glowUnique : D.glow), color, unique ? 0.65 : 0.48, false);
        ctx.save();
        ctx.translate(d.pos.x, y);
        drawGroundItem(ctx, item.item.baseId, half, color, D.symbolEdgeColor, D.outlineWidth);
        ctx.restore();
        const alpha = groundDropLabelAlpha(now, d.bornAt, resetAt, holdingInspect, true,
          D.labelHoldSec, D.labelResetHoldSec, D.labelFadeSec);
        if (alpha > 0.01) {
          const count = item.item.mem?.length ?? 0;
          pushLabel(d.id ?? item.item.uid ?? visualMotionId(d), d.pos.x, y,
            mem && count > 1 ? `${item.item.name} ×${count}` : item.item.name, color, alpha);
        }
        continue;
      }
      const fill = item.kind === 'support' ? item.gem.def.color : item.inst.def.color;
      const half = item.kind === 'support' ? D.supportHalf : D.skillHalf;
      const labelColor = item.kind === 'skill'
        ? SKILL_RARITIES[item.inst.rarity ?? 'common'].color : fill;
      if (hasDom) drawGlow(ctx, d.pos.x, y, half + D.glow, fill, 0.52, false);
      ctx.save();
      ctx.translate(d.pos.x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = fill;
      ctx.fillRect(-half, -half, half * 2, half * 2);
      // Framed gemstones remain distinct from the bare currency glyphs.
      ctx.strokeStyle = labelColor;
      ctx.lineWidth = D.ringWidth;
      ctx.strokeRect(-half - D.ringPad, -half - D.ringPad, (half + D.ringPad) * 2, (half + D.ringPad) * 2);
      ctx.strokeStyle = D.gemEdgeColor;
      ctx.lineWidth = D.edgeWidth;
      ctx.strokeRect(-half, -half, half * 2, half * 2);
      if (item.kind === 'support') {
        // A small hollow core distinguishes supports without a UI badge.
        ctx.fillStyle = D.symbolEdgeColor;
        ctx.fillRect(-D.supportCoreHalf, -D.supportCoreHalf, D.supportCoreHalf * 2, D.supportCoreHalf * 2);
      }
      ctx.restore();
      const alpha = groundDropLabelAlpha(now, d.bornAt, resetAt, holdingInspect, true,
        D.labelHoldSec, D.labelResetHoldSec, D.labelFadeSec);
      if (alpha > 0.01) {
        pushLabel(d.id ?? visualMotionId(d), d.pos.x, y,
          item.kind === 'support' ? item.gem.def.name : skillInstanceName(item.inst), labelColor, alpha);
      }
    }

    if (!pendingCount) {
      layout?.clear();
      return;
    }
    if (layout) {
      keys.length = pendingCount;
      layout.begin(
        keys,
        this.visibleCombatBodies(world).map(a => combatBodyRect(a.pos, Math.max(a.radius, D.rewardClearance / 2))),
        { x: this.cam?.x ?? 0, y: this.cam?.y ?? 0, w: viewW, h: viewH },
      );
    }

    ctx.font = `bold ${D.labelFont}px Verdana`;
    ctx.textAlign = 'center';
    const widths = (this.dropLabelWidths ??= new Map());
    if (this.dropLabelFontPx !== D.labelFont) {
      this.dropLabelFontPx = D.labelFont;
      widths.clear();
    }
    for (let i = 0; i < pendingCount; i++) {
      const row = scratch[i];
      let w = widths.get(row.label);
      if (w === undefined) {
        w = ctx.measureText(row.label).width;
        if (widths.size >= 512) widths.clear();
        widths.set(row.label, w);
      }
      const anchor = { x: row.x, y: row.y - D.labelLift };
      const placed = layout ? layout.place(row.key, anchor, w + D.labelPadX * 2, D.labelPillH,
        r => this.labelRevealAt(world, { x: r.x + r.w / 2, y: r.y }) > .05) :
        { x: anchor.x - w / 2 - D.labelPadX, y: anchor.y, w: w + D.labelPadX * 2, h: D.labelPillH };
      row.key = 0; // release any fallback object ref before next frame
      if (!placed) continue;
      ctx.globalAlpha = row.alpha;
      const x = placed.x + placed.w / 2;
      if (layout && Math.hypot(x - anchor.x, placed.y - anchor.y) > 2) {
        ctx.strokeStyle = D.rewardLabels.linkColor; ctx.lineWidth = D.rewardLabels.linkWidth;
        ctx.beginPath(); ctx.moveTo(row.x, row.y); ctx.lineTo(x, placed.y + placed.h); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(10,8,14,0.78)';
      ctx.fillRect(placed.x, placed.y, placed.w, placed.h);
      ctx.fillStyle = row.color;
      ctx.fillText(row.label, x, placed.y + placed.h - 4);
    }
    keys.length = 0;
    ctx.globalAlpha = 1;
  }

  private drawTownPortals(world: World): void {
    const ctx = this.ctx, cfg = TOWN_PORTAL_CFG, v = cfg.visual;
    for (const p of world.townPortalViews()) {
      ctx.save();
      ctx.translate(p.pos.x, p.pos.y);
      const cosmeticColor = cosmeticPortalColor(p.cosmeticLoadout);
      ctx.save();
      if(p.opening !== undefined){
        const pose=passageOpenPose(p.opening);
        ctx.scale(pose.width,pose.height);ctx.globalAlpha*=pose.alpha;
      }
      drawCosmeticPortal(ctx, p.cosmeticLoadout, world.time);
      ctx.restore();
      ctx.strokeStyle = cosmeticColor; ctx.lineWidth = v.lineWidth;
      this.queueDestinationLabel(p, p.pos, p.pos.x, p.pos.y - v.height / 2 - v.labelLift,
        p.label, cosmeticColor, v.radius, 'bold 11px Verdana');
      if (p.frac > 0) {
        ctx.beginPath(); ctx.arc(0, 0, v.radius + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.frac); ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Sacrificial Fonts: a carved stone basin over a violet heart — petal
   *  flame licks wheeling above the bowl, glyph notches round the rim, and
   *  gem-motes spiraling DOWN into it (it eats skill gems, after all). */
  private drawFonts(world: World): void {
    const { ctx } = this;
    const t = world.time;
    for (const f of world.fonts) {
      if (!this.inViewWorld(f.pos.x, f.pos.y, 80)) continue;
      if (!this.companionCuePointVisible(f.pos, 0, world)) continue;
      const seed = ((f.pos.x * 13 + f.pos.y * 7) | 0) >>> 0;
      const ramp = FONT_STONE_RAMP;
      const x = f.pos.x, y = f.pos.y;
      drawShadow(ctx, x, y + 2, 17, 0.5);
      // The basin: stone rim over a bowl falling to violet dark.
      ctx.save(); ctx.translate(x, y - 1);
      drawCutStone(ctx, 17.4, 0.92, 3.2, ramp.base);
      ctx.restore();
      const bg = ctx.createRadialGradient(x, y, 1, x, y, 11.5);
      bg.addColorStop(0, '#2a1a3a');
      bg.addColorStop(0.7, '#17101f');
      bg.addColorStop(1, '#100a16');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(x, y, 11.5, 0, Math.PI * 2); ctx.fill();
      // Glyph notches carved round the rim, breathing.
      ctx.strokeStyle = withAlpha('#b06bd4', 0.5 + 0.2 * Math.sin(t * 1.8 + seed));
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * 12.6, y + Math.sin(a) * 12.6);
        ctx.lineTo(x + Math.cos(a) * 15.2, y + Math.sin(a) * 15.2);
        ctx.stroke();
      }
      // The violet heart: layered petal licks wheeling over the bowl.
      for (let i = 0; i < 3; i++) {
        const lick = Math.sin(t * 4.6 + i * 2.1) * 2;
        ctx.globalAlpha = 0.45 - i * 0.1 + 0.15 * Math.sin(t * 5 + i);
        ctx.fillStyle = i === 2 ? '#e8c8f8' : '#b06bd4';
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(t * 2.2 + i * 2) * 1.6, y - 6 - i * 2.4,
          4.2 - i * 1.1, 7 - i * 1.4 + lick, Math.sin(t * 1.3 + i) * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Gem-motes spiraling down into the bowl.
      for (let i = 0; i < 3; i++) {
        const cyc = (t * 0.4 + i / 3) % 1;
        const a = cyc * Math.PI * 3 + i * 2.1 + seed;
        ctx.globalAlpha = Math.min(1, cyc * 2) * 0.7;
        ctx.fillStyle = i % 2 ? '#8fd0ff' : '#e8c8f8';
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * (16 - cyc * 12), y - 14 + cyc * 12, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // The font speaks through its violet flame, carved glyphs and falling motes.
    }
  }

  /** Waypoints: a cyan ring stone — bright once attuned. A BESIEGED stone
   *  (the 'leyline' objective) wears its starved face — guttering violet,
   *  the ring broken — and THE TETHER: a crackling drain-beam from the
   *  stone to the live siphon, dashes marching TOWARD the thief (power
   *  flows out — the beam is honest about direction, and it IS the map to
   *  the fight). All state reads World.waypointBesieged/leylineView, the
   *  same predicate the attune brush refuses on: drawn == tested. */
  private drawWaypoint(world: World): void {
    if (world.seamlessSurfaceActive && world.seamless) {
      for (const entry of world.seamless.mountedWaypoints()) {
        if (!this.inViewWorld(entry.pos.x, entry.pos.y, 160)) continue;
        this.drawSingleWaypoint(world, entry.pos, entry.zoneId);
      }
      return;
    }
    if (world.hasClientSeamlessSurface && world.clientMountedWaypoints?.length) {
      for (const entry of world.clientMountedWaypoints) {
        if (!this.inViewWorld(entry.pos.x, entry.pos.y, 160)) continue;
        this.drawSingleWaypoint(world, entry.pos, entry.zoneId);
      }
      return;
    }
    const wp = world.waypointPos;
    if (!wp) return;
    this.drawSingleWaypoint(world, wp, world.zone.id);
  }

  private drawSingleWaypoint(world: World, wp: Vec2, zoneId: string): void {
    if (!this.companionCuePointVisible(wp, 0, world)) return;
    const { ctx } = this;
    const t = world.time;
    const attuned = world.discoveredWaypoints.has(zoneId);
    const ley = world.leylineViewFor(zoneId);
    const besieged = !!ley?.besieged;
    // THE TETHER (under the stone's own ring): a slightly wavering polyline
    // with marching dashes — cheap (one stroke per frame), long-range
    // legible (the accent stays saturated the whole run).
    if (besieged && ley?.siphon) {
      const s = ley.siphon;
      const dx = s.x - wp.x, dy = s.y - wp.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len; // crackle axis (perpendicular)
      const segs = Math.max(6, Math.min(26, Math.round(len / 46)));
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.15 * Math.sin(t * 5);
      ctx.strokeStyle = '#b06bd4';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 14]);
      ctx.lineDashOffset = -((t * 90) % 24); // dashes MARCH toward the thief
      ctx.beginPath();
      ctx.moveTo(wp.x, wp.y);
      for (let i = 1; i < segs; i++) {
        const f = i / segs;
        const wob = Math.sin(f * Math.PI * 3 + t * 6) * 5 * Math.sin(f * Math.PI);
        ctx.lineTo(wp.x + dx * f + nx * wob, wp.y + dy * f + ny * wob);
      }
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if (!this.inWorldView(wp.x, wp.y, 140)) return;
    const color = besieged ? '#8a5aa8' : attuned ? '#5ad8d8' : '#3a6a72';
    ctx.save(); ctx.translate(wp.x, wp.y);
    drawCutStone(ctx, 20, 0.94, 2.4, besieged ? '#514457' : '#535d60');
    ctx.restore();
    const RG = VIS_CFG.rings;
    // THE KINDLE (ringKindle, VIS_CFG.rings): the stone warms to the
    // player's approach or a resting aim point (reveal-gated like the
    // exits') — EXCEPT while besieged. A starved stone answers nobody's
    // approach: the attune brush refuses on the same predicate, and the
    // broken arcs + tether + refusal floater carry the why. A DORMANT
    // stone's kindle glows in the attuned cyan — the promise of what the
    // brush wakes — while its carved band stays unlit slate.
    let ringKindle = 0;
    if (!besieged) {
      const aim = this.padAim ?? (this.hudMouse.x >= 0 ? this.toWorld(this.hudMouse) : null);
      ringKindle = clamp((RG.nearPx - dist(world.player.pos, wp)) / RG.nearFeather, 0, 1);
      if (ringKindle < 1 && aim) {
        const hov = clamp((20 + RG.hoverPad + RG.hoverFeather - dist(aim, wp)) / RG.hoverFeather, 0, 1);
        if (hov > ringKindle) ringKindle = Math.max(ringKindle, hov * this.labelRevealAt(world, wp));
      }
      if (ringKindle > 0.02) {
        drawGlow(ctx, wp.x, wp.y, RG.wpBand * RG.hiGlowScale, '#5ad8d8',
          RG.hiGlowAlpha * (attuned ? 1 : 0.7) * ringKindle);
      }
    }
    // THE RUNE BAND (vis/runeRing.ts), one face per state: attuned turns
    // lit and breathing with the disc's own phase; dormant stands STILL and
    // dim (the kindle alone warms it); besieged GUTTERS — flickering with
    // the starved disc's phase and counter-turning slowly (the drain runs
    // backward) — always beneath the broken arcs, which keep the loud tell.
    if (besieged) {
      drawRuneRing(ctx, wp.x, wp.y, RG.wpBand, color,
        RG.dimAlpha * (0.55 + 0.45 * Math.sin(t * 9)), t * RG.wpGutterSpin);
    } else if (attuned) {
      drawRuneRing(ctx, wp.x, wp.y, RG.wpBand, color,
        RG.runeAlpha * (1 + RG.breatheAmp * Math.sin(t * 3)) + RG.hiRuneBoost * ringKindle,
        t * RG.wpSpin);
    } else {
      drawRuneRing(ctx, wp.x, wp.y, RG.wpBand, color,
        RG.dimAlpha + RG.hiRuneBoost * ringKindle, 0);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    if (besieged) {
      // The broken ring: three guttering arcs instead of the whole circle.
      const gap = 0.35 + 0.1 * Math.sin(t * 7);
      for (let i = 0; i < 3; i++) {
        const a0 = t * 0.8 + i * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, 20, a0, a0 + Math.PI * 2 / 3 - gap);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    const strength = besieged ? 0.20 + 0.1 * Math.sin(t * 9) : attuned ? 0.55 + 0.16 * Math.sin(t * 3) : 0.20;
    drawGlow(ctx, wp.x, wp.y, 14, color, strength);
    // Recessed travel marks are fixed in the stone; only their inlay kindles.
    ctx.save();ctx.translate(wp.x,wp.y);
    const cut = new Path2D();
    for(let i=0;i<RG.wpCarvings;i++){
      const a=i*Math.PI*2/RG.wpCarvings, cs=Math.cos(a),sn=Math.sin(a);
      const bearing=(rad:number,side:number)=>[cs*rad-sn*side,sn*rad+cs*side] as const;
      cut.moveTo(...bearing(8,0));cut.lineTo(...bearing(15,0));cut.lineTo(...bearing(12,3.0));
      if(i%2===0){cut.moveTo(...bearing(11,0));cut.lineTo(...bearing(13,-3.1));}
    }
    cut.moveTo(0,-7);cut.lineTo(4.7,0);cut.lineTo(0,7);cut.lineTo(-4.7,0);cut.closePath();
    ctx.lineJoin='bevel';ctx.strokeStyle='#232625';ctx.lineWidth=3.5;ctx.stroke(cut);
    ctx.strokeStyle=besieged?'#bc8dca':attuned?'#a4eeeb':'#a8a38b';
    ctx.lineWidth=attuned?1.65:1.22;ctx.stroke(cut);
    if(besieged){
      ctx.strokeStyle='#302b32';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-15,8);
      ctx.lineTo(-6,3);ctx.lineTo(-7,-1);ctx.lineTo(-2,-3);ctx.stroke();
    }
    ctx.restore();
    // The waypoint's lit ring, broken arcs and siphon tether carry its state.
  }

  /** Resource orbs: little glowing droplets of life / mana / shield. */
  private drawResourceOrbs(world: World): void {
    if (!world.orbs.length) return;
    const { ctx } = this;
    for (const o of world.orbs) {
      if (!o.homeTo && !o.flowTo && !this.inViewWorld(o.pos.x, o.pos.y, 64)) continue;
      const def = ORB_DEFS[o.kind];
      if (!def) continue;
      const to = o.homeTo ? (!o.homeTo.dead ? o.homeTo.pos : undefined) : o.flowTo;
      const fromTier = (to ? o.flowFromTier : undefined) ?? o.tier ?? world.spoilStoryAt(o.pos);
      if (!this.feedingTransferVisible(o.pos, { to: to ?? o.pos, fromTier, toTier: to ? o.homeTo?.tier ?? o.flowTier ?? fromTier : fromTier }, world)) continue;
      drawResourcePickup(ctx, { ...o, to, material: def.restore ?? 'flame', color: def.color, size: def.size ?? 5.5 });
    }
  }

  /** Bounded actual-gain traces. Prioritize the viewed seat in a busy battle. */
  private drawResourceFlows(world: World): void {
    let remaining = RESOURCE_FLOW.visible;
    const draw = (a: Actor) => {
      if (a.dead || a.downed || !(a.feedingCues?.flows?.length || a.resourceFlows?.length)) return;
      for (const flow of feedingCueState(a).flows ?? []) {
        if (!remaining) return;
        if (!this.feedingTransferVisible(flow.from, flow, world)) continue;
        drawResourceFlow(this.ctx, flow); remaining--;
      }
    };
    draw(world.player);
    for (const a of this.visActors) if (a !== world.player && remaining) draw(a);
  }

  /** Ground silhouettes use the same material marks as their combat effects. */
  private drawRemnants(world: World): void {
    const remnants = world.remnants;
    if (!remnants.length) return;
    const { ctx } = this;
    const t = world.time;
    const zScale = this.zoom;
    const canCull = !!(this.canvas && this.cam && zScale > 0 && this.canvas.width > 0 && this.canvas.height > 0);
    const pad = 36 + Math.abs(world.shake ?? 0);
    const vx0 = canCull ? this.cam.x - pad : -Infinity;
    const vy0 = canCull ? this.cam.y - pad : -Infinity;
    const vx1 = canCull ? this.cam.x + this.canvas.width / zScale + pad : Infinity;
    const vy1 = canCull ? this.cam.y + this.canvas.height / zScale + pad : Infinity;
    const hasDoc = typeof document !== 'undefined';
    for (let i = 0; i < remnants.length; i++) {
      const r = remnants[i];
      if (canCull && (r.pos.x < vx0 || r.pos.x > vx1 || r.pos.y < vy0 || r.pos.y > vy1)) continue;
      if (!this.companionCuePointVisible(r.pos, r.tier ?? world.spoilStoryAt(r.pos), world)) continue;
      const kind = r.kind ? REMNANT_KINDS[r.kind] : undefined;
      const color = r.element ? REMNANT_COLORS[r.element] : kind?.color ?? '#c8c8c8';
      const mark = r.element ? ELEMENTAL_REMNANT_MARKS[r.element] : kind?.groundMark;
      const y = r.pos.y + Math.sin(r.bob) * 2.5;
      ctx.save();
      ctx.translate(r.pos.x, y);
      ctx.globalAlpha *= .95 * Math.min(1, Math.max(0, r.life / 2));
      ctx.rotate(mark ? -Math.PI / 2 + .16 * Math.sin(r.bob) : t * 1.6);
      if (hasDoc) {
        const sprite = remnantSprite(color, mark);
        ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
      } else {
        paintRemnant(ctx, color, mark);
      }
      ctx.restore();
    }
  }

  /** THE DRAWN BOND (engine/pack.ts) — a warden's empowering links, one
   *  line per body it is ACTUALLY buffing. The whole point of the pack
   *  layer: `MonsterDef.bond` has always made a pack harder to kill from
   *  somewhere off to the side, and nothing said where. Now it does, so
   *  "burst the holder first" is legible at a glance rather than a wiki
   *  fact.
   *
   *  DRAWN == TESTED: the rows come from Actor.bondFrom, recorded by the
   *  bond scan at the same instant it decided Actor.bondHeld — this pass
   *  performs no proximity test of its own and therefore cannot disagree
   *  with the mods. Endpoints are read LIVE off the bodies each frame (so a
   *  line never detaches from what it binds, on host or client alike), and
   *  the SHARE LAW in packLinks() caps the layer the way VIS_CFG.lights
   *  caps the light budget — total, per-holder, and dropped in a
   *  view-bin-quantized order that does not reshuffle as the camera pans. */
  private drawPackLinks(world: World): void {
    const links = packLinks(this.visActors, PACK_LINK_STYLE_OF, this.cam, this.packLinkBuf);
    links.push(...magicPackLinks(this.visActors, this.cam, PACK_CFG.links.max - links.length));
    links.push(...eliteAffixLinks(this.visActors, this.cam, PACK_CFG.links.max - links.length));
    if (!links.length) return;
    const { ctx } = this;
    const cfg = PACK_CFG.links;
    const t = world.time;
    ctx.save();
    ctx.lineCap = 'round';
    for (const l of links) {
      const a = l.from, b = l.to;
      let ax = a.pos.x, ay = a.pos.y, bx = b.pos.x, by = b.pos.y;
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      // Spring the line from each body's RIM, not its navel — a link should
      // read as reaching between two creatures, not skewering them.
      const ux = dx / len, uy = dy / len;
      const ai = a.radius * cfg.inset, bi = b.radius * cfg.inset;
      if (ai + bi >= len) continue; // overlapping bodies: nothing to draw
      ax += ux * ai; ay += uy * ai;
      bx -= ux * bi; by -= uy * bi;
      // Per-pair phase so a court throbs as a court, not as one metronome.
      const pulse = 1 - cfg.pulseDepth
        + cfg.pulseDepth * Math.sin(t * cfg.pulseRate + (a.id * 1.7 + b.id * 0.9));
      ctx.beginPath();
      if (l.style === 'root') {
        // A sagging ground-cord: the control point hangs downscreen, so
        // vegetal/chthonic kinship reads as weight rather than as light.
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + bx) * 0.5, (ay + by) * 0.5 + len * cfg.sag, bx, by);
      } else {
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.strokeStyle = l.color;
      // The soft under-stroke (the tether idiom): volume without brightness.
      ctx.setLineDash(EMPTY_DASH);
      ctx.globalAlpha = cfg.haloAlpha * pulse;
      ctx.lineWidth = Math.max(3, l.width * cfg.haloMul);
      ctx.stroke();
      // The core. 'chain' dashes it into bound segments; 'banner' rides a
      // travelling swell along the span (a rallying flag, not a wire).
      if (l.style === 'chain') {
        PACK_DASH[0] = cfg.dash; PACK_DASH[1] = cfg.dash * 0.8;
        ctx.setLineDash(PACK_DASH);
        ctx.lineDashOffset = -(t * 26) % (cfg.dash * 1.8);
      }
      ctx.globalAlpha = cfg.coreAlpha * pulse;
      ctx.lineWidth = l.width;
      ctx.stroke();
      if (l.style === 'banner') {
        // The swell: a short bright arc travelling holder → warded, so the
        // direction of the favor is part of the read.
        const p = (t * 0.55 + (a.id * 0.37 + b.id * 0.11)) % 1;
        const sw = Math.min(0.34, 26 / len);
        const s0 = Math.max(0, p - sw), s1 = Math.min(1, p + sw);
        if (s1 > s0) {
          ctx.beginPath();
          ctx.moveTo(ax + (bx - ax) * s0, ay + (by - ay) * s0);
          ctx.lineTo(ax + (bx - ax) * s1, ay + (by - ay) * s1);
          ctx.globalAlpha = Math.min(1, cfg.coreAlpha * 1.9) * pulse;
          ctx.lineWidth = l.width * 1.5;
          ctx.stroke();
        }
      }
      ctx.setLineDash(EMPTY_DASH);
      ctx.lineDashOffset = 0;
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /** Authored strands within the actual band, with shared host/peer paint. */
  private drawTethers(world: World): void {
    const { ctx } = this;
    const z = this.zoom;
    const canCull = z > 0 && this.canvas.width > 0 && this.canvas.height > 0;
    const gx0 = this.cam.x - 420, gy0 = this.cam.y - 420;
    const gx1 = this.cam.x + (canCull ? this.canvas.width / z : 0) + 420;
    const gy1 = this.cam.y + (canCull ? this.canvas.height / z : 0) + 420;
    const gardenActors = (world.seamlessSurfaceActive && world.seamlessAwakeActors?.length)
      ? world.seamlessAwakeActors
      : (world.actors ?? []);
    for (const body of gardenActors) {
      const garden = body.gardenPaint ?? body.garden;
      if (!garden || body.dead) continue;
      if (canCull && (body.pos.x < gx0 || body.pos.x > gx1 || body.pos.y < gy0 || body.pos.y > gy1)) continue;
      if (!this.companionCuePointVisible(body.pos, body.tier, world)) continue;
      for (const runner of garden.runners) {
        const { from } = runner, to = runnerTip(runner, world.time);
        drawSkillTether(ctx, { ax: from.x, ay: from.y, bx: to.x, by: to.y, width: 3, color: '#83ad5b',
          bend: runner.bend, skillId: 'runner_rhizome', voice: 'creeping_stolon', age: 1, fade: 1 }, world.time);
      }
      if (garden.tip && this.companionCuePointVisible(garden.tip,body.tier,world)) drawTrackingRoot(ctx,garden.tip,world.time);
    }
    if (world.remoteSkillTethers) {
      for (const sampled of world.remoteSkillTethers) {
        const row = predictedTetherPose(sampled, world);
        if (row.fromTier !== undefined && row.toTier !== undefined && !this.feedingTransferVisible(
          { x: row.ax, y: row.ay }, { fromTier: row.fromTier, toTier: row.toTier, to: { x: row.bx, y: row.by } }, world)) continue;
        drawSkillTether(ctx, row, world.time);
      }
    } else if (world.tethers?.length) {
      for (let i = 0; i < world.tethers.length; i++) {
        const row = skillTetherVisual(world.tethers[i]);
        if (row.fromTier !== undefined && row.toTier !== undefined && !this.feedingTransferVisible(
          { x: row.ax, y: row.ay }, { fromTier: row.fromTier, toTier: row.toTier, to: { x: row.bx, y: row.by } }, world)) continue;
        drawSkillTether(ctx, row, world.time);
      }
    }
    for (const gb of world.gestaltBeams ?? []) {
      if (!this.companionCuePointVisible(gb.a, gb.tier, world) && !this.companionCuePointVisible(gb.b, gb.tier, world)) continue;
      drawConductor(ctx,gb);
    }
  }

  private projStreakCache?: Map<string, HTMLCanvasElement>;

  private getProjectileStreakSprite(color: string): HTMLCanvasElement | null {
    if (typeof document === 'undefined' || typeof HTMLCanvasElement === 'undefined') return null;
    const cache = (this.projStreakCache ??= new Map());
    const key = `${color}|${VIS_CFG.fx.streakAlpha}`;
    let c = cache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    if (!(c instanceof HTMLCanvasElement)) return null;
    if (cache.size >= 96) {
      const oldest = cache.keys().next().value!;
      const prev = cache.get(oldest);
      if (prev) releaseCanvas(prev);
      cache.delete(oldest);
    }
    c.width = 40;
    c.height = 12;
    const sctx = c.getContext('2d');
    if (!sctx) return null;
    const g = sctx.createLinearGradient(6, 6, 34, 6);
    g.addColorStop(0, withAlpha(color, 0));
    g.addColorStop(1, withAlpha(color, VIS_CFG.fx.streakAlpha));
    sctx.strokeStyle = g;
    sctx.lineWidth = 10;
    sctx.lineCap = 'round';
    sctx.beginPath();
    sctx.moveTo(6, 6);
    sctx.lineTo(34, 6);
    sctx.stroke();
    cache.set(key, c);
    return c;
  }

  private drawProjectiles(world: World): void {
    const { ctx } = this;
    this.drawTethers(world);
    if (!world.projectiles?.length) return;
    const x0 = this.cam.x, y0 = this.cam.y;
    const x1 = x0 + this.canvas.width / this.zoom;
    const y1 = y0 + this.canvas.height / this.zoom;
    const reachScale = projectileDrawScale();
    // Cover any jitter the world transform can apply this frame as well.
    const edgePad = 1 + 2 / this.zoom + Math.max(0, world.shake);
    for (const p of world.projectiles) {
      if (!this.companionCuePointVisible(p.pos, p.tier ?? 0, world)) continue;
      if (!p.cosmeticProjectile && (p.celestialTrap || p.bodyRest !== undefined || p.heldByDusk || p.skillVisualId === 'meridian_sunder')) continue;
      const reflectedCue = !!p.parryDamage || !!p.reflectedCue;
      const bodyReach = Math.max(p.radius, reflectedCue ? 3 : 0) * Math.max(reachScale, cosmeticProjectileExtent(p.cosmeticProjectile), reflectedCue ? COMBAT_CUE_CFG.reflectedScale : 0);
      const rimSoftened = !!p.inst?.guardRimReduction || !!p.rimSoftenedCue;
      const weakened = rimSoftened || p.palmSoftened;
      const reach = Math.max(bodyReach, p.auraRadius ?? 0, weakened ? Math.max(3,p.radius)*2.3 : 0) + edgePad;
      if (p.pos.x + reach < x0 || p.pos.x - reach > x1
        || p.pos.y + reach < y0 || p.pos.y - reach > y1) continue;
      if (p.auraRadius) drawFlightAura(ctx, p, p.auraRadius);
      if (reflectedCue) drawReflectedCue(ctx, p);
      if (weakened) drawWeakenedFlight(ctx,p.pos,p.dir,p.radius,!!p.palmSoftened,rimSoftened);
      if (p.orbPaint && !p.cosmeticProjectile) {
        drawOrbMote(ctx, p.pos.x, p.pos.y, p.radius, p.color, p.orbPaint, p.age);
        continue;
      }
      // Authored source wakes survive wardrobe heads and recoloring.
      // Unprofiled flights retain their existing glow and motion streak.
      const authoredWake = drawSkillFlightWake(ctx, p);
      if (!authoredWake) {
        drawGlow(ctx, p.pos.x, p.pos.y, p.radius * VIS_CFG.fx.glowScale, p.color, VIS_CFG.fx.glowAlpha);
      }
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.pos.x, p.pos.y);
      if (!authoredWake) {
        const slen = p.radius * VIS_CFG.fx.streakLen;
        const sw = Math.max(2, p.radius * 0.85);
        const spr = this.getProjectileStreakSprite(p.color);
        if (spr) {
          ctx.rotate(p.dir);
          ctx.drawImage(spr, -slen - sw * 0.5, -sw * 0.5, slen + sw, sw);
          ctx.rotate(-p.dir);
        } else {
          const sx = -Math.cos(p.dir) * slen, sy = -Math.sin(p.dir) * slen;
          const streak = ctx.createLinearGradient(sx, sy, 0, 0);
          streak.addColorStop(0, withAlpha(p.color, 0));
          streak.addColorStop(1, withAlpha(p.color, VIS_CFG.fx.streakAlpha));
          ctx.strokeStyle = streak;
          ctx.lineWidth = sw;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(0, 0);
          ctx.stroke();
          ctx.lineCap = 'butt';
        }
      }
      const r = p.radius;
      if (p.cosmeticMotif) drawCosmeticMotif(ctx, p.cosmeticMotif, p.color, 0, 0, r, p.age);
      // Native form geometry rides PROJ_FORM_GEO, the same factors as collision.
      // A cosmetic body replaces the art only; the debug overlay keeps the true form.
      // Both animate on p.age (simulation time), shared with co-op peers.
      drawProjectileHead(ctx, p);
      ctx.restore();
    }
  }

  /** DEV OVERLAY (world.devHitboxes): outline every collision truth in view —
   *  doodad move surfaces (red) and shot surfaces where they differ (orange),
   *  actor bodies (white), and each flight's drawn-form hit test (cyan),
   *  all straight from the same resolvers the sim consults (hitSurfaceOf /
   *  PROJ_FORM_GEO). If the outline hugs the pixels, the fabric is honest. */
  private drawHitboxOverlay(world: World): void {
    const { ctx } = this;
    // cam is the view's TOP-LEFT world corner (see toWorld); canvas.width may
    // be device-pixel scaled, which only widens the cull window — harmless.
    const z = this.zoom, cw = this.canvas.width / z, ch = this.canvas.height / z;
    const x0 = this.cam.x - 160, x1 = this.cam.x + cw + 160;
    const y0 = this.cam.y - 160, y1 = this.cam.y + ch + 160;
    ctx.save();
    ctx.lineWidth = 1.4;
    const outlineShape = (s: HitShape, ax: number, ay: number): void => {
      ctx.beginPath();
      if (s.kind === 'circle') {
        ctx.arc(ax, ay, s.r, 0, Math.PI * 2);
      } else if (s.kind === 'multi') {
        // Rolled rock forms: one ring per lobe.
        for (const q of s.parts) {
          ctx.moveTo(ax + q.dx + q.r, ay + q.dy);
          ctx.arc(ax + q.dx, ay + q.dy, q.r, 0, Math.PI * 2);
        }
      } else {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(s.rot ?? 0);
        ctx.rect(-s.hw, -s.hh, s.hw * 2, s.hh * 2);
        ctx.restore();
      }
      ctx.stroke();
    };
    for (const d of world.doodads) {
      if (d.gone || d.pos.x < x0 || d.pos.x > x1 || d.pos.y < y0 || d.pos.y > y1) continue;
      if (blocksMovement(d)) {
        // Fall-able pits are DROPS, not walls (the pitfall fabric): violet,
        // so the truth layer reads the difference at a glance — the mover
        // never pushes off these discs; it grasps their lips and falls.
        ctx.strokeStyle = pitRegionOf(d) ? 'rgba(168,120,255,0.9)' : 'rgba(255,80,80,0.9)';
        outlineShape(hitSurfaceOf(d, 'move'), d.pos.x, d.pos.y);
      }
      if (blocksProjectiles(d)) {
        const shot = hitSurfaceOf(d, 'shot');
        const move = blocksMovement(d) ? hitSurfaceOf(d, 'move') : null;
        if (!move || JSON.stringify(shot) !== JSON.stringify(move)) {
          ctx.strokeStyle = 'rgba(255,170,60,0.8)';
          outlineShape(shot, d.pos.x, d.pos.y);
        }
      }
    }
    // TRACK RIDERS (the track fabric): magenta — the posed surface the
    // contact sweep tested THIS frame, from the same pure resolver the
    // painter drew. If the outline hugs the blade, the fabric is honest.
    ctx.strokeStyle = 'rgba(255,120,235,0.95)';
    for (const tr of world.tracks) {
      for (const r of tr.riders) {
        const pose = trackPose(tr, world.time, r.phase, r.def);
        if (pose.x < x0 || pose.x > x1 || pose.y < y0 || pose.y > y1) continue;
        outlineShape(trackRiderSurface(r.def, pose), pose.x, pose.y);
      }
    }
    for (const a of world.actors) {
      const boundR = actorHurtBoundR(a);
      if (a.dead || a.pos.x + boundR < x0 || a.pos.x - boundR > x1 || a.pos.y + boundR < y0 || a.pos.y - boundR > y1) continue;
      const rig = actorAnatomyRig(a);
      if (rig) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.26)';
        ctx.beginPath();
        ctx.arc(a.pos.x, a.pos.y, a.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        forEachLiveAnatomyLobe(a, rig, (wx, wy, wr, _seg, lobe) => {
          ctx.strokeStyle = lobe.sever ? 'rgba(255,155,95,0.92)' : 'rgba(150,255,215,0.82)';
          ctx.beginPath();
          ctx.arc(wx, wy, wr, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(a.pos.x, a.pos.y, a.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      // SEGMENT FABRIC truth: a hittable chain shows every tested circle
      // (torn segments show their shrunken truth); render-only tails show
      // nothing — they carry no hit surface, honestly.
      if (segsHittable(a)) {
        ctx.strokeStyle = 'rgba(150,255,215,0.82)';
        for (let i = 0; i < a.worm!.segments.length; i++) {
          const s = a.worm!.segments[i];
          ctx.beginPath();
          ctx.arc(s.x, s.y, segR(a, i), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    ctx.strokeStyle = 'rgba(80,230,255,0.9)';
    for (const p of world.projectiles) {
      if (p.pos.x < x0 || p.pos.x > x1 || p.pos.y < y0 || p.pos.y > y1) continue;
      const r = p.radius;
      ctx.save();
      ctx.translate(p.pos.x, p.pos.y);
      switch (p.shape) {
        case 'line': case 'bar': {
          const g = PROJ_FORM_GEO[p.shape];
          ctx.rotate(p.dir);
          ctx.strokeRect(-r * g.hAlong, -r * g.hAcross, r * g.hAlong * 2, r * g.hAcross * 2);
          break;
        }
        case 'arc': {
          const g = PROJ_FORM_GEO.arc;
          ctx.rotate(p.dir);
          ctx.beginPath();
          ctx.arc(-r * g.back, 0, r * g.ring + r * g.stroke * 0.5, -g.halfWin, g.halfWin);
          ctx.arc(-r * g.back, 0, Math.max(1, r * g.ring - r * g.stroke * 0.5), g.halfWin, -g.halfWin, true);
          ctx.closePath();
          ctx.stroke();
          break;
        }
        case 'wave': {
          const g = PROJ_FORM_GEO.wave;
          ctx.rotate(p.dir + Math.PI / 2);
          const span = r * g.span;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            for (let wx = -span; wx <= span; wx += 6) {
              const wy = Math.sin((wx / span) * Math.PI * 2 + p.age * g.phaseRate) * r * g.amp
                + side * r * g.stroke * 0.5;
              if (wx === -span) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
            }
            ctx.stroke();
          }
          break;
        }
        default:
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private floatTextWidths = new Map<string, number>();
  private floatBodyRects: import('./vis/combatFocus').CombatRect[] = [];
  private floatBodyPool: import('./vis/combatFocus').CombatRect[] = [];

  private drawTexts(world: World): void {
    const { ctx } = this;
    if (world.texts.length > 0) {
      ctx.textAlign = 'center';
      // THE INFO STREAM's per-kind curation: each client gates kinds by its
      // OWN settings (the host mints one truth; every seat curates its view).
      const settings = this.getSettings?.();
      const kindPrefs = settings?.floatKinds;
      const avoidNumbers = settings?.floatingTextAvoidance === true;
      const labels = settings?.damageEffectLabels === true;
      const z = this.zoom;
      const canCull = z > 0 && this.canvas.width > 0 && this.canvas.height > 0;
      const vw = canCull ? this.canvas.width / z : 0;
      const vh = canCull ? this.canvas.height / z : 0;
      const x0 = this.cam.x, y0 = this.cam.y, x1 = x0 + vw, y1 = y0 + vh;
      // Stacking two independent +N amounts can read as a single, much
      // larger heal. Use the existing stable layout for those amounts even
      // when the player has elected to leave damage at its impact position.
      let placed = avoidNumbers || labels;
      if (placed) {
        if (avoidNumbers) {
          const bodies = this.visibleCombatBodies(world);
          const cNum = VIS_CFG.combatFocus.numbers;
          for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i];
            const rx = b.pos.x - b.radius - cNum.bodyPad;
            const ry = b.pos.y - b.radius - cNum.barRise;
            const rw = (b.radius + cNum.bodyPad) * 2;
            const rh = b.radius * 2 + cNum.barRise + cNum.bodyPad;
            let slot = this.floatBodyPool[i];
            if (!slot) { slot = { x: rx, y: ry, w: rw, h: rh }; this.floatBodyPool[i] = slot; }
            else { slot.x = rx; slot.y = ry; slot.w = rw; slot.h = rh; }
            this.floatBodyRects[i] = slot;
          }
          this.floatBodyRects.length = bodies.length;
        } else {
          this.floatBodyRects.length = 0;
        }
        this.floatingTextLayout.begin(
          this.floatBodyRects,
          { x: x0, y: y0, w: this.canvas.width / this.zoom, h: this.canvas.height / this.zoom },
        );
      }
      const viewerSeat = world.localSeat;
      const viewer = {
        scope: settings?.damageNumberScope ?? 'all',
        seatId: viewerSeat?.id,
        heroId: (viewerSeat?.actor ?? world.player)?.id,
      };
      const prevJoin = ctx.lineJoin;
      const prevMiter = ctx.miterLimit;
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      let lastFont = '';
      const summed = settings?.summedDamageText === true;
      const symbolPrefs=world.account.cosmetics.symbolPrefs;
      const rows = damageTextRowsInto(
        world.texts, summed, labels, (settings?.damageNumberSize ?? 100) / 100,
        viewer, this.damageRowsOut, this.damageRowsPool,
      );
      for (let i = 0; i < rows.length; i++) {
        const t = rows[i];
        const kind = t.damage ? 'dmg' : t.kind;
        // Settings own numerical visibility. Only an explicitly requested
        // damage symbol can survive the number switch. Scope filtering and
        // aggregation have already happened, exactly once, in damageTextRows.
        const identity=kind==='dmg' && symbolPrefs ? damageIdentity(t,summed,labels) : undefined;
        const pick=identity ? symbolsFor(symbolPrefs,'damage',identity.source,identity.type)
          : kind==='healing' ? symbolsFor(symbolPrefs,'healing',t.symbolSource) : undefined;
        const number=(!kind || floatKindOn(kindPrefs,kind)) && (!pick || hasNumbers(pick));
        const mark=identity && pick && hasSymbol(pick) ? damageMark(pick,identity.type) : undefined;
        if (!number && !mark) continue;
        const needsPlace = !!mark || kind === 'healing' || (labels && !!t.damage?.source)
          || (avoidNumbers && (!kind || VIS_CFG.combatFocus.numbers.kinds.includes(kind)));
        if (canCull && !needsPlace) {
          if (t.pos.x < x0 - 160 || t.pos.x > x1 + 160 || t.pos.y < y0 - 60 || t.pos.y > y1 + 80) continue;
        } else if (canCull) {
          if (t.pos.x < x0 - 260 || t.pos.x > x1 + 260 || t.pos.y < y0 - 180 || t.pos.y > y1 + 180) continue;
        }
        const txt = number ? this.resolveText(t.text) : '';
        const rawFontSize = t.size * (t.popScale ?? 1);
        const fontSize = t.popScale !== undefined ? Math.round(rawFontSize * 4) / 4 : rawFontSize;
        const font = `${t.italic ? 'italic ' : ''}bold ${fontSize}px Verdana`;
        if (font !== lastFont) {
          ctx.font = font;
          lastFont = font;
        }
        let at = t.pos;
        const markSize=mark ? Math.max(number?19:23,Math.min(34,t.size*(number?1.65:2))) : 0;
        let markX=0;
        if (needsPlace) {
          const wKey = `${t.italic ? 'i' : 'n'}|${t.size}|${txt}`;
          const widths = (this.floatTextWidths ??= new Map());
          let tw = widths.get(wKey);
          if (tw === undefined) {
            tw = ctx.measureText(txt).width * (t.size / Math.max(0.01, fontSize));
            if (widths.size >= 512) widths.delete(widths.keys().next().value!);
            widths.set(wKey, tw);
          }
          if (!placed) {
            this.floatingTextLayout.begin([]);
            placed = true;
          }
          const key = summed ? t.damage : t.damage?.at;
          const span=mark ? markSize+(number?4:0) : 0;
          at = this.floatingTextLayout.place(key ?? t,t.pos,tw+span,Math.max(t.size,markSize));
          if(mark){
            markX=at.x-(tw+span-markSize)/2;
            if(number)at={x:at.x+span/2,y:at.y};
          }
          if (canCull && (at.x < x0 - 160 || at.x > x1 + 160 || at.y < y0 - 60 || at.y > y1 + 80)) continue;
        }
        ctx.globalAlpha = kind === 'dmg' ? damageTextAlpha(t) : clamp(t.life / t.maxLife, 0, 1);
        if(mark){
          impactSymbol(ctx,mark,t,markX,at.y-t.size*.43,markSize,!!this.quietHud?.matches);
          if(!number)continue;
        }
        if (kind === 'dmg') {
          if (t.incoming) {
            ctx.strokeStyle = DAMAGE_TEXT_CFG.incoming.rimColor;
            ctx.lineWidth = Math.max(2.4, fontSize * 0.32);
            ctx.strokeText(txt, at.x, at.y);
            if (t.shielded) {
              ctx.strokeStyle = DAMAGE_TEXT_CFG.shield.rimColor;
              ctx.lineWidth = Math.max(1.8, fontSize * 0.23);
              ctx.strokeText(txt, at.x, at.y);
            }
            ctx.strokeStyle = DAMAGE_TEXT_CFG.incoming.coreColor;
            ctx.lineWidth = Math.max(1.25, fontSize * 0.16);
            ctx.strokeText(txt, at.x, at.y);
          } else if (t.shielded) {
            ctx.strokeStyle = DAMAGE_TEXT_CFG.shield.rimColor;
            ctx.lineWidth = Math.max(2.3, fontSize * 0.30);
            ctx.strokeText(txt, at.x, at.y);
            ctx.strokeStyle = DAMAGE_TEXT_CFG.shield.coreColor;
            ctx.lineWidth = Math.max(1.25, fontSize * 0.16);
            ctx.strokeText(txt, at.x, at.y);
          } else {
            ctx.strokeStyle = 'rgba(8, 10, 14, 0.85)';
            ctx.lineWidth = Math.max(1.3, fontSize * (t.crit ? 0.22 : 0.19));
            ctx.strokeText(txt, at.x, at.y);
          }
          ctx.fillStyle = t.color;
          ctx.fillText(txt, at.x, at.y);
          if (t.incoming) {
            const scaleRatio = Math.max(0.75, fontSize / DAMAGE_TEXT_CFG.sizes.hit);
            const hw = DAMAGE_TEXT_CFG.incoming.chevronHalfWidth * scaleRatio;
            const depth = DAMAGE_TEXT_CFG.incoming.chevronDepth * scaleRatio;
            const cy = at.y + DAMAGE_TEXT_CFG.incoming.chevronGap * scaleRatio;
            ctx.beginPath();
            ctx.moveTo(at.x - hw, cy);
            ctx.lineTo(at.x, cy + depth);
            ctx.lineTo(at.x + hw, cy);
            ctx.strokeStyle = DAMAGE_TEXT_CFG.incoming.chevronShadow;
            ctx.lineWidth = Math.max(1.9, 2.2 * scaleRatio);
            ctx.stroke();
            ctx.strokeStyle = t.shielded ? DAMAGE_TEXT_CFG.shield.rimColor : DAMAGE_TEXT_CFG.incoming.chevronColor;
            ctx.lineWidth = Math.max(1.1, 1.3 * scaleRatio);
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = t.color;
          ctx.strokeStyle = 'rgba(0,0,0,0.7)';
          ctx.lineWidth = 3;
          ctx.strokeText(txt, at.x, at.y);
          ctx.fillText(txt, at.x, at.y);
        }
      }
      ctx.lineJoin = prevJoin;
      ctx.miterLimit = prevMiter;
      ctx.globalAlpha = 1;
    }
    const focus = VIS_CFG.combatFocus;
    const hero=world.player;
    const tick = this.getSettings?.().aimTick ?? DEFAULT_AIM_TICK;
    const playerOverlay = (AIM_TICK_STYLES[tick.style] ?? AIM_TICK_STYLES[DEFAULT_AIM_TICK.style]).playerOverlay;
    if(playerOverlay && tick.alpha > .01 && hero.aims && !hero.passive && !hero.dead && !hero.downed
      && !hero.burrow && !hero.statuses.some(s=>s.remaining>0 && s.stacks>0 && STATUS_DEFS[s.id]?.conceals)) {
      ctx.save();ctx.globalAlpha=clamp(tick.alpha,0,1);ctx.translate(hero.pos.x,hero.pos.y);
      playerOverlay(ctx,hero.facing,hero.radius,this.hasVisibleCloseHostile(world,hero,focus.player.crowdReach));
      ctx.restore();
    }
  }

  /** THE NOTICE FEED (world/bulletins.ts): world news as a screen-anchored
   *  stack — newest at the anchor, each line held legible then fading out on
   *  the player's own clock (Settings.noticeSec), at the player's own anchor
   *  (Settings.noticeAnchor), channels muted at draw so the curation is
   *  instant AND retroactive. Runs inside the ui-scale pass: virtual coords. */
  private drawNoticeFeed(world: World): void {
    if (!world.notices.length) return;
    const s = this.getSettings?.();
    const sec = s?.noticeSec ?? NOTICE_CFG.defaultSec;
    const anchor = s?.noticeAnchor ?? NOTICE_CFG.anchorDefault;
    const v = VIS_CFG.infoFeeds.notice;
    const hold = sec * NOTICE_CFG.holdFrac;
    const now = world.time;
    // Visible lines, newest first — the stack reads away from the anchor.
    const live: { n: NoticeEntry; alpha: number }[] = [];
    for (let i = world.notices.length - 1; i >= 0 && live.length < v.maxRows; i--) {
      const n = world.notices[i];
      const age = now - n.bornAt;
      if (age < 0 || age >= sec) continue; // the buffer may outlive MY dial — draw my window only
      if (!noticeChannelOn(s?.noticeChannels, n.channel)) continue;
      live.push({
        n,
        alpha: age <= hold ? 1 : Math.max(0, 1 - (age - hold) / Math.max(0.001, sec - hold)),
      });
    }
    if (!live.length) return;
    const { ctx } = this;
    ctx.save();
    ctx.textAlign = anchor === 'topLeft' ? 'left' : anchor === 'topRight' ? 'right' : 'center';
    const x = anchor === 'topLeft' ? v.sidePad
      : anchor === 'topRight' ? this.uiW - v.sidePad : this.uiW / 2;
    const up = anchor === 'bottom';
    let y = up ? this.uiH - v.bottomPad : v.topPad;
    for (const { n, alpha } of live) {
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${n.size}px Verdana`;
      ctx.fillStyle = n.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 3;
      ctx.strokeText(n.text, x, y);
      ctx.fillText(n.text, x, y);
      y += (up ? -1 : 1) * (n.size + v.rowGap);
    }
    ctx.restore();
  }

  /** THE PICKUP FEED: what actually entered YOUR bags, listed down the right
   *  flank ("Warcry (Common) x1") — each client draws only its OWN seat's
   *  rows, on the canvas, which composites BELOW every DOM panel by
   *  construction: an open inventory always covers the ledger, never the
   *  reverse. Rows hold legible then fade on Settings.pickupFeedSec. */
  private drawPickupFeed(world: World): void {
    if (!world.pickupFeed.length || !world.localSeat) return;
    const s = this.getSettings?.();
    if (s && !s.pickupFeed) return;
    const sec = s?.pickupFeedSec ?? PICKUP_FEED_CFG.defaultSec;
    drawPickupRows(this.ctx,world.pickupFeed,world.localSeat.id,world.time,sec,
      this.uiW,this.uiH,VIS_CFG.infoFeeds.pickup,this.uiMouse,s?.interfaceStyle,
      !!s?.pickupSymbolsOnly,!!this.quietHud?.matches);
  }

  // -------------------------------------------------------------------- HUD

  /** POOL-ARC visibility (the poise/insight rings), per Settings.poolBars:
   *  'always' pins the arc on; 'recent' shows it for poolArcs.recentSecs
   *  around any change (value, max, or break-state — regen ticks count, so
   *  a recovering pool stays lit until it settles full); 'smart' (default)
   *  adds a STANDING spot while the pool is dented AND carries real build
   *  weight — its damage-worth (poise: max/drainRatio soaked before the
   *  break; insight: max × efficiency slipped) at least relevantFrac of
   *  maxLife+maxES. A full, untouched pool always tucks away; an
   *  un-invested one only surfaces the moment it actually acts. */
  private readonly poolWatch = new WeakMap<Actor, PoolHistory>();
  private readonly hotbarRefresh = new HotbarCooldownTracker();
  private readonly quietHud = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;

  private poolArcShown(kind: 'poise' | 'insight', p: Actor, world: World): boolean {
    const cur = kind === 'poise' ? p.poise : p.insight;
    const max = kind === 'poise' ? p.maxPoise() : p.maxInsight();
    const state = kind === 'poise' && p.poiseBroken ? 1 : 0;
    let history = this.poolWatch.get(p);
    if (!history) {
      history = { poise: { last: -1, max: -1, state: 0, at: -Infinity },
        insight: { last: -1, max: -1, state: 0, at: -Infinity } };
      this.poolWatch.set(p, history);
    }
    const w = history[kind];
    if (w.at > world.time) w.at = -Infinity; // a new run rewound the clock
    // `last` only moves when the trip fires, so a slow regen re-trips as its
    // drift accumulates — continuous recovery reads as continuous change.
    if (Math.abs(cur - w.last) > 0.25 || Math.abs(max - w.max) > 0.25 || state !== w.state) {
      w.at = world.time;
      w.last = cur; w.max = max; w.state = state;
    }
    const mode = this.getSettings?.().poolBars ?? 'smart';
    if (mode === 'always') return true;
    if (world.time - w.at < VIS_CFG.poolArcs.recentSecs) return true;
    if (mode === 'recent') return false;
    if (cur >= max - 0.25) return false; // full + settled — tuck away
    // Damage-worth runs through the pool's OWN mechanic dial: poise meters
    // poiseDR across ~max/drainRatio damage before the break; insight slips
    // up to insightDR of each hit until max × efficiency damage is spent.
    const worth = kind === 'poise'
      ? (max / Math.max(0.05, DEFENSE_CFG.poise.drainRatio)) * p.sheet.get('poiseDR')
      : max * p.sheet.get('insightEfficiency') * p.sheet.get('insightDR');
    return worth / Math.max(1, p.maxLife() + p.maxEs()) >= VIS_CFG.poolArcs.relevantFrac;
  }

  private hudSlotPayloads?: PayloadCueRow[];
  private hudSlotCenters?: { id?: string; hostId?: string; x: number; y: number }[];
  private hudToggledZoneIds?: Set<string>;
  private hudExplodedZoneCounts?: Map<string, number>;
  private hudThrongCounts?: Map<string, number>;
  private hudMinionCounts?: Map<string, number>;

  private drawHud(world: World): void {
    if (!this.inRenderPass) this.clearFrameActorMaps();
    this.statusIconRects.length = 0; this.statusIconHover = undefined;
    this.hudSlotRects.length = 0; // THE PRESSABLE BAR's ledger — this frame's rects only
    this.hudOrbRects.length = 0;
    this.hudMetaRects.length = 0; // THE PRESSABLE META's ledger — likewise
    this.hudClusterRects.length = 0;
    // THE COUCH DISPATCH (data/couch.ts): solo draws the one classic centered
    // cluster — byte-identical. With guests seated, each local seat's cluster
    // anchors to its own flank (guest bars read pad glyphs, guest identity
    // docks to its side of the top edge); the world-level tail — wave banner,
    // boss bar — draws once either way.
    if (!world.couchActive()) {
      this.drawHudCluster(world, world.localSeat, 'center', this.p1KeyMode(), this.p1ProfileKey(false));
      this.drawHudStatus(world, world.localSeat, 16, 'left', true);
    } else {
      const guests = world.couchSeats();
      const total = 1 + guests.length;
      const p1KeyMode: 'auto' | 'kbm' | 'pad' =
        this.p1DeviceMode === 'pad' ? 'pad' : this.p1DeviceMode === 'kbm' ? 'kbm' : 'auto';
      const p1Info = couchPlayerInfo(1);
      if (total <= 2) {
        this.drawHudCluster(world, world.localSeat, COUCH_CFG.join.sides[0], p1KeyMode, 'p1');
        this.drawHudStatus(world, world.localSeat, 16, 'left', true, 26, p1Info, 'p1', p1KeyMode === 'kbm');
        for (const s of guests) {
          const num = s.couch?.playerNum ?? 2;
          const info = couchPlayerInfo(num);
          this.drawHudCluster(world, s, s.couch?.side ?? 'right', 'pad', info.profileKey);
          this.drawHudStatus(world, s, this.uiW - 16, 'right', false, 26, info, info.profileKey);
        }
      } else {
        // 3–4 local players: 4-corner berths (P1 Bottom-Left, P2 Bottom-Right, P3 Top-Left, P4 Top-Right).
        const p1Berth = couchBerthFor(1, total);
        this.drawHudCluster(world, world.localSeat, p1Berth, p1KeyMode, 'p1');
        const p1Rect = this.hudClusterRects[this.hudClusterRects.length - 1];
        const p1StatusY = p1Rect ? Math.max(170, p1Rect.y / this.uiToCss - 22) : this.uiH - 150;
        this.drawHudStatus(world, world.localSeat, 16, 'left', false, p1StatusY, p1Info, 'p1', p1KeyMode === 'kbm');
        for (const s of guests) {
          const num = s.couch?.playerNum ?? 2;
          const info = couchPlayerInfo(num);
          const berth = s.couch?.berth ?? couchBerthFor(num, total);
          const isRight = berth === 'right' || berth === 'bottom-right' || berth === 'top-right';
          const isTop = berth === 'top-left' || berth === 'top-right';
          this.drawHudCluster(world, s, berth, 'pad', info.profileKey);
          const gRect = this.hudClusterRects[this.hudClusterRects.length - 1];
          const statusY = isTop ? 22 : (gRect ? Math.max(170, gRect.y / this.uiToCss - 22) : this.uiH - 150);
          this.drawHudStatus(world, s, isRight ? this.uiW - 16 : 16, isRight ? 'right' : 'left', false, statusY, info, info.profileKey);
        }
        // Draw shared world zone/objective banner once, just below Top-Left (P3).
        this.drawHudWorldBanner(world, 16, 152, 'left');
      }
    }
    this.drawHudTail(world);
    if (this.statusIconHover) drawStatusIconHover(this.ctx, this.statusIconHover);
  }

  /** ONE seat's HUD cluster — orbs, arcs, bar, pips, buffs, grammar rows,
   *  possession chip, XP — anchored center (the solo classic) or docked to a
   *  2P flank / 4P corner berth. Every widget below derives from bx/by/p. */
  private drawHudCluster(
    world: World,
    seat: Seat,
    anchor: 'center' | CouchBerth,
    keyMode: 'auto' | 'kbm' | 'pad' = 'auto',
    profileKey?: SeatProfileId,
  ): void {
    const { ctx } = this;
    // Virtual dims — the whole method runs inside the UI-scale sub-pass, so
    // every widget below grows with the player's dial for free.
    const w = this.uiW, h = this.uiH;
    const p = seat.actor;
    const m = seat.meta;
    const payloadCues = payloadCueRows(p, world);

    // Skill-bar geometry — computed FIRST so the resource orbs can flank it.
    const isCenter = anchor === 'center';
    const isRight = anchor === 'right' || anchor === 'bottom-right' || anchor === 'top-right';
    const isTop = anchor === 'top-left' || anchor === 'top-right';
    const seatWidth = isCenter ? w : w / 2;
    const seatLeft = isRight ? w / 2 : 0;
    const inset = isCenter ? VITAL_DIAL.clearance : COUCH_CFG.hud.sideInset;
    const gap = 6, orbGap = VITAL_DIAL.gap;
    const slots = p.skills.length;
    const slot = Math.min(54, Math.max(1, (seatWidth - 2 * inset - (slots - 1) * gap) / Math.max(1, slots)));
    const totalW = slots * slot + (slots - 1) * gap;
    const flankRadius = (seatWidth - totalW - 2 * (inset + orbGap)) / 4;
    const stacked = flankRadius < VITAL_DIAL.compactRadius;
    const orbR = clamp(flankRadius, VITAL_DIAL.compactRadius, VITAL_DIAL.radius);
    const by = isTop ? (stacked ? 114 : 60) : h - 92;
    const bx = isCenter || stacked ? seatLeft + (seatWidth - totalW) / 2
      : !isRight ? inset + orbR * 2 + orbGap
        : w - inset - totalW - orbGap - orbR * 2;
    const procCues = p.downed ? [] : procCueRows(p);
    const allBuffs = buffRows(p,{sharedBuff:studyBuff(world.mireilleXpBuff)});
    const supports = skillBarSupportMarks(world, p);
    const counterRows=slot>=VIS_CFG.buffMagazine.minFaceWidth ? supports : supports.map((marks,i)=>compactChargeCounters(marks,slot,()=>{
      const inst=p.skills[i]!;
      const payload=payloadCues.find(row=>row.kind==='ammo' && row.skillId===inst.def.id);
      return payload ?? {count:p.skillChargeBank(inst).count,cap:p.skillChargeCap(inst)};
    }));
    const sequence = p.casting?.leydenSequence;
    const answer = leydenAnswer(p,world.time);
    const comboSlot = sequence?.slots.length ? activeCastSlotIndex(p) : answer?.slot ?? -1;
    const addendum = buffAddendum(allBuffs, procCues, p.skills, bx, by, slot, gap,counterRows,comboSlot);
    const quietMantle = !!this.quietHud?.matches;
    const bindings = this.slotLocks.sample(p, world.time, p.dead || p.downed ? 'off' :
      this.getSettings?.().afflictionOverlays ?? 'gentle', quietMantle);
    const mantle = mantleView(seat,world.time,bx,by,totalW,slot,gap,addendum.clearance,
      p.skills.some(g=>!!g&&!!instanceMeta(g)),quietMantle);
    const buffBottom = Math.min(by-addendum.clearance,mantle?mantle.y-mantle.h/2-2:by);
    const cosmeticLoadout = cosmeticLoadoutFor(world, seat.home ?? p);
    const cosmeticHotbarStyle = cosmeticHotbar(cosmeticLoadout);
    const timers = cosmeticLoadout?.hotbarTimers === true;
    const flowing = buffFlow(seat,world.time,addendum,bx,buffBottom,totalW,timers,quietMantle);
    const tileCount = flowing.count;
    const signalBottom = tileCount?buffIconRect(tileCount-1,bx,buffBottom,totalW,timers).y-2:buffBottom;
    const retinue = retinueView(seat,world.time,bx,totalW,slot,gap,signalBottom,quietMantle,false);
    const clutch = p.skills.some(g=>g?.def.throng)?clutchViews(world,seat,bx,signalBottom,slot,gap,quietMantle):[];
    const retinueTop = retinue.reduce((top,m)=>Math.min(top,m.y-m.height/2),clutch.length?signalBottom-38:buffBottom);
    const buffAuxY = Math.min(buffBottom + VIS_CFG.buffIcons.barClearance - buffAuxiliaryLift(tileCount,totalW,timers),
      retinue.length||clutch.length||mantle ? retinueTop + 34 : Infinity);
    drawCosmeticHotbar(ctx, cosmeticLoadout, bx, by, totalW, slot);

    // Resource orbs FLANK the centered bar (life just-left, mana just-right) so
    // life / mana / skills read as ONE central cluster — vital info isn't shoved
    // into the screen corners anymore. Arcs key off each orb's new center.
    const stripTop = tileCount ? buffIconRect(tileCount-1,bx,buffBottom,totalW,timers).y : buffBottom;
    const lifeX = stacked ? seatLeft + inset + orbR : bx - orbGap - orbR;
    const manaX = stacked ? seatLeft + seatWidth - inset - orbR : bx + totalW + orbGap + orbR;
    // Narrow seats lift their vessels above the addendum, keeping every slot pressable.
    const orbY = stacked ? Math.min(stripTop - 8, buffAuxY - 56) - orbR : by + slot / 2;
    const maxEs = p.maxEs(), absorb = p.absorbTotal;
    const maxInsight = p.maxInsight(), maxPoise = p.maxPoise(), maxEndurance = p.maxEndurance();
    const fractions = {
      es: maxEs > 0 && (p.es > 0 || p.esRecharging) ? p.es / maxEs : undefined,
      absorb: absorb > 0 ? Math.min(1, absorb / VITAL_DIAL.absorbReference) : undefined,
      insight: maxInsight > 0 && this.poolArcShown('insight', p, world) ? p.insight / maxInsight : undefined,
      poise: maxPoise > 0 && this.poolArcShown('poise', p, world) ? p.poise / maxPoise : undefined,
      endurance: maxEndurance > 0 ? p.endurance / maxEndurance : undefined,
    };
    const sectors = guardLayout(fractions);
    // THE HUD CLUSTER's published box (CSS px): orb rim to orb rim, arc
    // crown to the XP strip's foot — what THE MENU BAR's 'bar' anchor seats
    // beside (drawn == seated).
    {
      const k = this.uiToCss;
      const diameter = 2 * orbR * k;
      const tooltipY = (orbY - orbR - VITAL_DIAL.clearance - 10) * k;
      for (const orb of ['life', 'mana'] as const) {
        const cx = orb === 'life' ? lifeX : manaX;
        this.hudOrbRects.push({ seatId: seat.id, orb, tooltipY, sectors: orb === 'life' ? sectors : undefined, x: (cx - orbR) * k, y: (orbY - orbR) * k, w: diameter, h: diameter });
      }
      const x0 = lifeX - orbR - 8, x1 = manaX + orbR + 8;
      const y0 = Math.min(tooltipY / k, stripTop), y1 = by + slot + 21;
      this.hudClusterRects.push({ seatId: seat.id, x: x0 * k, y: y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k });
    }
    const time = this.quietHud?.matches ? undefined : world.time;
    if(this.controlShade)shadeControlReadout(ctx,this.controlShade,bx+totalW/2,by+slot+10,totalW*.68,28);
    drawVitalOrb(ctx, 'life', lifeX, orbY, orbR, p.life, p.maxLife(), p.reservedLife, time, p.ward, p.lifeSealAt, undefined, p.sheet.get('wardThreshold'), lifeClasp(p,time));
    drawWeakPointOrb(ctx, anatomyCueState(p).weakpoints, lifeX, orbY, orbR * VITAL_DIAL.glassRatio);
    for (const sector of sectors) {
      const state = sector.id === 'poise' && p.poiseBroken ? 'broken'
        : sector.id === 'es' && p.esRecharging ? 'recharging' : 'ready';
      const emphasis = sector.id === 'insight' ? p.insightMomentum() : 1;
      drawGuardDial(ctx, sector, lifeX, orbY, orbR, fractions[sector.id]!, state, emphasis);
    }
    const gaspCue = reactiveCueOf(p, world.time)?.gasp;
    if (gaspCue !== undefined) drawGaspSpark(ctx, lifeX,
      orbY + orbR * REACTIVE_CUE_CFG.gasp.hudDepth, REACTIVE_CUE_CFG.gasp.hudSize, gaspCue);
    drawVitalOrb(ctx, 'mana', manaX, orbY, orbR, p.mana, p.maxMana(), p.reservedMana, time);
    const feedingCues = feedingCueState(p);
    const orbMend=dressedMend(feedingCues.mend,world.account.cosmetics.symbolPrefs);
    if (orbMend) mendVessel(ctx,orbMend,lifeX,orbY,orbR,p.life/p.maxLife(),quietMantle);
    const pours=feedingCues.pours;
    if(pours)for(const row of pours){
      if(row.lane==='pool')drawOrbPour(ctx,row,row.target==='mana'?manaX:lifeX,orbY,orbR,sectors,quietMantle);
    }
    drawRestoreHud(ctx, feedingCues.gains, 'life', lifeX, orbY, orbR, world.time);
    drawRestoreHud(ctx, feedingCues.gains, 'mana', manaX, orbY, orbR, world.time);
    drawOrbRefusalPulse(ctx, p.skillRefusal, 'life', lifeX, orbY, orbR, time);
    drawOrbRefusalPulse(ctx, p.skillRefusal, 'mana', manaX, orbY, orbR, time);

    const environment = this.drawSurvival(world,seat,manaX,orbY,orbR,quietMantle);

    // Skill bar
    ctx.textAlign = 'center';
    const keyLabels = this.slotKeys(keyMode, profileKey);
    const selfBanks = selfBankCuesOf(p, world.time);
    const us = this.uiScale;
    const hasZones = world.zones.length > 0;
    const toggledZones = (this.hudToggledZoneIds ??= new Set());
    const explodedZones = (this.hudExplodedZoneCounts ??= new Map());
    if (hasZones) {
      toggledZones.clear();
      explodedZones.clear();
      for (let zi = 0; zi < world.zones.length; zi++) {
        const z = world.zones[zi];
        if (z.caster !== p) continue;
        const zid = z.inst.def.id;
        if (z.toggled) toggledZones.add(zid);
        if (z.exploded) explodedZones.set(zid, (explodedZones.get(zid) ?? 0) + 1);
      }
    }
    let needActorRoster = false;
    for (let si = 0; si < p.skills.length; si++) {
      const sk = p.skills[si];
      if (!sk) continue;
      const d = sk.def;
      if ((d.throng && p.throngRosterHud?.[d.id] === undefined)
        || d.delivery.type === 'summon' || d.delivery.type === 'construct') {
        needActorRoster = true;
        break;
      }
    }
    const throngCounts = (this.hudThrongCounts ??= new Map());
    const minionCounts = (this.hudMinionCounts ??= new Map());
    if (needActorRoster) {
      throngCounts.clear();
      minionCounts.clear();
      const actors = world.actors;
      for (let ai = 0; ai < actors.length; ai++) {
        const b = actors[ai];
        if (b.dead || b.owner !== p || !b.sourceSkillId) continue;
        const sid = b.sourceSkillId;
        throngCounts.set(sid, (throngCounts.get(sid) ?? 0) + (b.throngUnits ?? 1));
        if (!b.summonInst?.companionGrant) {
          minionCounts.set(sid, (minionCounts.get(sid) ?? 0) + 1);
        }
      }
    }
    let hudPoolRows: ReturnType<typeof poolCueRows> | undefined;
    const fermActive = p.sheet.get('fermentPower') > 0 || p.sheet.get('fermentAoe') > 0 || p.gaugeReferenced('ferment');
    for (let i = 0; i < p.skills.length; i++) {
      const x = bx + i * (slot + gap);
      const inst = p.skills[i];
      const shakeX = inst ? slotRefusalShakeX(p, inst.def.id, inst.hostSkillId, time) : 0;
      if (shakeX !== 0) { ctx.save(); ctx.translate(shakeX, 0); }
      // THE TOGGLE GOLDEN RULE: one gold border for EVERY "this is running"
      // state — auras, summon contracts (Stone Golem's reservation), pool
      // vents, and toggled curse-fields alike. If a support converts a
      // skill into a toggle, the glow follows the state, not the tag.
      const runningOn = inst ? (
        p.activeAuras.has(inst.def.id)
        || p.summonToggles.has(inst.def.id)
        || replenishmentActive(inst)
        || p.strobes.has(inst.def.id)
        || p.hexToggles.has(inst.def.id)
        // ARMED trigger gems (the "Cast on X" family): the slot itself is
        // greyed (never hand-castable), but the border glow says "live".
        || instanceTriggerArmed(inst)
        || (inst.def.pool !== undefined && poolReadOf(p, inst)?.venting === true)
        || (hasZones && toggledZones.has(inst.def.id))
      ) : false;
      const slotFace = inst ? world.slotFaceOf(p, inst) : undefined;
      const cd = slotFace ? p.cooldowns.get(slotFace.id) : undefined;
      const cdTotal = slotFace ? (p.cooldownTotals.get(slotFace.id) ?? slotFace.cooldown) : 0;
      const rowelActive = Boolean(inst && slotFace && cd !== undefined && cdTotal > 0 && slotFace === inst.def && p.rowelReady(inst));
      const isCooling = Boolean(inst && slotFace && cd !== undefined && cd > 0 && cdTotal > 0 && !rowelActive);
      ctx.fillStyle = cosmeticHotbarStyle?.fill ?? 'rgba(10,10,16,0.85)';
      ctx.strokeStyle = runningOn ? '#c8a84b' : cosmeticHotbarStyle?.border ?? '#3a3a52';
      ctx.lineWidth = runningOn ? 2.5 : 1.5;
      ctx.save();
      if (!inst) ctx.globalAlpha *= VIS_CFG.hotbar.emptyFillAlpha;
      hotbarFramePath(ctx, cosmeticHotbarStyle, x, by, slot, slot); ctx.fill();
      ctx.restore();
      ctx.save();
      if (!inst) ctx.globalAlpha *= VIS_CFG.hotbar.emptyBorderAlpha;
      else if (isCooling && !runningOn) ctx.globalAlpha *= VIS_CFG.hotbar.coolingBorderAlpha;
      ctx.stroke();
      ctx.restore();
      // THE PRESSABLE BAR: publish this slot's rect (CSS px) for the press
      // hit test, and rim the slot under the mouse so the bar reads as
      // pressable before the hand commits.
      {
        const k = this.uiToCss;
        this.hudSlotRects.push({ seatId: seat.id, slot: i, x: x * k, y: by * k, w: slot * k, h: slot * k });
        const barHover = seat === world.localSeat
          && this.uiMouse.x >= x && this.uiMouse.x < x + slot
          && this.uiMouse.y >= by && this.uiMouse.y < by + slot;
        if (barHover) {
          ctx.strokeStyle = runningOn ? '#e8d08b' : '#8a86b8';
          ctx.lineWidth = 2;
          hotbarFramePath(ctx,cosmeticHotbarStyle,x+1.5,by+1.5,slot-3,slot-3); ctx.stroke();
        }
      }
      if (inst && slotFace) {
        const face = slotFace;
        const def = inst.def;
        // THE SLOT'S FACE: a converted skill (SkillDef.convert — a full
        // Tame presses as the Whistle) presents the CONVERTED look: color,
        // shared visual icon, and the cooldown clock a press would actually answer to.
        const cost = p.skillCost(inst);
        // GATED skills grey out hard: no fuel in the pool, no afflicted
        // target in range — the bar tells you before the button does.
        const gated = face === def && !world.skillUsable(p, inst);
        const displayFace = inst.state?.markPos ? this.recallFaceOf(face) : face;
        const artColor = cosmeticSkillColor(cosmeticLoadout, face.id) ?? displayFace.color;
        const affordable = runningOn || (p.mana >= cost.mana && p.life > cost.life);
        ctx.fillStyle = face.color;
        // A toggled-ON contract is always bright: the off-press is free —
        // "unaffordable" dimming would lie about the one press that helps.
        ctx.globalAlpha = gated ? 0.15 : affordable ? 0.9 : 0.3;
        // Recall and converted skills use the same visual vocabulary as Memories.
        drawSkillIcon(ctx, displayFace, x + 4, by + 4, slot - 8, false, us);
        ctx.globalAlpha = 1;
        // Cooldown sweep — measured against the clock actually SET (an
        // Apotheosis-imposed cooldown sweeps too, not just innate ones).
        if (rowelActive) {
          const remaining = (p.rowelWindows.get(face.id) ?? 0) / 3;
          ctx.strokeStyle = '#ffdc91'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x + slot / 2, by + slot / 2, slot / 2 - 3, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * remaining);
          ctx.stroke();
        } else if (isCooling && cd !== undefined) {
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          const frac = clamp(cd / cdTotal, 0, 1);
          ctx.fillRect(x + 4, by + 4, slot - 8, (slot - 8) * frac);
          drawHotbarCooldownCurtainEdge(ctx, x, by, slot, frac, artColor, cosmeticHotbarStyle.fill);
        }
        // THE GAUGE (engine/gauge.ts): the bank RISES up the slot as an
        // ether meter — a full gauge wears a bright rim, a locked one reads
        // dark (spent; gathering nothing) — the Vaal-soul purse at the
        // button that spends it.
        const gs = p.gaugeSpecOf(inst);
        if (gs && face === def) {
          const geff = p.gaugeEff(inst)!;
          const gh = (slot - 8) * gaugeFrac(inst, geff);
          ctx.fillStyle = gaugeLocked(inst) ? 'rgba(120,40,40,0.55)' : 'rgba(143,168,216,0.5)';
          ctx.fillRect(x + 4, by + slot - 4 - gh, slot - 8, gh);
          if (gaugeReady(inst, geff, gs)) {
            ctx.strokeStyle = '#f4f6ff';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 3, by + 3, slot - 6, slot - 6);
          }
        }
        // USE-CHARGE pips (instanceUseCharges — a native bank OR a socketed
        // munition graft's: a CHAMBERED cast reads at the button exactly
        // like a gun): the bank across the slot's top edge — bright =
        // loaded, hollow = recovering. An empty bank dims the slot like a
        // cooldown would — UNLESS the slot converted (the reload face is
        // the live button; hollow pips already say why).
        const useCharges=instanceUseCharges(inst);
        const payloadBank = payloadCues.find(row => row.kind === 'ammo' && row.skillId === inst.def.id);
        let isAmmoDepleted = false;
        let chargeRechargePeriod = 0;
        if (payloadBank || useCharges) {
          const bank = payloadBank ?? p.skillChargeBank(inst);
          const cap = payloadBank?.cap ?? p.skillChargeCap(inst);
          if (bank.count <= 0 && face === def) {
            isAmmoDepleted = true;
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(x + 4, by + 4, slot - 8, slot - 8);
          }
          // THE RECHARGE LINE (2026-07-22 — the second clock, visibly its
          // own): a below-cap bank's trickle/drip rides a thin bright
          // line CLIMBING the slot — never the cooldown's darkening
          // shade — so both clocks can run at once and read apart.
          {
            const mag = useCharges?.magazine;
            const period = useCharges?.recharge
              ?? (mag && mag !== true && mag.drip ? face.cooldown : 0);
            chargeRechargePeriod = period;
            if (bank.count < cap && period > 0 && bank.timer > 0) {
              const rfrac = clamp(bank.timer / period, 0, 1);
              const ly = by + slot - 4 - (slot - 8) * rfrac;
              ctx.fillStyle = 'rgba(255,232,106,0.85)';
              ctx.fillRect(x + 4, ly, slot - 8, 1.5);
            }
          }
          const grant=supports[i].find(mark=>mark.useBank);
          if (grant) {
            if(slot>=VIS_CFG.buffMagazine.minFaceWidth) drawSupportCounter(ctx,grant,{count:bank.count,cap},{x:x+2,y:by+1,w:Math.min(32,slot-14),h:15},cosmeticHotbarStyle);
          } else drawCountSeal(ctx,x+9,by+8,7,bank.count,'#ffe86a',cap);
        }
        if (def.telluric?.kind === 'filings') {
          const count = world.magnetism.count(p);
          drawCountSeal(ctx,x+9,by+8,7,count,'#e3cb93',6);
        }
        // UNLEASH SEAL tics (World.unleashSealsOf): banked ghost-repeats as
        // small diamonds along the BOTTOM edge — bright = a seal ready to
        // salvo, hollow = still winding. The count-badge lane (top-right)
        // stays reserved for living things; seals get their own shape and
        // shore so the two never read as each other.
        {
          const seals = supports[i].some(m=>m.role==='seals' && m.meter) ? null : world.unleashSealsOf(p, inst);
          if (seals) {
            for (let c = 0; c < Math.min(seals.max, 8); c++) {
              const sx = x + 10 + c * 10, sy = by + slot - 8;
              // A dark under-diamond first, so both states read against
              // any slot art (the charge pips' hairline-rim treatment) —
              // the WINDING state was a 0.45-alpha hairline before, which
              // in combat (seals bank on REST, so a spamming hand only
              // ever sees the hollow face) read as no counter at all.
              ctx.beginPath();
              ctx.moveTo(sx, sy - 5.2); ctx.lineTo(sx + 5.2, sy);
              ctx.lineTo(sx, sy + 5.2); ctx.lineTo(sx - 5.2, sy);
              ctx.closePath();
              ctx.fillStyle = 'rgba(8,8,12,0.85)';
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(sx, sy - 4.2); ctx.lineTo(sx + 4.2, sy);
              ctx.lineTo(sx, sy + 4.2); ctx.lineTo(sx - 4.2, sy);
              ctx.closePath();
              if (c < seals.count) { ctx.fillStyle = '#b8d858'; ctx.fill(); }
              else {
                ctx.strokeStyle = 'rgba(184,216,88,0.85)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
              }
            }
          }
        }
        // THE BRANCH PIP (skill-mode trees, M1 — §7, the beatPips look
        // idiom): bottom-RIGHT corner. A WAITING Ability point wears the
        // gold dot (the actionable signal wins the corner); a committed
        // branch wears a small two-prong fork in the skill's color. The
        // tooltip's first line names the branch — this pip only flags it.
        if (def.tree && inst.level >= def.tree.level) {
          const px2 = x + slot - 8, py2 = by + slot - 8;
          if (!world.memorySecondaryRefusal(inst.def.id) && treePointBudget(inst).free > 0) {
            // THE AWAKENING, SHOWN (2026-09-11, her law): a freshly minted
            // point BLOOMS — a gold ring breathing out of the corner for
            // bloomSec (inst.state.treeAwokeAt, stamped at the band) — and
            // the waiting dot keeps BREATHING until it is spent, so the eye
            // finds the milestone without a word (the chooser popup is
            // opt-in, Settings.treePrompt). Dials: VIS_CFG.treeTell.
            const tell = VIS_CFG.treeTell;
            const awoke = inst.state?.treeAwokeAt;
            const since = awoke === undefined ? Infinity : world.time - awoke;
            if (since >= 0 && since < tell.bloomSec) {
              const u = since / tell.bloomSec;
              ctx.beginPath();
              ctx.arc(px2, py2, 3 + tell.bloomReach * u, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(255,215,0,${((1 - u) * 0.9).toFixed(3)})`;
              ctx.lineWidth = 2.2 - 1.4 * u;
              ctx.stroke();
            }
            const breath = 1 + tell.breathe * Math.sin(world.time * Math.PI * 2 * tell.breatheHz);
            ctx.beginPath();
            ctx.arc(px2, py2, 3.2 * breath, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(8,8,12,0.85)';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(px2, py2, 2.2 * breath, 0, Math.PI * 2);
            ctx.fillStyle = '#ffd700';
            ctx.fill();
          } else if (treeSpentBranch(inst)) {
            ctx.strokeStyle = 'rgba(8,8,12,0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(px2, py2 + 3); ctx.lineTo(px2, py2);
            ctx.lineTo(px2 - 3, py2 - 3);
            ctx.moveTo(px2, py2); ctx.lineTo(px2 + 3, py2 - 3);
            ctx.stroke();
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px2, py2 + 3); ctx.lineTo(px2, py2);
            ctx.lineTo(px2 - 3, py2 - 3);
            ctx.moveTo(px2, py2); ctx.lineTo(px2 + 3, py2 - 3);
            ctx.stroke();
          }
        }
        // SELF-STACK ticks (World.selfStacksOf): the skill's OWN pile as
        // small chevrons climbing the LEFT edge — the blade's heat, read
        // at the button that built it. Bright = a held stack, hollow =
        // room to ramp; the pile bleeds while the skill rests, and these
        // bleed with it. Left shore: seals keep the bottom, banks the top.
        {
          const pile = supports[i].some(m=>m.role==='stack' && m.meter) ? null : world.selfStacksOf(inst);
          if (pile) {
            for (let c = 0; c < Math.min(pile.max, 8); c++) {
              const sx = x + 6, sy = by + slot - 14 - c * 7;
              ctx.beginPath();
              ctx.moveTo(sx - 3, sy + 2.6);
              ctx.lineTo(sx, sy - 2.6);
              ctx.lineTo(sx + 3, sy + 2.6);
              if (c < pile.count) {
                ctx.strokeStyle = '#e8b458';
                ctx.lineWidth = 2;
              } else {
                ctx.strokeStyle = 'rgba(232,180,88,0.35)';
                ctx.lineWidth = 1;
              }
              ctx.stroke();
            }
          }
        }
        // FOUNT PIPS (ChargeDef.hud 'slot'): a spender's bank rides its
        // own slot — one registry-tinted disc per banked sip, hollow up
        // to the folded cap, so "how many drinks are left" reads at the
        // button that spends them. The buff-row pip lane skips these.
        // An empty bank already greys the whole slot via skillUsable.
        {
          const cc = instanceChargeCost(inst);
          if (cc && CHARGE_DEFS[cc.charge]?.hud === 'slot' && !supports[i].some(m=>m.meter && m.fuelBank===cc.charge)) {
            const held = allBuffs.find(row => row.kind === 'charge' && row.id === cc.charge)?.count ?? 0;
            const cap = Math.max(held, p.chargeCapFor(cc.charge, inst));
            const cx = instanceUseCharges(inst) ? x+slot-10 : x+9;
            drawCountSeal(ctx,cx,by+8,7,held,chargeColor(cc.charge),cap);
          }
        }
        // Matching payloadCues vessels/arrow sockets, following the real bank.
        if (payloadCues.length > 0) {
          const slotPayloads = (this.hudSlotPayloads ??= []);
          slotPayloads.length = 0;
          let hasNonAmmo = false;
          for (let pi = 0; pi < payloadCues.length; pi++) {
            const pc = payloadCues[pi];
            if (pc.skillId === def.id) {
              slotPayloads.push(pc);
              if (pc.kind !== 'ammo') hasNonAmmo = true;
            }
          }
          if (hasNonAmmo) drawPayloadHud(ctx, slotPayloads, x + 5, by + 15, slot - 10);
        }
        if (throngEvolution(inst).hitFill) {
          ctx.fillStyle = '#334021';
          ctx.fillRect(x + 4, by + slot - 7, slot - 8, 3);
          ctx.fillStyle = '#c4d578';
          ctx.fillRect(x + 4, by + slot - 7, (slot - 8) * Math.min(1, (inst.state?.throngEvolutionGauge ?? 0) / 100), 3);
        }
        // BRIM strip (ChannelSpec.brim / a Gathered Casting conversion):
        // the persistent gauge lives on the slot's bottom edge — the
        // banked scream visible between presses, gold at the brim. Gated
        // on the LEDGER, not the def: converted casts have no def.channel.
        {
          const bFill = p.brims?.get(def.id)?.fill ?? 0;
          if (bFill > 0 && !supports[i].some(m=>m.nativeReadout==='brim')) {
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.fillRect(x + 3, by + slot - 7, slot - 6, 4);
            ctx.fillStyle = bFill >= 1 ? '#ffd700' : def.color;
            ctx.fillRect(x + 3, by + slot - 7, (slot - 6) * bFill, 4);
          }
        }
        // POOL BANK strip (SkillDef.pool): the banked fuel one row above
        // the brim's seat — ALWAYS present on a pool slot, so an empty
        // bank reads as an empty gauge, never a mystery grey. The fill is
        // bank / the poolCap-folded cap and the notch is the `min` the
        // cast gate tests (poolReadOf — the engine's own read), castable
        // the moment the fill crosses it. Gold at the brim (the brim
        // strip's grammar); a venting bank wears the recharge line's
        // bright edge while the gold border says "running", and the fill
        // visibly walks left as the vent drains the bank.
        {
          const pr = poolReadOf(p, inst);
          if (pr && pr.cap > 0) {
            const px0 = x + 3, pw = slot - 6, py0 = by + slot - 12;
            const poolRows = (hudPoolRows ??= poolCueRows(p));
            let ventRow: ReturnType<typeof poolCueRows>[number] | undefined;
            for (let pri = 0; pri < poolRows.length; pri++) {
              if (poolRows[pri].skillId === inst.def.id) { ventRow = poolRows[pri]; break; }
            }
            drawPoolVentHud(ctx, px0, py0 - 1, pw, ventRow, world.time);
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.fillRect(px0, py0, pw, 4);
            const frac = clamp(pr.banked / pr.cap, 0, 1);
            if (frac > 0) {
              ctx.fillStyle = frac >= 1 ? '#ffd700' : def.color;
              ctx.fillRect(px0, py0, pw * frac, 4);
              if (pr.venting) {
                ctx.fillStyle = 'rgba(255,232,106,0.85)';
                ctx.fillRect(px0 + Math.max(0, pw * frac - 1.5), py0, 1.5, 4);
              }
            }
            const tick = clamp(pr.min / pr.cap, 0, 1);
            if (tick > 0 && tick < 1) {
              ctx.fillStyle = 'rgba(200,200,220,0.9)';
              ctx.fillRect(px0 + pw * tick - 0.5, py0 - 1, 1, 6);
            }
          }
        }
        // Skill level badge
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 9px Verdana';
        ctx.textAlign = 'right';
        ctx.fillText(String(inst.level), x + slot - 5, by + slot - 5);
        ctx.textAlign = 'center';
        // COUNT badge — top-right corner of the ICON itself, so a socketed
        // meta-button can never hide it. The golden rule: the badge shows
        // WHATEVER the skill currently has ALIVE — minions and constructs
        // (turrets, pods, arrows), stacked worn fields (Blizzard Coil's
        // layers). Worn stacks and ammunition have their own hotbar addendum.
        {
          let count = 0;
          if (def.throng) {
            // THE THRONG: the badge is the roster — the one number the
            // whole playstyle turns on (engine/throng.ts). A lite-tier
            // roster's POOL ROWS count too (engine/lite.ts; a co-op client
            // shows only promoted bodies — its pool mirror carries no
            // owners, an accepted MVP-fidelity degradation).
            const hudRoster = p.throngRosterHud?.[def.id];
            if (hudRoster !== undefined) {
              count = hudRoster;
            } else {
              count = throngCounts.get(throngMarkerOf(def.id)) ?? 0;
              if (def.throng.tier === 'lite' && world.lite.liveCount) {
                const kindIdx = world.liteKindOf(def.throng.monsterId);
                if (kindIdx >= 0) count += world.lite.countOwned(p.id, kindIdx);
              }
            }
          } else if ((def.delivery.type === 'summon' || def.delivery.type === 'construct') && !supports[i].some(m => m.nativeReadout === 'roster')) {
            count = minionCounts.get(def.id) ?? 0;
          } else if (def.delivery.type === 'ground' && def.delivery.follow) {
            count = hasZones ? (explodedZones.get(def.id) ?? 0) : 0;
          }
          if (count > 0) {
            ctx.fillStyle = 'rgba(8,8,12,0.9)';
            ctx.beginPath();
            ctx.arc(x + slot - 9, by + 10, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#c8a84b';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = '#ffe86a';
            ctx.font = 'bold 9px Verdana';
            ctx.fillText(String(count), x + slot - 9, by + 13);
          }
        }
        // The SLIVER under the meta button — the golden rule: whatever the
        // slot is still DOING shows its countdown here. Combo windows
        // (Trisect's reset clock) take the bar first; otherwise a released
        // persist-and-decay (Hailcrown / Glacier Crown still raining).
        {
          let sliver = 0;
          if (def.comboChain && inst.state?.comboAt !== undefined
            && (inst.state.comboIdx ?? 0) > 0) {
            sliver = 1 - (world.time - inst.state.comboAt) / def.comboChain.window;
          } else if (world.pendingPersists.length > 0) {
            for (let ppi = 0; ppi < world.pendingPersists.length; ppi++) {
              const pp = world.pendingPersists[ppi];
              if (pp.caster === p && pp.inst.def.id === def.id) {
                if (pp.total > 0) sliver = pp.remaining / pp.total;
                break;
              }
            }
          }
          if (sliver > 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(x, by - 6, slot, 3);
            ctx.fillStyle = def.color;
            ctx.fillRect(x, by - 6, slot * clamp(sliver, 0, 1), 3);
          }
        }
        // META-ACTION mini-button riding the slot (modifier+key) — raised
        // clear of the icon so the combo sliver and count badges breathe.
        const meta = instanceMeta(inst);
        if (meta) {
          const mh = 14;
          const my = by - mh - 8;
          const metaCd = p.cooldowns.has(meta.skillId);
          // THE META FACE (engine/skills.ts metaFaceOf): a payload may wear a
          // LIVE face — the stance shift shows the current stance in its ink.
          const face = metaFaceOf(world, p, inst, meta);
          // THE PRESSABLE META: publish the mini-button's rect (CSS px) so a
          // plain click on it IS the meta press (main.ts hudMetaSlotAt), and
          // rim it under the mouse so it reads as pressable before the hand
          // commits — the slot's own hover law, one row up.
          const mk = this.uiToCss;
          this.hudMetaRects.push({ seatId: seat.id, slot: i, x: x * mk, y: my * mk, w: slot * mk, h: mh * mk });
          const metaHover = seat === world.localSeat
            && this.uiMouse.x >= x && this.uiMouse.x < x + slot
            && this.uiMouse.y >= my && this.uiMouse.y < my + mh;
          ctx.fillStyle = 'rgba(10,10,16,0.85)';
          ctx.strokeStyle = metaCd ? '#3a3a52' : metaHover ? '#e8d08b' : '#c8a84b';
          ctx.lineWidth = metaHover ? 2 : 1.2;
          ctx.fillRect(x, my, slot, mh);
          ctx.strokeRect(x, my, slot, mh);
          ctx.fillStyle = metaCd ? '#6a6a7a' : (face.color ?? '#e8d8a0');
          // THE FIT: a long face (a stance's name) sits INSIDE its button
          // instead of spilling into the neighbours — the largest of 8/7/6px
          // that fits, the ⇧ prefix yielding before the words shrink (a
          // live face carries its own glyph); a short face draws exactly as
          // it always did. Nothing fits → the bare face at 6px.
          const inner = slot - 4;
          const fitKey = `${inner}|${face.label}`;
          let fitted = this.metaLabelFitCache.get(fitKey);
          if (!fitted) {
            let text = face.label, px = 6;
            fit: for (const size of [8, 7, 6]) {
              for (const cand of [`⇧ ${face.label}`, face.label]) {
                ctx.font = `bold ${size}px Verdana`;
                if (ctx.measureText(cand).width <= inner) { text = cand; px = size; break fit; }
              }
            }
            fitted = { text, px };
            if (this.metaLabelFitCache.size >= 256) this.metaLabelFitCache.delete(this.metaLabelFitCache.keys().next().value!);
            this.metaLabelFitCache.set(fitKey, fitted);
          }
          ctx.font = `bold ${fitted.px}px Verdana`;
          ctx.fillText(fitted.text, x + slot / 2, my + mh - 4);
        }
        const fermStacks = fermActive ? p.fermentStacks(inst) : 0;
        const fermRaw = fermActive && p.fermentInterval(inst) > 0 ? Math.min(5, Math.max(0, inst.state?.fermentT ?? 0)) : 0;
        if (fermRaw > 0.05) {
          const pipGap = 2;
          const innerW = Math.max(10, slot - 12);
          const pipW = (innerW - pipGap * 4) / 5;
          const pipY = by + slot - 7;
          const nextFrac = fermStacks < 5 ? fermRaw - fermStacks : 0;
          for (let fi = 0; fi < 5; fi++) {
            const px = x + 6 + fi * (pipW + pipGap);
            ctx.fillStyle = fi < fermStacks ? (fermStacks >= 5 ? '#ffd770' : '#e6b86a') : 'rgba(230,184,106,0.20)';
            ctx.fillRect(px, pipY, pipW, 2);
            if (fi === fermStacks && nextFrac > 0.02) {
              ctx.fillStyle = 'rgba(230,184,106,0.65)';
              ctx.fillRect(px, pipY, pipW * nextFrac, 2);
            }
          }
          if (fermStacks >= 5) {
            ctx.strokeStyle = 'rgba(255,215,112,0.75)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 3.5, by + 3.5, slot - 7, slot - 7);
          }
        }
        drawSupportRail(ctx,supports[i],x+3,by+slot-1,slot-6,cosmeticHotbarStyle,cosmeticLoadout?.hotbarSocketArt,us,world.time);
        const refreshCue = this.hotbarRefresh.observeSlot({
          seatId: seat.id,
          actor: p,
          slotIndex: i,
          worldTime: world.time,
          skillId: def.id,
          faceId: face.id,
          artColor,
          isCooling,
          isAmmoDepleted,
          blockDuration: isCooling ? cdTotal : chargeRechargePeriod,
          runningOn,
          usableNow: !p.dead && !p.downed && !gated && affordable && !isCooling && !isAmmoDepleted,
        });
        drawHotbarCooldownRefresh(ctx, refreshCue, cosmeticHotbarStyle, x, by, slot, this.quietHud?.matches === true);
        drawCooldownReturn(ctx,procCues,inst.def.id,x,by,slot);
        if(pours){
          const bank=instanceChargeCost(inst)?.charge;
          for(const row of pours){
            if(row.lane==='charge'?bank===row.target&&CHARGE_DEFS[bank]?.hud==='slot'
                :(row.lane==='clock'||row.lane==='gauge')&&row.target===inst.def.id){
              drawOrbSlot(ctx,row,x,by,slot,quietMantle,(p.cooldowns.get(inst.def.id)??0)>0,!!instanceUseCharges(inst));
            }
          }
        }
        if (bindings) drawSlotBindings(ctx,bindings,inst,x,by,slot);
        drawHotbarSlotRefusal(ctx, p.skillRefusal, def.id, inst.hostSkillId, x, by, slot, p.skillRefusal?.missing?.length || p.skillRefusal?.doctrine ? world.time : time);
      } else {
        this.hotbarRefresh.observeSlot({ seatId: seat.id, actor: p, slotIndex: i, worldTime: world.time });
      }
      if (this.getSettings?.().castSlotHint === true) drawCastSlot(ctx, p, inst, x, by, slot);
      ctx.fillStyle = '#8a8678';
      ctx.font = '10px Verdana';
      ctx.fillText(keyLabels[i] ?? '?', x + slot / 2, by + slot + 12);
      if (shakeX !== 0) ctx.restore();
    }
    if (p.slotScramble && time !== undefined) {
      const centers = (this.hudSlotCenters ??= []);
      centers.length = p.skills.length;
      for (let i = 0; i < p.skills.length; i++) {
        const inst = p.skills[i];
        const cx = bx + i * (slot + gap) + slot / 2;
        const cy = by + slot / 2;
        const cur = centers[i];
        if (cur) {
          cur.id = inst?.def.id;
          cur.hostId = inst?.hostSkillId;
          cur.x = cx;
          cur.y = cy;
        } else {
          centers[i] = { id: inst?.def.id, hostId: inst?.hostSkillId, x: cx, y: cy };
        }
      }
      drawHotbarScrambleArc(ctx, p.slotScramble, centers, slot, time);
    }

    // Compact debuffs sit over Life, away from the body and the buff lane.
    const statusLeft = anchor === 'right' ? w / 2 : 0, statusRight = anchor === 'left' ? w / 2 : w;
    const debuffRects = layoutStatusIcons(
      statusIcons(p.statuses, this.pressureOf(p), p.dead || p.downed, this.mechanicMarksOf(p, world.time), this.statusReadoutRowsOf(p)),
      {x:lifeX,y:orbY,radius:orbR}, statusLeft, statusRight);
    drawStatusIcons(ctx, debuffRects, us);
    for (const rect of debuffRects) {
      const k = this.uiToCss;
      this.statusIconRects.push({seatId:seat.id,id:rect.icon.id,x:rect.x*k,y:rect.y*k,w:rect.w*k,h:rect.h*k,fraction:rect.icon.fraction});
      if ((this.getSettings?.().statusReadout ?? 'hover') !== 'off'
        && this.uiMouse.x >= rect.x && this.uiMouse.x < rect.x + rect.w
        && this.uiMouse.y >= rect.y && this.uiMouse.y < rect.y + rect.h) {
        this.statusIconHover = {rect,left:statusLeft,right:statusRight};
      }
    }

    // Skill-attributed buffs wrap above the meta row, keeping native hover text.
    let hoverLabel: { x: number; y: number; lines: string[] } | null = environment;
    const hoveredBuff = (buff: (typeof allBuffs)[number], rect: ReturnType<typeof buffIconRect>, fill?: number) => {
      const mx = this.uiMouse.x, myv = this.uiMouse.y;
      if (mx >= rect.x && mx < rect.x + rect.w && myv >= rect.y && myv < rect.y + rect.h) {
        const baseLines = buffRowDetails(p,buff);
        const lines = fill !== undefined ? [...baseLines, 'Stored power · ' + Math.round(fill*100) + '%'] : baseLines;
        return { x:rect.x+rect.w/2, y:rect.y, lines };
      }
    };
    if (addendum.combo && p.casting && sequence) drawComboPrompt(ctx, addendum.combo, p.casting, sequence, keyLabels, cosmeticHotbarStyle);
    else if (addendum.combo && answer) drawLeydenAnswer(ctx,addendum.combo,answer,world.time,quietMantle);
    drawCounterLinks(ctx,addendum.links,cosmeticHotbarStyle.trim);
    for (const {mark,rect} of addendum.meters) {
      drawSupportMeter(ctx,mark,rect,cosmeticHotbarStyle);
      if (this.uiMouse.x>=rect.x && this.uiMouse.x<rect.x+rect.w && this.uiMouse.y>=rect.y && this.uiMouse.y<rect.y+rect.h) {
        const lines=[mark.name,supportCaption(mark).split(' · ').slice(1).join(' · ')];
        const hint=counterGroupHint(mark,rect);
        if(hint) lines.push(hint);
        hoverLabel={x:rect.x+rect.w/2,y:rect.y,lines};
      }
    }
    for (const magazine of addendum.magazines) {
      drawBuffMagazine(ctx,magazine,cosmeticHotbarStyle);
      hoverLabel = hoveredBuff(magazine.buff,magazine.rect) ?? hoverLabel;
    }
    if(flowing.tiles.length){
      ctx.save();
      // Keep the moving icons and timers inside the owning seat.
      ctx.beginPath();ctx.rect(bx-1,0,flowing.edge-bx+2,buffBottom+2);ctx.clip();
      for(const tile of flowing.tiles){
        const {buff,rect}=tile;
        const power=buff?.kind==='buff'&&!tile.leaving?selfBanks.find(bank=>bank.buffId===buff.id):undefined;
        drawFlowTile(ctx,tile,power,cosmeticHotbarStyle,timers,us,quietMantle?0:world.time,quietMantle);
        if(pours&&buff?.kind==='charge'&&!tile.leaving&&tile.alpha>0){
          const pour=pours.find(row=>row.lane==='charge'&&row.target===buff.id);
          if(pour){
            ctx.save();ctx.globalAlpha*=tile.alpha;
            drawOrbKindling(ctx,pour,rect.x,rect.y,rect.w,quietMantle);
            ctx.restore();
          }
        }
        if(buff&&tile.inspect&&this.uiMouse.x>=bx&&this.uiMouse.x<flowing.edge){
          const hit=timers&&buff.remaining!==undefined&&buff.remaining<900?{...rect,w:rect.w+26*tile.scale}:rect;
          hoverLabel=hoveredBuff(buff,hit,power?.fill)??hoverLabel;
        }
      }
      ctx.restore();
    }
    const oath = world.lastOath?.get(seat);
    if (oath?.kind === 'tree' && oath.hotbarAt !== undefined) {
      const age = (world.time - oath.hotbarAt)*1000;
      if (age >= 0 && age < oathMs(oath)) {
        const at = p.skills.findIndex(g => g?.def.id === oath.skill);
        if (at >= 0) {
          const scale = Math.min(1, slot/48);
          ctx.save();
          ctx.translate(bx + at*(slot+gap) + slot/2, by - 3);
          ctx.scale(scale,scale);
          paintOath(ctx,oath,age,!!this.quietHud?.matches);
          ctx.restore();
        }
      }
    }
    const graft = world.lastGraft?.get(seat);
    if (graft) {
      const age = (world.time-graft.at)*1000;
      if (age >= 0 && age < graftMs && graft.dest !== 'spill') {
        const at = p.skills.findIndex(g => g?.def.id === graft.skill);
        const seated = graft.dest === 'bar';
        if (!seated || at >= 0) {
          const cx = seated ? bx + at*(slot+gap) + slot/2 : bx + totalW/2;
          paintGraft(ctx,graft,cx,by,slot,age,!!this.quietHud?.matches);
        }
      }
    }
    // INVOCATION RUNES: the woven SEQUENCE as ordered diamonds above the
    // bar's right edge — order is the whole grammar, so it must read.
    if (p.runes.length > 0) {
      const rx0 = bx + totalW - p.runes.length * 16;
      for (let i = 0; i < p.runes.length; i++) {
        const info = RUNE_INFO[p.runes[i] as keyof typeof RUNE_INFO];
        const rx = rx0 + i * 16, ry = buffAuxY - 54;
        ctx.fillStyle = info?.color ?? '#c8a8e8';
        ctx.beginPath();
        ctx.moveTo(rx, ry - 7);
        ctx.lineTo(rx + 6, ry);
        ctx.lineTo(rx, ry + 7);
        ctx.lineTo(rx - 6, ry);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // comboCueRows shares consumed progress with body tells and the host wire;
    // completion closes the pattern into its body-matched signature.
    const combos = comboCueRows(p, world.time);
    drawComboHud(ctx, bx + 8, buffAuxY - 54, combos);
    drawProcHud(ctx, procCues, bx + totalW / 2, buffAuxY - (seat.home && p.possession ? 108 : 78));

    // Retinue lane follows the actual bar and its addendum, including
    // temporary guest slots and the compact couch layout.
    const inspected = drawRetinue(ctx,retinue,world.time,this.uiMouse,!!this.quietHud?.matches);
    if(inspected)hoverLabel=inspected;
    const mantleTime=quietMantle?0:world.time;
    for(const mark of clutch){
      drawClutch(ctx,mark,mantleTime);
      hoverLabel=plateHover(mark,this.uiMouse)??hoverLabel;
    }
    if(mantle){
      drawMantle(ctx,mantle,mantleTime);
      hoverLabel=plateHover(mantle,this.uiMouse)??hoverLabel;
    }

    // One sentence per seat, anchored on the actual blocked slot. A fully
    // occupied bar pushes it above the counter and buff lanes.
    const refusal = p.skillRefusal;
    if (refusal?.missing?.length) {
      const age = (world.time - refusal.at) / refusalDuration(refusal.missing);
      if (age >= 0 && age < 1 && floatKindOn(this.getSettings?.().floatKinds, 'artRequirements')) {
        const i = p.skills.findIndex(g => g && (g.def.id === refusal.skillId || g.hostSkillId === refusal.skillId));
        const inst = p.skills[i];
        if (inst) {
          let bottom = by - 5;
          if (addendum.meters.length || addendum.magazines.length || addendum.combo || tileCount) bottom = stripTop - 5;
          if (retinue.length||clutch.length||mantle) bottom = Math.min(bottom, retinueTop - 4);
          if (combos.length || p.runes.length || hudPoolRows?.length) bottom = Math.min(bottom, buffAuxY - 70);
          if (seat.home && p.possession) bottom = Math.min(bottom, buffAuxY - 91);
          if (procCues.length) bottom = Math.min(bottom, buffAuxY - (seat.home && p.possession ? 128 : 98));
          if (stacked) bottom = Math.min(bottom, orbY - orbR - VITAL_DIAL.clearance);
          drawAttributeMessage(ctx, inst.def.requirements, refusal.missing, bx + i*(slot+gap) + slot/2,
            bottom, bx, totalW, age, !!this.quietHud?.matches);
        }
      }
    }

    // The hover card paints above every auxiliary lane it may cover.
    if (hoverLabel) drawBuffReadout(ctx, hoverLabel.lines, hoverLabel.x, hoverLabel.y - 8, w);

    // XP bar — tucked between the key-label row above and the DOM hint bar
    // below (its box top sits at ~h-17; +16 keeps the bar fully clear of it).
    drawProgressRail(ctx,bx,by+slot+16,totalW,clamp(m.xp/m.xpNeeded,0,1),
      seat===world.localSeat ? rumorFraction(world) : undefined);
  }

  /** Shared world-level banner (zone + monster lv + stratum, time/weather,
   *  objective, XP blessing, reputation). Returns the next free Y baseline. */
  private drawHudWorldBanner(world: World, x: number, startY: number, align: 'left' | 'right'): number {
    const { ctx } = this;
    ctx.textAlign = align;
    ctx.font = '12px Verdana';
    ctx.fillStyle = world.zone.theme.accent;
    const atSea = world.sailing || world.appliedZoneId === VOYAGE_ZONE_ID;
    const lvText = !atSea && world.zone.level > 0 ? ` — Monster Lv ${world.zone.level}` : '';
    const sceneGround = world.scene?.zoneId === world.zone.id;
    const caveD = sceneGround ? undefined : world.zone.caveDepth;
    const stratText = caveD != null
      ? ` · ${stratumOf(caveD).name} · Depth ${caveD}` : '';
    ctx.fillText(`${world.zone.name}${lvText}${stratText}`, x, startY);
    ctx.font = '11px Verdana';
    ctx.fillStyle = '#9ab0c8';
    let hudStatusText: string;
    if (sceneGround) {
      hudStatusText = dayCycle(sceneSkyTime(world)).label;
    } else {
      const hudZone = (world.seamlessSurfaceActive && world.seamless && world.seamless.activeZ !== 0
        ? world.seamless.surfaceOverworldDefAt(world.player.pos.x, world.player.pos.y)
        : null) ?? world.zone;
      const hudKey = `${hudZone.id}|${Math.floor(world.time)}`;
      if (hudKey !== this.hudLineMemoKey) {
        this.hudLineMemoKey = hudKey;
        this.hudLineMemoVal = world.sim.hudLine(hudZone, world.time);
      }
      hudStatusText = this.hudLineMemoVal;
    }
    ctx.fillText(hudStatusText, x, startY + 18);
    ctx.font = '12px Verdana';
    ctx.fillStyle = world.objectiveDone ? '#ffd700' : '#9a96b8';
    this.drawHoldStatus(world, x, align, startY + 36);
    return startY + 54;
  }

  /** ONE seat's status block: the identity line + optional P1..P4 badge +
   *  mode badge + disconnect warning + unspent-point nudges. Solo passes
   *  defaults (`baseY = 26`, no playerBadge) for 100% classic output. */
  private drawHudStatus(
    world: World,
    seat: Seat,
    x: number,
    align: 'left' | 'right',
    worldInfo: boolean,
    baseY = 26,
    playerBadge?: { label: string; color: string },
    profileKey?: SeatProfileId,
    forceKbm = false,
  ): void {
    const { ctx } = this;
    const p = seat.actor;
    const m = seat.meta;
    const s = this.getSettings?.();
    const hintKey = (id: 'panelTree' | 'panelInv'): string => {
      if (forceKbm && s) return keyDisplay(s.keybinds[id]);
      if (seat.couch || (!worldInfo && !forceKbm)) {
        return padDisplay(s ? resolveSeatPadBinds(s, profileKey)[id] : '');
      }
      return this.actionKey(id);
    };
    ctx.textAlign = align;
    ctx.font = 'bold 14px Verdana';
    ctx.fillStyle = playerBadge ? playerBadge.color : '#c8a84b';
    const rawTitle = m.name !== m.classDef.name
      ? `${m.name}  —  Level ${p.level} ${m.classDef.name}`
      : `${m.classDef.name}  —  Level ${p.level}`;
    const titleLine = playerBadge ? `[${playerBadge.label}] ${rawTitle}` : rawTitle;
    if(this.controlShade){
      const span=this.measureHudText('bold 14px Verdana',titleLine)+132;
      shadeControlReadout(ctx,this.controlShade,x+(align==='left'?1:-1)*span*.35,baseY,span*.82,82);
    }
    ctx.fillText(titleLine, x, baseY);
    // CHARACTER-MODE chip (data-driven — any stage that declares a badge shows
    // one): the Immortal's SWORN → UNDYING standing, at a glance, in mode color.
    const stage = world.seatStageDef(seat);
    if (stage.badge) {
      const titleW = this.measureHudText('bold 14px Verdana', titleLine);
      const bw = this.measureHudText('bold 10px Verdana', stage.badge) + 12;
      const chipX = align === 'left' ? x + titleW + 12 : x - titleW - 12 - bw;
      const col = world.seatModeDef(seat).color;
      ctx.fillStyle = '#16121c';
      ctx.fillRect(chipX, baseY - 12, bw, 15);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.strokeRect(chipX, baseY - 12, bw, 15);
      ctx.fillStyle = col;
      ctx.textAlign = 'left';
      ctx.fillText(stage.badge, chipX + 6, baseY - 1);
      ctx.textAlign = align;
    }
    let hintY = baseY + 20;
    if (worldInfo) {
      hintY = this.drawHudWorldBanner(world, x, baseY + 20, align);
    }
    if (this.couchPadLost.includes(seat.id)) {
      ctx.font = 'bold 12px Verdana';
      ctx.fillStyle = '#e8685a';
      ctx.fillText('CONTROLLER DISCONNECTED — reconnect to rejoin', x, hintY);
      hintY += 18;
    }
    ctx.font = '12px Verdana';
    if (m.passivePoints > 0 && !worldInfo) {
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`${m.passivePoints} passive point${m.passivePoints > 1 ? 's' : ''} — press ${hintKey('panelTree')}`, x, hintY);
      hintY += 18;
    }
    // (The skill-point nudge retired with the point lane — skill levels are
    // Ability-Essence-fed; the Skills drawer's wallet readout owns that story.)
    if (worldInfo) {
      const quiet=!!this.quietHud?.matches;
      const flag=standingView(world,x,hintY,quiet);
      if(flag){
        drawStanding(ctx,flag,quiet?0:world.time);
        const card=plateHover(flag,this.uiMouse);
        if(card)drawBuffReadout(ctx,flag.lines,flag.x,flag.y-17,this.uiW);
        hintY+=34;
      }
    }
    const statusReadout = this.getSettings?.().statusReadout ?? 'hover';
    if (statusReadout === 'focus' || statusReadout === 'corner') {
      const rows = this.statusReadoutRowsOf(p);
      if (statusReadout === 'corner') {
        hintY = drawStatusReadout(ctx, rows, x, hintY,
          world.couchActive() ? this.uiW / 2 - 32 : this.uiW - 32, align);
      } else {
        const point = this.toScreen(p.pos);
        const bufferScale = this.pixelScale < 1 ? this.pixelScale : 1;
        const anchor = statusReadoutAnchor({x:point.x / (this.canvas.width * bufferScale) * this.uiW,
          y:point.y / (this.canvas.height * bufferScale) * this.uiH}, this.uiW, this.uiH, world.couchActive() ? align : undefined, rows);
        drawStatusReadout(ctx, rows, anchor.x, anchor.y, anchor.width, 'left');
      }
    }
  }

  /** The corner keeps precise progress. A small gesture is reserved for
   *  stalled work, lost ground and an actual accelerated build. */
  private drawHoldStatus(world: World, x:number, align:'left'|'right', y:number): void {
    const c=this.ctx, site=world.holdFocus();
    const replica=world.appliedZoneId || world.clientActionHook;
    const line=replica && site ? holdCount(site)
      : replica && world.netHoldsComplete ? 'Cleared' : world.objectiveText(false);
    c.fillText(line,x,y);
    if(!site)return;
    const offset=(c.measureText(line).width+14)*(align==='left'?1:-1);
    c.save();c.translate(x+offset,y-5);
    drawHoldBadge(c,site,world.time);c.restore();
  }

  /** The world-level HUD tail — the wave banner + the boss-bar stack. Drawn
   *  ONCE regardless of how many local clusters are up. */
  private drawHudTail(world: World): void {
    const { ctx } = this;
    const w = this.uiW;
    drawAssaultStandard(ctx, w / 2, world, world.party.strip.length > 1);

    // Boss bar — pushed down below the co-op party strip when it's showing, so the
    // two top-center stacks never collide (gated on party size = SP pixel-parity).
    // WHO owns the bar is pure policy and lives in ONE place: World.bossBarInfo
    // (authored boss fights, live-latched) — hosts derive it, co-op clients read
    // the same row shipped per snapshot (Actor.netBossBar). The renderer only draws.
    let bar: { pips: number; lit: number; hl: boolean } | null = null;
    let boss: Actor | undefined;
    const actors = world.actors;
    const lastBoss = this.lastBossActor;
    if (lastBoss && !lastBoss.dead && (actors[this.lastBossIdx] === lastBoss || (this.lastBossIdx = actors.indexOf(lastBoss)) >= 0)) {
      const info = lastBoss.netBossBar ?? world.bossBarInfo(lastBoss);
      if (info !== null) {
        boss = lastBoss;
        bar = info;
      }
    }
    if (!boss) {
      this.lastBossActor = null;
      const aLen = actors.length;
      const aFirst = aLen > 0 ? actors[0] : undefined;
      const aLast = aLen > 0 ? actors[aLen - 1] : undefined;
      if (
        this.bossCandWorld !== world ||
        this.bossCandZone !== world.zone ||
        this.bossCandLen !== aLen ||
        this.bossCandFirst !== aFirst ||
        this.bossCandLast !== aLast
      ) {
        this.bossCandWorld = world;
        this.bossCandZone = world.zone;
        this.bossCandLen = aLen;
        this.bossCandFirst = aFirst;
        this.bossCandLast = aLast;
        this.bossCandidates.length = 0;
        this.bossCandHasStub = false;
        for (let i = 0; i < aLen; i++) {
          const cand = actors[i];
          if (cand.team === 'enemy' && cand.defId === undefined) {
            this.bossCandHasStub = true;
            break;
          }
          const def=cand.defId?MONSTERS[cand.defId]:undefined;
          if (cand.netBossBar !== undefined || (cand.team==='enemy' && (def?.bossBar??def?.boss))) {
            this.bossCandidates.push(cand);
          }
        }
      }
      if (this.bossCandHasStub) {
        for (let i = 0; i < aLen; i++) {
          const cand = actors[i];
          const info = cand.netBossBar ?? world.bossBarInfo(cand);
          if (info !== null) {
            boss = cand;
            bar = info;
            this.lastBossActor = cand;
            this.lastBossIdx = i;
            break;
          }
        }
      } else {
        for (let i = 0; i < this.bossCandidates.length; i++) {
          const cand = this.bossCandidates[i];
          const info = cand.netBossBar ?? world.bossBarInfo(cand);
          if (info !== null) {
            boss = cand;
            bar = info;
            this.lastBossActor = cand;
            this.lastBossIdx = actors.indexOf(cand);
            break;
          }
        }
      }
    }
    let bossRows=0,bossRise=0;
    if (boss && bar) {
      const info: { pips: number; lit: number; hl: boolean } = bar;
      const oy = world.couchSeats().length >= 2 ? 116 : (world.party.strip.length > 1 ? 20 : 0);
      // Use the same side clearance as the target readout, including the
      // portrait and its border. The phase ladder uses the resulting width.
      const portraitSpace=VIS_CFG.portrait.seats.marquee+24;
      const side=Math.min(224+portraitSpace,Math.max(portraitSpace,(w-256)/2));
      const bw2=Math.max(80,Math.min(520,w-2*side));
      const bx = w / 2 - bw2 / 2;
      // Ward armor agrees with the body/source links; the bar retains real life.
      const warded = boss.untargetable;
      const fraction=clamp(boss.life/Math.max(1,boss.maxLife()),0,1);
      const metal=targetSkin(this.getSettings?.().interfaceStyle);
      // Invert just the engraving. Phase pips and part meters retain
      // their slots above and below the real boss life interval.
      const margin=bw2>=220?47:6;
      ctx.save();
      ctx.font='bold 14px '+metal.heading;
      const names=fitEnemyTitle(ctx,boss.name,'',bw2-2*margin);
      bossRise=(names.length-1)*16;
      ctx.translate(w/2,57+oy+bossRise);ctx.scale(1,-1);
      targetFrame(ctx,metal,bw2/2+11,undefined,bossRise);
      ctx.restore();
      enemyLife(ctx,boss,bx,24+oy,bw2,14,fraction);
      ctx.strokeStyle = metal.edge;
      ctx.strokeRect(bx, 24 + oy, bw2, 14);
      drawAnatomyMeters(ctx, anatomyCueState(boss), w / 2, 13 + oy, bw2, true);
      // Phase pips for a multi-phase boss (info.pips = 0 draws bare). The
      // HP-ladder FILLS pips as phases are entered (one-way); a script FSM
      // HIGHLIGHTS the current phase instead (scripts loop, so "progress"
      // is a position, not a count). Both derived in bossBarInfo.
      for (let i = 0; i < info.pips; i++) {
        ctx.fillStyle = (info.hl ? i === info.lit : i < info.lit) ? '#d060e0' : '#2a2a3a';
        ctx.fillRect(bx + bw2 - (info.pips - i) * 12, 40 + oy, 9, 4);
      }
      ctx.save();
      ctx.font = 'bold 14px '+metal.heading;
      ctx.fillStyle = warded ? '#c0c0cc' : metal.title;
      ctx.textBaseline='middle';
      ctx.textAlign='center';
      names.forEach((line,i)=>ctx.fillText(line,w/2,48+oy+16*i));
      if(bw2>=220){
        ctx.font='bold 12px '+metal.reading;
        ctx.textAlign='right';ctx.fillText(lifePercent(fraction),bx+bw2-4,48+oy+bossRise/2);
      }
      ctx.translate(w/2,oy+21+bossRise);
      bossRows=tagsBelow(ctx,targetTags(boss),bw2,metal);
      ctx.restore();
      // THE MARQUEE PORTRAIT — the boss itself beside its bar, through the
      // portrait fabric (the same bakes its body blits from). Subject memoed
      // per boss actor; the tile is the fabric's cached blit. Built from the
      // ACTOR's replicated look fields (co-op clients have no defId), with
      // the def's dials/worm/parts layered on when the registry resolves.
      const psize = VIS_CFG.portrait.seats.marquee;
      if (psize > 0) {
        if (this.marqueeSubject?.actor !== boss) {
          const stamp = (d: { faction?: string }): boolean => !!FACTIONS[d.faction ?? '']?.nubHorns;
          const def = MONSTERS[boss.defId ?? ''];
          this.marqueeSubject = {
            actor: boss,
            subject: portraitSubjectOf({
              id: boss.look === def?.look ? def?.id : undefined,
              shape: boss.shape, radius: boss.radius, color: boss.color,
              material: boss.material, adorn: boss.adorn, look: boss.look,
              demonHorns: stamp(boss),
              portrait: def?.portrait, worm: def?.worm, parts: def?.parts,
              extraParts: boss.extraParts,
            }, {
              resolvePart: id => {
                const p = MONSTERS[id];
                return p ? { ...p, demonHorns: stamp(p) } : undefined;
              },
            }),
          };
        }
        const px = bx - psize - 21, py = 24 + oy + 7 - psize / 2;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(px - 3, py - 3, psize + 6, psize + 6);
        ctx.strokeStyle = metal.edge;
        ctx.strokeRect(px - 3, py - 3, psize + 6, psize + 6);
        if (warded) ctx.globalAlpha = 0.55;
        ctx.drawImage(portraitTile(this.marqueeSubject.subject, { size: psize }), px, py, psize, psize);
        ctx.globalAlpha = 1;
      }
    } else if (this.marqueeSubject) {
      this.marqueeSubject = null; // the fight ended — drop the memo
    }
    // The primary boss never loses its phase and anatomy information.
    // Only a different target needs space below that row.
    if(!this.targetReadout.active&&!this.guestTargets.some(t=>t.active))return;
    const party=world.party.strip.length>1?27:0;
    const busy=!!(world.timeflow?.visibleHold()?.hud||world.descentView?.());
    const extra=(boss||busy) && (world.scene?.barAt==='top'||world.fractureView?.()||
      world.encountersView?.().some(e=>e.phase==='open'||e.phase==='collapsing'));
    const y=party+Math.max(extra?136:busy?(boss?128:82):7,boss?67+bossRise+bossRows*18:0);
    const cols=1+this.guestTargets.length;
    // Keep the outer seat names and the map clear. A narrow shared
    // screen needs two compact bars in the middle, never over the names.
    const gutter=Math.max(0,Math.min(224,(w-cols*286)/2));
    const width=(w-2*gutter)/cols;
    const skin=this.getSettings?.().interfaceStyle;
    this.targetReadout.paint(ctx,w/2-width*(cols-1)/2,y,width,boss,undefined,skin);
    for(let i=0;i<this.guestTargets.length;i++){
      this.guestTargets[i].paint(ctx,gutter+width*(i+1.5),y,width,boss,this.couchAims[i]?.color,skin);
    }
  }

  /** The boss-marquee portrait memo (subject rebuilt only when the bar's
   *  owner changes — the tile itself lives in the portrait fabric's LRU). */
  private marqueeSubject: { actor: Actor; subject: PortraitSubject } | null = null;
  private lastBossActor: Actor | null = null;
  private lastBossIdx = -1;
  private bossCandWorld: unknown = null;
  private bossCandZone: unknown = null;
  private bossCandLen = -1;
  private bossCandFirst: Actor | undefined;
  private bossCandLast: Actor | undefined;
  private bossCandHasStub = false;
  private bossCandidates: Actor[] = [];

  /** A single inspection target per live environmental meter, attached
   * to this seat's mana orb. The same rectangle moves with the artwork. */
  private drawSurvival(world: World, seat: Seat, cx: number, orbY: number, orbR: number,quiet:boolean) {
    const {ctx,uiMouse}=this;
    let hover=null;
    for(const dial of survivalDials(world,seat,SURVIVAL_RESOURCE_LIST,cx,orbY,orbR,quiet)){
      drawSurvivalDial(ctx,dial,quiet?0:world.time);
      const {x,y,w,h}=dial.rect;
      if(!dial.leaving&&uiMouse.x>=x&&uiMouse.x<x+w&&uiMouse.y>=y&&uiMouse.y<y+h){
        // If the uppermost row reaches the screen edge, fold the card
        // below it. Keep the penalty and the title together.
        const cfg=VIS_CFG.buffReadout,need=dial.lines.length*cfg.lineHeight+cfg.pad*2;
        const dock=y-8>=need+cfg.margin?y:Math.min(this.uiH,y+h+need+16);
        hover={x:cx,y:dock,lines:dial.lines};
      }
    }
    return hover;
  }

  private hasVisibleCloseHostile(world: World, hero: Actor, reach: number): boolean {
    const r2 = reach * reach;
    const hx = hero.pos.x, hy = hero.pos.y;
    const minX = this.cam?.x ?? -Infinity, minY = this.cam?.y ?? -Infinity;
    const maxX = this.canvas && this.zoom ? minX + this.canvas.width / this.zoom : Infinity;
    const maxY = this.canvas && this.zoom ? minY + this.canvas.height / this.zoom : Infinity;
    const src = (this.visActors && this.visActors.length > 0) ? this.visActors : world.actors;
    for (let i = 0; i < src.length; i++) {
      const a = src[i];
      if (a === hero || a.dead || a.burrow) continue;
      const br = actorHurtBoundR(a);
      const effReach = reach + Math.max(0, br - a.radius);
      const dx = a.pos.x - hx;
      if (dx >= effReach || dx <= -effReach) continue;
      const dy = a.pos.y - hy;
      if (dy >= effReach || dy <= -effReach || dx * dx + dy * dy >= (effReach === reach ? r2 : effReach * effReach)) continue;
      if (a.pos.x + br <= minX || a.pos.y + br <= minY
        || a.pos.x - br >= maxX || a.pos.y - br >= maxY) continue;
      if (!world.hostileTo(hero, a)) continue;
      if (a.statuses.some(s => STATUS_DEFS[s.id]?.conceals)) continue;
      if (this.labelRevealAt(world, a.pos) > .05) return true;
    }
    return false;
  }

  private metaLabelFitCache = new Map<string, { text: string; px: number }>();
  private visibleBodiesEpoch = 0;
  private visibleBodiesCache: {
    epoch: number;
    world: World;
    camX: number;
    camY: number;
    viewW: number;
    viewH: number;
    actorsLen: number;
    bodies: Actor[];
  } | null = null;

  private visibleCombatBodies(world: World): Actor[] {
    const canCull = !!(this.canvas && this.cam && this.zoom);
    const camX = canCull ? this.cam.x : -Infinity;
    const camY = canCull ? this.cam.y : -Infinity;
    const viewW = canCull ? this.canvas.width / this.zoom : Infinity;
    const viewH = canCull ? this.canvas.height / this.zoom : Infinity;
    const src = (this.visActors && this.visActors.length > 0) ? this.visActors : world.actors;
    const c = this.visibleBodiesCache;
    if (c && c.epoch === this.visibleBodiesEpoch && c.world === world
      && c.camX === camX && c.camY === camY
      && c.viewW === viewW && c.viewH === viewH
      && c.actorsLen === src.length) {
      return c.bodies;
    }
    const bodies = src.filter(a => {
      if (a.dead || a.burrow || a.statuses.some(s => STATUS_DEFS[s.id]?.conceals)) return false;
      const br = actorHurtBoundR(a);
      return a.pos.x + br > camX && a.pos.y + br > camY
        && a.pos.x - br < camX + viewW
        && a.pos.y - br < camY + viewH
        && this.labelRevealAt(world, a.pos) > .05;
    });
    this.visibleBodiesCache = {
      epoch: this.visibleBodiesEpoch, world,
      camX, camY, viewW, viewH,
      actorsLen: src.length, bodies,
    };
    return bodies;
  }
}


// hexToRgb / shade now live in vis/color.ts (imported above) — every draw
// path derives washes and gradients from the SAME color math as the bakes.
